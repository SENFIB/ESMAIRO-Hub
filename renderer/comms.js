/* ESMAIRO Phone (esphone) & Smart SMS (essms) — Free-tier built-in comms suite.
 * Supports:
 *   - Contacts, Call Log, Tactile Dialpad, 1-tap Call (Android)
 *   - SMS Conversations & Bubbles, Search, Quick Compose (Android)
 *   - Granular Per-Item Backup & Restore (select even 1 single SMS or 1 contact!)
 *   - Smart Entity Detector: Bank Cards, Iranian IBAN/Shaba (copy WITH or WITHOUT IR),
 *     Phone Numbers (digits-only + call), and OTP codes — toggleable On/Off anytime!
 */
(function () {
  const FA_DIG = '۰۱۲۳۴۵۶۷۸۹';
  const AR_DIG = '٠١٢٣٤٥٦٧٨٩';
  const toEnDigits = s => String(s || '')
    .replace(/[۰-۹]/g, ch => String(FA_DIG.indexOf(ch)))
    .replace(/[٠-٩]/g, ch => String(AR_DIG.indexOf(ch)));

  const LS_DETECT = 'escomms_detect_on';
  const LS_SMS_BK = 'escomms_sms_backups_v1';
  const LS_PH_BK = 'escomms_phone_backups_v1';

  const getLs = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } };
  const setLs = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  const isAndroid = () => !!(window.EsmairoAndroidHub || (document.documentElement && document.documentElement.classList.contains('is-android')));

  const STR = {
    en: {
      ph_title: 'ESMAIRO Phone', ph_sub: 'Contacts, Dialer, Call History & per-item backup',
      sms_title: 'ESMAIRO Smart SMS', sms_sub: 'Inbox, Smart Card / Shaba / Phone detector & per-SMS backup',
      tab_dial: 'Dialpad', tab_contacts: 'Contacts', tab_calls: 'Recents',
      tab_inbox: 'Messages', tab_extract: 'Smart Paste', tab_backups: 'Backups',
      grant_perm: 'Grant Permission', perm_phone_desc: 'Allow access to Contacts, Call Log & Phone to use the built-in dialer.',
      perm_sms_desc: 'Allow SMS read permission to browse messages & auto-detect cards, Shaba & numbers.',
      search: 'Search…', call: 'Call', sms: 'SMS', copy_digits: 'Copy digits',
      copy_ir: 'Copy with IR', copy_noir: 'Copy without IR', copy_otp: 'Copy code',
      sel_all: 'Select all', sel_none: 'Clear', bk_sel: 'Backup selected', bk_all: 'Backup all',
      bk_restore: 'Restore JSON', bk_saved: 'Backup saved ✓', bk_empty: 'No saved backups yet.',
      detect_on: 'Smart Detect: ON', detect_off: 'Smart Detect: OFF',
      new_sms: 'New SMS', add_contact: 'Add Contact', paste_ph: 'Paste any SMS or text containing a card, IR Shaba, phone number, or OTP code…',
      no_entities: 'No card, Shaba, phone number, or code detected.',
      desktop_note: 'Device Contacts/SMS require Android. Smart Paste & Backup viewer work here too!',
      card_lbl: 'Card', shaba_lbl: 'Shaba', phone_lbl: 'Phone', otp_lbl: 'Code',
      type_in: 'Incoming', type_out: 'Outgoing', type_miss: 'Missed',
      back_threads: '← Conversations', exported_vcf: 'Exported .vcf', copied: 'Copied ✓'
    },
    fa: {
      ph_title: 'تماس ESMAIRO', ph_sub: 'شماره‌گیر حرفه‌ای، مخاطبین، تاریخچه تماس و بکاپ تکی/کامل',
      sms_title: 'پیامک هوشمند ESMAIRO', sms_sub: 'تشخیص خودکار کارت، شبا، شماره تماس و کد + بکاپ تکی از هر پیامک',
      tab_dial: 'شماره‌گیر', tab_contacts: 'مخاطبین', tab_calls: 'تماس‌ها',
      tab_inbox: 'پیامک‌ها', tab_extract: 'تشخیص سریع متن', tab_backups: 'بکاپ‌ها',
      grant_perm: 'دادن دسترسی', perm_phone_desc: 'برای نمایش مخاطبین، تاریخچه تماس و شماره‌گیری دسترسی لازم است.',
      perm_sms_desc: 'برای خواندن پیامک‌ها و تشخیص خودکار شماره کارت، شبا و شماره تماس دسترسی لازم است.',
      search: 'جستجو…', call: 'تماس', sms: 'پیامک', copy_digits: 'کپی فقط اعداد',
      copy_ir: 'کپی با IR', copy_noir: 'کپی بدون IR', copy_otp: 'کپی کد',
      sel_all: 'انتخاب همه', sel_none: 'لغو انتخاب', bk_sel: 'بکاپ انتخاب‌شده‌ها', bk_all: 'بکاپ همه',
      bk_restore: 'بازیابی JSON', bk_saved: 'بکاپ ذخیره شد ✓', bk_empty: 'هنوز بکاپی ذخیره نشده.',
      detect_on: 'تشخیص هوشمند: روشن', detect_off: 'تشخیص هوشمند: خاموش',
      new_sms: 'پیام جدید', add_contact: 'مخاطب جدید', paste_ph: 'هر متنی که شماره کارت، شبا (IR...)، شماره تماس یا کد دارد اینجا پیست کنید…',
      no_entities: 'کارت، شبا، شماره تماس یا کدی شناسایی نشد.',
      desktop_note: 'دسترسی به مخاطبین و پیامک گوشی روی نسخه اندروید فعال است. تشخیص سریع متن همینجا هم کار می‌کند!',
      card_lbl: 'کارت بانکی', shaba_lbl: 'شبا', phone_lbl: 'شماره تماس', otp_lbl: 'کد تایید',
      type_in: 'ورودی', type_out: 'خروجی', type_miss: 'ازدست‌رفته',
      back_threads: '← لیست گفتگوها', exported_vcf: 'خروجی .vcf ذخیره شد', copied: 'کپی شد ✓'
    },
    ar: {
      ph_title: 'هاتف ESMAIRO', ph_sub: 'لوحة الاتصال وجهات الاتصال وسجل المكالمات ونسخ احتياطي فردي',
      sms_title: 'رسائل ESMAIRO الذكية', sms_sub: 'كشف تلقائي للبطاقات وIBAN والأرقام وOTP مع نسخ احتياطي لكل رسالة',
      tab_dial: 'لوحة الأرقام', tab_contacts: 'جهات الاتصال', tab_calls: 'السجل',
      tab_inbox: 'الرسائل', tab_extract: 'استخراج سريع', tab_backups: 'النسخ الاحتياطية',
      grant_perm: 'منح الإذن', perm_phone_desc: 'اسمح بالوصول إلى جهات الاتصال وسجل المكالمات لاستخدام الهاتف.',
      perm_sms_desc: 'اسمح بقراءة الرسائل لعرضها واكتشاف البطاقات والأرقام تلقائياً.',
      search: 'بحث…', call: 'اتصال', sms: 'رسالة', copy_digits: 'نسخ الأرقام فقط',
      copy_ir: 'نسخ مع IR', copy_noir: 'نسخ بدون IR', copy_otp: 'نسخ الرمز',
      sel_all: 'تحديد الكل', sel_none: 'إلغاء', bk_sel: 'نسخ المحدد', bk_all: 'نسخ الكل',
      bk_restore: 'استعادة JSON', bk_saved: 'تم الحفظ ✓', bk_empty: 'لا توجد نسخ احتياطية بعد.',
      detect_on: 'الكشف الذكي: تشغيل', detect_off: 'الكشف الذكي: إيقاف',
      new_sms: 'رسالة جديدة', add_contact: 'جهة اتصال', paste_ph: 'الصق أي نص يحتوي بطاقة أو شبا IR أو رقم هاتف أو رمز…',
      no_entities: 'لم يتم اكتشاف بطاقة أو شبا أو رقم.',
      desktop_note: 'جهات الاتصال والرسائل تعمل على أندرويد. الاستخراج السريع متاح هنا أيضاً!',
      card_lbl: 'بطاقة', shaba_lbl: 'آيبان / شبا', phone_lbl: 'هاتف', otp_lbl: 'رمز',
      type_in: 'واردة', type_out: 'صادرة', type_miss: 'فائتة',
      back_threads: '← المحادثات', exported_vcf: 'تم تصدير .vcf', copied: 'تم النسخ ✓'
    }
  };
  const tr = (lang, k) => (STR[lang] && STR[lang][k]) || STR.en[k] || k;

  // Smart Entity Detector — handles ANY separator (-, ., space, _, /) & Persian/Arabic digits!
  function extractEntities(rawText) {
    const text = toEnDigits(rawText);
    const out = { shabas: [], cards: [], phones: [], otps: [] };
    const seen = new Set();
    const consumedRanges = [];
    const overlaps = (s, e) => consumedRanges.some(([a, b]) => s < b && e > a);

    // 1) Iranian IBAN / Shaba: IR + 12..24 digits (with optional spaces, hyphens, dots)
    const shabaRe = /\b(IR)[\s.\-_/]*((?:\d[\s.\-_/]*){12,24})/gi;
    let m;
    while ((m = shabaRe.exec(text)) !== null) {
      consumedRanges.push([m.index, m.index + m[0].length]);
      const digits = m[2].replace(/\D/g, '');
      if (digits.length >= 12 && digits.length <= 24) {
        const withIr = 'IR' + digits;
        if (!seen.has('shaba:' + withIr)) {
          seen.add('shaba:' + withIr);
          out.shabas.push({ raw: m[0].trim(), withIr, withoutIr: digits });
        }
      }
    }

    // 2) Bank Cards: 15–16 digits separated by -, ., space, _, / (handles 1111-1111-111-1111 & 1111.1111.1111.1111!)
    const cardRe = /(?<![A-Za-z\d])(?:\d[\s.\-_/]?){14,15}\d(?![\d])/g;
    while ((m = cardRe.exec(text)) !== null) {
      if (overlaps(m.index, m.index + m[0].length)) continue;
      const digits = m[0].replace(/\D/g, '');
      if (digits.length === 16 || digits.length === 15) {
        // Avoid matching pure dates/timestamps starting with 202x... if obviously not card? Keep 15/16 digits.
        if (!seen.has('card:' + digits)) {
          seen.add('card:' + digits);
          const grouped = digits.length === 16 ? digits.replace(/(.{4})/g, '$1-').slice(0, -1) : digits;
          out.cards.push({ raw: m[0].trim(), digitsOnly: digits, grouped });
          consumedRanges.push([m.index, m.index + m[0].length]);
        }
      }
    }

    // 3) Phone / Mobile Numbers: +98..., 09..., 0098..., 0xx-... (10–13 digits, allows -, ., space separators)
    const phoneRe = /(?<![\d])(?:\+|00)?(?:\d[\s.\-()]*){9,13}\d(?![\d])/g;
    while ((m = phoneRe.exec(text)) !== null) {
      if (overlaps(m.index, m.index + m[0].length)) continue;
      const rawTrim = m[0].trim();
      const plus = rawTrim.startsWith('+');
      const digits = rawTrim.replace(/\D/g, '');
      const isPhoneShape = rawTrim.startsWith('+') || digits.startsWith('09') || digits.startsWith('989') || digits.startsWith('0098') || digits.startsWith('0');
      if (isPhoneShape && digits.length >= 10 && digits.length <= 13) {
        const val = plus ? '+' + digits : digits;
        if (!seen.has('ph:' + val)) {
          seen.add('ph:' + val);
          out.phones.push({ raw: rawTrim, digitsOnly: val });
          consumedRanges.push([m.index, m.index + m[0].length]);
        }
      }
    }

    // 4) OTP / Verification Code: 4–8 digits near keywords
    if (/رمز|کد|پویا|تایید|ورود|otp|code|pin|passcode|verif/i.test(text)) {
      const otpRe = /(?<![A-Za-z\d])(\d{4,8})(?![\d])/g;
      while ((m = otpRe.exec(text)) !== null) {
        if (overlaps(m.index, m.index + m[0].length)) continue;
        const code = m[1];
        if (!seen.has('otp:' + code)) {
          seen.add('otp:' + code);
          out.otps.push({ code });
          if (out.otps.length >= 3) break;
        }
      }
    }
    return out;
  }

  function hasAnyEntity(e) {
    return e && (e.shabas.length || e.cards.length || e.phones.length || e.otps.length);
  }

  async function copyVal(txt, toast, lang) {
    try {
      if (window.api && window.api.clipWrite) await window.api.clipWrite(String(txt));
      else if (navigator.clipboard) await navigator.clipboard.writeText(String(txt));
      toast(tr(lang, 'copied') + ' ' + txt);
    } catch { toast(String(txt)); }
  }

  async function saveBackupFile(filename, content, mime, toast, lang) {
    try {
      if (window.api && window.api.saveTextFile) {
        const r = await window.api.saveTextFile(filename, content);
        if (r && r.ok) { toast(tr(lang, 'bk_saved') + ' ' + (r.name || filename)); return true; }
      }
      const blob = new Blob([content], { type: mime || 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      toast(tr(lang, 'bk_saved'));
      return true;
    } catch { toast('Export failed'); return false; }
  }

  function contactsToVcf(list) {
    return list.map(c => [
      'BEGIN:VCARD', 'VERSION:3.0',
      `FN:${String(c.name || c.number).replace(/\n/g, ' ')}`,
      `TEL;TYPE=CELL:${String(c.number || '').trim()}`,
      'END:VCARD'
    ].join('\r\n')).join('\r\n');
  }

  const fmtDateTime = ts => {
    try { return new Date(Number(ts) || 0).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); }
    catch { return ''; }
  };
  const fmtDur = sec => {
    const s = Math.max(0, Number(sec) || 0);
    const m = Math.floor(s / 60), r = s % 60;
    return `${m}:${String(r).padStart(2, '0')}`;
  };
  const avatarColors = ['#2563eb', '#059669', '#d97706', '#7c3aed', '#db2777', '#0891b2', '#ea580c'];
  const avColor = s => {
    let x = 0; for (const ch of String(s || '?')) x = (x * 31 + ch.charCodeAt(0)) >>> 0;
    return avatarColors[x % avatarColors.length];
  };

  function entityChipsEl(h, text, lang, toast, allowCall = true) {
    const ent = extractEntities(text);
    if (!hasAnyEntity(ent)) return null;
    const chips = [];
    for (const s of ent.shabas) {
      chips.push(h('span', { class: 'cm-ent shaba' },
        h('span', {}, '🏦 ' + tr(lang, 'shaba_lbl') + ':'),
        h('code', {}, s.withIr),
        h('button', { onclick: e => { e.stopPropagation(); copyVal(s.withIr, toast, lang); } }, tr(lang, 'copy_ir')),
        h('button', { onclick: e => { e.stopPropagation(); copyVal(s.withoutIr, toast, lang); } }, tr(lang, 'copy_noir'))
      ));
    }
    for (const c of ent.cards) {
      chips.push(h('span', { class: 'cm-ent card' },
        h('span', {}, '💳 ' + tr(lang, 'card_lbl') + ':'),
        h('code', {}, c.grouped),
        h('button', { onclick: e => { e.stopPropagation(); copyVal(c.digitsOnly, toast, lang); } }, tr(lang, 'copy_digits'))
      ));
    }
    for (const p of ent.phones) {
      chips.push(h('span', { class: 'cm-ent phone' },
        h('span', {}, '📞 ' + tr(lang, 'phone_lbl') + ':'),
        h('code', {}, p.digitsOnly),
        h('button', { onclick: e => { e.stopPropagation(); copyVal(p.digitsOnly, toast, lang); } }, tr(lang, 'copy_digits')),
        allowCall && window.api && window.api.placeCall ? h('button', { onclick: e => { e.stopPropagation(); window.api.placeCall(p.digitsOnly); } }, tr(lang, 'call')) : null
      ));
    }
    for (const o of ent.otps) {
      chips.push(h('span', { class: 'cm-ent otp' },
        h('span', {}, '🔑 ' + tr(lang, 'otp_lbl') + ':'),
        h('code', {}, o.code),
        h('button', { onclick: e => { e.stopPropagation(); copyVal(o.code, toast, lang); } }, tr(lang, 'copy_otp'))
      ));
    }
    return h('div', { class: 'cm-chips' }, chips);
  }

  // ===================== 1) ESMAIRO PHONE / DIALER =====================
  function renderPhone(ctx) {
    const { h, toast, lang } = ctx;
    const root = h('div', { class: 'cm-wrap' });
    let subTab = 'dial'; // dial | contacts | calls | backups
    let dialNum = '';
    let searchQ = '';
    let perms = { contacts: false, writeContacts: false, callLog: false, callPhone: false };
    let contacts = [];
    let calls = [];
    let selContacts = new Set();
    let selCalls = new Set();
    let loaded = false;

    const loadAll = async () => {
      if (!isAndroid() || !window.api || !window.api.phonePermStatus) { loaded = true; draw(); return; }
      perms = await window.api.phonePermStatus();
      const tasks = [];
      if (perms.contacts) tasks.push(window.api.getContacts().then(r => { contacts = Array.isArray(r) ? r : []; }));
      if (perms.callLog) tasks.push(window.api.getCallLogs().then(r => { calls = Array.isArray(r) ? r : []; }));
      await Promise.all(tasks);
      loaded = true;
      draw();
    };

    const backupSelectedContacts = async (items) => {
      if (!items.length) return;
      const ts = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
      const payload = JSON.stringify({ app: 'ESMAIRO-Phone', kind: 'contacts', at: Date.now(), count: items.length, items }, null, 2);
      const bk = getLs(LS_PH_BK, []);
      bk.unshift({ id: 'pb_' + Date.now(), kind: 'contacts', at: Date.now(), count: items.length, label: `${items.length} contact(s)`, data: items });
      setLs(LS_PH_BK, bk.slice(0, 30));
      await saveBackupFile(`ESMAIRO-Contacts-${items.length}-${ts}.json`, payload, 'application/json', toast, lang);
    };

    const backupSelectedCalls = async (items) => {
      if (!items.length) return;
      const ts = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
      const payload = JSON.stringify({ app: 'ESMAIRO-Phone', kind: 'calls', at: Date.now(), count: items.length, items }, null, 2);
      const bk = getLs(LS_PH_BK, []);
      bk.unshift({ id: 'cb_' + Date.now(), kind: 'calls', at: Date.now(), count: items.length, label: `${items.length} call(s)`, data: items });
      setLs(LS_PH_BK, bk.slice(0, 30));
      await saveBackupFile(`ESMAIRO-Calls-${items.length}-${ts}.json`, payload, 'application/json', toast, lang);
    };

    const draw = () => {
      const hero = h('div', { class: 'cm-hero' },
        h('div', { class: 'cm-hero-t' }, h('h2', {}, '📞 ' + tr(lang, 'ph_title')), h('p', {}, tr(lang, 'ph_sub'))),
        h('div', { class: 'cm-tabs' },
          [['dial', tr(lang, 'tab_dial')], ['contacts', `${tr(lang, 'tab_contacts')} (${contacts.length})`], ['calls', `${tr(lang, 'tab_calls')} (${calls.length})`], ['backups', tr(lang, 'tab_backups')]].map(([id, lbl]) =>
            h('button', { class: 'cm-tab' + (subTab === id ? ' on' : ''), onclick: () => { subTab = id; draw(); } }, lbl)
          )
        )
      );

      const deskNote = !isAndroid() ? h('div', { class: 'cm-perm' }, h('span', {}, 'ℹ️ ' + tr(lang, 'desktop_note'))) : null;
      const permBanner = isAndroid() && loaded && (!perms.contacts || !perms.callLog) ? h('div', { class: 'cm-perm' },
        h('span', {}, tr(lang, 'perm_phone_desc')),
        h('button', { class: 'pr', onclick: async () => { perms = await window.api.requestCommsPerm('calls'); await loadAll(); } }, '🔓 ' + tr(lang, 'grant_perm'))
      ) : null;

      let body = null;
      if (subTab === 'dial') {
        const disp = h('input', {
          class: 'cm-dial-in', type: 'tel', value: dialNum, placeholder: '09…',
          oninput: e => { dialNum = e.target.value; drawMatches(); }
        });
        const matchesBox = h('div', { class: 'cm-list', style: 'margin-top:6px' });
        const drawMatches = () => {
          const d = toEnDigits(dialNum).replace(/\D/g, '');
          if (!d) { matchesBox.replaceChildren(); return; }
          const hits = contacts.filter(c => toEnDigits(c.number).replace(/\D/g, '').includes(d) || c.name.toLowerCase().includes(dialNum.toLowerCase())).slice(0, 6);
          matchesBox.replaceChildren(...hits.map(c => h('div', { class: 'cm-card', onclick: () => { dialNum = c.number; disp.value = dialNum; } },
            h('div', { class: 'cm-av', style: `background:${avColor(c.name)}` }, (c.name || '?')[0].toUpperCase()),
            h('div', { class: 'cm-info' }, h('b', {}, c.name), h('small', { dir: 'ltr' }, c.number)),
            h('button', { class: 'pr', onclick: e => { e.stopPropagation(); window.api.placeCall(c.number); } }, '📞')
          )));
        };
        const keys = [['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ'], ['*', ''], ['0', '+'], ['#', '']];
        body = h('div', {},
          h('div', { class: 'cm-dial' },
            h('div', { class: 'cm-dial-disp' }, disp, h('button', { onclick: () => { dialNum = dialNum.slice(0, -1); disp.value = dialNum; drawMatches(); } }, '⌫')),
            h('div', { class: 'cm-dial-grid' }, keys.map(([k, sub]) => h('button', {
              class: 'cm-key',
              onclick: () => { dialNum += k; disp.value = dialNum; drawMatches(); },
              oncontextmenu: k === '0' ? e => { e.preventDefault(); dialNum += '+'; disp.value = dialNum; drawMatches(); } : null
            }, k, sub ? h('small', {}, sub) : null))),
            h('div', { class: 'row', style: 'justify-content:center;gap:10px' },
              h('button', { class: 'cm-call-btn', style: 'flex:1', onclick: () => { if (dialNum.trim()) window.api.placeCall(dialNum.trim()); } }, '📞 ' + tr(lang, 'call')),
              h('button', { onclick: () => { if (dialNum.trim() && window.api.openSmsCompose) window.api.openSmsCompose(dialNum.trim(), ''); } }, '💬'),
              h('button', { onclick: () => { if (dialNum.trim() && window.api.addContactNative) window.api.addContactNative('', dialNum.trim()); } }, '＋👤')
            )
          ),
          matchesBox
        );
        drawMatches();
      } else if (subTab === 'contacts') {
        const q = searchQ.trim().toLowerCase();
        const filtered = contacts.filter(c => !q || c.name.toLowerCase().includes(q) || c.number.toLowerCase().includes(q));
        body = h('div', { style: 'display:flex;flex-direction:column;gap:8px' },
          h('div', { class: 'cm-bar' },
            h('input', { type: 'search', placeholder: tr(lang, 'search'), value: searchQ, oninput: e => { searchQ = e.target.value; draw(); } }),
            h('button', { onclick: () => { filtered.forEach(c => selContacts.add(c.id + '|' + c.number)); draw(); } }, tr(lang, 'sel_all')),
            selContacts.size ? h('button', { onclick: () => { selContacts.clear(); draw(); } }, tr(lang, 'sel_none')) : null,
            selContacts.size ? h('button', { class: 'pr', onclick: () => backupSelectedContacts(contacts.filter(c => selContacts.has(c.id + '|' + c.number))) }, `💾 ${tr(lang, 'bk_sel')} (${selContacts.size})`) : null,
            contacts.length ? h('button', { onclick: () => backupSelectedContacts(contacts) }, tr(lang, 'bk_all')) : null,
            contacts.length ? h('button', { onclick: () => { const list = selContacts.size ? contacts.filter(c => selContacts.has(c.id + '|' + c.number)) : contacts; const ts = new Date().toISOString().slice(0, 10); saveBackupFile(`ESMAIRO-Contacts-${list.length}-${ts}.vcf`, contactsToVcf(list), 'text/vcard', toast, lang); } }, '.vcf') : null,
            window.api && window.api.addContactNative ? h('button', { onclick: () => window.api.addContactNative('', '') }, '＋ ' + tr(lang, 'add_contact')) : null
          ),
          h('div', { class: 'cm-list' }, filtered.map(c => {
            const k = c.id + '|' + c.number;
            const on = selContacts.has(k);
            return h('div', { class: 'cm-card' + (on ? ' sel' : '') },
              h('input', { type: 'checkbox', class: 'cm-chk', checked: on, onchange: e => { if (e.target.checked) selContacts.add(k); else selContacts.delete(k); draw(); } }),
              h('div', { class: 'cm-av', style: `background:${avColor(c.name)}` }, (c.name || '?')[0].toUpperCase()),
              h('div', { class: 'cm-info' }, h('b', {}, c.name), h('small', { dir: 'ltr' }, c.number)),
              h('div', { class: 'cm-acts' },
                h('button', { class: 'pr', title: tr(lang, 'call'), onclick: () => window.api.placeCall(c.number) }, '📞'),
                h('button', { title: tr(lang, 'sms'), onclick: () => window.api.openSmsCompose(c.number, '') }, '💬'),
                h('button', { title: tr(lang, 'copy_digits'), onclick: () => copyVal(toEnDigits(c.number).replace(/[^\d+]/g, ''), toast, lang) }, '📋')
              )
            );
          }))
        );
      } else if (subTab === 'calls') {
        const q = searchQ.trim().toLowerCase();
        const filtered = calls.filter(c => !q || (c.name || '').toLowerCase().includes(q) || (c.number || '').includes(q));
        const tyBadge = t => t === 2 ? '↗ ' + tr(lang, 'type_out') : t === 3 ? '↙ ' + tr(lang, 'type_miss') : '↘ ' + tr(lang, 'type_in');
        body = h('div', { style: 'display:flex;flex-direction:column;gap:8px' },
          h('div', { class: 'cm-bar' },
            h('input', { type: 'search', placeholder: tr(lang, 'search'), value: searchQ, oninput: e => { searchQ = e.target.value; draw(); } }),
            h('button', { onclick: () => { filtered.forEach(c => selCalls.add(c.id)); draw(); } }, tr(lang, 'sel_all')),
            selCalls.size ? h('button', { onclick: () => { selCalls.clear(); draw(); } }, tr(lang, 'sel_none')) : null,
            selCalls.size ? h('button', { class: 'pr', onclick: () => backupSelectedCalls(calls.filter(c => selCalls.has(c.id))) }, `💾 ${tr(lang, 'bk_sel')} (${selCalls.size})`) : null,
            calls.length ? h('button', { onclick: () => backupSelectedCalls(calls) }, tr(lang, 'bk_all')) : null
          ),
          h('div', { class: 'cm-list' }, filtered.map(c => {
            const on = selCalls.has(c.id);
            return h('div', { class: 'cm-card' + (on ? ' sel' : '') },
              h('input', { type: 'checkbox', class: 'cm-chk', checked: on, onchange: e => { if (e.target.checked) selCalls.add(c.id); else selCalls.delete(c.id); draw(); } }),
              h('div', { class: 'cm-av', style: `background:${c.type === 3 ? '#dc2626' : avColor(c.name || c.number)}` }, c.type === 3 ? '!' : (c.name || c.number || '?')[0].toUpperCase()),
              h('div', { class: 'cm-info' },
                h('b', {}, c.name || c.number),
                h('small', {}, `${tyBadge(c.type)} · ${fmtDateTime(c.date)} · ${fmtDur(c.duration)}`)
              ),
              h('div', { class: 'cm-acts' },
                h('button', { class: 'pr', onclick: () => window.api.placeCall(c.number) }, '📞'),
                h('button', { onclick: () => window.api.openSmsCompose(c.number, '') }, '💬')
              )
            );
          }))
        );
      } else {
        const bks = getLs(LS_PH_BK, []);
        body = h('div', { class: 'cm-backup-drawer' },
          bks.length ? bks.map((b, bi) => h('div', { class: 'cm-card' },
            h('div', { class: 'cm-info' }, h('b', {}, `${b.kind === 'contacts' ? '👤' : '📞'} ${b.label}`), h('small', {}, fmtDateTime(b.at))),
            h('div', { class: 'cm-acts' },
              h('button', { onclick: () => saveBackupFile(`ESMAIRO-${b.kind}-${b.count}.json`, JSON.stringify(b.data, null, 2), 'application/json', toast, lang) }, '⤓ JSON'),
              b.kind === 'contacts' && window.api && window.api.importContacts ? h('button', { class: 'pr', onclick: async () => {
                const r = await window.api.importContacts(b.data);
                toast(r && r.ok ? `✓ Restored ${r.count}` : 'Grant Write Contacts permission first');
              } }, tr(lang, 'bk_restore')) : null,
              h('button', { onclick: () => { bks.splice(bi, 1); setLs(LS_PH_BK, bks); draw(); } }, '✕')
            )
          )) : h('div', { class: 'empty' }, tr(lang, 'bk_empty'))
        );
      }

      root.replaceChildren(...[hero, deskNote, permBanner, body].filter(Boolean));
    };

    draw();
    loadAll();
    return root;
  }

  // ===================== 2) ESMAIRO SMART SMS =====================
  function renderSms(ctx) {
    const { h, toast, lang } = ctx;
    const root = h('div', { class: 'cm-wrap' });
    let subTab = isAndroid() ? 'inbox' : 'extract'; // inbox | extract | backups
    let detectOn = getLs(LS_DETECT, true);
    let perms = { sms: false, contacts: false };
    let smsAll = [];
    let contactsMap = new Map();
    let searchQ = '';
    let activeThread = null;
    let selMsgIds = new Set();
    let pasteText = '';
    let loaded = false;

    const loadAll = async () => {
      if (!isAndroid() || !window.api || !window.api.phonePermStatus) { loaded = true; draw(); return; }
      perms = await window.api.phonePermStatus();
      const tasks = [];
      if (perms.sms) tasks.push(window.api.getSmsList().then(r => { smsAll = Array.isArray(r) ? r : []; }));
      if (perms.contacts) tasks.push(window.api.getContacts().then(list => {
        contactsMap = new Map();
        (list || []).forEach(c => {
          const tail = toEnDigits(c.number).replace(/\D/g, '').slice(-9);
          if (tail.length >= 7) contactsMap.set(tail, c.name);
        });
      }));
      await Promise.all(tasks);
      loaded = true;
      draw();
    };

    const nameFor = addr => {
      const tail = toEnDigits(addr).replace(/\D/g, '').slice(-9);
      return (tail.length >= 7 && contactsMap.get(tail)) || addr || 'Unknown';
    };

    const backupMsgs = async (items, tag = 'selected') => {
      if (!items.length) return;
      const ts = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
      const bk = getLs(LS_SMS_BK, []);
      bk.unshift({ id: 'sb_' + Date.now(), at: Date.now(), count: items.length, label: `${items.length} SMS (${tag})`, data: items });
      setLs(LS_SMS_BK, bk.slice(0, 40));
      const payload = JSON.stringify({ app: 'ESMAIRO-Smart-SMS', at: Date.now(), count: items.length, messages: items }, null, 2);
      await saveBackupFile(`ESMAIRO-SMS-${items.length}-${ts}.json`, payload, 'application/json', toast, lang);
    };

    const draw = () => {
      const hero = h('div', { class: 'cm-hero' },
        h('div', { class: 'cm-hero-t' }, h('h2', {}, '💬 ' + tr(lang, 'sms_title')), h('p', {}, tr(lang, 'sms_sub'))),
        h('div', { class: 'cm-tabs' },
          h('button', { class: 'cm-tab' + (detectOn ? ' on' : ''), onclick: () => { detectOn = !detectOn; setLs(LS_DETECT, detectOn); draw(); } }, detectOn ? ('✨ ' + tr(lang, 'detect_on')) : tr(lang, 'detect_off')),
          [['inbox', `${tr(lang, 'tab_inbox')} (${smsAll.length})`], ['extract', tr(lang, 'tab_extract')], ['backups', tr(lang, 'tab_backups')]].map(([id, lbl]) =>
            h('button', { class: 'cm-tab' + (subTab === id ? ' on' : ''), onclick: () => { subTab = id; activeThread = null; draw(); } }, lbl)
          )
        )
      );

      const deskNote = !isAndroid() ? h('div', { class: 'cm-perm' }, h('span', {}, 'ℹ️ ' + tr(lang, 'desktop_note'))) : null;
      const permBanner = isAndroid() && loaded && !perms.sms ? h('div', { class: 'cm-perm' },
        h('span', {}, tr(lang, 'perm_sms_desc')),
        h('button', { class: 'pr', onclick: async () => { perms = await window.api.requestCommsPerm('sms'); await loadAll(); } }, '🔓 ' + tr(lang, 'grant_perm'))
      ) : null;

      let body = null;
      if (subTab === 'extract') {
        const resHost = h('div', { style: 'margin-top:8px' });
        const ta = h('textarea', {
          rows: '5', placeholder: tr(lang, 'paste_ph'),
          style: 'width:100%;padding:12px;border-radius:12px;background:var(--pn);color:var(--tx);border:1px solid var(--bd);font:inherit;resize:vertical',
          oninput: e => { pasteText = e.target.value; paintExt(); }
        }, pasteText);
        const paintExt = () => {
          const ch = entityChipsEl(h, pasteText, lang, toast, true);
          resHost.replaceChildren(ch || h('small', { style: 'color:var(--mu)' }, tr(lang, 'no_entities')));
        };
        paintExt();
        body = h('div', { class: 'cm-msg' },
          ta,
          h('div', { class: 'row' },
            h('button', { onclick: async () => { try { pasteText = String(await (window.api.clipRead ? window.api.clipRead() : navigator.clipboard.readText()) || ''); ta.value = pasteText; paintExt(); } catch {} } }, '📋 Paste'),
            h('button', { onclick: () => { pasteText = ''; ta.value = ''; paintExt(); } }, '✕')
          ),
          resHost
        );
      } else if (subTab === 'backups') {
        const bks = getLs(LS_SMS_BK, []);
        body = h('div', { class: 'cm-backup-drawer' },
          bks.length ? bks.map((b, bi) => h('div', { class: 'cm-card' },
            h('div', { class: 'cm-info' }, h('b', {}, '💬 ' + b.label), h('small', {}, fmtDateTime(b.at))),
            h('div', { class: 'cm-acts' },
              h('button', { class: 'pr', onclick: () => saveBackupFile(`ESMAIRO-SMS-${b.count}.json`, JSON.stringify(b.data, null, 2), 'application/json', toast, lang) }, '⤓ JSON'),
              h('button', { onclick: () => {
                const txt = (b.data || []).map(m => `[${fmtDateTime(m.date)}] ${m.address}\n${m.body}\n---`).join('\n\n');
                saveBackupFile(`ESMAIRO-SMS-${b.count}.txt`, txt, 'text/plain', toast, lang);
              } }, '⤓ TXT'),
              h('button', { onclick: () => { bks.splice(bi, 1); setLs(LS_SMS_BK, bks); draw(); } }, '✕')
            )
          )) : h('div', { class: 'empty' }, tr(lang, 'bk_empty'))
        );
      } else if (activeThread) {
        const msgs = smsAll.filter(m => String(m.threadId || m.address) === activeThread).sort((a, b) => a.date - b.date);
        const peerAddr = msgs[0] ? msgs[0].address : activeThread;
        body = h('div', { style: 'display:flex;flex-direction:column;gap:8px' },
          h('div', { class: 'cm-bar' },
            h('button', { onclick: () => { activeThread = null; draw(); } }, tr(lang, 'back_threads')),
            h('b', { style: 'flex:1' }, nameFor(peerAddr)),
            h('button', { onclick: () => { msgs.forEach(m => selMsgIds.add(m.id)); draw(); } }, tr(lang, 'sel_all')),
            selMsgIds.size ? h('button', { onclick: () => { selMsgIds.clear(); draw(); } }, tr(lang, 'sel_none')) : null,
            selMsgIds.size ? h('button', { class: 'pr', onclick: () => backupMsgs(smsAll.filter(m => selMsgIds.has(m.id)), 'pick') }, `💾 ${tr(lang, 'bk_sel')} (${selMsgIds.size})`) : null,
            window.api && window.api.openSmsCompose ? h('button', { onclick: () => window.api.openSmsCompose(peerAddr, '') }, '✉ ' + tr(lang, 'new_sms')) : null
          ),
          msgs.map(m => {
            const on = selMsgIds.has(m.id);
            const chips = detectOn ? entityChipsEl(h, m.body, lang, toast, true) : null;
            return h('div', { class: 'cm-msg' + (m.type === 2 ? ' sent' : '') + (on ? ' sel' : '') },
              h('div', { class: 'cm-msg-top' },
                h('input', { type: 'checkbox', class: 'cm-chk', checked: on, onchange: e => { if (e.target.checked) selMsgIds.add(m.id); else selMsgIds.delete(m.id); draw(); } }),
                h('span', { style: 'flex:1' }, `${m.type === 2 ? tr(lang, 'type_out') : tr(lang, 'type_in')} · ${fmtDateTime(m.date)}`),
                h('button', { title: tr(lang, 'bk_sel'), onclick: () => backupMsgs([m], 'single') }, '💾'),
                h('button', { title: 'Copy', onclick: () => copyVal(m.body, toast, lang) }, '📋')
              ),
              h('div', { class: 'cm-msg-body', dir: 'auto' }, m.body),
              chips
            );
          })
        );
      } else {
        // Group messages by threadId/address (with instant search across sender & message text)
        const q = searchQ.trim().toLowerCase();
        const threads = new Map();
        for (const m of smsAll) {
          if (q && !(m.body || '').toLowerCase().includes(q) && !(m.address || '').toLowerCase().includes(q) && !nameFor(m.address).toLowerCase().includes(q)) continue;
          const tk = String(m.threadId || m.address);
          if (!threads.has(tk)) threads.set(tk, { key: tk, address: m.address, latest: m, count: 0, msgs: [] });
          const g = threads.get(tk);
          g.count++; g.msgs.push(m);
          if (m.date > g.latest.date) g.latest = m;
        }
        const sorted = [...threads.values()].sort((a, b) => b.latest.date - a.latest.date);
        body = h('div', { style: 'display:flex;flex-direction:column;gap:8px' },
          h('div', { class: 'cm-bar' },
            h('input', { type: 'search', placeholder: tr(lang, 'search'), value: searchQ, oninput: e => { searchQ = e.target.value; draw(); } }),
            selMsgIds.size ? h('button', { class: 'pr', onclick: () => backupMsgs(smsAll.filter(m => selMsgIds.has(m.id)), 'pick') }, `💾 ${tr(lang, 'bk_sel')} (${selMsgIds.size})`) : null,
            smsAll.length ? h('button', { onclick: () => backupMsgs(smsAll, 'all') }, tr(lang, 'bk_all')) : null,
            window.api && window.api.openSmsCompose ? h('button', { class: 'pr', onclick: () => window.api.openSmsCompose('', '') }, '＋ ' + tr(lang, 'new_sms')) : null
          ),
          h('div', { class: 'cm-list' }, sorted.slice(0, 120).map(g => {
            const dispName = nameFor(g.address);
            const chips = detectOn ? entityChipsEl(h, g.latest.body, lang, toast, true) : null;
            return h('div', { class: 'cm-msg', style: 'cursor:pointer', onclick: () => { activeThread = g.key; draw(); } },
              h('div', { class: 'cm-card', style: 'border:0;padding:0;background:transparent' },
                h('div', { class: 'cm-av', style: `background:${avColor(dispName)}` }, (dispName || '?')[0].toUpperCase()),
                h('div', { class: 'cm-info' },
                  h('b', {}, `${dispName} (${g.count})`),
                  h('small', { dir: 'auto' }, String(g.latest.body || '').slice(0, 110))
                ),
                h('small', { style: 'color:var(--mu);font-size:11px;flex:none' }, fmtDateTime(g.latest.date))
              ),
              chips
            );
          }))
        );
      }

      root.replaceChildren(...[hero, deskNote, permBanner, body].filter(Boolean));
    };

    draw();
    loadAll();
    return root;
  }

  window.ESMAIRO_COMMS = { renderPhone, renderSms, extractEntities, clearCleanup: () => {} };
})();
