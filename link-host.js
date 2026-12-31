// ESMAIRO Link — Offline LAN / Wi-Fi / Hotspot Remote Desktop & Control Host (Windows)
// Pure Node stdlib (http + crypto + os + child_process) + Electron desktopCapturer/clipboard/screen.
// Zero internet required. Strictly opt-in (OFF until user clicks Start Hosting), PIN-authenticated,
// rate-limited, and cleaned up on Stop / app quit.

const http = require('http');
const os = require('os');
const crypto = require('crypto');
const { spawn } = require('child_process');
const dgram = require('dgram');

const DEFAULT_PORT = 48250;

function getLanIfaces() {
  const out = [];
  const nets = os.networkInterfaces();
  for (const [name, addrs] of Object.entries(nets)) {
    for (const a of (addrs || [])) {
      if (a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.')) {
        out.push({ name, address: a.address });
      }
    }
  }
  return out;
}

function createMagicPacket(mac) {
  const clean = String(mac || '').replace(/[^0-9a-fA-F]/g, '');
  if (clean.length !== 12) throw new Error('bad_mac');
  const address = Buffer.from(clean, 'hex');
  const packet = Buffer.alloc(6 + 16 * address.length, 0xff);
  for (let i = 0; i < 16; i++) address.copy(packet, 6 + i * address.length);
  return packet;
}

// OS process completion is evidence only that the command was accepted, not
// that the machine ultimately shut down or resumed successfully.
function powerExec(act, spawnProcess = spawn) {
  const commands = {
    shutdown: ['shutdown', ['/s', '/t', '15']],
    restart: ['shutdown', ['/r', '/t', '15']],
    sleep: ['powershell.exe', ['-NoProfile', '-Command', 'rundll32.exe powrprof.dll,SetSuspendState 0,1,0']],
    hibernate: ['shutdown', ['/h']],
    lock: ['rundll32.exe', ['user32.dll,LockWorkStation']]
  };
  const command = Object.hasOwn(commands, act) ? commands[act] : null;
  if (!command) return Promise.resolve({ ok: false, error: 'unknown_action' });
  return new Promise(resolve => {
    let child, done = false;
    const finish = result => { if (!done) { done = true; clearTimeout(timer); resolve(result); } };
    const timer = setTimeout(() => finish({ ok: false, error: 'result_unconfirmed' }), 10000);
    try {
      child = spawnProcess(command[0], command[1], { detached: true, stdio: 'ignore', windowsHide: true });
      child.once('error', err => finish({ ok: false, error: err.message || 'spawn_failed' }));
      child.once('exit', (code, signal) => finish(code === 0
        ? { ok: true, act, accepted: true }
        : { ok: false, error: signal ? `terminated_${signal}` : `exit_${code}` }));
      child.unref();
    } catch (err) { finish({ ok: false, error: err.message || 'spawn_failed' }); }
  });
}

function genPin() {
  return String(crypto.randomInt(100000, 1000000));
}

