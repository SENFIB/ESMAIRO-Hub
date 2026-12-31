// ESMAIRO Link — Remote Screen & Control UI (LAN / Hotspot / Bluetooth / Internet-Relay)
// Supports PC <-> Phone screen viewing, mouse/touch/keyboard/clipboard control,
// saved peers, touch-friendly Virtual Gamepad overlay, remote power (shutdown/restart/sleep/WOL),
// and an optional Internet relay mode: both devices connect OUT to a tiny relay server
// (relay/relay-server.js) so no port-forwarding is needed.
// Strictly PIN-authenticated & user opt-in.

(function () {
  'use strict';

  const LS_KEY = 'eslink_peers_v1';
  const loadPeers = () => { try { return JSON.parse(localStorage.getItem(LS_KEY) || '[]'); } catch { return []; } };
  const savePeers = arr => { try { localStorage.setItem(LS_KEY, JSON.stringify(arr.slice(0, 12))); } catch {} };
  let _cleanup = null;
  const clearCleanup = () => { if (_cleanup) { try { _cleanup(); } catch {} _cleanup = null; } };

  // ---------- Internet relay (module scope — survives view switches) ----------
  const RLS_KEY = 'eslink_relay_cfg_v1';
  const loadRelayCfg = () => { try { return JSON.parse(localStorage.getItem(RLS_KEY) || '{}'); } catch { return {}; } };
  const saveRelayCfg = c => { try { localStorage.setItem(RLS_KEY, JSON.stringify(c)); } catch {} };
  const b64FromBytes = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); };
  const bytesFromB64 = (b64) => { try { const s = atob(b64 || ''); const out = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i); return out; } catch { return new Uint8Array(0); } };
  const decB64 = (b64) => { try { return new TextDecoder().decode(bytesFromB64(b64)); } catch { return ''; } };

  const relayMod = {
    ws: null, url: '', room: '', status: 'off',
    pend: new Map(),
    host: { active: false, token: '', port: 48250, pin: '' }
  };
  const relayStatusSubs = [];
  const setRelayStatus = (st) => { relayMod.status = st; relayStatusSubs.forEach(f => { try { f(st); } catch {} }); };
  const relaySend = (msg) => { if (relayMod.ws && relayMod.ws.readyState === 1) { try { relayMod.ws.send(JSON.stringify(msg)); return true; } catch {} } return false; };
  const relayClose = () => {
    const ws = relayMod.ws; relayMod.ws = null;
    if (ws) { try { ws.close(); } catch {} }
    relayMod.pend.forEach(p => { try { p.reject(new Error('closed')); } catch {} });
    relayMod.pend.clear();
    relayMod.host.active = false; relayMod.host.token = '';
    setRelayStatus('off');
  };
  const relayConnect = (url, room, onMessage) => new Promise((resolve, reject) => {
    relayClose();
    let ws;
    try { ws = new WebSocket(String(url).trim().replace(/\/+$/, '') + '/ws?room=' + encodeURIComponent(String(room).trim())); }
    catch (e) { reject(e); return; }
    relayMod.url = String(url).trim(); relayMod.room = String(room).trim(); relayMod.ws = ws;
    let settled = false;
    const fail = message => {
      if (settled) return;
      settled = true; clearTimeout(to);
      if (relayMod.ws === ws) { relayMod.ws = null; setRelayStatus('off'); }
      try { ws.close(); } catch {}
      reject(new Error(message));
    };
    const to = setTimeout(() => fail('timeout'), 12000);
    ws.onopen = () => {
      if (relayMod.ws !== ws) { fail('closed'); return; }
      if (settled) return;
      settled = true; clearTimeout(to); setRelayStatus('on'); resolve(ws);
    };
    ws.onerror = () => fail('connection error');
    ws.onclose = () => {
      if (!settled) fail('closed');
      clearTimeout(to);
      if (relayMod.ws === ws) {
        relayMod.ws = null; relayMod.host.active = false;
        relayMod.pend.forEach(p => { try { p.reject(new Error('closed')); } catch {} });
        relayMod.pend.clear();
        setRelayStatus('off');
      }
    };
    ws.onmessage = (ev) => { try { onMessage(JSON.parse(ev.data)); } catch {} };
  });

  // Controller side: request/response over the relay
  const relayRequest = (method, path, opts = {}, timeoutMs = 25000) => new Promise((resolve, reject) => {
    const id = 'r' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
    let b64 = '', ct = '', authorization = '';
    try {
      const hdrs = (opts && opts.headers) || {};
      ct = hdrs['Content-Type'] || hdrs['content-type'] || '';
      authorization = hdrs.Authorization || hdrs.authorization || '';
      if (opts && opts.body != null) {
        const str = typeof opts.body === 'string' ? opts.body : JSON.stringify(opts.body);
        b64 = b64FromBytes(new TextEncoder().encode(str));
        if (!ct) ct = 'application/json';
      }
    } catch {}
    const to = setTimeout(() => { relayMod.pend.delete(id); reject(new Error('relay timeout')); }, timeoutMs);
    relayMod.pend.set(id, {
      resolve: (m) => {
        clearTimeout(to);
        resolve({
          ok: m.status >= 200 && m.status < 300,
          status: m.status,
          json: async () => { const t = decB64(m.b64); try { return JSON.parse(t); } catch { return null; } },
          text: async () => decB64(m.b64),
          blob: async () => new Blob([bytesFromB64(m.b64)], { type: m.ct || 'application/octet-stream' })
        });
      },
      reject: (e) => { clearTimeout(to); reject(e); }
    });
    if (!relaySend({ t: 'req', id, method: method || 'GET', path, ct, b64, authorization })) {
      relayMod.pend.delete(id); clearTimeout(to); reject(new Error('relay offline'));
    }
  });

  // Host side: execute relayed requests against the local link server (127.0.0.1)
  const relayHostOnMessage = async (m) => {
    if (!m || m.t !== 'req') return;
    try {
      if (!relayMod.host.active) throw new Error('host_inactive');
      const method = String(m.method || 'GET').toUpperCase();
      const target = new URL(String(m.path || ''), 'http://127.0.0.1');
      const allowed = {
        '/api/pair': ['POST'], '/api/unpair': ['POST'], '/api/info': ['GET'], '/api/frame': ['GET'],
        '/api/clip': ['GET', 'POST'], '/api/input': ['POST'], '/api/power': ['POST']
      };
      if (target.origin !== 'http://127.0.0.1' || !allowed[target.pathname]?.includes(method)) {
        throw new Error('invalid_destination');
      }
      // The remote controller must pair with the local host itself. Never use a
      // host-created loopback token to authorize arbitrary messages from a room.
      const headers = { 'Content-Type': m.ct || 'application/json' };
      if (target.pathname !== '/api/pair' && typeof m.authorization === 'string') {
        headers.Authorization = m.authorization;
      }
      const port = relayMod.host.port || 48250;
      const res = await fetch(`http://127.0.0.1:${port}${target.pathname}${target.search}`, {
        method, headers, body: m.b64 ? bytesFromB64(m.b64) : undefined
      });
      const buf = await res.arrayBuffer();
      relaySend({ t: 'res', id: m.id, status: res.status, ct: res.headers.get('content-type') || '', b64: b64FromBytes(new Uint8Array(buf)) });
    } catch (e) {
      try { relaySend({ t: 'res', id: m.id, status: 502, ct: 'application/json', b64: b64FromBytes(new TextEncoder().encode(JSON.stringify({ ok: false, error: String((e && e.message) || e) }))) }); } catch {}
    }
  };
  const relayCtlOnMessage = (m) => {
    if (!m || m.t !== 'res') return;
    const p = relayMod.pend.get(m.id);
    if (!p) return;
    relayMod.pend.delete(m.id);
    p.resolve(m);
  };

  const TXT = {
    en: {
      title: 'ESMAIRO Link',
      sub: 'Remote Screen & Control over Wi-Fi / Hotspot / Bluetooth / Internet (PC ↔ Phone)',
      tab_ctrl: 'Remote Control (Connect)', tab_host: 'Host This Device (Share)',
      transport: 'Connection Mode', wifi: 'Wi-Fi / LAN', hotspot: 'Hotspot (Offline)', bt: 'Bluetooth', internet: 'Internet (Relay)',
      host_start: 'Start Hosting', host_stop: 'Stop Hosting', running: 'Hosting Active', stopped: 'Host Stopped',
      pin: 'Pairing PIN', regen: 'New PIN', ip_addr: 'Local Address(es)', copy: 'Copy',
      connect: 'Connect', disconnect: 'Disconnect', connected: 'Connected',
      target_ip: 'Host IP', port: 'Port', enter_pin: '6-digit PIN',
      saved_peers: 'Saved Devices', no_peers: 'No saved devices yet.',
      screen_perm: 'Share Screen', fullscreen: 'Fullscreen', gamepad: 'Gamepad',
      right_clk: 'Right Click', send_text: 'Send Text', pull_clip: 'Pull Clip', push_clip: 'Push Clip',
      bt_devices: 'Paired Bluetooth Devices', bt_scan: 'Refresh Bluetooth',
      bt_note: 'For high-FPS gaming over Bluetooth without internet: enable Bluetooth Tethering on your phone Hotspot settings, connect your PC to that Bluetooth network, then connect using the IP shown above.',
      hotspot_note: 'No router needed! Turn on Phone Hotspot or Windows Mobile Hotspot, connect the other device to it, then enter the IP & 6-digit PIN.',
      wifi_note: 'Connect both PC and Phone to the same Wi-Fi router (internet not required). Click Start Hosting on the target device, then enter its IP & PIN on the controller.',
      internet_note: 'No port forwarding needed: run the tiny relay server (relay/relay-server.js — see relay/README.md) anywhere, then enter its URL + the same room code on BOTH devices.',
      relay_url: 'Relay server URL (wss://your-server:8443)', relay_room: 'Room code', gen: 'Generate',
      relay_go: 'Join relay', relay_stop: 'Leave relay', relay_on: 'Relay connected', relay_off: 'Relay offline',
      relay_fail: 'Cannot join relay. Check URL, room code and that the relay server is running.',
      host_first: 'Start hosting first (local server must be running).',
      pwr: 'Power', pwr_off: 'Shut Down', pwr_re: 'Restart', pwr_sleep: 'Sleep', pwr_on: 'Power On (WOL)',
      pwr_mac: 'PC MAC address (for wake)', pwr_sent: '✓ Power command sent', pwr_confirm: 'Send power command to the remote device?',
      need_root: 'Blocked: Android shutdown/restart needs root — use Sleep or the device power menu.',
      start_fail: 'Failed to start hosting.', pwr_local: 'This device',
      start_fail2: ''
    },
    fa: {
      title: 'ESMAIRO Link',
      sub: 'مشاهده صفحه و کنترل از راه دور از طریق وای‌فای / هات‌اسپات / بلوتوث / اینترنت (کامپیوتر ↔ گوشی)',
      tab_ctrl: 'کنترل دستگاه دیگر (اتصال)', tab_host: 'اشتراک این دستگاه (میزبان)',
      transport: 'روش ارتباط', wifi: 'وای‌فای / شبکه محلی', hotspot: 'هات‌اسپات (آفلاین)', bt: 'بلوتوث', internet: 'اینترنت (رله)',
      host_start: 'شروع اشتراک', host_stop: 'توقف اشتراک', running: 'میزبان فعال است', stopped: 'میزبان متوقف است',
      pin: 'کد اتصال (PIN)', regen: 'کد جدید', ip_addr: 'آدرس‌های محلی', copy: 'کپی',
      connect: 'اتصال', disconnect: 'قطع اتصال', connected: 'متصل شد',
      target_ip: 'آدرس IP میزبان', port: 'پورت', enter_pin: 'PIN شش‌رقمی',
      saved_peers: 'دستگاه‌های ذخیره‌شده', no_peers: 'هنوز دستگاهی ذخیره نشده.',
      screen_perm: 'مجوز اشتراک صفحه', fullscreen: 'تمام‌صفحه', gamepad: 'دسته بازی',
      right_clk: 'کلیک راست', send_text: 'ارسال متن', pull_clip: 'دریافت کلیپ‌بورد', push_clip: 'ارسال کلیپ‌بورد',
      bt_devices: 'دستگاه‌های بلوتوث جفت‌شده', bt_scan: 'بروزرسانی بلوتوث',
      bt_note: 'برای کنترل و بازی با سرعت بالا از طریق بلوتوث بدون اینترنت: Bluetooth Tethering را در تنظیمات هات‌اسپات گوشی روشن کنید، سیستم را به آن متصل کنید و سپس با IP نمایش‌داده‌شده وصل شوید.',
      hotspot_note: 'بدون نیاز به مودم! هات‌اسپات گوشی یا Windows Mobile Hotspot را روشن کنید، دستگاه دوم را به آن وصل کنید و IP و کد PIN شش‌رقمی را وارد نمایید.',
      wifi_note: 'گوشی و کامپیوتر را به یک وای‌فای مشترک وصل کنید (اینترنت لازم نیست). روی دستگاه مقصد «شروع اشتراک» را بزنید و در دستگاه کنترل‌کننده IP و PIN را وارد کنید.',
      internet_note: 'بدون نیاز به Port Forwarding: سرور کوچک relay را در هر جایی اجرا کنید (relay/relay-server.js — راهنما در relay/README.md)، سپس آدرس و کد اتاق یکسان را در «هر دو» دستگاه وارد کنید.',
      relay_url: 'آدرس سرور رله (wss://your-server:8443)', relay_room: 'کد اتاق', gen: 'تولید کد',
      relay_go: 'ورود به رله', relay_stop: 'خروج از رله', relay_on: 'رله متصل شد', relay_off: 'رله قطع است',
      relay_fail: 'ورود به رله ممکن نشد. آدرس، کد اتاق و روشن بودن سرور relay را بررسی کنید.',
      host_first: 'اول «شروع اشتراک» را بزنید (سرور محلی باید فعال باشد).',
      pwr: 'روشن/خاموش', pwr_off: 'خاموش کردن', pwr_re: 'راه‌اندازی مجدد', pwr_sleep: 'خواب (Sleep)', pwr_on: 'روشن کردن (WOL)',
      pwr_mac: 'آدرس MAC کامپیوتر (برای بیدار کردن)', pwr_sent: '✓ دستور روشن/خاموش ارسال شد', pwr_confirm: 'دستور روشن/خاموش به دستگاه مقابل ارسال شود؟',
      need_root: 'مسدود شد: خاموش/راه‌اندازی اندروید نیاز به روت دارد — از «خواب» یا منوی سیستم گوشی استفاده کنید.',
      start_fail: 'شروع اشتراک ناموفق بود.', pwr_local: 'این دستگاه',
      start_fail2: ''
    },
    ar: {
      title: 'ESMAIRO Link',
      sub: 'عرض الشاشة والتحكم عن بُعد عبر واي فاي / نقطة اتصال / بلوتوث / الإنترنت (حاسوب ↔ هاتف)',
      tab_ctrl: 'التحكم بجهاز آخر (اتصال)', tab_host: 'مشاركة هذا الجهاز (مضيف)',
      transport: 'وضع الاتصال', wifi: 'واي فاي / LAN', hotspot: 'نقطة اتصال (أوفلاين)', bt: 'بلوتوث', internet: 'الإنترنت (مُرحّل)',
      host_start: 'بدء المشاركة', host_stop: 'إيقاف المشاركة', running: 'المضيف نشط', stopped: 'المضيف متوقف',
      pin: 'رمز الإقران (PIN)', regen: 'رمز جديد', ip_addr: 'العناوين المحلية', copy: 'نسخ',
      connect: 'اتصال', disconnect: 'قطع الاتصال', connected: 'متصل',
      target_ip: 'عنوان IP للمضيف', port: 'المنفذ', enter_pin: 'PIN من 6 أرقام',
      saved_peers: 'الأجهزة المحفوظة', no_peers: 'لا توجد أجهزة محفوظة بعد.',
      screen_perm: 'مشاركة الشاشة', fullscreen: 'ملء الشاشة', gamepad: 'يد تحكم',
      right_clk: 'نقر يمين', send_text: 'إرسال نص', pull_clip: 'سحب الحافظة', push_clip: 'إرسال الحافظة',
      bt_devices: 'أجهزة البلوتوث المقترنة', bt_scan: 'تحديث البلوتوث',
      bt_note: 'للتحكم واللعب عبر البلوتوث بدون إنترنت: فعّل مشاركة الإنترنت عبر البلوتوث في الهاتف ثم اتصل باستخدام عنوان IP الظاهر.',
      hotspot_note: 'بدون راوتر! شغّل نقطة اتصال الهاتف أو الحاسوب ووصل الجهاز الآخر ثم أدخل IP ورمز PIN.',
      wifi_note: 'وصّل الهاتف والحاسوب بنفس شبكة Wi-Fi (الإنترنت غير مطلوب). شغّل الاستضافة على الجهاز الهدف ثم اتصل بالـ IP وPIN.',
      internet_note: 'بدون إعادة توجيه منافذ: شغّل خادم relay الصغير (relay/relay-server.js — راهنما في relay/README.md) في أي مكان ثم أدخل عنوانه ورمز الغرفة نفسه على الجهازين.',
      relay_url: 'عنوان خادم الرله (wss://your-server:8443)', relay_room: 'رمز الغرفة', gen: 'إنشاء',
      relay_go: 'انضمام للرله', relay_stop: 'مغادرة الرله', relay_on: 'الرله متصل', relay_off: 'الرله منقطع',
      relay_fail: 'تعذّر الانضمام للرله. تحقق من العنوان ورمز الغرمة وتشغيل الخادم.',
      host_first: 'ابدأ المشاركة أولاً (الخادم المحلي يجب أن يعمل).',
      pwr: 'تشغيل/إيقاف', pwr_off: 'إيقاف التشغيل', pwr_re: 'إعادة التشغيل', pwr_sleep: 'إسبات', pwr_on: 'تشغيل (WOL)',
      pwr_mac: 'عنوان MAC للحاسوب (للإيقاظ)', pwr_sent: '✓ تم إرسال أمر الطاقة', pwr_confirm: 'إرسال أمر الطاقة إلى الجهاز الآخر؟',
      need_root: 'محجوب: إيقاف/إعادة تشغيل أندرويد تتطلب صلاحية root — استخدم الإسبات أو قائمة الطاقة.',
      start_fail: 'فشل بدء الاستضافة.', pwr_local: 'هذا الجهاز',
      start_fail2: ''
    }
  };

  function render(ctx) {
    clearCleanup();
    const { h, toast, lang } = ctx;
    const t = k => (TXT[lang] && TXT[lang][k]) || TXT.en[k] || k;
    const isAndroid = /ESMAIROHubAndroid/i.test(navigator.userAgent || '');
    const api = window.api || {};

    let mode = 'ctrl';
    let transport = 'wifi';
    let hostState = { running: false, port: 48250, pin: '------', ifaces: [], clients: [], hasProjection: false };
    let conn = { active: false, net: 'lan', baseUrl: '', token: '', peerName: '', peerPlatform: '', rtt: 0, fps: 0 };
    let peers = loadPeers();
    let btList = [];
    let frameTimer = null, fpsCounter = 0, fpsAt = Date.now();
    let frameGeneration = 0, activeBlobUrl = null;
    let padOpen = isAndroid;
    let rightClickNext = false;
    let quality = 55, scaleW = isAndroid ? 900 : 1120, targetFps = 15;
    let isDragging = false;
    let hostTimer = null;

    const root = h('div', { class: 'lnk-studio' });
    const body = h('div', {});

    const copyTxt = async s => {
      try { await navigator.clipboard.writeText(String(s)); toast('✓ ' + t('copy')); }
      catch { if (api.clipWrite) { await api.clipWrite(String(s)); toast('✓ ' + t('copy')); } }
    };

    const stopPolling = () => {
      frameGeneration++;
      if (frameTimer) { clearTimeout(frameTimer); frameTimer = null; }
      if (activeBlobUrl) { URL.revokeObjectURL(activeBlobUrl); activeBlobUrl = null; }
    };

    const onRelayStatus = () => {
      if (relayMod.status === 'off' && conn.active && conn.net === 'internet') {
        conn.active = false; conn.token = ''; stopPolling();
      }
      try { paintBody(); } catch {}
    };
    relayStatusSubs.push(onRelayStatus);

    _cleanup = () => {
      stopPolling();
      if (hostTimer) { clearInterval(hostTimer); hostTimer = null; }
      const i = relayStatusSubs.indexOf(onRelayStatus);
      if (i >= 0) relayStatusSubs.splice(i, 1);
    };

    const linkFetch = async (path, opts = {}) => {
      if (!conn.active || !conn.token) throw new Error('No active paired destination');
      if (conn.net === 'internet') return relayRequest(opts.method || 'GET', path, opts);
      if (conn.net !== 'lan' || !/^http:\/\//.test(conn.baseUrl)) throw new Error('Invalid paired destination');
      return fetch(`${conn.baseUrl}${path}`, opts);
    };

    const postInput = async payload => {
      if (!conn.active) return;
      try {
        await linkFetch('/api/input', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${conn.token}` },
          body: JSON.stringify(payload)
        });
      } catch {}
    };

    const refreshHost = async () => {
      if (typeof api.linkStatus === 'function') {
        try { const st = await api.linkStatus(); if (st) hostState = { ...hostState, ...st }; } catch {}
      }
      if (mode === 'host') paintBody();
    };

    const loadBt = async () => {
      if (typeof api.linkBtDevices === 'function') {
        try { const list = await api.linkBtDevices(); btList = Array.isArray(list) ? list : []; } catch { btList = []; }
        if (mode === 'host') paintBody();
      }
    };

    const paintHero = () => h('div', { class: 'lnk-hero' },
      h('div', { class: 'lnk-badge' }, '⇆'),
      h('div', { class: 'lnk-hero-txt' }, h('b', {}, t('title')), h('small', {}, t('sub'))),
      h('div', { class: 'lnk-mode-tabs' },
        h('button', { class: mode === 'ctrl' ? 'on' : '', onclick: () => { mode = 'ctrl'; paint(); } }, t('tab_ctrl')),
        h('button', { class: mode === 'host' ? 'on' : '', onclick: () => { mode = 'host'; refreshHost(); paint(); } }, t('tab_host'))
      )
    );

    const relayCfgInputs = () => {
      const cfg = loadRelayCfg();
      const urlIn = h('input', { placeholder: 'wss://your-server:8443', value: cfg.url || '', dir: 'ltr', style: 'flex:1;min-width:180px' });
      const roomIn = h('input', { placeholder: 'ABCD12', value: cfg.room || '', maxlength: '12', dir: 'ltr', style: 'max-width:130px;font-family:monospace;letter-spacing:2px;text-transform:uppercase' });
      const saveCfg = () => saveRelayCfg({ url: urlIn.value.trim(), room: roomIn.value.trim().toUpperCase() });
      return { urlIn, roomIn, saveCfg };
    };

    const transportCard = () => h('div', { class: 'lnk-card' },
      h('div', { class: 'lnk-info-note', role: 'alert' }, lang === 'fa' ? 'هشدار امنیتی: اتصال مستقیم رمزگذاری نشده و relay رمزگذاری سرتاسری و تأیید هویت دستگاه ندارد. فقط در شبکه مورد اعتماد استفاده کنید.' : lang === 'ar' ? 'تحذير أمني: الاتصال المباشر غير مشفر ولا يوفر المرحل تشفيراً طرفياً أو تحققاً من هوية الجهاز. استخدم شبكة موثوقة فقط.' : 'Security warning: direct connections are unencrypted; relay has no end-to-end encryption or verified device identity. Use trusted networks only.'),
      h('h3', {}, '📡 ' + t('transport')),
      h('div', { class: 'lnk-transports' },
        ['wifi', 'hotspot', 'bt', 'internet'].map(k => h('button', {
          class: transport === k ? 'on' : '',
          onclick: () => { transport = k; paintBody(); if (k === 'bt') loadBt(); }
        }, t(k)))
      ),
      h('div', { class: 'lnk-info-note' }, t(transport === 'bt' ? 'bt_note' : transport === 'hotspot' ? 'hotspot_note' : transport === 'internet' ? 'internet_note' : 'wifi_note'))
    );

    const doPower = async (action, remote) => {
      if (remote && !conn.active) { toast(t('connect')); return; }
      if (!window.confirm(t('pwr_confirm') + '\n' + t(action === 'shutdown' ? 'pwr_off' : action === 'restart' ? 'pwr_re' : 'pwr_sleep'))) return;
      try {
        let j = null;
        if (remote) {
          // A disconnected remote action must never fall through to local power.
          if (!conn.active) { toast(t('connect')); return; }
          const r = await linkFetch('/api/power', {
            method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${conn.token}` },
            body: JSON.stringify({ action })
          });
          j = await r.json().catch(() => null);
          if (!r.ok) { toast('✗ ' + ((j && j.error) || 'Failed')); return; }
        } else if (typeof api.powerAct === 'function') {
          j = await api.powerAct(action);
        }
        if (j && j.ok) toast('✓ ' + t('pwr_sent'));
        else if (j && j.reason === 'need_root') toast('⛔ ' + t('need_root'));
        else toast('✗ ' + ((j && (j.error || j.reason)) || 'Failed'));
      } catch (e) { toast('✗ ' + String((e && e.message) || e)); }
    };

    const powerCard = (remote) => h('div', { class: 'lnk-card' },
      h('h3', {}, '⏻ ' + t('pwr') + (remote ? '' : ' · ' + t('pwr_local'))),
      h('div', { class: 'lnk-row', style: 'flex-wrap:wrap' },
        h('button', { onclick: () => doPower('shutdown', remote) }, '⏻ ' + t('pwr_off')),
        h('button', { onclick: () => doPower('restart', remote) }, '↻ ' + t('pwr_re')),
        h('button', { onclick: () => doPower('sleep', remote) }, '🌙 ' + t('pwr_sleep'))
      ),
      remote ? h('div', { class: 'lnk-row' },
        h('input', { placeholder: 'AA:BB:CC:DD:EE:FF', dir: 'ltr', style: 'flex:1;max-width:220px;font-family:monospace', id: 'lnk-wol-mac' }),
        h('button', {
          onclick: async () => {
            const el = document.getElementById('lnk-wol-mac');
            const mac = el ? el.value.trim() : '';
            if (!mac) { toast('AA:BB:CC:DD:EE:FF'); return; }
            if (typeof api.wol !== 'function') { toast('WOL: not available'); return; }
            try { const r = await api.wol(mac); toast(r && r.ok ? t('pwr_sent') : '✗ ' + ((r && r.error) || 'WOL failed')); }
            catch (e) { toast('✗ ' + String(e)); }
          }
        }, '⚡ ' + t('pwr_on'))
      ) : null,
      remote ? h('small', { style: 'color:var(--mu);font-size:11px' }, t('pwr_mac')) : null
    );

    const relayHostCard = () => {
      const { urlIn, roomIn, saveCfg } = relayCfgInputs();
      const st = relayMod.status;
      return h('div', { class: 'lnk-card' },
        h('h3', {}, h('span', { class: 'lnk-status-dot' + (st === 'on' ? ' on' : '') }), st === 'on' ? t('relay_on') : t('relay_off')),
        h('div', { class: 'lnk-row' }, urlIn),
        h('div', { class: 'lnk-row' },
          roomIn,
          h('button', { onclick: () => { roomIn.value = Math.random().toString(36).slice(2, 8).toUpperCase(); saveCfg(); } }, '🎲 ' + t('gen')),
          st === 'on'
            ? h('button', { onclick: () => { saveCfg(); relayClose(); paintBody(); } }, '■ ' + t('relay_stop'))
            : h('button', {
              class: 'pr', onclick: async () => {
                saveCfg();
                const url = urlIn.value.trim(), room = roomIn.value.trim().toUpperCase();
                if (!url || !room) { toast(t('relay_url') + ' / ' + t('relay_room')); return; }
                if (!hostState.running) { toast(t('host_first')); return; }
                try {
                  await relayConnect(url, room, relayHostOnMessage);
                  relayMod.host = { active: true, token: '', port: hostState.port || 48250 };
                  toast('✓ ' + t('relay_on'));
                } catch (e) { relayMod.host.active = false; toast(t('relay_fail')); }
                paintBody();
              }
            }, '🌐 ' + t('relay_go'))
        ),
        h('div', { class: 'lnk-info-note' }, t('internet_note'))
      );
    };

    const paintHost = () => {
      const portIn = h('input', { type: 'number', value: String(hostState.port || 48250), style: 'max-width:120px' });
      const ifaces = Array.isArray(hostState.ifaces) ? hostState.ifaces : [];
      body.replaceChildren(
        h('div', { class: 'lnk-grid' },
          transportCard(),
          transport === 'internet' ? relayHostCard() : h('div', { class: 'lnk-card' },
            h('h3', {}, h('span', { class: 'lnk-status-dot' + (hostState.running ? ' on' : '') }), hostState.running ? t('running') : t('stopped')),
            h('div', { class: 'lnk-row' },
              h('label', { style: 'font-size:12px;color:var(--mu)' }, t('port')),
              portIn,
              hostState.running
                ? h('button', { onclick: async () => { if (api.linkStop) hostState = await api.linkStop() || { ...hostState, running: false }; paintBody(); } }, '■ ' + t('host_stop'))
                : h('button', { class: 'pr', onclick: async () => {
                  if (typeof api.linkStart !== 'function') { toast('Host unavailable on this build'); return; }
                  const r = await api.linkStart(Number(portIn.value) || 48250);
                  if (r && (r.ok || r.running)) { hostState = { ...hostState, ...r }; setTimeout(refreshHost, 700); }
                  else toast((r && (r.error || r.reason)) || t('start_fail'));
                  paintBody();
                } }, '▶ ' + t('host_start')),
              isAndroid && typeof api.linkRequestScreen === 'function' ? h('button', {
                onclick: async () => { await api.linkRequestScreen(); toast('Screen share permission requested'); setTimeout(refreshHost, 1200); }
              }, '📺 ' + t('screen_perm')) : null
            ),
            h('div', { class: 'lnk-pin-box' },
              h('div', {}, h('small', { style: 'display:block;color:var(--mu);font-size:11px' }, t('pin')), h('span', { class: 'lnk-pin-num' }, hostState.pin || '------')),
              hostState.running && api.linkRegenPin ? h('button', { onclick: async () => { hostState = { ...hostState, ...(await api.linkRegenPin()) }; paintBody(); } }, '↻ ' + t('regen')) : null
            ),
            h('div', { class: 'lnk-ip-list' },
              h('small', { style: 'color:var(--mu);font-size:11.5px' }, t('ip_addr')),
              ifaces.length
                ? ifaces.map(ifc => h('div', { class: 'lnk-ip-pill' },
                  h('span', {}, `${ifc.address || ifc.ip || '—'}:${hostState.port || 48250} (${ifc.name || 'LAN'})`),
                  h('button', { onclick: () => copyTxt(`${ifc.address || ifc.ip || ''}:${hostState.port || 48250}`) }, t('copy'))
                ))
                : h('div', { class: 'lnk-ip-pill' }, h('span', {}, '— (Connect Wi-Fi or turn on Hotspot)'))
            ),
            hostState.clients && hostState.clients.length ? h('small', { style: 'color:#34d399;font-weight:700' }, `✓ ${hostState.clients.length} connected client(s)`) : null
          ),
          h('div', { class: 'lnk-card' }, powerCard(false)),
          transport === 'bt' || isAndroid ? h('div', { class: 'lnk-card' },
            h('h3', {}, 'ᛒ ' + t('bt_devices')),
            h('div', { class: 'lnk-row' }, h('button', { onclick: loadBt }, '↻ ' + t('bt_scan'))),
            btList.length
              ? btList.map(d => h('div', { class: 'lnk-peer' }, h('span', {}, d.name || 'Device'), h('small', { style: 'direction:ltr;color:var(--mu)' }, d.address || '')))
              : h('small', { style: 'color:var(--mu)' }, isAndroid ? 'Tap Refresh Bluetooth to list paired devices.' : 'Enable Bluetooth Tethering on your phone to link via Bluetooth IP.')
          ) : null
        )
      );
    };

    const paintCtrl = () => {
      const cfg = loadRelayCfg();
      const ipIn = h('input', { placeholder: '192.168.1.10', value: peers[0] ? peers[0].ip : '', dir: 'ltr' });
      const portIn = h('input', { type: 'number', value: peers[0] ? String(peers[0].port || 48250) : '48250', style: 'max-width:105px', dir: 'ltr' });
      const pinIn = h('input', { placeholder: t('enter_pin'), maxlength: '6', style: 'max-width:130px;font-family:monospace;letter-spacing:2px', dir: 'ltr' });
      const urlIn = h('input', { placeholder: 'wss://your-server:8443', value: cfg.url || '', dir: 'ltr', style: 'flex:1;min-width:180px' });
      const roomIn = h('input', { placeholder: 'ABCD12', value: cfg.room || '', maxlength: '12', dir: 'ltr', style: 'max-width:130px;font-family:monospace;letter-spacing:2px;text-transform:uppercase' });
      const imgEl = h('img', { class: 'lnk-screen', alt: 'Remote screen', draggable: 'false' });
      const metricsEl = h('span', { class: 'lnk-metrics' }, conn.active ? '0 fps · 0 ms' : 'Offline');
      const wrap = h('div', { class: 'lnk-screen-wrap' });

      const mapPos = ev => {
        const rect = imgEl.getBoundingClientRect();
        if (!rect.width || !rect.height) return { x: 0.5, y: 0.5 };
        // object-fit: contain can leave empty bands; map only the visible image.
        const aspect = imgEl.naturalWidth && imgEl.naturalHeight ? imgEl.naturalWidth / imgEl.naturalHeight : rect.width / rect.height;
        const width = Math.min(rect.width, rect.height * aspect);
        const height = Math.min(rect.height, rect.width / aspect);
        const left = rect.left + (rect.width - width) / 2;
        const top = rect.top + (rect.height - height) / 2;
        return {
          x: Math.max(0, Math.min(1, (ev.clientX - left) / width)),
          y: Math.max(0, Math.min(1, (ev.clientY - top) / height))
        };
      };

      imgEl.addEventListener('pointerdown', ev => {
        if (!conn.active) return;
        ev.preventDefault();
        isDragging = true;
        try { imgEl.setPointerCapture(ev.pointerId); } catch {}
        const p = mapPos(ev);
        const btn = (rightClickNext || ev.button === 2) ? 'right' : 'left';
        rightClickNext = false;
        postInput({ type: 'down', x: p.x, y: p.y, btn });
      });
      imgEl.addEventListener('pointermove', ev => {
        if (!conn.active || !isDragging) return;
        const p = mapPos(ev);
        postInput({ type: 'move', x: p.x, y: p.y });
      });
      imgEl.addEventListener('pointerup', ev => {
        if (!conn.active || !isDragging) return;
        isDragging = false;
        const p = mapPos(ev);
        postInput({ type: 'up', x: p.x, y: p.y, btn: ev.button === 2 ? 'right' : 'left' });
      });
      imgEl.addEventListener('pointercancel', ev => {
        if (!conn.active || !isDragging) return;
        isDragging = false;
        const p = mapPos(ev);
        postInput({ type: 'up', x: p.x, y: p.y, btn: 'left' });
      });
      imgEl.addEventListener('contextmenu', ev => {
        ev.preventDefault();
        if (!conn.active) return;
        const p = mapPos(ev);
        postInput({ type: 'click', x: p.x, y: p.y, btn: 'right' });
      });
      imgEl.addEventListener('wheel', ev => {
        if (!conn.active) return;
        ev.preventDefault();
        postInput({ type: 'wheel', delta: ev.deltaY < 0 ? 120 : -120 });
      }, { passive: false });

      const gBtn = (lbl, key, cls = '') => h('button', {
        type: 'button', class: 'lnk-gbtn ' + cls,
        onpointerdown: e => { e.preventDefault(); e.stopPropagation(); if (key === 'lmb' || key === 'rmb') postInput({ type: 'click', x: 0.5, y: 0.5, btn: key === 'rmb' ? 'right' : 'left' }); else postInput({ type: 'key', key, dir: 'down' }); },
        onpointerup: e => { e.preventDefault(); e.stopPropagation(); if (key !== 'lmb' && key !== 'rmb') postInput({ type: 'key', key, dir: 'up' }); }
      }, lbl);

      const padOverlay = () => !padOpen ? null : h('div', { class: 'lnk-pad' },
        h('div', { class: 'lnk-dpad' },
          h('span', { class: 'lnk-gbtn blank' }), gBtn('W', 'w'), h('span', { class: 'lnk-gbtn blank' }),
          gBtn('A', 'a'), gBtn('S', 's'), gBtn('D', 'd'),
          h('span', { class: 'lnk-gbtn blank' }), gBtn('↓', 'down'), h('span', { class: 'lnk-gbtn blank' })
        ),
        h('div', { class: 'lnk-abxy' },
          gBtn('ESC', 'esc'), gBtn('SHIFT', 'shift'), gBtn('R', 'r'),
          gBtn('E', 'e'), gBtn('F', 'f'), gBtn('LMB', 'lmb', 'fire'),
          gBtn('SPC', 'space', 'fire'), gBtn('ENT', 'enter'), gBtn('RMB', 'rmb')
        )
      );

      const generation = frameGeneration;
      let failures = 0;
      const pumpFrame = async () => {
        if (!conn.active || generation !== frameGeneration) return;
        if (document.hidden) { frameTimer = setTimeout(pumpFrame, 1000); return; }
        const t0 = Date.now();
        try {
          const res = await linkFetch(`/api/frame?w=${scaleW}&q=${quality}&_=${t0}`, { headers: { Authorization: `Bearer ${conn.token}` } });
          if (res.status === 401 && generation === frameGeneration && conn.active) {
            const relay = conn.net === 'internet';
            conn.active = false; conn.token = ''; stopPolling();
            if (relay) relayClose();
            toast(lang === 'fa' ? 'نشست منقضی یا لغو شد؛ دوباره جفت شوید.' : lang === 'ar' ? 'انتهت الجلسة أو أُلغيت؛ أعد الاقتران.' : 'Session expired or revoked; pair again.');
            paintBody();
            return;
          }
          if (!res.ok) throw new Error('Frame unavailable');
          {
            const blob = await res.blob();
            if (!conn.active || generation !== frameGeneration) return;
            failures = 0;
            const nextUrl = URL.createObjectURL(blob);
            imgEl.src = nextUrl;
            if (activeBlobUrl) URL.revokeObjectURL(activeBlobUrl);
            activeBlobUrl = nextUrl;
            conn.rtt = Date.now() - t0;
            fpsCounter++;
            const now = Date.now();
            if (now - fpsAt >= 1000) {
              conn.fps = Math.round(fpsCounter * 1000 / (now - fpsAt));
              fpsCounter = 0; fpsAt = now;
            }
            metricsEl.textContent = `${conn.fps} fps · ${conn.rtt} ms`;
          }
        } catch {
          failures++;
          metricsEl.textContent = 'Reconnecting…';
        }
        if (conn.active && generation === frameGeneration) {
          const delay = failures ? Math.min(5000, 250 * Math.pow(2, Math.min(failures - 1, 5)))
            : Math.max(0, Math.round(1000 / targetFps) - (Date.now() - t0));
          frameTimer = setTimeout(pumpFrame, delay);
        }
      };

      const doConnect = async () => {
        const pin = pinIn.value.trim();
        if (!pin) { toast('Enter 6-digit PIN'); return; }
        if (transport === 'internet') {
          const url = urlIn.value.trim(), room = roomIn.value.trim().toUpperCase();
          if (!url || !room) { toast(t('relay_url') + ' / ' + t('relay_room')); return; }
          saveRelayCfg({ url, room });
          try {
            await relayConnect(url, room, relayCtlOnMessage);
          } catch { toast(t('relay_fail')); return; }
          try {
            const r = await relayRequest('POST', '/api/pair', {
              headers: { 'Content-Type': 'application/json' },
              body: { pin, name: isAndroid ? 'Android Phone' : 'Windows PC' }
            });
            const j = await r.json();
            if (!r.ok || !j || !j.ok || typeof j.token !== 'string' || !j.token) { relayClose(); toast((j && j.error) || 'Pairing failed'); return; }
            conn = { active: true, net: 'internet', baseUrl: '', token: j.token, peerName: j.name || room, peerPlatform: j.platform || '', rtt: 0, fps: 0 };
            peers = [{ ip: 'relay:' + room, port: 0, name: j.name || room }, ...peers.filter(p => p.ip !== 'relay:' + room)];
            savePeers(peers);
            toast(`✓ ${t('connected')}: ${conn.peerName}`);
            paintBody();
          } catch (e) { toast(t('relay_fail')); }
          return;
        }
        const ip = ipIn.value.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
        const port = Number(portIn.value) || 48250;
        if (!ip) { toast('Enter IP & 6-digit PIN'); return; }
        const base = `http://${ip}:${port}`;
        try {
          const r = await fetch(`${base}/api/pair`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ pin, name: isAndroid ? 'Android Phone' : 'Windows PC' })
          });
          const j = await r.json();
          if (!r.ok || !j || !j.ok || typeof j.token !== 'string' || !j.token) { toast((j && j.error) || 'Pairing failed'); return; }
          conn = { active: true, net: 'lan', baseUrl: base, token: j.token, peerName: j.name || ip, peerPlatform: j.platform || '', rtt: 0, fps: 0 };
          peers = [{ ip, port, name: j.name || ip }, ...peers.filter(p => p.ip !== ip || p.port !== port)];
          savePeers(peers);
          toast(`✓ ${t('connected')}: ${conn.peerName}`);
          paintBody();
        } catch {
          toast('Cannot reach host. Check Wi-Fi / Hotspot / Firewall — or switch to Internet (Relay).');
        }
      };

      const doDisconnect = async () => {
        if (!conn.active) return;
        // Capture the request before switching off the controller. If the network
        // is already down the host may retain it until absolute session expiry.
        const net = conn.net, relaySocket = relayMod.ws;
        const request = linkFetch('/api/unpair', {method:'POST', headers:{Authorization:`Bearer ${conn.token}`}});
        conn.active = false;
        conn.token = '';
        stopPolling();
        paintBody();
        let revoked = false;
        let timer;
        try {
          const response = await Promise.race([
            request, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), 1500); })
          ]);
          revoked = response.ok;
        } catch {} finally { clearTimeout(timer); }
        if (net === 'internet' && relayMod.ws === relaySocket) relayClose();
        if (!revoked) toast(lang === 'fa' ? 'قطع شد؛ لغو نشست در میزبان تأیید نشد.' : lang === 'ar' ? 'انقطع الاتصال؛ لم يتم تأكيد إلغاء الجلسة على المضيف.' : 'Disconnected; host session revocation was not confirmed.');
      };

      wrap.replaceChildren(
        conn.active ? imgEl : h('div', { class: 'lnk-empty' }, transport === 'internet'
          ? '🌐 Enter the Relay URL, Room code and the host’s 6-digit PIN, then tap Connect.'
          : '⇆ Enter the Host IP & 6-digit Pairing PIN above, then tap Connect.'),
        conn.active ? padOverlay() : null
      );

      body.replaceChildren(
        h('div', { class: 'lnk-grid' },
          transportCard(),
          h('div', { class: 'lnk-card' },
            h('h3', {}, h('span', { class: 'lnk-status-dot' + (conn.active ? ' on' : '') }), conn.active ? `${t('connected')} · ${conn.peerName}` : t('connect')),
            transport === 'internet'
              ? h('div', {}, h('div', { class: 'lnk-row' }, urlIn), h('div', { class: 'lnk-row' },
                roomIn,
                h('button', { onclick: () => { roomIn.value = Math.random().toString(36).slice(2, 8).toUpperCase(); saveRelayCfg({ url: urlIn.value.trim(), room: roomIn.value }); } }, '🎲 ' + t('gen'))
              ))
              : h('div', { class: 'lnk-row' }, ipIn, portIn),
            h('div', { class: 'lnk-row' }, pinIn),
            h('div', { class: 'lnk-row' },
              conn.active
                ? h('button', { onclick: doDisconnect }, '■ ' + t('disconnect'))
                : h('button', { class: 'pr', onclick: doConnect }, '⇆ ' + t('connect')),
              h('select', { onchange: e => { quality = Number(e.target.value); } },
                [['40', 'Fast (40%)'], ['55', 'Balanced (55%)'], ['80', 'HD (80%)']].map(([v, l]) => h('option', { value: v, selected: String(quality) === v }, l))
              ),
              h('select', { onchange: e => { targetFps = Number(e.target.value); } },
                [['8', '8 FPS'], ['15', '15 FPS'], ['24', '24 FPS'], ['30', '30 FPS'], ['60', '60 FPS'], ['90', '90 FPS'], ['120', '120 FPS']].map(([v, l]) => h('option', { value: v, selected: String(targetFps) === v }, l))
              )
            ),
            h('small', { style: 'color:var(--mu);font-size:11.5px' }, t('saved_peers')),
            peers.length
              ? peers.map(p => h('div', { class: 'lnk-peer', onclick: () => { if (p.ip && !p.ip.startsWith('relay:')) { ipIn.value = p.ip; portIn.value = String(p.port || 48250); } pinIn.focus(); } },
                h('span', {}, p.name || p.ip),
                h('small', { style: 'direction:ltr;color:var(--mu)' }, p.port ? `${p.ip}:${p.port}` : String(p.ip))
              ))
              : h('small', { style: 'color:var(--mu)' }, t('no_peers'))
          ),
          conn.active ? h('div', { class: 'lnk-card' }, powerCard(true)) : null
        ),
        h('div', { class: 'lnk-stage-card', style: 'margin-top:10px' },
          h('div', { class: 'lnk-stage-bar' },
            h('button', { class: padOpen ? 'on' : '', onclick: () => { padOpen = !padOpen; paintBody(); } }, '🎮 ' + t('gamepad')),
            h('button', { class: rightClickNext ? 'on' : '', onclick: () => { rightClickNext = !rightClickNext; paintBody(); } }, '🖱 ' + t('right_clk')),
            h('button', { onclick: () => { const s = prompt('Type text to send:'); if (s) postInput({ type: 'text', text: s }); } }, '⌨ ' + t('send_text')),
            h('button', { onclick: () => postInput({ type: 'key', key: 'esc' }) }, 'Esc'),
            h('button', { onclick: () => postInput({ type: 'key', key: 'win' }) }, 'Win/Home'),
            h('button', { onclick: () => postInput({ type: 'combo', keys: ['alt', 'tab'] }) }, 'Alt+Tab'),
            h('button', { onclick: async () => { if (!conn.active) return; try { const r = await linkFetch('/api/clip', { headers: { Authorization: `Bearer ${conn.token}` } }); const j = await r.json(); if (j && j.text) { await copyTxt(j.text); } } catch {} } }, '⤓ ' + t('pull_clip')),
            h('button', { onclick: async () => { if (!conn.active) return; try { const txt = await (api.clipRead ? api.clipRead() : navigator.clipboard.readText()); const r = await linkFetch('/api/clip', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${conn.token}` }, body: JSON.stringify({ text: String(txt || '') }) }); if (!r.ok) throw new Error('Clipboard transfer failed'); toast('✓ Sent'); } catch {} } }, '⤒ ' + t('push_clip')),
            h('button', { onclick: () => { if (wrap.requestFullscreen) wrap.requestFullscreen().catch(() => {}); } }, '⛶ ' + t('fullscreen')),
            metricsEl
          ),
          wrap
        )
      );

      if (conn.active) frameTimer = setTimeout(pumpFrame, 0);
    };

    const paintBody = () => { stopPolling(); if (mode === 'host') paintHost(); else paintCtrl(); };
    const paint = () => { root.replaceChildren(paintHero(), body); paintBody(); };
    paint();

    // Host status polling (keeps IP/PIN/clients fresh + repaints relay status changes)
    hostTimer = setInterval(() => { if (mode === 'host') refreshHost(); }, 4000);

    return root;
  }

  window.ESMAIRO_LINK = { render, clearCleanup, relayClose };
})();
