// ESMAIRO Hub — 22 Built-in Offline-First Real Utility Tools (EN / FA / AR)
// Zero eval(), zero remote JS, zero untrusted innerHTML. Uses safe DOM creation.
(function () {
  const esc = s => String(s ?? '');
  const storeGet = (k, def) => { try { if (k === 'alarms' && window.EsmairoAndroidHub?.loadReminders) return JSON.parse(window.EsmairoAndroidHub.loadReminders()); const v = localStorage.getItem('eh_tool_' + k); return v ? JSON.parse(v) : def; } catch { return def; } };
  const storeSet = (k, v) => { try { const raw = JSON.stringify(v); localStorage.setItem('eh_tool_' + k, raw); if (k === 'alarms' && window.EsmairoAndroidHub?.saveReminders) window.EsmairoAndroidHub.saveReminders(raw); } catch {} };
  if (window.EsmairoAndroidHub?.loadReminders) { try { const remote = JSON.parse(window.EsmairoAndroidHub.loadReminders()); const local = JSON.parse(localStorage.getItem('eh_tool_alarms') || '[]'); if (remote.length) localStorage.setItem('eh_tool_alarms', JSON.stringify(remote)); else if (local.length) window.EsmairoAndroidHub.saveReminders(JSON.stringify(local)); } catch {} }
  const cp = (txt, toast) => {
    const s = String(txt ?? '');
    if (window.api && window.api.clipWrite) window.api.clipWrite(s);
    else if (navigator.clipboard) navigator.clipboard.writeText(s).catch(() => {});
    if (toast) toast('✓ ' + s.slice(0, 28));
  };
  const numStr = (n, d = 6) => Number.isFinite(n) ? String(Number(n.toFixed(d))) : '—';
  const fmtBytes = n => { if (!Number.isFinite(n) || n < 0) return '—'; const u = ['B', 'KB', 'MB', 'GB', 'TB']; let i = 0; while (n >= 1024 && i < 4) { n /= 1024; i++; } return n.toFixed(i ? 1 : 0) + ' ' + u[i]; };

  // Safe recursive-descent math parser (NO eval / Function!)
  function fact(n) {
    if (n < 0 || !Number.isFinite(n) || n > 170) throw new Error('range');
    if (Math.floor(n) !== n) return NaN;
    let r = 1; for (let k = 2; k <= n; k++) r *= k; return r;
  }
  function evalMath(expr, deg = false, ans = 0) {
    const s = String(expr || '').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/π/g, 'pi').replace(/φ/g, 'phi').replace(/\s+/g, '');
    if (!s) throw new Error('empty');
    let i = 0;
    const peek = () => s[i];
    const eat = c => { if (s[i] === c) { i++; return true; } return false; };
    const toR = x => deg ? x * Math.PI / 180 : x;
    const frR = x => deg ? x * 180 / Math.PI : x;
    const FNS = {
      sin: x => Math.sin(toR(x)), cos: x => Math.cos(toR(x)), tan: x => Math.tan(toR(x)),
      sind: x => Math.sin(x * Math.PI / 180), cosd: x => Math.cos(x * Math.PI / 180), tand: x => Math.tan(x * Math.PI / 180),
      asin: x => frR(Math.asin(x)), acos: x => frR(Math.acos(x)), atan: x => frR(Math.atan(x)),
      sinh: x => Math.sinh(x), cosh: x => Math.cosh(x), tanh: x => Math.tanh(x),
      sqrt: x => Math.sqrt(x), cbrt: x => Math.cbrt(x), abs: x => Math.abs(x),
      ln: x => Math.log(x), log: x => Math.log10(x), exp: x => Math.exp(x),
      floor: x => Math.floor(x), ceil: x => Math.ceil(x), round: x => Math.round(x),
      fact: x => fact(x)
    };
    const CONSTS = { pi: Math.PI, e: Math.E, phi: (1 + Math.sqrt(5)) / 2, ans: Number(ans) || 0 };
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

  // Load bundled data only when its tool is opened (also works with Electron file URLs).
  const dataLoads = Object.create(null);
  function loadBundledData(name, key) {
    if (window[key]) return Promise.resolve(window[key]);
    if (dataLoads[name]) return dataLoads[name];
    dataLoads[name] = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'data/' + name + '.js';
      script.onload = () => window[key] ? resolve(window[key]) : reject(new Error('missing data'));
      script.onerror = () => reject(new Error('data unavailable'));
      document.head.appendChild(script);
    }).catch(err => { delete dataLoads[name]; throw err; });
    return dataLoads[name];
  }
  function fortunePick(mode, values) {
    const saved = storeGet('fortune_bags_v1', {});
    const state = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
    let item = state[mode];
    if (!item || item.size !== values.length || !Array.isArray(item.bag)) item = {size:values.length, bag:[], last:-1};
    item.bag = item.bag.filter(i => Number.isInteger(i) && i >= 0 && i < values.length);
    if (!item.bag.length) {
      item.bag = values.map((_, i) => i);
      for (let i=item.bag.length-1;i>0;i--) { const j=Math.floor(Math.random()*(i+1)); [item.bag[i],item.bag[j]]=[item.bag[j],item.bag[i]]; }
      if (item.bag.length > 1 && item.bag[item.bag.length-1] === item.last) [item.bag[0],item.bag[item.bag.length-1]]=[item.bag[item.bag.length-1],item.bag[0]];
    }
    const idx = item.bag.pop(); item.last = idx; state[mode] = item; storeSet('fortune_bags_v1', state);
    return values[idx];
  }

  // ---------- tool catalog metadata + concise EN/FA/AR descriptions ----------
  const META = [
    ['fortune', 'fortune', 'prod'], ['salavat', 'salavat', 'prod'], ['quran', 'quran', 'prod'], ['supplications', 'supplications', 'prod'], ['alarms', 'bell', 'prod'], ['calc', 'calculator', 'math'], ['units', 'ruler', 'math'], ['base', 'binary', 'dev'],
    ['fin', 'percent', 'math'], ['loan', 'percent', 'math'], ['bmi', 'heart', 'prod'], ['calendar', 'calendar', 'math'],
    ['clock', 'clock', 'prod'], ['timer', 'timer', 'prod'], ['notes', 'note', 'prod'], ['todo', 'checklist', 'prod'],
    ['clip', 'clipboard', 'prod'], ['text', 'textTool', 'dev'], ['textops', 'textTool', 'dev'], ['json', 'braces', 'dev'],
    ['csv', 'grid', 'dev'], ['regex', 'regex', 'dev'], ['cron', 'clock', 'dev'], ['hash', 'hash', 'dev'],
    ['uuid', 'key', 'sec'], ['pass', 'shield', 'sec'], ['color', 'palette', 'media'], ['gradient', 'palette', 'media'],
    ['qr', 'qr', 'web'], ['imgtool', 'imageTool', 'media'], ['imgcomp', 'imageTool', 'media'],
    ['md', 'markdown', 'dev'], ['net', 'wifi', 'sys'], ['screen', 'monitor', 'media'], ['disk', 'diskScan', 'sys'],
    ['compass', 'compass', 'sys'], ['qibla', 'qibla', 'sys'], ['pray', 'pray', 'sys']
  ];

  const DESC = {
    compass: ['Digital compass with live heading, smooth rotating rose and calibration hints (works on phones with sensors).', 'قطب‌نما دیجیتال با زندهٔ جهت‌نما، گردش نرم رز و راهنمای کالیبراسیون (روی گوشی‌های مجهز به سنسور).', 'بوصلة رقمية مع اتجاه مباشر ووردة دوارة وإرشادات معايرة.'],
    qibla: ['Find the Qibla direction from your location: live compass needle toward the Kaaba plus distance in km.', 'جهت قبله را از موقعیت خود پیدا کنید: عقربهٔ زنده به سمت کعبه به‌همراه فاصله تا مکه بر حسب کیلومتر.', 'تحديد اتجاه القبلة من موقعك مع سهم مباشر و المسافة إلى مكة بالكيلومتر.'],
    pray: ['Prayer times (Fajr → Isha) with offline astronomical calculation, country/province/city picker, GPS, method & Asr madhhab selection, next-prayer banner and a header widget.', 'اوقات نماز (صبح تا شب) با محاسبهٔ نجومی آفلاین، انتخاب کشور/استان/شهر، GPS، انتخاب روش محاسبه و مذهب (شافعی/حنفی)، بنر نماز بعدی و نمایش در هدر.', 'مواقيت الصلاة (الفجر → العشاء) بحساب فلكي دون اتصال، واختيار الدولة/المدينة/المدينة، GPS، طريقة الحساب والمذهب، وعرض الصلاة القادمة في الرأس.'],
    alarms: ['Create event reminders (e.g. birthdays) with lead time (days/weeks/months early), 3 alert levels (toast, persistent banner, full-screen cover) and built-in or custom sounds.', 'یادآور رویداد (مثل تولد) با هشدار زودهنگام (روز/هفته/ماه قبل)، ۳ سطح هشدار (ساده، بنر بالا، تمام‌صفحه) و انتخاب آهنگ پیش‌فرض یا فایل دلخواه.', 'منبهات وتذكيرات مسبقة مع ٣ مستويات تنبيه وأصوات مدمجة أو ملفات صوتية خاصة.'],
    calc: ['Pro scientific calculator with DEG/RAD, memory (MC/MR/M+/M-), ANS, constants (π, e, φ), live preview & clickable history tape.', 'ماشین‌حساب علمی حرفه‌ای با حالت DEG/RAD، حافظه (MC/MR/M+/M-)، مقدار ANS، ثابت‌های π/e/φ، پیش‌نمایش زنده و تاریخچهٔ قابل کلیک.', 'آلة حاسبة علمية احترافية مع الذاكرة والسجل والتقييم المباشر.'],
    units: ['Instant localized converter for Length, Weight, Data, Speed, Area, Volume, Time, Pressure, Energy & Temperature.', 'تبدیل سریع و کاملاً فارسی/انگلیسی/عربی واحدهای طول، وزن، حجم داده، سرعت، مساحت، حجم، زمان، فشار، انرژی و دما.', 'تحويل فوري لوحدات الطول والوزن والبيانات والسرعة والمساحة والحرارة.'],
    base: ['Convert between Binary, Octal, Decimal, Hexadecimal and UTF-8 bytes in real time.', 'تبدیل لحظه‌ای اعداد بین مبنای ۲، ۸، ۱۰، ۱۶ و نمایش بایت‌های UTF-8 متن.', 'التحويل الفوري بين الأنظمة الثنائية والثمانية والعشرية والست عشرية.'],
    fin: ['Percentage, discount, margin & VAT calculator for everyday finance.', 'محاسبه‌گر درصد، تخفیف، سود و مالیات بر ارزش افزوده.', 'حاسبة النسبة المئوية والخصم والضريبة.'],
    loan: ['Calculate monthly installment (EMI), total interest & total repayment for loans.', 'محاسبه قسط ماهانه وام، کل سود پرداختی و مجموع بازپرداخت.', 'حساب القسط الشهري للقروض وإجمالي الفائدة.'],
    bmi: ['Check Body Mass Index, healthy weight range & daily calorie estimate (BMR/TDEE).', 'محاسبه شاخص توده بدنی (BMI)، بازه وزن سالم و نیاز کالری روزانه.', 'حساب مؤشر كتلة الجسم والوزن المثالي والسعرات اليومية.'],
    calendar: ['Accurate offline Jalali / Gregorian / Hijri date converter & age calculator.', 'تبدیل دقیق آفلاین تاریخ شمسی، میلادی و قمری به‌همراه محاسبه سن.', 'تحويل التاريخ الهجري والميلادي والشمسي وحساب العمر.'],
    clock: ['Live world clock — search and add any city or IANA timezone worldwide.', 'ساعت جهانی زنده — جستجو و افزودن هر شهر و منطقه زمانی در سراسر دنیا.', 'الساعة العالمية المباشرة مع إمكانية إضافة أي مدينة.'],
    timer: ['Stopwatch with laps, countdown timer & Pomodoro presets with chime.', 'کرنومتر با ثبت دور، تایمر شمارش معکوس و پومودورو همراه با زنگ هشدار.', 'ساعة إيقاف ومؤقت وبومودورو مع تنبيه صوتي.'],
    notes: ['Private offline scratchpad saved automatically on your device.', 'دفترچه یادداشت سریع و آفلاین با ذخیرهٔ خودکار روی دستگاه.', 'مفكرة سريعة محفوظة تلقائياً على جهازك.'],
    todo: ['Lightweight task checklist with completion tracking saved offline.', 'لیست کارهای روزانه (To-Do) آفلاین با ذخیرهٔ خودکار.', 'قائمة مهام يومية محفوظة تلقائياً.'],
    clip: ['Inspect, edit, transform and copy clipboard text safely.', 'مشاهده، ویرایش و کپی سریع متن کلیپ‌بورد سیستم.', 'عرض وتعديل ونسخ محتوى الحافظة.'],
    text: ['Word/character counter, Persian/Arabic normalizer & text diff tool.', 'شمارش کلمه/کاراکتر، نرمال‌ساز فارسی/عربی و مقایسهٔ دو متن (Diff).', 'عداد الكلمات وتنسيق النصوص العربية ومقارنتها.'],
    textops: ['Change case, sort lines, remove duplicates, reverse & strip blank lines.', 'تغییر حروف کوچک/بزرگ، مرتب‌سازی خطوط، حذف تکراری‌ها و برعکس‌سازی متن.', 'تحويل حالة الأحرف وفرز الأسطر وحذف التكرارات.'],
    json: ['Format, minify & validate JSON with instant syntax error details.', 'مرتب‌سازی، فشرده‌سازی و اعتبارسنجی JSON با نمایش دقیق خطا.', 'تنسيق وفحص وتصغير بيانات JSON.'],
    csv: ['Paste CSV or TSV data to inspect it as a clean interactive table.', 'تبدیل و نمایش داده‌های CSV/TSV به‌صورت جدول خوانا و مرتب.', 'عرض بيانات CSV/TSV في جدول منظم.'],
    regex: ['Live Regular Expression tester with flags and highlighted matches.', 'تست زندهٔ عبارات باقاعده (Regex) با فلگ‌ها و نمایش موارد یافت‌شده.', 'اختبار التعبيرات النمطية Regex مباشرة.'],
    cron: ['Decode cron expressions into plain language and preview next run times.', 'تفسیر خوانای عبارات Cron و نمایش ۵ زمان اجرای بعدی.', 'تحليل عبارات Cron وعرض المواعيد القادمة.'],
    hash: ['Offline SHA-1/256/512, Base64, URL, HTML & JWT decoder utilities.', 'تولید هش امن SHA-1/256/512 و انکود/دیکود Base64، URL و JWT.', 'توليد الهاش وفك تشفير Base64 وJWT.'],
    uuid: ['Generate cryptographically random UUID v4 & short NanoID tokens in bulk.', 'تولید انبوه شناسه‌های تصادفی امن UUID v4 و NanoID.', 'توليد معرفات UUID v4 وNanoID عشوائية آمنة.'],
    pass: ['Strong cryptographic password & passphrase generator with entropy meter.', 'تولید رمز عبور تصادفی امن با سنجش قدرت رمز.', 'مولد كلمات مرور قوية مع قياس الأمان.'],
    color: ['Color converter (HEX/RGB/HSL) & WCAG contrast accessibility checker.', 'تبدیل رنگ بین HEX/RGB/HSL و بررسی کنتراست خوانایی WCAG.', 'تحويل الألوان وفحص تباين WCAG.'],
    gradient: ['Visual CSS linear/radial gradient builder with one-click copy.', 'سازنده بصری گرادینت CSS با پیش‌نمایش زنده و کپی سریع کد.', 'منشئ تدرجات ألوان CSS مع نسخ فوري.'],
    qr: ['100% offline ISO/IEC 18004 QR code generator (export PNG).', 'تولید کاملاً آفلاین کد QR استاندارد با قابلیت ذخیره PNG.', 'مولد رموز QR دون اتصال مع حفظ PNG.'],
    imgtool: ['Inspect image dimensions/EXIF size and convert formats offline.', 'بررسی مشخصات و تبدیل فرمت تصاویر به‌صورت آفلاین.', 'فحص الصور وتحويل صيغها دون إنترنت.'],
    imgcomp: ['Resize & compress images offline to JPEG/WebP with quality slider.', 'تغییر اندازه و فشرده‌سازی آفلاین تصاویر با کنترل کیفیت و دانلود.', 'تغيير حجم وضغط الصور دون إنترنت.'],
    md: ['Safe offline Markdown editor with live rendered preview.', 'ویرایشگر امن Markdown با پیش‌نمایش زنده و بدون اسکریپت خارجی.', 'محرر Markdown آمن مع معاينة فورية.'],
    net: ['Inspect local network interfaces and run real ICMP ping checks.', 'مشاهده کارت‌های شبکه محلی و تست پینگ واقعی به آدرس‌های دلخواه.', 'عرض واجهات الشبكة وإجراء فحص Ping.'],
    screen: ['Display resolution, DPR, color depth & dead-pixel tester.', 'نمایش مشخصات نمایشگر و تست پیکسل سوخته با رنگ‌های تمام‌صفحه.', 'معلومات الشاشة وفحص البكسلات الميتة.'],
    disk: ['Async folder scanner for largest files & exact SHA-256 duplicates.', 'اسکن پوشه برای یافتن حجیم‌ترین فایل‌ها و فایل‌های دقیقاً تکراری.', 'فحص المجلدات للعثور على الملفات الكبيرة والمكررة.']
  };

  // ---------- Alarm Audio Synth + Global Background Daemon ----------
  let _almStop = null;
  function stopAlarmSound() { if (_almStop) { try { _almStop(); } catch {} _almStop = null; } }
  function playAlarmSound(sound, customPath) {
    stopAlarmSound();
    if (sound === 'custom' && customPath) {
      const url = /^https?:|^blob:|^data:|^file:/i.test(customPath) ? customPath : 'file:///' + customPath.replace(/\\/g, '/').replace(/^\/+/, '');
      const a = new Audio(url);
      a.loop = true; a.volume = 0.85;
      a.play().catch(() => playAlarmSound('bell', ''));
      _almStop = () => { a.pause(); a.src = ''; };
      return;
    }
    try {
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      const presets = {
        chime: [523, 659, 784, 1046], bell: [880, 1175], siren: [600, 950],
        digital: [1000, 1000, 0, 1000], soft: [392, 494, 587]
      };
      const notes = presets[sound] || presets.chime;
      let idx = 0, alive = true, iv = null;
      const pulse = () => {
        if (!alive) return;
        const f = notes[idx++ % notes.length];
        if (!f) return;
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = sound === 'siren' ? 'sawtooth' : sound === 'digital' ? 'square' : 'sine';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.001, ac.currentTime);
        g.gain.exponentialRampToValueAtTime(sound === 'soft' ? 0.12 : 0.22, ac.currentTime + 0.04);
        g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.36);
        o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.38);
      };
      pulse(); iv = setInterval(pulse, sound === 'siren' ? 320 : 480);
      _almStop = () => { alive = false; clearInterval(iv); try { ac.close(); } catch {} };
    } catch {}
  }

  let _almDaemonIv = null, _almHandler = null;
  function checkAlarmsTick() {
    const list = storeGet('alarms', []);
    if (!Array.isArray(list) || !list.length) return;
    const now = Date.now();
    let changed = false;
    for (const a of list) {
      if (!a.enabled) continue;
      const targetMs = Date.parse(a.datetime);
      if (!Number.isFinite(targetMs)) continue;
      const leadMs = (Number(a.leadVal) || 0) * ({ min: 6e4, hr: 36e5, day: 864e5, wk: 6048e5, mo: 2592e6 }[a.leadUnit] || 6e4);
      const fireAt = targetMs - leadMs;
      const firedKey = a.lastFiredAt || 0;
      if (now >= fireAt && firedKey < fireAt && now - fireAt < 864e5 * 2) {
        a.lastFiredAt = now;
        if (a.repeat === 'daily') a.datetime = new Date(targetMs + 864e5).toISOString().slice(0, 16);
        else if (a.repeat === 'weekly') a.datetime = new Date(targetMs + 6048e5).toISOString().slice(0, 16);
        else if (a.repeat === 'yearly') { const d = new Date(targetMs); d.setFullYear(d.getFullYear() + 1); a.datetime = d.toISOString().slice(0, 16); }
        else a.enabled = false;
        changed = true;
        if (_almHandler) _almHandler(a);
      }
    }
    if (changed) storeSet('alarms', list);
  }
  function startAlarmDaemon(onFire) {
    _almHandler = onFire;
    if (_almDaemonIv) return;
    setTimeout(checkAlarmsTick, 2500);
    _almDaemonIv = setInterval(checkAlarmsTick, 15000);
  }
  window.ESMAIRO_ALARMS = { startDaemon: startAlarmDaemon, testSound: playAlarmSound, stopSound: stopAlarmSound, checkNow: checkAlarmsTick };

  // Shared live cleanup hook when user leaves a tool
  let activeCleanup = null;
  function clearCleanup() { if (activeCleanup) { try { activeCleanup(); } catch {} activeCleanup = null; } }

  // ---------- individual tool renderers ----------
  // ===================== Prayer times / Qibla / Compass =====================
  const KAABA = { lat: 21.422487, lon: 39.826206 };
  const PRAY_METHODS = [
    // key, fajrAngle, ishaAngleOrMinutes, isMinutes, names[en,fa,ar]
    ['tehran', 17.7, 14, 0, ['Tehran (17.7° / 14°)', 'تهران (۱۷٫۷° / ۱۴°)', 'طهران']],
    ['mwl', 18, 17, 0, ['Muslim World League (18° / 17°)', 'اتحادیه جهانی اسلام (۱۸° / ۱۷°)', 'رابطة العالم الإسلامي']],
    ['isna', 15, 15, 0, ['ISNA (15° / 15°)', 'آمریکا ISNA (۱۵° / ۱۵°)', 'أمريكا ISNA']],
    ['egypt', 19.5, 17.5, 0, ['Egypt (19.5° / 17.5°)', 'مصر (۱۹٫۵° / ۱۷٫۵°)', 'مصر']],
    ['karachi', 18, 18, 0, ['Karachi (18° / 18°)', 'کراچی (۱۸° / ۱۸°)', 'كراتشي']],
    ['makkah', 18.5, 90, 1, ['Umm al-Qura (Isha = Maghrib +90m)', 'ام‌القری (عشاء = مغرب + ۹۰ دقیقه)', 'أم القرى']]
  ];
  const PRAY_KEYS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
  const PRAY_NAMES = {
    en: { fajr: 'Fajr', sunrise: 'Sunrise', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' },
    fa: { fajr: 'صبح', sunrise: 'طلوع خورشید', dhuhr: 'ظهر', asr: 'عصر', maghrib: 'غروب', isha: 'شب' },
    ar: { fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' }
  };
  const jdFrom = (y, m, d) => {
    const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  };
  const dtr = d => d * Math.PI / 180, rtd = r => r * 180 / Math.PI;
  const dsin = d => Math.sin(dtr(d)), dcos = d => Math.cos(dtr(d)), dtan = d => Math.tan(dtr(d));
  const dasin = x => rtd(Math.asin(x)), dacos = x => rtd(Math.acos(x)), datan2 = (y, x) => rtd(Math.atan2(y, x));
  const darccot = x => rtd(Math.atan(1 / x));
  const fixAngle = a => { a = a - 360 * Math.floor(a / 360); return a < 0 ? a + 360 : a; };
  const fixHour = a => { a = a - 24 * Math.floor(a / 24); return a < 0 ? a + 24 : a; };

  function prayCompute(lat, lon, y, m, d, tzHours, methodKey, asrFactor) {
    const M = PRAY_METHODS.find(x => x[0] === methodKey) || PRAY_METHODS[0];
    const jDate = jdFrom(y, m, d) - 0.5 - lon / (15 * 24);
    const sunPos = (jd) => {
      const D = jd - 2451545.0;
      const g = fixAngle(357.529 + 0.98560028 * D);
      const q = fixAngle(280.459 + 0.98564736 * D);
      const L = fixAngle(q + 1.915 * dsin(g) + 0.020 * dsin(2 * g));
      const e = 23.439 - 0.00000036 * D;
      const RA = fixHour(datan2(dcos(e) * dsin(L), dcos(L)) / 15);
      return { decl: dasin(dsin(e) * dsin(L)), eqt: q / 15 - RA };
    };
    const midDay = t => fixHour(12 - sunPos(jDate + t).eqt);
    const sunAngleTime = (angle, t, ccw) => {
      const { decl } = sunPos(jDate + t);
      const x = (-dsin(angle) - dsin(decl) * dsin(lat)) / (dcos(decl) * dcos(lat));
      if (x > 1 || x < -1) return NaN;
      const T = dacos(x) / 15;
      return midDay(t) + (ccw ? -T : T);
    };
    const asrTime = (factor, t) => {
      const { decl } = sunPos(jDate + t);
      return sunAngleTime(-darccot(factor + dtan(Math.abs(lat - decl))), t, false);
    };
    const fajr = sunAngleTime(M[1], 5 / 24, true);
    const sunrise = sunAngleTime(0.833, 6 / 24, true);
    const dhuhr = midDay(12 / 24) + 1 / 60;
    const asrT = asrTime(asrFactor || 1, 13 / 24);
    const sunset = sunAngleTime(0.833, 18 / 24, false);
    const maghrib = methodKey === 'tehran' ? sunAngleTime(4.5, 18 / 24, false) : sunset;
    const isha = M[3] === 1 ? maghrib + M[2] / 60 : sunAngleTime(M[2], 18 / 24, false);
    const toLocal = t => (isNaN(t) ? NaN : fixHour(t + tzHours - lon / 15));
    return { fajr: toLocal(fajr), sunrise: toLocal(sunrise), dhuhr: toLocal(dhuhr), asr: toLocal(asrT), maghrib: toLocal(maghrib), isha: toLocal(isha) };
  }

  function tzOffsetHours(tzName, date = new Date()) {
    if (!tzName) return -date.getTimezoneOffset() / 60;
    try {
      const now = date;
      const dtf = new Intl.DateTimeFormat('en-US', { timeZone: tzName, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
      const p = {};
      dtf.formatToParts(now).forEach(x => { p[x.type] = x.value; });
      const asUTC = Date.UTC(+p.year, +p.month - 1, +p.day, +(p.hour === '24' ? 0 : p.hour), +p.minute, +p.second);
      return Math.round((asUTC - now.getTime()) / 60000) / 60;
    } catch { return -date.getTimezoneOffset() / 60; }
  }

  const prayFmt = (t, lang) => {
    if (t == null || isNaN(t)) return '—';
    let hh = Math.floor(t), mm = Math.round((t - hh) * 60);
    if (mm >= 60) { hh += 1; mm -= 60; }
    hh = ((hh % 24) + 24) % 24;
    let out = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
    if (lang === 'fa') out = out.replace(/[0-9]/g, d => '۰۱۲۳۴۵۶۷۸۹'[+d]);
    return out;
  };

  function locationTimezone(P) {
    if (P.tz) return P.tz;
    try { return typeof window.tzlookup === 'function' ? window.tzlookup(P.lat, P.lon) : ''; } catch { return ''; }
  }
  function prayNext(D) {
    try {
      const P = D && D.pray;
      if (!P || !Number.isFinite(P.lat) || !Number.isFinite(P.lon) || (!P.name && !P.lat && !P.lon)) return null;
      const now = new Date(), zone = locationTimezone(P);
      const parts = zone ? new Intl.DateTimeFormat('en-CA', { timeZone: zone, year:'numeric', month:'numeric', day:'numeric' }).formatToParts(now).reduce((o,x) => (o[x.type] = x.value, o), {}) : { year: now.getFullYear(), month: now.getMonth()+1, day: now.getDate() };
      const base = Date.UTC(+parts.year, +parts.month - 1, +parts.day, 12);
      for (let i = 0; i < 2; i++) {
        const day = new Date(base + i * 86400000), y = day.getUTCFullYear(), m = day.getUTCMonth() + 1, d = day.getUTCDate();
        const tz = tzOffsetHours(zone, day);
        const t0 = prayCompute(P.lat, P.lon, y, m, d, tz, P.method, P.asr || 1);
        for (const k of PRAY_KEYS) {
          if (k === 'sunrise' || !Number.isFinite(t0[k])) continue;
          const at = new Date(Date.UTC(y, m - 1, d) + (t0[k] - tz) * 3600000);
          if (at > now) return { key: k, hour: t0[k], at, tomorrow: i > 0 };
        }
      }
      return null;
    } catch { return null; }
  }

  const qiblaBearing = (lat, lon) => {
    const f1 = dtr(lat), f2 = dtr(KAABA.lat), dl = dtr(KAABA.lon - lon);
    const y = Math.sin(dl) * Math.cos(f2);
    const x = Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl);
    return ((Math.atan2(y, x) * 180 / Math.PI) + 360) % 360;
  };
  const geoDistanceKm = (lat1, lon1, lat2, lon2) => {
    const R = 6371, f1 = dtr(lat1), f2 = dtr(lat2), df = dtr(lat2 - lat1), dl = dtr(lon2 - lon1);
    const a = Math.sin(df / 2) ** 2 + Math.cos(f1) * Math.cos(f2) * Math.sin(dl / 2) ** 2;
    return Math.round(2 * R * Math.asin(Math.sqrt(a)));
  };

  function startHeading(cb, lat, lon) {
    if (window.EsmairoAndroidHub && window.EsmairoAndroidHub.startCompass) {
      window.__esmairoCompass = (heading, accuracy) => cb(heading, accuracy > 0);
      const ok = window.EsmairoAndroidHub.startCompass(Number(lat) || 0, Number(lon) || 0);
      activeCleanup = () => { window.EsmairoAndroidHub.stopCompass(); window.__esmairoCompass = null; };
      return Boolean(ok);
    }
    const attach = () => {
      const handler = e => {
        if (e.webkitCompassHeading != null) cb(e.webkitCompassHeading, true);
        else if (e.absolute && e.alpha != null) cb((360 - e.alpha + (screen.orientation?.angle || 0)) % 360, true);
      };
      window.addEventListener('deviceorientationabsolute', handler, true);
      window.addEventListener('deviceorientation', handler, true);
      activeCleanup = () => { window.removeEventListener('deviceorientationabsolute', handler, true); window.removeEventListener('deviceorientation', handler, true); };
    };
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        DeviceOrientationEvent.requestPermission().then(r => { if (r === 'granted') attach(); }).catch(() => {}); return true;
      }
      attach(); return true;
    } catch { return false; }
  }

  function renderPrayTool(k, ctx, ui) {
    const { h, toast } = ctx;
    const { L, wrap, card, row, btn, sel } = ui;
    const lang = ctx.lang;
    const D = ctx.D || {};
    if (!D.pray) D.pray = { lat: 0, lon: 0, name: '', tz: '', method: 'tehran', asr: 1, hdr: false };
    const P = D.pray;
    const save = () => { try { ctx.save && ctx.save(); } catch {} };
    const nm = PRAY_NAMES[lang] || PRAY_NAMES.en;
    const fa = lang === 'fa';

    // ---------- shared: location helpers ----------
    const pickGps = async () => {
      try {
        const g = await (window.api && window.api.geo ? window.api.geo() : null);
        if (!g || g.lat == null) { toast(L('Location unavailable — allow location permission', 'موقعیت در دسترس نبود — مجوز موقعیت را بدهید', 'تعذّر تحديد الموقع — اسمح بصلاحية الموقع')); return; }
        P.lat = +g.lat; P.lon = +g.lon; P.name = L('Current location', 'موقعیت فعلی', 'الموقع الحالي');
        P.tz = typeof window.tzlookup === 'function' ? window.tzlookup(P.lat, P.lon) : '';
        save(); renderSelf();
      } catch { toast('✗ GPS'); }
    };
    const fillTz = async () => {
      try {
        const r = await window.api.json(`https://api.aladhan.com/v1/timings/?latitude=${P.lat}&longitude=${P.lon}&method=0`);
        const tz = r && r.data && r.data.meta && r.data.meta.timezone;
        if (typeof tz === 'string' && tz) P.tz = tz;
      } catch {}
      if (!P.tay && !P.tz) P.tz = '';
    };

    let _reRender = null;
    const renderSelf = () => { try { _reRender && _reRender(); } catch {} };

    // ---------- PRAY view ----------
    const prayView = () => {
      const now = new Date(), zone = locationTimezone(P);
      const tz = tzOffsetHours(zone, now);
      const cityParts = zone ? new Intl.DateTimeFormat('en-CA', { timeZone: zone, year:'numeric', month:'numeric', day:'numeric' }).formatToParts(now).reduce((o,x) => (o[x.type] = x.value, o), {}) : null;
      const cy = cityParts ? +cityParts.year : now.getFullYear(), cm = cityParts ? +cityParts.month : now.getMonth() + 1, cd = cityParts ? +cityParts.day : now.getDate();
      const times = (P.lat && P.lon) ? prayCompute(P.lat, P.lon, cy, cm, cd, tz, P.method, P.asr || 1) : null;
      const nx = prayNext(D);

      const locCard = card('🌍 ' + L('Location', 'موقعیت مکان', 'الموقع'),
        h('div', { class: 'row', style: 'flex-wrap:wrap;gap:8px' },
          btn('📍 ' + L('Use GPS', 'استفاده از GPS', 'استخدام GPS'), pickGps, 'pr'),
          h('span', { style: 'font-weight:700' }, P.name || (P.lat ? `${P.lat.toFixed(3)}, ${P.lon.toFixed(3)}` : '—'))
        ),
        h('div', { class: 'row', style: 'flex-wrap:wrap;gap:8px;margin-top:8px' }, locationCascade())
      );

      const methodSel = sel(PRAY_METHODS.map(m => [m[0], m[4][lang === 'fa' ? 1 : lang === 'ar' ? 2 : 0]]), P.method || 'tehran', v => { P.method = v; save(); renderSelf(); });
      const asrSel = sel([[1, L('Shafi (default)', 'شافعی (پیش‌فرض)', 'شافعي')], [2, L('Hanafi', 'حنفی', 'حنفي')]], P.asr || 1, v => { P.asr = +v; save(); renderSelf(); });
      const hdrChip = h('button', { class: P.hdr ? 'chip on' : 'chip', onclick: () => { P.hdr = !P.hdr; save(); renderSelf(); } }, (P.hdr ? '✓ ' : '') + L('Show in header', 'نمایش در هدر', 'إظهار في الرأس'));

      const methodCard = card('⚙️ ' + L('Calculation', 'محاسبه', 'الحساب'),
        h('div', { class: 'row', style: 'flex-wrap:wrap;gap:8px' },
          h('small', {}, L('Method', 'روش', 'الطريقة')), methodSel,
          h('small', {}, L('Asr', 'مذهب عصر', 'المذهب')), asrSel,
          hdrChip
        ));

      if (!times) {
        return wrap(locCard, methodCard, h('div', { class: 'empty' }, L('Pick a location (GPS or city) to see prayer times', 'برای دیدن اوقات نماز، موقعیت را انتخاب کنید (GPS یا شهر)', 'اختر موقعاً لعرض مواقيت الصلاة')));
      }

      const nxHtml = nx ? h('div', { class: 'pray-next' },
        h('b', {}, '🕌 ' + (nm[nx.key] || nx.key)),
        h('span', {}, ' · ' + prayFmt(nx.hour, lang)),
        nx.tomorrow ? h('small', {}, ' (' + L('tomorrow', 'فردا', 'غداً') + ')') : null
      ) : null;

      const tiles = h('div', { class: 'pray-grid' },
        PRAY_KEYS.map(pk => h('div', { class: 'pray-tile' + (nx && nx.key === pk ? ' on' : '') },
          h('small', {}, nm[pk]),
          h('b', {}, prayFmt(times[pk], lang))
        ))
      );

      // 7-day strip
      const week = h('div', { class: 'pray-week' },
        Array.from({ length: 7 }, (_, i) => {
          const dt = new Date(Date.UTC(cy, cm - 1, cd + i, 12));
          const t = prayCompute(P.lat, P.lon, dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate(), tzOffsetHours(zone, dt), P.method, P.asr || 1);
          const wd = new Intl.DateTimeFormat(lang === 'fa' ? 'fa-IR' : lang === 'ar' ? 'ar' : 'en', { weekday: 'short' }).format(dt);
          return h('div', { class: 'pray-daycol' + (i === 0 ? ' on' : '') },
            h('small', {}, wd),
            h('small', {}, '🌅 ' + prayFmt(t.sunrise, lang)),
            h('small', {}, '🕌 ' + prayFmt(t.dhuhr, lang)),
            h('small', {}, '🌇 ' + prayFmt(t.maghrib, lang))
          );
        })
      );

      return wrap(
        locCard, methodCard,
        card('🕐 ' + L('Today', 'امروز اليوم', 'اليوم'), nxHtml, tiles),
        card('📅 ' + L('Next 7 days', '۷ روز آینده', 'الأيام السبعة'), week),
        h('small', { class: 'mu', style: 'display:block;text-align:center' }, L('Astronomical calculation · offline · adjust method for your region', 'محاسبهٔ نجومی · آفلاین · روش را متناسب منطقه خود تنظیم کنید', 'حساب فلكي · دون اتصال · اضبط الطريقة لمنطقتك'))
      );
    };

    // Offline GeoNames-based place list; no dependency on an unreliable country API.
    const locationCascade = () => {
      const box = h('div', { class: 'pray-cascade' });
      const countrySearch = h('input', { placeholder: L('Search countries…', 'جستجوی کشور…', 'بحث عن دولة…') });
      const citySearch = h('input', { placeholder: L('Search cities…', 'جستجوی شهر (نام لاتین)…', 'بحث عن مدينة…') });
      const country = h('select', {}), city = h('select', {});
      let data = {}, selected = '';
      const cityAliases = {tehran:'تهران',mashhad:'مشهد',isfahan:'اصفهان',shiraz:'شیراز',tabriz:'تبریز',karaj:'کرج',qom:'قم',ahvaz:'اهواز',kermanshah:'کرمانشاه',urmia:'ارومیه',rasht:'رشت',kerman:'کرمان',yazd:'یزد',ardabil:'اردبیل',hamadan:'همدان',arak:'اراک',zanjan:'زنجان',qazvin:'قزوین',sanandaj:'سنندج',gorgan:'گرگان',sari:'ساری',bushehr:'بوشهر',bandarabbas:'بندرعباس',zahedan:'زاهدان',khorramabad:'خرم آباد',birjand:'بیرجند',bojnurd:'بجنورد',shahrkord:'شهرکرد',yasuj:'یاسوج',ilam:'ایلام',semnan:'سمنان'};
      const alias = x => cityAliases[x[0].toLowerCase().replace(/[^a-z]/g, '')] || '';
      const names = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames([lang === 'fa' ? 'fa' : lang === 'ar' ? 'ar' : 'en'], { type: 'region' }) : null;
      const fillCities = () => {
        const q = citySearch.value.trim().toLocaleLowerCase();
        const list = (data[selected] || []).filter(x => !q || (x[0] + ' ' + alias(x)).toLocaleLowerCase().includes(q)).slice(0, 200);
        city.replaceChildren(h('option', { value: '' }, L('Choose city (search to narrow)', 'شهر را انتخاب یا جستجو کنید', 'اختر المدينة أو ابحث عنها')), ...list.map((x, i) => h('option', { value: String(i + 1) }, (alias(x) ? alias(x) + ' · ' : '') + x[0] + ' · ' + x[1] + ', ' + x[2])));
        city.onchange = () => { const x = list[Number(city.value) - 1]; if (!x) return; P.lat = x[1]; P.lon = x[2]; P.name = x[0]; P.tz = typeof window.tzlookup === 'function' ? window.tzlookup(P.lat, P.lon) : ''; save(); renderSelf(); };
      };
      const fillCountries = () => {
        const q = countrySearch.value.trim().toLocaleLowerCase();
        const list = Object.keys(data).map(code => ({ code, name: names ? names.of(code) : code })).filter(x => !q || (x.name + ' ' + x.code).toLocaleLowerCase().includes(q)).sort((a,b) => a.name.localeCompare(b.name, lang));
        country.replaceChildren(h('option', { value: '' }, L('Select country…', 'کشور…', 'الدولة…')), ...list.map(x => h('option', { value:x.code }, x.name)));
      };
      countrySearch.addEventListener('input', fillCountries);
      citySearch.addEventListener('input', fillCities);
      country.addEventListener('change', () => { selected = country.value; citySearch.value = ''; fillCities(); });
      const manual = h('div', { class: 'row', style: 'gap:6px;margin-top:6px;flex-wrap:wrap' },
        h('input', { placeholder: 'lat', dir: 'ltr', style: 'width:90px', id: 'pray-lat', value: P.lat || '' }),
        h('input', { placeholder: 'lon', dir: 'ltr', style: 'width:90px', id: 'pray-lon', value: P.lon || '' }),
        btn('💾 ' + L('Save', 'ثبت', 'حفظ'), () => {
          const la = parseFloat((document.getElementById('pray-lat') || {}).value);
          const lo = parseFloat((document.getElementById('pray-lon') || {}).value);
          if (!Number.isFinite(la) || !Number.isFinite(lo) || Math.abs(la) > 90 || Math.abs(lo) > 180) { toast('lat / lon'); return; }
          P.lat = la; P.lon = lo; P.name = `${la.toFixed(3)}, ${lo.toFixed(3)}`; P.tz = typeof window.tzlookup === 'function' ? window.tzlookup(la, lo) : ''; save(); renderSelf();
        })
      );
      box.append(h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap' }, countrySearch, country), h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap;margin-top:6px' }, citySearch, city), manual,
        h('small', { class: 'mu' }, L('Offline city data: GeoNames · Times use the location timezone.', 'دادهٔ شهرها: GeoNames، آفلاین · اوقات با منطقهٔ زمانی شهر محاسبه می‌شود.', 'بيانات المدن من GeoNames دون اتصال · الأوقات حسب المنطقة الزمنية للمدينة.')));
      if (typeof fetch !== 'function') { country.append(h('option', {}, L('Use GPS', 'از GPS استفاده کنید', 'استخدم GPS'))); return box; }
      fetch('cities-lite.json').then(r => { if (!r.ok) throw new Error(); return r.json(); }).then(d => { data = d; fillCountries(); fillCities(); }).catch(() => { country.replaceChildren(h('option', {}, L('City database unavailable; use GPS', 'فهرست شهرها در دسترس نیست؛ از GPS استفاده کنید', 'بيانات المدن غير متاحة؛ استخدم GPS'))); });
      return box;
    };

    // ---------- COMPASS / QIBLA shared dial ----------
    const sensorView = (kind) => {
      const headingEl = h('b', { class: 'pray-hd' }, '—°');
      const subEl = h('small', { class: 'pray-sub' }, '');
      const rose = h('div', { class: 'pray-rose' },
        h('span', { class: 'r-n' }, 'N'), h('span', { class: 'r-e' }, 'E'),
        h('span', { class: 'r-s' }, 'S'), h('span', { class: 'r-w' }, 'W')
      );
      const qiblaNeedle = kind === 'qibla'
        ? h('div', { class: 'pray-qneedle', style: 'visibility:hidden' }, h('i', {}, '🕋')) : null;
      const dial = h('div', { class: 'pray-dial' },
        rose,
        qiblaNeedle,
        h('div', { class: 'pray-index' })
      );

      let started = false;
      const startBtn = btn('🧭 ' + L('Start compass', 'شروع قطب‌نما', 'تشغيل البوصلة'), async () => {
        if (started) return;
        started = true;
        startBtn.disabled = true;
        const qbNow = (kind === 'qibla' && P.lat && P.lon) ? qiblaBearing(P.lat, P.lon) : 0;
        let received = false;
        subEl.textContent = L('Waiting for compass…', 'در انتظار قطب‌نما…', 'بانتظار البوصلة…');
        const ok = startHeading((hd, accurate) => {
          received = true; startBtn.style.display = 'none';
          headingEl.textContent = (lang === 'fa' ? Math.round(hd).toLocaleString('fa-IR') : Math.round(hd)) + '°';
          rose.style.transform = `rotate(${-hd}deg)`;
          if (qiblaNeedle) { qiblaNeedle.style.visibility = 'visible'; qiblaNeedle.style.transform = `rotate(${qbNow - hd}deg)`; }
          subEl.textContent = kind === 'qibla'
            ? (accurate === false ? L('Low compass accuracy; calibrate away from metal.', 'دقت قطب‌نما کم است؛ دور از فلز گوشی را به شکل ۸ حرکت دهید.', 'دقة البوصلة منخفضة؛ عاير الهاتف بعيداً عن المعادن.') : L('Keep flat and away from metal; recalibrate with a figure-8.', 'گوشی را صاف و دور از فلز نگه دارید؛ برای کالیبراسیون آن را به شکل ۸ حرکت دهید.', 'أبق الهاتف مستوياً وبعيداً عن المعادن.'))
            : L('Calibrate by moving your phone in a figure-8', 'کالیبراسیون: گوشی را به شکل ۸ حرکت دهید', 'عايرة الهاتف على شكل 8');
        }, P.lat, P.lon);
        if (!ok) {
          started = false; startBtn.disabled = false;
          subEl.textContent = L('Waiting for sensors…', 'در انتظار سنسورها…', 'في انتظار المستشعرات…');
          setTimeout(() => { if (subEl.textContent.includes('Waiting') || subEl.textContent.includes('انتظار') || subEl.textContent.includes('انتظار')) subEl.textContent = L('No sensor data — is this a phone with a magnetometer?', 'داده‌ای از سنسور نرسید — آیا گوشی مجهز به مغناطیس‌سنج است؟', 'لا بيانات من المستشعر — هل هذا هاتف ببوصلة؟'); }, 4000);
        }
        if (ok) setTimeout(() => { if (!received && startBtn.isConnected) { started = false; startBtn.disabled = false; subEl.textContent = L('No compass data. Check your sensor and try again.', 'داده‌ای از قطب‌نما نرسید؛ حسگر را بررسی و دوباره تلاش کنید.', 'لا توجد بيانات للبوصلة؛ تحقق من المستشعر.'); clearCleanup(); } }, 6000);
      }, 'pr');

      if (kind === 'qibla') {
        if (!(P.lat && P.lon)) {
          return wrap(card('🕋 ' + L('Qibla', 'قبله', 'القبلة'),
            h('div', { class: 'empty' }, L('First set your location in the Prayer times tool', 'ابتدا موقعیت را در ابزار «اوقات نماز» تنظیم کنید', 'اضبط موقعك أولاً في أداة مواقيت الصلاة')),
            row(btn('📍 ' + L('Use GPS now', 'استفاده از GPS الان', 'استخدام GPS الآن'), pickGps, 'pr'))
          ));
        }
        const qb = qiblaBearing(P.lat, P.lon);
        const dist = geoDistanceKm(P.lat, P.lon, KAABA.lat, KAABA.lon);
        const qbTxt = (lang === 'fa' ? Math.round(qb).toLocaleString('fa-IR') : Math.round(qb)) + '°';
        const subEl0 = h('small', { class: 'pray-sub' }, `${L('Qibla bearing', 'جهت قبله', 'اتجاه القبلة')}: ${qbTxt} · ${dist.toLocaleString(lang === 'fa' ? 'fa-IR' : 'en')} ${L('km', 'کیلومتر', 'كم')}`);
        return wrap(
          card('🕋 ' + L('Qibla Finder', 'یابندهٔ قبله', 'تحديد القبلة'),
            h('div', { class: 'row', style: 'justify-content:center' }, subEl0),
            dial,
            h('div', { class: 'row', style: 'justify-content:center;gap:10px' }, headingEl, startBtn),
            subEl,
            h('small', { class: 'mu', style: 'display:block;text-align:center' }, L('Turn until the 🕋 arrow aligns with the index (top)', 'بچرخید تا فلش 🕋 با نشانگر بالا هم‌راستا شود', 'دور حتى يتطابق سهم 🕋 مع المؤشر الأعلى'))
          )
        );
      }

      return wrap(
        card('🧭 ' + L('Compass', 'قطب‌نما', 'البوصلة'),
          dial,
          h('div', { class: 'row', style: 'justify-content:center;align-items:center;gap:12px' }, headingEl, startBtn),
          subEl,
          h('small', { class: 'mu', style: 'display:block;text-align:center' }, L('Keep the phone flat for best accuracy', 'گوشی را صاف نگه دارید تا دقیق‌تر باشد', 'أبقِ الهاتف أفقيًا لدقة أعلى'))
        )
      );
    };

    const bodyEl = k === 'pray' ? prayView() : sensorView(k);
    const head = h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap;margin-bottom:8px' },
      h('span', { style: 'font-weight:800' }, '🕌 ' + (k === 'compass' ? L('Compass', 'قطب‌نما', 'البوصلة') : k === 'qibla' ? L('Qibla', 'قبله', 'القبلة') : L('Prayer Times', 'اوقات نماز', 'مواقيت الصلاة')))
    );
    const rootEl = h('div', {}, head, bodyEl);
    _reRender = () => {
      const fresh = k === 'pray' ? prayView() : sensorView(k);
      rootEl.replaceChildren(head.cloneNode(true), fresh);
    };
    return rootEl;
  }

  function renderTool(k, ctx) {
    clearCleanup();
    const { h, toast, lang } = ctx;
    const L = (en, fa, ar) => lang === 'fa' ? fa : lang === 'ar' ? ar : en;
    const li = lang === 'fa' ? 1 : lang === 'ar' ? 2 : 0;
    const descTxt = (DESC[k] && DESC[k][li]) || '';
    const wrap = (...ch) => h('div', { class: 'ut-wrap' }, descTxt ? h('p', { class: 'ut-desc' }, descTxt) : null, ...ch);
    const card = (title, ...ch) => h('section', { class: 'card ut-card' }, title ? h('h3', {}, title) : null, ...ch);
    const row = (...ch) => h('div', { class: 'row ut-row' }, ...ch);
    const btn = (lbl, fn, cls = '') => h('button', { type: 'button', class: cls, onclick: fn }, lbl);
    const copyBtn = get => btn('📋 ' + L('Copy', 'کپی', 'نسخ'), () => cp(get(), toast));
    const sel = (opts, val, fn) => {
      const s = h('select', { onchange: e => fn(e.target.value) }, opts.map(([v, l]) => h('option', { value: v, selected: String(v) === String(val) }, l)));
      return s;
    };

    if (k === 'fortune') {
      const modes = [
        ['daily', L('Daily fortune', 'فال روز', 'فأل اليوم')],
        ['hafez', L('Hafez', 'حافظ', 'حافظ')],
        ['tarot', L('Tarot', 'تاروت', 'تاروت')],
        ['coffee', L('Coffee', 'قهوه', 'القهوة')],
        ['intention', L('Intention', 'استخاره نمادین', 'نية رمزية')]
      ];
      const tarot = [
        ['The Star','ستاره','النجمة','✦','Hope and renewal; take a small step toward what matters.','امید و تجدید قوا؛ قدمی کوچک به سوی چیزی که برایت مهم است بردار.','الأمل والتجدد؛ اتخذ خطوة صغيرة نحو ما يهمك.'],
        ['The Sun','خورشید','الشمس','☼','Clarity and warmth; notice the progress you have already made.','روشنی و انرژی؛ پیشرفتی را که تا اینجا داشته‌ای ببین.','الوضوح والدفء؛ لاحظ التقدم الذي أحرزته.'],
        ['The Moon','ماه','القمر','☾','Uncertainty invites patience; check the facts before deciding.','ابهام به صبر دعوت می‌کند؛ پیش از تصمیم واقعیت‌ها را بررسی کن.','الغموض يدعو إلى الصبر؛ تحقق من الحقائق قبل القرار.'],
        ['Strength','قدرت','القوة','❋','Gentle courage and self-control can be stronger than haste.','شجاعت آرام و خویشتن‌داری از شتاب‌زدگی نیرومندتر است.','الشجاعة الهادئة وضبط النفس أقوى من التسرع.'],
        ['The Hermit','گوشه‌نشین','الناسك','✧','Make room for quiet thought before choosing a direction.','پیش از انتخاب مسیر، زمانی برای فکر کردن در سکوت بگذار.','امنح نفسك وقتاً للتفكير الهادئ قبل اختيار الطريق.'],
        ['The World','جهان','العالم','◎','A chapter may be ending; acknowledge what you have learned.','شاید فصلی رو به پایان باشد؛ آنچه آموخته‌ای را قدر بدان.','قد يقترب فصل من نهايته؛ قدّر ما تعلمته.']
      ];
      tarot.push(
        ['The Fool','ابله','الأحمق','✧','A new beginning calls for curiosity and care.','آغاز تازه‌ای است؛ با کنجکاوی و احتیاط پیش برو.','بداية جديدة تدعو إلى الفضول والحذر.'],
        ['The Magician','جادوگر','الساحر','✦','Notice the resources and skills already available to you.','به توانایی‌ها و امکاناتی که اکنون داری توجه کن.','انتبه إلى مهاراتك ومواردك المتاحة.'],
        ['The High Priestess','کاهنه','الكاهنة','☾','Listen to your intuition, then check it against reality.','به حس درونی گوش بده و آن را با واقعیت بسنج.','استمع إلى حدسك ثم قارنه بالواقع.'],
        ['The Empress','ملکه','الإمبراطورة','❀','Care and creativity need time to grow.','مراقبت و خلاقیت برای شکوفایی به زمان نیاز دارند.','الرعاية والإبداع يحتاجان وقتاً للنمو.'],
        ['The Emperor','امپراتور','الإمبراطور','♜','Structure can help turn an intention into a plan.','نظم می‌تواند نیت را به برنامه تبدیل کند.','يساعد التنظيم على تحويل النية إلى خطة.'],
        ['The Hierophant','مرشد','المرشد','✣','Consider trusted experience while thinking independently.','از تجربه معتبر بهره بگیر و مستقل فکر کن.','استفد من الخبرة الموثوقة وفكر باستقلالية.'],
        ['The Lovers','عاشقان','العاشقان','♡','Consider your values and communicate honestly.','ارزش‌هایت را در نظر بگیر و صادقانه گفت‌وگو کن.','فكر في قيمك وتواصل بصدق.'],
        ['The Chariot','ارابه','العربة','➤','Choose a direction and proceed with discipline.','مسیرت را انتخاب کن و با نظم پیش برو.','اختر اتجاهك وتقدم بانضباط.'],
        ['Wheel of Fortune','چرخ','العجلة','◌','Change is natural; adapt without losing your priorities.','تغییر طبیعی است؛ با حفظ اولویت‌ها سازگار شو.','التغيير طبيعي؛ تكيف مع الحفاظ على أولوياتك.'],
        ['Justice','عدالت','العدالة','⚖','Weigh the facts and take responsibility for your choices.','واقعیت‌ها را بسنج و مسئولیت انتخابت را بپذیر.','وازن الحقائق وتحمل مسؤولية اختياراتك.'],
        ['The Hanged Man','مرد معلق','المعلق','◇','A different perspective may clarify the situation.','نگاهی متفاوت شاید شرایط را روشن‌تر کند.','قد توضح نظرة مختلفة الموقف.'],
        ['Death','دگرگونی','التحول','✤','An ending can create room for a new beginning.','پایان یک فصل می‌تواند جا برای شروعی تازه باز کند.','قد تفسح نهاية فصل المجال لبداية جديدة.'],
        ['Temperance','اعتدال','الاعتدال','◈','Balance competing needs with patience.','با صبر میان نیازهای متفاوت تعادل برقرار کن.','وازن بين احتياجاتك بالصبر.'],
        ['The Devil','وابستگی','التعلق','♢','Notice a habit that may be limiting your choices.','به عادتی که انتخاب‌هایت را محدود می‌کند توجه کن.','انتبه إلى عادة قد تحد من اختياراتك.'],
        ['The Tower','برج','البرج','△','When plans change, focus on what you can rebuild.','وقتی برنامه‌ها تغییر می‌کنند، به آنچه می‌توانی بازسازی کنی توجه کن.','عندما تتغير الخطط ركز على ما يمكنك إعادة بنائه.'],
        ['Judgement','بازنگری','المراجعة','✺','Reflect on the past without forgetting you can choose anew.','گذشته را مرور کن و امکان انتخاب دوباره را فراموش نکن.','تأمل الماضي وتذكر إمكانية الاختيار مجدداً.']
      );
      const coffee = [
        ['☁', 'Cloud','ابر','سحابة','Give an unclear situation time to settle.','به موضوعی که مبهم است کمی زمان بده تا روشن‌تر شود.','امنح الموقف الغامض وقتاً ليتضح.'],
        ['✿', 'Flower','گل','زهرة','Nurture a relationship or a new idea.','به یک رابطه یا ایده تازه با توجه و مهربانی رسیدگی کن.','اعتنِ بعلاقة أو فكرة جديدة.'],
        ['➝', 'Path','راه','طريق','Consider the next practical step, not just the destination.','به جای تمرکز بر مقصد، قدم عملی بعدی را مشخص کن.','حدد خطوتك العملية التالية بدلاً من التركيز على النهاية.'],
        ['✧', 'Star','ستاره','نجمة','Make room for a hopeful possibility.','برای یک امکان امیدوارکننده جا باز کن.','اترك مساحة لاحتمال يحمل الأمل.']
      ];
      coffee.push(
        ['◌','Circle','دایره','دائرة','Revisit an unfinished matter with fresh eyes.','به موضوعی ناتمام با نگاهی تازه برگرد.','عُد إلى أمر غير مكتمل بنظرة جديدة.'],
        ['♡','Heart','قلب','قلب','Make time for a kind conversation.','برای گفت‌وگویی مهربانانه وقت بگذار.','خصص وقتاً لحديث لطيف.'],
        ['△','Mountain','کوه','جبل','Break a large challenge into smaller steps.','چالشی بزرگ را به قدم‌های کوچک تقسیم کن.','قسّم التحدي الكبير إلى خطوات صغيرة.'],
        ['≈','River','رود','نهر','Adjust your pace instead of forcing an outcome.','به جای تحمیل نتیجه، آهنگ حرکتت را تنظیم کن.','عدّل وتيرتك بدلاً من فرض النتيجة.'],
        ['☀','Sun','خورشید','شمس','Notice what gives you energy today.','امروز به آنچه به تو انرژی می‌دهد توجه کن.','انتبه لما يمنحك الطاقة اليوم.'],
        ['⌂','Home','خانه','بيت','A familiar place can offer a moment of rest.','در محیطی آشنا فرصتی برای استراحت پیدا کن.','ابحث عن لحظة راحة في مكان مألوف.'],
        ['♧','Leaf','برگ','ورقة','Small changes can grow into meaningful habits.','تغییرهای کوچک می‌توانند به عادت‌های ارزشمند تبدیل شوند.','قد تنمو التغييرات الصغيرة لتصبح عادات مهمة.'],
        ['✉','Letter','نامه','رسالة','Clear communication may help resolve uncertainty.','ارتباط روشن می‌تواند به رفع ابهام کمک کند.','قد يساعد التواصل الواضح في إزالة الغموض.']
      );
      const intentions = [
        [L('Pause and reflect','درنگ و تأمل','تروٍ وتأمل'), L('Do not rush. Gather information and seek advice before choosing.','عجله نکن؛ اطلاعات جمع کن و پیش از انتخاب مشورت بگیر.','لا تتعجل؛ اجمع المعلومات واستشر قبل الاختيار.')],
        [L('Proceed thoughtfully','با سنجیدگی پیش برو','تقدم بتأنٍ'), L('If the practical conditions are right, move forward with care.','اگر شرایط عملی مناسب است، با دقت و مسئولیت پیش برو.','إذا كانت الظروف مناسبة، تقدم بحذر ومسؤولية.')],
        [L('Review your options','بازنگری در گزینه‌ها','راجع خياراتك'), L('Look at alternatives and the possible consequences.','گزینه‌های دیگر و پیامدهای احتمالی را هم بررسی کن.','انظر في البدائل والنتائج المحتملة.')]
      ];
      intentions.push(
        [L('Ask a trusted person','مشورت با فرد آگاه','استشر شخصاً موثوقاً'), L('A second perspective can reveal details you may have missed.','دیدگاه دوم ممکن است نکته‌ای را که ندیده‌ای روشن کند.','قد تكشف وجهة نظر أخرى تفاصيل فاتتك.')],
        [L('Take one small step','یک قدم کوچک','خطوة صغيرة'), L('Try a reversible step and observe the result before committing.','پیش از تعهد نهایی، یک قدم کوچک و بازگشت‌پذیر را امتحان کن.','جرّب خطوة صغيرة قابلة للتراجع قبل الالتزام.')],
        [L('Clarify your priorities','روشن کردن اولویت‌ها','وضوح الأولويات'), L('Write down what matters most and what you are willing to change.','بنویس چه چیزی مهم‌تر است و چه چیزی را می‌توانی تغییر دهی.','اكتب ما يهمك أكثر وما يمكنك تغييره.')],
        [L('Allow more time','زمان بیشتر','مزيد من الوقت'), L('A short pause may help you decide with a clearer mind.','یک مکث کوتاه ممکن است به تصمیمی روشن‌تر کمک کند.','قد تساعدك وقفة قصيرة على اتخاذ قرار أوضح.')],
        [L('Check the details','بررسی جزئیات','تحقق من التفاصيل'), L('Review the practical details, costs and commitments.','جزئیات عملی، هزینه‌ها و تعهدها را دوباره بررسی کن.','راجع التفاصيل العملية والتكاليف والالتزامات.')],
        [L('Care for yourself','مراقبت از خود','اعتنِ بنفسك'), L('Rest and support can make a difficult choice easier to approach.','استراحت و همراهی دیگران می‌تواند بررسی انتخاب دشوار را آسان‌تر کند.','قد تساعدك الراحة والدعم في التعامل مع الاختيار الصعب.')],
        [L('Consider another route','مسیر دیگر','مسار آخر'), L('There may be an alternative that better fits your circumstances.','شاید گزینه دیگری با شرایط تو سازگارتر باشد.','قد يوجد بديل يناسب ظروفك بشكل أفضل.')],
        [L('Set a boundary','تعیین مرز','وضع حدود'), L('Be clear about your limits and communicate them respectfully.','محدودیت‌هایت را بشناس و محترمانه بیان کن.','اعرف حدودك وعبّر عنها باحترام.')]
      );
      // Each guide describes both the customary practice and what this app actually does.
      const guides = {
        daily: {
          title:L('How to use the daily reading','روش گرفتن فال روز','طريقة استخدام فأل اليوم'),
          description:L('A daily Hafez poem for reflection, selected once per local calendar day.','هر روز یک غزل حافظ برای تأمل انتخاب می‌شود؛ نتیجه همان روز ثابت می‌ماند.','قصيدة يومية من حافظ للتأمل، تُختار مرة في اليوم المحلي.'),
          steps:[
            L('Pause and think about the day or a question that matters to you.','کمی آرام بگیر و به روز پیش رو یا پرسشی که در ذهن داری فکر کن.','توقف قليلاً وفكر في يومك أو في سؤال يهمك.'),
            L('Select “Open daily fortune” and read the poem and reflection.','دکمه «گشودن فال روز» را بزن و غزل و برداشت آن را بخوان.','اضغط «افتح فأل اليوم» واقرأ القصيدة والتأمل.'),
            L('Return to this tab to review the same reading until the local date changes.','برای مرور نتیجه، در همان روز دوباره به همین بخش برگرد.','عد إلى هذا القسم لمراجعة النتيجة نفسها حتى يتغير التاريخ المحلي.')],
          note:L('The result is stored on this device; clearing app data or changing the device date can change it.','نتیجه روی همین دستگاه ذخیره می‌شود؛ پاک‌کردن داده‌ها یا تغییر تاریخ دستگاه می‌تواند آن را تغییر دهد.','تُحفظ النتيجة على هذا الجهاز؛ قد تتغير عند مسح البيانات أو تغيير تاريخ الجهاز.')
        },
        hafez: {
          title:L('How to take a Hafez reading','روش گرفتن فال حافظ','طريقة فأل حافظ'),
          description:L('A traditional literary custom: reflect on an intention and read a poem as an invitation to think.','فال حافظ رسمی ادبی و فرهنگی است: با نیت، غزل را می‌خوانند و درباره معنای آن تأمل می‌کنند.','عادة أدبية وثقافية: استحضر نيتك واقرأ القصيدة للتأمل في معناها.'),
          steps:[
            L('Choose a quiet moment and form one clear intention or question.','در آرامش یک نیت یا پرسش روشن در ذهن داشته باش.','اختر لحظة هادئة واستحضر نية أو سؤالاً واضحاً.'),
            L('If you wish, follow your own customary prayer or dedication; customs vary.','اگر مایل بودی، مطابق رسم خود دعا یا صلواتی بخوان؛ آداب در خانواده‌ها متفاوت است و شرط اجباری وجود ندارد.','إن رغبت، ادعُ أو اتبع عادتك الخاصة؛ تختلف التقاليد ولا توجد خطوة إلزامية هنا.'),
            L('Press “Open a verse”; read the complete poem and the accompanying reflection.','«گشودن فال حافظ» را بزن؛ غزل کامل و برداشت همراه آن را بخوان.','اضغط «افتح بيتاً» واقرأ القصيدة كاملة والتأمل المرافق.'),
            L('Use “Try again” for a new reading; do not treat the interpretation as a certain answer.','با «دوباره» می‌توانی فال دیگری بگیری؛ تعبیر را پاسخ قطعی یا پیشگویی ندان.','استخدم «مرة أخرى» لقراءة جديدة، ولا تعتبر التأويل جواباً يقينياً.')],
          note:L('The app selects a poem from its bundled collection; interpretations are suggestions, not verified predictions.','برنامه از مجموعه حافظ موجود در خود برنامه غزلی انتخاب می‌کند؛ تعبیرها پیشنهادی‌اند و پیشگویی معتبر نیستند.','يختار التطبيق قصيدة من مجموعته؛ التأويلات اقتراحات وليست تنبؤات مؤكدة.')
        },
        tarot: {
          title:L('How to use symbolic tarot','روش گرفتن تاروت نمادین','طريقة التاروت الرمزي'),
          description:L('This is a simple one-card reflection, not a full traditional tarot spread.','این بخش یک کارت نمادین برای تأمل است، نه چیدمان کامل کارت‌های تاروت.','هذا تأمل رمزي ببطاقة واحدة وليس توزيع تاروت كاملاً.'),
          steps:[
            L('Think of an open-ended question or an issue you want to examine.','یک موضوع یا پرسش باز برای فکر کردن انتخاب کن.','اختر موضوعاً أو سؤالاً مفتوحاً للتفكير.'),
            L('Tap any one of the three card backs.','یکی از سه پشتِ کارت را لمس کن.','المس إحدى البطاقات الثلاث.'),
            L('Read the card name and reflection, then consider how it relates to your situation.','نام کارت و برداشت را بخوان و درباره ارتباط احتمالی آن با شرایط خودت فکر کن.','اقرأ اسم البطاقة والتأمل وفكر في علاقتهما بوضعك.'),
            L('Choose “Try again” if you want another symbolic draw.','برای انتخاب نمادین دیگر، «دوباره» را بزن.','اختر «مرة أخرى» لسحب رمزي جديد.')],
          note:L('The three backs are not preassigned cards: tapping one randomly draws from the app’s limited card collection.','پشت کارت‌ها از پیش به کارت خاصی اختصاص ندارند؛ با لمس هرکدام، برنامه از مجموعه محدود خود به‌صورت تصادفی انتخاب می‌کند.','الوجوه الثلاثة ليست بطاقات محددة مسبقاً؛ يختار التطبيق عشوائياً من مجموعته المحدودة.')
        },
        coffee: {
          title:L('How to use symbolic coffee reading','روش گرفتن فال قهوه نمادین','طريقة قراءة القهوة الرمزية'),
          description:L('Traditional coffee readings consider patterns left in a real cup; this feature only presents a symbolic illustration.','در فال سنتی، نقش ته‌نشین قهوه در فنجان واقعی بررسی می‌شود؛ این بخش فقط نمادی برای سرگرمی نشان می‌دهد.','تعتمد القراءة التقليدية على أشكال رواسب فنجان حقيقي؛ أما هنا فتعرض رموز للتسلية فقط.'),
          steps:[
            L('Think of a question or simply take a quiet moment.','به یک پرسش فکر کن یا فقط لحظه‌ای آرام بگیر.','فكر في سؤال أو خذ لحظة هدوء.'),
            L('Tap one of the three cups to reveal a randomly selected symbol.','یکی از سه فنجان را لمس کن تا یک نماد تصادفی نمایش داده شود.','المس أحد الفناجين الثلاثة لإظهار رمز يُختار عشوائياً.'),
            L('Read the suggested meaning and decide for yourself whether it is useful for reflection.','معنای پیشنهادی را بخوان و خودت بسنج که برای تأمل مفید هست یا نه.','اقرأ المعنى المقترح وقرر بنفسك إن كان مفيداً للتأمل.'),
            L('Use “Try again” to reveal another symbol.','با «دوباره» می‌توانی نماد دیگری ببینی.','استخدم «مرة أخرى» لإظهار رمز آخر.')],
          note:L('The app does not use the camera or inspect a real cup; the selected cup does not determine the symbol in advance.','برنامه از دوربین استفاده نمی‌کند و فنجان واقعی را بررسی نمی‌کند؛ نماد هر فنجان از پیش تعیین نشده است.','لا يستخدم التطبيق الكاميرا ولا يفحص فنجاناً حقيقياً؛ الرمز غير محدد مسبقاً لكل فنجان.')
        },
        intention: {
          title:L('Intention and religious istikhara','نیت و استخاره دینی','النية والاستخارة الدينية'),
          description:L('This app offers symbolic reflection only. It does not perform religious istikhara or provide a divine ruling.','این بخش تنها تأمل نمادین است؛ برنامه استخاره شرعی انجام نمی‌دهد و پاسخ الهی یا حکم دینی صادر نمی‌کند.','هذا القسم للتأمل الرمزي فقط؛ لا يجري التطبيق استخارة شرعية ولا يصدر حكماً دينياً.'),
          steps:[
            L('First clarify the decision, gather information and consult a knowledgeable, trusted person.','ابتدا موضوع تصمیم را روشن کن، اطلاعات جمع کن و با فرد آگاه و مورد اعتماد مشورت کن.','حدد القرار أولاً واجمع المعلومات واستشر شخصاً موثوقاً ذا علم.'),
            L('For this symbolic feature, hold the question in mind and press “Reflect”.','برای استفاده از بخش نمادین، پرسش را در ذهن نگه دار و «نیت و تأمل» را بزن.','لاستخدام التأمل الرمزي، استحضر السؤال واضغط «تأمل».'),
            L('Read the randomly selected suggestion as a prompt for thought, not as yes/no guidance.','پیشنهاد تصادفی را فقط به چشم زمینه‌ای برای فکر کردن بخوان، نه پاسخ بله یا خیر.','اقرأ الاقتراح العشوائي كدعوة للتفكير وليس جواباً بنعم أو لا.'),
            L('For a religious istikhara, seek guidance from a trusted scholar in your own tradition; practices can differ.','برای استخاره دینی، روش معتبر را از روحانی یا فرد آگاهِ مورد اعتماد در سنت خودت بپرس؛ شیوه‌ها متفاوت‌اند.','للاستخارة الدينية، اسأل عالماً موثوقاً في تقليدك؛ تختلف الممارسات.')],
          note:L('Some traditions include prayer and supplication after deliberation; this app does not perform or interpret those rites.','در برخی سنت‌ها پس از اندیشیدن و مشورت، نماز و دعا نیز مطرح است؛ این برنامه آن اعمال را انجام یا تفسیر نمی‌کند.','تتضمن بعض التقاليد الصلاة والدعاء بعد التفكير والمشورة؛ لا يؤدي التطبيق هذه الشعائر أو يفسرها.')
        }
      };
      let mode = 'hafez', result = null;
      const localDay = () => {const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
      const dailyResult = () => {const d=storeGet('fortune_daily_v1',null);return d && d.day===localDay() && d.verse ? {label:L('Daily Hafez','فال روز حافظ','فأل حافظ اليوم'),verse:d.verse} : null;};
      const root = h('section', {class:'fortune-room'});
      const pick = a => fortunePick(mode, a);
      loadBundledData('hafez','ESMAIRO_HAFEZ').catch(() => {});
      const paint = () => {
        root.dataset.mode = mode;
        const intro = mode === 'daily' ? L('Set an intention. Your daily Hafez reading stays available until tomorrow.','نیت کن؛ فال روز حافظ تا فردا برایت محفوظ می‌ماند.','انوِ؛ يبقى فأل حافظ اليومي حتى الغد.') : mode === 'hafez' ? L('Set an intention, then open a verse.','نیت کن و دری از شعر حافظ بگشا.','انوِ ثم افتح بيتاً من شعر حافظ.') : mode === 'tarot' ? L('Choose one of the three cards.','یکی از سه کارت را انتخاب کن.','اختر إحدى البطاقات الثلاث.') : mode === 'coffee' ? L('Choose a cup and discover a symbol.','فنجانت را انتخاب کن و نمادی ببین.','اختر فنجاناً واكتشف رمزاً.') : L('A symbolic reflection, not a religious ruling.','برداشتی نمادین است، نه استخاره شرعی یا پاسخ قطعی.','تأمل رمزي وليس استخارة شرعية أو حكماً قاطعاً.');
        const choose = i => {
          if ((mode === 'hafez' || mode === 'daily') && !Array.isArray(window.ESMAIRO_HAFEZ)) {
            loadBundledData('hafez','ESMAIRO_HAFEZ').then(()=>{if (root.isConnected && (mode === 'hafez' || mode === 'daily')) choose(i);}).catch(()=>toast(L('Could not load the Hafez collection.','بارگذاری مجموعه حافظ انجام نشد.','تعذر تحميل ديوان حافظ.')));
            return;
          }
          if (mode === 'daily') { result=dailyResult(); if(!result){const verse=fortunePick('daily',window.ESMAIRO_HAFEZ);storeSet('fortune_daily_v1',{day:localDay(),verse});result={label:L('Daily Hafez','فال روز حافظ','فأل حافظ اليوم'),verse};} }
          else if (mode === 'hafez') result = {icon:'✧', label:L('Hafez','حافظ','حافظ'), verse:pick(window.ESMAIRO_HAFEZ)};
          else if (mode === 'tarot') result = {icon:'✦', card:pick(tarot), choice:i};
          else if (mode === 'coffee') result = {icon:'☕', cup:pick(coffee), choice:i};
          else result = {icon:'✧', intention:pick(intentions)};
          paint();
        };
        let reveal = null;
        if (result && result.verse) {
          const v = result.verse, lines = Array.isArray(v) ? [v[0],v[1]] : v.poem;
          const reading = Array.isArray(v) ? v[2] : v.interpretation;
          reveal = h('div',{class:'fortune-result'},h('small',{},result.label + (v.id ? ' · ' + v.id : '')),h('div',{class:'fortune-verse',dir:'rtl'},lines.map(line=>h('div',{},line))),h('b',{},L('Reflection','برداشت','تأمل')),h('p',{dir:'auto'},lang === 'fa' ? reading : L('Consider the verse as an invitation to pause and reflect.','', 'تأمل البيت وامنح نفسك لحظة للتفكير.')));
        }
        else if (result && result.card) { const c=result.card; reveal=h('div',{class:'fortune-result'},h('div',{class:'fortune-symbol'},c[3]),h('h3',{},c[li]),h('p',{},c[4+li])); }
        else if (result && result.cup) { const c=result.cup; reveal=h('div',{class:'fortune-result'},h('div',{class:'fortune-symbol'},c[0]),h('h3',{},c[1+li]),h('p',{},c[4+li])); }
        else if (result && result.intention) reveal=h('div',{class:'fortune-result'},h('div',{class:'fortune-symbol'},'✧'),h('h3',{},result.intention[0]),h('p',{},result.intention[1]));
        const choices = (mode === 'tarot' || mode === 'coffee') ? h('div',{class:'fortune-choices'},[0,1,2].map(i=>h('button',{type:'button',class:'fortune-card', 'aria-label':(mode === 'coffee' ? L('Choose cup ','انتخاب فنجان ','اختر الفنجان ') : L('Choose card ','انتخاب کارت ','اختر البطاقة '))+(i+1),onclick:()=>choose(i)},h('span',{},mode==='coffee'?'☕':'✧')))) : h('button',{class:'fortune-draw',type:'button',onclick:()=>choose(0)},mode === 'daily' ? L('Open daily fortune','گشودن فال روز','افتح فأل اليوم') : mode === 'hafez' ? L('Open a verse','گشودن فال حافظ','افتح بيتاً') : L('Reflect','نیت و تأمل','تأمل'));
        const guide = guides[mode];
        const guideView = h('section',{class:'fortune-guide', 'data-mode':mode, 'aria-label':guide.title},
          h('h3',{},guide.title),h('p',{},guide.description),
          h('ol',{},guide.steps.map(step=>h('li',{},step))),
          h('p',{class:'fortune-guide-note'},guide.note));
        root.replaceChildren(...[
          h('div',{class:'fortune-heading'},h('small',{},L('A MOMENT FOR YOURSELF','لحظه‌ای برای خودت','لحظة لنفسك')),h('h2',{},L('Fortune & reflection','فال و نیت','الفأل والتأمل')),h('p',{},intro)),
          h('div',{class:'fortune-tabs',role:'group','aria-label':L('Choose a reading','انتخاب نوع فال','اختر نوع التأمل')},modes.map(([key,label])=>h('button',{type:'button',class:'fortune-tab'+(mode===key?' on':''),'aria-pressed':String(mode===key),onclick:()=>{mode=key;result=key==='daily'?dailyResult():null;paint();}},label))),
          guideView,
          reveal || choices,
          reveal && mode !== 'daily' ? h('button',{class:'fortune-draw fortune-again',type:'button',onclick:()=>{result=null;paint();}},L('Try again','دوباره','مرة أخرى')) : null,
          h('p',{class:'fortune-disclaimer'},L('Symbolic entertainment, not a prediction or a substitute for professional or religious advice.','برداشت‌ها نمادین و برای سرگرمی‌اند؛ پیشگویی یا جایگزین مشورت تخصصی و دینی نیستند.','للتسلية والتأمل فقط؛ ليست تنبؤاً أو بديلاً عن المشورة المتخصصة أو الدينية.'))
        ].filter(Boolean));
      };
      paint(); return root;
    }

    if (k === 'salavat') {
      const ld = ctx.locDigits || (v=>String(v));
      const saved = storeGet('salavat_counter_v1', {});
      let count = Math.max(0, Math.min(Number.MAX_SAFE_INTEGER, Math.floor(Number(saved && saved.count) || 0)));
      let goal = Math.max(1, Math.min(100000, Math.floor(Number(saved && saved.goal) || 100)));
      const save = () => storeSet('salavat_counter_v1',{count,goal});
      const root = h('section',{class:'salavat-room'});
      const countEl = h('strong',{class:'salavat-number','aria-live':'polite'});
      const goalEl = h('span',{class:'salavat-status'});
      const ring = h('div',{class:'salavat-ring'});
      const update = () => {
        countEl.textContent = ld(count);
        goalEl.textContent = L('Goal: ','هدف: ','الهدف: ') + ld(goal) + ' · ' + L('Remaining: ','باقی‌مانده: ','المتبقي: ') + ld(Math.max(0,goal-count));
        ring.style.setProperty('--salavat-progress',Math.min(100,Math.round(count/goal*100))+'%');
        save();
      };
      const countButton = h('button',{type:'button',class:'salavat-tap','aria-label':L('Count one salawat','ثبت یک صلوات','إضافة صلاة واحدة'),onclick:()=>{count=Math.min(Number.MAX_SAFE_INTEGER,count+1);update();}},h('span',{'aria-hidden':'true'},'✦'),h('b',{},L('Tap to count','برای شمارش لمس کنید','اضغط للعد')));
      ring.append(h('div',{class:'salavat-ring-inner'},h('small',{},L('COUNT','تعداد صلوات','العدد')),countEl,goalEl));
      const goalInput = h('input',{type:'number',min:'1',max:'100000',step:'1',value:String(goal),inputmode:'numeric','aria-label':L('Counting goal','هدف شمارش','هدف العد'),onchange:e=>{const n=Number(e.target.value);if(!Number.isInteger(n)||n<1||n>100000){e.target.value=String(goal);toast(L('Choose a goal between 1 and 100000.','هدف باید عددی بین ۱ تا ۱۰۰۰۰۰ باشد.','اختر هدفاً بين ١ و١٠٠٠٠٠.'));return;}goal=n;update();}});
      const presets = h('div',{class:'salavat-presets'},[33,100,1000].map(n=>h('button',{type:'button',onclick:()=>{goal=n;goalInput.value=String(n);update();}},ld(n))));
      root.replaceChildren(
        h('div',{class:'salavat-heading'},h('small',{},L('A MOMENT OF REMEMBRANCE','لحظه‌ای برای ذکر','لحظة للذكر')),h('h2',{},L('Salawat Counter','صلوات‌شمار','عداد الصلاة على النبي')),h('p',{dir:'rtl',lang:'ar'},'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَآلِ مُحَمَّدٍ')),
        ring,countButton,
        h('div',{class:'salavat-tools'},h('label',{},L('Custom goal','هدف دلخواه','هدف مخصص'),goalInput),presets,
          h('div',{class:'salavat-actions'},h('button',{type:'button',onclick:()=>{count=Math.max(0,count-1);update();}},L('Undo one','یک عدد کم کن','تراجع عن واحدة')),h('button',{type:'button',onclick:()=>{if(count && !window.confirm(L('Reset the counter to zero?','شمارنده صفر شود؟','إعادة العداد إلى الصفر؟')))return;count=0;update();}},L('Reset','صفر کردن','إعادة التعيين')))),
        h('p',{class:'salavat-note'},L('Your count and goal are saved on this device.','تعداد و هدف روی همین دستگاه ذخیره می‌شود.','يُحفظ العدد والهدف على هذا الجهاز.')));
      update(); return root;
    }

    if (k === 'quran') {
      const root = h('section',{class:'sacred-room quran-room'});
      let data = window.ESMAIRO_QURAN || null;
      let chapter = Math.max(1, Math.min(114, Number(storeGet('quran_chapter',1)) || 1));
      let query = '';
      let bookmark = storeGet('quran_bookmark', null);
      const norm = s => String(s || '').toLowerCase().replace(/[\u064b-\u065f\u0670\u06d6-\u06ed]/g,'').replace(/[يى]/g,'ی').replace(/ك/g,'ک');
      const paint = () => {
        if (!data) {
          root.replaceChildren(h('div',{class:'sacred-loading'},L('Loading Quran…','در حال بارگذاری قرآن…','جارٍ تحميل القرآن…')));
          return;
        }
        const meta = data.chapters[chapter-1];
        const arabic = data.arabic[String(chapter)] || [];
        const translations = data.persian[String(chapter)] || [];
        const tafsir = new Map((data.tafsir[String(chapter)] || []).map(v=>[Number(v.ayah),v.text]));
        const list = h('div',{class:'quran-verses'});
        const lookup = h('input',{type:'search',class:'quran-search',dir:'auto',value:query,placeholder:L('Search this chapter','جست‌وجو در همین سوره','البحث في هذه السورة'),'aria-label':L('Search this chapter','جست‌وجو در همین سوره','البحث في هذه السورة'),oninput:e=>{query=e.target.value;paintVerses();}});
        const paintVerses = () => {
          const q = norm(query.trim());
          const items = arabic.filter((v,i)=>!q || norm(v.text).includes(q) || norm(translations[i] && translations[i].text).includes(q) || String(v.verse) === q);
          list.replaceChildren(...(items.length ? items.map(v=>{
            const idx = Number(v.verse)-1, translation = translations[idx] && translations[idx].text || '';
            const commentary = tafsir.get(Number(v.verse));
            const selected = bookmark && Number(bookmark.chapter)===chapter && Number(bookmark.verse)===Number(v.verse);
            const basmala = data.arabic['1'][0].text;
            const withPreface = chapter !== 1 && chapter !== 9 && Number(v.verse) === 1 && v.text.startsWith(basmala);
            const ayahText = withPreface ? v.text.slice(basmala.length).trimStart() : v.text;
            return h('article',{class:'quran-verse',id:'quran-verse-'+v.verse},
              h('div',{class:'quran-verse-top'},h('span',{class:'quran-number'},chapter + ':' + v.verse),h('button',{type:'button',class:'quran-bookmark'+(selected?' on':''),'aria-pressed':String(!!selected),onclick:()=>{bookmark={chapter,verse:v.verse};storeSet('quran_bookmark',bookmark);paintVerses();}},selected ? L('Saved','نشان‌شده','محفوظ') : L('Bookmark','نشان‌گذاری','حفظ'))),
              withPreface ? h('div',{class:'quran-basmala',dir:'rtl'},basmala) : null,
              h('p',{class:'quran-arabic',dir:'rtl',lang:'ar','data-no-localize':'true'},ayahText),
              h('p',{class:'quran-translation',dir:'rtl',lang:'fa','data-no-localize':'true'},translation),
              h('details',{class:'quran-tafsir'},h('summary',{},L('Persian commentary · Al-Mukhtasar','تفسیر فارسی · المختصر','التفسير الفارسي · المختصر')),
                h('p',{dir:'rtl',lang:'fa','data-no-localize':'true'},commentary || L('No commentary is available for this verse.','تفسیر این آیه در منبع موجود نیست.','لا يوجد تفسير متاح لهذه الآية.')))
            );
          }) : [h('p',{class:'sacred-empty'},L('No verses found.','آیه‌ای پیدا نشد.','لم يتم العثور على آيات.'))]));
        };
        const openChapter = n => {chapter = Math.max(1,Math.min(114,n));query='';storeSet('quran_chapter',chapter);paint();};
        const chapterSelect = h('select',{'aria-label':L('Chapter','انتخاب سوره','اختيار السورة'),onchange:e=>openChapter(Number(e.target.value))},data.chapters.map(c=>h('option',{value:String(c.id),selected:Number(c.id)===chapter},c.id+' · '+c.name)));
        const nav = h('div',{class:'sacred-nav'},
          h('button',{type:'button',disabled:chapter===1,onclick:()=>openChapter(chapter-1)},L('Previous','سوره قبل','السورة السابقة')),
          h('button',{type:'button',disabled:chapter===114,onclick:()=>openChapter(chapter+1)},L('Next','سوره بعد','السورة التالية')),
          bookmark && Number(bookmark.chapter)>=1 && Number(bookmark.chapter)<=114 ? h('button',{type:'button',onclick:()=>{openChapter(Number(bookmark.chapter));requestAnimationFrame(()=>document.getElementById('quran-verse-'+bookmark.verse)?.scrollIntoView({block:'start'}));}},L('Saved verse','آیه نشان‌شده','الآية المحفوظة')) : null);
        root.replaceChildren(h('div',{class:'sacred-hero'},h('small',{},L('READ & REFLECT','خواندن و تأمل','قراءة وتدبر')),h('h2',{},L('The Holy Quran','قرآن کریم','القرآن الكريم')),h('p',{},L('Arabic text, Persian translation and verse commentary, available offline.','متن عربی، ترجمه و تفسیر فارسی آیه‌به‌آیه؛ آفلاین.','النص العربي والترجمة والتفسير بالفارسية دون اتصال.'))),
          h('div',{class:'sacred-controls'},h('label',{},L('Chapter','سوره','السورة'),chapterSelect),lookup,nav),
          h('div',{class:'sacred-chapter-title'},h('small',{},L('CHAPTER','سوره','السورة')+' '+chapter),h('h3',{dir:'rtl',lang:'ar'},meta.name),h('span',{},arabic.length+' '+L('verses','آیه','آية'))),list,
          h('p',{class:'sacred-source'},L('Arabic: Tanzil (tanzil.net, CC BY 3.0). Translation: Rowwad Translation Center / QuranEnc.com, version 1.1.3. Commentary: Persian Al-Mukhtasar, QUL / Tafsir API. Interpretations reflect their source; see bundled attribution.','متن عربی: Tanzil (tanzil.net، CC BY 3.0). ترجمه: مرکز ترجمه رواد / QuranEnc.com نسخه ۱.۱.۳. تفسیر: المختصر فارسی، QUL / Tafsir API. دیدگاه تفسیر متعلق به منبع است؛ اطلاعات منابع همراه برنامه است.','النص: Tanzil (tanzil.net). الترجمة: مركز رواد / QuranEnc.com الإصدار 1.1.3. التفسير الفارسي: المختصر، QUL / Tafsir API. راجع المصادر المرفقة.')));
        paintVerses();
      };
      paint();
      if (!data) loadBundledData('quran','ESMAIRO_QURAN').then(d=>{data=d;if(root.isConnected)paint();}).catch(()=>{if(root.isConnected)root.replaceChildren(h('p',{class:'sacred-empty'},L('Could not load the Quran data.','بارگذاری فایل قرآن انجام نشد.','تعذر تحميل بيانات القرآن.')));});
      return root;
    }

    if (k === 'supplications') {
      const root = h('section',{class:'sacred-room prayers-room'});
      let data = window.ESMAIRO_PRAYERS || null, selected = -1;
      const names = [["Kumayl","دعای کمیل","دعاء كميل"],["Nudba","دعای ندبه","دعاء الندبة"],["Tawassul","دعای توسل","دعاء التوسل"],["Ahd","دعای عهد","دعاء العهد"],["Faraj","دعای فرج","دعاء الفرج"]];
      const paint = () => {
        if (!data) {root.replaceChildren(h('div',{class:'sacred-loading'},L('Loading supplications…','در حال بارگذاری دعاها…','جارٍ تحميل الأدعية…')));return;}
        const content = selected < 0 ? h('div',{class:'prayers-grid'},data.map((item,i)=>h('button',{type:'button',class:'prayer-choice',onclick:()=>{selected=i;paint();}},h('span',{class:'prayer-mark','aria-hidden':'true'},'۞'),h('span',{},h('b',{},names[i][li]),h('small',{},L('Read Arabic text','متن عربی دعا','قراءة النص العربي'))),h('span',{'aria-hidden':'true'},'‹')))) : h('div',{class:'prayer-reader'},
          h('button',{type:'button',class:'prayer-back',onclick:()=>{selected=-1;paint();}},L('← All supplications','بازگشت به دعاها ←','العودة إلى الأدعية ←')),
          h('h3',{},names[selected][li]),h('div',{class:'prayer-body',lang:'ar',dir:'rtl','data-no-localize':'true'},data[selected].paragraphs.map(p=>h('p',{},p))));
        root.replaceChildren(h('div',{class:'sacred-hero'},h('small',{},L('A MOMENT OF PRAYER','خلوت دعا','وقت للدعاء')),h('h2',{},L('Supplications','دعا و مناجات','الأدعية والمناجاة')),h('p',{},L('Read selected supplications offline.','دعاهای منتخب را آفلاین بخوانید.','اقرأ الأدعية المختارة دون اتصال.'))),content,
          h('p',{class:'sacred-source'},L('Arabic texts from Mafatih al-Jinan, via the Mafatih project. Variant readings appear in brackets; Persian translation is not included.','متن عربی برگرفته از مفاتیح‌الجنان، از پروژه Mafatih است. نسخه‌های متفاوت در پرانتز یا کروشه آمده‌اند؛ ترجمه فارسی در این مجموعه وجود ندارد.','النصوص العربية من مفاتيح الجنان عبر مشروع Mafatih. لا تتوفر ترجمة فارسية في هذه المجموعة.')));
      };
      paint();
      if (!data) loadBundledData('prayers','ESMAIRO_PRAYERS').then(d=>{data=d;if(root.isConnected)paint();}).catch(()=>{if(root.isConnected)root.replaceChildren(h('p',{class:'sacred-empty'},L('Could not load supplications.','بارگذاری دعاها انجام نشد.','تعذر تحميل الأدعية.')));});
      return root;
    }

    if (k === 'compass' || k === 'qibla' || k === 'pray') return renderPrayTool(k, ctx, { L, li, wrap, card, row, btn, sel });

    // 1. Windows-Style Interactive Calculator (Standard + Scientific, Memory, History, Keyboard, Localized Digits)
    if (k === 'calc') {
      const ld = ctx.locDigits || (x => String(x));
      const hist = storeGet('calc_hist', []);
      let mode = storeGet('calc_mode', 'std'); // 'std' | 'sci'
      let deg = storeGet('calc_deg', true);
      let mem = Number(storeGet('calc_mem', 0)) || 0;
      let disp = '0', acc = null, op = null, fresh = true, expr = '';
      const exprEl = h('div', { class: 'wc-expr ltr-in' }, '');
      const dispEl = h('div', { class: 'wc-disp ltr-in' }, ld('0'));
      const memTag = h('span', { class: 'pill ltr-in' }, 'M: ' + ld(numStr(mem, 6)));
      const hbox = h('div', { class: 'wc-hist' });
      const padBox = h('div', { class: 'wc-pad' });
      const fmtOp = o => ({ '+': '+', '-': '−', '*': '×', '/': '÷', '^': '^' }[o] || o);
      const paintDisp = () => {
        exprEl.textContent = ld(expr);
        dispEl.textContent = ld(disp);
        memTag.textContent = 'M: ' + ld(numStr(mem, 6));
      };
      const paintH = () => hbox.replaceChildren(...(hist.length ? hist.slice(0, 25).map(([e, r]) =>
        h('div', { class: 'wc-hi', onclick: () => { disp = String(r); expr = ''; fresh = true; paintDisp(); } },
          h('small', { class: 'mu ltr-in' }, ld(e) + ' ='),
          h('b', { class: 'ltr-in' }, ld(r))
        )
      ) : [h('div', { class: 'empty' }, L('No history yet', 'تاریخچه‌ای نیست', 'لا يوجد سجل'))]));
      const curNum = () => { const n = Number(disp); return Number.isFinite(n) ? n : 0; };
      const pushH = (e, r) => {
        hist.unshift([e, r]); hist.length = Math.min(hist.length, 40);
        storeSet('calc_hist', hist); paintH();
      };
      const binExec = (a, b, o) => {
        if (o === '+') return a + b;
        if (o === '-') return a - b;
        if (o === '*') return a * b;
        if (o === '/') return b === 0 ? NaN : a / b;
        if (o === '^') return Math.pow(a, b);
        return b;
      };
      const pressDigit = d => {
        if (fresh || disp === 'Error') { disp = d === '.' ? '0.' : d; fresh = false; }
        else {
          if (d === '.' && disp.includes('.')) return;
          if (disp === '0' && d !== '.') disp = d;
          else if (disp.length < 18) disp += d;
        }
        paintDisp();
      };
      const pressOp = nextOp => {
        const v = curNum();
        if (acc !== null && op && !fresh) {
          const r = binExec(acc, v, op);
          if (!Number.isFinite(r)) { disp = 'Error'; acc = null; op = null; expr = ''; fresh = true; paintDisp(); return; }
          acc = r; disp = numStr(r, 12);
        } else acc = v;
        op = nextOp; expr = `${numStr(acc, 12)} ${fmtOp(op)}`; fresh = true; paintDisp();
      };
      const pressEq = () => {
        if (acc === null || !op) { pushH(disp, disp); fresh = true; paintDisp(); return; }
        const v = curNum(), full = `${numStr(acc, 12)} ${fmtOp(op)} ${disp}`;
        const r = binExec(acc, v, op);
        const rs = Number.isFinite(r) ? numStr(r, 12) : 'Error';
        expr = full + ' ='; disp = rs;
        if (rs !== 'Error') pushH(full, rs);
        acc = null; op = null; fresh = true; paintDisp();
      };
      const unary = (name, fn) => {
        const v = curNum(), r = fn(v);
        if (!Number.isFinite(r)) disp = 'Error';
        else { const rs = numStr(r, 12); expr = `${name}(${disp})`; disp = rs; }
        fresh = true; paintDisp();
      };
      const toRad = x => deg ? x * Math.PI / 180 : x;
      const fromRad = x => deg ? x * 180 / Math.PI : x;
      const fact = n => { if (n < 0 || !Number.isInteger(n) || n > 170) return NaN; let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
      const cbtn = (lbl, fn, cls = '') => h('button', { type: 'button', class: 'wc-btn ' + cls, onclick: fn }, lbl);
      const paintPad = () => {
        if (mode === 'std') {
          padBox.className = 'wc-pad std';
          padBox.replaceChildren(
            cbtn(ld('%'), () => { const v = curNum(); disp = numStr(acc !== null ? acc * v / 100 : v / 100, 12); fresh = true; paintDisp(); }, 'fn'),
            cbtn('CE', () => { disp = '0'; fresh = true; paintDisp(); }, 'fn'),
            cbtn('C', () => { disp = '0'; acc = null; op = null; expr = ''; fresh = true; paintDisp(); }, 'fn'),
            cbtn('⌫', () => { if (!fresh) disp = disp.length > 1 ? disp.slice(0, -1) : '0'; if (disp === '-' || !disp) disp = '0'; paintDisp(); }, 'fn'),
            cbtn('1/x', () => unary('1/', x => x === 0 ? NaN : 1 / x), 'fn'),
            cbtn('x²', () => unary('sqr', x => x * x), 'fn'),
            cbtn('√x', () => unary('√', x => x < 0 ? NaN : Math.sqrt(x)), 'fn'),
            cbtn('÷', () => pressOp('/'), 'op'),
            cbtn(ld('7'), () => pressDigit('7'), 'num'), cbtn(ld('8'), () => pressDigit('8'), 'num'), cbtn(ld('9'), () => pressDigit('9'), 'num'), cbtn('×', () => pressOp('*'), 'op'),
            cbtn(ld('4'), () => pressDigit('4'), 'num'), cbtn(ld('5'), () => pressDigit('5'), 'num'), cbtn(ld('6'), () => pressDigit('6'), 'num'), cbtn('−', () => pressOp('-'), 'op'),
            cbtn(ld('1'), () => pressDigit('1'), 'num'), cbtn(ld('2'), () => pressDigit('2'), 'num'), cbtn(ld('3'), () => pressDigit('3'), 'num'), cbtn('+', () => pressOp('+'), 'op'),
            cbtn('±', () => { if (disp !== '0' && disp !== 'Error') disp = disp.startsWith('-') ? disp.slice(1) : '-' + disp; paintDisp(); }, 'num'),
            cbtn(ld('0'), () => pressDigit('0'), 'num'),
            cbtn('.', () => pressDigit('.'), 'num'),
            cbtn('=', pressEq, 'eq')
          );
        } else {
          padBox.className = 'wc-pad sci';
          padBox.replaceChildren(
            cbtn('sin', () => unary('sin', x => Math.sin(toRad(x))), 'fn'),
            cbtn('cos', () => unary('cos', x => Math.cos(toRad(x))), 'fn'),
            cbtn('tan', () => unary('tan', x => Math.tan(toRad(x))), 'fn'),
            cbtn('π', () => { disp = numStr(Math.PI, 12); fresh = true; paintDisp(); }, 'fn'),
            cbtn('e', () => { disp = numStr(Math.E, 12); fresh = true; paintDisp(); }, 'fn'),
            cbtn('asin', () => unary('asin', x => fromRad(Math.asin(x))), 'fn'),
            cbtn('acos', () => unary('acos', x => fromRad(Math.acos(x))), 'fn'),
            cbtn('atan', () => unary('atan', x => fromRad(Math.atan(x))), 'fn'),
            cbtn('sinh', () => unary('sinh', Math.sinh), 'fn'),
            cbtn('cosh', () => unary('cosh', Math.cosh), 'fn'),
            cbtn('x²', () => unary('sqr', x => x * x), 'fn'),
            cbtn('x³', () => unary('cube', x => x * x * x), 'fn'),
            cbtn('xʸ', () => pressOp('^'), 'op'),
            cbtn('√x', () => unary('√', x => x < 0 ? NaN : Math.sqrt(x)), 'fn'),
            cbtn('n!', () => unary('fact', fact), 'fn'),
            cbtn('log', () => unary('log', Math.log10), 'fn'),
            cbtn('ln', () => unary('ln', Math.log), 'fn'),
            cbtn('10ˣ', () => unary('10^', x => Math.pow(10, x)), 'fn'),
            cbtn('1/x', () => unary('1/', x => x === 0 ? NaN : 1 / x), 'fn'),
            cbtn('|x|', () => unary('abs', Math.abs), 'fn'),
            cbtn('CE', () => { disp = '0'; fresh = true; paintDisp(); }, 'fn'),
            cbtn('C', () => { disp = '0'; acc = null; op = null; expr = ''; fresh = true; paintDisp(); }, 'fn'),
            cbtn('⌫', () => { if (!fresh) disp = disp.length > 1 ? disp.slice(0, -1) : '0'; paintDisp(); }, 'fn'),
            cbtn('%', () => { const v = curNum(); disp = numStr(acc !== null ? acc * v / 100 : v / 100, 12); fresh = true; paintDisp(); }, 'fn'),
            cbtn('÷', () => pressOp('/'), 'op'),
            cbtn(ld('7'), () => pressDigit('7'), 'num'), cbtn(ld('8'), () => pressDigit('8'), 'num'), cbtn(ld('9'), () => pressDigit('9'), 'num'), cbtn('±', () => { if (disp !== '0' && disp !== 'Error') disp = disp.startsWith('-') ? disp.slice(1) : '-' + disp; paintDisp(); }, 'fn'), cbtn('×', () => pressOp('*'), 'op'),
            cbtn(ld('4'), () => pressDigit('4'), 'num'), cbtn(ld('5'), () => pressDigit('5'), 'num'), cbtn(ld('6'), () => pressDigit('6'), 'num'), cbtn(ld('00'), () => { pressDigit('0'); pressDigit('0'); }, 'num'), cbtn('−', () => pressOp('-'), 'op'),
            cbtn(ld('1'), () => pressDigit('1'), 'num'), cbtn(ld('2'), () => pressDigit('2'), 'num'), cbtn(ld('3'), () => pressDigit('3'), 'num'), cbtn('.', () => pressDigit('.'), 'num'), cbtn('+', () => pressOp('+'), 'op'),
            cbtn(ld('0'), () => pressDigit('0'), 'num span2'), cbtn('=', pressEq, 'eq span3')
          );
        }
      };
      const onKey = e => {
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable)) return;
        if (/^[0-9]$/.test(e.key)) { e.preventDefault(); pressDigit(e.key); }
        else if (e.key === '.') pressDigit('.');
        else if (['+', '-', '*', '/', '^'].includes(e.key)) { e.preventDefault(); pressOp(e.key); }
        else if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); pressEq(); }
        else if (e.key === 'Backspace') { if (!fresh) disp = disp.length > 1 ? disp.slice(0, -1) : '0'; paintDisp(); }
        else if (e.key === 'Escape') { disp = '0'; acc = null; op = null; expr = ''; fresh = true; paintDisp(); }
        else if (e.key === '%') { const v = curNum(); disp = numStr(acc !== null ? acc * v / 100 : v / 100, 12); fresh = true; paintDisp(); }
      };
      window.addEventListener('keydown', onKey);
      activeCleanup = () => window.removeEventListener('keydown', onKey);

      const stdBtn = btn(L('Standard', 'استاندارد', 'قياسي'), () => { mode = 'std'; storeSet('calc_mode', mode); stdBtn.classList.add('on'); sciBtn.classList.remove('on'); paintPad(); }, 'chip' + (mode === 'std' ? ' on' : ''));
      const sciBtn = btn(L('Scientific', 'مهندسی', 'علمي'), () => { mode = 'sci'; storeSet('calc_mode', mode); sciBtn.classList.add('on'); stdBtn.classList.remove('on'); paintPad(); }, 'chip' + (mode === 'sci' ? ' on' : ''));
      const degBtn = btn(deg ? 'DEG' : 'RAD', () => { deg = !deg; degBtn.textContent = deg ? 'DEG' : 'RAD'; storeSet('calc_deg', deg); }, 'chip on');
      const setMem = v => { mem = v; storeSet('calc_mem', mem); paintDisp(); };
      paintPad(); paintH(); paintDisp();
      return wrap(
        h('div', { class: 'wc-layout' },
          h('section', { class: 'card wc-shell' },
            row(stdBtn, sciBtn, degBtn, h('span', { class: 'sp' }), copyBtn(() => disp)),
            h('div', { class: 'wc-screen' }, exprEl, dispEl),
            h('div', { class: 'wc-mem' },
              btn('MC', () => setMem(0)), btn('MR', () => { disp = numStr(mem, 12); fresh = true; paintDisp(); }),
              btn('M+', () => setMem(mem + curNum())), btn('M-', () => setMem(mem - curNum())),
              btn('MS', () => setMem(curNum())), memTag
            ),
            padBox
          ),
          h('section', { class: 'card wc-side' },
            h('div', { class: 'row', style: 'justify-content:space-between;margin-bottom:8px' },
              h('h3', { style: 'margin:0' }, L('History', 'تاریخچه', 'السجل')),
              btn('🗑', () => { hist.length = 0; storeSet('calc_hist', []); paintH(); })
            ),
            hbox
          )
        )
      );
    }

    // 2. Fully Localized Unit Converter
    if (k === 'units') {
      const CAT_LBL = {
        length: ['Length', 'طول', 'الطول'], weight: ['Weight / Mass', 'وزن / جرم', 'الوزن / الكتلة'],
        data: ['Data Storage', 'حجم داده', 'حجم البيانات'], speed: ['Speed', 'سرعت', 'السرعة'],
        area: ['Area', 'مساحت', 'المساحة'], volume: ['Volume', 'حجم', 'الحجم'],
        time: ['Time', 'زمان', 'الوقت'], pressure: ['Pressure', 'فشار', 'الضغط'],
        energy: ['Energy', 'انرژی', 'الطاقة'], temp: ['Temperature', 'دما', 'الحرارة']
      };
      const U_LBL = {
        m: ['Meter (m)', 'متر (m)', 'متر (m)'], km: ['Kilometer (km)', 'کیلومتر (km)', 'كيلومتر (km)'], cm: ['Centimeter (cm)', 'سانتی‌متر (cm)', 'سنتيمتر (cm)'],
        mm: ['Millimeter (mm)', 'میلی‌متر (mm)', 'مليمتر (mm)'], mi: ['Mile (mi)', 'مایل (mi)', 'ميل (mi)'], yd: ['Yard (yd)', 'یارد (yd)', 'ياردة (yd)'],
        ft: ['Foot (ft)', 'فوت (ft)', 'قدم (ft)'], in: ['Inch (in)', 'اینچ (in)', 'بوصة (in)'],
        kg: ['Kilogram (kg)', 'کیلوگرم (kg)', 'كيلوجرام (kg)'], g: ['Gram (g)', 'گرم (g)', 'جرام (g)'], mg: ['Milligram (mg)', 'میلی‌گرم (mg)', 'ملجرام (mg)'],
        t: ['Metric Ton (t)', 'تن (t)', 'طن (t)'], lb: ['Pound (lb)', 'پوند (lb)', 'رطل (lb)'], oz: ['Ounce (oz)', 'اونس (oz)', 'أوقية (oz)'],
        B: ['Byte (B)', 'بایت (B)', 'بايت (B)'], KB: ['Kilobyte (KB)', 'کیلوبایت (KB)', 'كيلوبايت (KB)'], MB: ['Megabyte (MB)', 'مگابایت (MB)', 'ميجابايت (MB)'],
        GB: ['Gigabyte (GB)', 'گیگابایت (GB)', 'جيجابايت (GB)'], TB: ['Terabyte (TB)', 'ترابایت (TB)', 'تيرابايت (TB)'],
        bit: ['Bit (b)', 'بیت (bit)', 'بت (bit)'], Mbit: ['Megabit (Mbit)', 'مگابیت (Mbit)', 'ميجابت (Mbit)'], Gbit: ['Gigabit (Gbit)', 'گیگابیت (Gbit)', 'جيجابت (Gbit)'],
        'km/h': ['km/h', 'کیلومتر بر ساعت', 'كم/س'], 'm/s': ['m/s', 'متر بر ثانیه', 'م/ث'], mph: ['mph', 'مایل بر ساعت', 'ميل/س'], knot: ['Knot', 'گره دریایی (Knot)', 'عقدة'],
        'm²': ['Square meter (m²)', 'مترمربع (m²)', 'متر مربع'], 'km²': ['Square km (km²)', 'کیلومترمربع (km²)', 'كم مربع'], 'cm²': ['Square cm (cm²)', 'سانتی‌مترمربع (cm²)', 'سم مربع'],
        ha: ['Hectare (ha)', 'هکتار (ha)', 'هكتار'], acre: ['Acre', 'ایکر / جریب فرنگی', 'فدان إنجليزي'], 'ft²': ['Square foot (ft²)', 'فوت مربع (ft²)', 'قدم مربع'],
        L: ['Liter (L)', 'لیتر (L)', 'لتر'], mL: ['Milliliter (mL)', 'میلی‌لیتر (mL)', 'ملليلتر'], 'm³': ['Cubic meter (m³)', 'مترمکعب (m³)', 'متر مكعب'],
        gal: ['Gallon US (gal)', 'گالن آمریکایی', 'جالون أمريكي'], qt: ['Quart (qt)', 'کوارت', 'كوارت'], cup: ['Cup', 'پیمانه (Cup)', 'كوب'],
        s: ['Second (s)', 'ثانیه', 'ثانية'], ms: ['Millisecond (ms)', 'میلی‌ثانیه', 'ملي ثانية'], min: ['Minute (min)', 'دقیقه', 'دقيقة'],
        hr: ['Hour (hr)', 'ساعت', 'ساعة'], day: ['Day', 'روز', 'يوم'], week: ['Week', 'هفته', 'أسبوع'], year: ['Year', 'سال', 'سنة'],
        Pa: ['Pascal (Pa)', 'پاسکال (Pa)', 'باسكال'], kPa: ['Kilopascal (kPa)', 'کیلوپاسکال (kPa)', 'كيلوباسكال'],
        bar: ['Bar', 'بار (bar)', 'بار'], atm: ['Atmosphere (atm)', 'اتمسفر (atm)', 'ضغط جوي'], psi: ['PSI', 'پوند بر اینچ مربع (PSI)', 'PSI'],
        J: ['Joule (J)', 'ژول (J)', 'جول'], kJ: ['Kilojoule (kJ)', 'کیلوژول (kJ)', 'كيلوجول'], cal: ['Calorie (cal)', 'کالری (cal)', 'سعرة'],
        kcal: ['Kilocalorie (kcal)', 'کیلوکالری (kcal)', 'كيلوسعرة'], Wh: ['Watt-hour (Wh)', 'وات‌ساعت (Wh)', 'واط ساعة'], kWh: ['Kilowatt-hour (kWh)', 'کیلووات‌ساعت (kWh)', 'كيلوواط ساعة'],
        C: ['Celsius (°C)', 'سلسیوس (°C)', 'مئوية (°C)'], F: ['Fahrenheit (°F)', 'فارنهایت (°F)', 'فهرنهايت (°F)'], K: ['Kelvin (K)', 'کلوین (K)', 'كلفن (K)']
      };
      const CATS = {
        length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254 },
        weight: { kg: 1, g: 0.001, mg: 1e-6, t: 1000, lb: 0.45359237, oz: 0.028349523125 },
        data: { B: 1, KB: 1024, MB: 1048576, GB: 1073741824, TB: 1099511627776, bit: 0.125, Mbit: 125000, Gbit: 125000000 },
        speed: { 'km/h': 1 / 3.6, 'm/s': 1, mph: 0.44704, knot: 0.514444 },
        area: { 'm²': 1, 'km²': 1e6, 'cm²': 1e-4, ha: 10000, acre: 4046.8564, 'ft²': 0.092903 },
        volume: { L: 1, mL: 0.001, 'm³': 1000, gal: 3.785411784, qt: 0.946353, cup: 0.236588 },
        time: { s: 1, ms: 0.001, min: 60, hr: 3600, day: 86400, week: 604800, year: 31557600 },
        pressure: { Pa: 1, kPa: 1000, bar: 1e5, atm: 101325, psi: 6894.757 },
        energy: { J: 1, kJ: 1000, cal: 4.184, kcal: 4184, Wh: 3600, kWh: 3.6e6 },
        temp: { C: 1, F: 1, K: 1 }
      };
      const uName = u => (U_LBL[u] && U_LBL[u][li]) || u;
      let cat = 'length', from = 'm', to = 'km';
      const valIn = h('input', { type: 'number', value: '1', class: 'ltr-in', dir: 'ltr' });
      const resBox = h('div', { class: 'ut-out' });
      const allBox = h('div', { class: 'ut-list' });
      const fWrap = h('span'), tWrap = h('span');
      const convVal = (v, f, t2) => {
        if (cat === 'temp') {
          const c = f === 'C' ? v : f === 'F' ? (v - 32) * 5 / 9 : v - 273.15;
          return t2 === 'C' ? c : t2 === 'F' ? c * 9 / 5 + 32 : c + 273.15;
        }
        return v * CATS[cat][f] / CATS[cat][t2];
      };
      const conv = () => {
        const v = parseFloat(valIn.value);
        if (!Number.isFinite(v)) { resBox.textContent = '—'; allBox.replaceChildren(); return; }
        const out = convVal(v, from, to);
        resBox.textContent = `${numStr(v)} ${uName(from)}  =  ${numStr(out, 8)} ${uName(to)}`;
        allBox.replaceChildren(...Object.keys(CATS[cat]).map(u => h('div', { class: 'ut-hi', onclick: () => { to = u; rebuild(); } },
          h('span', {}, uName(u)), h('b', { class: 'ltr-in' }, numStr(convVal(v, from, u), 6)))));
      };
      const rebuild = () => {
        const ks = Object.keys(CATS[cat]);
        if (!ks.includes(from)) from = ks[0];
        if (!ks.includes(to)) to = ks[1] || ks[0];
        fWrap.replaceChildren(sel(ks.map(x => [x, uName(x)]), from, v => { from = v; conv(); }));
        tWrap.replaceChildren(sel(ks.map(x => [x, uName(x)]), to, v => { to = v; conv(); }));
        conv();
      };
      valIn.oninput = conv;
      rebuild();
      return wrap(card(L('Unit Converter', 'تبدیل واحدها', 'محوّل الوحدات'),
        row(sel(Object.keys(CATS).map(x => [x, (CAT_LBL[x] && CAT_LBL[x][li]) || x]), cat, v => { cat = v; rebuild(); }), valIn, fWrap, '→', tWrap, btn('⇄', () => { const tmp = from; from = to; to = tmp; rebuild(); })),
        resBox,
        row(copyBtn(() => resBox.textContent)),
        h('h4', { style: 'margin:10px 0 4px' }, L('All Conversions', 'تمام تبدیل‌های هم‌زمان', 'كل التحويلات')), allBox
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
          h('label', {}, L('Decimal (DEC 10)', 'دهدهی (DEC 10)', 'عشري (DEC 10)')), dec,
          h('label', {}, L('Hexadecimal (HEX 16)', 'شانزده‌دهی (HEX 16)', 'ست عشري (HEX 16)')), hex,
          h('label', {}, L('Binary (BIN 2)', 'دودویی (BIN 2)', 'ثنائي (BIN 2)')), bin,
          h('label', {}, L('Octal (OCT 8)', 'هشت‌دهی (OCT 8)', 'ثماني (OCT 8)')), oct,
          h('label', {}, L('Text to UTF-8 Bytes', 'متن به بایت‌های UTF-8', 'نص إلى بايتات UTF-8')), txt, txOut
        )
      ));
    }

    // 4. World Clock — Add ANY city / IANA timezone in the world!
    if (k === 'clock') {
      const DEF_ZONES = [
        ['Tehran', 'Asia/Tehran'], ['Tokyo', 'Asia/Tokyo'], ['Dubai', 'Asia/Dubai'],
        ['Riyadh', 'Asia/Riyadh'], ['London', 'Europe/London'], ['New York', 'America/New_York'], ['UTC', 'UTC']
      ];
      let saved = storeGet('clock_zones', DEF_ZONES);
      if (!Array.isArray(saved) || !saved.length) saved = [...DEF_ZONES];
      const ALL_TZ = (typeof Intl.supportedValuesOf === 'function')
        ? Intl.supportedValuesOf('timeZone')
        : ['UTC', 'Asia/Tehran', 'Asia/Tokyo', 'Asia/Dubai', 'Asia/Riyadh', 'Asia/Seoul', 'Asia/Shanghai', 'Asia/Singapore', 'Asia/Istanbul', 'Europe/London', 'Europe/Paris', 'Europe/Berlin', 'Europe/Moscow', 'Europe/Rome', 'Europe/Madrid', 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'America/Toronto', 'America/Sao_Paulo', 'Australia/Sydney', 'Africa/Cairo'];
      const srch = h('input', { placeholder: L('Search city or timezone (e.g. Berlin, Seoul, Tehran)…', 'جستجوی شهر یا منطقه زمانی (مثلاً Berlin، Seoul، Shiraz)…', 'ابحث عن مدينة أو منطقة زمنية…'), style: 'flex:1' });
      const lblIn = h('input', { placeholder: L('Custom label (optional)', 'نام دلخواه (اختیاری)', 'اسم مخصص (اختياري)'), style: 'max-width:190px' });
      const sugg = h('div', { class: 'ut-list', style: 'max-height:170px;overflow-y:auto' });
      const grid = h('div', { class: 'ut-clock-grid' });
      const saveZ = () => storeSet('clock_zones', saved);
      const addTz = tz => {
        const name = lblIn.value.trim() || tz.split('/').pop().replace(/_/g, ' ');
        if (!saved.some(x => x[1] === tz && x[0] === name)) { saved.push([name, tz]); saveZ(); }
        srch.value = ''; lblIn.value = ''; sugg.replaceChildren(); draw();
      };
      srch.oninput = () => {
        const q = srch.value.trim().toLowerCase();
        if (!q) { sugg.replaceChildren(); return; }
        const matches = ALL_TZ.filter(tz => tz.toLowerCase().includes(q)).slice(0, 25);
        sugg.replaceChildren(...(matches.length ? matches.map(tz => h('div', { class: 'ut-hi', onclick: () => addTz(tz) },
          h('span', { class: 'ltr-in' }, tz), btn('+ ' + L('Add', 'افزودن', 'إضافة'), e => { e.stopPropagation(); addTz(tz); })))
          : [h('div', { class: 'empty' }, L('No timezone found', 'منطقه زمانی یافت نشد', 'لا توجد نتائج'))]));
      };
      const draw = () => {
        const now = new Date();
        const ld = ctx.locDigits || (x => String(x));
        const dLoc = ctx.loc || (lang === 'fa' ? 'fa-IR-u-ca-persian-nu-arabext' : lang === 'ar' ? 'ar-SA-u-ca-islamic-umalqura-nu-arab' : 'en-US-u-ca-gregory-nu-latn');
        grid.replaceChildren(...saved.map(([n, tz], idx) => {
          let tm = '—', dt = '', hr = 12, off = '';
          try {
            tm = ld(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(now));
            hr = Number(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', hour12: false }).format(now));
            dt = new Intl.DateTimeFormat(dLoc, { timeZone: tz, weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' }).format(now);
            const parts = new Intl.DateTimeFormat('en-GB', { timeZone: tz, timeZoneName: 'shortOffset' }).formatToParts(now);
            off = ld((parts.find(p => p.type === 'timeZoneName') || {}).value || '');
          } catch {}
          return h('div', { class: 'ut-clock-card' },
            h('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:6px' },
              h('small', { class: 'mu' }, (hr >= 6 && hr < 19 ? '☀️ ' : '🌙 ') + n),
              h('button', { class: 'ut-x', title: L('Remove', 'حذف', 'حذف'), onclick: () => { saved.splice(idx, 1); saveZ(); draw(); } }, '✕')
            ),
            h('b', { dir: 'ltr' }, tm),
            h('small', {}, dt + (off ? ' · ' + off : '')),
            h('small', { class: 'mu', style: 'font-size:10px' }, tz)
          );
        }));
      };
      draw();
      const iv = setInterval(draw, 1000);
      activeCleanup = () => clearInterval(iv);
      return wrap(
        card(L('Add Any City / Timezone', 'افزودن ساعت هر شهر در دنیا', 'إضافة أي مدينة في العالم'),
          row(srch, lblIn),
          sugg
        ),
        card(L('Your World Clocks', 'ساعت‌های جهانی شما', 'ساعاتك العالمية'), grid)
      );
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

    // 6. Jalali / Gregorian / Hijri Calendar (month grid, system selector) & Date Converter
    if (k === 'calendar') {
      const now = new Date();
      const gregUtc = (y, m, d) => new Date(Date.UTC(y, m - 1, d, 12));
      const todayUtc = gregUtc(now.getFullYear(), now.getMonth() + 1, now.getDate());
      let sys = lang === 'en' ? 'gregory' : lang === 'ar' ? 'islamic-umalqura' : 'persian';
      let view = 'cal';
      let selDate = todayUtc;
      const CAL_OPTS = [
        ['gregory', L('Gregorian (میلادی)', 'میلادی', 'ميلادي')],
        ['persian', L('Solar Hijri (شمسی)', 'هجری شمسی', 'الشمسي')],
        ['islamic-umalqura', L('Lunar Hijri (قمری)', 'هجری قمری', 'الهجري')]
      ];
      const localeOf = () => lang === 'fa' ? 'fa-IR' : lang === 'ar' ? 'ar-SA' : 'en-US';
      const partsOf = (date, cal) => {
        const ps = new Intl.DateTimeFormat('en-u-ca-' + cal, { year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'UTC' }).formatToParts(date);
        const o = {};
        for (const pp of ps) if (pp.type !== 'literal') o[pp.type] = Number(pp.value);
        return o;
      };
      const firstOfMonth = d0 => {
        let d = new Date(d0.getTime());
        const p0 = partsOf(d, sys);
        for (let i = 0; i < 80; i++) {
          const prev = new Date(d.getTime() - 86400000);
          const p = partsOf(prev, sys);
          if (p.month !== p0.month || p.year !== p0.year) return d;
          d = prev;
        }
        return d;
      };
      const stepMonth = (d0, dir) => {
        const p0 = partsOf(d0, sys);
        let d = new Date(d0.getTime());
        for (let i = 0; i < 80; i++) {
          d = new Date(d.getTime() + dir * 86400000);
          const p = partsOf(d, sys);
          if (p.month !== p0.month || p.year !== p0.year) return d;
        }
        return d0;
      };
      let anchor = firstOfMonth(todayUtc);

      // --- date converter subtree ---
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
          h('div', {}, `${L('Islamic Hijri (approx.)', 'هجری قمری (تقریبی)', 'الهجري (تقريبي)')}: ${hi[0]}/${pad(hi[1])}/${pad(hi[2])}`),
          h('small', { class: 'mu' }, `${wd} · ${Math.abs(diffDays)} ${L('days from today', 'روز فاصله تا امروز', 'يوم عن اليوم')}${diffDays > 0 ? ` (~${(diffDays / 365.2425).toFixed(1)} ${L('yrs', 'سال', 'سنة')})` : ''}`)
        );
      };
      [yIn, mIn, dIn].forEach(el => { el.oninput = calc; });
      calc();
      const convBox = h('div', { class: 'frm' }, row(modeSel), row(L('Year', 'سال', 'السنة'), yIn, L('Month', 'ماه', 'الشهر'), mIn, L('Day', 'روز', 'اليوم'), dIn), out);

      // --- month grid subtree ---
      const calLabel = h('b', { style: 'font-size:15px' });
      const cells = h('div', { class: 'cal-grid' });
      const detail = h('div', { class: 'ut-out', style: 'font-size:14px;line-height:1.9;margin-top:6px' });
      const paintDetail = () => {
        const loc = localeOf();
        const f = c => new Intl.DateTimeFormat(loc, { calendar: c, year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'UTC' }).format(selDate);
        const wd = new Intl.DateTimeFormat(loc, { weekday: 'long', timeZone: 'UTC' }).format(selDate);
        detail.replaceChildren(
          h('div', { style: 'font-weight:700' }, wd),
          h('div', {}, L('Gregorian', 'میلادی', 'ميلادي') + ': ' + f('gregory')),
          h('div', {}, L('Solar Hijri (Jalali)', 'شمسی (هجری خورشیدی)', 'الشمسي') + ': ' + f('persian')),
          h('div', {}, L('Lunar Hijri', 'هجری قمری', 'الهجري') + ': ' + f('islamic-umalqura'))
        );
      };
      const paintGrid = () => {
        const loc = localeOf();
        const calFmt = new Intl.DateTimeFormat(loc, { calendar: sys, month: 'long', year: 'numeric', timeZone: 'UTC' });
        const wdFmt = new Intl.DateTimeFormat(loc, { weekday: 'short', timeZone: 'UTC' });
        const dayFmt = new Intl.DateTimeFormat(loc, { calendar: sys, day: 'numeric', timeZone: 'UTC' });
        calLabel.textContent = calFmt.format(anchor);
        const p1 = partsOf(anchor, sys);
        const pT = partsOf(todayUtc, sys);
        const pS = partsOf(selDate, sys);
        const weekStart = lang === 'en' ? 0 : 6;
        const lead = (anchor.getUTCDay() - weekStart + 7) % 7;
        const wk = [];
        for (let i = 0; i < 7; i++) {
          wk.push(h('div', { class: 'cw' }, wdFmt.format(new Date(Date.UTC(2024, 0, 7 + weekStart + i, 12)))));
        }
        const btns = [];
        for (let i = 0; i < 42; i++) {
          const d = new Date(anchor.getTime() + (i - lead) * 86400000);
          const p = partsOf(d, sys);
          const inM = p.month === p1.month && p.year === p1.year;
          const isT = p.day === pT.day && p.month === pT.month && p.year === pT.year;
          const isS = p.day === pS.day && p.month === pS.month && p.year === pS.year;
          const cls = 'cd' + (inM ? '' : ' dim') + (isT ? ' today' : '') + (isS ? ' on' : '');
          btns.push(h('button', { type: 'button', class: cls, onclick: () => { selDate = d; if (!inM) anchor = firstOfMonth(d); paintGrid(); } }, dayFmt.format(d)));
        }
        cells.replaceChildren(...wk, ...btns);
        paintDetail();
      };
      const sysSel = sel(CAL_OPTS, sys, v => { sys = v; anchor = firstOfMonth(todayUtc); selDate = todayUtc; paintGrid(); });
      const navBar = h('div', { class: 'cal-nav' },
        btn('‹', () => { anchor = stepMonth(anchor, -1); paintGrid(); }, 'rb'),
        calLabel,
        btn('›', () => { anchor = stepMonth(anchor, 1); paintGrid(); }, 'rb'),
        btn(L('Today', 'امروز', 'اليوم'), () => { anchor = firstOfMonth(todayUtc); selDate = todayUtc; paintGrid(); }, 'rb')
      );
      const gridBox = h('div', { class: 'cal-box' }, row(L('Show', 'نمایش', 'عرض'), sysSel), navBar, cells, detail);
      const host = h('div', {});
      const viewSel = sel([['cal', L('Calendar', 'تقویم', 'التقويم')], ['conv', L('Date converter', 'مبدّل تاریخ', 'محوّل التاريخ')]], 'cal', v => { view = v; host.replaceChildren(v === 'cal' ? gridBox : convBox); if (v === 'cal') paintGrid(); });
      host.replaceChildren(gridBox);
      paintGrid();
      return wrap(card(L('Calendar & Date Converter', 'تقویم و مبدّل تاریخ', 'التقويم ومحوّل التاريخ'), row(viewSel), host));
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
        row(hostIn, btn('⚡ Ping', async () => {
          pingOut.textContent = '…';
          const host = String(hostIn.value || '').trim();
          let r = null;
          try { if (window.api && window.api.netPing) r = await window.api.netPing(host); } catch {}
          if (!r || typeof r.ms !== 'number') {
            // Android has no netPing bridge: time a real HTTP round-trip from the WebView
            const u = /^https?:\/\//i.test(host) ? host : 'https://' + host;
            const t0 = Date.now(), ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 8000);
            try { await fetch(u, { method: 'HEAD', mode: 'no-cors', cache: 'no-store', signal: ctl.signal }); r = { ok: true, status: 0, ms: Date.now() - t0, url: u }; }
            catch (e) { r = { ok: false, ms: Date.now() - t0, error: (e && e.name === 'AbortError') ? 'Timeout (8s)' : ((e && e.message) || 'Offline') }; }
            finally { clearTimeout(tm); }
          }
          pingOut.textContent = r.ok ? `HTTP ${r.status || '—'} · ${r.ms} ms · ${r.url}` : `✕ ${r.error} (${r.ms || 0} ms)`;
        }, 'pr'),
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

    // 23. Alarms & Event Reminders (Calendar-Aware Jalali/Hijri/Gregorian + 3 Alert Levels + Lead Time + Custom Audio)
    if (k === 'alarms') {
      const ld = ctx.locDigits || (x => String(x));
      const dLoc = ctx.loc || (lang === 'fa' ? 'fa-IR-u-ca-persian-nu-arabext' : lang === 'ar' ? 'ar-SA-u-ca-islamic-umalqura-nu-arab' : 'en-US-u-ca-gregory-nu-latn');
      const fmtCalDate = (iso, calTag) => {
        try {
          const dt = new Date(iso); if (isNaN(dt)) return iso;
          const locStr = calTag ? `${lang === 'fa' ? 'fa-IR' : lang === 'ar' ? 'ar-SA' : 'en-US'}-u-ca-${calTag}-nu-${lang === 'fa' ? 'arabext' : lang === 'ar' ? 'arab' : 'latn'}` : dLoc;
          return new Intl.DateTimeFormat(locStr, { dateStyle: 'medium', timeStyle: 'short', timeZone: ctx.tz || undefined }).format(dt);
        } catch { return iso; }
      };
      const list = storeGet('alarms', []);
      const titleIn = h('input', { placeholder: L('Event title (e.g. Birthday)…', 'عنوان هشدار (مثلاً تولد دوست)…', 'عنوان التنبيه (مثلاً عيد ميلاد)…') });
      const defDt = new Date(Date.now() + 3600000);
      defDt.setMinutes(defDt.getMinutes() - defDt.getTimezoneOffset());
      const dtIn = h('input', { type: 'datetime-local', value: defDt.toISOString().slice(0, 16), class: 'ltr-in', dir: 'ltr' });
      const calPreview = h('div', { class: 'ut-alm-cals' });
      const updCalPreview = () => {
        const v = dtIn.value; if (!v) { calPreview.replaceChildren(); return; }
        calPreview.replaceChildren(
          h('span', { class: 'pill on' }, '🗓 ' + fmtCalDate(v, null)),
          h('span', { class: 'pill' }, 'شمسی: ' + fmtCalDate(v, 'persian')),
          h('span', { class: 'pill' }, 'قمری: ' + fmtCalDate(v, 'islamic-umalqura')),
          h('span', { class: 'pill' }, 'Gregorian: ' + fmtCalDate(v, 'gregory'))
        );
      };
      dtIn.oninput = updCalPreview;
      updCalPreview();
      const leadValIn = h('input', { type: 'number', min: 0, max: 365, value: '1', style: 'width:80px', class: 'ltr-in' });
      let leadUnit = 'day', repeat = 'once', level = 2, sound = 'chime', customPath = '';
      const customLbl = h('small', { class: 'mu ltr-in' }, '');
      const listBox = h('div', { class: 'ut-list' });
      const lvName = v => v === 1 ? L('Level 1 · Full-screen cover', 'سطح ۱ · پوشش تمام‌صفحه برنامه', 'المستوى 1 · شاشة كاملة')
        : v === 2 ? L('Level 2 · Top persistent banner', 'سطح ۲ · بنر بالای برنامه تا رد کردن', 'المستوى 2 · شريط علوي دائم')
        : L('Level 3 · Simple notification', 'سطح ۳ · نوتیفیکیشن ساده', 'المستوى 3 · إشعار بسيط');
      const unitLbl = u => ({ min: L('min', 'دقیقه', 'دقيقة'), hr: L('hr', 'ساعت', 'ساعة'), day: L('day', 'روز', 'يوم'), wk: L('week', 'هفته', 'أسبوع'), mo: L('month', 'ماه', 'شهر') }[u] || u);
      const saveAll = () => storeSet('alarms', list);
      const paint = () => listBox.replaceChildren(...(list.length ? list.map((a, i) =>
        h('div', { class: 'ut-alm-row lv' + a.level },
          h('div', { style: 'flex:1;min-width:0' },
            h('b', {}, (a.enabled ? '🔔 ' : '🔕 ') + a.title),
            h('div', { class: 'mu', style: 'font-size:12px' },
              `${fmtCalDate(a.datetime, null)} · ${L('Remind', 'یادآوری', 'تذكير')} ${ld(a.leadVal)} ${unitLbl(a.leadUnit)} ${L('before', 'زودتر', 'قبل')} · ${lvName(a.level)}`)
          ),
          row(
            btn(a.enabled ? L('On', 'فعال', 'مفعّل') : L('Off', 'خاموش', 'مطفأ'), () => { a.enabled = !a.enabled; saveAll(); paint(); }, a.enabled ? 'chip on' : 'chip'),
            btn('▶', () => { playAlarmSound(a.sound, a.customPath); setTimeout(stopAlarmSound, 2500); }),
            btn('🗑', () => { list.splice(i, 1); saveAll(); paint(); })
          )
        )
      ) : [h('div', { class: 'empty' }, L('No reminders yet.', 'هنوز هشداری ثبت نشده است.', 'لا توجد تذكيرات بعد.'))]));
      const pickCustom = async () => {
        if (!window.api || !window.api.pick) return;
        const f = await window.api.pick('audio');
        if (f && f[0]) { customPath = f[0]; sound = 'custom'; customLbl.textContent = customPath.split(/[\\/]/).pop(); toast('✓ ' + customLbl.textContent); }
      };
      const add = () => {
        const title = titleIn.value.trim();
        if (!title || !dtIn.value) { toast(L('Enter title & date/time', 'عنوان و تاریخ/ساعت را وارد کنید', 'أدخل العنوان والوقت')); return; }
        list.unshift({
          id: 'al' + Date.now(), title, datetime: dtIn.value,
          leadVal: Math.max(0, Number(leadValIn.value) || 0), leadUnit,
          repeat, level, sound, customPath, enabled: true, lastFiredAt: 0
        });
        saveAll(); titleIn.value = ''; paint(); toast('✓ ' + L('Reminder saved', 'هشدار ذخیره شد', 'تم الحفظ'));
        checkAlarmsTick();
      };
      paint();
      return wrap(
        card(L('New Event Alarm / Reminder', 'ایجاد هشدار و یادآور جدید', 'إنشاء منبه / تذكير جديد'),
          h('div', { class: 'frm' },
            h('label', {}, L('Event Title', 'عنوان رویداد', 'عنوان الحدث')), titleIn,
            h('label', {}, L('Date & Time', 'تاریخ و ساعت رویداد', 'التاريخ والوقت')), dtIn, calPreview,
            h('label', {}, L('Alert Early (Lead Time)', 'هشدار زودهنگام (چقدر قبل‌تر اطلاع دهد)', 'التنبيه المسبق')),
            row(leadValIn, sel([['min', unitLbl('min')], ['hr', unitLbl('hr')], ['day', unitLbl('day')], ['wk', unitLbl('wk')], ['mo', unitLbl('mo')]], leadUnit, v => { leadUnit = v; }),
              btn(L('1 Day', '۱ روز قبل', 'قبل يوم'), () => { leadValIn.value = '1'; leadUnit = 'day'; }),
              btn(L('1 Week', '۱ هفته قبل', 'قبل أسبوع'), () => { leadValIn.value = '1'; leadUnit = 'wk'; }),
              btn(L('1 Month', '۱ ماه قبل', 'قبل شهر'), () => { leadValIn.value = '1'; leadUnit = 'mo'; })
            ),
            h('label', {}, L('Repeat', 'تکرار', 'التكرار')),
            sel([['once', L('Once', 'یک‌بار', 'مرة')], ['daily', L('Daily', 'روزانه', 'يومياً')], ['weekly', L('Weekly', 'هفتگی', 'أسبوعياً')], ['yearly', L('Yearly', 'سالانه', 'سنوياً')]], repeat, v => { repeat = v; }),
            h('label', {}, L('Alert Level', 'سطح نمایش هشدار', 'مستوى التنبيه')),
            sel([[1, lvName(1)], [2, lvName(2)], [3, lvName(3)]], level, v => { level = Number(v); }),
            h('label', {}, L('Alarm Sound', 'صدای هشدار', 'صوت المنبه')),
            row(
              sel([['chime', L('Chime (default)', 'ملودی زنگ (پیش‌فرض)', 'نغمة (افتراضي)')], ['bell', L('Bell', 'زنگ کلاسیک', 'جرس')], ['siren', L('Siren', 'آژیر', 'صفارة')], ['digital', L('Digital Beep', 'بوق دیجیتال', 'رقمي')], ['soft', L('Soft Tone', 'ملایم', 'هادئ')], ['custom', L('Custom Audio File', 'آهنگ دلخواه', 'ملف صوتي خاص')]], sound, v => { sound = v; }),
              btn('🎵 ' + L('Pick Audio', 'انتخاب آهنگ', 'اختيار ملف'), pickCustom),
              btn('🔊 ' + L('Test', 'تست صدا', 'تجربة'), () => playAlarmSound(sound, customPath)),
              btn('■ ' + L('Stop', 'قطع', 'إيقاف'), stopAlarmSound)
            ), customLbl,
            row(btn('+ ' + L('Save Reminder', 'ثبت هشدار', 'حفظ التذكير'), add, 'pr'),
              btn('⚡ ' + L('Preview Alert Level', 'پیش‌نمایش سطح هشدار', 'معاينة التنبيه'), () => { if (_almHandler) _almHandler({ id: 'prev', title: titleIn.value.trim() || L('Sample Reminder', 'نمونه هشدار', 'تذكير تجريبي'), level, sound, customPath }); })
            )
          )
        ),
        card(L('Saved Reminders', 'هشدارهای ثبت‌شده', 'التذكيرات المحفوظة'), listBox)
      );
    }

    // 24. Loan / EMI Calculator
    if (k === 'loan') {
      const amt = h('input', { type: 'number', value: '100000', class: 'ltr-in' });
      const rate = h('input', { type: 'number', value: '18', step: '0.1', class: 'ltr-in' });
      const mo = h('input', { type: 'number', value: '24', class: 'ltr-in' });
      const out = h('div', { class: 'ut-out' });
      const calc = () => {
        const P = +amt.value || 0, r = ((+rate.value || 0) / 100) / 12, n = Math.max(1, Math.round(+mo.value || 1));
        const emi = r > 0 ? P * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1) : P / n;
        const tot = emi * n, intr = tot - P;
        out.textContent = `${L('Monthly', 'قسط ماهانه', 'شهرياً')}: ${numStr(emi, 2)}  |  ${L('Total Interest', 'کل سود', 'الفائدة')}: ${numStr(intr, 2)}  |  ${L('Total Paid', 'کل بازپرداخت', 'الإجمالي')}: ${numStr(tot, 2)}`;
      };
      [amt, rate, mo].forEach(i => i.oninput = calc); calc();
      return wrap(card(L('Loan & Installment Calculator', 'محاسبه‌گر وام و قسط', 'حاسبة القروض والأقساط'),
        h('div', { class: 'frm' }, h('label', {}, L('Principal Amount', 'مبلغ وام', 'مبلغ القرض')), amt,
          h('label', {}, L('Annual Rate (%)', 'نرخ سود سالانه (%)', 'الفائدة السنوية (%)')), rate,
          h('label', {}, L('Months', 'تعداد اقساط (ماه)', 'عدد الأشهر')), mo), out));
    }

    // 25. BMI & Calorie Calculator
    if (k === 'bmi') {
      const wt = h('input', { type: 'number', value: '70', class: 'ltr-in' });
      const ht = h('input', { type: 'number', value: '175', class: 'ltr-in' });
      const age = h('input', { type: 'number', value: '28', class: 'ltr-in' });
      let sex = 'm', act = 1.375;
      const out = h('div', { class: 'ut-out' });
      const calc = () => {
        const w = +wt.value || 0, cm = +ht.value || 1, m = cm / 100, a = +age.value || 25;
        const bmi = w / (m * m);
        const cat = bmi < 18.5 ? L('Underweight', 'کم‌وزن', 'نقص وزن') : bmi < 25 ? L('Normal', 'نرمال', 'طبيعي') : bmi < 30 ? L('Overweight', 'اضافه‌وزن', 'زيادة وزن') : L('Obese', 'چاقی', 'سمنة');
        const bmr = (10 * w) + (6.25 * cm) - (5 * a) + (sex === 'm' ? 5 : -161);
        out.textContent = `BMI: ${numStr(bmi, 1)} (${cat})  |  ${L('Ideal', 'ایده‌آل', 'المثالي')}: ${numStr(18.5 * m * m, 1)}–${numStr(24.9 * m * m, 1)} kg  |  ${L('Daily kcal', 'کالری روزانه', 'السعرات')}: ${Math.round(bmr * act)}`;
      };
      [wt, ht, age].forEach(i => i.oninput = calc); calc();
      return wrap(card(L('BMI & Daily Calories', 'شاخص BMI و کالری روزانه', 'مؤشر BMI والسعرات'),
        row(sel([['m', L('Male', 'مرد', 'ذكر')], ['f', L('Female', 'زن', 'أنثى')]], sex, v => { sex = v; calc(); }),
          sel([[1.2, L('Sedentary', 'کم‌تحرک', 'قليل الحركة')], [1.375, L('Light', 'سبک', 'خفيف')], [1.55, L('Moderate', 'متوسط', 'متوسط')], [1.725, L('Active', 'پرتحرک', 'نشيط')]], act, v => { act = +v; calc(); })),
        h('div', { class: 'frm' }, h('label', {}, L('Weight (kg)', 'وزن (کیلوگرم)', 'الوزن (كجم)')), wt, h('label', {}, L('Height (cm)', 'قد (سانتی‌متر)', 'الطول (سم)')), ht, h('label', {}, L('Age', 'سن', 'العمر')), age), out));
    }

    // 26. UUID v4 & NanoID Generator
    if (k === 'uuid') {
      const cnt = h('input', { type: 'number', min: 1, max: 100, value: '10', style: 'width:80px', class: 'ltr-in' });
      const out = h('textarea', { rows: 10, class: 'ltr-in', dir: 'ltr', readonly: true });
      const mkId = len => { const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-'; const a = new Uint8Array(len); crypto.getRandomValues(a); return Array.from(a, x => alpha[x % alpha.length]).join(''); };
      const gen = kind => {
        const n = Math.max(1, Math.min(100, +cnt.value || 10));
        out.value = Array.from({ length: n }, () => kind === 'uuid' ? crypto.randomUUID() : mkId(21)).join('\n');
      };
      gen('uuid');
      return wrap(card(L('UUID & NanoID Generator', 'تولید UUID v4 و NanoID', 'مولد UUID و NanoID'),
        row(cnt, btn('UUID v4', () => gen('uuid'), 'pr'), btn('NanoID (21)', () => gen('nano')), copyBtn(() => out.value)), out));
    }

    // 27. Text Case / Sort / Dedupe Tool
    if (k === 'textops') {
      const ta = h('textarea', { rows: 9, placeholder: L('Paste lines of text here…', 'متن یا لیست خطوط را اینجا وارد کنید…', 'ألصق النص هنا…') });
      const op = fn => () => { ta.value = fn(ta.value); };
      return wrap(card(L('Text Transform, Sort & Dedupe', 'ویرایش، مرتب‌سازی و حذف تکراری خطوط', 'تحويل وفرز النصوص'),
        row(
          btn('UPPER', op(s => s.toUpperCase())),
          btn('lower', op(s => s.toLowerCase())),
          btn('Title Case', op(s => s.replace(/\b\w/g, c => c.toUpperCase()))),
          btn(L('Sort A→Z', 'مرتب‌سازی', 'فرز'), op(s => s.split(/\r?\n/).sort((a, b) => a.localeCompare(b)).join('\n'))),
          btn(L('Dedupe', 'حذف تکراری', 'حذف المكرر'), op(s => [...new Set(s.split(/\r?\n/))].join('\n'))),
          btn(L('Trim', 'حذف فاصله اضافه', 'تهذيب'), op(s => s.split(/\r?\n/).map(x => x.trim()).filter(Boolean).join('\n'))),
          btn(L('Reverse', 'برعکس', 'عكس'), op(s => s.split(/\r?\n/).reverse().join('\n'))),
          copyBtn(() => ta.value)
        ), ta));
    }

    // 28. CSS Gradient Builder
    if (k === 'gradient') {
      const c1 = h('input', { type: 'color', value: '#2563eb' }), c2 = h('input', { type: 'color', value: '#00e5ff' }), ang = h('input', { type: 'range', min: 0, max: 360, value: '135' });
      let type = 'linear';
      const box = h('div', { style: 'height:140px;border-radius:14px;border:1px solid var(--bd)' });
      const code = h('div', { class: 'ut-out ltr-in', style: 'font-size:13px' });
      const upd = () => {
        const css = type === 'linear' ? `linear-gradient(${ang.value}deg, ${c1.value}, ${c2.value})` : `radial-gradient(circle, ${c1.value}, ${c2.value})`;
        box.style.background = css; code.textContent = 'background: ' + css + ';';
      };
      [c1, c2, ang].forEach(el => el.oninput = upd); upd();
      return wrap(card(L('CSS Gradient Maker', 'سازنده گرادینت CSS', 'منشئ تدرجات CSS'),
        row(sel([['linear', L('Linear', 'خطی', 'خطي')], ['radial', L('Radial', 'شعاعی', 'دائري')]], type, v => { type = v; upd(); }), c1, c2, ang, copyBtn(() => code.textContent)), box, code));
    }

    // 29. CSV / TSV Table Viewer
    if (k === 'csv') {
      const ta = h('textarea', { rows: 6, class: 'ltr-in', dir: 'ltr', placeholder: 'name,city,score\nAli,Tehran,95\nSara,Tokyo,99' });
      const tbl = h('div', { style: 'overflow:auto;max-height:360px' });
      const renderTbl = () => {
        const lines = ta.value.split(/\r?\n/).filter(x => x.trim());
        if (!lines.length) { tbl.replaceChildren(); return; }
        const sep = lines[0].includes('\t') ? '\t' : ',';
        const rows = lines.map(ln => ln.split(sep).map(x => x.trim().replace(/^"|"$/g, '')));
        tbl.replaceChildren(h('table', { class: 'ut-tbl' },
          h('thead', {}, h('tr', {}, rows[0].map(c => h('th', {}, c)))),
          h('tbody', {}, rows.slice(1).map(r => h('tr', {}, r.map(c => h('td', {}, c)))))
        ));
      };
      ta.oninput = renderTbl;
      return wrap(card(L('CSV / TSV Table Viewer', 'نمایشگر جدول CSV / TSV', 'عارض جداول CSV / TSV'), ta, tbl));
    }

    // 30. Cron Expression Helper
    if (k === 'cron') {
      const inp = h('input', { value: '0 2 * * *', class: 'ltr-in', dir: 'ltr' });
      const out = h('div', { class: 'ut-out' });
      const parse = () => {
        const p = inp.value.trim().split(/\s+/);
        if (p.length !== 5) { out.textContent = L('Expected 5 fields: min hr dom mon dow', '۵ بخش نیاز است: دقیقه ساعت روز ماه روزهفته', 'مطلوب ٥ حقول'); return; }
        out.textContent = `${L('Minute', 'دقیقه', 'دقيقة')}: ${p[0]}  |  ${L('Hour', 'ساعت', 'ساعة')}: ${p[1]}  |  ${L('Day', 'روز', 'يوم')}: ${p[2]}  |  ${L('Month', 'ماه', 'شهر')}: ${p[3]}  |  ${L('Weekday', 'روز هفته', 'يوم الأسبوع')}: ${p[4]}`;
      };
      inp.oninput = parse; parse();
      return wrap(card(L('Cron Expression Inspector', 'مفسر عبارات Cron', 'محلل تعبيرات Cron'),
        row(inp, btn('0 2 * * *', () => { inp.value = '0 2 * * *'; parse(); }), btn('*/15 * * * *', () => { inp.value = '*/15 * * * *'; parse(); }), btn('0 9 * * 1-5', () => { inp.value = '0 9 * * 1-5'; parse(); })), out));
    }

    // 31. Offline Image Resizer & Compressor
    if (k === 'imgcomp') {
      const fi = h('input', { type: 'file', accept: 'image/*' });
      const qual = h('input', { type: 'range', min: 10, max: 100, value: '75' });
      const maxW = h('input', { type: 'number', value: '1280', style: 'width:90px', class: 'ltr-in' });
      let fmt = 'image/webp';
      const info = h('small', { class: 'mu' }, L('Choose any image to compress & resize locally.', 'یک تصویر برای فشرده‌سازی و تغییر اندازه آفلاین انتخاب کنید.', 'اختر صورة لضغطها محلياً.'));
      const run = () => {
        const f = fi.files && fi.files[0]; if (!f) return;
        const img = new Image();
        const url = URL.createObjectURL(f);
        img.onload = () => {
          const sc = Math.min(1, (+maxW.value || 1280) / img.width);
          const cw = Math.max(1, Math.round(img.width * sc)), ch = Math.max(1, Math.round(img.height * sc));
          const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
          cv.getContext('2d').drawImage(img, 0, 0, cw, ch);
          cv.toBlob(blob => {
            URL.revokeObjectURL(url);
            if (!blob) return;
            const outUrl = URL.createObjectURL(blob);
            info.textContent = `${fmtBytes(f.size)} → ${fmtBytes(blob.size)} (${cw}×${ch})`;
            const a = document.createElement('a'); a.href = outUrl; a.download = 'compressed.' + (fmt.endsWith('webp') ? 'webp' : 'jpg'); a.click();
            setTimeout(() => URL.revokeObjectURL(outUrl), 3000);
          }, fmt, (+qual.value || 75) / 100);
        };
        img.src = url;
      };
      return wrap(card(L('Image Compressor & Resizer', 'فشرده‌ساز و تغییر اندازه تصویر', 'ضغط وتغيير حجم الصور'),
        row(fi, sel([['image/webp', 'WebP'], ['image/jpeg', 'JPEG']], fmt, v => { fmt = v; }), L('Max W', 'حداکثر عرض', 'أقصى عرض'), maxW, L('Quality', 'کیفیت', 'الجودة'), qual, btn('⬇ ' + L('Compress & Save', 'فشرده‌سازی و ذخیره', 'ضغط وحفظ'), run, 'pr')), info));
    }

    return wrap(card(k, h('div', { class: 'empty' }, '—')));
  }

  window.ESMAIRO_TOOLS = { META, DESC, renderTool, clearCleanup, prayNext, prayFmt, _prayer: { prayCompute, qiblaBearing, tzOffsetHours } };
})();