// Persistent lightweight PowerShell helper for low-latency Windows mouse/keyboard/scroll injection
const PS_INPUT_SCRIPT = `
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class EsInput {
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int X, int Y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint dwFlags, int dx, int dy, int dwData, UIntPtr dwExtraInfo);
  [DllImport("user32.dll")] public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);
  [DllImport("user32.dll")] public static extern short VkKeyScan(char ch);
}
"@
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
while ($null -ne ($line = [Console]::In.ReadLine())) {
  try {
    $parts = $line.Split('|')
    $op = $parts[0]
    if ($op -eq 'move') {
      [EsInput]::SetCursorPos([int]$parts[1], [int]$parts[2]) | Out-Null
    } elseif ($op -eq 'down') {
      [EsInput]::SetCursorPos([int]$parts[1], [int]$parts[2]) | Out-Null
      $b = $parts[3]
      $f = if ($b -eq 'right') { 0x0008 } elseif ($b -eq 'mid') { 0x0020 } else { 0x0002 }
      [EsInput]::mouse_event($f, 0, 0, 0, [UIntPtr]::Zero)
    } elseif ($op -eq 'up') {
      [EsInput]::SetCursorPos([int]$parts[1], [int]$parts[2]) | Out-Null
      $b = $parts[3]
      $f = if ($b -eq 'right') { 0x0010 } elseif ($b -eq 'mid') { 0x0040 } else { 0x0004 }
      [EsInput]::mouse_event($f, 0, 0, 0, [UIntPtr]::Zero)
    } elseif ($op -eq 'click') {
      [EsInput]::SetCursorPos([int]$parts[1], [int]$parts[2]) | Out-Null
      $b = $parts[3]
      if ($b -eq 'right') {
        [EsInput]::mouse_event(0x0008, 0, 0, 0, [UIntPtr]::Zero)
        [EsInput]::mouse_event(0x0010, 0, 0, 0, [UIntPtr]::Zero)
      } elseif ($b -eq 'dbl') {
        [EsInput]::mouse_event(0x0002, 0, 0, 0, [UIntPtr]::Zero)
        [EsInput]::mouse_event(0x0004, 0, 0, 0, [UIntPtr]::Zero)
        Start-Sleep -Milliseconds 30
        [EsInput]::mouse_event(0x0002, 0, 0, 0, [UIntPtr]::Zero)
        [EsInput]::mouse_event(0x0004, 0, 0, 0, [UIntPtr]::Zero)
      } else {
        [EsInput]::mouse_event(0x0002, 0, 0, 0, [UIntPtr]::Zero)
        [EsInput]::mouse_event(0x0004, 0, 0, 0, [UIntPtr]::Zero)
      }
    } elseif ($op -eq 'wheel') {
      [EsInput]::mouse_event(0x0800, 0, 0, [int]$parts[1], [UIntPtr]::Zero)
    } elseif ($op -eq 'vk') {
      $vk = [byte][int]$parts[1]
      $dir = $parts[2]
      if ($dir -eq 'down') { [EsInput]::keybd_event($vk, 0, 0, [UIntPtr]::Zero) }
      elseif ($dir -eq 'up') { [EsInput]::keybd_event($vk, 0, 2, [UIntPtr]::Zero) }
      else {
        [EsInput]::keybd_event($vk, 0, 0, [UIntPtr]::Zero)
        Start-Sleep -Milliseconds 15
        [EsInput]::keybd_event($vk, 0, 2, [UIntPtr]::Zero)
      }
    }
  } catch {}
}
`;

const VK_MAP = {
  esc: 0x1B, escape: 0x1B, tab: 0x09, enter: 0x0D, return: 0x0D,
  space: 0x20, ' ': 0x20, backspace: 0x08, delete: 0x2E, del: 0x2E,
  up: 0x26, arrowup: 0x26, down: 0x28, arrowdown: 0x28,
  left: 0x25, arrowleft: 0x25, right: 0x27, arrowright: 0x27,
  shift: 0x10, ctrl: 0x11, control: 0x11, alt: 0x12, win: 0x5B, meta: 0x5B,
  home: 0x24, end: 0x23, pgup: 0x21, pgdn: 0x22,
  f1: 0x70, f2: 0x71, f3: 0x72, f4: 0x73, f5: 0x74, f11: 0x7A,
  w: 0x57, a: 0x41, s: 0x53, d: 0x44, e: 0x45, f: 0x46, r: 0x52, q: 0x51,
  z: 0x5A, x: 0x58, c: 0x43, v: 0x56, p: 0x50, m: 0x4D
};

