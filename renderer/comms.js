/* ESMAIRO Phone (esphone) & Smart SMS (essms) v2.12 — In-App Calling, Direct SMS & Smart Detection */
(function () {
  // Fixed inline vector icons; paths are static, never derived from message content.
  const iconPaths = {
    manage: '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="17" r="2"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 3.1 5.2 2 2 0 0 1 5.1 3h3a2 2 0 0 1 2 1.7l.3 2a2 2 0 0 1-.6 1.7l-1.2 1.2a16 16 0 0 0 5.8 5.8l1.2-1.2a2 2 0 0 1 1.7-.6l2 .3a2 2 0 0 1 1.7 2z"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    send: '<path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z"/>',
    message: '<path d="M4 5h16v12H8l-4 3V5z"/><path d="M8 9h8M8 13h5"/>',
    dial: '<circle cx="6" cy="5" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="18" cy="5" r="1"/><circle cx="6" cy="11" r="1"/><circle cx="12" cy="11" r="1"/><circle cx="18" cy="11" r="1"/><circle cx="6" cy="17" r="1"/><circle cx="12" cy="17" r="1"/><circle cx="18" cy="17" r="1"/>',
    history: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    contacts: '<circle cx="12" cy="8" r="3"/><path d="M5 20a7 7 0 0 1 14 0"/>',
    backup: '<path d="M5 5h14v14H5zM8 5v5h8V5M8 19v-6h8v6"/>',
    extract: '<path d="M5 4h11l3 3v13H5zM9 10h6M9 14h6"/>'
  };
  // Icon packs contain different drawings, not merely different backgrounds.
  const iconPacks = {
    line: iconPaths,
    soft: {
      phone:'<path d="M5 4c1.5-1 3-1 4 .5l1.2 2c.5 1 .2 1.8-.6 2.5l-.8.7a15 15 0 0 0 5.5 5.5l.7-.8c.7-.8 1.5-1.1 2.5-.6l2 1.2c1.5 1 1.5 2.5.5 4-1.2 1.8-3 2.3-5 1.5C9 18.8 5.2 15 3.5 9 2.7 7 3.2 5.2 5 4z"/>',
      message:'<path d="M4 11.5C4 7.4 7.5 4 12 4s8 3.4 8 7.5S16.5 19 12 19c-1.2 0-2.4-.2-3.3-.7L5 20l.9-3.4A7.1 7.1 0 0 1 4 11.5z"/><path d="M8 11h8M8 14h5"/>',
      dial:'<circle cx="7" cy="6" r="1.6"/><circle cx="12" cy="6" r="1.6"/><circle cx="17" cy="6" r="1.6"/><circle cx="7" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="17" cy="12" r="1.6"/><circle cx="7" cy="18" r="1.6"/><circle cx="12" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/>',
      history:'<path d="M4 12a8 8 0 1 0 2-5M4 4v4h4M12 7v5l3 2"/>',
      contacts:'<rect x="4" y="3" width="16" height="18" rx="5"/><circle cx="12" cy="9" r="2.3"/><path d="M8 17c.7-2 2-3 4-3s3.3 1 4 3"/>',
      extract:'<rect x="4" y="3" width="16" height="18" rx="4"/><path d="M8 8h8M8 12h8M8 16h4"/>',
      backup:'<path d="M5 19h14a3 3 0 0 0 0-6h-.5A6.5 6.5 0 0 0 6 11a4 4 0 0 0-1 8zM12 9v7m-3-3 3 3 3-3"/>'
    },
    minimal: {
      phone:'<path d="M5 4c-1 4 1 8 4 11s7 5 11 4l1-3-4-2-2 2c-3-1-6-4-7-7l2-2-2-4z"/>',
      message:'<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h6"/>',
      dial:'<path d="M6 5h.1M12 5h.1M18 5h.1M6 11h.1M12 11h.1M18 11h.1M6 17h.1M12 17h.1M18 17h.1" stroke-width="4"/>',
      history:'<path d="M4 12a8 8 0 1 0 8-8M4 5v7h7M12 7v5l4 3"/>',
      contacts:'<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-4 3-6 7-6s7 2 7 6"/>',
      backup:'<path d="M4 15v4h16v-4M12 4v11m-4-4 4 4 4-4"/>',
      extract:'<path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5"/>'
    },
    vivid: {
      phone:'<path fill="currentColor" fill-opacity=".20" d="M5 3c-2 2-1 7 3 12s9 7 12 5l1-4-4-2-2 2c-3-1-6-4-7-7l2-2-2-4z"/><path d="M5 3c-2 2-1 7 3 12s9 7 12 5l1-4-4-2-2 2c-3-1-6-4-7-7l2-2-2-4z"/>',
      message:'<path fill="currentColor" fill-opacity=".20" d="M3 6c0-2 2-3 4-3h10c2 0 4 1 4 3v9c0 2-2 3-4 3h-5l-5 3v-3c-2 0-4-1-4-3z"/><path d="M3 6c0-2 2-3 4-3h10c2 0 4 1 4 3v9c0 2-2 3-4 3h-5l-5 3v-3c-2 0-4-1-4-3zM7 8h10M7 12h7"/>',
      dial:'<rect fill="currentColor" fill-opacity=".18" x="3" y="3" width="18" height="18" rx="5"/><path d="M7 7h.1M12 7h.1M17 7h.1M7 12h.1M12 12h.1M17 12h.1M7 17h.1M12 17h.1M17 17h.1" stroke-width="3"/>',
      history:'<circle fill="currentColor" fill-opacity=".18" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 3"/>',
      contacts:'<path fill="currentColor" fill-opacity=".18" d="M4 4h16v16H4z"/><rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="12" cy="9" r="2.5"/><path d="M7.5 17c1-3 8-3 9 0"/>',
      backup:'<path fill="currentColor" fill-opacity=".18" d="M4 16a4 4 0 0 1 3-4 5 5 0 0 1 10-1 4 4 0 1 1 1 8H7a3 3 0 0 1-3-3z"/><path d="M4 16a4 4 0 0 1 3-4 5 5 0 0 1 10-1 4 4 0 1 1 1 8H7a3 3 0 0 1-3-3zM12 9v7m-3-3 3 3 3-3"/>',
      extract:'<rect fill="currentColor" fill-opacity=".18" x="4" y="3" width="16" height="18" rx="3"/><rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/>'
    },
    bold: {
      phone:'<path d="M6 3 4 4c-2 1-1 5 2 9s7 7 10 8c2 1 4 0 5-2l-4-4-3 2c-2-1-5-4-6-6l2-3z"/>',
      message:'<path d="M3 4h18v13H9l-5 4v-4H3z"/><path d="M7 9h10M7 13h7"/>',
      dial:'<path d="M4 4h4v4H4zM10 4h4v4h-4zM16 4h4v4h-4zM4 10h4v4H4zM10 10h4v4h-4zM16 10h4v4h-4zM4 16h4v4H4zM10 16h4v4h-4zM16 16h4v4h-4z"/>',
      history:'<path d="M4 5v5h5M4 10a9 9 0 1 1 1 7M12 6v6l4 3"/>',
      contacts:'<path d="M5 3h14v18H5zM3 7h4M3 12h4M3 17h4"/><circle cx="12" cy="9" r="2"/><path d="M8 18c0-3 8-3 8 0"/>',
      extract:'<path d="M4 3h12l4 4v14H4zM15 3v5h5M7 11h10M7 15h10"/>',
      backup:'<path d="M4 4h14l2 2v14H4zM7 4v6h10V4M7 20v-7h10v7"/>'
    }
  };
  const icon = (h, name) => {
    const svg = pack => '<svg class="cm-pack-'+pack+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(pack==='bold'?'2.5':'1.8')+'" stroke-linecap="round" stroke-linejoin="round">' + ((iconPacks[pack] && iconPacks[pack][name]) || iconPaths[name] || '') + '</svg>';
    return h('span', {class:'cm-icon', 'aria-hidden':'true', html:svg('line')+svg('soft')+svg('bold')+svg('minimal')+svg('vivid')});
  };
  const FA_DIG = '۰۱۲۳۴۵۶۷۸۹';
  const AR_DIG = '٠١٢٣٤٥٦٧٨٩';
  const toEnDigits = s => String(s || '')
    .replace(/[۰-۹]/g, ch => String(FA_DIG.indexOf(ch)))
    .replace(/[٠-٩]/g, ch => String(AR_DIG.indexOf(ch)));

  const LS_DETECT = 'escomms_detect_on';
  const LS_SMS_BK = 'escomms_sms_backups_v1';
  const LS_PH_BK = 'escomms_phone_backups_v1';
  const LS_CALL_SIM = 'escomms_call_sim_v1';
  const LS_SMS_SIM = 'escomms_sms_sim_v1';
  const LS_HIDDEN_SMS = 'escomms_hidden_sms_v1';

  const getLs = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } };
  const setLs = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  const isAndroid = () => !!(window.EsmairoAndroidHub || (document.documentElement && document.documentElement.classList.contains('is-android')));

  // Do not treat withheld, provider sentinel or alphanumeric sender IDs as phone numbers.
  function usablePhoneNumber(value, presentation) {
    if (presentation != null && Number(presentation) !== 1) return '';
    const n = toEnDigits(value).trim();
    if (!n || /^-[123]$/.test(n) || !/^\+?[0-9() .-]+$/.test(n) || (n.match(/[0-9]/g) || []).length < 3) return '';
    return n;
  }
  function saveNumber(number) {
    if (!number || !isAndroid() || !window.api || typeof window.api.addContactNative !== 'function') return;
    window.api.addContactNative('', number);
  }

  const STR = {
    en: {
      ph_title: 'ESMAIRO Phone', ph_sub: 'In-app dialer, contacts, call history & backup',
      sms_title: 'Messages', sms_sub: 'Your conversations, in one place',
      tab_dial: 'Keypad', tab_contacts: 'Contacts', tab_calls: 'Recents',
      tab_inbox: 'Chats', tab_backups: 'Backups',
      grant_perm: 'Grant Access', app_info: 'App Info (Restricted)',
      perm_phone_desc: 'Allow Phone, Contacts & Call Log access for in-app calling.',
      perm_sms_desc: 'Allow SMS read & send permissions to view/send messages right inside ESMAIRO Hub.',
      perm_sms_tip: 'Android 13/14 sideload note: if Grant is blocked, tap App Info → top ⋮ menu → Allow restricted settings.',
      set_def_dialer: 'Set Default Phone', is_def_dialer: 'Default Phone ✓',
      more: 'Show more', search: 'Search…', call: 'Call', sms: 'SMS', copy_digits: 'Copy digits',
      copy_ir: 'Copy IBAN', copy_noir: 'Copy without country code', copy_otp: 'Copy code',
      sel_all: 'All', sel_none: 'Clear', bk_sel: 'Backup', bk_all: 'Backup all',
      bk_restore: 'Restore', bk_saved: 'Backup saved ✓', bk_empty: 'No saved backups yet.',
      detect_on: 'Message suggestions: on', detect_off: 'Message suggestions: off',
      new_sms: 'New SMS', add_contact: 'Add', paste_ph: 'Paste text with a card, IR Shaba, phone number, or OTP code…',
      no_entities: 'No card, Shaba, phone number, or code detected.',
      desktop_note: 'Calling and SMS require the Android app. You can still inspect text in a draft.',
      card_lbl: 'Card', shaba_lbl: 'IBAN', phone_lbl: 'Phone', otp_lbl: 'Code',
      type_in: 'In', type_out: 'Out', type_miss: 'Missed',
      back_threads: 'Chats', msg_ph: 'Write SMS…', num_ph: 'Recipient number (e.g. 0912…)',
      sms_sent: 'SMS queued; waiting for the mobile network' , sms_fail: 'SMS failed — check permission/SIM', copied: 'Copied ✓', send: 'Send',
      set_def_sms: 'Set Default SMS', is_def_sms: 'Default SMS ✓',
      del_sms: 'Delete', del_thread: 'Delete chat', del_confirm: 'Delete selected SMS permanently?',
      del_thread_confirm: 'Delete this entire conversation?', sms_deleted: 'Deleted ✓', sms_del_fail: 'Could not delete SMS',
      need_def_sms: 'Android requires ESMAIRO Hub to be the Default SMS app to permanently delete from the phone inbox.',
      hide_local: 'Hide in app only', sms_hidden_toast: 'Hidden in ESMAIRO Hub only', show_hidden: 'Show hidden', sim_all: 'All SIMs', sim_unknown_notice: 'Some messages have no SIM information from Android; they are shown here as unknown.', sim_unknown: 'Unknown SIM'
    },
    fa: {
      ph_title: 'تماس ESMAIRO', ph_sub: 'شماره‌گیر مدرن داخلی، تماس مستقیم، مخاطبین و بکاپ',
      sms_title: 'پیام‌ها', sms_sub: 'همهٔ گفتگوهای شما در یک جا',
      tab_dial: 'شماره‌گیر', tab_contacts: 'مخاطبین', tab_calls: 'تماس‌ها',
      tab_inbox: 'پیامک‌ها', tab_backups: 'بکاپ‌ها',
      grant_perm: 'دادن دسترسی', app_info: 'تنظیمات برنامه',
      perm_phone_desc: 'برای تماس مستقیم داخل برنامه، مخاطبین و سابقه تماس دسترسی بدهید.',
      perm_sms_desc: 'برای خواندن و ارسال مستقیم پیامک داخل برنامه، دسترسی پیامک را فعال کنید.',
      perm_sms_tip: 'نکته اندروید ۱۳ و ۱۴: اگر دکمه دسترسی باز نشد، روی «تنظیمات برنامه» بزنید ← سه‌نقطه بالا ← Allow restricted settings.',
      set_def_dialer: 'تنظیم تماس پیش‌فرض', is_def_dialer: 'تماس پیش‌فرض فعال ✓',
      more: 'نمایش بیشتر', search: 'جستجو…', call: 'تماس', sms: 'پیامک', copy_digits: 'کپی فقط اعداد',
      copy_ir: 'کپی شماره کامل', copy_noir: 'کپی بدون کد کشور', copy_otp: 'کپی کد',
      sel_all: 'همه', sel_none: 'لغو', bk_sel: 'بکاپ', bk_all: 'بکاپ همه',
      bk_restore: 'بازیابی', bk_saved: 'ذخیره شد ✓', bk_empty: 'هنوز بکاپی ذخیره نشده.',
      detect_on: 'پیشنهادهای پیام: روشن', detect_off: 'پیشنهادهای پیام: خاموش',
      new_sms: 'پیام جدید', add_contact: 'جدید', paste_ph: 'هر متنی که شماره کارت، شبا (IR...)، شماره تماس یا کد دارد پیست کنید…',
      no_entities: 'کارت، شبا، شماره تماس یا کدی شناسایی نشد.',
      desktop_note: 'تماس و پیامک به نسخهٔ اندروید نیاز دارند. بررسی متن در پیش‌نویس اینجا هم در دسترس است.',
      card_lbl: 'کارت', shaba_lbl: 'IBAN / شبا', phone_lbl: 'شماره', otp_lbl: 'کد',
      type_in: 'ورودی', type_out: 'خروجی', type_miss: 'ازدست‌رفته',
      back_threads: 'گفتگوها', msg_ph: 'پیام خود را بنویسید…', num_ph: 'شماره گیرنده (مثلاً 0912…)',
      sms_sent: 'پیامک در صف ارسال شبکه قرار گرفت' , sms_fail: 'ارسال نشد — دسترسی/سیم‌کارت را بررسی کنید', copied: 'کپی شد ✓', send: 'ارسال',
      set_def_sms: 'تنظیم پیامک پیش‌فرض', is_def_sms: 'پیامک پیش‌فرض فعال ✓',
      del_sms: 'حذف', del_thread: 'حذف گفتگو', del_confirm: 'پیامک‌های انتخاب‌شده به‌طور دائم حذف شوند؟',
      del_thread_confirm: 'کل این گفتگو حذف شود؟', sms_deleted: 'حذف شد ✓', sms_del_fail: 'حذف پیامک انجام نشد',
      need_def_sms: 'در اندروید برای حذف دائمی از حافظه گوشی باید ESMAIRO Hub برنامه پیش‌فرض پیامک باشد.',
      hide_local: 'مخفی‌سازی فقط در برنامه', sms_hidden_toast: 'فقط داخل برنامه مخفی شد', show_hidden: 'نمایش مخفی‌ها', sim_all: 'همه سیم‌کارت‌ها', sim_unknown_notice: 'سیم‌کارت برخی پیام‌ها در اندروید مشخص نیست؛ این پیام‌ها با برچسب نامشخص نمایش داده می‌شوند.', sim_unknown: 'سیم‌کارت نامشخص'
    },
    ar: {
      ph_title: 'هاتف ESMAIRO', ph_sub: 'لوحة اتصال حديثة ومكالمات مباشرة ونسخ احتياطي',
      sms_title: 'الرسائل', sms_sub: 'كل محادثاتك في مكان واحد',
      tab_dial: 'لوحة', tab_contacts: 'الجهات', tab_calls: 'السجل',
      tab_inbox: 'المحادثات', tab_backups: 'النسخ',
      grant_perm: 'منح الإذن', app_info: 'معلومات التطبيق',
      perm_phone_desc: 'اسمح بالوصول للهاتف وجهات الاتصال والسجل للاتصال المباشر.',
      perm_sms_desc: 'اسمح بقراءة وإرسال الرسائل داخل التطبيق مباشرة.',
      perm_sms_tip: 'في أندرويد 13/14: إذا لم يظهر الإذن اضغط معلومات التطبيق ← ⋮ ← السماح بالإعدادات المقيدة.',
      set_def_dialer: 'تعيين كافتراضي', is_def_dialer: 'الهاتف الافتراضي ✓',
      more: 'عرض المزيد', search: 'بحث…', call: 'اتصال', sms: 'رسالة', copy_digits: 'الأرقام فقط',
      copy_ir: 'نسخ IBAN', copy_noir: 'نسخ دون رمز البلد', copy_otp: 'نسخ الرمز',
      sel_all: 'الكل', sel_none: 'إلغاء', bk_sel: 'نسخ', bk_all: 'نسخ الكل',
      bk_restore: 'استعادة', bk_saved: 'تم الحفظ ✓', bk_empty: 'لا توجد نسخ بعد.',
      detect_on: 'اقتراحات الرسائل: مفعلة', detect_off: 'اقتراحات الرسائل: متوقفة',
      new_sms: 'رسالة جديدة', add_contact: 'جديد', paste_ph: 'الصق أي نص به بطاقة أو شبا أو هاتف أو رمز…',
      no_entities: 'لم يُكتشف شيء.',
      desktop_note: 'الاتصال والرسائل على أندرويد. يمكنك مراجعة النص في مسودة هنا.',
      card_lbl: 'بطاقة', shaba_lbl: 'شبا', phone_lbl: 'هاتف', otp_lbl: 'رمز',
      type_in: 'واردة', type_out: 'صادرة', type_miss: 'فائتة',
      back_threads: 'المحادثات', msg_ph: 'اكتب رسالتك…', num_ph: 'رقم المستلم…',
      sms_sent: 'الرسالة في انتظار الإرسال عبر الشبكة' , sms_fail: 'فشل الإرسال', copied: 'تم النسخ ✓', send: 'إرسال',
      set_def_sms: 'تعيين كافتراضي للرسائل', is_def_sms: 'الرسائل الافتراضية ✓',
      del_sms: 'حذف', del_thread: 'حذف المحادثة', del_confirm: 'حذف الرسائل المحددة نهائياً؟',
      del_thread_confirm: 'حذف المحادثة بالكامل؟', sms_deleted: 'تم الحذف ✓', sms_del_fail: 'تعذر الحذف',
      need_def_sms: 'يتطلب أندرويد تعيين ESMAIRO Hub كتطبيق الرسائل الافتراضي للحذف النهائي من الهاتف.',
      hide_local: 'إخفاء في التطبيق فقط', sms_hidden_toast: 'تم الإخفاء داخل التطبيق فقط', show_hidden: 'إظهار المخفية', sim_all: 'كل شرائح SIM', sim_unknown_notice: 'بعض الرسائل لا تتضمن معلومات الشريحة؛ تظهر بأنها غير معروفة.', sim_unknown: 'شريحة غير معروفة'
    }
  };
  const tr = (lang, k) => (STR[lang] && STR[lang][k]) || STR.en[k] || k;

  // Luhn only validates the checksum; it does not establish that a card exists.
  function isCardNumber(digits) {
    if (!/^\d{13,19}$/.test(digits) || /^(\d)\1+$/.test(digits)) return false;
    let sum = 0, double = false;
    for (let i = digits.length - 1; i >= 0; i--) {
      let n = digits.charCodeAt(i) - 48;
      if (double) { n *= 2; if (n > 9) n -= 9; }
      sum += n; double = !double;
    }
    return sum % 10 === 0;
  }

  function extractEntities(rawText) {
    const text = toEnDigits(rawText);
    const out = { shabas: [], cards: [], phones: [], otps: [] };
    const seen = new Set();
    const consumedRanges = [];
    const overlaps = (s, e) => consumedRanges.some(([a, b]) => s < b && e > a);

    // Registry lengths, including country and check digits. Unknown countries are
    // rejected rather than guessing. The checksum is ISO 13616 MOD-97.
    const ibanLengths = {AD:24,AE:23,AL:28,AT:20,AZ:28,BA:20,BE:16,BG:22,BH:22,BR:29,BY:28,CH:21,CR:22,CY:28,CZ:24,DE:22,DK:18,DO:28,EE:20,EG:29,ES:24,FI:18,FO:18,FR:27,GB:22,GE:22,GI:23,GL:18,GR:27,GT:28,HR:21,HU:28,IE:22,IL:23,IQ:23,IR:26,IS:26,IT:27,JO:30,KW:30,KZ:20,LB:28,LC:32,LI:21,LT:20,LU:20,LV:21,LY:25,MC:27,MD:24,ME:22,MK:19,MR:27,MT:31,MU:30,NL:18,NO:15,PK:24,PL:28,PS:29,PT:25,QA:29,RO:24,RS:22,SA:24,SC:31,SD:18,SE:24,SI:19,SK:24,SM:27,SO:23,ST:25,SV:28,TL:23,TN:24,TR:26,UA:29,VA:22,VG:24,XK:20};
    function validIban(value) {
      if (!/^[A-Z]{2}[0-9]{2}[A-Z0-9]+$/.test(value) || ibanLengths[value.slice(0,2)] !== value.length) return false;
      let remainder = 0;
      for (const c of value.slice(4) + value.slice(0,4)) {
        const expanded = c >= 'A' && c <= 'Z' ? String(c.charCodeAt(0) - 55) : c;
        for (const digit of expanded) remainder = (remainder * 10 + Number(digit)) % 97;
      }
      return remainder === 1;
    }
    const prefixRe = /(?<![A-Za-z0-9])([A-Za-z]{2})[ \t.\-_/]*([0-9]{2})/g;
    let m;
    while ((m = prefixRe.exec(text)) !== null) {
      const country = m[1].toUpperCase(), length = ibanLengths[country];
      if (!length) continue;
      let value = country + m[2], end = prefixRe.lastIndex;
      while (value.length < length && end < text.length) {
        const c = text[end];
        if (/[A-Za-z0-9]/.test(c)) { value += c.toUpperCase(); end++; }
        else if (/[ \t.\-_/]/.test(c) && /[A-Za-z0-9]/.test(text[end+1] || '')) end++;
        else break;
      }
      // Do not accept a prefix of a longer uninterrupted account identifier.
      if (/[A-Za-z0-9]/.test(text[end] || '') || /^[ \t.\-_/]+[0-9]/.test(text.slice(end))) continue;
      if (value.length !== length || !validIban(value)) continue;
      const raw = text.slice(m.index, end);
      consumedRanges.push([m.index, end]);
      prefixRe.lastIndex = end;
      if (!seen.has('iban:' + value)) {
        seen.add('iban:' + value);
        out.shabas.push({ raw, withIr: value, withoutIr: value.slice(2) });
      }
    }

    const cardRe = /(?<![A-Za-z0-9])\d(?:[ \t.\-_/]?\d){12,18}(?![A-Za-z0-9])/g;
    while ((m = cardRe.exec(text)) !== null) {
      if (overlaps(m.index, m.index + m[0].length)) continue;
      const digits = m[0].replace(/\D/g, '');
      // Reject a prefix or suffix of a longer numeric run, even across separators.
      const before = text.slice(0, m.index), after = text.slice(m.index + m[0].length);
      if (/[0-9][ \t.\-_/]+$/.test(before) || /^[ \t.\-_/]+[0-9]/.test(after)) continue;
      if (isCardNumber(digits) && !seen.has('card:' + digits)) {
        seen.add('card:' + digits);
        const grouped = digits.length === 16 ? digits.replace(/(.{4})/g, '$1-').slice(0, -1) : digits;
        out.cards.push({ raw: m[0], digitsOnly: digits, grouped });
        consumedRanges.push([m.index, m.index + m[0].length]);
      }
    }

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

  const hasAnyEntity = e => e && (e.shabas.length || e.cards.length || e.phones.length || e.otps.length);

  async function copyVal(txt, toast, lang) {
    try {
      if (window.api && window.api.clipWrite) {
        const result = await window.api.clipWrite(String(txt));
        if (result === false) throw new Error('Clipboard unavailable');
      } else if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(String(txt));
      else throw new Error('Clipboard unavailable');
      toast(tr(lang, 'copied'));
    } catch { toast(lang === 'fa' ? 'کپی انجام نشد' : lang === 'ar' ? 'تعذر النسخ' : 'Copy failed'); }
  }

  async function saveBackupFile(filename, content, mime, toast, lang) {
    try {
      if (window.api && window.api.saveTextFile) {
        const r = await window.api.saveTextFile(filename, content);
        if (r && r.ok) { toast(tr(lang, 'bk_saved') + ' ' + (r.name || filename)); return true; }
      }
      const blob = new Blob([content], { type: mime || 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 3000);
      toast(tr(lang, 'bk_saved')); return true;
    } catch { toast('Export failed'); return false; }
  }

  function contactsToVcf(list) {
    return list.map(c => ['BEGIN:VCARD', 'VERSION:3.0', `FN:${String(c.name || c.number).replace(/\n/g, ' ')}`, `TEL;TYPE=CELL:${String(c.number || '').trim()}`, 'END:VCARD'].join('\r\n')).join('\r\n');
  }
  const fmtDateTime = ts => { try { return new Date(Number(ts) || 0).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch { return ''; } };
  const simOf = m => (m && m.sim != null ? Number(m.sim) : -1);
  // Providers can report a subscription ID, a slot, or neither. Never assign unknown records to a SIM.
  function recordMatchesSim(record, selected, sims) {
    const sub = simOf(record);
    if (sub >= 0 && sims.some(s => Number(s.subId) === sub)) return sub === Number(selected.subId);
    const slot = record && record.slot != null ? Number(record.slot) : -1;
    const target = selected.slot != null ? Number(selected.slot) : Number(selected.slotNum) - 1;
    return Number.isInteger(slot) && slot >= 0 && Number.isInteger(target) && slot === target;
  }
  function makeSimLabel(sims, sim, slot) {
    const s = (sims || []).find(x => Number(x.subId) === Number(sim));
    if (s) return s.label;
    const sl = Number(slot);
    if (sl >= 0) return 'SIM ' + (sl + 1);
    return Number(sim) >= 0 ? 'SIM' : '';
  }
  const fmtDur = sec => { const s = Math.max(0, Number(sec) || 0); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const avatarColors = ['#2563eb', '#059669', '#d97706', '#7c3aed', '#db2777', '#0891b2', '#ea580c'];
  const avColor = s => { let x = 0; for (const ch of String(s || '?')) x = (x * 31 + ch.charCodeAt(0)) >>> 0; return avatarColors[x % avatarColors.length]; };

  function placeWithSimChoice(h, root, sims, number, preferred, lang, forceChoice = false) {
    if (!window.api || !window.api.placeCall) return;
    const active = sims.filter(s => Number(s.subId) >= 0);
    const selected = active.find(s => Number(s.subId) === Number(preferred));
    if (active.length < 2 || (!forceChoice && selected)) {
      window.api.placeCall(number, selected ? selected.subId : (active.length === 1 ? active[0].subId : -1));
      return;
    }
    const L = (en,fa,ar) => lang === 'fa' ? fa : lang === 'ar' ? ar : en;
    root.querySelector('.cm-sim-choice-overlay')?.remove();
    const overlay = h('div',{class:'cm-spam-overlay cm-sim-choice-overlay',role:'dialog','aria-modal':'true','aria-label':L('Choose a SIM','انتخاب سیم‌کارت','اختيار الشريحة')});
    const close = () => overlay.remove();
    overlay.append(h('div',{class:'cm-spam-panel cm-sim-choice'},
      h('div',{class:'cm-spam-head'},h('h3',{},L('Call with','تماس با','اتصال عبر')),h('button',{type:'button',onclick:close,'aria-label':L('Close','بستن','إغلاق')},'✕')),
      h('div',{dir:'ltr',class:'cm-choice-number'},number),
      h('div',{class:'cm-choice-list'},active.map(s=>h('button',{type:'button',class:'cm-choice-sim',onclick:()=>{close();window.api.placeCall(number,s.subId);}},h('span',{'aria-hidden':'true'},'☎'),h('b',{},s.label))))));
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
    root.append(overlay);
  }

  function entityChipsEl(h, text, lang, toast, allowCall = true, onCall = null) {
    const ent = extractEntities(text);
    if (!hasAnyEntity(ent)) return null;
    const chips = [];
    for (const s of ent.shabas) {
      chips.push(h('span', { class: 'cm-ent shaba' },
        h('span', {}, '🏦 ' + tr(lang, 'shaba_lbl') + ':'), h('code', {}, s.withIr),
        h('button', { onclick: e => { e.stopPropagation(); copyVal(s.withIr, toast, lang); } }, tr(lang, 'copy_ir')),
        h('button', { onclick: e => { e.stopPropagation(); copyVal(s.withoutIr, toast, lang); } }, tr(lang, 'copy_noir'))
      ));
    }
    for (const c of ent.cards) {
      chips.push(h('span', { class: 'cm-ent card' },
        h('span', {}, '💳 ' + tr(lang, 'card_lbl') + ':'), h('code', {}, c.grouped),
        h('button', { onclick: e => { e.stopPropagation(); copyVal(c.digitsOnly, toast, lang); } }, tr(lang, 'copy_digits'))
      ));
    }
    for (const p of ent.phones) {
      chips.push(h('span', { class: 'cm-ent phone' },
        h('span', {}, '📞 ' + tr(lang, 'phone_lbl') + ':'), h('code', {}, p.digitsOnly),
        h('button', { onclick: e => { e.stopPropagation(); copyVal(p.digitsOnly, toast, lang); } }, tr(lang, 'copy_digits')),
        allowCall && window.api && window.api.placeCall ? h('button', { onclick: e => { e.stopPropagation(); onCall ? onCall(p.digitsOnly) : window.api.placeCall(p.digitsOnly, -1); } }, tr(lang, 'call')) : null
      ));
    }
    for (const o of ent.otps) {
      chips.push(h('span', { class: 'cm-ent otp' },
        h('span', {}, '🔑 ' + tr(lang, 'otp_lbl') + ':'), h('code', {}, o.code),
        h('button', { onclick: e => { e.stopPropagation(); copyVal(o.code, toast, lang); } }, tr(lang, 'copy_otp'))
      ));
    }
    return h('div', { class: 'cm-chips' }, chips);
  }

  // Android's launcher decides whether to show a confirmation and whether to pin.
  function shortcutButton(h, toast, lang, tool) {
    if (!isAndroid() || !window.api || typeof window.api.pinCommsShortcut !== 'function') return null;
    const L = (en, fa, ar) => lang === 'fa' ? fa : lang === 'ar' ? ar : en;
    return h('button', {class:'cm-shortcut-btn', type:'button', onclick:async () => {
      try {
        const result = await window.api.pinCommsShortcut(tool, lang);
        toast(result && result.ok ? L('Confirm in your launcher to add the shortcut.', 'برای افزودن میان‌بر، درخواست لانچر را تأیید کنید.', 'أكد الطلب في الشاشة الرئيسية لإضافة الاختصار.') : L('Your launcher does not support adding this shortcut.', 'افزودن میان‌بر توسط لانچر پشتیبانی نشد.', 'لا تدعم الشاشة الرئيسية إضافة هذا الاختصار.'));
      } catch { toast(L('Could not request a shortcut.', 'درخواست میان‌بر انجام نشد.', 'تعذر طلب الاختصار.')); }
    }}, h('span',{'aria-hidden':'true'},'＋'), L('Add to Home','افزودن به صفحه اصلی','إضافة إلى الرئيسية'));
  }

  function backupSchedulePanel(ctx, kind) {
    const {h, toast, lang} = ctx;
    const api = window.api;
    if (!isAndroid() || !api || !api.commsBackupState || !api.backupFolder) return null;
    const L = (en,fa,ar) => lang === 'fa' ? fa : lang === 'ar' ? ar : en;
    let folder = '';
    const status = h('small', {class:'mu'}, L('Loading…','در حال بارگذاری…','جار التحميل…'));
    const amount = h('input', {type:'text', inputmode:'numeric', value:'1', 'aria-label':L('Interval','فاصله','الفترة')});
    const unit = h('select', {'aria-label':L('Unit','واحد','الوحدة')}, [['minute',L('Minutes','دقیقه','دقائق')],['hour',L('Hours','ساعت','ساعات')],['day',L('Days','روز','أيام')],['month',L('Months','ماه','أشهر')]].map(([v,label])=>h('option',{value:v},label)));
    const folderStatus = h('small',{class:'mu'}, L('No folder selected','پوشه انتخاب نشده','لم يتم اختيار مجلد'));
    const panel = h('section', {class:'cm-backup-schedule'}, h('h3',{},L('Automatic backup','بکاپ خودکار','نسخ احتياطي تلقائي')),
      h('p',{},kind === 'sms' ? L('Backs up SMS to the selected folder.','از پیامک‌ها در پوشه انتخابی بکاپ می‌گیرد.','ينسخ الرسائل إلى المجلد المحدد.') : L('Backs up contacts and call history to the selected folder.','از مخاطبان و تاریخچه تماس در پوشه انتخابی بکاپ می‌گیرد.','ينسخ جهات الاتصال وسجل المكالمات إلى المجلد المحدد.')),
      h('small',{},L('JSON files are not encrypted. Choose a private folder. Up to three snapshots are kept. Android may delay scheduled runs, especially at one-minute intervals.','فایل‌های JSON رمزگذاری نشده‌اند؛ پوشه امن انتخاب کنید. حداکثر سه نسخه نگهداری می‌شود. اندروید ممکن است اجرا را به‌ویژه در فاصله یک دقیقه به تأخیر بیندازد.','ملفات JSON غير مشفرة؛ اختر مجلداً خاصاً. تُحفظ ثلاث نسخ وقد يؤخر أندرويد التنفيذ.')),
      h('small',{},L('These snapshots do not yet have an in-app restore option.','بازیابی این نسخه‌ها در برنامه هنوز فراهم نیست.','استعادة هذه النسخ داخل التطبيق غير متاحة بعد.')),
      h('div',{class:'cm-backup-controls'},amount,unit,h('button',{type:'button',onclick:async()=>{const selected=await api.backupFolder(); const v=Array.isArray(selected)?selected[0]:selected; if(v){folder=String(v);folderStatus.textContent=L('Folder selected','پوشه انتخاب شد','تم اختيار المجلد');}}},L('Choose folder','انتخاب پوشه','اختيار مجلد'))),folderStatus,
      h('div',{class:'cm-backup-controls'},h('button',{class:'pr',type:'button',onclick:async()=>{const n=Number(toEnDigits(amount.value).trim()); if(!Number.isInteger(n)||n<1||n>10000){toast(L('Enter a valid interval.','فاصله معتبر وارد کنید.','أدخل فترة صالحة.'));return;} if(!folder){toast(L('Choose a folder first.','ابتدا پوشه را انتخاب کنید.','اختر مجلداً أولاً.'));return;} const r=await api.commsBackupConfigure(kind,folder,n,unit.value); if(r&&r.ok){toast(L('Schedule saved.','زمان‌بندی ذخیره شد.','تم حفظ الجدول.'));refresh();} else toast(r&&r.error==='permission'?L('Grant the required SMS or phone permissions first.','ابتدا دسترسی پیامک یا تلفن و مخاطبان را بدهید.','امنح أذونات الرسائل أو الهاتف وجهات الاتصال أولاً.'):L('Could not save schedule or folder access.','زمان‌بندی یا دسترسی پوشه ذخیره نشد.','تعذر حفظ الجدول أو إذن المجلد.'));}},L('Save schedule','ذخیره زمان‌بندی','حفظ الجدول')),
      h('button',{type:'button',onclick:async()=>{const r=await api.commsBackupStop(kind);if(r&&r.ok){toast(L('Schedule disabled.','زمان‌بندی خاموش شد.','تم إيقاف الجدول.'));refresh();}else toast(L('Could not disable.','خاموش نشد.','تعذر الإيقاف.'));}},L('Disable','خاموش','إيقاف'))),status);
    async function refresh(){try{const s=await api.commsBackupState(kind);if(!s)return;folder=s.folder||folder; if(folder)folderStatus.textContent=L('Folder selected','پوشه انتخاب شد','تم اختيار المجلد'); if(s.amount)amount.value=String(s.amount);if(s.unit)unit.value=s.unit;status.textContent=s.enabled ? L('Enabled','فعال','مفعّل')+' · '+L('Next','بعدی','التالي')+': '+fmtDateTime(s.next)+(s.last?' · '+L('Last','آخرین','آخر')+': '+fmtDateTime(s.last):'')+(s.error?' · '+L('Last run failed; check permissions and folder.','آخرین اجرا ناموفق بود؛ دسترسی‌ها و پوشه را بررسی کنید.','فشل التنفيذ الأخير؛ تحقق من الأذونات والمجلد.'):'') : L('Disabled','خاموش','متوقف');}catch{status.textContent=L('Status unavailable','وضعیت در دسترس نیست','الحالة غير متاحة');}}
    refresh(); return panel;
  }

  function contactAvatar(h, contact, fallback) {
    const name = (contact && contact.name) || fallback || '?';
    const id = contact && String(contact.id || '');
    const canShow = isAndroid() && contact && contact.hasPhoto && /^\d+$/.test(id);
    return h('div', {class:'cm-av', style:`background:${avColor(name)}`},
      h('span',{},String(name).charAt(0).toUpperCase()),
      canShow ? h('img',{src:'https://appassets.androidplatform.net/__esmairo_contact_photo?id='+id, alt:'', loading:'lazy', onerror:e=>{ e.currentTarget.remove(); }}) : null);
  }

  // Appearance settings belong to each communications workspace, not the app theme.
  function commsMenu(h, root, kind, lang, actions) {
    const L = (en,fa,ar) => lang === 'fa' ? fa : lang === 'ar' ? ar : en;
    const key = 'escomms_appearance_' + kind + '_v1';
    const defaults = {accent:kind === 'phone' ? '#a8c7fa' : '#b7a5f3', pack:'line', surface:'auto'};
    const raw = getLs(key, {});
    const settings = {accent:/^#[0-9a-f]{6}$/i.test(raw.accent || '') ? raw.accent : defaults.accent, pack:['line','soft','bold','minimal','vivid'].includes(raw.pack) ? raw.pack : defaults.pack, surface:['auto','light','dark'].includes(raw.surface) ? raw.surface : defaults.surface};
    const apply = () => {root.style.setProperty('--cm-accent',settings.accent); root.dataset.iconPack = settings.pack; root.dataset.iconShape = 'plain'; root.querySelectorAll('[data-pack]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pack===settings.pack))); root.dataset.surface = settings.surface; setLs(key,settings);};
    apply();
    const color = h('input',{type:'color',value:settings.accent,'aria-label':L('Accent color','رنگ تأکیدی','اللون الرئيسي'),oninput:e=>{settings.accent=e.target.value;apply();}});
    const packs = h('div',{class:'cm-style-options cm-icon-packs'},[['line',L('Line','خطی','خطي')],['soft',L('Soft','ملایم','ناعم')],['bold',L('Bold','پررنگ','عريض')],['minimal',L('Minimal','مینیمال','بسيط')],['vivid',L('Vivid','دورنگ','ثنائي اللون')]].map(([value,label])=>h('button',{type:'button',class:'cm-style-choice','data-pack':value,'aria-label':label,'aria-pressed':String(settings.pack===value),onclick:()=>{settings.pack=value;apply();}},h('span',{class:'cm-pack-preview','data-icon-pack':value},icon(h,kind==='phone'?'phone':'message')),h('small',{},label))));
    return h('details',{class:'cm-drawer'},
      h('summary',{'aria-label':L('Open menu','باز کردن منو','فتح القائمة')},h('span',{'aria-hidden':'true',class:'cm-hamburger'},icon(h,'menu')),h('span',{},L('Menu','منو','القائمة'))),
      h('div',{class:'cm-drawer-panel'},h('h3',{},L('Quick access','دسترسی سریع','الوصول السريع')),
        h('div',{class:'cm-drawer-actions'},actions),
        h('details',{class:'cm-theme-settings'},h('summary',{},L('Appearance and icons','تم و آیکن‌ها','المظهر والأيقونات')),
          h('label',{class:'cm-color-setting'},L('Accent color','رنگ تأکیدی','اللون الرئيسي'),color),
          h('label',{class:'cm-color-setting'},L('Surface','زمینه','الخلفية'),h('select',{'aria-label':L('Surface','زمینه','الخلفية'),onchange:e=>{settings.surface=e.target.value;apply();}},[['auto',L('System','سیستم','النظام')],['light',L('Light','روشن','فاتح')],['dark',L('Dark','تیره','داكن')]].map(([value,label])=>h('option',{value,selected:settings.surface===value},label)))) ,
          h('p',{},L('Icon style in this section','مدل آیکن‌های این بخش','نمط أيقونات هذا القسم')),packs,
          h('button',{type:'button',class:'cm-theme-reset',onclick:()=>{settings.accent=defaults.accent;settings.pack=defaults.pack;settings.surface=defaults.surface;color.value=settings.accent;apply();const surface=root.querySelector('.cm-color-setting select');if(surface)surface.value=settings.surface;}},L('Restore defaults','بازگردانی پیش‌فرض','استعادة الافتراضي')))));
  }

  // ===================== 1) ESMAIRO PHONE =====================
  function renderPhone(ctx) {
    const { h, toast, lang } = ctx;
    const root = h('div', { class: 'cm-wrap cm-phone' });
    let phoneLimit = 100;
    let subTab = 'calls', callType = 'all', dialNum = '', dialSearch = '', searchQ = '', perms = {}, sims = [], defCallSim = getLs(LS_CALL_SIM, -1), callFilter = -2, contacts = [], calls = [], selContacts = new Set(), selCalls = new Set(), loaded = false;
    if (window.__esmairoCommsDraft && window.__esmairoCommsDraft.tool === 'esphone') { subTab = 'dial'; dialNum = window.__esmairoCommsDraft.number; window.__esmairoCommsDraft = null; }
    root._handleBack = () => { const popup = root.querySelector('.cm-sim-choice-overlay'); if (popup) { popup.remove(); return true; } return false; };
    const contactExact = new Map(), contactTail = new Map();
    const numberKey = v => toEnDigits(v).replace(/\D/g, '');
    const indexContact = (map, key, c) => { if (!key) return; if (!map.has(key)) map.set(key,c); else if (map.get(key) && map.get(key).id !== c.id) map.set(key,null); };
    const rebuildContactIndex = () => { contactExact.clear(); contactTail.clear(); contacts.forEach(c => { const n=numberKey(c.number); indexContact(contactExact,n,c); if(n.length>=9) indexContact(contactTail,n.slice(-9),c); }); };
    const contactFor = number => { const n=numberKey(number); return contactExact.get(n) || (n.length>=9 ? contactTail.get(n.slice(-9)) : null) || null; };
    const callWithSim = (num, explicitSub) => {
      if (explicitSub != null) { if (window.api && window.api.placeCall) window.api.placeCall(num, explicitSub); return; }
      placeWithSimChoice(h, root, sims, num, defCallSim, lang, true);
    };

    const loadAll = async () => {
      if (!isAndroid() || !window.api || !window.api.phonePermStatus) { loaded = true; draw(); return; }
      perms = await window.api.phonePermStatus();
      const tasks = [];
      if (window.api.getSims) tasks.push(window.api.getSims().then(r => { sims = Array.isArray(r) ? r : []; }));
      if (perms.contacts) tasks.push(window.api.getContacts().then(r => { contacts = Array.isArray(r) ? r : []; })); else contacts = [];
      if (perms.callLog) tasks.push(window.api.getCallLogs().then(r => { calls = Array.isArray(r) ? r : []; })); else calls = [];
      await Promise.all(tasks);
      rebuildContactIndex();
      loaded = true; draw();
    };

    if (window.__esmairoPhoneFocusRefresh) window.removeEventListener('focus', window.__esmairoPhoneFocusRefresh);
    window.__esmairoPhoneFocusRefresh = () => { if (root.isConnected) loadAll(); };
    window.__esmairoPhoneChanged = window.__esmairoPhoneFocusRefresh;
    window.addEventListener('focus', window.__esmairoPhoneFocusRefresh);

    const backupItems = async (kind, items, tag = '') => {
      if (!items.length) return;
      const ts = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
      const bk = getLs(LS_PH_BK, []);
      const lbl = `${items.length} ${kind}${tag ? ' · ' + tag : ''}`;
      bk.unshift({ id: kind + '_' + Date.now(), kind, at: Date.now(), count: items.length, label: lbl, data: items });
      setLs(LS_PH_BK, bk.slice(0, 30));
      const safeTag = tag ? String(tag).replace(/[^\w.-]+/g, '-') : '';
      await saveBackupFile(`ESMAIRO-${kind}${safeTag ? '-' + safeTag : ''}-${items.length}-${ts}.json`, JSON.stringify({ app: 'ESMAIRO-Phone', kind, tag, at: Date.now(), items }, null, 2), 'application/json', toast, lang);
    };

    const draw = (searchOnly = false) => {
      const hero = h('div', { class: 'cm-hero' },
        h('div',{class:'cm-topline'},
          h('div',{class:'cm-hero-copy'},h('small',{class:'cm-eyebrow'},'ESMAIRO'),h('h2',{},tr(lang,'ph_title')),h('p',{},tr(lang,'ph_sub'))),
          commsMenu(h,root,'phone',lang,[
          ...[['calls',tr(lang,'tab_calls')],['dial',tr(lang,'tab_dial')],['contacts',tr(lang,'tab_contacts')],['backups',tr(lang,'tab_backups')]].map(([id,label])=>h('button',{type:'button',onclick:()=>{subTab=id;draw();}},label)),
          isAndroid() && window.api && typeof window.api.openCallRecordingSettings === 'function' ? h('button',{class:'cm-record-settings',type:'button',onclick:()=>window.api.openCallRecordingSettings()},lang === 'fa' ? 'ضبط مکالمه' : lang === 'ar' ? 'تسجيل المكالمات' : 'Call recording') : null,
          isAndroid() && window.api && typeof window.api.openIncomingCallSettings === 'function' ? h('button',{class:'cm-call-alert-settings',type:'button',onclick:()=>window.api.openIncomingCallSettings()},lang === 'fa' ? 'اعلان و تمام‌صفحه تماس' : lang === 'ar' ? 'تنبيهات المكالمات والشاشة الكاملة' : 'Call alerts and full screen') : null,
          isAndroid() && window.api && window.api.openAppInfo ? h('button',{type:'button',onclick:()=>window.api.openAppInfo()},tr(lang,'app_info')) : null
        ])),
        isAndroid() && loaded && !perms.isDefaultDialer && window.api.setDefaultDialer ? h('div',{class:'cm-hero-actions'},h('button',{class:'cm-default-pill',onclick:()=>{window.api.setDefaultDialer();setTimeout(loadAll,1500);}},tr(lang,'set_def_dialer'))) : null,
        h('div', { class: 'cm-tabs cm-primary-tabs' },
          [['calls', `${tr(lang, 'tab_calls')} (${calls.length})`, 'history'], ['dial', tr(lang, 'tab_dial'), 'dial'], ['contacts', `${tr(lang, 'tab_contacts')} (${contacts.length})`, 'contacts'], ['backups', tr(lang, 'tab_backups'), 'backup']].map(([id, lbl, ic]) =>
            h('button', { class: 'cm-tab' + (subTab === id ? ' on' : ''), 'aria-pressed':String(subTab === id), onclick: () => { subTab = id; draw(); } }, icon(h,ic), h('span',{},lbl))
          )
        )
      );

      const deskNote = !isAndroid() ? h('div', { class: 'cm-perm' }, h('small', {}, 'ℹ️ ' + tr(lang, 'desktop_note'))) : null;
      const permBanner = isAndroid() && loaded && (!perms.contacts || !perms.callPhone || !perms.callLog || !perms.phoneState) ? h('div', { class: 'cm-perm' },
        h('span', {}, tr(lang, 'perm_phone_desc')),
        h('div', { class: 'cm-perm-row' },
          h('button', { class: 'pr', onclick: async () => { perms = await window.api.requestCommsPerm('calls'); await loadAll(); } }, '🔓 ' + tr(lang, 'grant_perm')),
          window.api.openAppInfo ? h('button', { onclick: () => window.api.openAppInfo() }, '⚙ ' + tr(lang, 'app_info')) : null
        ),
        h('small', {}, tr(lang, 'perm_sms_tip'))
      ) : null;

      let body = null;
      if (subTab === 'dial') {
        const hitLbl = h('div', { class: 'cm-dial-hit' });
        const disp = h('input', {
          class: 'cm-dial-in', type: 'tel', dir:'ltr', inputmode: 'none', value: dialNum, placeholder: ' ',
          oninput: e => { dialNum = e.target.value; drawMatches(); }
        });
        const matchesBox = h('div', { class: 'cm-list', style: 'margin-top:10px;width:100%' });
        const drawMatches = () => {
          const q = (dialSearch || dialNum).trim().toLowerCase();
          const d = toEnDigits(q).replace(/\D/g, '');
          if (!q) { hitLbl.textContent = ''; matchesBox.replaceChildren(); return; }
          const hits = contacts.filter(c => (d && toEnDigits(c.number || '').replace(/\D/g, '').includes(d)) || String(c.name || '').toLowerCase().includes(q)).slice(0, 10);
          hitLbl.textContent = hits[0] ? hits[0].name : '';
          matchesBox.replaceChildren(...hits.map(c => h('div', { class: 'cm-card', onclick: () => { dialNum = c.number; disp.value = dialNum; hitLbl.textContent = c.name; } },
            contactAvatar(h, c, c.name),
            h('div', { class: 'cm-info' }, h('b', {}, c.name), h('small', { dir: 'ltr' }, c.number)),
            h('button', { class: 'cm-round-sm call', 'aria-label': tr(lang, 'call'), onclick: e => { e.stopPropagation(); callWithSim(c.number); } }, icon(h, 'phone'))
          )));
        };
        const keys = [['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ'], ['*', ''], ['0', '+'], ['#', '']];
        body = h('div', {},
          h('div', { class: 'cm-bar cm-dial-search' }, h('input', { type: 'search', dir: 'auto', placeholder: tr(lang, 'search'), value: dialSearch, oninput: e => { dialSearch = e.target.value; drawMatches(); } })),
          h('div', { class: 'cm-dial-shell', dir: 'ltr' },
            sims.length > 1 ? h('div',{class:'cm-sim-hint'}, lang === 'fa' ? 'برای تماس، سیم‌کارت را انتخاب کنید' : lang === 'ar' ? 'اختر شريحة للاتصال' : 'Choose a SIM to call') : (sims.length === 1 ? h('div', {class:'cm-sim-bar'}, h('span', {class:'cm-sim-pill on'}, sims[0].label)) : null),
            h('div', { class: 'cm-dial-screen', dir: 'ltr' }, hitLbl, disp),
            h('div', { class: 'cm-dial-grid', dir: 'ltr' }, keys.map(([k, sub]) => h('button', {
              class: 'cm-key',
              onclick: () => { dialSearch = ''; const field = root.querySelector('.cm-dial-search input'); if (field) field.value = ''; dialNum += k; disp.value = dialNum; drawMatches(); },
              oncontextmenu: k === '0' ? e => { e.preventDefault(); dialNum += '+'; disp.value = dialNum; drawMatches(); } : null
            }, k, sub ? h('small', {}, sub) : null))),
            h('div', { class: 'cm-dial-foot', dir: 'ltr' },
              h('button', { class: 'cm-util-orb', title: tr(lang, 'add_contact'), 'aria-label':tr(lang,'add_contact'), onclick: () => saveNumber(usablePhoneNumber(dialNum)) }, '＋'),
              ...(sims.length > 1
                ? sims.map((s, si) => h('button', { class: 'cm-call-orb' + (si > 0 ? ' sim2' : ''), title: s.label, 'aria-label': tr(lang, 'call') + ' · ' + s.label, onclick: () => { if (dialNum.trim()) callWithSim(dialNum.trim(), s.subId); } }, icon(h,'phone'), ' ' + s.slotNum))
                : [h('button', { class: 'cm-call-orb', title: tr(lang, 'call'), onclick: () => { if (dialNum.trim()) callWithSim(dialNum.trim()); } }, icon(h, 'phone'))]),
              h('button', { class: 'cm-util-orb', title: '⌫', onclick: () => { dialNum = dialNum.slice(0, -1); disp.value = dialNum; drawMatches(); }, oncontextmenu: e => { e.preventDefault(); dialNum = ''; disp.value = ''; drawMatches(); } }, '⌫')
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
            h('input', { type: 'search', placeholder: tr(lang, 'search'), value: searchQ, oninput: e => { searchQ = e.target.value; phoneLimit = 100; draw(true); } }),
            h('details',{class:'cm-actions-menu', open:selContacts.size > 0}, h('summary',{},icon(h,'manage'),h('span',{},lang === 'fa' ? 'مدیریت' : lang === 'ar' ? 'إدارة' : 'Manage')), h('div',{class:'cm-actions-content'},
            h('button', { onclick: () => { const q = searchQ.trim().toLowerCase(); contacts.filter(c => !q || c.name.toLowerCase().includes(q) || c.number.toLowerCase().includes(q)).forEach(c => selContacts.add(c.id + '|' + c.number)); draw(); } }, tr(lang, 'sel_all')),
            selContacts.size ? h('button', { class: 'pr', onclick: () => backupItems('contacts', contacts.filter(c => selContacts.has(c.id + '|' + c.number))) }, `💾 ${tr(lang, 'bk_sel')} (${selContacts.size})`) : null,
            contacts.length ? h('button', { onclick: () => backupItems('contacts', contacts) }, tr(lang, 'bk_all')) : null,
            contacts.length ? h('button', { onclick: () => { const list = selContacts.size ? contacts.filter(c => selContacts.has(c.id + '|' + c.number)) : contacts; saveBackupFile(`ESMAIRO-Contacts-${list.length}.vcf`, contactsToVcf(list), 'text/vcard', toast, lang); } }, '.vcf') : null,
            window.api.addContactNative ? h('button', { onclick: () => window.api.addContactNative('', '') }, '＋ ' + tr(lang, 'add_contact')) : null))
          ),
          h('div', { class: 'cm-list' }, filtered.slice(0, phoneLimit).map(c => {
            const k = c.id + '|' + c.number, on = selContacts.has(k);
            return h('div', { class: 'cm-card' + (on ? ' sel' : '') },
              h('input', { type: 'checkbox', class: 'cm-chk', checked: on, onchange: e => { if (e.target.checked) selContacts.add(k); else selContacts.delete(k); draw(); } }),
              contactAvatar(h, c, c.name),
              h('div', { class: 'cm-info' }, h('b', {}, c.name), h('small', { dir: 'ltr' }, c.number)),
              h('div', { class: 'cm-acts' },
                h('button', { class: 'cm-round-sm call', 'aria-label': tr(lang, 'call'), onclick: () => callWithSim(c.number) }, icon(h, 'phone')),
                h('button', { class: 'cm-round-sm', 'aria-label': tr(lang, 'copy_digits'), onclick: () => copyVal(toEnDigits(c.number).replace(/[^\d+]/g, ''), toast, lang) }, icon(h, 'copy'))
              )
            );
          }), filtered.length > phoneLimit ? h('button', { onclick: () => { phoneLimit += 100; draw(true); } }, tr(lang, 'more') + ` (${phoneLimit}/${filtered.length})`) : null)
        );
      } else if (subTab === 'calls') {
        const q = searchQ.trim().toLowerCase();
        const inSim = c => callFilter === -2 || (c.sim == null ? -1 : Number(c.sim)) === callFilter;
        const currentCalls = () => { const term = searchQ.trim().toLowerCase(); return calls.filter(c => inSim(c) && (callType === 'all' || Number(c.type) === Number(callType)) && (!term || (c.name || '').toLowerCase().includes(term) || ((contactFor(c.number) || {}).name || '').toLowerCase().includes(term) || (c.number || '').includes(term))); };
        const filtered = currentCalls();
        const tyBadge = t => t === 2 ? '↗ ' + tr(lang, 'type_out') : t === 3 ? '↙ ' + tr(lang, 'type_miss') : '↘ ' + tr(lang, 'type_in');
        const simTxt = c => makeSimLabel(sims, c.sim, c.slot);
        const L = (en,fa,ar) => lang === 'fa' ? fa : lang === 'ar' ? ar : en;
        const removeCalls = async ids => {
          if (!ids.length || !window.api.deleteCallLogs) return;
          if (!window.confirm(L('Permanently delete these call records from the phone?', 'این موارد از تاریخچه تماس گوشی برای همیشه حذف شوند؟', 'حذف سجلات المكالمات هذه نهائياً من الهاتف؟'))) return;
          if (!perms.writeCallLog) perms = await window.api.requestCommsPerm('writeCalls');
          if (!perms.writeCallLog) { toast(L('Call history write permission is required.', 'دسترسی تغییر تاریخچه تماس لازم است.', 'يلزم إذن تعديل سجل المكالمات.')); return; }
          const result = await window.api.deleteCallLogs(ids);
          if (!result || !result.ok) { toast(L('Could not delete call history.', 'حذف تاریخچه تماس انجام نشد.', 'تعذر حذف سجل المكالمات.')); return; }
          selCalls.clear(); await loadAll();
        };
        body = h('div', { style: 'display:flex;flex-direction:column;gap:8px' },
          h('div',{class:'cm-tabs cm-call-filters'}, [['all',L('All','همه','الكل')],['2',L('Outgoing','گرفته‌شده','الصادرة')],['3',L('Missed','بی‌پاسخ','الفائتة')],['1',L('Answered','پاسخ‌داده‌شده','الواردة')]].map(([id,label])=>h('button',{class:'cm-tab'+(callType===id?' on':''),onclick:()=>{callType=id;selCalls.clear();phoneLimit=100;draw();}},label))),
          sims.length > 1 ? h('div', { class: 'cm-sim-bar', style: 'justify-content:flex-start' },
            h('button', { class: 'cm-sim-pill' + (callFilter === -2 ? ' on' : ''), onclick: () => { callFilter = -2; draw(); } }, tr(lang, 'sim_all')),
            ...sims.map((s, si) => h('button', { class: 'cm-sim-pill' + (si > 0 ? ' s2' : '') + (callFilter === s.subId ? ' on' : ''), onclick: () => { callFilter = s.subId; draw(); } }, s.label))
          ) : null,
          h('div', { class: 'cm-bar' },
            h('input', { type: 'search', placeholder: tr(lang, 'search'), value: searchQ, oninput: e => { searchQ = e.target.value; phoneLimit = 100; draw(true); } }),
            h('details',{class:'cm-actions-menu', open:selCalls.size > 0}, h('summary',{},icon(h,'manage'),h('span',{},L('Manage','مدیریت','إدارة'))), h('div',{class:'cm-actions-content'},
            h('button', { onclick: () => { const q = searchQ.trim().toLowerCase(); currentCalls().forEach(c => selCalls.add(c.id)); draw(); } }, tr(lang, 'sel_all')),
            selCalls.size ? h('button', { class: 'pr', onclick: () => backupItems('calls', calls.filter(c => selCalls.has(c.id))) }, `💾 ${tr(lang, 'bk_sel')} (${selCalls.size})`) : null,
            selCalls.size ? h('button', {onclick:()=>removeCalls([...selCalls])}, L('Delete selected','حذف انتخاب‌شده‌ها','حذف المحدد')) : null,
            filtered.length ? h('button', {onclick:()=>removeCalls(currentCalls().map(c=>c.id))}, L('Delete shown','حذف این بخش','حذف المعروض')) : null,
            ...sims.map(s => {
              const records = calls.filter(c => recordMatchesSim(c, s, sims));
              return h('button', {class:'cm-sim-backup', type:'button', onclick: () => records.length ? backupItems('calls', records, s.label) : toast(L('No identified call records for this SIM.','تماسی با سیم‌کارت مشخص برای این سیم پیدا نشد.','لا توجد مكالمات محددة لهذه الشريحة.'))},
                h('span',{class:'cm-action-icon','aria-hidden':'true'},'↥'),h('span',{class:'cm-action-copy'},h('b',{},s.label),h('small',{},L('Back up calls','پشتیبان تماس‌ها','نسخ المكالمات') + ' · ' + records.length)));
            }),
            calls.length ? h('button', { onclick: () => backupItems('calls', calls) }, tr(lang, 'bk_all')) : null))
          ),
          h('div', { class: 'cm-list' }, filtered.slice(0, phoneLimit).map(c => {
            const on = selCalls.has(c.id);
            const st = simTxt(c);
            const number = usablePhoneNumber(c.number, c.presentation);
            const contact = number ? contactFor(number) : null;
            const displayName = number ? ((contact && contact.name) || c.name || number) : L('Private or unavailable','خصوصی یا نامشخص','خاص أو غير متاح');
            const saveLabel = L('Save number','ذخیره شماره','حفظ الرقم');
            const sendMessage = () => {
              if (!number || typeof window.__esmairoOpenTab !== 'function') return;
              window.__esmairoCommsDraft = {tool:'essms', number, body:''};
              window.__esmairoOpenTab('essms');
            };
            return h('div',{class:'cm-call-entry'},
              h('div', { class: 'cm-card cm-call-record' + (on ? ' sel' : '') },
                h('input', { type: 'checkbox', class: 'cm-chk', checked: on, 'aria-label':L('Select call','انتخاب تماس','تحديد المكالمة'), onchange: e => { if (e.target.checked) selCalls.add(c.id); else selCalls.delete(c.id); draw(); } }),
                contactAvatar(h, contact, displayName),
                h('div', { class: 'cm-info' }, h('b', {dir:'auto'}, displayName), number && displayName !== number ? h('small',{class:'cm-call-number',dir:'ltr'},number) : null, h('small', {}, `${tyBadge(c.type)} · ${fmtDateTime(c.date)} · ${fmtDur(c.duration)}` + (st ? ` · ${st}` : ''))),
                h('div', { class: 'cm-acts' },
                  number && !contact && isAndroid() && typeof window.api.addContactNative === 'function' ? h('button', {type:'button',class:'cm-call-save',title:saveLabel,'aria-label':saveLabel+' '+number,onclick:()=>saveNumber(number)}, icon(h,'contacts'), h('span',{},saveLabel)) : null,
                  number ? h('button', { class: 'cm-round-sm call', 'aria-label': tr(lang, 'call')+' '+number, onclick: () => callWithSim(number) }, icon(h, 'phone')) : null
                )
              ),
              h('details',{class:'cm-call-more'},h('summary',{},L('Call options','گزینه‌های تماس','خيارات المكالمة')),
                h('div',{class:'cm-call-more-actions'},
                  number && isAndroid() && typeof window.api.addContactNative === 'function' && contact ? h('button',{type:'button',onclick:()=>saveNumber(number)},icon(h,'contacts'),saveLabel) : null,
                  number && typeof window.__esmairoOpenTab === 'function' ? h('button',{type:'button',onclick:sendMessage},icon(h,'message'),tr(lang,'sms')) : null,
                  number ? h('button',{type:'button',onclick:()=>copyVal(number,toast,lang)},icon(h,'copy'),L('Copy number','کپی شماره','نسخ الرقم')) : null,
                  h('button',{type:'button',class:'cm-delete-call',onclick:()=>removeCalls([c.id])},icon(h,'trash'),L('Delete call record','حذف این تماس','حذف السجل')))));
          }), filtered.length > phoneLimit ? h('button', { onclick: () => { phoneLimit += 100; draw(true); } }, tr(lang, 'more') + ` (${phoneLimit}/${filtered.length})`) : null)
        );
      } else {
        const bks = getLs(LS_PH_BK, []);
        body = h('div', { class: 'cm-backup-drawer' },
          shortcutButton(h,toast,lang,'esphone'),
          backupSchedulePanel(ctx, 'phone'),
          bks.length ? bks.map((b, bi) => h('div', { class: 'cm-card' },
            h('div', { class: 'cm-info' }, h('b', {}, `${b.kind === 'contacts' ? '👤' : '📞'} ${b.label}`), h('small', {}, fmtDateTime(b.at))),
            h('div', { class: 'cm-acts' },
              h('button', { onclick: () => saveBackupFile(`ESMAIRO-${b.kind}-${b.count}.json`, JSON.stringify(b.data, null, 2), 'application/json', toast, lang) }, '⤓'),
              b.kind === 'contacts' && window.api.importContacts ? h('button', { class: 'pr', onclick: async () => { const r = await window.api.importContacts(b.data); toast(r && r.ok ? `✓ ${r.count}` : 'Grant Write Contacts'); } }, tr(lang, 'bk_restore')) : null,
              h('button', { onclick: () => { bks.splice(bi, 1); setLs(LS_PH_BK, bks); draw(); } }, '✕')
            )
          )) : h('div', { class: 'empty' }, tr(lang, 'bk_empty'))
        );
      }

      if (searchOnly) {
        const current = root.querySelector('.cm-list');
        const next = body && body.querySelector('.cm-list');
        if (current && next) { current.replaceWith(next); return; }
      }
      root.replaceChildren(...[hero, deskNote, permBanner, body].filter(Boolean));
    };

    draw();
    loadAll();
    return root;
  }

  // Kept for the lifetime of the renderer so returning to Messages preserves reading position.
  const smsReadingPositions = new Map();
  // ===================== 2) ESMAIRO SMART SMS =====================
  function renderSms(ctx) {
    const { h, toast, lang } = ctx;
    const root = h('div', { class: 'cm-wrap cm-sms' });
    let smsLimit = 100, sendBusy = false, newRecipient = '', newMessage = '', storedMms = null, mmsLoading = false;
    const threadDrafts = new Map();
    const frame = fn => (window.requestAnimationFrame || (cb => setTimeout(cb, 0)))(fn);
    const nearBottom = el => el.scrollHeight - el.scrollTop - el.clientHeight <= 48;
    function rememberList(list) {
      if (!list || !list._threadKey) return;
      const state = list._scrollState;
      if (state) smsReadingPositions.set(list._threadKey, {top:list.scrollTop, following:state.following});
    }
    function detachList() {
      const list = root.querySelector('.cm-msg-list');
      if (!list) return;
      rememberList(list);
      if (list._scrollCleanup) list._scrollCleanup();
    }
    function attachList(list, threadKey) {
      if (!list) return;
      const saved = smsReadingPositions.get(threadKey);
      const state = {following: !saved || saved.following, initializing:true};
      list._threadKey = threadKey; list._scrollState = state;
      const jump = root.querySelector('.cm-jump-latest');
      const updateButton = () => { if (jump) jump.hidden = state.following; };
      const bottom = () => { if (list.isConnected && state.following) list.scrollTop = list.scrollHeight; };
      let userActiveUntil = 0;
      const scroll = () => {
        if (state.initializing || Date.now() > userActiveUntil) return;
        // Layout changes can generate scroll events too; only an actual user
        // gesture may turn following off. Extend through momentum scrolling.
        userActiveUntil = Date.now() + 1200;
        state.following = nearBottom(list);
        rememberList(list); updateButton();
      };
      const userIntent = () => { state.initializing = false; userActiveUntil = Date.now() + 1200; };
      list.addEventListener('scroll', scroll, {passive:true});
      for (const event of ['wheel','touchstart','pointerdown','keydown']) list.addEventListener(event, userIntent, {passive:true});
      const onLoad = () => frame(bottom);
      list.addEventListener('load', onLoad, true);
      let observer;
      if (window.ResizeObserver) {
        observer = new ResizeObserver(() => { if (!list.isConnected) { observer.disconnect(); return; } frame(bottom); });
        const content = list.querySelector('.cm-message-content');
        if (content) observer.observe(content);
      }
      if (jump) jump.onclick = () => { userActiveUntil = 0; state.following = true; state.initializing = false; bottom(); rememberList(list); updateButton(); };
      list._scrollCleanup = () => { if (observer) observer.disconnect(); list.removeEventListener('load', onLoad, true); };
      updateButton();
      // Two frames ensure insertion and layout have happened on WebView and Electron.
      frame(() => frame(() => {
        if (!list.isConnected || !state.initializing) return;
        if (state.following) bottom(); else list.scrollTop = saved.top;
        state.initializing = false; rememberList(list); updateButton();
      }));
    }
    let subTab = 'inbox';
    let detectOn = getLs(LS_DETECT, true);
    let perms = { sms: false, sendSms: false, contacts: false };
    let hiddenIds = new Set((getLs(LS_HIDDEN_SMS, []) || []).map(String));
    let pendingDel = null, smsLoadError = false;
    let smsAll = [], sims = [], defSmsSim = getLs(LS_SMS_SIM, -1), smsFilter = -2, contactsMap = new Map(), contactsExact = new Map(), searchQ = '', activeThread = null, composingNew = false, selMsgIds = new Set(), pasteText = '', loaded = false;
    if (window.__esmairoCommsDraft && window.__esmairoCommsDraft.tool === 'essms') { newRecipient = window.__esmairoCommsDraft.number; newMessage = window.__esmairoCommsDraft.body; composingNew = true; window.__esmairoCommsDraft = null; }
    let rootBack = () => {
      const spam = root.querySelector('.cm-spam-overlay'); if (spam) { spam.remove(); return true; }
      if (composingNew || activeThread) { composingNew = false; activeThread = null; selMsgIds.clear(); draw(); return true; }
      if (subTab !== 'inbox') { subTab = 'inbox'; draw(); return true; }
      return false;
    };
    const saveHidden = () => setLs(LS_HIDDEN_SMS, [...hiddenIds].slice(-1000));
    const visibleSms = () => smsAll.filter(m => !hiddenIds.has(String(m.id)));
    const hideLocalIds = (ids) => {
      (ids || []).forEach(id => hiddenIds.add(String(id)));
      saveHidden();
      smsAll = smsAll.filter(m => !hiddenIds.has(String(m.id)));
      (ids || []).forEach(id => selMsgIds.delete(id));
      if (activeThread && !smsAll.some(m => String(m.threadId || m.address) === String(activeThread))) activeThread = null;
      pendingDel = null;
      toast(tr(lang, 'sms_hidden_toast'));
      draw();
    };
    const deleteMsgs = async (ids) => {
      const clean = [...new Set((ids || []).filter(x => x != null && String(x).length > 0).map(String))];
      if (!clean.length) return;
      if (!window.confirm(tr(lang, 'del_confirm'))) return;
      const tmpIds = clean.filter(id => id.startsWith('tmp_'));
      const realIds = clean.filter(id => !id.startsWith('tmp_'));
      if (tmpIds.length) {
        const ts = new Set(tmpIds);
        smsAll = smsAll.filter(m => !ts.has(String(m.id)));
        tmpIds.forEach(id => selMsgIds.delete(id));
      }
      if (!realIds.length) { toast(tr(lang, 'sms_deleted')); draw(); return; }
      if (isAndroid() && window.api && window.api.deleteSms) {
        const r = await window.api.deleteSms(realIds);
        if (r && r.ok) {
          const rs = new Set(realIds);
          smsAll = smsAll.filter(m => !rs.has(String(m.id)));
          realIds.forEach(id => selMsgIds.delete(id));
          if (activeThread && !smsAll.some(m => String(m.threadId || m.address) === String(activeThread))) activeThread = null;
          pendingDel = null;
          toast(tr(lang, 'sms_deleted') + (r.deleted ? ` (${r.deleted})` : ''));
          draw();
          return;
        }
        if (r && r.needDefaultSms) {
          pendingDel = { kind: 'ids', ids: realIds };
          draw();
          return;
        }
        toast(tr(lang, 'sms_del_fail'));
        return;
      }
      hideLocalIds(realIds);
    };
    const deleteThread = async (threadKey, address) => {
      const msgs = visibleSms().filter(m => String(m.threadId || m.address) === String(threadKey));
      if (!msgs.length) return;
      if (!window.confirm(tr(lang, 'del_thread_confirm'))) return;
      const realIds = msgs.map(m => String(m.id)).filter(id => !id.startsWith('tmp_'));
      if (isAndroid() && window.api && window.api.deleteSmsThread && realIds.length) {
        const r = await window.api.deleteSmsThread(String(threadKey), String(address || ''));
        if (r && r.ok) {
          smsAll = smsAll.filter(m => String(m.threadId || m.address) !== String(threadKey));
          msgs.forEach(m => selMsgIds.delete(m.id));
          if (activeThread === threadKey) activeThread = null;
          pendingDel = null;
          toast(tr(lang, 'sms_deleted') + (r.deleted ? ` (${r.deleted})` : ''));
          draw();
          return;
        }
        if (r && r.needDefaultSms) {
          pendingDel = { kind: 'thread', threadKey: String(threadKey), address: String(address || ''), ids: realIds };
          draw();
          return;
        }
        toast(tr(lang, 'sms_del_fail'));
        return;
      }
      hideLocalIds(msgs.map(m => String(m.id)));
      if (activeThread === threadKey) activeThread = null;
    };

    const loadOnce = async () => {
      if (!isAndroid() || !window.api || !window.api.phonePermStatus) { loaded = true; draw(); return; }
      perms = await window.api.phonePermStatus();
      const tasks = [];
      if (window.api.getSims) tasks.push(window.api.getSims().then(r => { sims = Array.isArray(r) ? r : []; if (!sims.some(s => Number(s.subId) === Number(defSmsSim))) { defSmsSim = sims.length ? sims[0].subId : -1; setLs(LS_SMS_SIM, defSmsSim); } }));
      if (perms.sms) tasks.push(window.api.getSmsList().then(r => { smsAll = (Array.isArray(r) ? r : []).filter(m => !hiddenIds.has(String(m.id))); }));
      else smsAll = [];
      if (perms.contacts) tasks.push(window.api.getContacts().then(list => {
        contactsMap = new Map(); contactsExact = new Map();
        const addContactName = (map, key, contact) => {
          if (!key || !contact.name) return;
          const identity = contact.id != null ? String(contact.id) : String(contact.name);
          if (!map.has(key)) map.set(key, {identity, name:contact.name});
          else if (map.get(key) && map.get(key).identity !== identity) map.set(key, null);
        };
        (list || []).forEach(c => {
          const digits = toEnDigits(c.number).replace(/\D/g, '');
          if (digits.length < 7) return;
          addContactName(contactsExact, digits, c);
          if (digits.length >= 9) addContactName(contactsMap, digits.slice(-9), c);
        });
      }));
      else { contactsMap.clear(); contactsExact.clear(); }
      await Promise.all(tasks);
      loaded = true; smsLoadError = false;
      const focused = document.activeElement;
      if (root.contains(focused) && composingNew && /^(INPUT|TEXTAREA)$/.test(focused.tagName)) return;
      if (activeThread && !composingNew) {
        const peer = smsAll.find(m => String(m.threadId || m.address) === activeThread);
        const header = root.querySelector('.cm-thread-peer');
        if (peer && header) {
          const label = nameFor(peer.address);
          header.textContent = label;
          const save = root.querySelector('.cm-thread-save');
          if (save && label !== peer.address) save.remove();
        }
        draw('messages');
      }
      else if (root.contains(focused) && focused.matches('input[type=search]')) draw(true);
      else draw();
    };

    let activeLoad = null, reloadQueued = false;
    const loadAll = () => {
      if (activeLoad) { reloadQueued = true; return activeLoad; }
      activeLoad = (async () => { do { reloadQueued = false; await loadOnce(); } while (reloadQueued && root.isConnected); })()
        .catch(() => { smsLoadError = true; if (root.isConnected) draw(); }).finally(() => { activeLoad = null; });
      return activeLoad;
    };
    let refreshTimer = null;
    window.__esmairoCommsChanged = kind => {
      if (kind !== 'sms' || !root.isConnected) return;
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => { if (root.isConnected) loadAll(); }, 120);
    };

    const smsMatchesFilter = m => {
      if (smsFilter === -2) return true;
      const sub = simOf(m), slot = Number(m && m.slot);
      const selected = sims.find(s => Number(s.subId) === Number(smsFilter));
      if (sub >= 0 && sims.some(s => Number(s.subId) === sub)) return sub === Number(smsFilter);
      if (m && m.slot != null && slot >= 0 && selected) return slot === Number(selected.slot != null ? selected.slot : Number(selected.slotNum) - 1);
      return true; // Provider gave no usable identity: keep visible, marked unknown.
    };
    const smsIdentityUnknown = m => {
      const sub = simOf(m), slot = m && m.slot != null ? Number(m.slot) : -1;
      return !sims.some(s => Number(s.subId) === sub || (slot >= 0 && slot === Number(s.slot != null ? s.slot : Number(s.slotNum) - 1)));
    };

    const nameFor = addr => {
      const raw = String(addr || '');
      // Alphanumeric sender IDs must never be matched to a contact by embedded digits.
      if (/[^\d+\s().\-۰-۹٠-٩]/.test(raw)) return raw || 'Unknown';
      const digits = toEnDigits(raw).replace(/\D/g, '');
      const exact = contactsExact.get(digits);
      if (contactsExact.has(digits)) return (exact && exact.name) || raw || 'Unknown';
      const matched = digits.length >= 9 ? contactsMap.get(digits.slice(-9)) : null;
      return (matched && matched.name) || raw || 'Unknown';
    };

    const smsSimButtons = compact => sims.length > 1 ? h('div', {class:'cm-sms-sim-select', role:'group', 'aria-label':lang === 'fa' ? 'سیم‌کارت ارسال' : lang === 'ar' ? 'شريحة الإرسال' : 'Sending SIM'},
      sims.map((s, i) => h('button', {type:'button',class:'cm-sim-pill' + (i > 0 ? ' s2' : '') + (Number(s.subId) === Number(defSmsSim) ? ' on' : ''), 'aria-pressed':String(Number(s.subId) === Number(defSmsSim)), title:s.label, onclick:()=>{ defSmsSim = s.subId; setLs(LS_SMS_SIM, defSmsSim); draw(); }}, compact ? 'SIM ' + s.slotNum : s.label))) : null;
    const callFromSms = number => placeWithSimChoice(h, root, sims, number, getLs(LS_CALL_SIM, -1), lang, true);
    // Suggestions stay collapsed until the user chooses to inspect this message.
    const messageDetails = text => {
      if (!detectOn) return null;
      const content = entityChipsEl(h, text, lang, toast, true, callFromSms);
      if (!content) return null;
      const label = lang === 'fa' ? 'گزینه‌های پیام' : lang === 'ar' ? 'خيارات الرسالة' : 'Message actions';
      return h('details',{class:'cm-message-details'},h('summary',{'aria-label':label},icon(h,'manage'),h('span',{},label)),content);
    };

    const sendDirect = async (toNum, text) => {
      const clean = String(toNum || '').trim();
      const msg = String(text || '').trim();
      if (!clean || !msg || sendBusy) return false;
      if (window.api && window.api.sendSmsDirect) {
        sendBusy = true;
        try {
        const chosenSub = defSmsSim >= 0 ? defSmsSim : (sims[0] ? sims[0].subId : -1);
      const r = await window.api.sendSmsDirect(clean, msg, chosenSub);
        if (r && r.ok) {
          toast(tr(lang, 'sms_sent'));
          setTimeout(loadAll, 1600);
          return true;
        }
        if (r && r.error === 'perm_requested') { toast(lang === 'fa' ? 'پس از دادن دسترسی، دوباره ارسال را بزنید.' : lang === 'ar' ? 'بعد منح الإذن، اضغط إرسال مجدداً.' : 'After granting permission, press Send again.'); return false; }
        } catch {} finally { sendBusy = false; }
      }
      toast(tr(lang, 'sms_fail'));
      return false;
    };

    const backupMsgs = async (items, tag = 'pick') => {
      if (!items.length) return;
      const ts = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
      const bk = getLs(LS_SMS_BK, []);
      bk.unshift({ id: 'sb_' + Date.now(), at: Date.now(), count: items.length, label: `${items.length} SMS (${tag})`, data: items });
      setLs(LS_SMS_BK, bk.slice(0, 40));
      await saveBackupFile(`ESMAIRO-SMS-${items.length}-${ts}.json`, JSON.stringify({ app: 'ESMAIRO-Smart-SMS', at: Date.now(), messages: items }, null, 2), 'application/json', toast, lang);
    };

    // Scheduling is deliberately opt-in: the Android provider is permanently modified.
    const spamL = (en, fa, ar) => lang === 'fa' ? fa : lang === 'ar' ? ar : en;
    const spamManager = async (sender = '', selectedIds = []) => {
      if (!isAndroid() || !window.api.smsSpamState) return;
      const state = await window.api.smsSpamState();
      if (!state) { toast(spamL('Scheduling unavailable on this version.','زمان‌بندی در این نسخه در دسترس نیست.','الجدولة غير متاحة في هذا الإصدار.')); return; }
      const old = root.querySelector('.cm-spam-overlay'); if (old) old.remove();
      const key = String(sender).trim().toLowerCase(), rules = state.rules || {};
      const duration = h('input', { type:'text', inputmode:'numeric', value:String(rules[key] || 60), 'aria-label':spamL('Delay in minutes','زمان به دقیقه','المدة بالدقائق') });
      const unit = h('select', {class:'cm-spam-unit', 'aria-label':spamL('Time unit','واحد زمان','وحدة الوقت')},
        h('option',{value:'1'},spamL('Minutes','دقیقه','دقائق')),
        h('option',{value:'60'},spamL('Hours','ساعت','ساعات')),
        h('option',{value:'1440'},spamL('Days','روز','أيام')));
      const overlay = h('div', {class:'cm-spam-overlay', role:'dialog', 'aria-modal':'true'});
      const refresh = () => { overlay.remove(); spamManager(sender, selectedIds); };
      const report = r => { if (r && r.ok) { toast(spamL('Saved','ذخیره شد','تم الحفظ')); refresh(); } else toast(r && r.needDefaultSms ? tr(lang,'need_def_sms') : spamL('Could not save; check SMS access.','ذخیره نشد؛ دسترسی پیامک را بررسی کنید.','تعذر الحفظ؛ تحقق من صلاحية الرسائل.')); };
      const minutes = () => { const n = Number(toEnDigits(duration.value).trim()) * Number(unit.value); if (!Number.isInteger(n) || n < 1 || n > 43200) { toast(spamL('Enter 1 to 43200 minutes.','عددی بین ۱ تا ۴۳۲۰۰ دقیقه وارد کنید.','أدخل من ١ إلى ٤٣٢٠٠ دقيقة.')); return null; } return n; };
      const queue = Array.isArray(state.queue) ? state.queue : [];
      const senderInput = h('input', {type:'text', dir:'auto', value:sender, placeholder:spamL('Phone number or sender name','شماره یا نام فرستنده','رقم أو اسم المرسل'), 'aria-label':spamL('Sender','فرستنده','المرسل')});
      const panel = h('div', {class:'cm-spam-panel'},
        h('div',{class:'cm-spam-head'},h('h3',{},spamL('Spam & scheduled deletion','اسپم و حذف زمان‌دار','الرسائل المزعجة والحذف المجدول')),h('button',{onclick:()=>overlay.remove(),'aria-label':spamL('Close','بستن','إغلاق')},'✕')),
        h('p',{},state.safetyPaused ? spamL('This is scheduled deletion, not spam blocking. Creating new rules is unavailable.','این بخش حذف زمان‌دار است، نه مسدودسازی اسپم. ثبت قانون جدید در دسترس نیست.','هذه ميزة حذف مجدول وليست حظرًا للرسائل المزعجة. إنشاء قواعد جديدة غير متاح.') : spamL('Selected or future messages may be deleted permanently. Android may delay deletion.','پیام‌های انتخابی یا آینده ممکن است دائمی حذف شوند. اندروید ممکن است حذف را به تأخیر بیندازد.','قد تُحذف الرسائل المحددة أو المستقبلية نهائياً وقد يتأخر الحذف.')),
        state.safetyPaused ? h('p',{role:'alert'},spamL('Automatic deletion is paused for safety: sensitive-message protection and recovery are not yet available. Existing pending items are preserved and can be cancelled. Local deletion does not remove backups or copies on other devices.', 'حذف خودکار برای ایمنی متوقف است: محافظت پیام‌های حساس و بازیابی هنوز آماده نیست. موارد در انتظار حفظ شده‌اند و قابل لغو هستند. حذف محلی نسخه‌های پشتیبان یا سایر دستگاه‌ها را حذف نمی‌کند.', 'الحذف التلقائي متوقف للأمان؛ حماية الرسائل الحساسة والاستعادة غير متاحتين بعد. يمكن إلغاء العناصر المعلقة. الحذف المحلي لا يحذف النسخ الاحتياطية أو الأجهزة الأخرى.')) : null,
        h('label',{},spamL('Delete after (1 minute to 30 days)','حذف پس از (۱ دقیقه تا ۳۰ روز)','الحذف بعد (دقيقة إلى ٣٠ يوماً)'),h('div',{class:'cm-spam-duration'},duration,unit)),
        h('div',{class:'cm-spam-presets'},[[1,'1 '+spamL('min','دقیقه','دقيقة')],[60,'1 '+spamL('hour','ساعت','ساعة')],[1440,'1 '+spamL('day','روز','يوم')],[10080,'7 '+spamL('days','روز','أيام')],[43200,'30 '+spamL('days','روز','يوماً')]].map(([n,label])=>h('button',{type:'button',onclick:()=>{ if(n>=1440 && n%1440===0){unit.value='1440';duration.value=String(n/1440);} else if(n>=60 && n%60===0){unit.value='60';duration.value=String(n/60);} else {unit.value='1';duration.value=String(n);} }},label))),
        !state.isDefault ? h('div',{class:'cm-perm'},h('span',{},tr(lang,'need_def_sms')),h('button',{onclick:()=>{if(window.api.setDefaultSms)window.api.setDefaultSms();}},tr(lang,'set_def_sms'))) : null,
        h('label',{},spamL('Sender for future messages','فرستنده پیام‌های آینده','مرسل الرسائل المستقبلية'),senderInput),
        h('div',{class:'cm-spam-actions'},
          selectedIds.length && !state.safetyPaused ? h('button',{class:'pr',onclick:async()=>{const n=minutes();if(n==null)return;if(!window.confirm(spamL('Permanently delete the selected messages after this delay?','پیام‌های انتخاب‌شده پس از این زمان دائمی حذف شوند؟','حذف الرسائل المحددة نهائياً بعد هذه المدة؟')))return;report(await window.api.smsSpamSchedule(selectedIds,n));}},spamL('Schedule selected','زمان‌بندی انتخاب‌شده‌ها','جدولة المحدد')) : null,
          !state.safetyPaused ? h('button',{onclick:async()=>{const n=minutes(), who=senderInput.value.trim();if(n==null)return;if(!who){toast(spamL('Enter a sender.','شماره یا نام فرستنده را وارد کنید.','أدخل المرسل.'));return;}if(!window.confirm(spamL('Future incoming messages from this sender will be permanently deleted. Continue?','پیام‌های ورودی آینده این فرستنده دائمی حذف می‌شوند. ادامه می‌دهید؟','ستحذف رسائل هذا المرسل الواردة مستقبلاً نهائياً. هل تتابع؟')))return;report(await window.api.smsSpamRule(who,n));}},spamL('Mark sender as spam','ثبت فرستنده به‌عنوان اسپم','تحديد المرسل كمزعج')) : null,
          sender && rules[key] ? h('button',{onclick:async()=>report(await window.api.smsSpamRule(sender,0))},spamL('Remove sender rule','حذف قانون فرستنده','إزالة قاعدة المرسل')) : null),
        sender ? h('small',{},spamL('Sender: ','فرستنده: ','المرسل: ')+sender+(rules[key] ? ' · '+rules[key]+' min' : '')) : null,
        h('h4',{},spamL('Spam sender rules','قوانین فرستنده‌های اسپم','قواعد المرسلين المزعجين')),
        h('div',{class:'cm-spam-queue'},Object.keys(rules).length ? Object.entries(rules).map(([who,delay])=>h('div',{class:'cm-spam-entry'},h('span',{},who+' · '+delay+' min'),h('button',{onclick:async()=>report(await window.api.smsSpamRule(who,0))},spamL('Remove','حذف قانون','إزالة')))) : h('small',{},spamL('No sender rules.','قانونی ثبت نشده است.','لا توجد قواعد.'))),
        h('h4',{},spamL('Scheduled messages','پیام‌های زمان‌بندی‌شده','الرسائل المجدولة')),
        h('div',{class:'cm-spam-queue'}, queue.length ? queue.map(item=>h('div',{class:'cm-spam-entry'},h('span',{},String(item.address || '')+' · '+fmtDateTime(item.due)),h('button',{onclick:async()=>report(await window.api.smsSpamCancel(String(item.id)))},spamL('Cancel','لغو','إلغاء')))) : h('small',{},spamL('No scheduled deletions.','حذفی زمان‌بندی نشده است.','لا توجد عمليات حذف مجدولة.'))),
        h('small',{},spamL('Deleting requires ESMAIRO Hub to remain the default SMS app. Turning off a sender rule does not cancel already scheduled messages.','برای حذف، ESMAIRO Hub باید برنامه پیش‌فرض پیامک بماند. حذف قانون فرستنده، زمان‌بندی‌های قبلی را لغو نمی‌کند.','يجب أن يظل ESMAIRO Hub تطبيق الرسائل الافتراضي. إزالة القاعدة لا تلغي الرسائل المجدولة.')));
      overlay.append(panel); root.append(overlay);
    };

    const draw = (searchOnly = false) => {
      const hero = h('div', { class: 'cm-hero' },
        h('div',{class:'cm-topline'},
          h('div',{class:'cm-hero-copy'},h('small',{class:'cm-eyebrow'},'ESMAIRO'),h('h2',{},tr(lang,'sms_title')),h('p',{},tr(lang,'sms_sub'))),
          commsMenu(h,root,'sms',lang,[
          ...[['inbox',tr(lang,'tab_inbox')],['backups',tr(lang,'tab_backups')]].map(([id,label])=>h('button',{type:'button',onclick:()=>{subTab=id;activeThread=null;composingNew=false;selMsgIds.clear();draw();}},label)),
          isAndroid() && window.api.getStoredMms ? h('button',{class:'cm-mms-stored',type:'button',onclick:()=>{subTab='mms';activeThread=null;composingNew=false;storedMms=null;mmsLoading=true;draw();window.api.getStoredMms().then(items=>{storedMms=Array.isArray(items)?items:[];}).catch(()=>{storedMms=[{error:true}];}).finally(()=>{mmsLoading=false;if(root.isConnected && subTab==='mms')draw();});}},spamL('Stored MMS','MMS ذخیره‌شده','رسائل MMS المحفوظة')) : null,
          isAndroid() && window.api.smsSpamState ? h('button',{class:'cm-spam-shortcut',onclick:()=>spamManager()},spamL('Scheduled deletion','حذف زمان‌دار','الحذف المجدول')) : null,
          h('button', { 'aria-pressed':String(detectOn), onclick: () => { detectOn = !detectOn; setLs(LS_DETECT, detectOn); draw(); } }, detectOn ? tr(lang, 'detect_on') : tr(lang, 'detect_off')),
          isAndroid() && window.api && window.api.openAppInfo ? h('button',{type:'button',onclick:()=>window.api.openAppInfo()},tr(lang,'app_info')) : null
        ])),
        isAndroid() && !perms.isDefaultSms && window.api.setDefaultSms ? h('div',{class:'cm-hero-actions'},h('button',{class:'cm-default-pill',onclick:()=>{window.api.setDefaultSms();setTimeout(loadAll,1500);}},tr(lang,'set_def_sms'))) : null,
        h('div', { class: 'cm-tabs cm-primary-tabs' },
          [['inbox', `${tr(lang, 'tab_inbox')} (${smsAll.length})`, 'message'], ['backups', tr(lang, 'tab_backups'), 'backup']].map(([id, lbl, ic]) =>
            h('button', { class: 'cm-tab' + (subTab === id ? ' on' : ''), 'aria-pressed':String(subTab === id), onclick: () => { subTab = id; activeThread = null; composingNew = false; selMsgIds.clear(); draw(); } }, icon(h,ic), h('span',{},lbl))
          )
        )
      );

      const deskNote = !isAndroid() ? h('div', { class: 'cm-perm' }, h('small', {}, 'ℹ️ ' + tr(lang, 'desktop_note'))) : null;
      const listMode = subTab === 'inbox' && !activeThread && !composingNew;
      const simStrip = listMode && sims.length > 0 ? h('div', { class: 'cm-sim-bar', style: 'justify-content:flex-start' },
        h('button', { class: 'cm-sim-pill' + (smsFilter === -2 ? ' on' : ''), onclick: () => { smsFilter = -2; draw(); } }, tr(lang, 'sim_all')),
        ...sims.map((s, si) => h('button', { class: 'cm-sim-pill' + (si > 0 ? ' s2' : '') + (smsFilter === s.subId ? ' on' : ''), onclick: () => { smsFilter = s.subId; draw(); } }, s.label))
      ) : null;
      const loadError = smsLoadError ? h('div', {class:'cm-perm', role:'alert'}, h('span', {}, lang === 'fa' ? 'بارگذاری پیام‌ها انجام نشد؛ ممکن است اطلاعات نمایش‌داده‌شده قدیمی باشد.' : lang === 'ar' ? 'تعذر تحميل الرسائل؛ قد تكون البيانات المعروضة قديمة.' : 'Could not load messages; displayed information may be out of date.'), h('button', {type:'button', onclick:()=>loadAll()}, lang === 'fa' ? 'تلاش دوباره' : lang === 'ar' ? 'إعادة المحاولة' : 'Retry')) : null;
      const mmsWarning = isAndroid() && perms.isDefaultSms ? h('div', {class:'cm-perm cm-mms-warning', role:'alert'}, lang === 'fa' ? 'هشدار: این برنامه هنوز پیام چندرسانه‌ای (MMS) را دریافت نمی‌کند. برای جلوگیری از دست‌رفتن MMS، برنامه پیامک پشتیبانی‌شده را در تنظیمات اندروید پیش‌فرض کنید.' : lang === 'ar' ? 'تنبيه: هذا التطبيق لا يستقبل رسائل MMS بعد. لتجنب فقدانها، اختر تطبيق رسائل يدعم MMS كتطبيق افتراضي في إعدادات أندرويد.' : 'Warning: this app does not yet receive MMS. To avoid missing MMS, choose an MMS-capable default messaging app in Android settings.') : null;
      const defSmsBanner = pendingDel ? h('div', { class: 'cm-del-bar' },
        h('span', {}, '⚠️ ' + tr(lang, 'need_def_sms')),
        h('div', { class: 'acts' },
          isAndroid() && window.api.setDefaultSms ? h('button', { class: 'pr', onclick: () => { window.api.setDefaultSms(); setTimeout(async () => { await loadAll(); if (perms.isDefaultSms && pendingDel) { const pd = pendingDel; pendingDel = null; if (pd.kind === 'thread') await deleteThread(pd.threadKey, pd.address); else await deleteMsgs(pd.ids); } }, 1800); } }, '⚡ ' + tr(lang, 'set_def_sms')) : null,
          h('button', { class: 'cm-del-btn', onclick: () => { const pd = pendingDel; hideLocalIds(pd.ids); if (pd.kind === 'thread' && activeThread === pd.threadKey) activeThread = null; } }, '👁 ' + tr(lang, 'hide_local')),
          h('button', { onclick: () => { pendingDel = null; draw(); } }, '✕')
        )
      ) : null;
      const permBanner = isAndroid() && loaded && (!perms.sms || !perms.sendSms || !perms.phoneState || !perms.contacts) ? h('div', { class: 'cm-perm' },
        h('span', {}, tr(lang, 'perm_sms_desc')),
        h('div', { class: 'cm-perm-row' },
          h('button', { class: 'pr', onclick: async () => { perms = await window.api.requestCommsPerm('sms'); await loadAll(); } }, '🔓 ' + tr(lang, 'grant_perm')),
          window.api.openAppInfo ? h('button', { onclick: () => window.api.openAppInfo() }, '⚙ ' + tr(lang, 'app_info')) : null
        ),
        h('small', {}, tr(lang, 'perm_sms_tip'))
      ) : null;

      let body = null;
      if (subTab === 'mms') {
        const intro = spamL('Read-only: previously stored MMS only. New MMS reception and sending are not supported.','فقط نمایش MMSهای ذخیره‌شده؛ دریافت و ارسال MMS جدید هنوز پشتیبانی نمی‌شود.','للقراءة فقط: رسائل MMS المحفوظة سابقاً. لا يدعم استقبال أو إرسال MMS جديد.');
        const items = Array.isArray(storedMms) ? storedMms : [];
        body = h('section',{class:'cm-mms-list'},h('h3',{},spamL('Stored MMS','MMS ذخیره‌شده','رسائل MMS المحفوظة')),h('p',{},intro),
          window.api.openExternalMmsComposer ? h('button',{class:'cm-mms-external',type:'button',onclick:async()=>{const ok=await window.api.openExternalMmsComposer();if(!ok)toast(spamL('No other compatible messaging app found.','برنامه پیام‌رسان سازگار دیگری پیدا نشد.','لم يتم العثور على تطبيق رسائل آخر متوافق.'));}},spamL('Compose MMS in another app','ارسال MMS با برنامه دیگر','إنشاء MMS في تطبيق آخر')) : null,
          mmsLoading ? h('p',{},spamL('Loading…','در حال بارگذاری…','جارٍ التحميل…')) : null,
          !mmsLoading && items.some(m=>m.error) ? h('p',{role:'alert'},spamL('Could not read MMS; check SMS permission and device support.','خواندن MMS انجام نشد؛ دسترسی پیامک و پشتیبانی دستگاه را بررسی کنید.','تعذرت قراءة MMS؛ تحقق من الإذن ودعم الجهاز.')) : null,
          !mmsLoading && !items.length ? h('p',{},spamL('No stored MMS found.','MMS ذخیره‌شده‌ای پیدا نشد.','لا توجد رسائل MMS محفوظة.')) : null,
          items.filter(m=>!m.error).map(m=>h('article',{class:'cm-mms-card'},h('div',{class:'cm-mms-meta'},h('b',{},m.box===2 ? spamL('Sent','ارسالی','مرسلة') : spamL('Received','دریافتی','مستلمة')),h('time',{},fmtDateTime(m.date))),
            m.subject ? h('strong',{dir:'auto'},m.subject) : null,
            (Array.isArray(m.parts)?m.parts:[]).map(part=>part.type==='text' ? h('p',{dir:'auto'},part.text || '') : part.type==='attachment' && /^\d+$/.test(String(part.id)) ? h('button',{type:'button',onclick:()=>window.api.openStoredMmsPart(String(part.id))},spamL('Open attachment','باز کردن پیوست','فتح المرفق')+' · '+String(part.mime || '')) : null))));
      } else if (subTab === 'backups') {
        const bks = getLs(LS_SMS_BK, []);
        body = h('div', { class: 'cm-backup-drawer' },
          shortcutButton(h,toast,lang,'essms'),
          backupSchedulePanel(ctx, 'sms'),
          bks.length ? bks.map((b, bi) => h('div', { class: 'cm-card' },
            h('div', { class: 'cm-info' }, h('b', {}, '💬 ' + b.label), h('small', {}, fmtDateTime(b.at))),
            h('div', { class: 'cm-acts' },
              h('button', { class: 'pr', onclick: () => saveBackupFile(`ESMAIRO-SMS-${b.count}.json`, JSON.stringify(b.data, null, 2), 'application/json', toast, lang) }, 'JSON'),
              h('button', { onclick: () => { const txt = (b.data || []).map(m => `[${fmtDateTime(m.date)}] ${m.address}\n${m.body}\n---`).join('\n\n'); saveBackupFile(`ESMAIRO-SMS-${b.count}.txt`, txt, 'text/plain', toast, lang); } }, 'TXT'),
              h('button', { onclick: () => { bks.splice(bi, 1); setLs(LS_SMS_BK, bks); draw(); } }, '✕')
            )
          )) : h('div', { class: 'empty' }, tr(lang, 'bk_empty'))
        );
      } else if (composingNew) {
        const toIn = h('input', { type: 'tel', dir: 'ltr', placeholder: tr(lang, 'num_ph'), value: newRecipient, oninput: e => { newRecipient = e.target.value; } });
        const draftDetails = h('div', {class:'cm-draft-details'});
        const refreshDraftDetails = () => { const details = messageDetails(newMessage); draftDetails.replaceChildren(...(details ? [details] : [])); };
        const msgIn = h('textarea', { rows: '4', dir: 'auto', placeholder: tr(lang, 'msg_ph'), oninput: e => { newMessage = e.target.value; refreshDraftDetails(); }, style: 'width:100%;padding:12px;border-radius:14px;background:var(--pn);color:var(--tx);border:1px solid var(--bd);font:inherit' }, newMessage);
        refreshDraftDetails();
        body = h('div', { class: 'cm-msg full' },
          h('div', { class: 'cm-bar', style: 'border:0;padding:0;background:transparent' },
            h('button', { onclick: () => { composingNew = false; draw(); } }, tr(lang, 'back_threads')),
            h('b', {}, tr(lang, 'new_sms'))
          ),
          toIn, msgIn, draftDetails,
          h('div', { class: 'row' },
            smsSimButtons(false),
            h('button', { class: 'pr', onclick: async () => { const to = toIn.value, message = msgIn.value; if (await sendDirect(to, message)) { if (newRecipient === to && newMessage === message) { newRecipient = ''; newMessage = ''; composingNew = false; } draw(); } } }, '➤ ' + tr(lang, 'send'))
          )
        );
      } else if (activeThread) {
        const msgs = smsAll.filter(m => String(m.threadId || m.address) === activeThread && smsMatchesFilter(m)).sort((a, b) => a.date - b.date);
        const peerAddr = msgs[0] ? msgs[0].address : activeThread;
        const threadKey = activeThread;
        const msgIn = h('input', { type: 'text', dir: 'auto', placeholder: tr(lang, 'msg_ph'), value: threadDrafts.get(threadKey) || '', oninput: e => { threadDrafts.set(threadKey, e.target.value); } });
        const doSend = async () => {
          const v = msgIn.value;
          if (await sendDirect(peerAddr, v)) {
            if (threadDrafts.get(threadKey) === v) { threadDrafts.delete(threadKey); msgIn.value = ''; }
            if (activeThread === threadKey) draw('messages');
          }
        };
        msgIn.onkeydown = e => { if (e.key === 'Enter') doSend(); };
        body = h('div', { class: 'cm-thread-wrap' },
          h('div', { class: 'cm-bar' },
            h('button', { onclick: () => { activeThread = null; selMsgIds.clear(); draw(); } }, tr(lang, 'back_threads')),
            h('b', { class:'cm-thread-peer', dir:'auto', style: 'flex:1' }, nameFor(peerAddr)),
            usablePhoneNumber(peerAddr) && isAndroid() && window.api && typeof window.api.addContactNative === 'function' && nameFor(peerAddr) === peerAddr ? h('button', {type:'button',class:'cm-thread-save',onclick:()=>saveNumber(usablePhoneNumber(peerAddr))},icon(h,'contacts'),spamL('Save number','ذخیره شماره','حفظ الرقم')) : null,
            isAndroid() && window.api.smsSpamState ? h('button', {class:'cm-spam-open', onclick:()=>spamManager(peerAddr, [...selMsgIds].map(String).filter(id=>/^\d+$/.test(id)))}, '◷ '+spamL('Spam & auto-delete','اسپم و حذف زمان‌دار','المزعج والحذف المجدول')) : null,
            window.api.placeCall ? h('button', { class: 'cm-round-sm call', 'aria-label': tr(lang, 'call'), onclick: () => callFromSms(peerAddr) }, icon(h, 'phone')) : null,
            h('button', { class: 'cm-round-sm del', title: tr(lang, 'del_thread'), onclick: () => deleteThread(activeThread, peerAddr) }, icon(h, 'trash')),
            h('button', { onclick: () => { msgs.forEach(m => selMsgIds.add(m.id)); draw(); } }, tr(lang, 'sel_all')),
            selMsgIds.size ? h('button', { class: 'pr', onclick: () => backupMsgs(smsAll.filter(m => selMsgIds.has(m.id)), 'pick') }, `💾 (${selMsgIds.size})`) : null,
            selMsgIds.size ? h('button', { class: 'cm-del-btn', onclick: () => deleteMsgs([...selMsgIds]) }, `🗑 (${selMsgIds.size})`) : null
          ),
          h('div', { class: 'cm-msg-list', tabindex:'0', 'aria-label':spamL('Conversation messages','پیام‌های گفتگو','رسائل المحادثة') }, h('div', {class:'cm-message-content'}, msgs.map(m => {
            const on = selMsgIds.has(m.id);
            const chips = messageDetails(m.body);
            const outgoing = [2, 4, 5, 6].includes(Number(m.type));
            const state = Number(m.type) === 5 ? spamL('Failed','ناموفق','فشل') : [4, 6].includes(Number(m.type)) ? spamL('Pending','در انتظار','قيد الانتظار') : outgoing ? tr(lang, 'type_out') : tr(lang, 'type_in');
            return h('div', { class: 'cm-msg' + (outgoing ? ' sent' : '') + (on ? ' sel' : '') },
              h('div', { class: 'cm-msg-top' },
                h('input', { type: 'checkbox', class: 'cm-chk', checked: on, onchange: e => { if (e.target.checked) selMsgIds.add(m.id); else selMsgIds.delete(m.id); draw(); } }),
                h('span', { style: 'flex:1' }, `${state} · ${fmtDateTime(m.date)}` + (() => { const st = smsIdentityUnknown(m) ? '' : makeSimLabel(sims, simOf(m), m && m.slot != null ? Number(m.slot) : -1); return ` · ${st || tr(lang, 'sim_unknown')}`; })()),
                h('button', { title: tr(lang, 'bk_sel'), onclick: () => backupMsgs([m], 'single') }, '💾'),
                h('button', { title: 'Copy', onclick: () => copyVal(m.body, toast, lang) }, icon(h, 'copy')),
                h('button', { class: 'cm-del-btn', title: tr(lang, 'del_sms'), onclick: () => deleteMsgs([m.id]) }, icon(h, 'trash'))
              ),
              h('div', { class: 'cm-msg-body', dir: 'auto' }, m.body),
              chips
            );
          }))),
          h('button', {type:'button', class:'cm-jump-latest', hidden:true, 'aria-label':spamL('Jump to latest message','رفتن به جدیدترین پیام','الانتقال إلى أحدث رسالة')}, '↓ ' + spamL('Latest','جدیدترین','الأحدث')),
          h('div', { class: 'cm-composer' },
            smsSimButtons(true),
            msgIn,
            h('button', { class: 'cm-send-btn', 'aria-label': tr(lang, 'send'), onclick: doSend }, icon(h, 'send'))
          )
        );
      } else {
        const q = searchQ.trim().toLowerCase();
        const threads = new Map();
        for (const m of smsAll) {
          if (!smsMatchesFilter(m)) continue;
          if (q && !(m.body || '').toLowerCase().includes(q) && !(m.address || '').toLowerCase().includes(q) && !nameFor(m.address).toLowerCase().includes(q)) continue;
          const tk = String(m.threadId || m.address);
          if (!threads.has(tk)) threads.set(tk, { key: tk, address: m.address, latest: m, count: 0, sims: new Set() });
          const g = threads.get(tk); g.count++; g.sims.add(simOf(m)); if (m.date > g.latest.date) g.latest = m;
        }
        const sorted = [...threads.values()].sort((a, b) => b.latest.date - a.latest.date);
        body = h('div', { style: 'display:flex;flex-direction:column;gap:8px' },
          smsFilter !== -2 && smsAll.some(smsIdentityUnknown) ? h('div', { class: 'cm-perm' }, tr(lang, 'sim_unknown_notice')) : null,
          h('div', { class: 'cm-bar' },
            h('input', { type: 'search', placeholder: tr(lang, 'search'), value: searchQ, oninput: e => { searchQ = e.target.value; smsLimit = 100; draw(true); } }),
            h('button', { class: 'pr cm-compose-new', onclick: () => { composingNew = true; draw(); } }, '＋ ' + tr(lang, 'new_sms')),
            h('details',{class:'cm-actions-menu', open:selMsgIds.size > 0}, h('summary',{},icon(h,'manage'),h('span',{},spamL('Manage','مدیریت','إدارة'))), h('div',{class:'cm-actions-content'},
            isAndroid() && window.api.smsSpamState ? h('button', {class:'cm-spam-open', onclick:()=>spamManager()}, '◷ '+spamL('Spam & auto-delete','اسپم و حذف زمان‌دار','المزعج والحذف المجدول')) : null,
            selMsgIds.size ? h('button', { class: 'pr', onclick: () => backupMsgs(smsAll.filter(m => selMsgIds.has(m.id)), 'pick') }, `💾 (${selMsgIds.size})`) : null,
            selMsgIds.size ? h('button', { class: 'cm-del-btn', onclick: () => deleteMsgs([...selMsgIds]) }, `🗑 (${selMsgIds.size})`) : null,
            hiddenIds.size ? h('button', { onclick: () => { hiddenIds.clear(); saveHidden(); loadAll(); } }, `👁 ${tr(lang, 'show_hidden')} (${hiddenIds.size})`) : null,
            ...sims.map(s => {
              const records = smsAll.filter(m => recordMatchesSim(m, s, sims));
              return h('button', {class:'cm-sim-backup', type:'button', onclick: () => records.length ? backupMsgs(records, s.label) : toast(spamL('No identified messages for this SIM.','پیامی با سیم‌کارت مشخص برای این سیم پیدا نشد.','لا توجد رسائل محددة لهذه الشريحة.'))},
                h('span',{class:'cm-action-icon','aria-hidden':'true'},'↥'),h('span',{class:'cm-action-copy'},h('b',{},s.label),h('small',{},spamL('Back up messages','پشتیبان پیام‌ها','نسخ الرسائل') + ' · ' + records.length)));
            }),
            smsAll.length ? h('button', { onclick: () => backupMsgs(smsAll, 'all') }, tr(lang, 'bk_all')) : null))
          ),
          h('div', { class: 'cm-list' }, sorted.slice(0, smsLimit).map(g => {
            const dispName = nameFor(g.address);
            return h('div', { class: 'cm-msg full', style: 'cursor:pointer', onclick: () => { activeThread = g.key; draw(); } },
              h('div', { class: 'cm-card', style: 'border:0;padding:0;background:transparent' },
                h('div', { class: 'cm-av', style: `background:${avColor(dispName)}` }, (dispName || '?')[0].toUpperCase()),
                h('div', { class: 'cm-info' }, h('b', {}, h('bdi', {dir:'auto'}, dispName), ' ', h('bdi', {dir:'ltr'}, `(${g.count})`)), h('small', { dir: 'auto' }, String(g.latest.body || '').slice(0, 110))),
                ...(g.sims ? [...g.sims].filter(x => x >= 0).map(x => {
                  const st = makeSimLabel(sims, x, -1);
                  return st ? h('small', { class: 'cm-sim-tag' + (sims.findIndex(y => Number(y.subId) === x) > 0 ? ' s2' : ''), style: 'flex:none' }, st) : null;
                }) : []),
                smsIdentityUnknown(g.latest) ? h('small', { class:'cm-sim-tag' }, tr(lang, 'sim_unknown')) : null,
                h('small', { style: 'color:var(--mu);font-size:11px;flex:none' }, fmtDateTime(g.latest.date)),
                h('button', { class: 'cm-round-sm del', title: tr(lang, 'del_thread'), onclick: e => { e.stopPropagation(); deleteThread(g.key, g.address); } }, icon(h, 'trash'))
              )
            );
          }), sorted.length > smsLimit ? h('button', { onclick: () => { smsLimit += 100; draw(true); } }, tr(lang, 'more') + ` (${smsLimit}/${sorted.length})`) : null)
        );
      }

      if (searchOnly === 'messages') {
        const current = root.querySelector('.cm-msg-list');
        const next = body && body.querySelector('.cm-msg-list');
        if (current && next) {
          detachList();
          current.replaceWith(next);
          attachList(next, activeThread);
          return;
        }
      }
      if (searchOnly === true) {
        const current = root.querySelector('.cm-list');
        const next = body && body.querySelector('.cm-list');
        if (current && next) { current.replaceWith(next); return; }
      }
      detachList();
      root.replaceChildren(...[hero, simStrip, deskNote, permBanner, loadError, mmsWarning, defSmsBanner, body].filter(Boolean));
      if (activeThread && !composingNew) attachList(root.querySelector('.cm-msg-list'), activeThread);
    };

    draw();
    loadAll();
    root._handleBack = rootBack;
    return root;
  }

  window.ESMAIRO_COMMS = { renderPhone, renderSms, extractEntities, clearCleanup: () => {} };
})();
