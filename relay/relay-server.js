// ESMAIRO Link — minimal Internet relay server (ZERO dependencies, Node >= 16)
// Pairs exactly two devices per room code and pipes their JSON messages both ways.
//
//   node relay-server.js [port]        # default port 8443
//
// Both devices open:  ws://YOUR-SERVER:PORT/ws?room=CODE
// (use wss:// behind any TLS terminator / reverse proxy)
//
// See README.md for exposure options (VPS, tunnel, etc).

const http = require('http');
const crypto = require('crypto');

const PORT = Number(process.argv[2] || process.env.RELAY_PORT || 8443);
const MAX_PER_ROOM = 2;
const rooms = new Map(); // room code -> Set<state>

function acceptKey(key) {
  return crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
}

function encodeFrame(str) {
  const payload = Buffer.from(str, 'utf8');
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.from([0x81, len]);
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x81; header[1] = 126; header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x81; header[1] = 127; header.writeUInt32BE(0, 2); header.writeUInt32BE(len, 6);
  }
  return Buffer.concat([header, payload]);
}

function sendTo(state, obj) {
  if (state && state.sock && state.sock.writable) {
    try { state.sock.write(encodeFrame(typeof obj === 'string' ? obj : JSON.stringify(obj))); } catch {}
  }
}

function parseFrames(state) {
  for (;;) {
    const b = state.buf;
    if (b.length < 2) return;
    const opcode = b[0] & 0x0f;
    const masked = (b[1] & 0x80) !== 0;
    let len = b[1] & 0x7f;
    let off = 2;
    if (len === 126) {
      if (b.length < 4) return;
      len = b.readUInt16BE(2); off = 4;
    } else if (len === 127) {
      if (b.length < 10) return;
      const hi = b.readUInt32BE(2);
      if (hi !== 0) { try { state.sock.destroy(); } catch {} return; } // >4GB — not ours
      len = b.readUInt32BE(6); off = 10;
    }
    const maskLen = masked ? 4 : 0;
    if (b.length < off + maskLen + len) return;
    let payload = Buffer.from(b.subarray(off + maskLen, off + maskLen + len));
    if (masked) {
      const mask = b.subarray(off, off + 4);
      for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i % 4];
    }
    state.buf = b.subarray(off + maskLen + len);

    if (opcode === 0x8) { // close
      try { state.sock.end(); } catch {}
      return;
    }
    if (opcode === 0x9) { // ping -> pong
      if (state.sock.writable) {
        const pong = Buffer.concat([Buffer.from([0x8a, payload.length]), payload]);
        try { state.sock.write(pong); } catch {}
      }
      continue;
    }
    if (opcode === 0x1) { // text — pure pipe to the other device in the room
      const peer = state.peer;
      if (peer && peer.sock && peer.sock.writable) {
        try { peer.sock.write(encodeFrame(payload.toString('utf8'))); } catch {}
      } else {
        sendTo(state, { t: 'err', msg: 'peer_left' });
      }
      continue;
    }
    // ignore binary/continuation — protocol is JSON text only
  }
}

function drop(state) {
  const set = rooms.get(state.room);
  if (set) {
    set.delete(state);
    if (state.peer) { state.peer.peer = null; sendTo(state.peer, { t: 'err', msg: 'peer_left' }); }
    if (!set.size) rooms.delete(state.room);
  }
}

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('ESMAIRO Link relay — connect via WebSocket: /ws?room=YOUR-CODE\n');
});

server.on('upgrade', (req, socket) => {
  const key = req.headers['sec-websocket-key'];
  if (!key) { try { socket.write('HTTP/1.1 400 Bad Request\r\n\r\n'); } catch {} socket.destroy(); return; }
  let room = '';
  try { room = (new URL(req.url || '/', 'http://x').searchParams.get('room') || '').trim().toUpperCase().slice(0, 16); } catch {}
  if (!room) { try { socket.write('HTTP/1.1 400 Bad Request\r\n\r\n'); } catch {} socket.destroy(); return; }

  try {
    socket.write(
      'HTTP/1.1 101 Switching Protocols\r\n' +
      'Upgrade: websocket\r\n' +
      'Connection: Upgrade\r\n' +
      'Sec-WebSocket-Accept: ' + acceptKey(key) + '\r\n' +
      '\r\n'
    );
  } catch { try { socket.destroy(); } catch {} return; }
  socket.setNoDelay(true);

  let set = rooms.get(room);
  if (!set) { set = new Set(); rooms.set(room, set); }
  if (set.size >= MAX_PER_ROOM) {
    sendTo({ sock: socket }, { t: 'err', msg: 'room_full' });
    setTimeout(() => { try { socket.destroy(); } catch {} }, 400);
    return;
  }

  const state = { sock: socket, buf: Buffer.alloc(0), room, peer: null };
  set.add(state);
  if (set.size === 2) {
    const [a, b] = [...set];
    a.peer = b; b.peer = a;
    sendTo(a, { t: 'paired' });
    sendTo(b, { t: 'paired' });
  }

  socket.on('data', (d) => {
    try {
      state.buf = Buffer.concat([state.buf, d]);
      if (state.buf.length > 16 * 1024 * 1024) { try { state.sock.destroy(); } catch {} return; }
      parseFrames(state);
    } catch {}
  });
  socket.on('close', () => drop(state));
  socket.on('error', () => drop(state));
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`ESMAIRO relay listening on 0.0.0.0:${PORT}  (ws://<this-host>:${PORT}/ws?room=CODE)`);
});
server.on('error', (e) => {
  console.error('relay failed to start:', e.message);
  process.exit(1);
});
