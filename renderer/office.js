// ESMAIRO Hub — Original Offline Productivity Suite (Zero third-party branding/trademarks)
// 4 original apps: ESMAIRO Docs (esdoc), ESMAIRO Sheets (essheet), ESMAIRO Slides (esslide), ESMAIRO VaultDB (esbase)
(() => {
  'use strict';

  const META = [
    ['esdoc', 'esdoc', 'prod'],
    ['essheet', 'essheet', 'prod'],
    ['esslide', 'esslide', 'prod'],
    ['esbase', 'esbase', 'prod']
  ];

  const LS = {
    get: (k, d) => { try { const v = localStorage.getItem('esoff_' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set: (k, v) => { try { localStorage.setItem('esoff_' + k, JSON.stringify(v)); } catch {} }
  };

  let _cleanups = [];
  const onClean = fn => { if (typeof fn === 'function') _cleanups.push(fn); };
  const clearCleanup = () => { const a = _cleanups; _cleanups = []; a.forEach(f => { try { f(); } catch {} }); };

  const dlText = (name, text, mime = 'text/plain;charset=utf-8') => {
    try {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([text], { type: mime }));
      a.download = name; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch {}
  };
  const pickFile = (accept, onRead) => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = accept;
    inp.onchange = () => {
      const f = inp.files && inp.files[0]; if (!f) return;
      const r = new FileReader(); r.onload = () => onRead(String(r.result || ''), f.name); r.readAsText(f);
    };
    inp.click();
  };

  const L = {
    en: {
      esdoc_desc: 'Write formatted documents, reports, and notes with tables, headings, page preview, Print/PDF, and HTML/TXT export.',
      essheet_desc: 'Build spreadsheets with live formulas (=SUM, =AVG, =MIN, =MAX, =COUNT, =IF, =A1+B2), multiple sheets, and CSV import/export.',
      esslide_desc: 'Design clean slide decks with themes, speaker notes, reorderable slides, HTML deck export, and fullscreen presenter mode.',
      esbase_desc: 'Create structured databases with typed fields (Text, Number, Date, Checkbox, Select), table & form views, search, and CSV/JSON export.',
      new_doc: 'New Doc', open: 'Open', save_html: 'Export HTML', save_txt: 'Export TXT', print_pdf: 'Print / PDF',
      words: 'Words', chars: 'Chars', table: 'Table', hr: 'Divider', link: 'Link', img: 'Image URL',
      new_sheet: '+ Sheet', add_row: '+ Row', add_col: '+ Col', imp_csv: 'Import CSV', exp_csv: 'Export CSV',
      formula_ph: 'Enter value or formula (e.g. =SUM(A1:A5))', sum: 'Sum', avg: 'Avg', count: 'Count',
      new_slide: '+ Slide', dup_slide: 'Duplicate', del_slide: 'Delete', present: '▶ Present', exp_deck: 'Export Deck',
      title: 'Title', subtitle: 'Subtitle', body: 'Slide Content (one bullet per line)', notes: 'Speaker Notes', theme: 'Theme',
      new_tbl: '+ Table', new_rec: '+ Record', add_field: '+ Field', tbl_view: 'Table', form_view: 'Form',
      search: 'Search…', exp_json: 'Export JSON', imp_json: 'Import JSON', del: 'Delete', save: 'Save',
      field_name: 'Field name', field_type: 'Type', options_ph: 'Options (comma-separated)', empty: 'No records yet',
      prev: 'Prev', next: 'Next', exit: 'Exit'
    },
    fa: {
      esdoc_desc: 'ویرایشگر اسناد متنی با قالب‌بندی کامل، جدول، عنوان‌ها، چاپ/PDF و خروجی HTML/TXT — کاملاً آفلاین و اختصاصی.',
      essheet_desc: 'صفحه‌گسترده با فرمول‌های زنده (=SUM, =AVG, =MIN, =MAX, =COUNT, =IF, =A1+B2)، چند برگه، و ورود/خروج CSV.',
      esslide_desc: 'طراحی ارائه و اسلایدشو با ۶ قالب مدرن، یادداشت ارائه‌دهنده، خروجی HTML و حالت ارائه تمام‌صفحه.',
      esbase_desc: 'پایگاه‌داده ساخت‌یافته با فیلدهای نوع‌دار (متن، عدد، تاریخ، بله/خیر، لیست انتخابی)، نمای جدولی و فرمی، جستجو و خروجی CSV/JSON.',
      new_doc: 'سند جدید', open: 'باز کردن', save_html: 'خروجی HTML', save_txt: 'خروجی TXT', print_pdf: 'چاپ / PDF',
      words: 'کلمه', chars: 'کاراکتر', table: 'جدول', hr: 'خط جداکننده', link: 'لینک', img: 'آدرس تصویر',
      new_sheet: '+ برگه', add_row: '+ سطر', add_col: '+ ستون', imp_csv: 'ورود CSV', exp_csv: 'خروجی CSV',
      formula_ph: 'مقدار یا فرمول (مثال: =SUM(A1:A5))', sum: 'مجموع', avg: 'میانگین', count: 'تعداد',
      new_slide: '+ اسلاید', dup_slide: 'کپی', del_slide: 'حذف', present: '▶ شروع ارائه', exp_deck: 'خروجی HTML',
      title: 'عنوان', subtitle: 'زیرعنوان', body: 'متن اسلاید (هر خط یک مورد)', notes: 'یادداشت ارائه‌دهنده', theme: 'قالب',
      new_tbl: '+ جدول', new_rec: '+ رکورد', add_field: '+ ستون', tbl_view: 'نمایش جدولی', form_view: 'نمایش فرمی',
      search: 'جستجو…', exp_json: 'خروجی JSON', imp_json: 'ورود JSON', del: 'حذف', save: 'ذخیره',
      field_name: 'نام فیلد', field_type: 'نوع', options_ph: 'گزینه‌ها (با کاما جدا کنید)', empty: 'هنوز رکوردی ثبت نشده',
      prev: 'قبلی', next: 'بعدی', exit: 'خروج'
    },
    ar: {
      esdoc_desc: 'محرر مستندات متكامل مع التنسيق والجداول والعناوين والطباعة/PDF وتصدير HTML/TXT.',
      essheet_desc: 'جداول بيانات مع صيغ مباشرة (=SUM, =AVG, =MIN, =MAX, =COUNT, =IF, =A1+B2) وأوراق متعددة واستيراد/تصدير CSV.',
      esslide_desc: 'تصميم عروض شرائح مع 6 قوالب أنيقة وملاحظات المتحدث وتصدير HTML ووضع العرض بملء الشاشة.',
      esbase_desc: 'قواعد بيانات منظمة بحقول محددة النوع وعرض جدول ونموذج وبحث وتصدير CSV/JSON.',
      new_doc: 'مستند جديد', open: 'فتح', save_html: 'تصدير HTML', save_txt: 'تصدير TXT', print_pdf: 'طباعة / PDF',
      words: 'كلمات', chars: 'أحرف', table: 'جدول', hr: 'فاصل', link: 'رابط', img: 'رابط صورة',
      new_sheet: '+ ورقة', add_row: '+ صف', add_col: '+ عمود', imp_csv: 'استيراد CSV', exp_csv: 'تصدير CSV',
      formula_ph: 'قيمة أو صيغة (مثال: =SUM(A1:A5))', sum: 'المجموع', avg: 'المتوسط', count: 'العدد',
      new_slide: '+ شريحة', dup_slide: 'تكرار', del_slide: 'حذف', present: '▶ عرض', exp_deck: 'تصدير العرض',
      title: 'العنوان', subtitle: 'عنوان فرعي', body: 'محتوى الشريحة (سطر لكل بند)', notes: 'ملاحظات المتحدث', theme: 'السمة',
      new_tbl: '+ جدول', new_rec: '+ سجل', add_field: '+ حقل', tbl_view: 'جدول', form_view: 'نموذج',
      search: 'بحث…', exp_json: 'تصدير JSON', imp_json: 'استيراد JSON', del: 'حذف', save: 'حفظ',
      field_name: 'اسم الحقل', field_type: 'النوع', options_ph: 'خيارات مفصولة بفاصلة', empty: 'لا توجد سجلات بعد',
      prev: 'السابق', next: 'التالي', exit: 'خروج'
    }
  };
  const tr = (lang, k) => (L[lang] && L[lang][k]) || L.en[k] || k;

  // =========================================================================
  // 1) ESMAIRO Docs (esdoc) — Rich document studio
  // =========================================================================
  function renderDocs(ctx) {
    const { h, toast, lang, locDigits = x => String(x) } = ctx;
    const t = k => tr(lang, k);
    let docs = LS.get('docs', [{ id: 'd1', name: 'Untitled Document', html: '<h1>ESMAIRO Docs</h1><p>Start writing your document here…</p>', updated: Date.now() }]);
    if (!docs.length) docs = [{ id: 'd1', name: 'Untitled Document', html: '', updated: Date.now() }];
    let curId = LS.get('docs_cur', docs[0].id);
    if (!docs.some(d => d.id === curId)) curId = docs[0].id;
    const cur = () => docs.find(d => d.id === curId) || docs[0];
    const persist = () => { LS.set('docs', docs); LS.set('docs_cur', curId); };

    const titleIn = h('input', { class: 'off-title-in', value: cur().name, oninput: e => { cur().name = e.target.value; cur().updated = Date.now(); persist(); paintList(); } });
    const page = h('div', { class: 'esdoc-page', contenteditable: 'true', dir: 'auto' });
    page.innerHTML = cur().html || '';
    const stats = h('span', { class: 'off-stats' });
    const docList = h('div', { class: 'off-side-list' });

    const updStats = () => {
      const txt = (page.innerText || '').trim();
      const wc = txt ? txt.split(/\s+/).length : 0;
      stats.textContent = `${t('words')}: ${locDigits(wc)} · ${t('chars')}: ${locDigits(txt.length)}`;
    };
    const saveContent = () => { cur().html = page.innerHTML; cur().updated = Date.now(); persist(); updStats(); };
    page.addEventListener('input', saveContent);

    const exec = (cmd, val = null) => { page.focus(); try { document.execCommand(cmd, false, val); } catch {} saveContent(); };
    const paintList = () => {
      docList.replaceChildren(...docs.map(d =>
        h('div', { class: 'off-side-item' + (d.id === curId ? ' on' : ''), onclick: () => { curId = d.id; titleIn.value = d.name; page.innerHTML = d.html || ''; persist(); paintList(); updStats(); } },
          h('span', {}, d.name || 'Untitled'),
          docs.length > 1 ? h('button', { class: 'ut-x', onclick: e => { e.stopPropagation(); docs = docs.filter(x => x.id !== d.id); if (curId === d.id) curId = docs[0].id; titleIn.value = cur().name; page.innerHTML = cur().html || ''; persist(); paintList(); updStats(); } }, '✕') : null
        )
      ));
    };

    const tb = (lbl, title, fn, cls = '') => h('button', { type: 'button', class: 'off-tb-btn ' + cls, title, onclick: fn }, lbl);
    const toolbar = h('div', { class: 'off-toolbar' },
      tb('↶', 'Undo', () => exec('undo')),
      tb('↷', 'Redo', () => exec('redo')),
      h('span', { class: 'off-sep' }),
      h('select', { class: 'off-sel', onchange: e => exec('formatBlock', e.target.value) },
        h('option', { value: 'P' }, 'Paragraph'), h('option', { value: 'H1' }, 'Heading 1'),
        h('option', { value: 'H2' }, 'Heading 2'), h('option', { value: 'H3' }, 'Heading 3'),
        h('option', { value: 'BLOCKQUOTE' }, 'Quote')
      ),
      h('select', { class: 'off-sel', onchange: e => exec('fontSize', e.target.value) },
        [['2', '12px'], ['3', '14px'], ['4', '16px'], ['5', '20px'], ['6', '26px'], ['7', '34px']].map(([v, l]) => h('option', { value: v, selected: v === '3' }, l))
      ),
      h('span', { class: 'off-sep' }),
      tb('B', 'Bold', () => exec('bold'), 'b'),
      tb('I', 'Italic', () => exec('italic'), 'i'),
      tb('U', 'Underline', () => exec('underline'), 'u'),
      tb('S', 'Strike', () => exec('strikeThrough'), 's'),
      h('input', { type: 'color', class: 'off-col', title: 'Text color', value: '#e2e8f0', oninput: e => exec('foreColor', e.target.value) }),
      h('input', { type: 'color', class: 'off-col', title: 'Highlight', value: '#334155', oninput: e => exec('hiliteColor', e.target.value) }),
      h('span', { class: 'off-sep' }),
      tb('≡L', 'Align Left', () => exec('justifyLeft')),
      tb('≡C', 'Center', () => exec('justifyCenter')),
      tb('≡R', 'Align Right', () => exec('justifyRight')),
      tb('• List', 'Bullets', () => exec('insertUnorderedList')),
      tb('1. List', 'Numbered', () => exec('insertOrderedList')),
      h('span', { class: 'off-sep' }),
      tb('⊞ ' + t('table'), 'Insert Table', () => exec('insertHTML', '<table border="1" style="border-collapse:collapse;width:100%;margin:8px 0"><tr><th style="padding:6px">Col 1</th><th style="padding:6px">Col 2</th><th style="padding:6px">Col 3</th></tr><tr><td style="padding:6px">—</td><td style="padding:6px">—</td><td style="padding:6px">—</td></tr><tr><td style="padding:6px">—</td><td style="padding:6px">—</td><td style="padding:6px">—</td></tr></table>')),
      tb('― ' + t('hr'), 'Divider', () => exec('insertHorizontalRule')),
      tb('🔗 ' + t('link'), 'Link', () => { const u = prompt('URL:', 'https://'); if (u) exec('createLink', u); }),
      tb('🖼 ' + t('img'), 'Image URL', () => { const u = prompt('Image URL:', 'https://'); if (u) exec('insertImage', u); })
    );

    const head = h('div', { class: 'off-head' },
      h('div', { class: 'off-brand esdoc' }, 'D'),
      titleIn,
      h('button', { onclick: () => { const id = 'd' + Date.now(); docs.unshift({ id, name: 'Document ' + (docs.length + 1), html: '<h1>New Document</h1><p></p>', updated: Date.now() }); curId = id; titleIn.value = cur().name; page.innerHTML = cur().html; persist(); paintList(); updStats(); } }, '＋ ' + t('new_doc')),
      h('button', { onclick: () => pickFile('.html,.htm,.txt,.md', (txt, fn) => { const id = 'd' + Date.now(); docs.unshift({ id, name: fn.replace(/\.[^.]+$/, ''), html: /\.html?$/i.test(fn) ? txt : '<pre>' + txt.replace(/</g, '&lt;') + '</pre>', updated: Date.now() }); curId = id; titleIn.value = cur().name; page.innerHTML = cur().html; persist(); paintList(); updStats(); }) }, '📂 ' + t('open')),
      h('button', { onclick: () => dlText((cur().name || 'doc') + '.html', `<!doctype html><html><head><meta charset="utf-8"><title>${cur().name}</title><style>body{font-family:system-ui;max-width:820px;margin:40px auto;line-height:1.7;padding:0 20px}</style></head><body>${cur().html}</body></html>`, 'text/html') }, t('save_html')),
      h('button', { onclick: () => dlText((cur().name || 'doc') + '.txt', page.innerText || '') }, t('save_txt')),
      h('button', { class: 'pr', onclick: () => { const w = window.open('', '_blank', 'width=860,height=640'); if (w) { w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${cur().name}</title><style>body{font-family:system-ui;padding:32px;line-height:1.7}</style></head><body>${cur().html}</body></html>`); w.document.close(); w.focus(); w.print(); } else toast('Print popup blocked'); } }, '🖨 ' + t('print_pdf'))
    );

    paintList(); updStats();
    return h('div', { class: 'off-app' },
      h('p', { class: 'ut-desc' }, t('esdoc_desc')),
      head,
      toolbar,
      h('div', { class: 'off-body' },
        h('aside', { class: 'off-side' }, docList),
        h('div', { class: 'esdoc-canvas' }, page)
      ),
      h('div', { class: 'off-foot' }, stats)
    );
  }

  // =========================================================================
  // 2) ESMAIRO Sheets (essheet) — Live formula spreadsheet engine
  // =========================================================================
  const colName = c => { let s = '', n = c + 1; while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); } return s; };
  const refToRC = ref => {
    const m = /^([A-Z]+)(\d+)$/i.exec(ref.trim()); if (!m) return null;
    let c = 0; for (const ch of m[1].toUpperCase()) c = c * 26 + (ch.charCodeAt(0) - 64);
    return [parseInt(m[2], 10) - 1, c - 1];
  };
  function evalCell(cells, r, c, seen = new Set()) {
    const key = r + ',' + c;
    if (seen.has(key)) return '#REF!';
    const raw = String(cells[key] ?? '').trim();
    if (!raw) return '';
    if (!raw.startsWith('=')) return isFinite(Number(raw)) && raw !== '' ? Number(raw) : raw;
    seen.add(key);
    let expr = raw.slice(1).trim();
    const getVal = (rr, cc) => { const v = evalCell(cells, rr, cc, new Set(seen)); const n = parseFloat(v); return isFinite(n) ? n : 0; };
    const rangeVals = arg => {
      const out = [];
      for (const part of String(arg).split(',')) {
        const p = part.trim();
        if (p.includes(':')) {
          const [a, b] = p.split(':'), r1 = refToRC(a), r2 = refToRC(b);
          if (r1 && r2) {
            for (let ri = Math.min(r1[0], r2[0]); ri <= Math.max(r1[0], r2[0]); ri++)
              for (let ci = Math.min(r1[1], r2[1]); ci <= Math.max(r1[1], r2[1]); ci++) {
                const v = evalCell(cells, ri, ci, new Set(seen));
                if (v !== '' && isFinite(Number(v))) out.push(Number(v));
              }
          }
        } else {
          const rc = refToRC(p);
          if (rc) { const v = evalCell(cells, rc[0], rc[1], new Set(seen)); if (v !== '' && isFinite(Number(v))) out.push(Number(v)); }
          else if (isFinite(Number(p))) out.push(Number(p));
        }
      }
      return out;
    };
    expr = expr.replace(/\b(SUM|AVG|AVERAGE|MIN|MAX|COUNT)\s*\(([^)]+)\)/gi, (_, fn, arg) => {
      const vs = rangeVals(arg); if (!vs.length) return '0';
      const f = fn.toUpperCase();
      if (f === 'SUM') return String(vs.reduce((a, b) => a + b, 0));
      if (f === 'AVG' || f === 'AVERAGE') return String(vs.reduce((a, b) => a + b, 0) / vs.length);
      if (f === 'MIN') return String(Math.min(...vs));
      if (f === 'MAX') return String(Math.max(...vs));
      if (f === 'COUNT') return String(vs.length);
      return '0';
    });
    expr = expr.replace(/\b([A-Z]{1,2}\d{1,3})\b/gi, (_, ref) => {
      const rc = refToRC(ref); return rc ? String(getVal(rc[0], rc[1])) : '0';
    });
    expr = expr.replace(/\bIF\s*\(/gi, '((c,a,b)=>c?a:b)(');
    if (!/^[0-9+\-*/().,?:><=!&|\s'"a-zA-Z]+$/.test(expr) || /window|document|global|eval|Function|fetch|import|constructor/i.test(expr)) return '#ERR';
    try {
      const res = Function('"use strict";return (' + expr + ')')();
      return typeof res === 'number' && isFinite(res) ? Math.round(res * 1e6) / 1e6 : res;
    } catch { return '#ERR'; }
  }

  function renderSheets(ctx) {
    const { h, toast, lang, locDigits = x => String(x) } = ctx;
    const t = k => tr(lang, k);
    let wb = LS.get('sheets', {
      name: 'Workbook 1',
      active: 0,
      sheets: [{
        name: 'Sheet 1', rows: 24, cols: 10,
        cells: { '0,0': 'Item', '0,1': 'Qty', '0,2': 'Price', '0,3': 'Total', '1,0': 'Alpha', '1,1': '3', '1,2': '120', '1,3': '=B2*C2', '2,0': 'Beta', '2,1': '5', '2,2': '85', '2,3': '=B3*C3', '3,0': 'Total', '3,3': '=SUM(D2:D3)' },
        styles: { '0,0': { b: 1 }, '0,1': { b: 1 }, '0,2': { b: 1 }, '0,3': { b: 1 }, '3,0': { b: 1 }, '3,3': { b: 1 } }
      }]
    });
    const sh = () => wb.sheets[wb.active] || wb.sheets[0];
    const persist = () => LS.set('sheets', wb);
    let selR = 0, selC = 0;

    const titleIn = h('input', { class: 'off-title-in', value: wb.name, oninput: e => { wb.name = e.target.value; persist(); } });
    const refBadge = h('span', { class: 'sh-ref' }, 'A1');
    const fbar = h('input', { class: 'sh-fbar', placeholder: t('formula_ph'), dir: 'ltr' });
    const gridWrap = h('div', { class: 'sh-wrap' });
    const tabsBar = h('div', { class: 'sh-tabs' });
    const status = h('div', { class: 'off-foot' });

    const updStatus = () => {
      const s = sh(), nums = [];
      for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) {
        const v = evalCell(s.cells, r, c);
        if (v !== '' && typeof v === 'number' && isFinite(v)) nums.push(v);
      }
      const sum = nums.reduce((a, b) => a + b, 0);
      status.textContent = `${t('count')}: ${locDigits(nums.length)} · ${t('sum')}: ${locDigits(Math.round(sum * 100) / 100)} · ${t('avg')}: ${locDigits(nums.length ? Math.round((sum / nums.length) * 100) / 100 : 0)}`;
    };

    const setSel = (r, c) => {
      selR = r; selC = c;
      refBadge.textContent = colName(c) + (r + 1);
      fbar.value = sh().cells[r + ',' + c] || '';
      gridWrap.querySelectorAll('.sh-cell.sel').forEach(el => el.classList.remove('sel'));
      const el = gridWrap.querySelector(`[data-rc="${r},${c}"]`);
      if (el) el.classList.add('sel');
    };

    const paintTabs = () => {
      tabsBar.replaceChildren(
        ...wb.sheets.map((s, i) => h('button', { class: 'sh-tab' + (i === wb.active ? ' on' : ''), onclick: () => { wb.active = i; persist(); paintAll(); }, oncontextmenu: e => { e.preventDefault(); const nm = prompt('Sheet name:', s.name); if (nm) { s.name = nm; persist(); paintTabs(); } } }, s.name)),
        h('button', { class: 'sh-tab add', onclick: () => { wb.sheets.push({ name: 'Sheet ' + (wb.sheets.length + 1), rows: 24, cols: 10, cells: {}, styles: {} }); wb.active = wb.sheets.length - 1; persist(); paintAll(); } }, t('new_sheet'))
      );
    };

    const paintGrid = () => {
      const s = sh();
      const tbl = h('table', { class: 'sh-tbl', dir: 'ltr' });
      const thead = h('tr', {}, h('th', { class: 'sh-rn' }, '#'), ...Array.from({ length: s.cols }, (_, c) => h('th', {}, colName(c))));
      tbl.appendChild(h('thead', {}, thead));
      const tb = h('tbody', {});
      for (let r = 0; r < s.rows; r++) {
        const trEl = h('tr', {}, h('th', { class: 'sh-rn' }, String(r + 1)));
        for (let c = 0; c < s.cols; c++) {
          const k = r + ',' + c, st = (s.styles && s.styles[k]) || {};
          const disp = evalCell(s.cells, r, c);
          const td = h('td', {
            class: 'sh-cell' + (r === selR && c === selC ? ' sel' : '') + (st.b ? ' bold' : ''),
            'data-rc': k,
            contenteditable: 'true',
            style: st.bg ? 'background:' + st.bg : '',
            onfocus: () => { setSel(r, c); td.textContent = s.cells[k] || ''; },
            onblur: () => {
              const nv = td.textContent.trim();
              if (nv) s.cells[k] = nv; else delete s.cells[k];
              persist(); paintGrid(); setSel(r, c); updStatus();
            },
            onkeydown: e => {
              if (e.key === 'Enter') { e.preventDefault(); td.blur(); setTimeout(() => { const nx = gridWrap.querySelector(`[data-rc="${Math.min(s.rows - 1, r + 1)},${c}"]`); if (nx) nx.focus(); }, 0); }
            }
          }, disp === '' ? '' : locDigits(disp));
          trEl.appendChild(td);
        }
        tb.appendChild(trEl);
      }
      tbl.appendChild(tb);
      gridWrap.replaceChildren(tbl);
    };

    fbar.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        const k = selR + ',' + selC;
        if (fbar.value.trim()) sh().cells[k] = fbar.value.trim(); else delete sh().cells[k];
        persist(); paintGrid(); setSel(selR, selC); updStatus();
      }
    });

    const paintAll = () => { paintTabs(); paintGrid(); setSel(0, 0); updStatus(); };
    const head = h('div', { class: 'off-head' },
      h('div', { class: 'off-brand essheet' }, 'S'),
      titleIn,
      h('button', { onclick: () => { const k = selR + ',' + selC; sh().styles = sh().styles || {}; sh().styles[k] = sh().styles[k] || {}; sh().styles[k].b = sh().styles[k].b ? 0 : 1; persist(); paintGrid(); setSel(selR, selC); } }, 'B'),
      h('button', { onclick: () => { sh().rows += 5; persist(); paintGrid(); } }, t('add_row')),
      h('button', { onclick: () => { sh().cols = Math.min(26, sh().cols + 2); persist(); paintGrid(); } }, t('add_col')),
      h('button', { onclick: () => pickFile('.csv', txt => { const lines = txt.split(/\r?\n/).filter(Boolean); const s = sh(); s.cells = {}; s.rows = Math.max(20, lines.length + 2); lines.forEach((ln, r) => { ln.split(',').forEach((v, c) => { const cl = v.trim().replace(/^"|"$/g, ''); if (cl) s.cells[r + ',' + c] = cl; }); }); persist(); paintAll(); toast('CSV ✓'); }) }, t('imp_csv')),
      h('button', { class: 'pr', onclick: () => { const s = sh(); const rows = []; for (let r = 0; r < s.rows; r++) { const line = []; for (let c = 0; c < s.cols; c++) line.push('"' + String(evalCell(s.cells, r, c) ?? '').replace(/"/g, '""') + '"'); if (line.some(x => x !== '""')) rows.push(line.join(',')); } dlText((wb.name || 'sheet') + '.csv', rows.join('\n'), 'text/csv'); } }, t('exp_csv'))
    );

    paintAll();
    return h('div', { class: 'off-app' },
      h('p', { class: 'ut-desc' }, t('essheet_desc')),
      head,
      h('div', { class: 'sh-fwrap' }, refBadge, h('span', { class: 'sh-fx' }, 'fx'), fbar),
      gridWrap,
      tabsBar,
      status
    );
  }

  // =========================================================================
  // 3) ESMAIRO Slides (esslide) — Presentation builder + fullscreen presenter
  // =========================================================================
  const THEMES = {
    aurora: { bg: 'linear-gradient(135deg,#0f172a 0%,#1e1b4b 55%,#0e7490 100%)', fg: '#f8fafc', ac: '#38bdf8' },
    ember: { bg: 'linear-gradient(135deg,#1c1917 0%,#7c2d12 60%,#b45309 100%)', fg: '#fffbeb', ac: '#fbbf24' },
    emerald: { bg: 'linear-gradient(135deg,#022c22 0%,#065f46 60%,#0f766e 100%)', fg: '#ecfdf5', ac: '#34d399' },
    midnight: { bg: 'linear-gradient(135deg,#020617 0%,#1e293b 100%)', fg: '#e2e8f0', ac: '#818cf8' },
    paper: { bg: 'linear-gradient(135deg,#f8fafc 0%,#e2e8f0 100%)', fg: '#0f172a', ac: '#2563eb' },
    rose: { bg: 'linear-gradient(135deg,#2e1065 0%,#831843 60%,#9f1239 100%)', fg: '#fff1f2', ac: '#fb7185' }
  };

  function renderSlides(ctx) {
    const { h, lang, locDigits = x => String(x) } = ctx;
    const t = k => tr(lang, k);
    let deck = LS.get('slides', {
      name: 'My Presentation',
      theme: 'aurora',
      slides: [
        { title: 'ESMAIRO Slides', subtitle: 'Clean, fast offline presentations', body: 'Press ▶ Present for fullscreen mode\nUse Arrow keys to navigate slides\nExport as standalone HTML anytime', notes: 'Welcome the audience.' },
        { title: 'Key Highlights', subtitle: 'Built for speed & clarity', body: '6 custom visual themes\nInstant slide duplication & reordering\nSpeaker notes saved automatically', notes: '' }
      ]
    });
    let idx = 0;
    const cur = () => deck.slides[idx] || deck.slides[0];
    const persist = () => LS.set('slides', deck);
    const th = () => THEMES[deck.theme] || THEMES.aurora;

    const titleIn = h('input', { class: 'off-title-in', value: deck.name, oninput: e => { deck.name = e.target.value; persist(); } });
    const rail = h('div', { class: 'sl-rail' });
    const stage = h('div', { class: 'sl-stage' });
    const edTitle = h('input', { placeholder: t('title') });
    const edSub = h('input', { placeholder: t('subtitle') });
    const edBody = h('textarea', { rows: 5, placeholder: t('body') });
    const edNotes = h('textarea', { rows: 2, placeholder: t('notes') });

    const drawStage = () => {
      const s = cur(), theme = th();
      stage.style.background = theme.bg;
      stage.style.color = theme.fg;
      const lines = (s.body || '').split(/\r?\n/).filter(Boolean);
      stage.replaceChildren(
        h('div', { class: 'sl-bar', style: `background:${theme.ac}` }),
        h('h1', { class: 'sl-h1', dir: 'auto' }, s.title || ''),
        s.subtitle ? h('h3', { class: 'sl-sub', dir: 'auto', style: `color:${theme.ac}` }, s.subtitle) : null,
        lines.length ? h('ul', { class: 'sl-ul', dir: 'auto' }, lines.map(ln => h('li', {}, ln))) : null,
        h('div', { class: 'sl-num' }, `${locDigits(idx + 1)} / ${locDigits(deck.slides.length)}`)
      );
    };
    const drawRail = () => {
      const theme = th();
      rail.replaceChildren(...deck.slides.map((s, i) =>
        h('div', { class: 'sl-thumb' + (i === idx ? ' on' : ''), style: `background:${theme.bg};color:${theme.fg}`, onclick: () => { idx = i; sync(); } },
          h('small', {}, locDigits(i + 1)),
          h('b', { dir: 'auto' }, (s.title || 'Slide').slice(0, 22))
        )
      ));
    };
    const sync = () => {
      const s = cur();
      edTitle.value = s.title || ''; edSub.value = s.subtitle || '';
      edBody.value = s.body || ''; edNotes.value = s.notes || '';
      drawRail(); drawStage();
    };
    edTitle.oninput = () => { cur().title = edTitle.value; persist(); drawStage(); drawRail(); };
    edSub.oninput = () => { cur().subtitle = edSub.value; persist(); drawStage(); };
    edBody.oninput = () => { cur().body = edBody.value; persist(); drawStage(); };
    edNotes.oninput = () => { cur().notes = edNotes.value; persist(); };

    const present = () => {
      let pi = idx;
      const ov = h('div', { class: 'sl-present' });
      const drawP = () => {
        const s = deck.slides[pi] || deck.slides[0], theme = th();
        ov.style.background = theme.bg; ov.style.color = theme.fg;
        const lines = (s.body || '').split(/\r?\n/).filter(Boolean);
        ov.replaceChildren(
          h('div', { class: 'sl-p-in' },
            h('div', { class: 'sl-bar', style: `background:${theme.ac}` }),
            h('h1', { dir: 'auto' }, s.title || ''),
            s.subtitle ? h('h2', { dir: 'auto', style: `color:${theme.ac}` }, s.subtitle) : null,
            lines.length ? h('ul', { dir: 'auto' }, lines.map(ln => h('li', {}, ln))) : null
          ),
          h('div', { class: 'sl-p-ctrl' },
            h('button', { onclick: () => { pi = Math.max(0, pi - 1); drawP(); } }, '◀ ' + t('prev')),
            h('span', {}, `${locDigits(pi + 1)} / ${locDigits(deck.slides.length)}`),
            h('button', { onclick: () => { pi = Math.min(deck.slides.length - 1, pi + 1); drawP(); } }, t('next') + ' ▶'),
            h('button', { onclick: closeP }, '✕ ' + t('exit'))
          )
        );
      };
      const onKey = e => {
        if (e.key === 'ArrowRight' || e.key === ' ') { pi = Math.min(deck.slides.length - 1, pi + 1); drawP(); }
        else if (e.key === 'ArrowLeft') { pi = Math.max(0, pi - 1); drawP(); }
        else if (e.key === 'Escape') closeP();
      };
      const closeP = () => { document.removeEventListener('keydown', onKey); ov.remove(); };
      onClean(closeP);
      document.addEventListener('keydown', onKey);
      document.body.appendChild(ov);
      drawP();
    };

    const head = h('div', { class: 'off-head' },
      h('div', { class: 'off-brand esslide' }, 'P'),
      titleIn,
      h('select', { class: 'off-sel', onchange: e => { deck.theme = e.target.value; persist(); drawRail(); drawStage(); } },
        Object.keys(THEMES).map(k => h('option', { value: k, selected: deck.theme === k }, k))
      ),
      h('button', { onclick: () => { deck.slides.splice(idx + 1, 0, { title: 'New Slide', subtitle: '', body: '', notes: '' }); idx++; persist(); sync(); } }, t('new_slide')),
      h('button', { onclick: () => { deck.slides.splice(idx + 1, 0, { ...cur() }); idx++; persist(); sync(); } }, t('dup_slide')),
      h('button', { onclick: () => { if (deck.slides.length <= 1) return; deck.slides.splice(idx, 1); idx = Math.max(0, idx - 1); persist(); sync(); } }, t('del_slide')),
      h('button', { onclick: () => { const theme = th(); const html = `<!doctype html><html><head><meta charset="utf-8"><title>${deck.name}</title><style>body{margin:0;font-family:system-ui;background:#0f172a;color:#fff}.s{min-height:100vh;display:flex;flex-direction:column;justify-content:center;padding:8vw;box-sizing:border-box;background:${theme.bg};color:${theme.fg}}h1{font-size:3rem}h2{color:${theme.ac}}li{font-size:1.5rem;margin:.6rem 0}</style></head><body>${deck.slides.map(s => `<section class="s"><h1>${(s.title || '').replace(/</g, '&lt;')}</h1>${s.subtitle ? `<h2>${s.subtitle.replace(/</g, '&lt;')}</h2>` : ''}<ul>${(s.body || '').split(/\r?\n/).filter(Boolean).map(l => `<li>${l.replace(/</g, '&lt;')}</li>`).join('')}</ul></section>`).join('')}</body></html>`; dlText((deck.name || 'deck') + '.html', html, 'text/html'); } }, t('exp_deck')),
      h('button', { class: 'pr', onclick: present }, t('present'))
    );

    sync();
    return h('div', { class: 'off-app' },
      h('p', { class: 'ut-desc' }, t('esslide_desc')),
      head,
      h('div', { class: 'sl-layout' },
        rail,
        h('div', { class: 'sl-main' },
          stage,
          h('div', { class: 'sl-ed' },
            h('div', { class: 'row' }, edTitle, edSub),
            edBody,
            edNotes
          )
        )
      )
    );
  }

  // =========================================================================
  // 4) ESMAIRO VaultDB (esbase) — Structured relational database & form view
  // =========================================================================
  function renderDatabase(ctx) {
    const { h, toast, lang, locDigits = x => String(x) } = ctx;
    const t = k => tr(lang, k);
    let db = LS.get('vaultdb', {
      tables: [{
        id: 't1',
        name: 'Contacts',
        fields: [
          { name: 'Name', type: 'text' },
          { name: 'Role', type: 'select', options: ['Client', 'Partner', 'Team'] },
          { name: 'Score', type: 'number' },
          { name: 'Joined', type: 'date' },
          { name: 'Active', type: 'bool' }
        ],
        records: [
          { _id: 'r1', Name: 'Sara', Role: 'Team', Score: 95, Joined: '2026-01-12', Active: true },
          { _id: 'r2', Name: 'Reza', Role: 'Client', Score: 88, Joined: '2026-05-03', Active: true }
        ]
      }]
    });
    let tIdx = 0, view = 'table', q = '', fIdx = 0;
    const tbl = () => db.tables[tIdx] || db.tables[0];
    const persist = () => LS.set('vaultdb', db);

    const side = h('aside', { class: 'off-side' });
    const body = h('div', { class: 'db-body' });
    const head = h('div', { class: 'off-head' });

    const filtered = () => {
      const f = q.trim().toLowerCase();
      return tbl().records.filter(r => !f || tbl().fields.some(fd => String(r[fd.name] ?? '').toLowerCase().includes(f)));
    };

    const paintSide = () => {
      side.replaceChildren(
        h('button', { class: 'pr', style: 'width:100%;margin-bottom:8px', onclick: () => { const nm = prompt('Table name:', 'Table ' + (db.tables.length + 1)); if (!nm) return; db.tables.push({ id: 't' + Date.now(), name: nm, fields: [{ name: 'Title', type: 'text' }, { name: 'Value', type: 'number' }, { name: 'Done', type: 'bool' }], records: [] }); tIdx = db.tables.length - 1; fIdx = 0; persist(); paintAll(); } }, t('new_tbl')),
        ...db.tables.map((tb, i) => h('div', { class: 'off-side-item' + (i === tIdx ? ' on' : ''), onclick: () => { tIdx = i; fIdx = 0; paintAll(); } },
          h('span', {}, `▤ ${tb.name} (${locDigits(tb.records.length)})`),
          db.tables.length > 1 ? h('button', { class: 'ut-x', onclick: e => { e.stopPropagation(); db.tables.splice(i, 1); tIdx = Math.max(0, tIdx - 1); persist(); paintAll(); } }, '✕') : null
        ))
      );
    };

    const fieldInput = (fd, rec, onDone) => {
      const val = rec[fd.name];
      if (fd.type === 'bool') return h('input', { type: 'checkbox', checked: !!val, onchange: e => { rec[fd.name] = e.target.checked; persist(); if (onDone) onDone(); } });
      if (fd.type === 'select') return h('select', { onchange: e => { rec[fd.name] = e.target.value; persist(); if (onDone) onDone(); } }, (fd.options || []).map(o => h('option', { value: o, selected: val === o }, o)));
      if (fd.type === 'number') return h('input', { type: 'number', value: val ?? '', oninput: e => { rec[fd.name] = e.target.value === '' ? '' : Number(e.target.value); persist(); } });
      if (fd.type === 'date') return h('input', { type: 'date', value: val || '', onchange: e => { rec[fd.name] = e.target.value; persist(); } });
      return h('input', { type: 'text', value: val || '', oninput: e => { rec[fd.name] = e.target.value; persist(); } });
    };

    const paintHead = () => {
      const srch = h('input', { type: 'search', placeholder: t('search'), value: q, style: 'max-width:200px', oninput: e => { q = e.target.value; paintBody(); } });
      head.replaceChildren(
        h('div', { class: 'off-brand esbase' }, 'V'),
        h('b', { style: 'font-size:15px;margin-inline-end:8px' }, tbl().name),
        h('button', { class: view === 'table' ? 'chip on' : 'chip', onclick: () => { view = 'table'; paintHead(); paintBody(); } }, t('tbl_view')),
        h('button', { class: view === 'form' ? 'chip on' : 'chip', onclick: () => { view = 'form'; paintHead(); paintBody(); } }, t('form_view')),
        h('button', { class: 'pr', onclick: () => { const rec = { _id: 'r' + Date.now() }; tbl().fields.forEach(fd => rec[fd.name] = fd.type === 'bool' ? false : (fd.type === 'select' ? (fd.options || [''])[0] : '')); tbl().records.push(rec); fIdx = tbl().records.length - 1; persist(); paintAll(); } }, t('new_rec')),
        h('button', { onclick: () => {
          const nm = prompt(t('field_name') + ':'); if (!nm || tbl().fields.some(f => f.name === nm)) return;
          const tp = prompt(t('field_type') + ' (text / number / date / bool / select):', 'text') || 'text';
          const fd = { name: nm, type: ['text', 'number', 'date', 'bool', 'select'].includes(tp) ? tp : 'text' };
          if (fd.type === 'select') fd.options = (prompt(t('options_ph'), 'A,B,C') || 'A,B,C').split(',').map(x => x.trim()).filter(Boolean);
          tbl().fields.push(fd); persist(); paintAll();
        } }, t('add_field')),
        srch,
        h('button', { onclick: () => { const fds = tbl().fields.map(f => f.name); const csv = [fds.join(','), ...tbl().records.map(r => fds.map(k => '"' + String(r[k] ?? '').replace(/"/g, '""') + '"').join(','))].join('\n'); dlText(tbl().name + '.csv', csv, 'text/csv'); } }, t('exp_csv')),
        h('button', { onclick: () => dlText('vaultdb.json', JSON.stringify(db, null, 2), 'application/json') }, t('exp_json')),
        h('button', { onclick: () => pickFile('.json', txt => { try { const parsed = JSON.parse(txt); if (Array.isArray(parsed.tables) && parsed.tables.length) { db = parsed; tIdx = 0; persist(); paintAll(); toast('JSON ✓'); } } catch { toast('Invalid JSON'); } }) }, t('imp_json'))
      );
    };

    const paintBody = () => {
      const list = filtered();
      if (!list.length) { body.replaceChildren(h('div', { class: 'empty' }, t('empty'))); return; }
      if (view === 'form') {
        fIdx = Math.max(0, Math.min(list.length - 1, fIdx));
        const rec = list[fIdx];
        body.replaceChildren(
          h('div', { class: 'db-form card' },
            h('div', { class: 'row', style: 'justify-content:space-between;margin-bottom:10px' },
              h('b', {}, `${locDigits(fIdx + 1)} / ${locDigits(list.length)}`),
              h('div', { class: 'row' },
                h('button', { onclick: () => { fIdx = Math.max(0, fIdx - 1); paintBody(); } }, '◀ ' + t('prev')),
                h('button', { onclick: () => { fIdx = Math.min(list.length - 1, fIdx + 1); paintBody(); } }, t('next') + ' ▶'),
                h('button', { class: 'ut-x', onclick: () => { tbl().records = tbl().records.filter(x => x._id !== rec._id); persist(); paintAll(); } }, '🗑 ' + t('del'))
              )
            ),
            ...tbl().fields.map(fd => h('div', { class: 'db-frow' }, h('label', {}, `${fd.name} (${fd.type})`), fieldInput(fd, rec)))
          )
        );
        return;
      }
      const table = h('table', { class: 'ut-tbl db-tbl' },
        h('thead', {}, h('tr', {}, ...tbl().fields.map(fd => h('th', {}, fd.name)), h('th', { style: 'width:48px' }, ''))),
        h('tbody', {}, ...list.map(rec => h('tr', {},
          ...tbl().fields.map(fd => h('td', {}, fieldInput(fd, rec))),
          h('td', {}, h('button', { class: 'ut-x', onclick: () => { tbl().records = tbl().records.filter(x => x._id !== rec._id); persist(); paintAll(); } }, '✕'))
        )))
      );
      body.replaceChildren(h('div', { class: 'db-scroll' }, table));
    };

    const paintAll = () => { paintSide(); paintHead(); paintBody(); };
    paintAll();
    return h('div', { class: 'off-app' },
      h('p', { class: 'ut-desc' }, t('esbase_desc')),
      head,
      h('div', { class: 'off-body' }, side, body)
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

  window.ESMAIRO_OFFICE = { META, renderApp, clearCleanup };
})();
