// ESMAIRO Hub — Full Offline Productivity Suite (Original ESMAIRO Studio Design)
// 4 full-featured offline apps:
//   1) ESMAIRO Docs    (esdoc)   — Ribbon, A4/Letter/Legal page studio, outline, Find/Replace, table row/col tools, Print/PDF, HTML/DOC/MD/TXT
//   2) ESMAIRO Sheets  (essheet) — Ribbon, 40+ function pure-JS parser (zero eval/Function!), cross-sheet refs, merge, sort/filter, SVG charts, RFC4180 CSV/XLS
//   3) ESMAIRO Slides  (esslide) — Ribbon, freeform drag/resize canvas, shapes/images/tables/KPI cards, 8 themes, transitions, Presenter View + laser pointer
//   4) ESMAIRO VaultDB (esbase)  — Ribbon, Navigation Pane, Datasheet + Totals, Design View (PK/Required/Lookup), Forms, Query Builder, Reports, Relationships
//
// Zero third-party branding/trademarks. 100% CSP-safe (no eval/Function/inline event attributes).

(function (root) {
  'use strict';

  const META = [
    ['esdoc', 'esdoc', 'prod'],
    ['essheet', 'essheet', 'prod'],
    ['esslide', 'esslide', 'prod'],
    ['esbase', 'esbase', 'prod']
  ];

  // =========================================================================
  // Shared Utilities (Storage, RFC 4180 CSV, Download, File Picker, Print)
  // =========================================================================
  const LS = {
    get(k, d) {
      try {
        const v = typeof localStorage !== 'undefined' ? localStorage.getItem('esoff_' + k) : null;
        return v ? JSON.parse(v) : d;
      } catch { return d; }
    },
    set(k, v) {
      try {
        if (typeof localStorage !== 'undefined') localStorage.setItem('esoff_' + k, JSON.stringify(v));
      } catch {}
    }
  };

  let _cleanups = [], _back = null;
  const onClean = fn => { if (typeof fn === 'function') _cleanups.push(fn); };
  const clearCleanup = () => { _back = null; const a = _cleanups; _cleanups = []; a.forEach(f => { try { f(); } catch {} }); };

  const uid = (p = 'id') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const escHtml = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function parseCsv(text) {
    const src = String(text ?? '').replace(/^\uFEFF/, '');
    const rows = [];
    let row = [], field = '', inQ = false;
    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      if (inQ) {
        if (ch === '"') {
          if (src[i + 1] === '"') { field += '"'; i++; }
          else inQ = false;
        } else field += ch;
      } else if (ch === '"') {
        inQ = true;
      } else if (ch === ',') {
        row.push(field); field = '';
      } else if (ch === '\r') {
        if (src[i + 1] === '\n') i++;
        row.push(field); field = '';
        rows.push(row); row = [];
      } else if (ch === '\n') {
        row.push(field); field = '';
        rows.push(row); row = [];
      } else field += ch;
    }
    if (field.length || row.length) { row.push(field); rows.push(row); }
    return rows.filter(r => r.some(c => c !== ''));
  }

  function fmtCsv(rows) {
    return rows.map(r => r.map(v => {
      const s = String(v ?? '');
      return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }).join(',')).join('\r\n');
  }

  function isAndroidWebView() {
    try { return typeof navigator !== 'undefined' && /ESMAIROHubAndroid/i.test(navigator.userAgent || ''); } catch { return false; }
  }

  function dlFile(name, text, mime = 'text/plain;charset=utf-8', toast = null) {
    if (isAndroidWebView() && typeof window !== 'undefined' && window.api && typeof window.api.saveTextFile === 'function') {
      window.api.saveTextFile(name, String(text)).then(r => {
        if (toast) toast(r && r.ok ? `✓ ${r.name || name}` : 'Save failed');
      }).catch(() => {});
      return;
    }
    try {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([text], { type: mime }));
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2500);
      if (toast) toast(`✓ ${name}`);
    } catch {}
  }

  function pickTextFile(accept, onRead) {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = accept;
    inp.onchange = () => {
      const f = inp.files && inp.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => onRead(String(r.result || ''), f.name);
      r.readAsText(f);
    };
    inp.click();
  }

  function pickImageDataUrl(onRead) {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = () => {
      const f = inp.files && inp.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => onRead(String(r.result || ''), f.name);
      r.readAsDataURL(f);
    };
    inp.click();
  }

  function printHtml(title, bodyHtml, cssExtra = '', toast = null) {
    const full = `<!doctype html><html><head><meta charset="utf-8"><title>${escHtml(title)}</title><style>body{font-family:system-ui,'Segoe UI',Tahoma,sans-serif;color:#111827;line-height:1.65;margin:28px}table{border-collapse:collapse;width:100%;margin:10px 0}th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:start}th{background:#f1f5f9}blockquote{border-inline-start:4px solid #2563eb;padding:6px 12px;margin:10px 0;background:#eff6ff}pre{background:#0f172a;color:#e2e8f0;padding:12px;border-radius:8px;overflow:auto}img{max-width:100%;height:auto}.doc-pb{page-break-after:always;border:0;height:0;margin:0;visibility:hidden}${cssExtra}</style></head><body>${bodyHtml}</body></html>`;
    if (typeof window !== 'undefined' && window.api && typeof window.api.printHtml === 'function') {
      window.api.printHtml(title, full).catch(() => {});
      return;
    }
    try {
      const w = window.open('', '_blank', 'width=900,height=680');
      if (w) {
        w.document.open();
        w.document.write(full);
        w.document.close();
        w.focus();
        setTimeout(() => { try { w.print(); } catch {} }, 180);
      } else if (toast) toast('Print popup blocked');
    } catch { if (toast) toast('Print failed'); }
  }

  function safeHtmlClean(html) {
    // Strip scripts/event handlers for safe rendering of imported or persisted HTML
    const s = String(html || '');
    return s
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
      .replace(/<object[\s\S]*?<\/object>/gi, '')
      .replace(/<embed[^>]*>/gi, '')
      .replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/javascript:/gi, '');
  }

  // =========================================================================
  // Pure Recursive-Descent Spreadsheet Formula Engine (Zero eval / Function)
  // Supports 40+ functions, ranges, cross-sheet refs, strings, errors
  // =========================================================================
  function colName(c) {
    let s = '', n = c + 1;
    while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); }
    return s;
  }

  function refToRC(ref) {
    const m = /^\$?([A-Za-z]{1,3})\$?(\d{1,5})$/.exec(String(ref || '').trim());
    if (!m) return null;
    let c = 0;
    for (const ch of m[1].toUpperCase()) c = c * 26 + (ch.charCodeAt(0) - 64);
    return [parseInt(m[2], 10) - 1, c - 1];
  }

  function isErr(v) { return typeof v === 'string' && /^#(DIV\/0!|REF!|VALUE!|NAME\?|ERR|N\/A)$/.test(v); }
  function toNum(v) {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    if (typeof v === 'boolean') return v ? 1 : 0;
    if (v === '' || v == null) return 0;
    const cleaned = String(v).replace(/[$,%\s]/g, '');
    const n = Number(cleaned);
    return isFinite(n) ? (String(v).trim().endsWith('%') ? n / 100 : n) : NaN;
  }

  function tokenizeFormula(expr) {
    const toks = [];
    let i = 0;
    const n = expr.length;
    while (i < n) {
      const ch = expr[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (ch === '"' || ch === "'") {
        const q = ch; i++;
        let str = '';
        while (i < n) {
          if (expr[i] === q && expr[i + 1] === q) { str += q; i += 2; }
          else if (expr[i] === q) { i++; break; }
          else str += expr[i++];
        }
        toks.push({ t: 'str', v: str });
        continue;
      }
      if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(expr[i + 1] || ''))) {
        let j = i;
        while (j < n && /[0-9.]/.test(expr[j])) j++;
        if (expr[j] === 'e' || expr[j] === 'E') {
          j++;
          if (expr[j] === '+' || expr[j] === '-') j++;
          while (j < n && /[0-9]/.test(expr[j])) j++;
        }
        toks.push({ t: 'num', v: parseFloat(expr.slice(i, j)) });
        i = j;
        continue;
      }
      const two = expr.slice(i, i + 2);
      if (['<=', '>=', '<>', '!=', '=='].includes(two)) {
        toks.push({ t: 'op', v: two === '!=' ? '<>' : (two === '==' ? '=' : two) });
        i += 2;
        continue;
      }
      if ('+-*/^&<>=(),:;'.includes(ch)) {
        toks.push({ t: 'op', v: ch });
        i++;
        continue;
      }
      if (ch === '!') {
        toks.push({ t: 'op', v: '!' });
        i++;
        continue;
      }
      if (/[A-Za-z_$\u00C0-\u024F\u0600-\u06FF]/.test(ch)) {
        let j = i;
        while (j < n && /[A-Za-z0-9_.$\u00C0-\u024F\u0600-\u06FF]/.test(expr[j])) j++;
        const word = expr.slice(i, j);
        i = j;
        if (word.toUpperCase() === 'TRUE') toks.push({ t: 'bool', v: true });
        else if (word.toUpperCase() === 'FALSE') toks.push({ t: 'bool', v: false });
        else toks.push({ t: 'id', v: word });
        continue;
      }
      toks.push({ t: 'op', v: ch });
      i++;
    }
    return toks;
  }

  function matchCriteria(cellVal, crit) {
    if (crit == null || crit === '') return cellVal === '' || cellVal == null;
    const cs = String(crit).trim();
    const opm = /^(<=|>=|<>|!=|=|<|>)(.*)$/.exec(cs);
    if (opm) {
      const op = opm[1], rhs = opm[2].trim();
      const cn = toNum(cellVal), rn = toNum(rhs);
      const numCmp = isFinite(cn) && isFinite(rn) && rhs !== '';
      const a = numCmp ? cn : String(cellVal ?? '').toLowerCase();
      const b = numCmp ? rn : rhs.toLowerCase();
      if (op === '=') return a === b;
      if (op === '<>' || op === '!=') return a !== b;
      if (op === '<') return a < b;
      if (op === '<=') return a <= b;
      if (op === '>') return a > b;
      if (op === '>=') return a >= b;
    }
    if (cs.includes('*') || cs.includes('?')) {
      const re = new RegExp('^' + cs.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i');
      return re.test(String(cellVal ?? ''));
    }
    const cn = toNum(cellVal), rn = toNum(cs);
    if (isFinite(cn) && isFinite(rn) && cellVal !== '' && cs !== '') return cn === rn;
    return String(cellVal ?? '').toLowerCase() === cs.toLowerCase();
  }

  function evalWorkbookCell(sheets, sheetIdx, r, c, seen = new Set()) {
    const sh = sheets[sheetIdx];
    if (!sh) return '#REF!';
    const visitKey = sheetIdx + ':' + r + ',' + c;
    if (seen.has(visitKey)) return '#REF!';
    const raw = String((sh.cells && sh.cells[r + ',' + c]) ?? '');
    if (raw === '') return '';
    if (!raw.startsWith('=')) {
      const trimmed = raw.trim();
      if (trimmed === '') return '';
      if (/^TRUE$/i.test(trimmed)) return true;
      if (/^FALSE$/i.test(trimmed)) return false;
      if (/^-?\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed);
      return raw;
    }
    const nextSeen = new Set(seen);
    nextSeen.add(visitKey);
    const toks = tokenizeFormula(raw.slice(1));
    let pos = 0;
    const peek = (off = 0) => toks[pos + off] || null;
    const next = () => toks[pos++] || null;

    const findSheet = name => {
      const lo = String(name || '').toLowerCase();
      return sheets.findIndex(s => String(s.name || '').toLowerCase() === lo);
    };

    const readCell = (sIdx, rr, cc) => evalWorkbookCell(sheets, sIdx, rr, cc, nextSeen);

    const resolveRangeMatrix = node => {
      if (node && node.__range) {
        const { sIdx, r1, c1, r2, c2 } = node;
        const mat = [];
        for (let ri = Math.min(r1, r2); ri <= Math.max(r1, r2); ri++) {
          const row = [];
          for (let ci = Math.min(c1, c2); ci <= Math.max(c1, c2); ci++) row.push(readCell(sIdx, ri, ci));
          mat.push(row);
        }
        return mat;
      }
      return [[unwrapVal(node)]];
    };

    const flattenVals = nodes => {
      const out = [];
      for (const nd of nodes) {
        if (nd && nd.__range) {
          const { sIdx, r1, c1, r2, c2 } = nd;
          for (let ri = Math.min(r1, r2); ri <= Math.max(r1, r2); ri++)
            for (let ci = Math.min(c1, c2); ci <= Math.max(c1, c2); ci++)
              out.push(readCell(sIdx, ri, ci));
        } else out.push(unwrapVal(nd));
      }
      return out;
    };

    const flattenNums = nodes => flattenVals(nodes).filter(v => v !== '' && v != null && typeof v !== 'boolean' && !isErr(v)).map(toNum).filter(n => isFinite(n));

    const unwrapVal = x => {
      if (x && x.__ref) return readCell(x.sIdx, x.r, x.c);
      if (x && x.__range) return readCell(x.sIdx, x.r1, x.c1);
      return x;
    };

    const callFn = (rawName, argNodes) => {
      const fn = rawName.toUpperCase();
      if (fn === 'IFERROR') {
        const v = unwrapVal(argNodes[0]);
        return isErr(v) ? unwrapVal(argNodes[1] ?? '') : v;
      }
      if (fn === 'IF') {
        const cond = unwrapVal(argNodes[0]);
        if (isErr(cond)) return cond;
        const ok = typeof cond === 'boolean' ? cond : (typeof cond === 'number' ? cond !== 0 : Boolean(cond));
        return unwrapVal(ok ? (argNodes[1] ?? true) : (argNodes[2] ?? false));
      }
      if (fn === 'IFS') {
        for (let k = 0; k + 1 < argNodes.length; k += 2) {
          const cnd = unwrapVal(argNodes[k]);
          if (cnd && !isErr(cnd)) return unwrapVal(argNodes[k + 1]);
        }
        return '#N/A';
      }
      if (fn === 'AND') { const vs = flattenVals(argNodes); return vs.every(v => Boolean(v) && v !== 0 && v !== 'FALSE'); }
      if (fn === 'OR')  { const vs = flattenVals(argNodes); return vs.some(v => Boolean(v) && v !== 0 && v !== 'FALSE'); }
      if (fn === 'NOT') { return !Boolean(unwrapVal(argNodes[0])); }
      if (fn === 'ISBLANK') { const v = unwrapVal(argNodes[0]); return v === '' || v == null; }
      if (fn === 'ISNUMBER') { const v = unwrapVal(argNodes[0]); return typeof v === 'number' && isFinite(v); }
      if (fn === 'SUM') return flattenNums(argNodes).reduce((a, b) => a + b, 0);
      if (fn === 'AVERAGE' || fn === 'AVG') {
        const ns = flattenNums(argNodes);
        return ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : '#DIV/0!';
      }
      if (fn === 'MIN') { const ns = flattenNums(argNodes); return ns.length ? Math.min(...ns) : 0; }
      if (fn === 'MAX') { const ns = flattenNums(argNodes); return ns.length ? Math.max(...ns) : 0; }
      if (fn === 'COUNT') return flattenNums(argNodes).length;
      if (fn === 'COUNTA') return flattenVals(argNodes).filter(v => v !== '' && v != null).length;
      if (fn === 'COUNTBLANK') return flattenVals(argNodes).filter(v => v === '' || v == null).length;
      if (fn === 'PRODUCT') { const ns = flattenNums(argNodes); return ns.length ? ns.reduce((a, b) => a * b, 1) : 0; }
      if (fn === 'MEDIAN') {
        const ns = flattenNums(argNodes).sort((a, b) => a - b);
        if (!ns.length) return '#DIV/0!';
        const m = Math.floor(ns.length / 2);
        return ns.length % 2 ? ns[m] : (ns[m - 1] + ns[m]) / 2;
      }
      if (fn === 'STDEV' || fn === 'STDEV.S') {
        const ns = flattenNums(argNodes);
        if (ns.length < 2) return '#DIV/0!';
        const avg = ns.reduce((a, b) => a + b, 0) / ns.length;
        return Math.sqrt(ns.reduce((a, b) => a + (b - avg) ** 2, 0) / (ns.length - 1));
      }
      if (fn === 'SUMPRODUCT') {
        const mats = argNodes.map(n => flattenVals([n]).map(toNum));
        if (!mats.length) return 0;
        const len = mats[0].length;
        let tot = 0;
        for (let k = 0; k < len; k++) {
          let p = 1;
          for (const m of mats) p *= isFinite(m[k]) ? m[k] : 0;
          tot += p;
        }
        return tot;
      }
      if (fn === 'COUNTIF') {
        const vals = flattenVals([argNodes[0]]);
        const crit = unwrapVal(argNodes[1]);
        return vals.filter(v => matchCriteria(v, crit)).length;
      }
      if (fn === 'SUMIF') {
        const vals = flattenVals([argNodes[0]]);
        const crit = unwrapVal(argNodes[1]);
        const sVals = argNodes[2] ? flattenVals([argNodes[2]]) : vals;
        let sum = 0;
        for (let k = 0; k < vals.length; k++) {
          if (matchCriteria(vals[k], crit)) {
            const n = toNum(sVals[k]);
            if (isFinite(n)) sum += n;
          }
        }
        return sum;
      }
      if (fn === 'AVERAGEIF') {
        const vals = flattenVals([argNodes[0]]);
        const crit = unwrapVal(argNodes[1]);
        const sVals = argNodes[2] ? flattenVals([argNodes[2]]) : vals;
        const hit = [];
        for (let k = 0; k < vals.length; k++) {
          if (matchCriteria(vals[k], crit)) {
            const n = toNum(sVals[k]);
            if (isFinite(n)) hit.push(n);
          }
        }
        return hit.length ? hit.reduce((a, b) => a + b, 0) / hit.length : '#DIV/0!';
      }
      if (fn === 'ABS') return Math.abs(toNum(unwrapVal(argNodes[0])));
      if (fn === 'INT') return Math.floor(toNum(unwrapVal(argNodes[0])));
      if (fn === 'SQRT') { const v = toNum(unwrapVal(argNodes[0])); return v < 0 ? '#VALUE!' : Math.sqrt(v); }
      if (fn === 'POWER') return Math.pow(toNum(unwrapVal(argNodes[0])), toNum(unwrapVal(argNodes[1] ?? 1)));
      if (fn === 'MOD') { const d = toNum(unwrapVal(argNodes[1])); return d === 0 ? '#DIV/0!' : toNum(unwrapVal(argNodes[0])) % d; }
      if (fn === 'ROUND') { const p = Math.pow(10, toNum(unwrapVal(argNodes[1] ?? 0))); return Math.round(toNum(unwrapVal(argNodes[0])) * p) / p; }
      if (fn === 'ROUNDUP') { const p = Math.pow(10, toNum(unwrapVal(argNodes[1] ?? 0))); const x = toNum(unwrapVal(argNodes[0])); return (x >= 0 ? Math.ceil(x * p) : Math.floor(x * p)) / p; }
      if (fn === 'ROUNDDOWN') { const p = Math.pow(10, toNum(unwrapVal(argNodes[1] ?? 0))); return Math.trunc(toNum(unwrapVal(argNodes[0])) * p) / p; }
      if (fn === 'PI') return Math.PI;
      if (fn === 'RAND') return Math.round(Math.random() * 10000) / 10000;
      if (fn === 'RANK') {
        const target = toNum(unwrapVal(argNodes[0]));
        const list = flattenNums([argNodes[1]]).sort((a, b) => unwrapVal(argNodes[2]) ? a - b : b - a);
        const ix = list.indexOf(target);
        return ix >= 0 ? ix + 1 : '#N/A';
      }
      if (fn === 'LEN') return String(unwrapVal(argNodes[0]) ?? '').length;
      if (fn === 'UPPER') return String(unwrapVal(argNodes[0]) ?? '').toUpperCase();
      if (fn === 'LOWER') return String(unwrapVal(argNodes[0]) ?? '').toLowerCase();
      if (fn === 'PROPER') return String(unwrapVal(argNodes[0]) ?? '').replace(/\w\S*/g, w => w[0].toUpperCase() + w.slice(1).toLowerCase());
      if (fn === 'TRIM') return String(unwrapVal(argNodes[0]) ?? '').trim().replace(/\s+/g, ' ');
      if (fn === 'LEFT') { const s = String(unwrapVal(argNodes[0]) ?? ''); return s.slice(0, Math.max(0, toNum(unwrapVal(argNodes[1] ?? 1)))); }
      if (fn === 'RIGHT') { const s = String(unwrapVal(argNodes[0]) ?? ''); const k = Math.max(0, toNum(unwrapVal(argNodes[1] ?? 1))); return k ? s.slice(-k) : ''; }
      if (fn === 'MID') { const s = String(unwrapVal(argNodes[0]) ?? ''); const st = Math.max(0, toNum(unwrapVal(argNodes[1] ?? 1)) - 1); return s.slice(st, st + Math.max(0, toNum(unwrapVal(argNodes[2] ?? s.length)))); }
      if (fn === 'CONCAT' || fn === 'CONCATENATE') return flattenVals(argNodes).map(x => String(x ?? '')).join('');
      if (fn === 'SUBSTITUTE') {
        const s = String(unwrapVal(argNodes[0]) ?? ''), oldS = String(unwrapVal(argNodes[1]) ?? ''), newS = String(unwrapVal(argNodes[2]) ?? '');
        return oldS ? s.split(oldS).join(newS) : s;
      }
      if (fn === 'TODAY') { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
      if (fn === 'NOW') { const d = new Date(); return d.toISOString().slice(0, 16).replace('T', ' '); }
      if (fn === 'YEAR') { const d = new Date(unwrapVal(argNodes[0])); return isNaN(d) ? '#VALUE!' : d.getFullYear(); }
      if (fn === 'MONTH') { const d = new Date(unwrapVal(argNodes[0])); return isNaN(d) ? '#VALUE!' : d.getMonth() + 1; }
      if (fn === 'DAY') { const d = new Date(unwrapVal(argNodes[0])); return isNaN(d) ? '#VALUE!' : d.getDate(); }
      if (fn === 'VLOOKUP') {
        const needle = unwrapVal(argNodes[0]);
        const mat = resolveRangeMatrix(argNodes[1]);
        const colIdx = Math.round(toNum(unwrapVal(argNodes[2]))) - 1;
        const approx = argNodes[3] != null ? Boolean(unwrapVal(argNodes[3])) : false;
        if (colIdx < 0 || !mat.length || colIdx >= mat[0].length) return '#REF!';
        if (!approx) {
          for (const row of mat) {
            if (String(row[0] ?? '').toLowerCase() === String(needle ?? '').toLowerCase()) return row[colIdx];
          }
          return '#N/A';
        }
        let best = null;
        for (const row of mat) {
          if (toNum(row[0]) <= toNum(needle)) best = row[colIdx];
        }
        return best == null ? '#N/A' : best;
      }
      if (fn === 'HLOOKUP') {
        const needle = unwrapVal(argNodes[0]);
        const mat = resolveRangeMatrix(argNodes[1]);
        const rowIdx = Math.round(toNum(unwrapVal(argNodes[2]))) - 1;
        if (rowIdx < 0 || rowIdx >= mat.length || !mat.length) return '#REF!';
        const ci = mat[0].findIndex(v => String(v ?? '').toLowerCase() === String(needle ?? '').toLowerCase());
        return ci >= 0 ? mat[rowIdx][ci] : '#N/A';
      }
      if (fn === 'INDEX') {
        const mat = resolveRangeMatrix(argNodes[0]);
        const ri = Math.round(toNum(unwrapVal(argNodes[1] ?? 1))) - 1;
        const ci = argNodes[2] != null ? Math.round(toNum(unwrapVal(argNodes[2]))) - 1 : 0;
        return (mat[ri] && mat[ri][ci] !== undefined) ? mat[ri][ci] : '#REF!';
      }
      if (fn === 'MATCH') {
        const needle = unwrapVal(argNodes[0]);
        const vals = flattenVals([argNodes[1]]);
        const idx = vals.findIndex(v => String(v ?? '').toLowerCase() === String(needle ?? '').toLowerCase());
        return idx >= 0 ? idx + 1 : '#N/A';
      }
      return '#NAME?';
    };

    const parsePrimary = () => {
      const tk = peek();
      if (!tk) return '';
      if (tk.t === 'num' || tk.t === 'str' || tk.t === 'bool') { next(); return tk.v; }
      if (tk.t === 'op' && tk.v === '(') {
        next();
        const v = parseCmp();
        if (peek() && peek().v === ')') next();
        return v;
      }
      if (tk.t === 'id') {
        next();
        // Function call
        if (peek() && peek().v === '(') {
          next();
          const args = [];
          while (peek() && peek().v !== ')') {
            args.push(parseCmp());
            if (peek() && (peek().v === ',' || peek().v === ';')) next();
            else break;
          }
          if (peek() && peek().v === ')') next();
          return callFn(tk.v, args);
        }
        // Cross-sheet reference Sheet2!A1 or Sheet2!A1:B5
        let targetSheet = sheetIdx;
        let refTok = tk.v;
        if (peek() && peek().v === '!') {
          next();
          const si = findSheet(tk.v);
          if (si < 0) return '#REF!';
          targetSheet = si;
          const rTk = next();
          if (!rTk) return '#REF!';
          refTok = rTk.v;
        }
        const rc1 = refToRC(refTok);
        if (!rc1) return '#NAME?';
        if (peek() && peek().v === ':') {
          next();
          const r2Tk = next();
          const rc2 = r2Tk ? refToRC(r2Tk.v) : null;
          if (!rc2) return '#REF!';
          return { __range: true, sIdx: targetSheet, r1: rc1[0], c1: rc1[1], r2: rc2[0], c2: rc2[1] };
        }
        return { __ref: true, sIdx: targetSheet, r: rc1[0], c: rc1[1] };
      }
      next();
      return '#ERR';
    };

    const parseUnary = () => {
      if (peek() && peek().t === 'op' && (peek().v === '-' || peek().v === '+')) {
        const op = next().v;
        const v = unwrapVal(parseUnary());
        if (isErr(v)) return v;
        const n = toNum(v);
        return isNaN(n) ? '#VALUE!' : (op === '-' ? -n : n);
      }
      return parsePrimary();
    };

    const parsePow = () => {
      let left = parseUnary();
      while (peek() && peek().v === '^') {
        next();
        const lv = unwrapVal(left), rv = unwrapVal(parseUnary());
        if (isErr(lv)) return lv; if (isErr(rv)) return rv;
        left = Math.pow(toNum(lv), toNum(rv));
      }
      return left;
    };

    const parseMul = () => {
      let left = parsePow();
      while (peek() && (peek().v === '*' || peek().v === '/')) {
        const op = next().v;
        const lv = unwrapVal(left), rv = unwrapVal(parsePow());
        if (isErr(lv)) return lv; if (isErr(rv)) return rv;
        const a = toNum(lv), b = toNum(rv);
        if (isNaN(a) || isNaN(b)) return '#VALUE!';
        if (op === '/' && b === 0) return '#DIV/0!';
        left = op === '*' ? a * b : a / b;
      }
      return left;
    };

    const parseAdd = () => {
      let left = parseMul();
      while (peek() && (peek().v === '+' || peek().v === '-' || peek().v === '&')) {
        const op = next().v;
        const lv = unwrapVal(left), rv = unwrapVal(parseMul());
        if (isErr(lv)) return lv; if (isErr(rv)) return rv;
        if (op === '&') { left = String(lv ?? '') + String(rv ?? ''); continue; }
        const a = toNum(lv), b = toNum(rv);
        if (isNaN(a) || isNaN(b)) return '#VALUE!';
        left = op === '+' ? a + b : a - b;
      }
      return left;
    };

    const parseCmp = () => {
      let left = parseAdd();
      while (peek() && ['=', '<>', '<', '<=', '>', '>='].includes(peek().v)) {
        const op = next().v;
        const lv = unwrapVal(left), rv = unwrapVal(parseAdd());
        if (isErr(lv)) return lv; if (isErr(rv)) return rv;
        const ln = toNum(lv), rn = toNum(rv);
        const bothNum = typeof lv !== 'string' && typeof rv !== 'string' && isFinite(ln) && isFinite(rn);
        const a = bothNum ? ln : String(lv ?? '').toLowerCase();
        const b = bothNum ? rn : String(rv ?? '').toLowerCase();
        if (op === '=') left = a === b;
        else if (op === '<>') left = a !== b;
        else if (op === '<') left = a < b;
        else if (op === '<=') left = a <= b;
        else if (op === '>') left = a > b;
        else if (op === '>=') left = a >= b;
      }
      return left;
    };

    try {
      const res = unwrapVal(parseCmp());
      if (typeof res === 'number') return isFinite(res) ? Math.round(res * 1e9) / 1e9 : '#ERR';
      return res;
    } catch { return '#ERR'; }
  }

  // =========================================================================
  // Localized UI Strings
  // =========================================================================
  const L = {
    en: {
      home: 'Home', insert: 'Insert', layout: 'Layout', review: 'Review', view: 'View',
      formulas: 'Formulas', data: 'Data', design: 'Design', transitions: 'Transitions',
      slideshow: 'Slide Show', create: 'Create', queries: 'Queries', reports: 'Reports', relations: 'Relations',
      saved: 'Saved', words: 'Words', chars: 'Chars', paras: 'Paragraphs', pages: 'Pages',
      new_doc: 'New Doc', open: 'Open', print_pdf: 'Print / PDF',
      find: 'Find', replace: 'Replace', replace_all: 'Replace All', next: 'Next', prev: 'Prev',
      new_sheet: '+ Sheet', add_row: '+ Row', add_col: '+ Col', del_row: 'Del Row', del_col: 'Del Col',
      imp_csv: 'Import CSV', exp_csv: 'Export CSV', exp_xls: 'Export .xls', chart: 'Chart', autosum: 'AutoSum',
      sort_az: 'Sort A→Z', sort_za: 'Sort Z→A', dedupe: 'Remove Dupes', freeze_r: 'Freeze Row', freeze_c: 'Freeze Col',
      merge: 'Merge / Unmerge', show_fx: 'Show Formulas', gridlines: 'Gridlines',
      new_slide: '+ Slide', dup_slide: 'Duplicate', del_slide: 'Delete', present: '▶ Present', from_cur: 'From Current',
      exp_deck: 'Export HTML', notes: 'Speaker Notes', laser: 'Laser', presenter: 'Presenter View', exit: 'Exit',
      new_tbl: '+ Table', new_rec: '+ Record', add_field: '+ Field', tbl_view: 'Datasheet', form_view: 'Form',
      design_view: 'Design', run_query: 'Run Query', save_query: 'Save Query', save_report: 'Save Report',
      add_rel: '+ Relation', search: 'Search…', del: 'Delete', empty: 'No records yet',
      tables: 'Tables', saved_q: 'Queries', saved_r: 'Reports', exp_sql: 'Export SQL', exp_json: 'Export JSON', imp_json: 'Import JSON',
      esdoc_kicker: 'ESMAIRO Docs Studio', essheet_kicker: 'ESMAIRO Sheets Studio',
      esslide_kicker: 'ESMAIRO Slides Studio', esbase_kicker: 'ESMAIRO VaultDB Studio'
    },
    fa: {
      home: 'صفحه اصلی', insert: 'درج', layout: 'صفحه‌آرایی', review: 'بازبینی', view: 'نمایش',
      formulas: 'فرمول‌ها', data: 'داده‌ها', design: 'طراحی', transitions: 'انیمیشن اسلاید',
      slideshow: 'نمایش ارائه', create: 'ایجاد', queries: 'کوئری‌ها', reports: 'گزارش‌ها', relations: 'روابط',
      saved: 'ذخیره شد', words: 'کلمه', chars: 'کاراکتر', paras: 'پاراگراف', pages: 'صفحه',
      new_doc: 'سند جدید', open: 'باز کردن', print_pdf: 'چاپ / PDF',
      find: 'جستجو', replace: 'جایگزینی', replace_all: 'جایگزینی همه', next: 'بعدی', prev: 'قبلی',
      new_sheet: '+ برگه', add_row: '+ سطر', add_col: '+ ستون', del_row: 'حذف سطر', del_col: 'حذف ستون',
      imp_csv: 'ورود CSV', exp_csv: 'خروجی CSV', exp_xls: 'خروجی Excel', chart: 'نمودار', autosum: 'جمع خودکار',
      sort_az: 'مرتب‌سازی صعودی', sort_za: 'مرتب‌سازی نزولی', dedupe: 'حذف تکراری‌ها', freeze_r: 'ثابت سطر بالا', freeze_c: 'ثابت ستون اول',
      merge: 'ادغام سلول', show_fx: 'نمایش فرمول‌ها', gridlines: 'خطوط جدول',
      new_slide: '+ اسلاید', dup_slide: 'کپی', del_slide: 'حذف', present: '▶ شروع ارائه', from_cur: 'از این اسلاید',
      exp_deck: 'خروجی HTML', notes: 'یادداشت ارائه‌دهنده', laser: 'لیزر', presenter: 'نمای ارائه‌دهنده', exit: 'خروج',
      new_tbl: '+ جدول', new_rec: '+ رکورد', add_field: '+ فیلد', tbl_view: 'دیتاشیت', form_view: 'فرم',
      design_view: 'طراحی', run_query: 'اجرای کوئری', save_query: 'ذخیره کوئری', save_report: 'ذخیره گزارش',
      add_rel: '+ رابطه', search: 'جستجو…', del: 'حذف', empty: 'هنوز رکوردی ثبت نشده',
      tables: 'جداول', saved_q: 'کوئری‌ها', saved_r: 'گزارش‌ها', exp_sql: 'خروجی SQL', exp_json: 'خروجی JSON', imp_json: 'ورود JSON',
      esdoc_kicker: 'استودیو اسناد ESMAIRO Docs', essheet_kicker: 'استودیو صفحه‌گسترده ESMAIRO Sheets',
      esslide_kicker: 'استودیو ارائه ESMAIRO Slides', esbase_kicker: 'استودیو پایگاه‌داده ESMAIRO VaultDB'
    },
    ar: {
      home: 'الرئيسية', insert: 'إدراج', layout: 'تخطيط', review: 'مراجعة', view: 'عرض',
      formulas: 'الصيغ', data: 'البيانات', design: 'تصميم', transitions: 'الانتقالات',
      slideshow: 'عرض الشرائح', create: 'إنشاء', queries: 'الاستعلامات', reports: 'التقارير', relations: 'العلاقات',
      saved: 'محفوظ', words: 'كلمات', chars: 'أحرف', paras: 'فقرات', pages: 'صفحات',
      new_doc: 'مستند جديد', open: 'فتح', print_pdf: 'طباعة / PDF',
      find: 'بحث', replace: 'استبدال', replace_all: 'استبدال الكل', next: 'التالي', prev: 'السابق',
      new_sheet: '+ ورقة', add_row: '+ صف', add_col: '+ عمود', del_row: 'حذف صف', del_col: 'حذف عمود',
      imp_csv: 'استيراد CSV', exp_csv: 'تصدير CSV', exp_xls: 'تصدير Excel', chart: 'مخطط', autosum: 'جمع تلقائي',
      sort_az: 'فرز تصاعدي', sort_za: 'فرز تنازلي', dedupe: 'إزالة التكرار', freeze_r: 'تجميد الصف', freeze_c: 'تجميد العمود',
      merge: 'دمج الخلايا', show_fx: 'إظهار الصيغ', gridlines: 'خطوط الشبكة',
      new_slide: '+ شريحة', dup_slide: 'تكرار', del_slide: 'حذف', present: '▶ عرض', from_cur: 'من الحالية',
      exp_deck: 'تصدير HTML', notes: 'ملاحظات المتحدث', laser: 'ليزر', presenter: 'عرض المتحدث', exit: 'خروج',
      new_tbl: '+ جدول', new_rec: '+ سجل', add_field: '+ حقل', tbl_view: 'ورقة بيانات', form_view: 'نموذج',
      design_view: 'تصميم', run_query: 'تشغيل', save_query: 'حفظ الاستعلام', save_report: 'حفظ التقرير',
      add_rel: '+ علاقة', search: 'بحث…', del: 'حذف', empty: 'لا توجد سجلات بعد',
      tables: 'الجداول', saved_q: 'الاستعلامات', saved_r: 'التقارير', exp_sql: 'تصدير SQL', exp_json: 'تصدير JSON', imp_json: 'استيراد JSON',
      esdoc_kicker: 'استوديو المستندات ESMAIRO Docs', essheet_kicker: 'استوديو الجداول ESMAIRO Sheets',
      esslide_kicker: 'استوديو العروض ESMAIRO Slides', esbase_kicker: 'استوديو قواعد البيانات ESMAIRO VaultDB'
    }
  };
  const tr = (lang, k) => (L[lang] && L[lang][k]) || L.en[k] || k;

  function makeRibbon(h, tabs, activeId, onSwitch) {
    const history = [];
    _back = () => { const prev = history.pop(); if (!prev) return false; activeId = prev; if (onSwitch) onSwitch(prev); draw(); return true; };
    const tabBar = h('div', { class: 'off-rtabs' });
    const panel = h('div', { class: 'off-rpanel' });
    const draw = () => {
      tabBar.replaceChildren(...tabs.map(tb =>
        h('button', {
          type: 'button',
          class: 'off-rtab' + (tb.id === activeId ? ' on' : ''),
          onclick: () => { if (tb.id !== activeId) history.push(activeId); activeId = tb.id; if (onSwitch) onSwitch(tb.id); draw(); }
        }, tb.label)
      ));
      const cur = tabs.find(tb => tb.id === activeId) || tabs[0];
      panel.replaceChildren(...(cur ? cur.groups() : []));
    };
    draw();
    return { el: h('div', { class: 'off-ribbon' }, tabBar, panel), refresh: draw, setTab: id => { activeId = id; draw(); } };
  }

  const rBtn = (h, lbl, title, fn, cls = '') => h('button', { type: 'button', class: 'off-rbtn ' + cls, title: title || lbl, onclick: fn }, lbl);
  const rGrp = (h, ...items) => h('div', { class: 'off-rgrp' }, items.filter(Boolean));

  // =========================================================================
  // 1) ESMAIRO Docs (esdoc) — Full Word-Grade Studio
  // =========================================================================
  function renderDocs(ctx) {
    const { h, toast, lang, locDigits = x => String(x) } = ctx;
    const t = k => tr(lang, k);
    const defaultDoc = () => ({
      id: uid('d'), name: 'Untitled Document',
      html: '<h1>ESMAIRO Docs</h1><p>Full-featured offline document studio. Use the Ribbon above for formatting, tables, page layout, columns, headers, footers, Find &amp; Replace, Print/PDF, and multi-format export.</p>',
      header: '', footer: 'ESMAIRO Docs',
      pageSize: 'a4', orient: 'port', margin: 'normal', paper: 'light', cols: 1, zoom: 100, updated: Date.now()
    });
    let docs = LS.get('docs', [defaultDoc()]);
    if (!Array.isArray(docs) || !docs.length) docs = [defaultDoc()];
    let curId = LS.get('docs_cur', docs[0].id);
    if (!docs.some(d => d.id === curId)) curId = docs[0].id;
    let showSide = true, showFind = false, rTab = 'home';

    const cur = () => docs.find(d => d.id === curId) || docs[0];
    const persist = () => { LS.set('docs', docs); LS.set('docs_cur', curId); };

    const titleIn = h('input', { class: 'off-title-in', value: cur().name, oninput: e => { cur().name = e.target.value; cur().updated = Date.now(); persist(); paintSide(); } });
    const hdrIn = h('input', { class: 'doc-hf', placeholder: 'Header…', value: cur().header || '', oninput: e => { cur().header = e.target.value; persist(); } });
    const ftrIn = h('input', { class: 'doc-hf foot', placeholder: 'Footer…', value: cur().footer || '', oninput: e => { cur().footer = e.target.value; persist(); } });
    const editor = h('div', { class: 'doc-editor', contenteditable: 'true', dir: 'auto' });
    editor.innerHTML = safeHtmlClean(cur().html || '');
    const sheet = h('div', { class: 'doc-sheet' }, hdrIn, editor, ftrIn);
    const sheetWrap = h('div', { class: 'doc-sheet-wrap' }, sheet);
    const rulerTicks = h('div', { class: 'doc-ruler', dir: 'ltr' },
      Array.from({ length: 16 }, (_, i) => h('span', { class: 'doc-rtick' }, String(i + 1)))
    );
    const desk = h('div', { class: 'doc-desk' }, rulerTicks, sheetWrap);
    const side = h('aside', { class: 'off-nav' });
    const findHost = h('div', {});
    const statusLeft = h('span', {});
    const statusRight = h('span', { class: 'off-pill-ok' }, '✓ ' + t('saved'));
    const ws = h('div', { class: 'off-ws' }, side, desk);

    const applyPageLook = () => {
      const d = cur();
      sheet.className = `doc-sheet sz-${d.pageSize || 'a4'} m-${d.margin || 'normal'} paper-${d.paper || 'light'}${d.orient === 'land' ? ' land' : ''}`;
      editor.className = `doc-editor${d.cols > 1 ? ' cols-' + d.cols : ''}`;
      const z = clamp(Number(d.zoom) || 100, 50, 200);
      sheetWrap.style.transform = z === 100 ? '' : `scale(${z / 100})`;
    };

    const updStats = () => {
      const txt = (editor.innerText || '').trim();
      const words = txt ? txt.split(/\s+/).length : 0;
      const paras = (editor.innerText || '').split(/\n+/).filter(x => x.trim()).length;
      const pages = Math.max(1, Math.ceil(words / 400));
      const readMin = Math.max(1, Math.round(words / 200));
      statusLeft.textContent = `${t('pages')}: ${locDigits(pages)} · ${t('words')}: ${locDigits(words)} · ${t('chars')}: ${locDigits(txt.length)} · ${t('paras')}: ${locDigits(paras)} · ~${locDigits(readMin)}m`;
    };

    const saveDoc = () => { cur().html = editor.innerHTML; cur().updated = Date.now(); persist(); updStats(); paintOutline(); };
    editor.addEventListener('input', saveDoc);

    const exec = (cmd, val = null) => {
      editor.focus();
      try { document.execCommand(cmd, false, val); } catch {}
      saveDoc();
    };

    const getSelTableCell = () => {
      const sel = window.getSelection();
      if (!sel || !sel.anchorNode) return null;
      const el = sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement;
      return el ? el.closest('td,th') : null;
    };

    const tableOp = op => {
      const cell = getSelTableCell();
      if (!cell) { toast('Click inside a table cell first'); return; }
      const row = cell.parentElement;
      const tbl = cell.closest('table');
      const ci = cell.cellIndex;
      if (op === 'addRow') {
        const nr = row.cloneNode(true);
        Array.from(nr.cells).forEach(c => { c.innerHTML = '&nbsp;'; });
        row.after(nr);
      } else if (op === 'delRow') {
        if (tbl.rows.length > 1) row.remove(); else tbl.remove();
      } else if (op === 'addCol') {
        Array.from(tbl.rows).forEach(r => {
          const nc = document.createElement(r.cells[0] && r.cells[0].tagName === 'TH' ? 'th' : 'td');
          nc.innerHTML = '&nbsp;';
          if (r.cells[ci]) r.cells[ci].after(nc); else r.appendChild(nc);
        });
      } else if (op === 'delCol') {
        if (row.cells.length > 1) Array.from(tbl.rows).forEach(r => { if (r.cells[ci]) r.cells[ci].remove(); });
        else tbl.remove();
      }
      saveDoc();
    };

    const transformCase = mode => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) return;
      const s = sel.toString();
      const out = mode === 'upper' ? s.toUpperCase() : mode === 'lower' ? s.toLowerCase() : s.replace(/\w\S*/g, w => w[0].toUpperCase() + w.slice(1).toLowerCase());
      exec('insertText', out);
    };

    const openDoc = id => {
      curId = id;
      const d = cur();
      titleIn.value = d.name || '';
      hdrIn.value = d.header || '';
      ftrIn.value = d.footer || '';
      editor.innerHTML = safeHtmlClean(d.html || '');
      persist(); applyPageLook(); paintSide(); updStats();
    };

    const outlineHost = h('div', {});
    const paintOutline = () => {
      const hs = Array.from(editor.querySelectorAll('h1,h2,h3'));
      if (!hs.length) { outlineHost.replaceChildren(h('div', { class: 'off-outline-item' }, '—')); return; }
      outlineHost.replaceChildren(...hs.map(el =>
        h('div', {
          class: 'off-outline-item ' + el.tagName.toLowerCase(),
          onclick: () => el.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }, (el.textContent || '').trim() || el.tagName)
      ));
    };

    const paintSide = () => {
      ws.classList.toggle('no-side', !showSide);
      side.style.display = showSide ? '' : 'none';
      if (!showSide) return;
      side.replaceChildren(
        h('div', { class: 'off-nav-sec' }, 'Documents'),
        ...docs.map(d =>
          h('div', { class: 'off-nav-item' + (d.id === curId ? ' on' : ''), onclick: () => openDoc(d.id) },
            h('span', {}, d.name || 'Untitled'),
            docs.length > 1 ? h('button', {
              class: 'off-xbtn',
              onclick: e => { e.stopPropagation(); docs = docs.filter(x => x.id !== d.id); if (curId === d.id) openDoc(docs[0].id); else { persist(); paintSide(); } }
            }, '✕') : null
          )
        ),
        h('div', { class: 'off-nav-sec', style: 'margin-top:8px' }, 'Outline'),
        outlineHost
      );
      paintOutline();
    };

    const paintFind = () => {
      if (!showFind) { findHost.replaceChildren(); return; }
      const fq = h('input', { placeholder: t('find') + '…' });
      const rq = h('input', { placeholder: t('replace') + '…' });
      const info = h('span', { class: 'off-rlbl' });
      const doFind = () => {
        const needle = fq.value; if (!needle) return;
        try { window.find(needle, false, false, true); } catch {}
        const cnt = (editor.innerText || '').split(needle).length - 1;
        info.textContent = `${locDigits(Math.max(0, cnt))} matches`;
      };
      const doReplace = all => {
        const needle = fq.value; if (!needle) return;
        const rep = rq.value;
        const re = new RegExp(needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), all ? 'g' : '');
        const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
        let n, changed = 0;
        while ((n = walker.nextNode())) {
          if (n.nodeValue && n.nodeValue.includes(needle)) {
            const nv = n.nodeValue.replace(re, rep);
            if (nv !== n.nodeValue) { n.nodeValue = nv; changed++; if (!all) break; }
          }
        }
        saveDoc(); info.textContent = `Replaced: ${locDigits(changed)}`;
      };
      findHost.replaceChildren(h('div', { class: 'off-findbar' },
        fq, rq,
        rBtn(h, t('next'), '', doFind),
        rBtn(h, t('replace'), '', () => doReplace(false)),
        rBtn(h, t('replace_all'), '', () => doReplace(true)),
        info,
        rBtn(h, '✕', 'Close', () => { showFind = false; paintFind(); })
      ));
      setTimeout(() => fq.focus(), 0);
    };

    const toMarkdown = () => {
      let s = editor.innerHTML;
      s = s.replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, '\n# $1\n\n')
           .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, '\n## $1\n\n')
           .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, '\n### $1\n\n')
           .replace(/<(b|strong)[^>]*>([\s\S]*?)<\/\1>/gi, '**$2**')
           .replace(/<(i|em)[^>]*>([\s\S]*?)<\/\1>/gi, '*$2*')
           .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '- $1\n')
           .replace(/<br\s*\/?>/gi, '\n')
           .replace(/<\/p>/gi, '\n\n')
           .replace(/<[^>]+>/g, '');
      return s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').trim();
    };

    const fullHtml = () => {
      const d = cur();
      const body = `${d.header ? `<div style="border-bottom:1px solid #cbd5e1;font-size:12px;color:#64748b;padding-bottom:6px;margin-bottom:18px">${escHtml(d.header)}</div>` : ''}${d.html}${d.footer ? `<div style="border-top:1px solid #cbd5e1;font-size:12px;color:#64748b;padding-top:6px;margin-top:24px">${escHtml(d.footer)}</div>` : ''}`;
      return body;
    };

    const ribbon = makeRibbon(h, [
      {
        id: 'home', label: t('home'),
        groups: () => [
          rGrp(h, rBtn(h, '↶', 'Undo', () => exec('undo')), rBtn(h, '↷', 'Redo', () => exec('redo'))),
          rGrp(h,
            h('select', { class: 'off-rsel', title: 'Style', onchange: e => exec('formatBlock', e.target.value) },
              [['P', 'Normal'], ['H1', 'Heading 1'], ['H2', 'Heading 2'], ['H3', 'Heading 3'], ['BLOCKQUOTE', 'Quote'], ['PRE', 'Code']].map(([v, l]) => h('option', { value: v }, l))
            ),
            h('select', { class: 'off-rsel', title: 'Font', onchange: e => exec('fontName', e.target.value) },
              ['Estedad', 'Segoe UI', 'Arial', 'Georgia', 'Times New Roman', 'Tahoma', 'Verdana', 'Courier New', 'Consolas'].map(f => h('option', { value: f }, f))
            ),
            h('select', { class: 'off-rsel', title: 'Size', onchange: e => exec('fontSize', e.target.value) },
              [['1', '10pt'], ['2', '12pt'], ['3', '14pt'], ['4', '16pt'], ['5', '20pt'], ['6', '28pt'], ['7', '36pt']].map(([v, l]) => h('option', { value: v, selected: v === '3' }, l))
            )
          ),
          rGrp(h,
            rBtn(h, 'B', 'Bold', () => exec('bold'), 'b'),
            rBtn(h, 'I', 'Italic', () => exec('italic'), 'i'),
            rBtn(h, 'U', 'Underline', () => exec('underline'), 'u'),
            rBtn(h, 'S', 'Strikethrough', () => exec('strikeThrough'), 's'),
            rBtn(h, 'x₂', 'Subscript', () => exec('subscript')),
            rBtn(h, 'x²', 'Superscript', () => exec('superscript')),
            rBtn(h, 'AA', 'UPPERCASE', () => transformCase('upper')),
            rBtn(h, 'aa', 'lowercase', () => transformCase('lower')),
            rBtn(h, '⌫', 'Clear Formatting', () => exec('removeFormat')),
            h('input', { type: 'color', class: 'off-rcol', title: 'Font Color', value: '#2563eb', oninput: e => exec('foreColor', e.target.value) }),
            h('input', { type: 'color', class: 'off-rcol', title: 'Highlight', value: '#fef08a', oninput: e => exec('hiliteColor', e.target.value) })
          ),
          rGrp(h,
            rBtn(h, '≡L', 'Align Left', () => exec('justifyLeft')),
            rBtn(h, '≡C', 'Center', () => exec('justifyCenter')),
            rBtn(h, '≡R', 'Align Right', () => exec('justifyRight')),
            rBtn(h, '≡J', 'Justify', () => exec('justifyFull')),
            rBtn(h, '• List', 'Bullets', () => exec('insertUnorderedList')),
            rBtn(h, '1. List', 'Numbering', () => exec('insertOrderedList')),
            rBtn(h, '⇥', 'Indent', () => exec('indent')),
            rBtn(h, '⇤', 'Outdent', () => exec('outdent')),
            rBtn(h, '¶→', 'LTR', () => { editor.dir = 'ltr'; }),
            rBtn(h, '¶←', 'RTL', () => { editor.dir = 'rtl'; })
          )
        ]
      },
      {
        id: 'insert', label: t('insert'),
        groups: () => [
          rGrp(h,
            rBtn(h, '⊞ Table', 'Insert 3×3 Table', () => exec('insertHTML', '<table><thead><tr><th>Column 1</th><th>Column 2</th><th>Column 3</th></tr></thead><tbody><tr><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr><tr><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr></tbody></table><p></p>')),
            rBtn(h, '+ Row', 'Add Table Row', () => tableOp('addRow')),
            rBtn(h, '− Row', 'Delete Table Row', () => tableOp('delRow')),
            rBtn(h, '+ Col', 'Add Table Column', () => tableOp('addCol')),
            rBtn(h, '− Col', 'Delete Table Column', () => tableOp('delCol'))
          ),
          rGrp(h,
            rBtn(h, '🖼 Image File', 'Upload Image', () => pickImageDataUrl(u => exec('insertImage', u))),
            rBtn(h, '🖼 URL', 'Image URL', () => { const u = prompt('Image URL:', 'https://'); if (u) exec('insertImage', u); }),
            rBtn(h, '🔗 Link', 'Insert Link', () => { const u = prompt('Link URL:', 'https://'); if (u) exec('createLink', u); })
          ),
          rGrp(h,
            rBtn(h, '💬 Callout', 'Callout Box', () => exec('insertHTML', '<div class="doc-callout"><b>Note:</b> Write important details here.</div><p></p>')),
            rBtn(h, '</> Code', 'Code Block', () => exec('insertHTML', '<pre>// code block</pre><p></p>')),
            rBtn(h, '― Divider', 'Horizontal Rule', () => exec('insertHorizontalRule')),
            rBtn(h, '⤓ Page Break', 'Insert Page Break', () => exec('insertHTML', '<div class="doc-pb">— Page Break —</div><p></p>')),
            rBtn(h, '🕒 Date', 'Insert Date/Time', () => exec('insertText', new Date().toLocaleString()))
          ),
          rGrp(h, ...['©', '®', '™', '±', '×', '÷', '≤', '≥', '≠', '→', '—'].map(sym => rBtn(h, sym, sym, () => exec('insertText', sym))))
        ]
      },
      {
        id: 'layout', label: t('layout'),
        groups: () => [
          rGrp(h,
            h('span', { class: 'off-rlbl' }, 'Size'),
            h('select', { class: 'off-rsel', onchange: e => { cur().pageSize = e.target.value; persist(); applyPageLook(); } },
              [['a4', 'A4'], ['letter', 'Letter'], ['legal', 'Legal']].map(([v, l]) => h('option', { value: v, selected: (cur().pageSize || 'a4') === v }, l))
            ),
            h('select', { class: 'off-rsel', onchange: e => { cur().orient = e.target.value; persist(); applyPageLook(); } },
              [['port', 'Portrait'], ['land', 'Landscape']].map(([v, l]) => h('option', { value: v, selected: (cur().orient || 'port') === v }, l))
            )
          ),
          rGrp(h,
            h('span', { class: 'off-rlbl' }, 'Margins'),
            h('select', { class: 'off-rsel', onchange: e => { cur().margin = e.target.value; persist(); applyPageLook(); } },
              [['normal', 'Normal'], ['narrow', 'Narrow'], ['wide', 'Wide']].map(([v, l]) => h('option', { value: v, selected: (cur().margin || 'normal') === v }, l))
            )
          ),
          rGrp(h,
            h('span', { class: 'off-rlbl' }, 'Columns'),
            h('select', { class: 'off-rsel', onchange: e => { cur().cols = Number(e.target.value); persist(); applyPageLook(); } },
              [['1', '1 Col'], ['2', '2 Cols'], ['3', '3 Cols']].map(([v, l]) => h('option', { value: v, selected: String(cur().cols || 1) === v }, l))
            )
          ),
          rGrp(h,
            h('span', { class: 'off-rlbl' }, 'Paper'),
            h('select', { class: 'off-rsel', onchange: e => { cur().paper = e.target.value; persist(); applyPageLook(); } },
              [['light', 'White Paper'], ['sepia', 'Warm Sepia'], ['dark', 'Dark Studio']].map(([v, l]) => h('option', { value: v, selected: (cur().paper || 'light') === v }, l))
            )
          ),
          rGrp(h,
            h('span', { class: 'off-rlbl' }, 'Line Spacing'),
            h('select', { class: 'off-rsel', onchange: e => { editor.style.lineHeight = e.target.value; } },
              ['1.2', '1.5', '1.75', '2.0', '2.5'].map(v => h('option', { value: v, selected: v === '1.75' }, v + '×'))
            )
          )
        ]
      },
      {
        id: 'review', label: t('review'),
        groups: () => [
          rGrp(h,
            rBtn(h, '🔎 Find & Replace', 'Find & Replace', () => { showFind = !showFind; paintFind(); }, showFind ? 'on' : ''),
            rBtn(h, '📝 Highlight Note', 'Add Comment Highlight', () => exec('hiliteColor', '#fde68a')),
            rBtn(h, '📊 Count', 'Word Count', () => toast(statusLeft.textContent))
          )
        ]
      },
      {
        id: 'view', label: t('view'),
        groups: () => [
          rGrp(h,
            rBtn(h, '☰ Sidebar', 'Toggle Navigation Pane', () => { showSide = !showSide; paintSide(); }, showSide ? 'on' : ''),
            h('span', { class: 'off-rlbl' }, 'Zoom'),
            h('input', { type: 'range', min: 50, max: 180, value: cur().zoom || 100, style: 'width:110px', oninput: e => { cur().zoom = Number(e.target.value); persist(); applyPageLook(); } }),
            rBtn(h, '100%', 'Reset Zoom', () => { cur().zoom = 100; persist(); applyPageLook(); })
          ),
          rGrp(h,
            rBtn(h, 'HTML', 'Export HTML', () => dlFile((cur().name || 'doc') + '.html', `<!doctype html><html><head><meta charset="utf-8"><title>${escHtml(cur().name)}</title><style>body{font-family:system-ui;max-width:820px;margin:40px auto;line-height:1.75;padding:0 20px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #cbd5e1;padding:6px 9px}</style></head><body>${fullHtml()}</body></html>`, 'text/html', toast)),
            rBtn(h, '.doc', 'Export Word-Compatible .doc', () => dlFile((cur().name || 'doc') + '.doc', `<html><head><meta charset="utf-8"></head><body>${fullHtml()}</body></html>`, 'application/msword', toast)),
            rBtn(h, 'Markdown', 'Export .md', () => dlFile((cur().name || 'doc') + '.md', toMarkdown(), 'text/markdown', toast)),
            rBtn(h, 'TXT', 'Export .txt', () => dlFile((cur().name || 'doc') + '.txt', editor.innerText || '', 'text/plain', toast))
          )
        ]
      }
    ], rTab, id => { rTab = id; });

    const titlebar = h('div', { class: 'off-titlebar' },
      h('div', { class: 'off-badge' }, 'D'),
      h('div', { class: 'off-title-wrap' },
        h('span', { class: 'off-title-kicker' }, t('esdoc_kicker')),
        titleIn
      ),
      h('div', { class: 'off-qa' },
        h('button', { onclick: () => { const nd = defaultDoc(); nd.name = 'Document ' + (docs.length + 1); nd.html = '<h1>' + escHtml(nd.name) + '</h1><p></p>'; docs.unshift(nd); openDoc(nd.id); } }, '＋ ' + t('new_doc')),
        h('button', { onclick: () => pickTextFile('.html,.htm,.txt,.md', (txt, fn) => { const nd = defaultDoc(); nd.name = fn.replace(/\.[^.]+$/, ''); nd.html = /\.html?$/i.test(fn) ? safeHtmlClean(txt) : '<pre>' + escHtml(txt) + '</pre>'; docs.unshift(nd); openDoc(nd.id); }) }, '📂 ' + t('open')),
        h('button', { class: 'off-pr', onclick: () => printHtml(cur().name || 'Document', fullHtml(), '', toast) }, '🖨 ' + t('print_pdf'))
      )
    );

    applyPageLook(); paintSide(); updStats();
    return h('div', { class: 'off-studio mode-esdoc' },
      titlebar, ribbon.el, findHost, ws,
      h('div', { class: 'off-status' }, h('div', { class: 'off-status-grp' }, statusLeft), statusRight)
    );
  }

  // =========================================================================
  // 2) ESMAIRO Sheets (essheet) — Full Excel-Grade Spreadsheet Studio
  // =========================================================================
  const FORMULA_CATALOG = [
    ['SUM(A1:A10)', 'Sum numeric values'], ['AVERAGE(A1:A10)', 'Arithmetic mean'],
    ['MIN(A1:A10)', 'Minimum value'], ['MAX(A1:A10)', 'Maximum value'],
    ['COUNT(A1:A10)', 'Count numbers'], ['COUNTA(A1:A10)', 'Count non-empty'],
    ['COUNTBLANK(A1:A10)', 'Count empty cells'], ['COUNTIF(A1:A10,">5")', 'Conditional count'],
    ['SUMIF(A1:A10,">5",B1:B10)', 'Conditional sum'], ['AVERAGEIF(A1:A10,">0")', 'Conditional average'],
    ['MEDIAN(A1:A10)', 'Median value'], ['STDEV(A1:A10)', 'Sample std deviation'],
    ['PRODUCT(A1:A5)', 'Multiply values'], ['SUMPRODUCT(A1:A5,B1:B5)', 'Sum of products'],
    ['IF(A1>10,"Yes","No")', 'Conditional branch'], ['IFS(A1>90,"A",A1>75,"B")', 'Multiple conditions'],
    ['IFERROR(A1/B1,0)', 'Fallback on error'], ['AND(A1>0,B1>0)', 'Logical AND'],
    ['OR(A1>0,B1>0)', 'Logical OR'], ['NOT(A1=0)', 'Logical NOT'],
    ['ROUND(A1,2)', 'Round decimals'], ['ROUNDUP(A1,0)', 'Round away from 0'],
    ['ROUNDDOWN(A1,0)', 'Truncate decimals'], ['ABS(A1)', 'Absolute value'],
    ['SQRT(A1)', 'Square root'], ['POWER(A1,2)', 'Exponentiation'],
    ['MOD(A1,3)', 'Remainder'], ['RANK(A1,A1:A10)', 'Position in list'],
    ['VLOOKUP("Key",A1:C10,2,FALSE)', 'Vertical lookup'], ['HLOOKUP("Key",A1:E3,2)', 'Horizontal lookup'],
    ['INDEX(A1:C5,2,3)', 'Cell by row & col'], ['MATCH("Item",A1:A10)', 'Find position'],
    ['LEN(A1)', 'Character count'], ['UPPER(A1)', 'Uppercase text'],
    ['LOWER(A1)', 'Lowercase text'], ['PROPER(A1)', 'Title Case'],
    ['TRIM(A1)', 'Remove extra spaces'], ['LEFT(A1,3)', 'First N chars'],
    ['RIGHT(A1,3)', 'Last N chars'], ['MID(A1,2,4)', 'Substring'],
    ['CONCAT(A1," ",B1)', 'Join text'], ['SUBSTITUTE(A1,"a","b")', 'Replace text'],
    ['TODAY()', 'Current date'], ['NOW()', 'Current date & time']
  ];

  function formatCellDisplay(val, fmt, locDigits) {
    if (val === '' || val == null) return '';
    if (isErr(val)) return String(val);
    if (typeof val === 'boolean') return val ? 'TRUE' : 'FALSE';
    if (typeof val === 'number' && isFinite(val)) {
      const f = fmt || 'general';
      if (f === 'currency') return '$' + locDigits(val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
      if (f === 'toman') return locDigits(Math.round(val).toLocaleString('en-US')) + ' T';
      if (f === 'percent') return locDigits((val * 100).toFixed(1)) + '%';
      if (f === 'comma') return locDigits(val.toLocaleString('en-US', { maximumFractionDigits: 2 }));
      if (f === 'num2') return locDigits(val.toFixed(2));
      if (f === 'num0') return locDigits(Math.round(val));
      return locDigits(val);
    }
    return String(val);
  }

  function renderSheets(ctx) {
    const { h, toast, lang, locDigits = x => String(x) } = ctx;
    const t = k => tr(lang, k);
    let wb = LS.get('sheets', null);
    if (!wb || !Array.isArray(wb.sheets) || !wb.sheets.length) {
      wb = {
        name: 'Workbook 1', active: 0,
        sheets: [{
          name: 'Sheet 1', rows: 100, cols: 26,
          colWidths: {}, merges: [], freezeRow: true, freezeCol: false, gridlines: true,
          cells: {
            '0,0': 'Product', '0,1': 'Qty', '0,2': 'Unit Price', '0,3': 'Total', '0,4': 'Status',
            '1,0': 'Alpha', '1,1': '4', '1,2': '120', '1,3': '=B2*C2', '1,4': '=IF(D2>=400,"High","Normal")',
            '2,0': 'Beta', '2,1': '6', '2,2': '85', '2,3': '=B3*C3', '2,4': '=IF(D3>=400,"High","Normal")',
            '3,0': 'Gamma', '3,1': '2', '3,2': '240', '3,3': '=B4*C4', '3,4': '=IF(D4>=400,"High","Normal")',
            '4,0': 'Total', '4,1': '=SUM(B2:B4)', '4,3': '=SUM(D2:D4)', '4,4': '=CONCAT(COUNTIF(E2:E4,"High")," High")'
          },
          styles: {
            '0,0': { b: 1, bg: 'rgba(5,150,105,0.16)' }, '0,1': { b: 1, bg: 'rgba(5,150,105,0.16)' },
            '0,2': { b: 1, bg: 'rgba(5,150,105,0.16)' }, '0,3': { b: 1, bg: 'rgba(5,150,105,0.16)' }, '0,4': { b: 1, bg: 'rgba(5,150,105,0.16)' },
            '1,2': { fmt: 'currency' }, '1,3': { fmt: 'currency' }, '2,2': { fmt: 'currency' }, '2,3': { fmt: 'currency' }, '3,2': { fmt: 'currency' }, '3,3': { fmt: 'currency' },
            '4,0': { b: 1 }, '4,1': { b: 1 }, '4,3': { b: 1, fmt: 'currency' }
          }
        }]
      };
    }
    const ensureSheetProps = s => {
      s.cells = s.cells || {}; s.styles = s.styles || {};
      s.colWidths = s.colWidths || {}; s.merges = Array.isArray(s.merges) ? s.merges : [];
      if (typeof s.gridlines !== 'boolean') s.gridlines = true;
    };
    wb.sheets.forEach(ensureSheetProps);

    let selR = 0, selC = 0, endR = 0, endC = 0, showFx = false, filterText = '', chartType = null, showFnPanel = false, rTab = 'home';
    let isDragSel = false;
    const _endDrag = () => { isDragSel = false; };
    window.addEventListener('pointerup', _endDrag);
    onClean(() => window.removeEventListener('pointerup', _endDrag));
    let clipboard = null, undoStack = [], redoStack = [];
    const sh = () => wb.sheets[wb.active] || wb.sheets[0];
    const persist = () => LS.set('sheets', wb);
    const snapshot = () => {
      undoStack.push(JSON.stringify(sh()));
      if (undoStack.length > 40) undoStack.shift();
      redoStack = [];
    };

    const titleIn = h('input', { class: 'off-title-in', value: wb.name, oninput: e => { wb.name = e.target.value; persist(); } });
    const nameBox = h('span', { class: 'sh-namebox' }, 'A1');
    const fxIn = h('input', { class: 'sh-fx-in', placeholder: 'Enter value or formula (e.g. =SUM(B2:B4))' });
    const chartHost = h('div', {});
    const fnHost = h('div', {});
    const gridWrap = h('div', { class: 'sh-grid-wrap' });
    const tabsBar = h('div', { class: 'sh-sheettabs' });
    const statusLeft = h('span', {});
    const statusRight = h('span', {});

    const getRange = () => ({ r1: Math.min(selR, endR), r2: Math.max(selR, endR), c1: Math.min(selC, endC), c2: Math.max(selC, endC) });
    const rangeLabel = () => {
      const { r1, r2, c1, c2 } = getRange();
      return (r1 === r2 && c1 === c2) ? colName(c1) + (r1 + 1) : `${colName(c1)}${r1 + 1}:${colName(c2)}${r2 + 1}`;
    };

    const applyCellStyle = patch => {
      snapshot();
      const s = sh(), { r1, r2, c1, c2 } = getRange();
      for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) {
        const k = r + ',' + c;
        s.styles[k] = { ...(s.styles[k] || {}) };
        for (const [pk, pv] of Object.entries(patch)) {
          if (pv === 'toggle') s.styles[k][pk] = s.styles[k][pk] ? 0 : 1;
          else if (pv == null || pv === '') delete s.styles[k][pk];
          else s.styles[k][pk] = pv;
        }
      }
      persist(); paintGrid();
    };

    const updStatus = () => {
      const s = sh(), { r1, r2, c1, c2 } = getRange();
      const nums = [], vals = [];
      for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) {
        const v = evalWorkbookCell(wb.sheets, wb.active, r, c);
        if (v !== '' && v != null) {
          vals.push(v);
          if (typeof v === 'number' && isFinite(v)) nums.push(v);
        }
      }
      const sum = nums.reduce((a, b) => a + b, 0);
      statusLeft.textContent = nums.length
        ? `Count: ${locDigits(nums.length)} · Sum: ${locDigits(Math.round(sum * 100) / 100)} · Avg: ${locDigits(Math.round(sum / nums.length * 100) / 100)} · Min: ${locDigits(Math.min(...nums))} · Max: ${locDigits(Math.max(...nums))}`
        : `Selected: ${locDigits(vals.length)} non-empty (${rangeLabel()})`;
      statusRight.textContent = `${locDigits(s.rows)}×${locDigits(s.cols)} · ${wb.sheets.length} sheet(s)`;
    };

    const setSel = (r, c, extend = false) => {
      const s = sh();
      selR = clamp(r, 0, s.rows - 1);
      selC = clamp(c, 0, s.cols - 1);
      if (!extend) { endR = selR; endC = selC; }
      nameBox.textContent = rangeLabel();
      fxIn.value = s.cells[selR + ',' + selC] || '';
      const { r1, r2, c1, c2 } = getRange();
      gridWrap.querySelectorAll('.sh-cell').forEach(el => {
        const [rr, cc] = el.dataset.rc.split(',').map(Number);
        el.classList.toggle('sel', rr === selR && cc === selC);
        el.classList.toggle('in-range', (r1 !== r2 || c1 !== c2) && rr >= r1 && rr <= r2 && cc >= c1 && cc <= c2);
      });
      updStatus();
    };

    const drawChart = () => {
      if (!chartType) { chartHost.replaceChildren(); return; }
      const s = sh();
      const { r1, r2, c1, c2 } = getRange();
      const useR1 = (r1 === r2 && c1 === c2) ? 1 : r1;
      const useR2 = (r1 === r2 && c1 === c2) ? Math.min(s.rows - 1, 10) : r2;
      const lblCol = (r1 === r2 && c1 === c2) ? 0 : c1;
      const valCol = (r1 === r2 && c1 === c2) ? 3 : (c2 > c1 ? c1 + 1 : c1);
      const pts = [];
      for (let r = useR1; r <= useR2; r++) {
        const lbl = String(evalWorkbookCell(wb.sheets, wb.active, r, lblCol) ?? '').trim();
        const vRaw = evalWorkbookCell(wb.sheets, wb.active, r, valCol);
        const v = typeof vRaw === 'number' ? vRaw : toNum(vRaw);
        if (lbl && lbl.toLowerCase() !== 'total' && isFinite(v) && v >= 0) pts.push({ lbl: lbl.slice(0, 14), v });
      }
      if (!pts.length) { chartHost.replaceChildren(h('div', { class: 'sh-chart-card' }, 'Select a label + numeric column range (e.g. A2:D4) to chart.')); return; }
      const SVG_NS = 'http://www.w3.org/2000/svg';
      const svgEl = (tag, attrs) => { const e = document.createElementNS(SVG_NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v)); return e; };
      const palette = ['#059669', '#2563eb', '#ea580c', '#8b5cf6', '#0ea5e9', '#ec4899', '#f59e0b', '#14b8a6'];
      const W = 680, H = 240, pad = 34;
      const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}` });
      const maxV = Math.max(1, ...pts.map(p => p.v));

      if (chartType === 'pie') {
        const tot = pts.reduce((a, b) => a + b.v, 0) || 1;
        let ang = -Math.PI / 2;
        const cx = 170, cy = 120, R = 86;
        pts.forEach((p, idx) => {
          const slice = (p.v / tot) * Math.PI * 2;
          const x1 = cx + R * Math.cos(ang), y1 = cy + R * Math.sin(ang);
          ang += slice;
          const x2 = cx + R * Math.cos(ang), y2 = cy + R * Math.sin(ang);
          const lg = slice > Math.PI ? 1 : 0;
          const col = palette[idx % palette.length];
          svg.appendChild(svgEl('path', { d: `M${cx},${cy} L${x1},${y1} A${R},${R} 0 ${lg},1 ${x2},${y2} Z`, fill: col }));
          const leg = svgEl('rect', { x: 310, y: 24 + idx * 22, width: 12, height: 12, rx: 3, fill: col });
          const tx = svgEl('text', { x: 330, y: 34 + idx * 22, fill: 'currentColor', 'font-size': 12 });
          tx.textContent = `${p.lbl}: ${p.v} (${Math.round(p.v / tot * 100)}%)`;
          svg.append(leg, tx);
        });
      } else {
        for (let g = 0; g <= 4; g++) {
          const gy = pad + ((H - pad * 2) * g) / 4;
          svg.appendChild(svgEl('line', { x1: pad, y1: gy, x2: W - 16, y2: gy, stroke: 'currentColor', 'stroke-opacity': 0.14 }));
        }
        const plotW = W - pad - 24, plotH = H - pad * 2;
        if (chartType === 'bar') {
          const bw = Math.max(14, Math.min(60, plotW / pts.length - 12));
          pts.forEach((p, idx) => {
            const x = pad + (idx + 0.5) * (plotW / pts.length) - bw / 2;
            const bh = (p.v / maxV) * plotH;
            const y = pad + plotH - bh;
            svg.appendChild(svgEl('rect', { x, y, width: bw, height: Math.max(2, bh), rx: 5, fill: palette[idx % palette.length] }));
            const tx = svgEl('text', { x: x + bw / 2, y: H - 10, 'text-anchor': 'middle', fill: 'currentColor', 'font-size': 11 });
            tx.textContent = p.lbl;
            const vt = svgEl('text', { x: x + bw / 2, y: Math.max(14, y - 5), 'text-anchor': 'middle', fill: 'currentColor', 'font-size': 11, 'font-weight': 700 });
            vt.textContent = String(Math.round(p.v * 100) / 100);
            svg.append(tx, vt);
          });
        } else {
          const coords = pts.map((p, idx) => [pad + (idx + 0.5) * (plotW / pts.length), pad + plotH - (p.v / maxV) * plotH]);
          const dLine = coords.map((pt, i) => (i ? 'L' : 'M') + pt[0] + ',' + pt[1]).join(' ');
          svg.appendChild(svgEl('path', { d: dLine, fill: 'none', stroke: '#059669', 'stroke-width': 3, 'stroke-linecap': 'round' }));
          coords.forEach(([x, y], idx) => {
            svg.appendChild(svgEl('circle', { cx: x, cy: y, r: 5, fill: '#34d399', stroke: '#059669', 'stroke-width': 2 }));
            const tx = svgEl('text', { x, y: H - 10, 'text-anchor': 'middle', fill: 'currentColor', 'font-size': 11 });
            tx.textContent = pts[idx].lbl;
            svg.appendChild(tx);
          });
        }
      }
      chartHost.replaceChildren(h('div', { class: 'sh-chart-card' },
        h('div', { class: 'row', style: 'justify-content:space-between;margin-bottom:6px' },
          h('b', {}, `Chart (${chartType.toUpperCase()})`),
          h('div', { class: 'row' },
            ['bar', 'line', 'pie'].map(ct => rBtn(h, ct.toUpperCase(), ct, () => { chartType = ct; drawChart(); }, chartType === ct ? 'on' : '')),
            rBtn(h, 'SVG', 'Download SVG', () => dlFile('chart.svg', svg.outerHTML, 'image/svg+xml', toast)),
            rBtn(h, '✕', 'Close', () => { chartType = null; drawChart(); })
          )
        ),
        svg
      ));
    };

    const drawFnPanel = () => {
      if (!showFnPanel) { fnHost.replaceChildren(); return; }
      fnHost.replaceChildren(h('div', { class: 'sh-chart-card' },
        h('div', { class: 'row', style: 'justify-content:space-between;margin-bottom:8px' },
          h('b', {}, `Formulas Reference (${FORMULA_CATALOG.length})`),
          rBtn(h, '✕', 'Close', () => { showFnPanel = false; drawFnPanel(); })
        ),
        h('div', { class: 'sh-fn-grid' }, FORMULA_CATALOG.map(([sig, desc]) =>
          h('button', {
            type: 'button', class: 'sh-fn-item',
            onclick: () => { fxIn.value = '=' + sig; fxIn.focus(); }
          }, h('b', {}, '=' + sig.split('(')[0] + '(…)'), h('small', {}, desc))
        ))
      ));
    };

    const paintTabs = () => {
      tabsBar.replaceChildren(
        ...wb.sheets.map((s, i) => h('button', {
          class: 'sh-stab' + (i === wb.active ? ' on' : ''),
          onclick: () => { wb.active = i; selR = 0; selC = 0; endR = 0; endC = 0; persist(); paintAll(); },
          oncontextmenu: e => {
            e.preventDefault();
            const nm = prompt('Rename sheet (blank to cancel):', s.name);
            if (nm && nm.trim()) { s.name = nm.trim(); persist(); paintTabs(); }
          }
        }, s.name)),
        h('button', {
          class: 'sh-stab',
          onclick: () => {
            const ns = { name: 'Sheet ' + (wb.sheets.length + 1), rows: 100, cols: 26, colWidths: {}, merges: [], freezeRow: false, freezeCol: false, gridlines: true, cells: {}, styles: {} };
            wb.sheets.push(ns); wb.active = wb.sheets.length - 1; persist(); paintAll();
          }
        }, t('new_sheet')),
        wb.sheets.length > 1 ? h('button', {
          class: 'sh-stab',
          onclick: () => { wb.sheets.splice(wb.active, 1); wb.active = Math.max(0, wb.active - 1); persist(); paintAll(); }
        }, '− Sheet') : null
      );
    };

    const buildMergeMap = s => {
      const head = new Map(), skip = new Set();
      for (const m of (s.merges || [])) {
        head.set(m.r1 + ',' + m.c1, m);
        for (let r = m.r1; r <= m.r2; r++) for (let c = m.c1; c <= m.c2; c++) {
          if (r !== m.r1 || c !== m.c1) skip.add(r + ',' + c);
        }
      }
      return { head, skip };
    };

    const paintGrid = () => {
      const s = sh();
      const { head: mHead, skip: mSkip } = buildMergeMap(s);
      const tbl = h('table', { class: 'sh-grid' + (s.gridlines ? '' : ' no-gl'), dir: 'ltr' });
      const cg = h('colgroup', {}, h('col', { style: 'width:44px' }), ...Array.from({ length: s.cols }, (_, c) => h('col', { style: `width:${s.colWidths[c] || 104}px` })));
      tbl.appendChild(cg);
      const headRow = h('tr', {}, h('th', { class: 'sh-corner' }, ''), ...Array.from({ length: s.cols }, (_, c) => {
        const resizer = h('span', { class: 'sh-col-resizer' });
        resizer.addEventListener('pointerdown', ev => {
          ev.stopPropagation(); ev.preventDefault();
          const x0 = ev.clientX, w0 = s.colWidths[c] || 104;
          const mv = e2 => { s.colWidths[c] = clamp(w0 + (e2.clientX - x0), 48, 360); tbl.querySelectorAll('colgroup col')[c + 1].style.width = s.colWidths[c] + 'px'; };
          const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); persist(); };
          window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
        });
        return h('th', { class: c === selC ? 'act-hdr' : '', style: 'position:sticky', onclick: () => { selR = 0; selC = c; endR = s.rows - 1; endC = c; setSel(0, c, true); } }, colName(c), resizer);
      }));
      tbl.appendChild(h('thead', {}, headRow));

      const { r1, r2, c1, c2 } = getRange();
      let editingCell = null;
      const shiftFormulaRows = (raw, dr) => {
        if (!String(raw).startsWith('=')) return raw;
        return String(raw).replace(/(\$?)([A-Za-z]{1,3})(\$?)(\d{1,5})/g, (m, cAbs, col, rAbs, row) => {
          if (rAbs === '$') return m;
          const nr = Math.max(1, parseInt(row, 10) + dr);
          return cAbs + col + nr;
        });
      };

      const commitEdit = (rr, cc, val, moveDr = 0, moveDc = 0) => {
        editingCell = null;
        const k = rr + ',' + cc;
        if ((s.cells[k] || '') !== val) {
          snapshot();
          if (val === '') delete s.cells[k]; else s.cells[k] = val;
          persist();
        }
        selR = clamp(rr + moveDr, 0, s.rows - 1);
        selC = clamp(cc + moveDc, 0, s.cols - 1);
        endR = selR; endC = selC;
        paintGrid();
        setSel(selR, selC, false);
        if (chartType) drawChart();
        const wrapFocus = gridWrap.querySelector(`[data-rc="${selR},${selC}"]`);
        if (wrapFocus && wrapFocus.focus) wrapFocus.focus();
      };

      const startEdit = (rr, cc, seedText = null) => {
        const td = gridWrap.querySelector(`[data-rc="${rr},${cc}"]`);
        if (!td) return;
        const k = rr + ',' + cc;
        const orig = s.cells[k] || '';
        const inp = h('input', {
          class: 'sh-cell-editor',
          value: seedText != null ? seedText : orig,
          dir: 'ltr'
        });
        editingCell = { r: rr, c: cc, orig, inp };
        td.replaceChildren(inp);
        inp.focus();
        if (seedText == null) inp.select();
        let done = false;
        const finish = (val, dr, dc) => { if (done) return; done = true; commitEdit(rr, cc, val, dr, dc); };
        inp.addEventListener('keydown', ev => {
          if (ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); finish(inp.value, ev.shiftKey ? -1 : 1, 0); }
          else if (ev.key === 'Tab') { ev.preventDefault(); ev.stopPropagation(); finish(inp.value, 0, ev.shiftKey ? -1 : 1); }
          else if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); finish(orig, 0, 0); }
        });
        inp.addEventListener('blur', () => finish(inp.value, 0, 0));
      };

      const handleGridKey = (e) => {
        if (editingCell) return;
        const s0 = sh();
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
          e.preventDefault();
          const dr = e.key === 'ArrowDown' ? 1 : (e.key === 'ArrowUp' ? -1 : 0);
          const dc = e.key === 'ArrowRight' ? 1 : (e.key === 'ArrowLeft' ? -1 : 0);
          if (e.shiftKey) {
            endR = clamp(endR + dr, 0, s0.rows - 1);
            endC = clamp(endC + dc, 0, s0.cols - 1);
            nameBox.textContent = rangeLabel();
            const rg = getRange();
            gridWrap.querySelectorAll('.sh-cell').forEach(el => {
              const [rr, cc] = el.dataset.rc.split(',').map(Number);
              el.classList.toggle('in-range', rr >= rg.r1 && rr <= rg.r2 && cc >= rg.c1 && cc <= rg.c2);
            });
            updStatus();
          } else {
            selR = clamp(selR + dr, 0, s0.rows - 1);
            selC = clamp(selC + dc, 0, s0.cols - 1);
            endR = selR; endC = selC;
            paintSelectionFast();
          }
          return;
        }
        if (e.key === 'Tab') {
          e.preventDefault();
          selC = clamp(selC + (e.shiftKey ? -1 : 1), 0, s0.cols - 1);
          endR = selR; endC = selC;
          paintSelectionFast();
          return;
        }
        if (e.key === 'Enter' || e.key === 'F2') {
          e.preventDefault();
          startEdit(selR, selC, null);
          return;
        }
        if (e.key === 'Home') { e.preventDefault(); selC = 0; endC = 0; endR = selR; paintSelectionFast(); return; }
        if (e.key === 'End') { e.preventDefault(); selC = s0.cols - 1; endC = selC; endR = selR; paintSelectionFast(); return; }
        if (e.key === 'PageDown') { e.preventDefault(); selR = Math.min(s0.rows - 1, selR + 10); endR = selR; endC = selC; paintSelectionFast(); return; }
        if (e.key === 'PageUp') { e.preventDefault(); selR = Math.max(0, selR - 10); endR = selR; endC = selC; paintSelectionFast(); return; }
        if (e.key === 'Delete' || e.key === 'Backspace') {
          e.preventDefault();
          snapshot();
          const rg = getRange();
          for (let r = rg.r1; r <= rg.r2; r++) for (let c = rg.c1; c <= rg.c2; c++) delete s0.cells[r + ',' + c];
          persist(); paintGrid(); updStatus(); if (chartType) drawChart();
          return;
        }
        if ((e.ctrlKey || e.metaKey)) {
          const lk = e.key.toLowerCase();
          if (lk === 'z') { e.preventDefault(); doUndo(); return; }
          if (lk === 'y') { e.preventDefault(); doRedo(); return; }
          if (lk === 'b') { e.preventDefault(); applyCellStyle({ b: 'toggle' }); return; }
          if (lk === 'i') { e.preventDefault(); applyCellStyle({ i: 'toggle' }); return; }
          if (lk === 'u') { e.preventDefault(); applyCellStyle({ u: 'toggle' }); return; }
          if (lk === 'c') {
            e.preventDefault();
            const rg = getRange(); clipboard = [];
            for (let r = rg.r1; r <= rg.r2; r++) {
              const row = []; for (let c = rg.c1; c <= rg.c2; c++) row.push(s0.cells[r + ',' + c] || '');
              clipboard.push(row);
            }
            toast('Copied ✓');
            return;
          }
          if (lk === 'v' && clipboard) {
            e.preventDefault(); snapshot();
            clipboard.forEach((row, dr) => row.forEach((v, dc) => {
              const rr = selR + dr, cc = selC + dc;
              if (rr < s0.rows && cc < s0.cols) { if (v) s0.cells[rr + ',' + cc] = v; else delete s0.cells[rr + ',' + cc]; }
            }));
            persist(); paintGrid(); updStatus(); if (chartType) drawChart();
            return;
          }
          return;
        }
        if (e.key && e.key.length === 1 && !e.altKey) {
          e.preventDefault();
          startEdit(selR, selC, e.key);
        }
      };

      const paintSelectionFast = () => {
        nameBox.textContent = rangeLabel();
        fxIn.value = sh().cells[selR + ',' + selC] || '';
        const rg = getRange();
        gridWrap.querySelectorAll('.sh-fill-handle').forEach(x => x.remove());
        gridWrap.querySelectorAll('.sh-cell').forEach(el => {
          const [rr, cc] = el.dataset.rc.split(',').map(Number);
          const isAct = rr === selR && cc === selC;
          el.classList.toggle('sel', isAct);
          el.classList.toggle('in-range', (rg.r1 !== rg.r2 || rg.c1 !== rg.c2) && rr >= rg.r1 && rr <= rg.r2 && cc >= rg.c1 && cc <= rg.c2);
          if (isAct) {
            const fh = h('span', { class: 'sh-fill-handle', title: 'Drag down to auto-fill' });
            fh.addEventListener('pointerdown', ev => {
              ev.stopPropagation(); ev.preventDefault();
              let lastR = rr;
              const mv = e2 => {
                const over = document.elementFromPoint(e2.clientX, e2.clientY);
                const td2 = over && over.closest && over.closest('.sh-cell');
                if (td2 && td2.dataset.rc) {
                  const [tr2] = td2.dataset.rc.split(',').map(Number);
                  if (tr2 >= rr) {
                    lastR = tr2;
                    gridWrap.querySelectorAll('.sh-cell').forEach(c2 => {
                      const [cr, cc2] = c2.dataset.rc.split(',').map(Number);
                      c2.classList.toggle('in-range', cc2 === cc && cr >= rr && cr <= lastR);
                    });
                  }
                }
              };
              const up = () => {
                window.removeEventListener('pointermove', mv);
                window.removeEventListener('pointerup', up);
                if (lastR > rr) {
                  snapshot();
                  const baseRaw = sh().cells[rr + ',' + cc] || '';
                  const prevRaw = rr > 0 ? sh().cells[(rr - 1) + ',' + cc] || '' : '';
                  const bNum = toNum(baseRaw), pNum = toNum(prevRaw);
                  const step = (isFinite(bNum) && isFinite(pNum) && baseRaw !== '' && prevRaw !== '' && !String(baseRaw).startsWith('=')) ? (bNum - pNum) : 0;
                  for (let k = 1; k <= lastR - rr; k++) {
                    const dstR = rr + k;
                    if (String(baseRaw).startsWith('=')) sh().cells[dstR + ',' + cc] = shiftFormulaRows(baseRaw, k);
                    else if (step !== 0 && isFinite(bNum)) sh().cells[dstR + ',' + cc] = String(bNum + step * k);
                    else sh().cells[dstR + ',' + cc] = baseRaw;
                  }
                  endR = lastR; endC = cc;
                  persist(); paintGrid(); if (chartType) drawChart();
                }
              };
              window.addEventListener('pointermove', mv);
              window.addEventListener('pointerup', up);
            });
            el.appendChild(fh);
            if (el.focus) el.focus({ preventScroll: true });
          }
        });
        tbl.querySelectorAll('thead th').forEach((thEl, i) => { if (i > 0) thEl.classList.toggle('act-hdr', i - 1 === selC); });
        tbl.querySelectorAll('tbody th.sh-rh').forEach((thEl, i) => thEl.classList.toggle('act-hdr', i === selR));
        updStatus();
      };

      const tb = h('tbody', {});
      const filt = filterText.trim().toLowerCase();
      for (let r = 0; r < s.rows; r++) {
        if (filt && r > 0) {
          let match = false;
          for (let c = 0; c < s.cols; c++) if (String(evalWorkbookCell(wb.sheets, wb.active, r, c) ?? '').toLowerCase().includes(filt)) { match = true; break; }
          if (!match) continue;
        }
        const trEl = h('tr', { class: (s.freezeRow && r === 0) ? 'frozen-row' : '' }, h('th', { class: 'sh-rh' + (r === selR ? ' act-hdr' : ''), onclick: () => { selR = r; selC = 0; endR = r; endC = s.cols - 1; paintSelectionFast(); } }, String(r + 1)));
        for (let c = 0; c < s.cols; c++) {
          const k = r + ',' + c;
          if (mSkip.has(k)) continue;
          const mg = mHead.get(k);
          const st = s.styles[k] || {};
          const rawVal = s.cells[k] || '';
          const val = showFx ? rawVal : evalWorkbookCell(wb.sheets, wb.active, r, c);
          const isNumeric = !showFx && typeof val === 'number' && isFinite(val);
          const isSel = r === selR && c === selC;
          const cls = [
            'sh-cell',
            isSel ? 'sel' : '',
            ((r1 !== r2 || c1 !== c2) && r >= r1 && r <= r2 && c >= c1 && c <= c2) ? 'in-range' : '',
            st.b ? 'bold' : '', st.i ? 'italic' : '', st.u ? 'underline' : '', st.s ? 'strike' : '',
            st.wrap ? 'wrap' : '', st.bd ? 'bd-all' : '', isNumeric ? 'num' : '',
            isErr(val) ? 'err' : '', (s.freezeCol && c === 0) ? 'frozen-col' : ''
          ].filter(Boolean).join(' ');
          const tdStyle = [st.bg ? `background:${st.bg}` : '', st.fg ? `color:${st.fg}` : '', st.al ? `text-align:${st.al}` : ''].filter(Boolean).join(';');
          const td = h('td', {
            class: cls, 'data-rc': k, tabindex: '-1', style: tdStyle,
            colspan: mg ? String(mg.c2 - mg.c1 + 1) : null,
            rowspan: mg ? String(mg.r2 - mg.r1 + 1) : null,
            onmousedown: e => {
              if (editingCell && (editingCell.r !== r || editingCell.c !== c)) {
                e.preventDefault();
                editingCell.finish(editingCell.inp.value, 0, 0, { r, c });
                return;
              }
              if (e.target && e.target.classList && e.target.classList.contains('sh-fill-handle')) return;
              if (e.shiftKey) {
                e.preventDefault(); endR = r; endC = c; paintSelectionFast();
              } else {
                isDragSel = true; selR = r; selC = c; endR = r; endC = c; paintSelectionFast();
              }
            },
            onmouseenter: () => {
              if (isDragSel) {
                endR = r; endC = c;
                const rg = getRange();
                nameBox.textContent = rangeLabel();
                gridWrap.querySelectorAll('.sh-cell').forEach(el => {
                  const [rr, cc] = el.dataset.rc.split(',').map(Number);
                  el.classList.toggle('in-range', (rg.r1 !== rg.r2 || rg.c1 !== rg.c2) && rr >= rg.r1 && rr <= rg.r2 && cc >= rg.c1 && cc <= rg.c2);
                });
                updStatus();
              }
            },
            ondblclick: () => startEdit(r, c, null),
            onkeydown: handleGridKey
          }, showFx ? rawVal : formatCellDisplay(val, st.fmt, locDigits));
          trEl.appendChild(td);
        }
        tb.appendChild(trEl);
      }
      tbl.appendChild(tb);
      gridWrap.replaceChildren(tbl);
      paintSelectionFast();
    };

    const doUndo = () => {
      if (!undoStack.length) return;
      redoStack.push(JSON.stringify(sh()));
      wb.sheets[wb.active] = JSON.parse(undoStack.pop());
      persist(); paintAll();
    };
    const doRedo = () => {
      if (!redoStack.length) return;
      undoStack.push(JSON.stringify(sh()));
      wb.sheets[wb.active] = JSON.parse(redoStack.pop());
      persist(); paintAll();
    };

    const sortCol = asc => {
      snapshot();
      const s = sh();
      const rows = [];
      for (let r = 1; r < s.rows; r++) {
        const obj = { cells: {}, styles: {}, val: evalWorkbookCell(wb.sheets, wb.active, r, selC) };
        let empty = true;
        for (let c = 0; c < s.cols; c++) {
          const k = r + ',' + c;
          if (s.cells[k] != null && s.cells[k] !== '') empty = false;
          obj.cells[c] = s.cells[k]; obj.styles[c] = s.styles[k];
        }
        if (!empty) rows.push(obj);
      }
      rows.sort((a, b) => {
        const an = toNum(a.val), bn = toNum(b.val);
        const cmp = (isFinite(an) && isFinite(bn) && a.val !== '' && b.val !== '') ? an - bn : String(a.val ?? '').localeCompare(String(b.val ?? ''));
        return asc ? cmp : -cmp;
      });
      for (let r = 1; r < s.rows; r++) for (let c = 0; c < s.cols; c++) { delete s.cells[r + ',' + c]; delete s.styles[r + ',' + c]; }
      rows.forEach((ro, idx) => {
        for (let c = 0; c < s.cols; c++) {
          if (ro.cells[c] !== undefined) s.cells[(idx + 1) + ',' + c] = ro.cells[c];
          if (ro.styles[c] !== undefined) s.styles[(idx + 1) + ',' + c] = ro.styles[c];
        }
      });
      persist(); paintGrid(); toast(asc ? 'Sorted A→Z' : 'Sorted Z→A');
    };

    const dedupeRows = () => {
      snapshot();
      const s = sh(), seen = new Set(), keep = [];
      for (let r = 0; r < s.rows; r++) {
        const row = Array.from({ length: s.cols }, (_, c) => s.cells[r + ',' + c] || '');
        const sig = JSON.stringify(row);
        if (row.every(x => !x)) continue;
        if (r === 0 || !seen.has(sig)) { seen.add(sig); keep.push(row); }
      }
      const removed = Math.max(0, Object.keys(s.cells).length ? (s.rows - keep.length) : 0);
      s.cells = {};
      keep.forEach((row, r) => row.forEach((v, c) => { if (v) s.cells[r + ',' + c] = v; }));
      persist(); paintGrid(); toast(`Deduped ✓ (${locDigits(removed)} rows compacted)`);
    };

    const toggleMerge = () => {
      snapshot();
      const s = sh(), { r1, r2, c1, c2 } = getRange();
      const idx = s.merges.findIndex(m => m.r1 === r1 && m.c1 === c1 && m.r2 === r2 && m.c2 === c2);
      if (idx >= 0) s.merges.splice(idx, 1);
      else if (r1 !== r2 || c1 !== c2) {
        s.merges = s.merges.filter(m => m.r2 < r1 || m.r1 > r2 || m.c2 < c1 || m.c1 > c2);
        s.merges.push({ r1, r2, c1, c2 });
      }
      persist(); paintGrid();
    };

    const autoSum = () => {
      snapshot();
      const s = sh();
      let rTop = selR - 1;
      while (rTop >= 0 && isFinite(toNum(evalWorkbookCell(wb.sheets, wb.active, rTop, selC))) && (s.cells[rTop + ',' + selC] || '') !== '') rTop--;
      const start = Math.max(0, rTop + 1);
      if (start < selR) {
        const ref = `${colName(selC)}${start + 1}:${colName(selC)}${selR}`;
        s.cells[selR + ',' + selC] = `=SUM(${ref})`;
      } else {
        s.cells[selR + ',' + selC] = '=SUM(';
      }
      persist(); paintGrid(); setSel(selR, selC);
    };

    fxIn.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        snapshot();
        const k = selR + ',' + selC;
        if (fxIn.value === '') delete sh().cells[k]; else sh().cells[k] = fxIn.value;
        persist(); paintGrid(); setSel(selR + 1, selC); if (chartType) drawChart();
      }
    });

    const paintAll = () => { paintTabs(); paintGrid(); setSel(selR, selC); if (chartType) drawChart(); };

    const ribbon = makeRibbon(h, [
      {
        id: 'home', label: t('home'),
        groups: () => [
          rGrp(h, rBtn(h, '↶', 'Undo', doUndo), rBtn(h, '↷', 'Redo', doRedo)),
          rGrp(h,
            rBtn(h, 'Copy', 'Copy Range', () => {
              const s = sh(), { r1, r2, c1, c2 } = getRange();
              clipboard = [];
              for (let r = r1; r <= r2; r++) {
                const row = [];
                for (let c = c1; c <= c2; c++) row.push(s.cells[r + ',' + c] || '');
                clipboard.push(row);
              }
              toast('Copied ✓');
            }),
            rBtn(h, 'Paste', 'Paste', () => {
              if (!clipboard) return;
              snapshot();
              const s = sh();
              clipboard.forEach((row, dr) => row.forEach((v, dc) => {
                const rr = selR + dr, cc = selC + dc;
                if (rr < s.rows && cc < s.cols) { if (v) s.cells[rr + ',' + cc] = v; else delete s.cells[rr + ',' + cc]; }
              }));
              persist(); paintGrid();
            }),
            rBtn(h, 'Clear', 'Clear Selection', () => {
              snapshot();
              const s = sh(), { r1, r2, c1, c2 } = getRange();
              for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) delete s.cells[r + ',' + c];
              persist(); paintGrid();
            })
          ),
          rGrp(h,
            rBtn(h, 'B', 'Bold', () => applyCellStyle({ b: 'toggle' }), 'b'),
            rBtn(h, 'I', 'Italic', () => applyCellStyle({ i: 'toggle' }), 'i'),
            rBtn(h, 'U', 'Underline', () => applyCellStyle({ u: 'toggle' }), 'u'),
            rBtn(h, 'S', 'Strike', () => applyCellStyle({ s: 'toggle' }), 's'),
            h('input', { type: 'color', class: 'off-rcol', title: 'Fill', value: '#064e3b', oninput: e => applyCellStyle({ bg: e.target.value }) }),
            h('input', { type: 'color', class: 'off-rcol', title: 'Text Color', value: '#34d399', oninput: e => applyCellStyle({ fg: e.target.value }) }),
            rBtn(h, '⊞', 'Border Toggle', () => applyCellStyle({ bd: 'toggle' })),
            rBtn(h, '≡L', 'Left', () => applyCellStyle({ al: 'left' })),
            rBtn(h, '≡C', 'Center', () => applyCellStyle({ al: 'center' })),
            rBtn(h, '≡R', 'Right', () => applyCellStyle({ al: 'right' })),
            rBtn(h, 'Wrap', 'Wrap Text', () => applyCellStyle({ wrap: 'toggle' })),
            rBtn(h, t('merge'), 'Merge / Unmerge', toggleMerge)
          ),
          rGrp(h,
            h('select', { class: 'off-rsel', title: 'Number Format', onchange: e => applyCellStyle({ fmt: e.target.value }) },
              [['general', 'General'], ['num2', '0.00'], ['num0', '0'], ['comma', '1,000'], ['currency', '$ Currency'], ['toman', 'Toman'], ['percent', '% Percent']].map(([v, l]) => h('option', { value: v }, l))
            ),
            rBtn(h, 'Σ ' + t('autosum'), 'AutoSum', autoSum)
          ),
          rGrp(h,
            rBtn(h, t('add_row'), 'Add 5 Rows', () => { sh().rows += 5; persist(); paintGrid(); }),
            rBtn(h, t('add_col'), 'Add Col', () => { sh().cols = Math.min(26, sh().cols + 1); persist(); paintGrid(); }),
            rBtn(h, t('del_row'), 'Delete Current Row', () => {
              snapshot(); const s = sh(); if (s.rows <= 1) return;
              const nextC = {}, nextS = {};
              for (const [k, v] of Object.entries(s.cells)) { const [rr, cc] = k.split(',').map(Number); if (rr < selR) nextC[k] = v; else if (rr > selR) nextC[(rr - 1) + ',' + cc] = v; }
              for (const [k, v] of Object.entries(s.styles)) { const [rr, cc] = k.split(',').map(Number); if (rr < selR) nextS[k] = v; else if (rr > selR) nextS[(rr - 1) + ',' + cc] = v; }
              s.cells = nextC; s.styles = nextS; s.rows = Math.max(1, s.rows - 1); persist(); paintGrid();
            }, 'danger')
          )
        ]
      },
      {
        id: 'insert', label: t('insert'),
        groups: () => [
          rGrp(h,
            rBtn(h, '📊 Bar Chart', 'Bar Chart', () => { chartType = 'bar'; drawChart(); }, chartType === 'bar' ? 'on' : ''),
            rBtn(h, '📈 Line Chart', 'Line Chart', () => { chartType = 'line'; drawChart(); }, chartType === 'line' ? 'on' : ''),
            rBtn(h, '🥧 Pie Chart', 'Pie Chart', () => { chartType = 'pie'; drawChart(); }, chartType === 'pie' ? 'on' : '')
          )
        ]
      },
      {
        id: 'formulas', label: t('formulas'),
        groups: () => [
          rGrp(h,
            rBtn(h, 'fx Library (' + FORMULA_CATALOG.length + ')', 'Show Formulas Catalog', () => { showFnPanel = !showFnPanel; drawFnPanel(); }, showFnPanel ? 'on' : ''),
            rBtn(h, 'Σ SUM', 'SUM', () => { fxIn.value = '=SUM('; fxIn.focus(); }),
            rBtn(h, 'AVG', 'AVERAGE', () => { fxIn.value = '=AVERAGE('; fxIn.focus(); }),
            rBtn(h, 'IF', 'IF', () => { fxIn.value = '=IF('; fxIn.focus(); }),
            rBtn(h, 'SUMIF', 'SUMIF', () => { fxIn.value = '=SUMIF('; fxIn.focus(); }),
            rBtn(h, 'VLOOKUP', 'VLOOKUP', () => { fxIn.value = '=VLOOKUP('; fxIn.focus(); }),
            rBtn(h, 'IFERROR', 'IFERROR', () => { fxIn.value = '=IFERROR('; fxIn.focus(); }),
            rBtn(h, t('show_fx'), 'Toggle Raw Formulas', () => { showFx = !showFx; paintGrid(); }, showFx ? 'on' : '')
          )
        ]
      },
      {
        id: 'data', label: t('data'),
        groups: () => [
          rGrp(h,
            rBtn(h, t('sort_az'), 'Sort Ascending', () => sortCol(true)),
            rBtn(h, t('sort_za'), 'Sort Descending', () => sortCol(false)),
            rBtn(h, t('dedupe'), 'Remove Duplicates', dedupeRows)
          ),
          rGrp(h,
            h('input', { type: 'search', placeholder: 'Filter rows…', value: filterText, style: 'max-width:170px;padding:4px 8px;font-size:12px', oninput: e => { filterText = e.target.value; paintGrid(); } })
          ),
          rGrp(h,
            rBtn(h, t('imp_csv'), 'Import RFC 4180 CSV', () => pickTextFile('.csv,.txt', txt => {
              snapshot();
              const rows = parseCsv(txt), s = sh();
              s.cells = {}; s.rows = Math.max(25, rows.length + 3); s.cols = Math.max(10, Math.min(26, Math.max(0, ...rows.map(r => r.length)) + 1));
              rows.forEach((row, r) => row.forEach((v, c) => { if (v !== '') s.cells[r + ',' + c] = v; }));
              persist(); paintAll(); toast('CSV imported ✓');
            })),
            rBtn(h, t('exp_csv'), 'Export CSV', () => {
              const s = sh(), rows = [];
              for (let r = 0; r < s.rows; r++) {
                const row = Array.from({ length: s.cols }, (_, c) => String(evalWorkbookCell(wb.sheets, wb.active, r, c) ?? ''));
                if (row.some(x => x !== '')) rows.push(row);
              }
              dlFile((wb.name || 'sheet') + '.csv', fmtCsv(rows), 'text/csv;charset=utf-8', toast);
            }),
            rBtn(h, t('exp_xls'), 'Export Excel HTML .xls', () => {
              const s = sh();
              let trs = '';
              for (let r = 0; r < s.rows; r++) {
                const cells = Array.from({ length: s.cols }, (_, c) => evalWorkbookCell(wb.sheets, wb.active, r, c));
                if (cells.some(x => x !== '' && x != null)) trs += '<tr>' + cells.map(v => `<td>${escHtml(v)}</td>`).join('') + '</tr>';
              }
              dlFile((wb.name || 'workbook') + '.xls', `<html><head><meta charset="utf-8"></head><body><table border="1">${trs}</table></body></html>`, 'application/vnd.ms-excel', toast);
            })
          )
        ]
      },
      {
        id: 'view', label: t('view'),
        groups: () => [
          rGrp(h,
            rBtn(h, t('freeze_r'), 'Freeze Top Row', () => { sh().freezeRow = !sh().freezeRow; persist(); paintGrid(); }, sh().freezeRow ? 'on' : ''),
            rBtn(h, t('freeze_c'), 'Freeze First Col', () => { sh().freezeCol = !sh().freezeCol; persist(); paintGrid(); }, sh().freezeCol ? 'on' : ''),
            rBtn(h, t('gridlines'), 'Toggle Gridlines', () => { sh().gridlines = !sh().gridlines; persist(); paintGrid(); }, sh().gridlines ? 'on' : '')
          )
        ]
      }
    ], rTab, id => { rTab = id; });

    const titlebar = h('div', { class: 'off-titlebar' },
      h('div', { class: 'off-badge' }, 'S'),
      h('div', { class: 'off-title-wrap' },
        h('span', { class: 'off-title-kicker' }, t('essheet_kicker')),
        titleIn
      ),
      h('div', { class: 'off-qa' },
        h('button', { onclick: () => { chartType = chartType ? null : 'bar'; drawChart(); } }, '📊 ' + t('chart')),
        h('button', { onclick: () => dlFile((wb.name || 'workbook') + '.json', JSON.stringify(wb, null, 2), 'application/json', toast) }, 'JSON'),
        h('button', { class: 'off-pr', onclick: () => {
          const s = sh();
          let trs = '';
          for (let r = 0; r < s.rows; r++) {
            const cells = Array.from({ length: s.cols }, (_, c) => evalWorkbookCell(wb.sheets, wb.active, r, c));
            if (cells.some(x => x !== '' && x != null)) trs += '<tr>' + cells.map(v => `<td>${escHtml(v)}</td>`).join('') + '</tr>';
          }
          printHtml(wb.name || 'Spreadsheet', `<h2>${escHtml(wb.name)} — ${escHtml(s.name)}</h2><table>${trs}</table>`, '', toast);
        } }, '🖨 ' + t('print_pdf'))
      )
    );

    paintAll();
    return h('div', { class: 'off-studio mode-essheet' },
      titlebar, ribbon.el,
      h('div', { class: 'sh-formula-bar' }, nameBox, h('span', { class: 'sh-fx-lbl' }, 'fx'), fxIn),
      fnHost, chartHost, gridWrap, tabsBar,
      h('div', { class: 'off-status' }, statusLeft, statusRight)
    );
  }

  // =========================================================================
  // 3) ESMAIRO Slides (esslide) — Freeform Canvas + Layouts + Transitions + Presenter
  // =========================================================================
  const SL_THEMES = {
    sapphire: { bg: 'linear-gradient(135deg,#070d19 0%,#0f2a6e 55%,#1d4ed8 100%)', fg: '#eff6ff', ac: '#38bdf8' },
    aurora:   { bg: 'linear-gradient(135deg,#0f172a 0%,#1e1b4b 55%,#0e7490 100%)', fg: '#f8fafc', ac: '#38bdf8' },
    ember:    { bg: 'linear-gradient(135deg,#1c1917 0%,#7c2d12 60%,#b45309 100%)', fg: '#fffbeb', ac: '#fbbf24' },
    emerald:  { bg: 'linear-gradient(135deg,#022c22 0%,#065f46 60%,#0f766e 100%)', fg: '#ecfdf5', ac: '#34d399' },
    midnight: { bg: 'linear-gradient(135deg,#020617 0%,#1e293b 100%)', fg: '#e2e8f0', ac: '#818cf8' },
    paper:    { bg: 'linear-gradient(135deg,#ffffff 0%,#e2e8f0 100%)', fg: '#0f172a', ac: '#ea580c' },
    rose:     { bg: 'linear-gradient(135deg,#2e1065 0%,#831843 60%,#9f1239 100%)', fg: '#fff1f2', ac: '#fb7185' },
    gold:     { bg: 'linear-gradient(135deg,#111827 0%,#312e1d 60%,#713f12 100%)', fg: '#fefce8', ac: '#facc15' }
  };

  function makeLayoutElements(layout, theme) {
    const ac = theme.ac;
    if (layout === 'title') return [
      { id: uid('e'), type: 'shape', x: 8, y: 26, w: 12, h: 1.8, bg: ac, radius: 99, text: '' },
      { id: uid('e'), type: 'text', x: 8, y: 31, w: 84, h: 24, text: 'Presentation Title', fs: 42, bold: true, color: theme.fg, align: 'start' },
      { id: uid('e'), type: 'text', x: 8, y: 56, w: 72, h: 14, text: 'Subtitle or presenter name', fs: 20, color: ac, align: 'start' }
    ];
    if (layout === 'two') return [
      { id: uid('e'), type: 'text', x: 6, y: 6, w: 88, h: 14, text: 'Two Column Comparison', fs: 28, bold: true, color: theme.fg },
      { id: uid('e'), type: 'shape', x: 6, y: 24, w: 42, h: 66, bg: 'rgba(255,255,255,0.08)', radius: 14, text: '' },
      { id: uid('e'), type: 'text', x: 9, y: 28, w: 36, h: 56, text: 'Left Column\n• Key point 1\n• Key point 2\n• Key point 3', fs: 18, color: theme.fg },
      { id: uid('e'), type: 'shape', x: 52, y: 24, w: 42, h: 66, bg: 'rgba(255,255,255,0.08)', radius: 14, text: '' },
      { id: uid('e'), type: 'text', x: 55, y: 28, w: 36, h: 56, text: 'Right Column\n• Key point A\n• Key point B\n• Key point C', fs: 18, color: theme.fg }
    ];
    if (layout === 'kpi') return [
      { id: uid('e'), type: 'text', x: 6, y: 8, w: 88, h: 14, text: 'Key Metrics Snapshot', fs: 28, bold: true, color: theme.fg },
      { id: uid('e'), type: 'shape', x: 6, y: 30, w: 27, h: 46, bg: 'rgba(255,255,255,0.09)', radius: 16, text: '' },
      { id: uid('e'), type: 'text', x: 8, y: 38, w: 23, h: 30, text: '98%\nReliability', fs: 26, bold: true, color: ac, align: 'center' },
      { id: uid('e'), type: 'shape', x: 36.5, y: 30, w: 27, h: 46, bg: 'rgba(255,255,255,0.09)', radius: 16, text: '' },
      { id: uid('e'), type: 'text', x: 38.5, y: 38, w: 23, h: 30, text: '2.4×\nFaster', fs: 26, bold: true, color: ac, align: 'center' },
      { id: uid('e'), type: 'shape', x: 67, y: 30, w: 27, h: 46, bg: 'rgba(255,255,255,0.09)', radius: 16, text: '' },
      { id: uid('e'), type: 'text', x: 69, y: 38, w: 23, h: 30, text: '100%\nOffline', fs: 26, bold: true, color: ac, align: 'center' }
    ];
    if (layout === 'quote') return [
      { id: uid('e'), type: 'text', x: 10, y: 22, w: 80, h: 42, text: '“Great design is making complex workflows feel effortless.”', fs: 30, italic: true, color: theme.fg, align: 'center' },
      { id: uid('e'), type: 'text', x: 10, y: 66, w: 80, h: 12, text: '— ESMAIRO Studio', fs: 18, color: ac, align: 'center' }
    ];
    if (layout === 'blank') return [];
    return [
      { id: uid('e'), type: 'shape', x: 6, y: 10, w: 7, h: 1.4, bg: ac, radius: 99, text: '' },
      { id: uid('e'), type: 'text', x: 6, y: 14, w: 88, h: 14, text: 'Slide Headline', fs: 30, bold: true, color: theme.fg },
      { id: uid('e'), type: 'text', x: 6, y: 32, w: 88, h: 56, text: '• Double-click any text box to edit inline\n• Drag elements anywhere on the canvas\n• Drag the corner handle to resize\n• Click Present for animated Presenter View', fs: 19, color: theme.fg }
    ];
  }

  function migrateOldDeck(deck) {
    const th = SL_THEMES[deck.theme] || SL_THEMES.ember;
    deck.ratio = deck.ratio || '16:9';
    deck.slides = (deck.slides || []).map(sl => {
      if (Array.isArray(sl.elements)) return { transition: 'fade', notes: '', ...sl };
      const els = [];
      if (sl.title) els.push({ id: uid('e'), type: 'text', x: 7, y: 12, w: 86, h: 18, text: sl.title, fs: 32, bold: true, color: th.fg });
      if (sl.subtitle) els.push({ id: uid('e'), type: 'text', x: 7, y: 30, w: 86, h: 12, text: sl.subtitle, fs: 19, color: th.ac });
      if (sl.body) els.push({ id: uid('e'), type: 'text', x: 7, y: 44, w: 86, h: 44, text: sl.body.split(/\r?\n/).filter(Boolean).map(l => '• ' + l).join('\n'), fs: 18, color: th.fg });
      return { id: uid('s'), transition: 'fade', notes: sl.notes || '', elements: els };
    });
    if (!deck.slides.length) deck.slides.push({ id: uid('s'), transition: 'fade', notes: '', elements: makeLayoutElements('title', th) });
    return deck;
  }

  function renderSlides(ctx) {
    const { h, toast, lang, locDigits = x => String(x) } = ctx;
    const t = k => tr(lang, k);
    let deck = LS.get('slides', null);
    if (!deck || !Array.isArray(deck.slides)) {
      deck = {
        name: 'My Presentation', theme: 'ember', ratio: '16:9',
        slides: [
          { id: uid('s'), transition: 'fade', notes: 'Welcome attendees and introduce the agenda.', elements: makeLayoutElements('title', SL_THEMES.ember) },
          { id: uid('s'), transition: 'slide', notes: 'Walk through the key pillars.', elements: makeLayoutElements('kpi', SL_THEMES.ember) },
          { id: uid('s'), transition: 'zoom', notes: 'Compare options side by side.', elements: makeLayoutElements('two', SL_THEMES.ember) }
        ]
      };
    } else deck = migrateOldDeck(deck);

    let idx = 0, selElId = null, showGrid = false, showInsp = true, rTab = 'home';
    const cur = () => deck.slides[idx] || deck.slides[0];
    const th = () => SL_THEMES[deck.theme] || SL_THEMES.ember;
    const selEl = () => cur().elements.find(e => e.id === selElId) || null;
    const persist = () => LS.set('slides', deck);

    const titleIn = h('input', { class: 'off-title-in', value: deck.name, oninput: e => { deck.name = e.target.value; persist(); } });
    const rail = h('div', { class: 'sl-rail' });
    const canvas = h('div', { class: 'sl-canvas' });
    const insp = h('aside', { class: 'sl-insp' });
    const notesTa = h('textarea', { rows: 2, placeholder: t('notes') + '…', oninput: e => { cur().notes = e.target.value; persist(); } });
    const ws = h('div', { class: 'sl-ws' }, rail, h('div', { class: 'sl-stage-wrap' }, canvas, h('div', { class: 'sl-notes-box' }, h('small', { style: 'color:var(--mu);font-weight:700' }, t('notes')), notesTa)), insp);
    const statusLeft = h('span', {});

    const renderElementNode = (elObj, interactive, hostScale = 1) => {
      const styleStr = [
        `left:${elObj.x}%`, `top:${elObj.y}%`, `width:${elObj.w}%`, `height:${elObj.h}%`,
        elObj.bg ? `background:${elObj.bg}` : '',
        elObj.radius != null ? `border-radius:${elObj.radius}px` : '',
        elObj.color ? `color:${elObj.color}` : '',
        elObj.fs ? `font-size:${(elObj.fs * hostScale)}px` : '',
        elObj.bold ? 'font-weight:700' : '',
        elObj.italic ? 'font-style:italic' : '',
        elObj.underline ? 'text-decoration:underline' : '',
        elObj.align ? `text-align:${elObj.align}` : '',
        elObj.opacity != null ? `opacity:${elObj.opacity}` : ''
      ].filter(Boolean).join(';');

      const node = h('div', { class: 'sl-el' + (interactive && elObj.id === selElId ? ' sel' : ''), style: styleStr });

      if (elObj.type === 'img') {
        node.appendChild(h('img', { src: elObj.src || '', draggable: 'false' }));
      } else if (elObj.type === 'table') {
        const rows = elObj.rows || [['Header 1', 'Header 2'], ['Row 1', 'Data'], ['Row 2', 'Data']];
        node.appendChild(h('table', {}, rows.map((row, ri) =>
          h('tr', {}, row.map((cell, ci) =>
            h(ri === 0 ? 'th' : 'td', {
              contenteditable: interactive ? 'true' : null,
              oninput: interactive ? e => { rows[ri][ci] = e.target.textContent; persist(); } : null
            }, cell)
          ))
        )));
      } else if (elObj.type === 'text' || elObj.text) {
        const txt = h('div', {
          class: 'sl-el-txt', dir: 'auto',
          contenteditable: interactive ? 'false' : null,
          ondblclick: interactive ? e => {
            e.stopPropagation();
            txt.contentEditable = 'true';
            txt.focus();
          } : null,
          onblur: interactive ? () => {
            txt.contentEditable = 'false';
            elObj.text = txt.innerText;
            persist(); drawRail();
          } : null
        }, elObj.text || '');
        node.appendChild(txt);
      }

      if (interactive) {
        node.addEventListener('pointerdown', ev => {
          if (ev.target.closest('.sl-rz') || ev.target.isContentEditable) return;
          selElId = elObj.id;
          const rect = canvas.getBoundingClientRect();
          const x0 = ev.clientX, y0 = ev.clientY, sx = elObj.x, sy = elObj.y;
          node.classList.add('sel');
          drawInsp();
          const mv = e2 => {
            const dx = ((e2.clientX - x0) / rect.width) * 100;
            const dy = ((e2.clientY - y0) / rect.height) * 100;
            elObj.x = clamp(Math.round((sx + dx) * 10) / 10, 0, 96);
            elObj.y = clamp(Math.round((sy + dy) * 10) / 10, 0, 96);
            node.style.left = elObj.x + '%';
            node.style.top = elObj.y + '%';
          };
          const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); persist(); drawStage(); drawRail(); };
          window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
        });
        if (elObj.id === selElId) {
          const rz = h('span', { class: 'sl-rz' });
          rz.addEventListener('pointerdown', ev => {
            ev.stopPropagation(); ev.preventDefault();
            const rect = canvas.getBoundingClientRect();
            const x0 = ev.clientX, y0 = ev.clientY, sw = elObj.w, sh0 = elObj.h;
            const mv = e2 => {
              elObj.w = clamp(Math.round((sw + ((e2.clientX - x0) / rect.width) * 100) * 10) / 10, 4, 100 - elObj.x);
              elObj.h = clamp(Math.round((sh0 + ((e2.clientY - y0) / rect.height) * 100) * 10) / 10, 2, 100 - elObj.y);
              node.style.width = elObj.w + '%'; node.style.height = elObj.h + '%';
            };
            const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); persist(); drawRail(); };
            window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
          });
          node.appendChild(rz);
        }
      }
      return node;
    };

    const drawStage = () => {
      const s = cur(), theme = th();
      canvas.className = `sl-canvas${deck.ratio === '4:3' ? ' ratio-43' : ''}${showGrid ? ' show-grid' : ''}`;
      canvas.style.background = s.bg || theme.bg;
      canvas.style.color = theme.fg;
      const wScale = clamp((canvas.clientWidth || 720) / 720, 0.55, 1.4);
      canvas.replaceChildren(...(s.elements || []).map(elObj => renderElementNode(elObj, true, wScale)));
      notesTa.value = s.notes || '';
      statusLeft.textContent = `Slide ${locDigits(idx + 1)} / ${locDigits(deck.slides.length)} · Transition: ${s.transition || 'fade'} · ${deck.theme} · ${deck.ratio}`;
    };

    const drawRail = () => {
      const theme = th();
      rail.replaceChildren(...deck.slides.map((s, i) => {
        const inner = h('div', { class: 'sl-thumb-inner', style: 'width:720px;height:405px;transform:scale(0.22)' },
          (s.elements || []).map(elObj => renderElementNode(elObj, false, 1))
        );
        return h('div', {
          class: 'sl-thumb' + (i === idx ? ' on' : ''),
          style: `background:${s.bg || theme.bg};color:${theme.fg}`,
          draggable: 'true',
          onclick: () => { idx = i; selElId = null; drawAll(); },
          ondragstart: e => { e.dataTransfer.setData('text/plain', String(i)); },
          ondragover: e => e.preventDefault(),
          ondrop: e => {
            e.preventDefault();
            const from = parseInt(e.dataTransfer.getData('text/plain'), 10);
            if (!isNaN(from) && from !== i) {
              const [moved] = deck.slides.splice(from, 1);
              deck.slides.splice(i, 0, moved);
              idx = i; persist(); drawAll();
            }
          }
        }, h('span', { class: 'sl-thumb-num' }, locDigits(i + 1)), inner);
      }));
    };

    const drawInsp = () => {
      ws.classList.toggle('no-insp', !showInsp);
      insp.style.display = showInsp ? '' : 'none';
      if (!showInsp) return;
      const el = selEl();
      if (!el) {
        insp.replaceChildren(
          h('b', {}, 'Slide Properties'),
          h('label', {}, 'Transition',
            h('select', { class: 'off-rsel', onchange: e => { cur().transition = e.target.value; persist(); drawStage(); } },
              ['none', 'fade', 'slide', 'up', 'zoom'].map(v => h('option', { value: v, selected: (cur().transition || 'fade') === v }, v))
            )
          ),
          h('small', { class: 'mu' }, 'Click any element on the canvas to edit size, color, font, layer order, or text. Double-click text boxes to type inline.')
        );
        return;
      }
      const upd = (k, v) => { el[k] = v; persist(); drawStage(); drawRail(); };
      insp.replaceChildren(
        h('b', {}, el.type.toUpperCase() + ' Element'),
        el.type === 'text' ? h('label', {}, 'Text', h('textarea', { rows: 3, oninput: e => upd('text', e.target.value) }, el.text || '')) : null,
        h('div', { class: 'row2' },
          h('label', {}, 'X %', h('input', { type: 'number', value: el.x, oninput: e => upd('x', Number(e.target.value)) })),
          h('label', {}, 'Y %', h('input', { type: 'number', value: el.y, oninput: e => upd('y', Number(e.target.value)) }))
        ),
        h('div', { class: 'row2' },
          h('label', {}, 'Width %', h('input', { type: 'number', value: el.w, oninput: e => upd('w', clamp(Number(e.target.value), 2, 100)) })),
          h('label', {}, 'Height %', h('input', { type: 'number', value: el.h, oninput: e => upd('h', clamp(Number(e.target.value), 2, 100)) }))
        ),
        el.type === 'text' ? h('div', { class: 'row2' },
          h('label', {}, 'Font px', h('input', { type: 'number', value: el.fs || 20, oninput: e => upd('fs', clamp(Number(e.target.value), 8, 96)) })),
          h('label', {}, 'Align', h('select', { class: 'off-rsel', onchange: e => upd('align', e.target.value) },
            ['start', 'center', 'end'].map(a => h('option', { value: a, selected: (el.align || 'start') === a }, a))
          ))
        ) : null,
        el.type === 'text' ? h('div', { class: 'row' },
          rBtn(h, 'B', 'Bold', () => upd('bold', !el.bold), el.bold ? 'on b' : 'b'),
          rBtn(h, 'I', 'Italic', () => upd('italic', !el.italic), el.italic ? 'on i' : 'i'),
          rBtn(h, 'U', 'Underline', () => upd('underline', !el.underline), el.underline ? 'on u' : 'u')
        ) : null,
        h('div', { class: 'row2' },
          h('label', {}, 'Fill', h('input', { type: 'color', value: (el.bg && el.bg.startsWith('#')) ? el.bg : '#ea580c', oninput: e => upd('bg', e.target.value) })),
          el.type === 'text' ? h('label', {}, 'Text Color', h('input', { type: 'color', value: (el.color && el.color.startsWith('#')) ? el.color : '#ffffff', oninput: e => upd('color', e.target.value) })) : h('label', {}, 'Radius', h('input', { type: 'number', value: el.radius || 0, oninput: e => upd('radius', clamp(Number(e.target.value), 0, 99)) }))
        ),
        h('div', { class: 'row' },
          rBtn(h, '↑ Front', 'Bring Forward', () => { const a = cur().elements, i = a.indexOf(el); if (i < a.length - 1) { a.splice(i, 1); a.splice(i + 1, 0, el); persist(); drawStage(); } }),
          rBtn(h, '↓ Back', 'Send Backward', () => { const a = cur().elements, i = a.indexOf(el); if (i > 0) { a.splice(i, 1); a.splice(i - 1, 0, el); persist(); drawStage(); } })
        ),
        h('div', { class: 'row' },
          rBtn(h, 'Duplicate', 'Duplicate Element', () => { const cp = JSON.parse(JSON.stringify(el)); cp.id = uid('e'); cp.x = Math.min(85, cp.x + 3); cp.y = Math.min(85, cp.y + 3); cur().elements.push(cp); selElId = cp.id; persist(); drawAll(); }),
          rBtn(h, t('del'), 'Delete Element', () => { cur().elements = cur().elements.filter(x => x.id !== el.id); selElId = null; persist(); drawAll(); }, 'danger')
        )
      );
    };

    const drawAll = () => { drawRail(); drawStage(); drawInsp(); };

    const addEl = obj => {
      const el = { id: uid('e'), ...obj };
      cur().elements.push(el);
      selElId = el.id;
      persist(); drawAll();
    };

    const startShow = (startIdx = 0, withPresenter = false) => {
      let pi = startIdx, showNotes = withPresenter, laserOn = false, secElapsed = 0;
      const stage = h('div', { class: 'sl-show-stage' });
      const laserDot = h('div', { class: 'sl-laser-dot' });
      const sidePanel = h('div', { class: 'sl-show-side' });
      const timerSpan = h('b', {}, '00:00');
      const countSpan = h('span', {});
      const ov = h('div', { class: 'sl-show' + (showNotes ? ' show-notes' : '') });

      const timer = setInterval(() => {
        secElapsed++;
        timerSpan.textContent = `${String(Math.floor(secElapsed / 60)).padStart(2, '0')}:${String(secElapsed % 60).padStart(2, '0')}`;
      }, 1000);

      const drawShow = () => {
        const s = deck.slides[pi] || deck.slides[0], theme = th();
        const trName = s.transition || 'fade';
        stage.className = `sl-show-stage${trName !== 'none' ? ' tr-' + trName : ''}${laserOn ? ' laser' : ''}`;
        stage.style.background = s.bg || theme.bg;
        stage.style.color = theme.fg;
        // force reflow for CSS transition replay
        void stage.offsetWidth;
        const scale = clamp((Math.min(window.innerWidth, window.innerHeight * 1.77)) / 720, 0.5, 2);
        stage.replaceChildren(...(s.elements || []).map(elObj => renderElementNode(elObj, false, scale)));
        countSpan.textContent = `${locDigits(pi + 1)} / ${locDigits(deck.slides.length)}`;
        ov.classList.toggle('show-notes', showNotes);
        const nxt = deck.slides[pi + 1];
        sidePanel.replaceChildren(
          h('div', { class: 'row', style: 'justify-content:space-between' }, h('span', {}, '⏱ Timer'), timerSpan),
          h('div', {}, h('small', { style: 'opacity:.7' }, 'Speaker Notes'), h('div', { dir: 'auto', style: 'margin-top:4px;white-space:pre-wrap;line-height:1.55' }, s.notes || '—')),
          nxt ? h('div', {}, h('small', { style: 'opacity:.7' }, `Next: Slide ${locDigits(pi + 2)}`), h('div', { style: `margin-top:6px;aspect-ratio:16/9;border-radius:8px;overflow:hidden;position:relative;background:${nxt.bg || theme.bg}` },
            h('div', { class: 'sl-thumb-inner', style: 'width:720px;height:405px;transform:scale(0.35)' }, (nxt.elements || []).map(elObj => renderElementNode(elObj, false, 1)))
          )) : null
        );
      };

      const step = d => { const nx = clamp(pi + d, 0, deck.slides.length - 1); if (nx !== pi) { pi = nx; drawShow(); } };
      const closeShow = () => { clearInterval(timer); document.removeEventListener('keydown', onKey); ov.remove(); laserDot.remove(); };
      const onKey = e => {
        if (['ArrowRight', ' ', 'PageDown'].includes(e.key)) { e.preventDefault(); step(1); }
        else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); step(-1); }
        else if (e.key === 'Home') { pi = 0; drawShow(); }
        else if (e.key === 'End') { pi = deck.slides.length - 1; drawShow(); }
        else if (e.key === 'Escape') closeShow();
      };
      stage.addEventListener('pointermove', e => { if (laserOn) { laserDot.style.display = 'block'; laserDot.style.left = e.clientX + 'px'; laserDot.style.top = e.clientY + 'px'; } });
      let tx0 = 0;
      stage.addEventListener('touchstart', e => { tx0 = e.touches[0].clientX; }, { passive: true });
      stage.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - tx0; if (Math.abs(dx) > 45) step(dx < 0 ? 1 : -1); }, { passive: true });

      ov.append(
        h('div', { class: 'sl-show-main' }, stage, sidePanel),
        h('div', { class: 'sl-show-ctrl' },
          h('button', { onclick: () => step(-1) }, '◀ ' + t('prev')),
          countSpan,
          h('button', { onclick: () => step(1) }, t('next') + ' ▶'),
          h('button', { onclick: () => { laserOn = !laserOn; laserDot.style.display = 'none'; drawShow(); } }, '🔴 ' + t('laser')),
          h('button', { onclick: () => { showNotes = !showNotes; drawShow(); } }, '🗒 ' + t('presenter')),
          h('button', { onclick: closeShow }, '✕ ' + t('exit'))
        )
      );
      onClean(closeShow);
      document.addEventListener('keydown', onKey);
      document.body.append(ov, laserDot);
      drawShow();
    };

    const exportHtmlDeck = () => {
      const theme = th();
      const secs = deck.slides.map(s => {
        const els = (s.elements || []).map(e => {
          const st = `position:absolute;left:${e.x}%;top:${e.y}%;width:${e.w}%;height:${e.h}%;${e.bg ? `background:${e.bg};` : ''}${e.radius != null ? `border-radius:${e.radius}px;` : ''}${e.color ? `color:${e.color};` : ''}${e.fs ? `font-size:${e.fs}px;` : ''}${e.bold ? 'font-weight:700;' : ''}${e.italic ? 'font-style:italic;' : ''}${e.align ? `text-align:${e.align};` : ''}display:flex;flex-direction:column;justify-content:center;padding:6px 10px;box-sizing:border-box;white-space:pre-wrap`;
          if (e.type === 'img') return `<img src="${escHtml(e.src)}" style="${st};object-fit:cover">`;
          return `<div style="${st}">${escHtml(e.text || '')}</div>`;
        }).join('');
        return `<section class="s" style="background:${s.bg || theme.bg};color:${theme.fg}">${els}</section>`;
      }).join('');
      const html = `<!doctype html><html><head><meta charset="utf-8"><title>${escHtml(deck.name)}</title><style>body{margin:0;background:#000;font-family:system-ui,'Segoe UI',Tahoma,sans-serif}.s{position:relative;width:100vw;height:56.25vw;max-height:100vh;margin:0 auto;overflow:hidden;page-break-after:always}@media screen{.s{display:none}.s.on{display:block}}</style></head><body>${secs}<script>let i=0,s=document.querySelectorAll('.s');const g=()=>{s.forEach((x,k)=>x.classList.toggle('on',k===i))};g();document.addEventListener('keydown',e=>{if(['ArrowRight',' '].includes(e.key)){i=Math.min(s.length-1,i+1);g()}else if(e.key==='ArrowLeft'){i=Math.max(0,i-1);g()}});document.addEventListener('click',()=>{i=(i+1)%s.length;g()});<\/script></body></html>`;
      dlFile((deck.name || 'deck') + '.html', html, 'text/html', toast);
    };

    canvas.addEventListener('pointerdown', e => { if (e.target === canvas) { selElId = null; drawAll(); } });

    const ribbon = makeRibbon(h, [
      {
        id: 'home', label: t('home'),
        groups: () => [
          rGrp(h,
            rBtn(h, t('new_slide'), 'New Slide', () => { deck.slides.splice(idx + 1, 0, { id: uid('s'), transition: 'fade', notes: '', elements: makeLayoutElements('content', th()) }); idx++; selElId = null; persist(); drawAll(); }),
            rBtn(h, t('dup_slide'), 'Duplicate Slide', () => { const cp = JSON.parse(JSON.stringify(cur())); cp.id = uid('s'); cp.elements.forEach(e => e.id = uid('e')); deck.slides.splice(idx + 1, 0, cp); idx++; persist(); drawAll(); }),
            rBtn(h, t('del_slide'), 'Delete Slide', () => { if (deck.slides.length <= 1) return; deck.slides.splice(idx, 1); idx = Math.max(0, idx - 1); selElId = null; persist(); drawAll(); }, 'danger')
          ),
          rGrp(h,
            h('span', { class: 'off-rlbl' }, 'Layout'),
            h('select', { class: 'off-rsel', onchange: e => { if (!e.target.value) return; cur().elements = makeLayoutElements(e.target.value, th()); selElId = null; e.target.value = ''; persist(); drawAll(); } },
              [['', 'Apply Layout…'], ['title', 'Title Slide'], ['content', 'Title & Content'], ['two', 'Two Column'], ['kpi', 'KPI Cards'], ['quote', 'Quote'], ['blank', 'Blank']].map(([v, l]) => h('option', { value: v }, l))
            )
          ),
          rGrp(h,
            rBtn(h, '☰ Inspector', 'Toggle Inspector', () => { showInsp = !showInsp; drawInsp(); }, showInsp ? 'on' : ''),
            rBtn(h, 'Grid', 'Toggle Grid Guides', () => { showGrid = !showGrid; drawStage(); }, showGrid ? 'on' : '')
          )
        ]
      },
      {
        id: 'insert', label: t('insert'),
        groups: () => [
          rGrp(h,
            rBtn(h, 'T Text Box', 'Add Text Box', () => addEl({ type: 'text', x: 20, y: 35, w: 50, h: 16, text: 'Double-click to edit', fs: 22, color: th().fg })),
            rBtn(h, '▭ Card', 'Add Rounded Shape', () => addEl({ type: 'shape', x: 25, y: 30, w: 30, h: 25, bg: th().ac, radius: 14, text: '' })),
            rBtn(h, '● Circle', 'Add Circle', () => addEl({ type: 'shape', x: 40, y: 32, w: 16, h: 28, bg: th().ac, radius: 999, text: '' })),
            rBtn(h, '— Bar', 'Accent Line', () => addEl({ type: 'shape', x: 10, y: 24, w: 20, h: 1.8, bg: th().ac, radius: 99, text: '' }))
          ),
          rGrp(h,
            rBtn(h, '🖼 Image File', 'Upload Image', () => pickImageDataUrl(src => addEl({ type: 'img', x: 25, y: 22, w: 40, h: 45, src, radius: 10 }))),
            rBtn(h, '🖼 URL', 'Image URL', () => { const src = prompt('Image URL:', 'https://'); if (src) addEl({ type: 'img', x: 25, y: 22, w: 40, h: 45, src, radius: 10 }); }),
            rBtn(h, '⊞ Table', 'Add Slide Table', () => addEl({ type: 'table', x: 12, y: 32, w: 72, h: 40, color: th().fg, rows: [['Col A', 'Col B', 'Col C'], ['10', '20', '30'], ['40', '50', '60']] }))
          )
        ]
      },
      {
        id: 'design', label: t('design'),
        groups: () => [
          rGrp(h,
            h('span', { class: 'off-rlbl' }, 'Theme'),
            ...Object.keys(SL_THEMES).map(k => rBtn(h, k, k, () => { deck.theme = k; persist(); drawAll(); }, deck.theme === k ? 'on' : ''))
          ),
          rGrp(h,
            h('select', { class: 'off-rsel', onchange: e => { deck.ratio = e.target.value; persist(); drawStage(); } },
              [['16:9', '16:9 Widescreen'], ['4:3', '4:3 Classic']].map(([v, l]) => h('option', { value: v, selected: deck.ratio === v }, l))
            ),
            h('input', { type: 'color', class: 'off-rcol', title: 'Slide Solid Background', value: '#0f172a', oninput: e => { cur().bg = e.target.value; persist(); drawStage(); drawRail(); } }),
            rBtn(h, 'Reset BG', 'Use Theme BG', () => { delete cur().bg; persist(); drawStage(); drawRail(); })
          )
        ]
      },
      {
        id: 'transitions', label: t('transitions'),
        groups: () => [
          rGrp(h, ...['none', 'fade', 'slide', 'up', 'zoom'].map(v => rBtn(h, v.toUpperCase(), v, () => { cur().transition = v; persist(); drawStage(); }, (cur().transition || 'fade') === v ? 'on' : ''))),
          rGrp(h, rBtn(h, 'Apply to All', 'Apply transition to all slides', () => { const trV = cur().transition || 'fade'; deck.slides.forEach(s => { s.transition = trV; }); persist(); toast('Applied to all slides ✓'); }))
        ]
      },
      {
        id: 'slideshow', label: t('slideshow'),
        groups: () => [
          rGrp(h,
            rBtn(h, '▶ From Start', 'Start from Slide 1', () => startShow(0, false)),
            rBtn(h, t('from_cur'), 'Start from Current Slide', () => startShow(idx, false)),
            rBtn(h, '🗒 ' + t('presenter'), 'Presenter View with Notes & Timer', () => startShow(idx, true))
          ),
          rGrp(h,
            rBtn(h, t('exp_deck'), 'Export Standalone HTML', exportHtmlDeck),
            rBtn(h, 'JSON', 'Export Deck JSON', () => dlFile((deck.name || 'deck') + '.json', JSON.stringify(deck, null, 2), 'application/json', toast)),
            rBtn(h, 'Import JSON', 'Import Deck JSON', () => pickTextFile('.json', txt => { try { deck = migrateOldDeck(JSON.parse(txt)); idx = 0; persist(); drawAll(); toast('Deck loaded ✓'); } catch { toast('Invalid JSON'); } }))
          )
        ]
      }
    ], rTab, id => { rTab = id; });

    const titlebar = h('div', { class: 'off-titlebar' },
      h('div', { class: 'off-badge' }, 'P'),
      h('div', { class: 'off-title-wrap' },
        h('span', { class: 'off-title-kicker' }, t('esslide_kicker')),
        titleIn
      ),
      h('div', { class: 'off-qa' },
        h('button', { onclick: exportHtmlDeck }, 'HTML'),
        h('button', { class: 'off-pr', onclick: () => startShow(idx, false) }, t('present'))
      )
    );

    drawAll();
    return h('div', { class: 'off-studio mode-esslide' },
      titlebar, ribbon.el, ws,
      h('div', { class: 'off-status' }, statusLeft, h('span', { class: 'off-pill-ok' }, '✓ ' + t('saved')))
    );
  }

  // =========================================================================
  // 4) ESMAIRO VaultDB (esbase) — Access-Grade Relational Database Studio
  // =========================================================================
  const DB_TYPES = ['text', 'longtext', 'number', 'currency', 'date', 'bool', 'email', 'select', 'lookup'];

  function renderDatabase(ctx) {
    const { h, toast, lang, locDigits = x => String(x) } = ctx;
    const t = k => tr(lang, k);
    let db = LS.get('vaultdb', null);
    if (!db || !Array.isArray(db.tables) || !db.tables.length) {
      db = {
        tables: [
          {
            id: 't_dept', name: 'Departments', nextId: 4,
            fields: [
              { name: 'Name', type: 'text', required: true, desc: 'Department name' },
              { name: 'Budget', type: 'currency', desc: 'Annual budget' }
            ],
            records: [
              { _id: 1, Name: 'Engineering', Budget: 120000 },
              { _id: 2, Name: 'Design', Budget: 65000 },
              { _id: 3, Name: 'Operations', Budget: 80000 }
            ]
          },
          {
            id: 't_staff', name: 'Team', nextId: 4,
            fields: [
              { name: 'FullName', type: 'text', required: true, desc: 'Member name' },
              { name: 'Department', type: 'lookup', lookupTable: 't_dept', lookupField: 'Name', desc: 'FK -> Departments' },
              { name: 'Role', type: 'select', options: ['Lead', 'Engineer', 'Designer', 'Analyst'], desc: 'Job title' },
              { name: 'Score', type: 'number', desc: 'Performance score' },
              { name: 'Joined', type: 'date', desc: 'Start date' },
              { name: 'Active', type: 'bool', desc: 'Currently active' }
            ],
            records: [
              { _id: 1, FullName: 'Sara', Department: 'Design', Role: 'Lead', Score: 95, Joined: '2025-02-12', Active: true },
              { _id: 2, FullName: 'Reza', Department: 'Engineering', Role: 'Engineer', Score: 89, Joined: '2025-05-03', Active: true },
              { _id: 3, FullName: 'Nadia', Department: 'Operations', Role: 'Analyst', Score: 92, Joined: '2026-01-19', Active: true }
            ]
          }
        ],
        queries: [{ id: 'q1', name: 'Active Top Performers', tableId: 't_staff', logic: 'AND', rules: [{ field: 'Active', op: '=', val: 'true' }, { field: 'Score', op: '>=', val: '85' }], sortField: 'Score', sortDir: 'desc' }],
        reports: [{ id: 'r1', name: 'Department Budget Summary', tableId: 't_staff', groupBy: 'Department', aggField: 'Score', title: 'Team Performance by Department' }],
        relations: [{ id: 'rel1', fromTable: 't_staff', fromField: 'Department', toTable: 't_dept', toField: 'Name' }]
      };
    }
    db.queries = Array.isArray(db.queries) ? db.queries : [];
    db.reports = Array.isArray(db.reports) ? db.reports : [];
    db.relations = Array.isArray(db.relations) ? db.relations : [];
    db.tables.forEach(tb => {
      if (!tb.nextId) tb.nextId = (tb.records || []).length + 1;
      tb.fields = Array.isArray(tb.fields) ? tb.fields : [];
      tb.records = Array.isArray(tb.records) ? tb.records : [];
    });

    let tIdx = 0, mode = 'datasheet', q = '', fIdx = 0, sortF = '', sortDir = 'asc', activeQId = null, activeRId = null, rTab = 'home';
    const tbl = () => db.tables[tIdx] || db.tables[0];
    const persist = () => LS.set('vaultdb', db);

    const side = h('aside', { class: 'off-nav' });
    const body = h('div', { style: 'min-width:0;display:flex;flex-direction:column;gap:10px' });
    const statusLeft = h('span', {});

    const evalRule = (rec, rule) => {
      const rv = rec[rule.field];
      const s = String(rv ?? '').toLowerCase(), target = String(rule.val ?? '').toLowerCase();
      if (rule.op === 'is_empty') return rv === '' || rv == null;
      if (rule.op === 'not_empty') return rv !== '' && rv != null;
      if (rule.op === 'contains') return s.includes(target);
      if (rule.op === 'starts') return s.startsWith(target);
      const rn = toNum(rv), tn = toNum(rule.val);
      const numCmp = isFinite(rn) && isFinite(tn) && rule.val !== '' && typeof rv !== 'boolean';
      if (rule.op === '=') return numCmp ? rn === tn : s === target;
      if (rule.op === '!=') return numCmp ? rn !== tn : s !== target;
      if (rule.op === '>') return numCmp ? rn > tn : s > target;
      if (rule.op === '>=') return numCmp ? rn >= tn : s >= target;
      if (rule.op === '<') return numCmp ? rn < tn : s < target;
      if (rule.op === '<=') return numCmp ? rn <= tn : s <= target;
      return true;
    };

    const runQueryObj = qo => {
      const src = db.tables.find(x => x.id === qo.tableId) || tbl();
      let list = src.records.filter(rec => {
        if (!qo.rules || !qo.rules.length) return true;
        return qo.logic === 'OR' ? qo.rules.some(r => evalRule(rec, r)) : qo.rules.every(r => evalRule(rec, r));
      });
      if (qo.sortField) {
        list = [...list].sort((a, b) => {
          const av = a[qo.sortField], bv = b[qo.sortField];
          const an = toNum(av), bn = toNum(bv);
          const c = (isFinite(an) && isFinite(bn) && av !== '' && bv !== '') ? an - bn : String(av ?? '').localeCompare(String(bv ?? ''));
          return qo.sortDir === 'desc' ? -c : c;
        });
      }
      return { table: src, rows: list };
    };

    const filteredRecords = () => {
      const f = q.trim().toLowerCase();
      let list = tbl().records.filter(r => !f || tbl().fields.some(fd => String(r[fd.name] ?? '').toLowerCase().includes(f)));
      if (sortF) {
        list = [...list].sort((a, b) => {
          const av = a[sortF], bv = b[sortF], an = toNum(av), bn = toNum(bv);
          const c = (isFinite(an) && isFinite(bn) && av !== '' && bv !== '') ? an - bn : String(av ?? '').localeCompare(String(bv ?? ''));
          return sortDir === 'asc' ? c : -c;
        });
      }
      return list;
    };

    const fieldControl = (fd, rec, after) => {
      const val = rec[fd.name];
      if (fd.type === 'bool') return h('input', { type: 'checkbox', checked: !!val, onchange: e => { rec[fd.name] = e.target.checked; persist(); if (after) after(); } });
      if (fd.type === 'select') return h('select', { onchange: e => { rec[fd.name] = e.target.value; persist(); if (after) after(); } },
        h('option', { value: '' }, '—'),
        (fd.options || []).map(o => h('option', { value: o, selected: val === o }, o))
      );
      if (fd.type === 'lookup') {
        const lt = db.tables.find(x => x.id === fd.lookupTable);
        const lf = fd.lookupField || (lt && lt.fields[0] && lt.fields[0].name) || '';
        const opts = lt ? lt.records.map(r => String(r[lf] ?? '')) : [];
        return h('select', { onchange: e => { rec[fd.name] = e.target.value; persist(); if (after) after(); } },
          h('option', { value: '' }, '—'),
          [...new Set(opts.filter(Boolean))].map(o => h('option', { value: o, selected: String(val ?? '') === o }, o))
        );
      }
      if (fd.type === 'number' || fd.type === 'currency') return h('input', { type: 'number', value: val ?? '', oninput: e => { rec[fd.name] = e.target.value === '' ? '' : Number(e.target.value); persist(); if (after) after(); } });
      if (fd.type === 'date') return h('input', { type: 'date', value: val || '', onchange: e => { rec[fd.name] = e.target.value; persist(); } });
      if (fd.type === 'email') return h('input', { type: 'email', value: val || '', oninput: e => { rec[fd.name] = e.target.value; persist(); } });
      if (fd.type === 'longtext') return h('textarea', { rows: 2, oninput: e => { rec[fd.name] = e.target.value; persist(); } }, val || '');
      return h('input', { type: 'text', value: val ?? '', oninput: e => { rec[fd.name] = e.target.value; persist(); } });
    };

    const addRecord = () => {
      const tb = tbl();
      const rec = { _id: tb.nextId++ };
      tb.fields.forEach(fd => {
        rec[fd.name] = fd.defVal !== undefined && fd.defVal !== '' ? fd.defVal : (fd.type === 'bool' ? false : '');
      });
      tb.records.push(rec);
      fIdx = tb.records.length - 1;
      persist(); paintAll();
    };

    const exportSql = () => {
      const lines = db.tables.map(tb => {
        const cols = ['id', ...tb.fields.map(f => f.name)].map(c => `"${c.replace(/"/g, '""')}"`).join(', ');
        const createSql = `CREATE TABLE IF NOT EXISTS "${tb.name}" (${['"id" INTEGER PRIMARY KEY', ...tb.fields.map(f => `"${f.name}" ${['number', 'currency'].includes(f.type) ? 'REAL' : f.type === 'bool' ? 'INTEGER' : 'TEXT'}`)].join(', ')});`;
        const ins = tb.records.map(r => {
          const vals = [r._id, ...tb.fields.map(f => {
            const v = r[f.name];
            if (v == null || v === '') return 'NULL';
            if (f.type === 'bool') return v ? '1' : '0';
            if (f.type === 'number' || f.type === 'currency') return String(Number(v) || 0);
            return "'" + String(v).replace(/'/g, "''") + "'";
          })].join(', ');
          return `INSERT INTO "${tb.name}" (${cols}) VALUES (${vals});`;
        });
        return [createSql, ...ins].join('\n');
      }).join('\n\n');
      dlFile('vaultdb_export.sql', lines, 'application/sql', toast);
    };

    const paintSide = () => {
      side.replaceChildren(
        h('div', { class: 'off-nav-sec' }, t('tables')),
        ...db.tables.map((tb, i) => h('div', { class: 'off-nav-item' + (i === tIdx && ['datasheet', 'form', 'design'].includes(mode) ? ' on' : ''), onclick: () => { tIdx = i; fIdx = 0; if (!['datasheet', 'form', 'design'].includes(mode)) mode = 'datasheet'; paintAll(); } },
          h('span', {}, `▤ ${tb.name} (${locDigits(tb.records.length)})`),
          db.tables.length > 1 ? h('button', { class: 'off-xbtn', onclick: e => { e.stopPropagation(); db.tables.splice(i, 1); tIdx = Math.max(0, tIdx - 1); persist(); paintAll(); } }, '✕') : null
        )),
        h('div', { class: 'off-nav-sec', style: 'margin-top:8px' }, t('saved_q')),
        ...db.queries.map(qo => h('div', { class: 'off-nav-item' + (mode === 'query' && activeQId === qo.id ? ' on' : ''), onclick: () => { activeQId = qo.id; mode = 'query'; paintAll(); } },
          h('span', {}, `🔍 ${qo.name}`),
          h('button', { class: 'off-xbtn', onclick: e => { e.stopPropagation(); db.queries = db.queries.filter(x => x.id !== qo.id); persist(); paintAll(); } }, '✕')
        )),
        h('div', { class: 'off-nav-sec', style: 'margin-top:8px' }, t('saved_r')),
        ...db.reports.map(ro => h('div', { class: 'off-nav-item' + (mode === 'report' && activeRId === ro.id ? ' on' : ''), onclick: () => { activeRId = ro.id; mode = 'report'; paintAll(); } },
          h('span', {}, `📄 ${ro.name}`),
          h('button', { class: 'off-xbtn', onclick: e => { e.stopPropagation(); db.reports = db.reports.filter(x => x.id !== ro.id); persist(); paintAll(); } }, '✕')
        )),
        h('div', { class: 'off-nav-sec', style: 'margin-top:8px' }, t('relations')),
        h('div', { class: 'off-nav-item' + (mode === 'relations' ? ' on' : ''), onclick: () => { mode = 'relations'; paintAll(); } }, h('span', {}, `⛓ Diagram (${locDigits(db.relations.length)})`))
      );
    };

    const paintDatasheet = () => {
      const tb = tbl(), list = filteredRecords();
      const srch = h('input', { type: 'search', placeholder: t('search'), value: q, style: 'max-width:220px', oninput: e => { q = e.target.value; paintBody(); } });
      if (!list.length) {
        body.replaceChildren(h('div', { class: 'db-rec-nav' }, srch, rBtn(h, t('new_rec'), 'Add Record', addRecord)), h('div', { class: 'empty' }, t('empty')));
        return;
      }
      const footTds = [h('td', {}, `Total: ${locDigits(list.length)}`)];
      tb.fields.forEach(fd => {
        if (fd.type === 'number' || fd.type === 'currency') {
          const sum = list.reduce((a, r) => a + (toNum(r[fd.name]) || 0), 0);
          footTds.push(h('td', {}, (fd.type === 'currency' ? '$' : '') + locDigits(Math.round(sum * 100) / 100)));
        } else if (fd.type === 'bool') {
          footTds.push(h('td', {}, `✓ ${locDigits(list.filter(r => r[fd.name]).length)}`));
        } else footTds.push(h('td', {}, ''));
      });
      footTds.push(h('td', {}));

      const grid = h('table', { class: 'db-grid' },
        h('thead', {}, h('tr', {},
          h('th', {}, 'ID'),
          ...tb.fields.map(fd => h('th', { onclick: () => { if (sortF === fd.name) sortDir = sortDir === 'asc' ? 'desc' : 'asc'; else { sortF = fd.name; sortDir = 'asc'; } paintBody(); } }, `${fd.name}${fd.required ? ' *' : ''}${sortF === fd.name ? (sortDir === 'asc' ? ' ▲' : ' ▼') : ''}`)),
          h('th', { style: 'width:40px' }, '')
        )),
        h('tbody', {}, list.map(rec => h('tr', {},
          h('td', { class: 'db-pk' }, '#' + locDigits(rec._id)),
          ...tb.fields.map(fd => {
            const miss = fd.required && (rec[fd.name] === '' || rec[fd.name] == null);
            return h('td', { class: miss ? 'req-miss' : '' }, fieldControl(fd, rec, () => {}));
          }),
          h('td', {}, h('button', { class: 'off-xbtn', onclick: () => { tb.records = tb.records.filter(x => x._id !== rec._id); persist(); paintAll(); } }, '✕'))
        ))),
        h('tfoot', {}, h('tr', {}, footTds))
      );
      body.replaceChildren(
        h('div', { class: 'db-rec-nav' },
          h('b', {}, tb.name), srch,
          rBtn(h, t('new_rec'), 'New Record', addRecord),
          rBtn(h, 'CSV', 'Export Table CSV', () => {
            const hd = ['ID', ...tb.fields.map(f => f.name)];
            const rows = [hd, ...list.map(r => [r._id, ...tb.fields.map(f => r[f.name] ?? '')])];
            dlFile(tb.name + '.csv', fmtCsv(rows), 'text/csv', toast);
          })
        ),
        h('div', { class: 'db-scroll' }, grid)
      );
    };

    const paintForm = () => {
      const tb = tbl(), list = filteredRecords();
      if (!list.length) {
        body.replaceChildren(h('div', { class: 'db-form-card' }, h('div', { class: 'empty' }, t('empty')), rBtn(h, t('new_rec'), '', addRecord)));
        return;
      }
      fIdx = clamp(fIdx, 0, list.length - 1);
      const rec = list[fIdx];
      body.replaceChildren(h('div', { class: 'db-form-card' },
        h('div', { class: 'db-rec-nav', style: 'justify-content:space-between' },
          h('b', {}, `${tb.name} — Record ${locDigits(fIdx + 1)} of ${locDigits(list.length)} (#${locDigits(rec._id)})`),
          h('div', { class: 'row' },
            rBtn(h, '⏮', 'First', () => { fIdx = 0; paintForm(); }),
            rBtn(h, '◀', 'Prev', () => { fIdx = Math.max(0, fIdx - 1); paintForm(); }),
            rBtn(h, '▶', 'Next', () => { fIdx = Math.min(list.length - 1, fIdx + 1); paintForm(); }),
            rBtn(h, '⏭', 'Last', () => { fIdx = list.length - 1; paintForm(); }),
            rBtn(h, t('new_rec'), 'New', addRecord),
            rBtn(h, 'Duplicate', 'Duplicate Record', () => { const cp = { ...rec, _id: tb.nextId++ }; tb.records.push(cp); fIdx = tb.records.length - 1; persist(); paintAll(); }),
            rBtn(h, t('del'), 'Delete', () => { tb.records = tb.records.filter(x => x._id !== rec._id); persist(); paintAll(); }, 'danger')
          )
        ),
        ...tb.fields.map(fd => h('div', { class: 'db-form-row' },
          h('label', {}, `${fd.name}${fd.required ? ' *' : ''} `, h('small', { class: 'mu' }, `(${fd.type})`)),
          fieldControl(fd, rec)
        ))
      ));
    };

    const paintDesign = () => {
      const tb = tbl();
      const rows = tb.fields.map((fd, i) => h('tr', {},
        h('td', {}, h('input', { value: fd.name, onchange: e => {
          const oldN = fd.name, newN = e.target.value.trim();
          if (!newN || newN === oldN) return;
          fd.name = newN;
          tb.records.forEach(r => { r[newN] = r[oldN]; delete r[oldN]; });
          persist(); paintAll();
        } })),
        h('td', {}, h('select', { onchange: e => { fd.type = e.target.value; if (fd.type === 'select' && !fd.options) fd.options = ['Option 1', 'Option 2']; persist(); paintDesign(); } },
          DB_TYPES.map(tp => h('option', { value: tp, selected: fd.type === tp }, tp))
        )),
        h('td', { style: 'text-align:center' }, h('input', { type: 'checkbox', checked: !!fd.required, onchange: e => { fd.required = e.target.checked; persist(); } })),
        h('td', {}, fd.type === 'select'
          ? h('input', { placeholder: 'A, B, C', value: (fd.options || []).join(', '), onchange: e => { fd.options = e.target.value.split(',').map(x => x.trim()).filter(Boolean); persist(); } })
          : fd.type === 'lookup'
            ? h('select', { onchange: e => { const [ltId, lf] = e.target.value.split('|'); fd.lookupTable = ltId; fd.lookupField = lf; persist(); } },
                db.tables.flatMap(t2 => t2.fields.map(f2 => h('option', { value: `${t2.id}|${f2.name}`, selected: fd.lookupTable === t2.id && fd.lookupField === f2.name }, `${t2.name}.${f2.name}`)))
              )
            : h('input', { placeholder: 'Default…', value: fd.defVal || '', onchange: e => { fd.defVal = e.target.value; persist(); } })
        ),
        h('td', {}, h('input', { placeholder: 'Description…', value: fd.desc || '', onchange: e => { fd.desc = e.target.value; persist(); } })),
        h('td', {}, h('div', { class: 'row' },
          i > 0 ? rBtn(h, '↑', 'Move Up', () => { [tb.fields[i - 1], tb.fields[i]] = [tb.fields[i], tb.fields[i - 1]]; persist(); paintDesign(); }) : null,
          rBtn(h, '✕', 'Delete Field', () => { tb.fields.splice(i, 1); persist(); paintAll(); }, 'danger')
        ))
      ));

      body.replaceChildren(h('div', { class: 'db-design-card' },
        h('div', { class: 'row', style: 'justify-content:space-between' },
          h('b', {}, `Table Design — ${tb.name}`),
          rBtn(h, t('add_field'), 'Add Field', () => {
            const nm = 'Field' + (tb.fields.length + 1);
            tb.fields.push({ name: nm, type: 'text', required: false, desc: '' });
            persist(); paintDesign();
          })
        ),
        h('div', { class: 'db-scroll' }, h('table', { class: 'db-grid' },
          h('thead', {}, h('tr', {}, ['Field Name', 'Data Type', 'Req', 'Options / Lookup / Default', 'Description', ''].map(x => h('th', {}, x)))),
          h('tbody', {}, h('tr', {}, h('td', { class: 'db-pk' }, '🔑 ID'), h('td', {}, 'autonumber (PK)'), h('td', { style: 'text-align:center' }, '✓'), h('td', {}, 'Auto-increment'), h('td', {}, 'Primary Key'), h('td', {})), ...rows)
        ))
      ));
    };

    const paintQuery = () => {
      if (!db.queries.length) {
        db.queries.push({ id: uid('q'), name: 'Query 1', tableId: tbl().id, logic: 'AND', rules: [], sortField: '', sortDir: 'asc' });
      }
      const qo = db.queries.find(x => x.id === activeQId) || db.queries[0];
      activeQId = qo.id;
      const src = db.tables.find(x => x.id === qo.tableId) || tbl();
      const res = runQueryObj(qo);

      body.replaceChildren(h('div', { class: 'db-query-card' },
        h('div', { class: 'row', style: 'justify-content:space-between' },
          h('div', { class: 'row' },
            h('input', { value: qo.name, style: 'font-weight:700;max-width:210px', oninput: e => { qo.name = e.target.value; persist(); paintSide(); } }),
            h('select', { class: 'off-rsel', onchange: e => { qo.tableId = e.target.value; qo.rules = []; persist(); paintQuery(); } },
              db.tables.map(tb => h('option', { value: tb.id, selected: qo.tableId === tb.id }, tb.name))
            ),
            h('select', { class: 'off-rsel', onchange: e => { qo.logic = e.target.value; persist(); paintQuery(); } },
              ['AND', 'OR'].map(lg => h('option', { value: lg, selected: qo.logic === lg }, lg))
            )
          ),
          h('div', { class: 'row' },
            rBtn(h, '+ Rule', 'Add Filter Rule', () => { const f0 = src.fields[0] ? src.fields[0].name : ''; qo.rules.push({ field: f0, op: '=', val: '' }); persist(); paintQuery(); }),
            rBtn(h, 'CSV', 'Export Query CSV', () => {
              const hd = ['ID', ...src.fields.map(f => f.name)];
              dlFile(qo.name + '.csv', fmtCsv([hd, ...res.rows.map(r => [r._id, ...src.fields.map(f => r[f.name] ?? '')])]), 'text/csv', toast);
            })
          )
        ),
        ...(qo.rules || []).map((rl, ri) => h('div', { class: 'db-rule' },
          h('select', { class: 'off-rsel', onchange: e => { rl.field = e.target.value; persist(); paintQuery(); } },
            src.fields.map(f => h('option', { value: f.name, selected: rl.field === f.name }, f.name))
          ),
          h('select', { class: 'off-rsel', onchange: e => { rl.op = e.target.value; persist(); paintQuery(); } },
            [['=', '='], ['!=', '≠'], ['>', '>'], ['>=', '≥'], ['<', '<'], ['<=', '≤'], ['contains', 'contains'], ['starts', 'starts with'], ['is_empty', 'is empty'], ['not_empty', 'not empty']].map(([v, l]) => h('option', { value: v, selected: rl.op === v }, l))
          ),
          h('input', { value: rl.val || '', placeholder: 'Value…', style: 'max-width:160px', onchange: e => { rl.val = e.target.value; persist(); paintQuery(); } }),
          rBtn(h, '✕', 'Remove', () => { qo.rules.splice(ri, 1); persist(); paintQuery(); }, 'danger')
        )),
        h('div', { class: 'row' },
          h('span', { class: 'off-rlbl' }, 'Sort by:'),
          h('select', { class: 'off-rsel', onchange: e => { qo.sortField = e.target.value; persist(); paintQuery(); } },
            h('option', { value: '' }, 'None'),
            src.fields.map(f => h('option', { value: f.name, selected: qo.sortField === f.name }, f.name))
          ),
          h('select', { class: 'off-rsel', onchange: e => { qo.sortDir = e.target.value; persist(); paintQuery(); } },
            [['asc', 'Ascending'], ['desc', 'Descending']].map(([v, l]) => h('option', { value: v, selected: qo.sortDir === v }, l))
          ),
          h('b', { style: 'margin-inline-start:auto;color:var(--off-ac)' }, `${locDigits(res.rows.length)} matching row(s)`)
        ),
        h('div', { class: 'db-scroll' }, h('table', { class: 'db-grid' },
          h('thead', {}, h('tr', {}, h('th', {}, 'ID'), ...src.fields.map(f => h('th', {}, f.name)))),
          h('tbody', {}, res.rows.map(r => h('tr', {}, h('td', { class: 'db-pk' }, '#' + locDigits(r._id)), ...src.fields.map(f => h('td', {}, String(r[f.name] ?? ''))))))
        ))
      ));
    };

    const paintReport = () => {
      if (!db.reports.length) {
        db.reports.push({ id: uid('r'), name: 'Report 1', tableId: tbl().id, groupBy: '', aggField: '', title: tbl().name + ' Report' });
      }
      const ro = db.reports.find(x => x.id === activeRId) || db.reports[0];
      activeRId = ro.id;
      const src = db.tables.find(x => x.id === ro.tableId) || tbl();
      const numFields = src.fields.filter(f => f.type === 'number' || f.type === 'currency');
      const aggF = ro.aggField || (numFields[0] && numFields[0].name) || '';
      const groups = new Map();
      src.records.forEach(r => {
        const g = ro.groupBy ? String(r[ro.groupBy] || '(Blank)') : 'All Records';
        if (!groups.has(g)) groups.set(g, []);
        groups.get(g).push(r);
      });

      const grpRows = Array.from(groups.entries()).map(([gName, recs]) => {
        const nums = aggF ? recs.map(r => toNum(r[aggF])).filter(n => isFinite(n)) : [];
        const sum = nums.reduce((a, b) => a + b, 0);
        const avg = nums.length ? sum / nums.length : 0;
        const mn = nums.length ? Math.min(...nums) : 0;
        const mx = nums.length ? Math.max(...nums) : 0;
        return { gName, count: recs.length, sum, avg, mn, mx };
      });

      const reportHtml = `<h1>${escHtml(ro.title || ro.name)}</h1><p>Table: ${escHtml(src.name)} · Generated ${new Date().toLocaleString()}</p><table><thead><tr><th>Group</th><th>Count</th>${aggF ? `<th>Sum (${escHtml(aggF)})</th><th>Avg</th><th>Min</th><th>Max</th>` : ''}</tr></thead><tbody>${grpRows.map(g => `<tr><td>${escHtml(g.gName)}</td><td>${g.count}</td>${aggF ? `<td>${Math.round(g.sum * 100) / 100}</td><td>${Math.round(g.avg * 100) / 100}</td><td>${g.mn}</td><td>${g.mx}</td>` : ''}</tr>`).join('')}</tbody></table>`;

      body.replaceChildren(h('div', { class: 'db-report-card' },
        h('div', { class: 'row', style: 'justify-content:space-between' },
          h('div', { class: 'row' },
            h('input', { value: ro.title || ro.name, style: 'font-weight:700;max-width:240px', oninput: e => { ro.title = e.target.value; ro.name = e.target.value; persist(); paintSide(); } }),
            h('select', { class: 'off-rsel', onchange: e => { ro.tableId = e.target.value; ro.groupBy = ''; ro.aggField = ''; persist(); paintReport(); } },
              db.tables.map(tb => h('option', { value: tb.id, selected: ro.tableId === tb.id }, tb.name))
            ),
            h('select', { class: 'off-rsel', onchange: e => { ro.groupBy = e.target.value; persist(); paintReport(); } },
              h('option', { value: '' }, 'No Grouping'),
              src.fields.map(f => h('option', { value: f.name, selected: ro.groupBy === f.name }, 'Group: ' + f.name))
            ),
            numFields.length ? h('select', { class: 'off-rsel', onchange: e => { ro.aggField = e.target.value; persist(); paintReport(); } },
              numFields.map(f => h('option', { value: f.name, selected: aggF === f.name }, 'Stats: ' + f.name))
            ) : null
          ),
          h('div', { class: 'row' },
            rBtn(h, '🖨 Print / PDF', 'Print Report', () => printHtml(ro.name, reportHtml, '', toast)),
            rBtn(h, 'HTML', 'Export Report HTML', () => dlFile(ro.name + '.html', `<!doctype html><html><head><meta charset="utf-8"><title>${escHtml(ro.name)}</title><style>body{font-family:system-ui;padding:30px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #cbd5e1;padding:8px}</style></head><body>${reportHtml}</body></html>`, 'text/html', toast))
          )
        ),
        h('div', { class: 'db-kpi-row' },
          h('div', { class: 'db-kpi' }, h('small', {}, 'Records'), h('b', {}, locDigits(src.records.length))),
          h('div', { class: 'db-kpi' }, h('small', {}, 'Groups'), h('b', {}, locDigits(grpRows.length))),
          aggF ? h('div', { class: 'db-kpi' }, h('small', {}, `Sum (${aggF})`), h('b', {}, locDigits(Math.round(grpRows.reduce((a, b) => a + b.sum, 0) * 100) / 100))) : null
        ),
        h('div', { class: 'db-scroll' }, h('table', { class: 'db-grid' },
          h('thead', {}, h('tr', {}, ['Group', 'Count', ...(aggF ? [`Sum (${aggF})`, 'Avg', 'Min', 'Max'] : [])].map(x => h('th', {}, x)))),
          h('tbody', {}, grpRows.map(g => h('tr', {},
            h('td', {}, h('b', {}, g.gName)),
            h('td', {}, locDigits(g.count)),
            ...(aggF ? [
              h('td', {}, locDigits(Math.round(g.sum * 100) / 100)),
              h('td', {}, locDigits(Math.round(g.avg * 100) / 100)),
              h('td', {}, locDigits(g.mn)),
              h('td', {}, locDigits(g.mx))
            ] : [])
          )))
        ))
      ));
    };

    const paintRelations = () => {
      const fromTblSel = h('select', { class: 'off-rsel' }, db.tables.map(tb => h('option', { value: tb.id }, tb.name)));
      const fromFieldSel = h('select', { class: 'off-rsel' });
      const toTblSel = h('select', { class: 'off-rsel' }, db.tables.map(tb => h('option', { value: tb.id }, tb.name)));
      const toFieldSel = h('select', { class: 'off-rsel' });
      const fillF = (ts, fs) => {
        const tb = db.tables.find(x => x.id === ts.value);
        fs.replaceChildren(...(tb ? tb.fields.map(f => h('option', { value: f.name }, f.name)) : []));
      };
      fromTblSel.onchange = () => fillF(fromTblSel, fromFieldSel);
      toTblSel.onchange = () => fillF(toTblSel, toFieldSel);
      fillF(fromTblSel, fromFieldSel);
      fillF(toTblSel, toFieldSel);

      body.replaceChildren(h('div', { class: 'db-rel-card' },
        h('div', { class: 'row', style: 'justify-content:space-between' }, h('b', {}, 'Schema & Relationships')),
        h('div', { class: 'db-rule' },
          fromTblSel, h('span', {}, '.'), fromFieldSel, h('span', {}, '→'), toTblSel, h('span', {}, '.'), toFieldSel,
          rBtn(h, t('add_rel'), 'Link Tables (wires Lookup dropdown)', () => {
            if (!fromTblSel.value || !toTblSel.value || !fromFieldSel.value || !toFieldSel.value) return;
            db.relations.push({ id: uid('rel'), fromTable: fromTblSel.value, fromField: fromFieldSel.value, toTable: toTblSel.value, toField: toFieldSel.value });
            const ft = db.tables.find(x => x.id === fromTblSel.value);
            const ff = ft && ft.fields.find(f => f.name === fromFieldSel.value);
            if (ff) { ff.type = 'lookup'; ff.lookupTable = toTblSel.value; ff.lookupField = toFieldSel.value; }
            persist(); paintRelations(); paintSide(); toast('Relationship wired ✓');
          })
        ),
        h('div', { class: 'db-rel-canvas' },
          h('div', { class: 'db-rel-nodes' }, db.tables.map(tb =>
            h('div', { class: 'db-rel-box' },
              h('h4', {}, `${tb.name} (${locDigits(tb.records.length)})`),
              h('ul', {},
                h('li', {}, h('span', {}, '🔑 ID'), h('small', { style: 'opacity:.65' }, 'PK')),
                ...tb.fields.map(f => h('li', {}, h('span', {}, f.name), h('small', { style: 'opacity:.65' }, f.type === 'lookup' ? 'FK' : f.type)))
              )
            )
          ))
        ),
        ...db.relations.map((rel, i) => {
          const ft = db.tables.find(x => x.id === rel.fromTable), tt = db.tables.find(x => x.id === rel.toTable);
          return h('div', { class: 'db-rule', style: 'justify-content:space-between' },
            h('span', {}, `⛓ ${(ft && ft.name) || rel.fromTable}.${rel.fromField}  →  ${(tt && tt.name) || rel.toTable}.${rel.toField}`),
            rBtn(h, '✕', 'Remove Relation', () => { db.relations.splice(i, 1); persist(); paintRelations(); }, 'danger')
          );
        })
      ));
    };

    const paintBody = () => {
      if (mode === 'form') paintForm();
      else if (mode === 'design') paintDesign();
      else if (mode === 'query') paintQuery();
      else if (mode === 'report') paintReport();
      else if (mode === 'relations') paintRelations();
      else paintDatasheet();
      statusLeft.textContent = `${locDigits(db.tables.length)} table(s) · ${locDigits(db.queries.length)} query(s) · ${locDigits(db.reports.length)} report(s) · ${locDigits(db.relations.length)} relation(s)`;
    };

    const paintAll = () => { paintSide(); paintBody(); };

    const ribbon = makeRibbon(h, [
      {
        id: 'home', label: t('home'),
        groups: () => [
          rGrp(h,
            rBtn(h, t('tbl_view'), 'Datasheet', () => { mode = 'datasheet'; paintAll(); }, mode === 'datasheet' ? 'on' : ''),
            rBtn(h, t('form_view'), 'Form View', () => { mode = 'form'; paintAll(); }, mode === 'form' ? 'on' : ''),
            rBtn(h, t('design_view'), 'Table Design', () => { mode = 'design'; paintAll(); }, mode === 'design' ? 'on' : '')
          ),
          rGrp(h, rBtn(h, t('new_rec'), 'New Record', addRecord))
        ]
      },
      {
        id: 'create', label: t('create'),
        groups: () => [
          rGrp(h,
            rBtn(h, t('new_tbl'), 'Create Table', () => {
              const nm = prompt('New table name:', 'Table' + (db.tables.length + 1));
              if (!nm || !nm.trim()) return;
              db.tables.push({ id: uid('t'), name: nm.trim(), nextId: 1, fields: [{ name: 'Title', type: 'text', required: true }, { name: 'Value', type: 'number' }, { name: 'Active', type: 'bool' }], records: [] });
              tIdx = db.tables.length - 1; mode = 'design'; persist(); paintAll();
            }),
            rBtn(h, '+ Query', 'New Query', () => {
              const qo = { id: uid('q'), name: 'Query ' + (db.queries.length + 1), tableId: tbl().id, logic: 'AND', rules: [], sortField: '', sortDir: 'asc' };
              db.queries.push(qo); activeQId = qo.id; mode = 'query'; persist(); paintAll();
            }),
            rBtn(h, '+ Report', 'New Report', () => {
              const ro = { id: uid('r'), name: 'Report ' + (db.reports.length + 1), tableId: tbl().id, groupBy: '', aggField: '', title: tbl().name + ' Report' };
              db.reports.push(ro); activeRId = ro.id; mode = 'report'; persist(); paintAll();
            })
          )
        ]
      },
      {
        id: 'queries', label: t('queries'),
        groups: () => [rGrp(h, rBtn(h, '🔍 Query Builder', 'Open Queries', () => { mode = 'query'; paintAll(); }, mode === 'query' ? 'on' : ''))]
      },
      {
        id: 'reports', label: t('reports'),
        groups: () => [rGrp(h, rBtn(h, '📄 Reports', 'Open Reports', () => { mode = 'report'; paintAll(); }, mode === 'report' ? 'on' : ''))]
      },
      {
        id: 'relations', label: t('relations'),
        groups: () => [rGrp(h, rBtn(h, '⛓ Relationships', 'Schema Diagram', () => { mode = 'relations'; paintAll(); }, mode === 'relations' ? 'on' : ''))]
      },
      {
        id: 'data', label: t('data'),
        groups: () => [
          rGrp(h,
            rBtn(h, t('imp_csv'), 'Import CSV into Table', () => pickTextFile('.csv,.txt', txt => {
              const rows = parseCsv(txt);
              if (!rows.length) return;
              const headers = rows[0].map((x, i) => x.trim() || ('Col' + (i + 1)));
              const tb = tbl();
              tb.fields = headers.map(n => ({ name: n, type: 'text' }));
              tb.records = rows.slice(1).map((r, i) => {
                const rec = { _id: i + 1 };
                headers.forEach((hd, ci) => { rec[hd] = r[ci] ?? ''; });
                return rec;
              });
              tb.nextId = tb.records.length + 1;
              persist(); paintAll(); toast('CSV imported ✓');
            })),
            rBtn(h, t('exp_sql'), 'Export SQL Script', exportSql),
            rBtn(h, t('exp_json'), 'Export Database JSON', () => dlFile('vaultdb.json', JSON.stringify(db, null, 2), 'application/json', toast)),
            rBtn(h, t('imp_json'), 'Import Database JSON', () => pickTextFile('.json', txt => {
              try {
                const parsed = JSON.parse(txt);
                if (Array.isArray(parsed.tables) && parsed.tables.length) { db = parsed; tIdx = 0; mode = 'datasheet'; persist(); paintAll(); toast('Database loaded ✓'); }
              } catch { toast('Invalid JSON'); }
            }))
          )
        ]
      }
    ], rTab, id => { rTab = id; });

    const titlebar = h('div', { class: 'off-titlebar' },
      h('div', { class: 'off-badge' }, 'V'),
      h('div', { class: 'off-title-wrap' },
        h('span', { class: 'off-title-kicker' }, t('esbase_kicker')),
        h('b', { style: 'font-size:15px' }, tbl().name)
      ),
      h('div', { class: 'off-qa' },
        h('button', { onclick: exportSql }, 'SQL'),
        h('button', { class: 'off-pr', onclick: addRecord }, t('new_rec'))
      )
    );

    paintAll();
    return h('div', { class: 'off-studio mode-esbase' },
      titlebar, ribbon.el,
      h('div', { class: 'off-ws' }, side, body),
      h('div', { class: 'off-status' }, statusLeft, h('span', { class: 'off-pill-ok' }, '✓ ' + t('saved')))
    );
  }

  function renderApp(key, ctx) {
    clearCleanup();
    if (key === 'esdoc') return renderDocs(ctx);
    if (key === 'essheet') return renderSheets(ctx);
    if (key === 'esslide') return renderSlides(ctx);
    if (key === 'esbase') return renderDatabase(ctx);
    return ctx.h('div', { class: 'empty' }, '—');
  }

  const API = {
    META, renderApp, clearCleanup, handleBack: () => _back ? _back() : false,
    _engine: { parseCsv, fmtCsv, evalWorkbookCell, colName, refToRC, matchCriteria }
  };

  if (typeof window !== 'undefined') window.ESMAIRO_OFFICE = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