function createLinkHost({ desktopCapturer, screen, clipboard, udp = dgram, clock = () => Date.now(), spawnProcess = spawn }) {
  let server = null;
  let port = DEFAULT_PORT;
  let pin = genPin();
  let credentialGeneration = 0;
  let sessions = new Map(); // token -> { ip, name, at }
  let pairFails = new Map(); // ip -> { count, resetAt }
  let psProc = null;
  let frameCache = { buf: null, at: 0, w: 0, q: 0 };
  let lastReqAt = 0;

  const ensureInputHelper = () => {
    if (process.platform !== 'win32') return null;
    if (psProc && !psProc.killed) return psProc;
    try {
      const encoded = Buffer.from(PS_INPUT_SCRIPT, 'utf16le').toString('base64');
      psProc = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand', encoded], {
        windowsHide: true,
        stdio: ['pipe', 'ignore', 'ignore']
      });
      psProc.on('exit', () => { psProc = null; });
      psProc.on('error', () => { psProc = null; });
      return psProc;
    } catch { return null; }
  };

  const stopInputHelper = () => {
    try { if (psProc && !psProc.killed) psProc.kill(); } catch {}
    psProc = null;
  };

  const sendInputCmd = line => {
    const p = ensureInputHelper();
    if (p && p.stdin && !p.stdin.destroyed) {
      try { p.stdin.write(line + '\n'); return true; } catch {}
    }
    return false;
  };

  const getPrimaryBounds = () => {
    try {
      const d = screen.getPrimaryDisplay();
      const s = d.size || { width: 1920, height: 1080 };
      const sf = d.scaleFactor || 1;
      return { w: Math.round(s.width * sf), h: Math.round(s.height * sf), lw: s.width, lh: s.height };
    } catch { return { w: 1920, h: 1080, lw: 1920, lh: 1080 }; }
  };

  const captureFrame = async (reqW = 1024, reqQ = 55) => {
    const now = Date.now();
    const w = Math.max(320, Math.min(1600, Number(reqW) || 1024));
    const q = Math.max(25, Math.min(90, Number(reqQ) || 55));
    if (frameCache.buf && now - frameCache.at < 8 && frameCache.w === w && frameCache.q === q) {
      return frameCache.buf;
    }
    const b = getPrimaryBounds();
    const aspect = b.h / Math.max(1, b.w);
    const thumbH = Math.max(180, Math.round(w * aspect));
    const sources = await desktopCapturer.getSources({
      types: ['screen'],
      thumbnailSize: { width: w, height: thumbH },
      fetchWindowIcons: false
    });
    const src = sources && sources[0];
    if (!src) return null;
    const buf = src.thumbnail.toJPEG(q);
    frameCache = { buf, at: now, w, q };
    return buf;
  };

  const sendJson = (res, code, obj) => {
    res.writeHead(code, {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Cache-Control': 'no-store'
    });
    res.end(JSON.stringify(obj));
  };

  const readJsonBody = req => new Promise(resolve => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 65536) { req.destroy(); resolve({}); }
    });
    req.on('end', () => { try { resolve(raw ? JSON.parse(raw) : {}); } catch { resolve({}); } });
    req.on('error', () => resolve({}));
  });

  // A bearer credential is valid for at most one hour, including active sessions.
  // This is only lifetime limiting, not protection from replay on plaintext HTTP.
  const sessionValid = tok => {
    const session = sessions.get(tok);
    if (!session) return false;
    const age = clock() - session.at;
    if (age < 0 || age >= 60 * 60 * 1000) { sessions.delete(tok); return false; }
    return true;
  };

  const authToken = req => {
    const hdr = String(req.headers.authorization || '');
    const tok = hdr.startsWith('Bearer ') ? hdr.slice(7).trim() : '';
    if (tok && sessionValid(tok)) return tok;
    const u = new URL(req.url || '/', 'http://127.0.0.1');
    const qt = u.searchParams.get('t') || '';
    if (qt && sessionValid(qt)) return qt;
    return null;
  };

  const handleReq = async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
      });
      return res.end();
    }
    const u = new URL(req.url || '/', 'http://127.0.0.1');
    const path = u.pathname;
    const remoteIp = String(req.socket.remoteAddress || '').replace(/^::ffff:/, '');

    if (path === '/api/ping') {
      return sendJson(res, 200, { ok: true, app: 'ESMAIRO-Link', name: os.hostname(), platform: process.platform });
    }

    if (path === '/api/pair' && req.method === 'POST') {
      // Recheck both generation and the shared counter after reading the body:
      // parallel requests must not each receive their own stale attempt counter.
      const generation = credentialGeneration;
      const body = await readJsonBody(req);
      if (generation !== credentialGeneration || !server) {
        return sendJson(res, 401, { ok: false, error: 'Pairing credentials changed' });
      }
      const now = clock();
      let pf = pairFails.get(remoteIp);
      if (!pf || now > pf.resetAt) pf = { count: 0, resetAt: now + 60000 };
      if (pf.count >= 5) return sendJson(res, 429, { ok: false, error: 'Too many attempts. Wait 1 minute.' });
      if (String(body.pin || '').trim() !== pin) {
        pf.count++;
        pairFails.set(remoteIp, pf);
        return sendJson(res, 403, { ok: false, error: 'Wrong PIN' });
      }
      pairFails.delete(remoteIp);
      const token = crypto.randomBytes(16).toString('hex');
      sessions.set(token, { ip: remoteIp, name: String(body.name || 'Remote Device').slice(0, 48), at: now });
      lastReqAt = now;
      const b = getPrimaryBounds();
      return sendJson(res, 200, { ok: true, token, name: os.hostname(), platform: process.platform, w: b.w, h: b.h });
    }

    const tok = authToken(req);
    if (!tok) return sendJson(res, 401, { ok: false, error: 'Unauthorized' });
    lastReqAt = Date.now();

    if (path === '/api/unpair' && req.method === 'POST') {
      sessions.delete(tok);
      return sendJson(res, 200, { ok: true });
    }

    if (path === '/api/info') {
      const b = getPrimaryBounds();
      return sendJson(res, 200, { ok: true, name: os.hostname(), platform: process.platform, w: b.w, h: b.h });
    }

    if (path === '/api/frame') {
      try {
        const buf = await captureFrame(u.searchParams.get('w'), u.searchParams.get('q'));
        if (!sessionValid(tok)) return sendJson(res, 401, { ok: false, error: 'Unauthorized' });
        if (!buf) return sendJson(res, 503, { ok: false, error: 'Screen capture unavailable' });
        res.writeHead(200, {
          'Content-Type': 'image/jpeg',
          'Content-Length': buf.length,
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'no-store'
        });
        return res.end(buf);
      } catch (e) {
        return sendJson(res, 500, { ok: false, error: e.message || 'Capture failed' });
      }
    }

    if (path === '/api/clip') {
      if (req.method === 'POST') {
        const body = await readJsonBody(req);
        if (!sessionValid(tok)) return sendJson(res, 401, { ok: false, error: 'Unauthorized' });
        if (typeof body.text === 'string') clipboard.writeText(body.text);
        return sendJson(res, 200, { ok: true });
      }
      return sendJson(res, 200, { ok: true, text: clipboard.readText() });
    }

    if (path === '/api/power' && req.method === 'POST') {
      const body = await readJsonBody(req);
      if (!sessionValid(tok)) return sendJson(res, 401, { ok: false, error: 'Unauthorized' });
      try {
        const result = await powerExec(String(body.action || ''), spawnProcess);
        return sendJson(res, result.ok ? 200 : 503, result);
      } catch (e) {
        return sendJson(res, 400, { ok: false, error: e.message || 'bad action' });
      }
    }

    if (path === '/api/input' && req.method === 'POST') {
      const body = await readJsonBody(req);
      if (!sessionValid(tok)) return sendJson(res, 401, { ok: false, error: 'Unauthorized' });
      const b = getPrimaryBounds();
      const nx = Math.max(0, Math.min(1, Number(body.x) || 0));
      const ny = Math.max(0, Math.min(1, Number(body.y) || 0));
      const px = Math.round(nx * b.lw);
      const py = Math.round(ny * b.lh);
      const type = String(body.type || '');
      let ok = false;
      const btn = ['left', 'right', 'mid', 'dbl'].includes(body.btn) ? body.btn : 'left';
      const direction = ['down', 'up', 'tap'].includes(body.dir) ? body.dir : 'tap';
      if (type === 'move') ok = sendInputCmd(`move|${px}|${py}`);
      else if (type === 'click') ok = sendInputCmd(`click|${px}|${py}|${btn}`);
      else if (type === 'down') ok = sendInputCmd(`down|${px}|${py}|${btn}`);
      else if (type === 'up') ok = sendInputCmd(`up|${px}|${py}|${btn}`);
      else if (type === 'wheel') ok = sendInputCmd(`wheel|${Math.round(Number(body.delta) || 0)}`);
      else if (type === 'key') {
        const k = String(body.key || '').toLowerCase();
        const vk = VK_MAP[k] || (k.length === 1 ? k.toUpperCase().charCodeAt(0) : 0);
        if (vk) ok = sendInputCmd(`vk|${vk}|${direction}`);
      } else if (type === 'combo' && Array.isArray(body.keys)) {
        const vks = body.keys.map(k => VK_MAP[String(k).toLowerCase()] || String(k).toUpperCase().charCodeAt(0)).filter(Boolean);
        ok = vks.length > 0;
        vks.forEach(vk => { if (!sendInputCmd(`vk|${vk}|down`)) ok = false; });
        vks.slice().reverse().forEach(vk => { if (!sendInputCmd(`vk|${vk}|up`)) ok = false; });
      } else if (type === 'text' && body.text) {
        if (ensureInputHelper()) {
          clipboard.writeText(String(body.text));
          const down = sendInputCmd(`vk|${VK_MAP.ctrl}|down`);
          const paste = sendInputCmd(`vk|${VK_MAP.v}|tap`);
          const up = sendInputCmd(`vk|${VK_MAP.ctrl}|up`);
          ok = down && paste && up;
        }
      }
      return sendJson(res, 200, { ok, injected: ok, platform: process.platform });
    }

    return sendJson(res, 404, { ok: false, error: 'Not found' });
  };

  const status = () => {
    for (const tok of sessions.keys()) sessionValid(tok);
    return ({
    running: Boolean(server),
    port,
    pin,
    host: os.hostname(),
    ifaces: getLanIfaces(),
    clients: Array.from(sessions.values()),
    lastReqAt
    });
  };

  return {
    status,
    ifaces: getLanIfaces,
    power: (act) => powerExec(String(act || ''), spawnProcess),
    async wol(mac) {
      let pkt;
      try { pkt = createMagicPacket(mac); } catch { return { ok: false, error: 'bad_mac' }; }
      return new Promise(resolve => {
        let socket, done = false, remaining = 2, sent = 0, lastError = '';
        const finish = result => {
          if (done) return;
          done = true; clearTimeout(timer);
          try { if (socket) socket.close(); } catch {}
          resolve(result);
        };
        const timer = setTimeout(() => finish({ ok: false, error: 'send_timeout' }), 5000);
        try {
          socket = udp.createSocket('udp4');
          socket.once('error', err => finish({ ok: false, error: err.message || 'send_failed' }));
          socket.bind(() => {
            if (done) return;
            try {
              socket.setBroadcast(true);
              for (const port of [9, 7]) socket.send(pkt, 0, pkt.length, port, '255.255.255.255', err => {
                if (done) return;
                if (err) lastError = err.message || 'send_failed'; else sent++;
                if (--remaining === 0) finish(sent ? { ok: true } : { ok: false, error: lastError || 'send_failed' });
              });
            } catch (err) { finish({ ok: false, error: err.message || 'send_failed' }); }
          });
        } catch (err) { finish({ ok: false, error: err.message || 'send_failed' }); }
      });
    },
    regenPin() {
      credentialGeneration++;
      pin = genPin();
      sessions.clear();
      return status();
    },
    async start(reqPort) {
      if (server) return { ok: true, ...status() };
      port = Math.max(1024, Math.min(65535, Number(reqPort) || DEFAULT_PORT));
      credentialGeneration++;
      pin = genPin();
      sessions.clear();
      return new Promise(resolve => {
        const srv = http.createServer((req, res) => { handleReq(req, res).catch(() => { try { res.end(); } catch {} }); });
        srv.on('error', err => {
          server = null;
          resolve({ ok: false, error: err.message || 'Port unavailable', ...status() });
        });
        srv.listen(port, '0.0.0.0', () => {
          server = srv;
          ensureInputHelper();
          resolve({ ok: true, ...status() });
        });
      });
    },
    async stop() {
      credentialGeneration++;
      stopInputHelper();
      sessions.clear();
      frameCache = { buf: null, at: 0, w: 0, q: 0 };
      if (!server) return { ok: true, ...status() };
      const s = server; server = null;
      await new Promise(r => s.close(() => r()));
      return { ok: true, ...status() };
    }
  };
}

module.exports = { createLinkHost, createMagicPacket, getLanIfaces, DEFAULT_PORT };
