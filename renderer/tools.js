// ESMAIRO Hub — 22 Built-in Offline-First Real Utility Tools (EN / FA / AR)
// Zero eval(), zero remote JS, zero untrusted innerHTML. Uses safe DOM creation.
(function () {
  const esc = s => String(s ?? '');
  const storeGet = (k, def) => { try { const v = localStorage.getItem('eh_tool_' + k); return v ? JSON.parse(v) : def; } catch { return def; } };
  const storeSet = (k, v) => { try { localStorage.setItem('eh_tool_' + k, JSON.stringify(v)); } catch {} };
  const cp = (txt, toast) => {
    const s = String(txt ?? '');
    if (window.api && window.api.clipWrite) window.api.clipWrite(s);
    else if (navigator.clipboard) navigator.clipboard.writeText(s).catch(() => {});
    if (toast) toast('✓ ' + s.slice(0, 28));
  };
  const numStr = (n, d = 6) => Number.isFinite(n) ? String(Number(n.toFixed(d))) : '—';
  const fmtBytes = n => { if (!Number.isFinite(n) || n < 0) return '—'; const u = ['B', 'KB', 'MB', 'GB', 'TB']; let i = 0; while (n >= 1024 && i < 4) { n /= 1024; i++; } return n.toFixed(i ? 1 : 0) + ' ' + u[i]; };

  // Safe recursive-descent math parser (NO eval / Function!)
  function evalMath(expr) {
    const s = String(expr || '').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/π/g, 'pi').replace(/\s+/g, '');
    if (!s) throw new Error('empty');
    let i = 0;
    const peek = () => s[i];
    const eat = c => { if (s[i] === c) { i++; return true; } return false; };
    const FNS = {
      sin: x => Math.sin(x), cos: x => Math.cos(x), tan: x => Math.tan(x),
      sind: x => Math.sin(x * Math.PI / 180), cosd: x => Math.cos(x * Math.PI / 180), tand: x => Math.tan(x * Math.PI / 180),
      asin: x => Math.asin(x), acos: x => Math.acos(x), atan: x => Math.atan(x),
      sqrt: x => Math.sqrt(x), cbrt: x => Math.cbrt(x), abs: x => Math.abs(x),
      ln: x => Math.log(x), log: x => Math.log10(x), exp: x => Math.exp(x),
      floor: x => Math.floor(x), ceil: x => Math.ceil(x), round: x => Math.round(x)
    };
    const CONSTS = { pi: Math.PI, e: Math.E };
    function parseAdd() {
      let v = parseMul();
      while (peek() === '+' || peek() === '-') { const op = s[i++]; const r = parseMul(); v = op === '+' ? v + r : v - r; }
      return v;
    }
    function parseMul() {
      let v = parsePow();
      while (peek() === '*' || peek() === '/' || peek() === '%') { const op = s[i++]; const r = parsePow(); v = op === '*' ? v * r : op === '/' ? v / r : v % r; }
      return v;
    }
    function parsePow() {
      let v = parseUnary();
      if (eat('^')) v = Math.pow(v, parsePow());
      return v;
    }
    function parseUnary() {
      if (eat('+')) return parseUnary();
      if (eat('-')) return -parseUnary();
      return parseAtom();
    }
    function parseAtom() {
      if (eat('(')) { const v = parseAdd(); if (!eat(')')) throw new Error('paren'); return v; }
      const mNum = /^\d*(?:\.\d+)?/.exec(s.slice(i));
      if (mNum && mNum[0]) { i += mNum[0].length; return parseFloat(mNum[0]); }
      const mId = /^[a-zA-Z]+/.exec(s.slice(i));
      if (mId) {
        const name = mId[0].toLowerCase(); i += name.length;
        if (name in CONSTS) return CONSTS[name];
        if (name in FNS && eat('(')) { const arg = parseAdd(); if (!eat(')')) throw new Error('paren'); return FNS[name](arg); }
        throw new Error('fn:' + name);
      }
      throw new Error('syntax');
    }
    const res = parseAdd();
    if (i !== s.length || !Number.isFinite(res)) throw new Error('syntax');
    return res;
  }

  // Accurate Jalali <-> Gregorian <-> Tabular Hijri conversion
  const div = (a, b) => Math.trunc(a / b);
  function g2j(gy, gm, gd) {
    const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
    let gy2 = gm > 2 ? gy + 1 : gy;
    let days = 355666 + 365 * gy + div(gy2 + 3, 4) - div(gy2 + 99, 100) + div(gy2 + 399, 400) + gd + g_d_m[gm - 1];
    let jy = -1595 + 33 * div(days, 12053); days %= 12053;
    jy += 4 * div(days, 1461); days %= 1461;
    if (days > 365) { jy += div(days - 1, 365); days = (days - 1) % 365; }
    const jm = days < 186 ? 1 + div(days, 31) : 7 + div(days - 186, 30);
    const jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
    return [jy, jm, jd];
  }
  function j2g(jy, jm, jd) {
    let jy1 = jy + 1595;
    let days = -355668 + 365 * jy1 + div(jy1, 33) * 8 + div((jy1 % 33) + 3, 4) + jd + (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);
    let gy = 400 * div(days, 146097); days %= 146097;
    if (days > 36524) { gy += 100 * div(--days, 36524); days %= 36524; if (days >= 365) days++; }
    gy += 4 * div(days, 1461); days %= 1461;
    if (days > 365) { gy += div(days - 1, 365); days = (days - 1) % 365; }
    let gd = days + 1;
    const sal_a = [0, 31, (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    let gm = 0; while (gm < 13 && gd > sal_a[gm]) { gd -= sal_a[gm]; gm++; }
    return [gy, gm, gd];
  }
  function g2h(gy, gm, gd) {
    const jd = Math.floor((1461 * (gy + 4800 + div(gm - 14, 12))) / 4)
      + div(367 * (gm - 2 - 12 * div(gm - 14, 12)), 12)
      - div(3 * div(gy + 4900 + div(gm - 14, 12), 100), 4) + gd - 32075;
    let l = jd - 1948440 + 10632;
    const n = div(l - 1, 10631); l = l - 10631 * n + 354;
    const j = div(10985 - l, 5316) * div(50 * l, 17719) + div(l, 5670) * div(43 * l, 15238);
    l = l - div(30 - j, 15) * div(17719 * j, 50) - div(j, 16) * div(15238 * j, 43) + 29;
    const hm = div(24 * l, 709), hd = l - div(709 * hm, 24), hy = 30 * n + j - 30;
    return [hy, hm, hd];
  }

  // Real ISO/IEC 18004 Byte-mode QR Code Generator (Versions 1–10, Error Correction L)
  const QR_EC_L = [
    null,
    [19, 7, 1, 19, 0, 0, []],
    [34, 10, 1, 34, 0, 0, [6, 18]],
    [55, 15, 1, 55, 0, 0, [6, 22]],
    [80, 20, 1, 80, 0, 0, [6, 26]],
    [108, 26, 1, 108, 0, 0, [6, 30]],
    [136, 18, 2, 68, 0, 0, [6, 34]],
    [156, 20, 2, 78, 0, 0, [6, 22, 38]],
    [194, 24, 2, 97, 0, 0, [6, 24, 42]],
    [232, 30, 2, 116, 0, 0, [6, 26, 46]],
    [274, 18, 2, 68, 2, 69, [6, 28, 50]]
  ];
  const GF_EXP = new Uint8Array(512), GF_LOG = new Uint8Array(256);
  (() => { let x = 1; for (let i = 0; i < 255; i++) { GF_EXP[i] = x; GF_LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; } for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255]; })();
  const gfMul = (a, b) => (a && b) ? GF_EXP[GF_LOG[a] + GF_LOG[b]] : 0;
  function rsPoly(deg) {
    let p = [1];
    for (let i = 0; i < deg; i++) {
      const q = new Array(p.length + 1).fill(0);
      for (let j = 0; j < p.length; j++) { q[j] ^= p[j]; q[j + 1] ^= gfMul(p[j], GF_EXP[i]); }
      p = q;
    }
    return p;
  }
  function rsEncode(data, ecLen) {
    const gen = rsPoly(ecLen), res = new Uint8Array(data.length + ecLen);
    res.set(data);
    for (let i = 0; i < data.length; i++) {
      const f = res[i];
      if (f) for (let j = 0; j < gen.length; j++) res[i + j] ^= gfMul(gen[j], f);
    }
    return Array.from(res.slice(data.length));
  }
  function bchFormat(fmt5) {
    let d = fmt5 << 10;
    for (let i = 14; i >= 10; i--) if (d & (1 << i)) d ^= (0x537 << (i - 10));
    return ((fmt5 << 10) | d) ^ 0x5412;
  }
  function bchVersion(ver) {
    let d = ver << 12;
    for (let i = 17; i >= 12; i--) if (d & (1 << i)) d ^= (0x1f25 << (i - 12));
    return (ver << 12) | d;
  }
  function makeQR(text) {
    const bytes = new TextEncoder().encode(String(text || ''));
    let ver = 1;
    while (ver <= 10) {
      const cap = QR_EC_L[ver][0];
      const hdrBits = ver < 10 ? 12 : 20;
      if (Math.ceil((hdrBits + bytes.length * 8) / 8) <= cap) break;
      ver++;
    }
    if (ver > 10) return null;
    const [totalData, ecPerBlk, g1Blks, g1Len, g2Blks, g2Len, aligns] = QR_EC_L[ver];
    const bits = [];
    const pushBits = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); };
    pushBits(0b0100, 4); // Byte mode
    pushBits(bytes.length, ver < 10 ? 8 : 16);
    for (const b of bytes) pushBits(b, 8);
    const maxBits = totalData * 8;
    for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) {
      let by = 0; for (let k = 0; k < 8; k++) by = (by << 1) | bits[i + k]; data.push(by);
    }
    const pads = [0xec, 0x11]; let pi = 0;
    while (data.length < totalData) data.push(pads[pi++ & 1]);
    // Split blocks + RS ECC + interleave
    const dataBlks = [], ecBlks = [];
    let off = 0;
    for (let i = 0; i < g1Blks; i++) { const b = data.slice(off, off + g1Len); off += g1Len; dataBlks.push(b); ecBlks.push(rsEncode(b, ecPerBlk)); }
    for (let i = 0; i < g2Blks; i++) { const b = data.slice(off, off + g2Len); off += g2Len; dataBlks.push(b); ecBlks.push(rsEncode(b, ecPerBlk)); }
    const stream = [];
    const maxLen = Math.max(g1Len, g2Len);
    for (let i = 0; i < maxLen; i++) for (const b of dataBlks) if (i < b.length) stream.push(b[i]);
    for (let i = 0; i < ecPerBlk; i++) for (const e of ecBlks) if (i < e.length) stream.push(e[i]);
    const size = ver * 4 + 17;
    const mat = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));
    const setF = (r, c, v) => { if (r >= 0 && c >= 0 && r < size && c < size) { mat[r][c] = v ? 1 : 0; isFunc[r][c] = 1; } };
    const finder = (r0, c0) => {
      for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
        const inside = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const dark = inside && (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
        setF(r0 + r, c0 + c, dark);
      }
    };
    finder(0, 0); finder(0, size - 7); finder(size - 7, 0);
    for (let i = 8; i < size - 8; i++) { setF(6, i, i % 2 === 0); setF(i, 6, i % 2 === 0); }
    for (const r of aligns) for (const c of aligns) {
      if ((r === 6 && c === 6) || (r === 6 && c === size - 7) || (r === size - 7 && c === 6)) continue;
      for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) setF(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
    }
    setF(size - 8, 8, 1); // dark module
    // Reserve format info cells
    for (let i = 0; i <= 8; i++) { if (!isFunc[8][i]) setF(8, i, 0); if (!isFunc[i][8]) setF(i, 8, 0); }
    for (let i = 0; i < 8; i++) { setF(8, size - 1 - i, 0); if (i < 7) setF(size - 1 - i, 8, 0); }
    if (ver >= 7) {
      const vb = bchVersion(ver);
      for (let i = 0; i < 18; i++) {
        const b = (vb >>> i) & 1;
        setF(Math.floor(i / 3), size - 11 + (i % 3), b);
        setF(size - 11 + (i % 3), Math.floor(i / 3), b);
      }
    }
    // Zig-zag data placement
    const bitStream = [];
    for (const by of stream) for (let i = 7; i >= 0; i--) bitStream.push((by >>> i) & 1);
    let bi = 0, up = true;
    for (let col = size - 1; col >= 1; col -= 2) {
      if (col === 6) col = 5;
      for (let step = 0; step < size; step++) {
        const r = up ? size - 1 - step : step;
        for (const dx of [0, -1]) {
          const c = col + dx;
          if (isFunc[r][c]) continue;
          const bit = bi < bitStream.length ? bitStream[bi++] : 0;
          mat[r][c] = bit ^ ((r + c) % 2 === 0 ? 1 : 0); // Mask 0
        }
      }
      up = !up;
    }
    // Format info for ECC-L (01) + Mask 0 (000) => 0b01000 => 0x77c4 (MSB first per ISO/IEC 18004)
    const fb = bchFormat(0b01000);
    const coordsA = [[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[8,7],[8,8],[7,8],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8]];
    const coordsB = [[size-1,8],[size-2,8],[size-3,8],[size-4,8],[size-5,8],[size-6,8],[size-7,8],[8,size-8],[8,size-7],[8,size-6],[8,size-5],[8,size-4],[8,size-3],[8,size-2],[8,size-1]];
    for (let i = 0; i < 15; i++) {
      const bit = (fb >>> (14 - i)) & 1;
      mat[coordsA[i][0]][coordsA[i][1]] = bit;
      mat[coordsB[i][0]][coordsB[i][1]] = bit;
    }
    return { size, mat };
  }

  // Color helpers
  function hexToRgb(hex) {
    let s = String(hex || '').replace(/[^0-9a-f]/gi, '');
    if (s.length === 3) s = s.split('').map(x => x + x).join('');
    if (s.length !== 6) return [56, 189, 248];
    return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
  }
  const rgbToHex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
    if (mx === mn) return [0, 0, Math.round(l * 100)];
    const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    let h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [Math.round(h * 60), Math.round(s * 100), Math.round(l * 100)];
  }
  function rgbToCmyk(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const k = 1 - Math.max(r, g, b);
    if (k >= 1) return [0, 0, 0, 100];
    return [Math.round((1 - r - k) / (1 - k) * 100), Math.round((1 - g - k) / (1 - k) * 100), Math.round((1 - b - k) / (1 - k) * 100), Math.round(k * 100)];
  }
  const relLum = ([r, g, b]) => {
    const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const contrastRatio = (c1, c2) => {
    const l1 = relLum(hexToRgb(c1)), l2 = relLum(hexToRgb(c2));
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };

  // Safe Markdown -> DOM renderer (ZERO innerHTML!)
  function renderMdSafe(src, h) {
    const frag = document.createElement('div');
    frag.className = 'md-prev';
    const lines = String(src || '').replace(/\r\n/g, '\n').split('\n');
    const inline = (el, txt) => {
      const re = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\))/g;
      let last = 0, m;
      while ((m = re.exec(txt)) !== null) {
        if (m.index > last) el.appendChild(document.createTextNode(txt.slice(last, m.index)));
        const tok = m[0];
        if (tok.startsWith('`')) el.appendChild(h('code', {}, tok.slice(1, -1)));
        else if (tok.startsWith('**')) el.appendChild(h('strong', {}, tok.slice(2, -2)));
        else if (tok.startsWith('*')) el.appendChild(h('em', {}, tok.slice(1, -1)));
        else if (m[2] && m[3]) el.appendChild(h('a', { href: m[3], target: '_blank', rel: 'noopener noreferrer' }, m[2]));
        last = re.lastIndex;
      }
      if (last < txt.length) el.appendChild(document.createTextNode(txt.slice(last)));
    };
    let inCode = false, codeBuf = [];
    for (const ln of lines) {
      if (ln.startsWith('```')) {
        if (inCode) { frag.appendChild(h('pre', {}, h('code', {}, codeBuf.join('\n')))); codeBuf = []; inCode = false; }
        else inCode = true;
        continue;
      }
      if (inCode) { codeBuf.push(ln); continue; }
      if (/^---+$/.test(ln.trim())) { frag.appendChild(h('hr')); continue; }
      const mh = /^(#{1,4})\s+(.*)/.exec(ln);
      if (mh) { const el = h('h' + mh[1].length); inline(el, mh[2]); frag.appendChild(el); continue; }
      if (/^>\s?/.test(ln)) { const el = h('blockquote'); inline(el, ln.replace(/^>\s?/, '')); frag.appendChild(el); continue; }
      if (/^[-*+]\s+/.test(ln)) { const el = h('div', { class: 'md-li' }, '• '); inline(el, ln.replace(/^[-*+]\s+/, '')); frag.appendChild(el); continue; }
      if (!ln.trim()) { frag.appendChild(h('div', { style: 'height:8px' })); continue; }
      const p = h('p'); inline(p, ln); frag.appendChild(p);
    }
    if (inCode && codeBuf.length) frag.appendChild(h('pre', {}, h('code', {}, codeBuf.join('\n'))));
    return frag;
  }

  // Persian/Arabic digits & normalization helpers
  const FA_D = '۰۱۲۳۴۵۶۷۸۹', AR_D = '٠١٢٣٤٥٦٧٨٩';
  const toEnDigits = s => String(s).replace(/[۰-۹]/g, d => FA_D.indexOf(d)).replace(/[٠-٩]/g, d => AR_D.indexOf(d));
  const toFaDigits = s => toEnDigits(s).replace(/\d/g, d => FA_D[+d]);
  const toArDigits = s => toEnDigits(s).replace(/\d/g, d => AR_D[+d]);
  const normalizeFa = s => String(s).replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/ة/g, 'ه').replace(/أ|إ|آ/g, 'آ').replace(/\u200c{2,}/g, '\u200c');

  // ---------- tool catalog metadata ----------
  const META = [
    ['calc', 'calculator', 'math'], ['units', 'ruler', 'math'], ['base', 'binary', 'dev'],
    ['fin', 'percent', 'math'], ['calendar', 'calendar', 'math'], ['clock', 'clock', 'prod'],
    ['timer', 'timer', 'prod'], ['notes', 'note', 'prod'], ['todo', 'checklist', 'prod'],
    ['clip', 'clipboard', 'prod'], ['text', 'textTool', 'dev'], ['json', 'braces', 'dev'],
    ['regex', 'regex', 'dev'], ['hash', 'hash', 'dev'], ['pass', 'shield', 'sec'],
    ['color', 'palette', 'media'], ['qr', 'qr', 'web'], ['imgtool', 'imageTool', 'media'],
    ['md', 'markdown', 'dev'], ['net', 'wifi', 'sys'], ['screen', 'monitor', 'media'],
    ['disk', 'diskScan', 'sys']
  ];

  // Shared live cleanup hook when user leaves a tool
  let activeCleanup = null;
  function clearCleanup() { if (activeCleanup) { try { activeCleanup(); } catch {} activeCleanup = null; } }

  // ---------- individual tool renderers ----------
  function renderTool(k, ctx) {
    clearCleanup();
    const { h, toast, lang } = ctx;
    const L = (en, fa, ar) => lang === 'fa' ? fa : lang === 'ar' ? ar : en;
    const wrap = (...ch) => h('div', { class: 'ut-wrap' }, ...ch);
    const card = (title, ...ch) => h('section', { class: 'card ut-card' }, title ? h('h3', {}, title) : null, ...ch);
    const row = (...ch) => h('div', { class: 'row ut-row' }, ...ch);
    const btn = (lbl, fn, cls = '') => h('button', { type: 'button', class: cls, onclick: fn }, lbl);
    const copyBtn = get => btn('📋 ' + L('Copy', 'کپی', 'نسخ'), () => cp(get(), toast));
    const sel = (opts, val, fn) => {
      const s = h('select', { onchange: e => fn(e.target.value) }, opts.map(([v, l]) => h('option', { value: v, selected: String(v) === String(val) }, l)));
      return s;
    };

    // 1. Scientific Calculator
    if (k === 'calc') {
      const hist = storeGet('calc_hist', []);
      const inp = h('input', { class: 'ut-big ltr-in', placeholder: '(12 + 8) * sqrt(16) + sin(0)', dir: 'ltr' });
      const out = h('div', { class: 'ut-out ltr-in' }, '0');
      const hbox = h('div', { class: 'ut-list' });
      const paintH = () => hbox.replaceChildren(...hist.slice(0, 12).map(([e, r]) =>
        h('div', { class: 'ut-hi', onclick: () => { inp.value = e; out.textContent = r; } }, h('span', { class: 'mu ltr-in' }, e), h('b', { class: 'ltr-in' }, '= ' + r))
      ));
      const calc = (push = true) => {
        try {
          const r = evalMath(inp.value);
          const rs = numStr(r, 10);
          out.textContent = rs; out.classList.remove('err');
          if (push && inp.value.trim()) { hist.unshift([inp.value.trim(), rs]); hist.length = Math.min(hist.length, 30); storeSet('calc_hist', hist); paintH(); }
        } catch { out.textContent = L('Invalid expression', 'عبارت نامعتبر است', 'تعبير غير صالح'); out.classList.add('err'); }
      };
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') calc(true); });
      const keys = ['7','8','9','/','sqrt(','4','5','6','*','^','1','2','3','-','(','0','.','%','+',')','sin(','cos(','tan(','log(','ln('];
      const pad = h('div', { class: 'ut-keypad' }, keys.map(ch => btn(ch, () => { inp.value += ch; inp.focus(); })));
      paintH();
      return wrap(
        card(L('Scientific Calculator', 'ماشین‌حساب علمی', 'آلة حاسبة علمية'),
          inp, out,
          row(btn('= ' + L('Calculate', 'محاسبه', 'احسب'), () => calc(true), 'pr'), copyBtn(() => out.textContent), btn(L('Clear', 'پاک', 'مسح'), () => { inp.value = ''; out.textContent = '0'; })),
          pad
        ),
        card(L('History', 'تاریخچه', 'السجل'), hbox, btn(L('Clear history', 'پاک‌سازی تاریخچه', 'مسح السجل'), () => { hist.length = 0; storeSet('calc_hist', []); paintH(); }))
      );
    }

    // 2. Unit Converter
    if (k === 'units') {
      const CATS = {
        length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254 },
        weight: { kg: 1, g: 0.001, mg: 1e-6, t: 1000, lb: 0.45359237, oz: 0.028349523125 },
        data: { B: 1, KB: 1024, MB: 1048576, GB: 1073741824, TB: 1099511627776, bit: 0.125, Mbit: 125000, Gbit: 125000000 },
        speed: { 'km/h': 1/3.6, 'm/s': 1, mph: 0.44704, knot: 0.514444 },
        area: { 'm²': 1, 'km²': 1e6, 'cm²': 1e-4, ha: 10000, acre: 4046.8564, 'ft²': 0.092903 },
        volume: { L: 1, mL: 0.001, 'm³': 1000, gal: 3.785411784, qt: 0.946353, cup: 0.236588 },
        time: { s: 1, ms: 0.001, min: 60, hr: 3600, day: 86400, week: 604800, year: 31557600 },
        pressure: { Pa: 1, kPa: 1000, bar: 1e5, atm: 101325, psi: 6894.757 },
        energy: { J: 1, kJ: 1000, cal: 4.184, kcal: 4184, Wh: 3600, kWh: 3.6e6 },
        temp: { C: 1, F: 1, K: 1 }
      };
      let cat = 'length', from = 'm', to = 'km';
      const valIn = h('input', { type: 'number', value: '1', class: 'ltr-in', dir: 'ltr' });
      const resBox = h('div', { class: 'ut-out ltr-in' });
      const fWrap = h('span'), tWrap = h('span');
      const conv = () => {
        const v = parseFloat(valIn.value);
        if (!Number.isFinite(v)) { resBox.textContent = '—'; return; }
        let out;
        if (cat === 'temp') {
          const c = from === 'C' ? v : from === 'F' ? (v - 32) * 5 / 9 : v - 273.15;
          out = to === 'C' ? c : to === 'F' ? c * 9 / 5 + 32 : c + 273.15;
        } else out = v * CATS[cat][from] / CATS[cat][to];
        resBox.textContent = `${numStr(v)} ${from} = ${numStr(out, 8)} ${to}`;
      };
      const rebuild = () => {
        const ks = Object.keys(CATS[cat]);
        if (!ks.includes(from)) from = ks[0];
        if (!ks.includes(to)) to = ks[1] || ks[0];
        fWrap.replaceChildren(sel(ks.map(x => [x, x]), from, v => { from = v; conv(); }));
        tWrap.replaceChildren(sel(ks.map(x => [x, x]), to, v => { to = v; conv(); }));
        conv();
      };
      valIn.oninput = conv;
      rebuild();
      return wrap(card(L('Unit Converter', 'تبدیل واحدها', 'محوّل الوحدات'),
        row(sel(Object.keys(CATS).map(x => [x, x.toUpperCase()]), cat, v => { cat = v; rebuild(); }), valIn, fWrap, '→', tWrap, btn('⇄', () => { const tmp = from; from = to; to = tmp; rebuild(); })),
        resBox,
        row(copyBtn(() => resBox.textContent))
      ));
    }

    // 3. Number Base & ASCII/Hex Converter
    if (k === 'base') {
      const bin = h('input', { dir: 'ltr', class: 'ltr-in', placeholder: '101010' });
      const oct = h('input', { dir: 'ltr', class: 'ltr-in', placeholder: '52' });
      const dec = h('input', { dir: 'ltr', class: 'ltr-in', placeholder: '42' });
      const hex = h('input', { dir: 'ltr', class: 'ltr-in', placeholder: '2A' });
      const txt = h('input', { placeholder: L('Text → UTF-8 Hex / Binary', 'متن ← Hex / باینری', 'نص ← Hex / ثنائي') });
      const txOut = h('div', { class: 'ut-out ltr-in', style: 'font-size:13px;word-break:break-all' }, '—');
      const sync = (src, radix) => {
        const raw = src.value.trim().replace(/^(0x|0b|0o)/i, '').replace(/\s+/g, '');
        if (!raw) { [bin, oct, dec, hex].forEach(el => { if (el !== src) el.value = ''; }); return; }
        try {
          const n = BigInt(radix === 16 ? '0x' + raw : radix === 8 ? '0o' + raw : radix === 2 ? '0b' + raw : raw);
          if (src !== bin) bin.value = n.toString(2);
          if (src !== oct) oct.value = n.toString(8);
          if (src !== dec) dec.value = n.toString(10);
          if (src !== hex) hex.value = n.toString(16).toUpperCase();
        } catch {}
      };
      bin.oninput = () => sync(bin, 2); oct.oninput = () => sync(oct, 8); dec.oninput = () => sync(dec, 10); hex.oninput = () => sync(hex, 16);
      txt.oninput = () => {
        const bytes = Array.from(new TextEncoder().encode(txt.value));
        txOut.textContent = bytes.length ? 'HEX: ' + bytes.map(b => b.toString(16).padStart(2, '0').toUpperCase()).join(' ') + '  |  BIN: ' + bytes.slice(0, 12).map(b => b.toString(2).padStart(8, '0')).join(' ') : '—';
      };
      return wrap(card(L('Number Base Converter', 'تبدیل مبنای اعداد', 'محوّل الأنظمة العددية'),
        h('div', { class: 'frm' },
          h('label', {}, 'DEC (10)'), dec, h('label', {}, 'HEX (16)'), hex, h('label', {}, 'BIN (2)'), bin, h('label', {}, 'OCT (8)'), oct,
          h('label', {}, L('Text to UTF-8 Bytes', 'متن به بایت‌های UTF-8', 'نص إلى بايتات UTF-8')), txt, txOut
        )
      ));
    }

    // 4. World Clock & Timezone Converter
    if (k === 'clock') {
      const ZONES = [
        ['Tehran', 'Asia/Tehran'], ['Tokyo', 'Asia/Tokyo'], ['Dubai', 'Asia/Dubai'],
        ['Riyadh', 'Asia/Riyadh'], ['London', 'Europe/London'], ['Paris', 'Europe/Paris'],
        ['New York', 'America/New_York'], ['Los Angeles', 'America/Los_Angeles'], ['UTC', 'UTC']
      ];
      const grid = h('div', { class: 'ut-clock-grid' });
      const draw = () => {
        const now = new Date();
        grid.replaceChildren(...ZONES.map(([n, tz]) => {
          const tm = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(now);
          const dt = new Intl.DateTimeFormat(lang === 'fa' ? 'fa-IR' : lang === 'ar' ? 'ar-SA' : 'en-GB', { timeZone: tz, weekday: 'short', month: 'short', day: 'numeric' }).format(now);
          return h('div', { class: 'ut-clock-card' }, h('small', { class: 'mu' }, n), h('b', { class: 'ltr-in' }, tm), h('small', {}, dt));
        }));
      };
      draw();
      const iv = setInterval(draw, 1000);
      activeCleanup = () => clearInterval(iv);
      return wrap(card(L('World Clock', 'ساعت جهانی', 'الساعة العالمية'), grid));
    }

    // 5. Timer, Stopwatch & Pomodoro
    if (k === 'timer') {
      const disp = h('div', { class: 'ut-out ltr-in', style: 'font-size:38px' }, '00:00.0');
      const minsIn = h('input', { type: 'number', min: 1, max: 300, value: '25', style: 'width:80px' });
      const laps = h('div', { class: 'ut-list' });
      let mode = 'sw', running = false, startTs = 0, elapsed = 0, targetMs = 25 * 60000, iv = null;
      const beep = () => {
        try {
          const ac = new (window.AudioContext || window.webkitAudioContext)();
          const o = ac.createOscillator(), g = ac.createGain();
          o.connect(g); g.connect(ac.destination); o.frequency.value = 880; g.gain.value = 0.2;
          o.start(); setTimeout(() => { o.stop(); ac.close(); }, 350);
        } catch {}
      };
      const fmtMs = ms => {
        ms = Math.max(0, ms);
        const s = Math.floor(ms / 1000), m = Math.floor(s / 60), hr = Math.floor(m / 60);
        const dec = Math.floor((ms % 1000) / 100);
        return (hr ? String(hr).padStart(2, '0') + ':' : '') + String(m % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0') + (mode === 'sw' ? '.' + dec : '');
      };
      const tick = () => {
        const cur = elapsed + (running ? Date.now() - startTs : 0);
        if (mode === 'sw') disp.textContent = fmtMs(cur);
        else {
          const rem = targetMs - cur;
          disp.textContent = fmtMs(rem);
          if (rem <= 0 && running) { running = false; clearInterval(iv); iv = null; elapsed = 0; beep(); toast('⏰ ' + L('Time is up!', 'زمان تمام شد!', 'انتهى الوقت!')); }
        }
      };
      const start = () => { if (running) return; running = true; startTs = Date.now(); iv = setInterval(tick, 100); };
      const pause = () => { if (!running) return; elapsed += Date.now() - startTs; running = false; clearInterval(iv); iv = null; tick(); };
      const reset = () => { running = false; clearInterval(iv); iv = null; elapsed = 0; targetMs = Math.max(1, +minsIn.value || 25) * 60000; laps.replaceChildren(); tick(); };
      activeCleanup = () => clearInterval(iv);
      return wrap(card(L('Stopwatch, Timer & Pomodoro', 'کرنومتر، تایمر و پومودورو', 'ساعة إيقاف ومؤقت وبومودورو'),
        row(
          btn(L('Stopwatch', 'کرنومتر', 'ساعة إيقاف'), () => { mode = 'sw'; reset(); }),
          btn(L('Timer', 'تایمر', 'مؤقت'), () => { mode = 'tm'; reset(); }),
          btn('🍅 25m', () => { mode = 'tm'; minsIn.value = '25'; reset(); start(); }),
          btn('☕ 5m', () => { mode = 'tm'; minsIn.value = '5'; reset(); start(); }),
          minsIn, L('min', 'دقیقه', 'دقيقة')
        ),
        disp,
        row(
          btn('▶ ' + L('Start', 'شروع', 'بدء'), start, 'pr'),
          btn('⏸ ' + L('Pause', 'توقف', 'إيقاف'), pause),
          btn('⚑ ' + L('Lap', 'ثبت دور', 'دورة'), () => { if (mode === 'sw') laps.prepend(h('div', { class: 'ut-hi' }, '#' + (laps.children.length + 1), h('b', { class: 'ltr-in' }, disp.textContent))); }),
          btn('↺ ' + L('Reset', 'بازنشانی', 'إعادة'), reset)
        ),
        laps
      ));
    }

    // 6. Jalali / Gregorian / Hijri Calendar & Age Calculator
    if (k === 'calendar') {
      const now = new Date();
      const [njy, njm, njd] = g2j(now.getFullYear(), now.getMonth() + 1, now.getDate());
      const modeSel = sel([['g2', L('Gregorian → Jalali & Hijri', 'میلادی ← شمسی و قمری', 'ميلادي ← شمسي وهجري')], ['j2', L('Jalali → Gregorian & Hijri', 'شمسی ← میلادی و قمری', 'شمسي ← ميلادي وهجري')]], 'g2', () => { if (modeSel.value === 'j2') { yIn.value = njy; mIn.value = njm; dIn.value = njd; } else { yIn.value = now.getFullYear(); mIn.value = now.getMonth() + 1; dIn.value = now.getDate(); } calc(); });
      const yIn = h('input', { type: 'number', value: String(now.getFullYear()), style: 'width:90px', dir: 'ltr' });
      const mIn = h('input', { type: 'number', min: 1, max: 12, value: String(now.getMonth() + 1), style: 'width:68px', dir: 'ltr' });
      const dIn = h('input', { type: 'number', min: 1, max: 31, value: String(now.getDate()), style: 'width:68px', dir: 'ltr' });
      const out = h('div', { class: 'ut-out', style: 'font-size:15px;line-height:1.9' });
      const calc = () => {
        const y = +yIn.value, m = +mIn.value, d = +dIn.value;
        if (!y || m < 1 || m > 12 || d < 1 || d > 31) { out.textContent = '—'; return; }
        let g, j;
        if (modeSel.value === 'g2') { g = [y, m, d]; j = g2j(y, m, d); }
        else { j = [y, m, d]; g = j2g(y, m, d); }
        const hi = g2h(g[0], g[1], g[2]);
        const dtObj = new Date(Date.UTC(g[0], g[1] - 1, g[2]));
        const diffDays = Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - dtObj.getTime()) / 86400000);
        const wd = new Intl.DateTimeFormat(lang === 'fa' ? 'fa-IR' : lang === 'ar' ? 'ar-SA' : 'en-GB', { weekday: 'long', timeZone: 'UTC' }).format(dtObj);
        const pad = n => String(n).padStart(2, '0');
        out.replaceChildren(
          h('div', {}, `${L('Gregorian', 'میلادی', 'ميلادي')}: ${g[0]}-${pad(g[1])}-${pad(g[2])}`),
          h('div', {}, `${L('Jalali (Solar Hijri)', 'شمسی (هجری خورشیدی)', 'الشمسي')}: ${j[0]}/${pad(j[1])}/${pad(j[2])}`),
          h('div', {}, `${L('Islamic Hijri (approx.)', 'قمری (تقریبی)', 'الهجري (تقريبي)')}: ${hi[0]}/${pad(hi[1])}/${pad(hi[2])}`),
          h('small', { class: 'mu' }, `${wd} · ${Math.abs(diffDays)} ${L('days from today', 'روز فاصله تا امروز', 'يوم عن اليوم')}${diffDays > 0 ? ` (~${(diffDays / 365.2425).toFixed(1)} ${L('yrs', 'سال', 'سنة')})` : ''}`)
        );
      };
      [yIn, mIn, dIn].forEach(el => { el.oninput = calc; });
      calc();
      return wrap(card(L('Date Converter & Age Calculator', 'تبدیل تاریخ شمسی/میلادی/قمری و محاسبه سن', 'محوّل التاريخ وحاسبة العمر'),
        row(modeSel), row(L('Year', 'سال', 'السنة'), yIn, L('Month', 'ماه', 'الشهر'), mIn, L('Day', 'روز', 'اليوم'), dIn), out
      ));
    }

    // 7. Quick Notes
    if (k === 'notes') {
      let notes = storeGet('notes', [{ id: '1', title: L('Welcome', 'یادداشت اول', 'ملاحظة'), body: '', pin: false, at: Date.now() }]);
      let curId = notes[0]?.id || null, nq = '';
      const listEl = h('div', { class: 'ut-list' }), titleIn = h('input', { placeholder: L('Title', 'عنوان', 'العنوان') });
      const bodyTa = h('textarea', { rows: 10, placeholder: L('Write your note here…', 'یادداشت خود را بنویسید…', 'اكتب ملاحظتك هنا…') });
      const meta = h('small', { class: 'mu' });
      const srch = h('input', { type: 'search', placeholder: L('Search notes…', 'جستجو در یادداشت‌ها…', 'بحث…'), oninput: e => { nq = e.target.value.toLowerCase(); paint(); } });
      const saveAll = () => storeSet('notes', notes);
      const updMeta = () => { const w = bodyTa.value.trim() ? bodyTa.value.trim().split(/\s+/).length : 0; meta.textContent = `${w} ${L('words', 'کلمه', 'كلمة')} · ${bodyTa.value.length} ${L('chars', 'نویسه', 'حرف')}`; };
      const paint = () => {
        const cur = notes.find(n => n.id === curId) || notes[0] || null;
        if (cur) { curId = cur.id; if (document.activeElement !== titleIn) titleIn.value = cur.title; if (document.activeElement !== bodyTa) bodyTa.value = cur.body; }
        updMeta();
        const filtered = [...notes].sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || b.at - a.at).filter(n => !nq || (n.title + n.body).toLowerCase().includes(nq));
        listEl.replaceChildren(...filtered.map(n => h('div', { class: 'ut-hi' + (n.id === curId ? ' on' : ''), onclick: () => { curId = n.id; paint(); } }, h('span', {}, (n.pin ? '📌 ' : '') + (n.title || L('Untitled', 'بدون عنوان', 'بدون عنوان'))), h('button', { onclick: e => { e.stopPropagation(); n.pin = !n.pin; saveAll(); paint(); } }, n.pin ? '★' : '☆'))));
      };
      titleIn.oninput = () => { const c = notes.find(n => n.id === curId); if (c) { c.title = titleIn.value; c.at = Date.now(); saveAll(); paint(); } };
      bodyTa.oninput = () => { const c = notes.find(n => n.id === curId); if (c) { c.body = bodyTa.value; c.at = Date.now(); saveAll(); updMeta(); } };
      paint();
      return wrap(card(L('Quick Notes', 'یادداشت‌های سریع', 'ملاحظات سريعة'),
        row(srch, btn('＋ ' + L('New', 'جدید', 'جديد'), () => { const id = String(Date.now()); notes.unshift({ id, title: '', body: '', pin: false, at: Date.now() }); curId = id; saveAll(); paint(); }, 'pr'),
          btn('🗑', () => { notes = notes.filter(n => n.id !== curId); if (!notes.length) notes.push({ id: String(Date.now()), title: '', body: '', pin: false, at: Date.now() }); curId = notes[0].id; saveAll(); paint(); }),
          copyBtn(() => bodyTa.value),
          btn('💾 .md', () => { const c = notes.find(n => n.id === curId); if (c && window.api?.saveTextFile) window.api.saveTextFile((c.title || 'note') + '.md', c.body); })),
        h('div', { class: 'ut-split' }, listEl, h('div', { class: 'frm', style: 'flex:1' }, titleIn, bodyTa, meta))
      ));
    }

    // 8. To-Do Checklist
    if (k === 'todo') {
      let todos = storeGet('todos', []);
      let filt = 'all';
      const inp = h('input', { placeholder: L('Add a task…', 'کار جدید اضافه کنید…', 'أضف مهمة…') });
      const prSel = sel([['low', L('Low', 'عادی', 'منخفضة')], ['med', L('Medium', 'متوسط', 'متوسطة')], ['high', L('High', 'مهم', 'عالية')]], 'med', () => {});
      const listEl = h('div', { class: 'ut-list' }), pBar = h('div', { class: 'bar' }, h('i')), pTxt = h('small', { class: 'mu' });
      const saveAll = () => storeSet('todos', todos);
      const paint = () => {
        const done = todos.filter(x => x.done).length, pct = todos.length ? Math.round(done / todos.length * 100) : 0;
        pBar.firstChild.style.width = pct + '%'; pTxt.textContent = `${done} / ${todos.length} (${pct}%)`;
        const show = todos.filter(x => filt === 'all' || (filt === 'open' ? !x.done : x.done));
        listEl.replaceChildren(...(show.length ? show.map(x => h('div', { class: 'ut-hi' + (x.done ? ' done' : '') },
          h('label', { style: 'display:flex;align-items:center;gap:8px;flex:1;cursor:pointer' },
            h('input', { type: 'checkbox', checked: x.done, onchange: e => { x.done = e.target.checked; saveAll(); paint(); } }),
            h('span', { class: 'ut-prio ' + x.p }, x.p.toUpperCase()),
            h('span', {}, x.t)
          ),
          h('button', { onclick: () => { todos = todos.filter(y => y !== x); saveAll(); paint(); } }, '✕')
        )) : [h('div', { class: 'empty' }, L('No tasks', 'موردی نیست', 'لا مهام'))]));
      };
      const add = () => { const t = inp.value.trim(); if (!t) return; todos.unshift({ id: Date.now(), t, p: prSel.value, done: false }); inp.value = ''; saveAll(); paint(); };
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') add(); });
      paint();
      return wrap(card(L('To-Do & Checklist', 'لیست کارها', 'قائمة المهام'),
        row(inp, prSel, btn('＋', add, 'pr')),
        row(btn(L('All', 'همه', 'الكل'), () => { filt = 'all'; paint(); }), btn(L('Open', 'باز', 'مفتوحة'), () => { filt = 'open'; paint(); }), btn(L('Done', 'انجام‌شده', 'مكتملة'), () => { filt = 'done'; paint(); }), btn(L('Clear Done', 'حذف انجام‌شده', 'مسح المكتملة'), () => { todos = todos.filter(x => !x.done); saveAll(); paint(); })),
        pBar, pTxt, listEl
      ));
    }

    // 9. Clipboard History (opt-in watch when open)
    if (k === 'clip') {
      let clips = storeGet('clips', []);
      let watch = true, cq = '';
      const listEl = h('div', { class: 'ut-list' });
      const srch = h('input', { type: 'search', placeholder: L('Search clipboard…', 'جستجو در کلیپ‌بورد…', 'بحث…'), oninput: e => { cq = e.target.value.toLowerCase(); paint(); } });
      const paint = () => {
        const show = [...clips].sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || b.at - a.at).filter(c => !cq || c.t.toLowerCase().includes(cq));
        listEl.replaceChildren(...(show.length ? show.map(c => h('div', { class: 'ut-hi' },
          h('span', { style: 'flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap', title: c.t }, (c.pin ? '📌 ' : '') + c.t.slice(0, 140)),
          btn('📋', () => cp(c.t, toast)),
          btn(c.pin ? '★' : '☆', () => { c.pin = !c.pin; storeSet('clips', clips); paint(); }),
          btn('✕', () => { clips = clips.filter(x => x !== c); storeSet('clips', clips); paint(); })
        )) : [h('div', { class: 'empty' }, L('Copy any text while watching to record it here.', 'در زمان فعال بودن، هر متنی کپی کنید این‌جا ثبت می‌شود.', 'انسخ أي نص لتسجيله هنا.'))]));
      };
      const poll = async () => {
        if (!watch || !window.api?.clipRead) return;
        const txt = String(await window.api.clipRead() || '').trim();
        if (!txt || (clips[0] && clips[0].t === txt)) return;
        clips = [{ t: txt.slice(0, 4000), pin: false, at: Date.now() }, ...clips.filter(x => x.t !== txt)].slice(0, 60);
        storeSet('clips', clips); paint();
      };
      poll();
      const iv = setInterval(poll, 1600);
      activeCleanup = () => clearInterval(iv);
      paint();
      return wrap(card(L('Clipboard History', 'تاریخچهٔ کلیپ‌بورد', 'سجل الحافظة'),
        row(srch, btn(L('Capture now', 'خواندن الان', 'التقاط الآن'), poll, 'pr'), btn(L('Clear unpinned', 'پاک‌سازی', 'مسح غير المثبت'), () => { clips = clips.filter(c => c.pin); storeSet('clips', clips); paint(); })),
        listEl
      ));
    }

    // 10. Color Studio (Hex/RGB/HSL/CMYK, Contrast, Gradient, EyeDropper)
    if (k === 'color') {
      const c1 = h('input', { type: 'color', value: '#2563eb' });
      const c2 = h('input', { type: 'color', value: '#06b6d4' });
      const out = h('div', { class: 'ut-out ltr-in', style: 'font-size:13px;line-height:1.9' });
      const gradBox = h('div', { style: 'height:56px;border-radius:10px;border:1px solid var(--bd)' });
      const swBox = h('div', { class: 'ut-sw-row' });
      const upd = () => {
        const rgb = hexToRgb(c1.value), hsl = rgbToHsl(...rgb), cmyk = rgbToCmyk(...rgb);
        const cr = contrastRatio(c1.value, c2.value).toFixed(2);
        const wcag = +cr >= 7 ? 'AAA ✓' : +cr >= 4.5 ? 'AA ✓' : +cr >= 3 ? 'AA Large' : 'Low ✕';
        out.textContent = `HEX: ${c1.value.toUpperCase()}  |  RGB(${rgb.join(', ')})  |  HSL(${hsl[0]}, ${hsl[1]}%, ${hsl[2]}%)  |  CMYK(${cmyk.join('%, ')}%)  |  Contrast vs ${c2.value.toUpperCase()}: ${cr}:1 (${wcag})`;
        gradBox.style.background = `linear-gradient(135deg, ${c1.value}, ${c2.value})`;
        swBox.replaceChildren(...[0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.4].map(f => {
          const hx = rgbToHex(rgb[0] * f, rgb[1] * f, rgb[2] * f);
          return h('button', { type: 'button', title: hx, style: `background:${hx};height:34px;flex:1;border-radius:7px;border:1px solid var(--bd)`, onclick: () => cp(hx, toast) });
        }));
      };
      c1.oninput = upd; c2.oninput = upd; upd();
      return wrap(card(L('Color Picker & Gradient Studio', 'استودیو رنگ، کنتراست و گرادیانت', 'استوديو الألوان والتباين'),
        row(L('Primary', 'رنگ اصلی', 'الأساسي'), c1, L('Compare / End', 'مقایسه / دوم', 'المقارنة'), c2,
          'EyeDropper' in window ? btn('💧 ' + L('Eyedropper', 'قطره‌چکان', 'قطارة'), async () => { try { const r = await new EyeDropper().open(); c1.value = r.sRGBHex; upd(); } catch {} }) : null,
          copyBtn(() => `linear-gradient(135deg, ${c1.value}, ${c2.value})`)
        ),
        gradBox, swBox, out
      ));
    }

    // 11. Password & UUID Generator
    if (k === 'pass') {
      const len = h('input', { type: 'range', min: 6, max: 64, value: '20' });
      const lenLbl = h('b', {}, '20');
      const uCb = h('input', { type: 'checkbox', checked: true }), lCb = h('input', { type: 'checkbox', checked: true });
      const nCb = h('input', { type: 'checkbox', checked: true }), sCb = h('input', { type: 'checkbox', checked: true });
      const out = h('div', { class: 'ut-out ltr-in', style: 'word-break:break-all' });
      const ent = h('small', { class: 'mu' });
      const gen = () => {
        lenLbl.textContent = len.value;
        let pool = '';
        if (uCb.checked) pool += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        if (lCb.checked) pool += 'abcdefghijklmnopqrstuvwxyz';
        if (nCb.checked) pool += '0123456789';
        if (sCb.checked) pool += '!@#$%^&*()-_=+[]{};:,.?';
        if (!pool) pool = 'abcdefghijklmnopqrstuvwxyz0123456789';
        const n = +len.value, arr = new Uint32Array(n);
        crypto.getRandomValues(arr);
        let res = ''; for (let i = 0; i < n; i++) res += pool[arr[i] % pool.length];
        out.textContent = res;
        ent.textContent = `${Math.round(n * Math.log2(pool.length))} bits entropy`;
      };
      len.oninput = gen; [uCb, lCb, nCb, sCb].forEach(c => { c.onchange = gen; }); gen();
      return wrap(card(L('Secure Password & UUID Generator', 'ساخت رمز امن و UUID', 'مولّد كلمات المرور و UUID'),
        out, ent,
        row(L('Length', 'طول', 'الطول'), len, lenLbl),
        row(h('label', {}, uCb, ' A-Z'), h('label', {}, lCb, ' a-z'), h('label', {}, nCb, ' 0-9'), h('label', {}, sCb, ' !@#')),
        row(btn('⟳ ' + L('Generate', 'تولید', 'توليد'), gen, 'pr'), copyBtn(() => out.textContent),
          btn('UUID v4', () => { out.textContent = crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = crypto.getRandomValues(new Uint8Array(1))[0] & 15; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }); ent.textContent = '122 bits UUID v4'; }))
      ));
    }

    // 12. Hash, Base64, URL & JWT Decoder
    if (k === 'hash') {
      const inp = h('textarea', { rows: 5, placeholder: L('Paste text, Base64, URL, or JWT token…', 'متن، Base64، لینک یا JWT…', 'أدخل نصاً أو Base64 أو JWT…'), dir: 'ltr', class: 'ltr-in' });
      const out = h('textarea', { rows: 6, readonly: true, dir: 'ltr', class: 'ltr-in' });
      const digest = async alg => {
        const buf = await crypto.subtle.digest(alg, new TextEncoder().encode(inp.value));
        out.value = Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
      };
      return wrap(card(L('Hash, Encoding & Local JWT Decoder', 'هش (SHA)، Base64، URL و JWT', 'التجزئة و Base64 و JWT'),
        inp,
        row(
          btn('SHA-256', () => digest('SHA-256'), 'pr'), btn('SHA-512', () => digest('SHA-512')), btn('SHA-1', () => digest('SHA-1')),
          btn('Base64 +', () => { try { out.value = btoa(unescape(encodeURIComponent(inp.value))); } catch { out.value = 'Error'; } }),
          btn('Base64 −', () => { try { out.value = decodeURIComponent(escape(atob(inp.value.trim()))); } catch { out.value = 'Invalid Base64'; } }),
          btn('URL +', () => { out.value = encodeURIComponent(inp.value); }),
          btn('URL −', () => { try { out.value = decodeURIComponent(inp.value); } catch { out.value = 'Invalid URL encoding'; } }),
          btn('JWT Decode', () => {
            try {
              const p = inp.value.trim().split('.');
              if (p.length < 2) throw 0;
              const dec = x => JSON.parse(decodeURIComponent(escape(atob(x.replace(/-/g, '+').replace(/_/g, '/')))));
              out.value = JSON.stringify({ header: dec(p[0]), payload: dec(p[1]) }, null, 2);
            } catch { out.value = 'Invalid JWT format'; }
          }),
          copyBtn(() => out.value)
        ),
        out
      ));
    }

    // 13. JSON Formatter & Diff
    if (k === 'json') {
      const a = h('textarea', { rows: 10, placeholder: '{"b":1,"a":2}', dir: 'ltr', class: 'ltr-in' });
      const b = h('textarea', { rows: 10, placeholder: L('Optional second JSON/text for line diff…', 'متن یا JSON دوم برای مقایسه خط‌به‌خط…', 'نص ثانٍ للمقارنة…'), dir: 'ltr', class: 'ltr-in' });
      const msg = h('small', { class: 'mu' });
      const diffEl = h('pre', { class: 'ut-diff ltr-in' });
      const sortObj = x => Array.isArray(x) ? x.map(sortObj) : (x && typeof x === 'object') ? Object.keys(x).sort().reduce((o, k) => { o[k] = sortObj(x[k]); return o; }, {}) : x;
      const run = fn => { try { a.value = fn(JSON.parse(a.value)); msg.textContent = '✓ Valid JSON'; } catch (e) { msg.textContent = '✕ ' + e.message; } };
      return wrap(card(L('JSON Formatter, Sorter & Diff', 'مرتب‌سازی، بررسی و مقایسه JSON', 'تنسيق JSON ومقارنة الفروق'),
        row(btn(L('Format', 'قالب‌بندی', 'تنسيق'), () => run(v => JSON.stringify(v, null, 2)), 'pr'),
          btn(L('Minify', 'فشرده', 'ضغط'), () => run(v => JSON.stringify(v))),
          btn(L('Sort keys', 'مرتب‌سازی کلیدها', 'ترتيب المفاتيح'), () => run(v => JSON.stringify(sortObj(v), null, 2))),
          btn(L('Compare Diff', 'مقایسه خط‌به‌خط', 'مقارنة'), () => {
            const la = a.value.split('\n'), lb = b.value.split('\n'), n = Math.max(la.length, lb.length), out = [];
            for (let i = 0; i < n; i++) { if (la[i] === lb[i]) out.push('  ' + (la[i] ?? '')); else { if (la[i] !== undefined) out.push('- ' + la[i]); if (lb[i] !== undefined) out.push('+ ' + lb[i]); } }
            diffEl.textContent = out.slice(0, 300).join('\n');
          }),
          copyBtn(() => a.value)),
        msg,
        h('div', { class: 'ut-split' }, a, b),
        diffEl
      ));
    }

    // 14. Live Regex Tester
    if (k === 'regex') {
      const pat = h('input', { value: '(\\w+)@([\\w.-]+)', dir: 'ltr', class: 'ltr-in', style: 'flex:1' });
      const flg = h('input', { value: 'gi', dir: 'ltr', class: 'ltr-in', style: 'width:70px' });
      const src = h('textarea', { rows: 5, value: 'Contact: info@example.com or support@esmairo.ir' });
      const out = h('div', { class: 'ut-list' }), info = h('small', { class: 'mu' });
      const run = () => {
        try {
          const rx = new RegExp(pat.value, flg.value.includes('g') ? flg.value : flg.value + 'g');
          const matches = [...src.value.matchAll(rx)];
          info.textContent = `${matches.length} ${L('matches', 'تطابق', 'تطابق')}`;
          out.replaceChildren(...matches.slice(0, 60).map((m, idx) => h('div', { class: 'ut-hi ltr-in' }, `#${idx + 1} [${m.index}] "${m[0]}"` + (m.length > 1 ? '  groups: ' + JSON.stringify(m.slice(1)) : ''))));
        } catch (e) { info.textContent = '✕ ' + e.message; out.replaceChildren(); }
      };
      pat.oninput = run; flg.oninput = run; src.oninput = run; run();
      return wrap(card(L('Regex Tester', 'تست زندهٔ عبارات منظم (Regex)', 'مختبر التعبيرات النمطية'),
        row(pat, flg, sel([['custom', L('Presets', 'آماده', 'نماذج')], ['email', 'Email'], ['url', 'URL'], ['ipv4', 'IPv4'], ['fa_digits', 'Persian Digits']], 'custom', v => {
          if (v === 'email') pat.value = '[\\w.-]+@[\\w.-]+\\.[a-z]{2,}';
          else if (v === 'url') pat.value = 'https?://[^\\s]+';
          else if (v === 'ipv4') pat.value = '\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b';
          else if (v === 'fa_digits') pat.value = '[۰-۹]+';
          run();
        })),
        src, info, out
      ));
    }

    // 15. Text Lab (FA/AR Normalize + Digits + Case + Dedupe/Sort)
    if (k === 'text') {
      const ta = h('textarea', { rows: 8, placeholder: L('Paste any text here…', 'متن خود را اینجا قرار دهید…', 'ألصق النص هنا…') });
      const stats = h('small', { class: 'mu' });
      const findIn = h('input', { placeholder: L('Find', 'یافتن', 'بحث') }), repIn = h('input', { placeholder: L('Replace', 'جایگزین', 'استبدال') });
      const upd = () => {
        const v = ta.value, w = v.trim() ? v.trim().split(/\s+/).length : 0, lns = v ? v.split('\n').length : 0;
        stats.textContent = `${v.length} ${L('chars', 'نویسه', 'حرف')} · ${w} ${L('words', 'کلمه', 'كلمة')} · ${lns} ${L('lines', 'خط', 'سطر')} · ~${Math.max(1, Math.ceil(w / 200))} min`;
      };
      ta.oninput = upd; upd();
      const apply = fn => { ta.value = fn(ta.value); upd(); };
      return wrap(card(L('Text Lab & FA/AR Normalizer', 'جعبه ابزار متن و اصلاح حروف فارسی/عربی', 'مختبر النصوص'),
        ta, stats,
        row(
          btn('UPPER', () => apply(v => v.toUpperCase())), btn('lower', () => apply(v => v.toLowerCase())),
          btn('Title', () => apply(v => v.replace(/\b\w/g, c => c.toUpperCase()))),
          btn(L('Trim Empty', 'حذف خطوط خالی', 'حذف الأسطر الفارغة'), () => apply(v => v.split('\n').filter(x => x.trim()).join('\n'))),
          btn(L('Dedupe Lines', 'حذف تکراری‌ها', 'إزالة المكرر'), () => apply(v => [...new Set(v.split('\n'))].join('\n'))),
          btn(L('Sort A-Z', 'مرتب‌سازی', 'فرز'), () => apply(v => v.split('\n').sort((a, b) => a.localeCompare(b)).join('\n'))),
          btn(L('Normalize FA (ي/ك→ی/ک)', 'اصلاح ی/ک فارسی', 'تطبيع'), () => apply(normalizeFa)),
          btn('FA ۰-۹', () => apply(toFaDigits)), btn('AR ٠-٩', () => apply(toArDigits)), btn('EN 0-9', () => apply(toEnDigits)),
          copyBtn(() => ta.value)
        ),
        row(findIn, repIn, btn(L('Replace All', 'جایگزینی همه', 'استبدال الكل'), () => { if (findIn.value) apply(v => v.split(findIn.value).join(repIn.value)); }))
      ));
    }

    // 16. Offline QR Code Generator
    if (k === 'qr') {
      const inp = h('input', { value: 'https://senfib.github.io/ESMAIRO-Hub/', placeholder: L('Enter URL or text (up to ~270 bytes)…', 'لینک یا متن را وارد کنید…', 'أدخل رابطاً أو نصاً…'), dir: 'auto' });
      const fgIn = h('input', { type: 'color', value: '#0f172a' }), bgIn = h('input', { type: 'color', value: '#ffffff' });
      const cv = h('canvas', { width: 280, height: 280, class: 'ut-qr-cv' });
      const msg = h('small', { class: 'mu' });
      const draw = () => {
        const q = makeQR(inp.value);
        const ctx2 = cv.getContext('2d');
        if (!q) { ctx2.clearRect(0, 0, cv.width, cv.height); msg.textContent = L('Text too long for QR v10 (max ~270 bytes).', 'متن بیش از حد طولانی است.', 'النص طويل جداً.'); return; }
        const margin = 4, total = q.size + margin * 2, cell = Math.floor(280 / total);
        cv.width = cv.height = total * cell;
        ctx2.fillStyle = bgIn.value; ctx2.fillRect(0, 0, cv.width, cv.height);
        ctx2.fillStyle = fgIn.value;
        for (let r = 0; r < q.size; r++) for (let c = 0; c < q.size; c++) if (q.mat[r][c]) ctx2.fillRect((c + margin) * cell, (r + margin) * cell, cell, cell);
        msg.textContent = `QR ${q.size}×${q.size} · ECC-L (100% offline)`;
      };
      inp.oninput = draw; fgIn.oninput = draw; bgIn.oninput = draw; draw();
      return wrap(card(L('Offline QR Code Generator', 'ساخت کیوآرکد آفلاین', 'مولّد رمز QR بدون إنترنت'),
        inp,
        row(L('Foreground', 'رنگ کد', 'اللون'), fgIn, L('Background', 'پس‌زمینه', 'الخلفية'), bgIn,
          btn('⬇ PNG', () => { const a = h('a', { href: cv.toDataURL('image/png'), download: 'esmairo-qr.png' }); a.click(); }, 'pr')),
        h('div', { style: 'text-align:center' }, cv), msg
      ));
    }

    // 17. Image Compressor / Resizer / Converter
    if (k === 'imgtool') {
      const fileIn = h('input', { type: 'file', accept: 'image/*' });
      const fmtSel = sel([['image/webp', 'WebP'], ['image/jpeg', 'JPEG'], ['image/png', 'PNG']], 'image/webp', () => convert());
      const qRange = h('input', { type: 'range', min: 10, max: 100, value: '82' });
      const wIn = h('input', { type: 'number', placeholder: L('Max width px', 'حداکثر عرض', 'أقصى عرض'), style: 'width:120px' });
      const info = h('div', { class: 'ut-out', style: 'font-size:13px' }, L('Choose a local image to compress/convert.', 'یک تصویر انتخاب کنید.', 'اختر صورة محلية.'));
      const prev = h('img', { style: 'max-width:100%;max-height:260px;border-radius:10px;display:none;margin:auto' });
      let loadedImg = null, origSize = 0, origName = 'image', outUrl = '', outExt = 'webp';
      const convert = () => {
        if (!loadedImg) return;
        const maxW = +wIn.value > 0 ? +wIn.value : loadedImg.width;
        const scale = Math.min(1, maxW / loadedImg.width);
        const cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(loadedImg.width * scale));
        cv.height = Math.max(1, Math.round(loadedImg.height * scale));
        cv.getContext('2d').drawImage(loadedImg, 0, 0, cv.width, cv.height);
        const mime = fmtSel.value; outExt = mime.split('/')[1];
        cv.toBlob(blob => {
          if (!blob) return;
          if (outUrl) URL.revokeObjectURL(outUrl);
          outUrl = URL.createObjectURL(blob); prev.src = outUrl; prev.style.display = 'block';
          const saved = origSize ? Math.round((1 - blob.size / origSize) * 100) : 0;
          info.textContent = `${fmtBytes(origSize)} → ${fmtBytes(blob.size)} (${saved > 0 ? '−' + saved : '+' + Math.abs(saved)}%) · ${cv.width}×${cv.height} ${outExt.toUpperCase()}`;
        }, mime, +qRange.value / 100);
      };
      fileIn.onchange = () => {
        const f = fileIn.files && fileIn.files[0]; if (!f) return;
        origSize = f.size; origName = f.name.replace(/\.[^.]+$/, '');
        const img = new Image(); img.onload = () => { loadedImg = img; wIn.value = String(img.width); convert(); };
        img.src = URL.createObjectURL(f);
      };
      qRange.oninput = convert; wIn.oninput = convert;
      return wrap(card(L('Image Compressor & Converter', 'فشرده‌ساز، تغییر سایز و تبدیل فرمت تصویر', 'ضاغط ومحول الصور'),
        row(fileIn, fmtSel, L('Quality', 'کیفیت', 'الجودة'), qRange, wIn,
          btn('⬇ ' + L('Download', 'ذخیره', 'تنزيل'), () => { if (!outUrl) return; const a = h('a', { href: outUrl, download: `${origName}-compressed.${outExt}` }); a.click(); }, 'pr')),
        info, prev
      ));
    }

    // 18. Markdown Editor & Safe Preview
    if (k === 'md') {
      const ta = h('textarea', { rows: 14, value: storeGet('md_draft', '# ESMAIRO Hub\n\nWrite **Markdown** here with `code`, *italics*, and lists:\n\n- Fast\n- Offline\n- Private\n') });
      const pv = h('div', { class: 'ut-md-box' });
      const draw = () => { storeSet('md_draft', ta.value); pv.replaceChildren(renderMdSafe(ta.value, h)); };
      ta.oninput = draw; draw();
      return wrap(card(L('Markdown Editor & Preview', 'ویرایشگر و پیش‌نمایش Markdown', 'محرر ومعاين Markdown'),
        row(copyBtn(() => ta.value),
          btn('💾 .md', () => window.api?.saveTextFile && window.api.saveTextFile('document.md', ta.value)),
          btn('🖨 PDF', () => window.print())),
        h('div', { class: 'ut-split' }, ta, pv)
      ));
    }

    // 19. Network Interfaces, Ping & Public IP
    if (k === 'net') {
      const hostIn = h('input', { value: 'https://cloudflare.com', dir: 'ltr', class: 'ltr-in', style: 'flex:1' });
      const pingOut = h('div', { class: 'ut-out ltr-in' }, '—');
      const ifsBox = h('div', { class: 'ut-list' });
      const loadIfs = async () => {
        if (!window.api?.netIfaces) return;
        const list = await window.api.netIfaces();
        ifsBox.replaceChildren(...(list.length ? list.map(i => h('div', { class: 'ut-hi ltr-in' }, h('b', {}, `${i.name} (${i.family})`), h('span', {}, `${i.address} · ${i.mac}`))) : [h('div', { class: 'empty' }, '—')]));
      };
      loadIfs();
      return wrap(card(L('Network, Latency Ping & Public IP', 'اطلاعات شبکه، پینگ و IP عمومی', 'الشبكة والبنغ و IP العام'),
        row(hostIn, btn('⚡ Ping', async () => { pingOut.textContent = '…'; const r = await window.api.netPing(hostIn.value); pingOut.textContent = r.ok ? `HTTP ${r.status} · ${r.ms} ms · ${r.url}` : `✕ ${r.error} (${r.ms || 0} ms)`; }, 'pr'),
          btn('🌍 Public IP', async () => { pingOut.textContent = '…'; const r = await window.api.json('https://ipwho.is/'); const d = r && r.data; pingOut.textContent = d && d.ip ? `${d.ip} · ${d.city || ''}, ${d.country || ''} · ${d.connection?.isp || ''}` : 'Offline / blocked'; })),
        pingOut,
        h('h4', { style: 'margin:10px 0 4px' }, L('Local Interfaces', 'کارت‌های شبکه محلی', 'واجهات الشبكة')),
        ifsBox
      ));
    }

    // 20. Screen PPI, Aspect Ratio & Video Bitrate/File-Size Calculator
    if (k === 'screen') {
      const wIn = h('input', { type: 'number', value: '1920', style: 'width:90px', dir: 'ltr' });
      const hIn = h('input', { type: 'number', value: '1080', style: 'width:90px', dir: 'ltr' });
      const dIn = h('input', { type: 'number', value: '24', step: '0.1', style: 'width:80px', dir: 'ltr' });
      const durIn = h('input', { type: 'number', value: '120', style: 'width:80px', dir: 'ltr' });
      const brIn = h('input', { type: 'number', value: '8', step: '0.5', style: 'width:80px', dir: 'ltr' });
      const out = h('div', { class: 'ut-out ltr-in', style: 'font-size:14px' });
      const gcd = (a, b) => b ? gcd(b, a % b) : a;
      const calc = () => {
        const W = +wIn.value || 1, H = +hIn.value || 1, diag = +dIn.value || 1;
        const g = gcd(Math.round(W), Math.round(H));
        const ppi = Math.sqrt(W * W + H * H) / diag;
        const sizeMB = ((+brIn.value || 0) * (+durIn.value || 0) * 60) / 8;
        out.textContent = `Aspect: ${Math.round(W / g)}:${Math.round(H / g)}  |  Pixels: ${(W * H / 1e6).toFixed(2)} MP  |  PPI: ${ppi.toFixed(1)}  |  Video (${durIn.value}m @ ${brIn.value} Mbps): ${sizeMB >= 1024 ? (sizeMB / 1024).toFixed(2) + ' GB' : sizeMB.toFixed(1) + ' MB'}`;
      };
      [wIn, hIn, dIn, durIn, brIn].forEach(el => { el.oninput = calc; }); calc();
      return wrap(card(L('Screen PPI, Aspect Ratio & Video Size', 'محاسبه PPI، نسبت تصویر و حجم ویدئو', 'حساب PPI وحجم الفيديو'),
        row('W', wIn, 'H', hIn, L('Inches', 'اینچ', 'بوصة'), dIn),
        row(L('Video min', 'مدت ویدئو (دقیقه)', 'المدة (د)'), durIn, 'Mbps', brIn),
        out
      ));
    }

    // 21. Finance: Percentage, Discount/VAT, Loan EMI & Compound Interest
    if (k === 'fin') {
      const pIn = h('input', { type: 'number', value: '10000000', dir: 'ltr' });
      const rIn = h('input', { type: 'number', value: '20', step: '0.1', dir: 'ltr', style: 'width:90px' });
      const nIn = h('input', { type: 'number', value: '12', dir: 'ltr', style: 'width:80px' });
      const out = h('div', { class: 'ut-out', style: 'font-size:14px;line-height:1.9' });
      const calc = () => {
        const P = +pIn.value || 0, rate = +rIn.value || 0, months = Math.max(1, +nIn.value || 1);
        const pctAmt = P * rate / 100;
        const mr = rate / 100 / 12;
        const emi = mr > 0 ? P * mr * Math.pow(1 + mr, months) / (Math.pow(1 + mr, months) - 1) : P / months;
        const compound = P * Math.pow(1 + mr, months);
        out.replaceChildren(
          h('div', {}, `${rate}% ${L('of amount', 'از مبلغ', 'من المبلغ')}: ${pctAmt.toLocaleString('en-US', { maximumFractionDigits: 2 })}`),
          h('div', {}, `${L('After discount', 'پس از تخفیف', 'بعد الخصم')}: ${(P - pctAmt).toLocaleString('en-US', { maximumFractionDigits: 2 })}  |  ${L('With VAT/Tax', 'با مالیات/افزایش', 'مع الضريبة')}: ${(P + pctAmt).toLocaleString('en-US', { maximumFractionDigits: 2 })}`),
          h('div', {}, `${L('Loan monthly EMI', 'قسط ماهانه وام', 'القسط الشهري')}: ${emi.toLocaleString('en-US', { maximumFractionDigits: 0 })}  (${L('Total', 'مجموع', 'الإجمالي')}: ${(emi * months).toLocaleString('en-US', { maximumFractionDigits: 0 })})`),
          h('div', {}, `${L('Compound value', 'ارزش سود مرکب', 'القيمة المركبة')}: ${compound.toLocaleString('en-US', { maximumFractionDigits: 0 })}`)
        );
      };
      [pIn, rIn, nIn].forEach(el => { el.oninput = calc; }); calc();
      return wrap(card(L('Percentage, Discount, Loan & Compound Calculator', 'درصد، تخفیف، مالیات، قسط وام و سود مرکب', 'النسبة والخصم والقسط والفائدة'),
        row(L('Amount', 'مبلغ', 'المبلغ'), pIn, L('Rate % / yr', 'درصد / نرخ سالانه', 'النسبة %'), rIn, L('Months', 'تعداد ماه', 'الأشهر'), nIn),
        out
      ));
    }

    // 22. Large & Duplicate File Finder (async real disk scan)
    if (k === 'disk') {
      const info = h('small', { class: 'mu' }, L('Choose any folder to find largest files and exact SHA-256 duplicates.', 'یک پوشه انتخاب کنید تا بزرگ‌ترین فایل‌ها و فایل‌های تکراری را پیدا کند.', 'اختر مجلداً للبحث عن الملفات الكبيرة والمكررة.'));
      const bigBox = h('div', { class: 'ut-list' }), dupBox = h('div', { class: 'ut-list' });
      const scan = async () => {
        const picked = await window.api.pick('folder');
        if (!picked || !picked[0]) return;
        info.textContent = '⏳ ' + L('Scanning', 'در حال بررسی', 'جارٍ الفحص') + ' ' + picked[0];
        bigBox.replaceChildren(); dupBox.replaceChildren();
        const r = await window.api.diskScanLarge(picked[0], 15000);
        if (!r || !r.ok) { info.textContent = '✕ ' + (r?.error || 'Error'); return; }
        info.textContent = `✓ ${r.scanned} ${L('files', 'فایل', 'ملف')} · ${fmtBytes(r.totalSize)}${r.truncated ? ' (capped 15k)' : ''}`;
        bigBox.replaceChildren(...(r.largest || []).slice(0, 25).map(f => h('div', { class: 'ut-hi' },
          h('span', { style: 'flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap', title: f.path }, f.name),
          h('b', { class: 'ltr-in' }, fmtBytes(f.size)),
          btn('🗁', () => window.api.revealPath(f.path))
        )));
        dupBox.replaceChildren(...((r.dupGroups || []).length ? r.dupGroups.map(g => h('div', { class: 'ut-dup' },
          h('b', {}, `${fmtBytes(g.size)} × ${g.paths.length}`),
          ...g.paths.map(p => h('div', { class: 'ut-hi' }, h('span', { style: 'flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap', title: p }, p), btn('🗁', () => window.api.revealPath(p))))
        )) : [h('div', { class: 'empty' }, L('No exact duplicates found.', 'فایل تکراری یافت نشد.', 'لا توجد ملفات مكررة.'))]));
      };
      return wrap(card(L('Large & Duplicate File Finder', 'یافتن فایل‌های حجیم و تکراری (SHA-256)', 'كاشف الملفات الكبيرة والمكررة'),
        row(btn('📁 ' + L('Pick Folder & Scan', 'انتخاب پوشه و اسکن', 'اختيار مجلد وفحص'), scan, 'pr')),
        info,
        h('h4', { style: 'margin:10px 0 4px' }, L('Largest Files', 'حجیم‌ترین فایل‌ها', 'أكبر الملفات')), bigBox,
        h('h4', { style: 'margin:10px 0 4px' }, L('Exact Duplicates', 'فایل‌های دقیقاً تکراری', 'الملفات المكررة')), dupBox
      ));
    }

    return wrap(card(k, h('div', { class: 'empty' }, '—')));
  }

  window.ESMAIRO_TOOLS = { META, renderTool, clearCleanup };
})();
