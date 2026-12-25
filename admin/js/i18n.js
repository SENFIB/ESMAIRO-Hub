// ESMAIRO Hub — Admin Panel Localization (EN / FA RTL / AR RTL)
// Matches the 3-language model of ESMAIRO Hub (renderer/app.js).

export const LANGS = [
  { code: 'en', label: 'English', dir: 'ltr', locale: 'en-US-u-ca-gregory-nu-latn' },
  { code: 'fa', label: 'فارسی', dir: 'rtl', locale: 'fa-IR-u-ca-persian-nu-arabext' },
  { code: 'ar', label: 'العربية', dir: 'rtl', locale: 'ar-SA-u-ca-islamic-umalqura-nu-arab' },
];

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

export function localizeDigits(value, code = currentLang) {
  const s = String(value ?? '');
  if (code !== 'fa' && code !== 'ar') return s;
  const map = code === 'fa' ? FA_DIGITS : AR_DIGITS;
  // Preserve Unicode LTR isolate spans (\u2066...\u2069) so keys, paths, and versions stay ASCII.
  return s.split(/(\u2066[^\u2069]*\u2069)/g).map(seg =>
    seg.startsWith('\u2066') ? seg : seg.replace(/\d/g, d => map[Number(d)])
  ).join('');
}

export function formatNumber(n, code = currentLang) {
  const num = Number(n ?? 0);
  if (!Number.isFinite(num)) return localizeDigits(n, code);
  try {
    const loc = code === 'fa' ? 'fa-IR-u-nu-arabext' : code === 'ar' ? 'ar-EG-u-nu-arab' : 'en-GB-u-nu-latn';
    return new Intl.NumberFormat(loc).format(num);
  } catch {
    return localizeDigits(String(num), code);
  }
}

export const DICT = {
  generalSettings: ['General', 'اطلاعات عمومی', 'معلومات عامة'],
  generalSettingsSub: ['Theme, language and refresh behavior', 'تم، زبان و رفتار به‌روزرسانی', 'المظهر واللغة والتحديث'],
  darkMode: ['Dark mode', 'حالت تیره', 'الوضع الداكن'],
  darkModeDesc: ['Switch between dark and light themes.', 'بین تم‌های تیره و روشن جابه‌جا شوید.', 'التبديل بين المظهر الداكن والفاتح.'],
  autoRefreshDesc: ['Refresh every 60 seconds while this tab is visible.', 'هر ۶۰ ثانیه داده‌ها را تازه می‌کند (وقتی تب باز است).', 'تحديث البيانات كل ٦٠ ثانية عند ظهور علامة التبويب.'],
  languageDesc: ['Applies to the entire panel and text direction.', 'برای کل پنل و جهت متن اعمال می‌شود.', 'تطبق على اللوحة كاملة واتجاه النص.'],
  policyServerOld: ['The license server must be updated before these policies can be used.', 'برای استفاده از این تنظیمات، ابتدا سرور لایسنس باید به‌روزرسانی شود.', 'يجب تحديث خادم الترخيص قبل استخدام هذه الإعدادات.'],
  licenseGenerated: ['A license is created on the server and receives an automatic activation key.', 'لایسنس در سرور ساخته می‌شود و یک کلید فعال‌سازی خودکار دارد.', 'يُنشأ الترخيص على الخادم ويُمنح مفتاح تفعيل تلقائياً.'],
  colDevices: ['Devices', 'دستگاه / نفر', 'الأجهزة / الأشخاص'],
  colOffline: ['Offline check', 'چک آفلاین', 'التحقق دون اتصال'],
  seatPolicy: ['Number of users / devices', 'تعداد کاربران / دستگاه‌ها', 'عدد المستخدمين / الأجهزة'],
  seatDefault: ['Limited: 1 desktop + 1 phone', 'محدود: ۱ رایانه و ۱ گوشی', 'محدود: حاسوب واحد وهاتف واحد'],
  seatUnlimited: ['Unlimited users / devices', 'کاربر / دستگاه نامحدود', 'مستخدمون / أجهزة بلا حد'],
  offlineDaysLabel: ['Require online check every N days', 'الزام اتصال و بررسی آنلاین هر چند روز', 'التحقق عبر الإنترنت كل عدد من الأيام'],
  offlineDaysHelp: ['Between 1 and 365 days. Applies even if duration is unlimited; changes reach clients at their next successful check.', 'از ۱ تا ۳۶۵ روز؛ حتی با مدت نامحدود. تغییر پس از بررسی آنلاین بعدی به دستگاه می‌رسد.', 'من ١ إلى ٣٦٥ يوماً، حتى للتراخيص غير محدودة المدة. يصل التغيير عند التحقق التالي.'],
  // Brand & common
  brandSubtitle: ['Admin Panel', 'پنل مدیریت', 'لوحة الإدارة'],
  adminConsole: ['License & Service Management', 'مدیریت لایسنس و سرویس', 'إدارة التراخيص والخدمة'],
  navOverview: ['Overview', 'نمای کلی', 'نظرة عامة'],
  navLicenses: ['Licenses', 'لایسنس‌ها', 'التراخيص'],
  navAudit: ['Audit Log', 'گزارش رویدادها', 'سجل التدقيق'],
  navSettings: ['Settings', 'تنظیمات', 'الإعدادات'],
  menuOpen: ['Open menu', 'باز کردن منو', 'فتح القائمة'],
  menuClose: ['Close menu', 'بستن منو', 'إغلاق القائمة'],
  themeToggle: ['Toggle theme', 'تغییر پوسته', 'تبديل المظهر'],
  language: ['Language', 'زبان', 'اللغة'],
  refresh: ['Refresh', 'تازه‌سازی', 'تحديث'],
  autoRefresh: ['Auto-refresh (60s)', 'به‌روزرسانی خودکار (۶۰ ثانیه)', 'تحديث تلقائي (60 ث)'],
  lastUpdated: ['Last updated', 'آخرین به‌روزرسانی', 'آخر تحديث'],
  never: ['Never', 'هرگز', 'أبداً'],
  loading: ['Loading…', 'در حال بارگذاری…', 'جارٍ التحميل…'],
  retry: ['Try again', 'تلاش مجدد', 'إعادة المحاولة'],
  cancel: ['Cancel', 'انصراف', 'إلغاء'],
  confirm: ['Confirm', 'تأیید', 'تأكيد'],
  save: ['Save changes', 'ذخیره تغییرات', 'حفظ التغييرات'],
  saving: ['Saving…', 'در حال ذخیره…', 'جارٍ الحفظ…'],
  close: ['Close', 'بستن', 'إغلاق'],
  copy: ['Copy', 'کپی', 'نسخ'],
  copied: ['Copied to clipboard', 'در حافظه کپی شد', 'تم النسخ'],
  copyFailed: ['Could not copy', 'کپی انجام نشد', 'تعذّر النسخ'],
  yes: ['Yes', 'بله', 'نعم'],
  no: ['No', 'خیر', 'لا'],
  all: ['All', 'همه', 'الكل'],
  actions: ['Actions', 'عملیات', 'إجراءات'],
  optional: ['optional', 'اختیاری', 'اختياري'],
  days: ['days', 'روز', 'أيام'],
  months: ['months', 'ماه', 'أشهر'],
  pageOf: ['Page {page} of {total} ({count} total)', 'صفحه {page} از {total} ({count} مورد)', 'صفحة {page} من {total} ({count} إجمالي)'],
  prev: ['Previous', 'قبلی', 'السابق'],
  next: ['Next', 'بعدی', 'التالي'],
  perPage: ['Per page', 'در هر صفحه', 'لكل صفحة'],
  sessionExpires: ['Session expires', 'انقضای نشست', 'انتهاء الجلسة'],
  footerNote: ['ESMAIRO Hub — Secure admin console backed by Cloudflare Worker', 'ESMAIRO Hub — پنل مدیریت امن متصل به Cloudflare Worker', 'ESMAIRO Hub — لوحة إدارة آمنة متصلة بـ Cloudflare Worker'],

  // Errors
  errNetwork: ['Cannot reach the server. Check your internet connection or Worker URL.', 'اتصال به سرور برقرار نشد. اینترنت یا آدرس \u2066Worker\u2069 را بررسی کنید.', 'تعذّر الاتصال بالخادم. تحقق من الإنترنت أو رابط \u2066Worker\u2069.'],
  errUnauthorized: ['Your session has expired. Please sign in again.', 'نشست شما منقضی شده است. لطفاً دوباره وارد شوید.', 'انتهت جلستك. يرجى تسجيل الدخول مجدداً.'],
  errInvalidCredentials: ['Invalid admin key. {n} attempt(s) remaining before temporary lockout.', 'کلید مدیریت نامعتبر است. {n} تلاش دیگر تا قفل موقت باقی مانده است.', 'مفتاح المدير غير صالح. تتبقى {n} محاولات قبل القفل المؤقت.'],
  errForbidden: ['Access denied or CSRF verification failed. Refresh the page and retry.', 'دسترسی رد شد یا تأیید امنیتی ناموفق بود. صفحه را تازه‌سازی کنید.', 'تم رفض الوصول أو فشل التحقق الأمني. أعد تحميل الصفحة وحاول مجدداً.'],
  errRateLimited: ['Too many attempts. Please wait {sec} seconds and try again.', 'تعداد تلاش‌ها زیاد است. لطفاً {sec} ثانیه صبر کنید و دوباره تلاش کنید.', 'محاولات كثيرة جداً. يرجى الانتظار {sec} ثانية والمحاولة مجدداً.'],
  errUnavailable: ['Server is temporarily unavailable or not fully configured.', 'سرور موقتاً در دسترس نیست یا پیکربندی آن کامل نشده است.', 'الخادم غير متاح مؤقتاً أو لم يكتمل إعداده.'],
  errServer: ['An unexpected server error occurred. Please try again later.', 'خطای غیرمنتظره در سرور رخ داد. لطفاً بعداً تلاش کنید.', 'حدث خطأ غير متوقع في الخادم. يرجى المحاولة لاحقاً.'],
  errGeneric: ['Request failed.', 'درخواست ناموفق بود.', 'فشل الطلب.'],
  errInvalidPlanSlug: ['Plan slug must be 1–32 chars (a-z, 0-9, -, _).', 'نام پلن باید ۱ تا ۳۲ کاراکتر (\u2066a-z, 0-9, -, _\u2069) باشد.', 'يجب أن يكون اسم الخطة من 1 إلى 32 حرفاً (\u2066a-z, 0-9, -, _\u2069).'],

  // Status labels
  statusActive: ['Active', 'فعال', 'نشط'],
  statusUnlimited: ['Unlimited', 'نامحدود', 'غير محدود'],
  statusSuspended: ['Suspended', 'معلق', 'موقوف'],
  statusExpired: ['Expired', 'منقضی', 'منتهٍ'],
  statusExpiringSoon: ['Expiring soon', 'رو به انقضا', 'قريب الانتهاء'],
  statusDisabled: ['Disabled', 'غیرفعال', 'معطّل'],
  statusEnabled: ['Enabled', 'فعال', 'مفعّل'],

  // Login screen
  loginTitle: ['Sign in to ESMAIRO Hub', 'ورود به ESMAIRO Hub', 'تسجيل الدخول إلى ESMAIRO Hub'],
  loginSubtitle: ['Enter your administrator key to start a secure, revocable session.', 'برای ایجاد نشست امن و قابل ابطال، کلید مدیریت را وارد کنید.', 'أدخل مفتاح المدير لبدء جلسة آمنة وقابلة للإلغاء.'],
  loginKeyLabel: ['Administrator key', 'کلید مدیریت (\u2066ADMIN_KEY\u2069)', 'مفتاح المدير (\u2066ADMIN_KEY\u2069)'],
  loginKeyPlaceholder: ['Enter ADMIN_KEY', 'کلید مدیریت را وارد کنید', 'أدخل مفتاح المدير'],
  loginShowKey: ['Show key', 'نمایش کلید', 'إظهار المفتاح'],
  loginHideKey: ['Hide key', 'مخفی کردن کلید', 'إخفاء المفتاح'],
  loginButton: ['Sign in', 'ورود', 'تسجيل الدخول'],
  loginSigningIn: ['Signing in…', 'در حال ورود…', 'جارٍ الدخول…'],
  loginSecurityNote: ['The administrator key is only for this admin panel (not the main app license screen). It is sent once over sign-in and never saved in the browser. Logout immediately revokes the session on the server.', 'کلید مدیریت فقط برای ورود به همین پنل است (نه صفحهٔ لایسنس اپلیکیشن اصلی). این کلید فقط هنگام ورود ارسال می‌شود و در مرورگر ذخیره نمی‌گردد. با خروج، نشست فوراً در سرور باطل می‌شود.', 'مفتاح المدير مخصص لهذه اللوحة فقط (وليس لشاشة ترخيص التطبيق الرئيسي). يُرسل مرة واحدة فقط عند الدخول ولا يُحفظ في المتصفح. تسجيل الخروج يُلغي الجلسة فوراً على الخادم.'],
  loginKeyRequired: ['Please enter the administrator key.', 'لطفاً کلید مدیریت را وارد کنید.', 'يرجى إدخال مفتاح المدير.'],
  workerChecking: ['Checking server…', 'در حال بررسی سرور…', 'جارٍ فحص الخادم…'],
  workerOnline: ['Server online', 'سرور آنلاین است', 'الخادم متصل'],
  workerMaintenance: ['Maintenance mode ON', 'حالت نگهداری فعال است', 'وضع الصيانة مفعّل'],
  workerOffline: ['Server unreachable', 'سرور در دسترس نیست', 'الخادم غير متصل'],
  logout: ['Sign out', 'خروج امن', 'تسجيل الخروج'],
  logoutConfirmTitle: ['Sign out of ESMAIRO Hub?', 'خروج از پنل ESMAIRO Hub؟', 'تسجيل الخروج من ESMAIRO Hub؟'],
  logoutConfirmMsg: ['Your current session token will be revoked on the server.', 'توکن نشست فعلی شما در سرور باطل خواهد شد.', 'سيتم إلغاء رمز جلستك الحالية على الخادم.'],
  signedOut: ['Signed out securely.', 'با موفقیت و به‌صورت امن خارج شدید.', 'تم تسجيل الخروج بأمان.'],

  // Overview
  overviewDesc: ['Live metrics read directly from the license server.', 'لایسنس‌ها، پلن‌ها و فعالیت زنده در یک نگاه', 'إحصائيات حقيقية مباشرة من خادم التراخيص.'],
  kpiTotal: ['Total licenses', 'کل لایسنس‌ها', 'إجمالي التراخيص'],
  kpiTotalSub: ['All stored license keys', 'کل کلیدهای ذخیره‌شده', 'كل المفاتيح المحفوظة'],
  kpiActive: ['Active', 'فعال', 'نشط'],
  kpiActiveSub: ['Time-limited & valid', 'محدود و معتبر', 'محدد المدة وصالح'],
  kpiUnlimited: ['Unlimited', 'نامحدود', 'غير محدود'],
  kpiUnlimitedSub: ['No expiry date', 'بدون تاریخ انقضا', 'بلا تاريخ انتهاء'],
  kpiExpiringSoon: ['Expiring soon', 'رو به انقضا', 'تنتهي قريباً'],
  kpiExpiringSoonSub: ['Within {days} days', 'تا {days} روز آینده', 'خلال {days} أيام'],
  kpiSuspended: ['Suspended', 'معلق', 'موقوف'],
  kpiSuspendedSub: ['Temporarily blocked', 'مسدود موقت', 'معلّق مؤقتاً'],
  kpiExpired: ['Expired', 'منقضی', 'منتهٍ'],
  kpiExpiredSub: ['Needs renewal', 'نیاز به تمدید', 'يحتاج تجديداً'],
  kpiChecks24h: ['Checked (24h)', 'بررسی‌شده (۲۴ ساعت)', 'تحقق (24 ساعة)'],
  kpiChecks24hSub: ['{total} total checks logged', 'مجموع {total} بررسی ثبت‌شده', '{total} إجمالي عمليات التحقق'],
  kpiSessions: ['Active sessions', 'نشست‌های فعال', 'الجلسات النشطة'],
  kpiSessionsSub: ['Signed-in admin devices', 'دستگاه‌های مدیر متصل', 'أجهزة المدير المتصلة'],
  planDistribution: ['Plan distribution', 'توزیع پلن‌ها', 'توزيع الخطط'],
  planDistributionSub: ['Breakdown of stored licenses by plan', 'تفکیک لایسنس‌های ذخیره‌شده بر اساس پلن', 'توزيع التراخيص المخزنة حسب الخطة'],
  expiringWatchlist: ['Expiring soon', 'لایسنس‌های رو به انقضا', 'التراخيص القريبة من الانتهاء'],
  expiringWatchlistSub: ['Licenses ending in the next {days} days', 'لایسنس‌هایی که تا {days} روز آینده منقضی می‌شوند', 'التراخيص المنتهية خلال {days} أيام'],
  noExpiring: ['No licenses are expiring soon.', 'هیچ لایسنسی در آستانه انقضا نیست.', 'لا توجد تراخيص قريبة من الانتهاء.'],
  recentActivity: ['Recent activity', 'آخرین رویدادها', 'أحدث النشاطات'],
  recentActivitySub: ['Latest audited administrative events', 'آخرین عملیات مدیریتی ثبت‌شده', 'أحدث العمليات الإدارية المسجّلة'],
  noAuditYet: ['No audit events recorded yet.', 'هنوز رویدادی ثبت نشده است.', 'لا توجد أحداث مسجّلة بعد.'],
  viewAll: ['View all', 'مشاهده همه', 'عرض الكل'],
  quickActions: ['Quick check & status', 'تست سریع وضعیت کلید', 'فحص سريع للحالة'],
  quickCheckPh: ['Paste a license key to check…', 'کلید لایسنس را برای تست وارد کنید…', 'الصق مفتاح ترخيص للفحص…'],
  quickCheckHint: ['Checks a user license key (e.g. \u2066ESMAIRO-XXXX-XXXX-XXXX-XXXX\u2069) via \u2066/check\u2069 — do not enter \u2066ADMIN_KEY\u2069 here.', 'این بخش فقط کلید لایسنس کاربر (مثلاً \u2066ESMAIRO-XXXX-XXXX-XXXX-XXXX\u2069) را از طریق \u2066/check\u2069 بررسی می‌کند — \u2066ADMIN_KEY\u2069 را اینجا وارد نکنید.', 'يفحص هذا القسم مفتاح ترخيص المستخدم فقط (مثل \u2066ESMAIRO-XXXX-XXXX-XXXX-XXXX\u2069) عبر \u2066/check\u2069 — لا تُدخل \u2066ADMIN_KEY\u2069 هنا.'],
  quickCheckBtn: ['Check key', 'بررسی کلید', 'فحص المفتاح'],
  maintenanceBanner: ['Maintenance mode is currently enabled. Desktop and Android clients receive HTTP 503 during license checks.', 'حالت نگهداری فعال است. اپلیکیشن‌های ویندوز و اندروید هنگام بررسی لایسنس پاسخ \u2066503\u2069 دریافت می‌کنند.', 'وضع الصيانة مفعّل حالياً. تتلقى تطبيقات ويندوز وأندرويد رمز \u2066503\u2069 عند فحص الترخيص.'],

  // Licenses view
  licensesDesc: ['Create, search, inspect, update, extend, suspend, and revoke ESMAIRO Hub licenses.', 'صدور، تمدید و لغو کلیدهای لایسنس', 'إنشاء والبحث وعرض التفاصيل وتعديل وتمديد وتعليق وحذف تراخيص ESMAIRO Hub.'],
  createLicense: ['Create license', 'ساخت لایسنس جدید', 'إنشاء ترخيص'],
  searchPh: ['Search key, holder, plan, or note…', 'جست‌وجوی کلید، نام، پلن یا یادداشت…', 'ابحث عن مفتاح أو مالك أو خطة أو ملاحظة…'],
  filterStatus: ['Status', 'وضعیت', 'الحالة'],
  filterPlan: ['Plan', 'پلن', 'الخطة'],
  sortLabel: ['Sort', 'مرتب‌سازی', 'الترتيب'],
  sortCreatedDesc: ['Newest created', 'جدیدترین', 'الأحدث إنشاءً'],
  sortCreatedAsc: ['Oldest created', 'قدیمی‌ترین', 'الأقدم إنشاءً'],
  sortExpiresAsc: ['Expiring soonest', 'نزدیک‌ترین انقضا', 'الأقرب انتهاءً'],
  sortExpiresDesc: ['Expiring latest', 'دورترین انقضا', 'الأبعد انتهاءً'],
  sortKeyAsc: ['Key (A–Z)', 'کلید (A–Z)', 'المفتاح (A–Z)'],
  sortKeyDesc: ['Key (Z–A)', 'کلید (Z–A)', 'المفتاح (Z–A)'],
  sortLastCheck: ['Recently checked', 'آخرین بررسی', 'آخر تحقق'],
  sortChecksDesc: ['Most checked', 'بیشترین بررسی', 'الأكثر تحققاً'],
  exportBtn: ['Export', 'خروجی', 'تصدير'],
  exportCsvMasked: ['CSV (contact masked)', 'CSV (مخفی‌سازی اطلاعات تماس)', 'CSV (إخفاء جهة الاتصال)'],
  exportCsvFull: ['CSV (include contact)', 'CSV (همراه با اطلاعات تماس)', 'CSV (مع جهة الاتصال)'],
  exportJsonMasked: ['JSON (contact masked)', 'JSON (مخفی‌سازی اطلاعات تماس)', 'JSON (إخفاء جهة الاتصال)'],
  exportSuccess: ['Export downloaded.', 'فایل خروجی دریافت شد.', 'تم تنزيل ملف التصدير.'],
  colKey: ['License key', 'کلید لایسنس', 'مفتاح الترخيص'],
  colHolder: ['Holder', 'دارنده', 'المالك'],
  colPlan: ['Plan', 'پلن', 'الخطة'],
  colStatus: ['Status', 'وضعیت', 'الحالة'],
  colExpiry: ['Expiration', 'انقضا', 'الانتهاء'],
  colChecks: ['Checks', 'بررسی‌ها', 'التحققات'],
  remainingDays: ['{days}d left', '{days} روز مانده', 'متبقي {days} يوم'],
  noExpiry: ['No expiry', 'بدون انقضا', 'بلا انتهاء'],
  emptyLicensesTitle: ['No licenses yet', 'هنوز لایسنسی وجود ندارد', 'لا توجد تراخيص بعد'],
  emptyLicensesDesc: ['Create your first ESMAIRO Hub license key to start activating devices.', 'اولین کلید لایسنس ESMAIRO Hub را برای فعال‌سازی دستگاه‌ها بسازید.', 'أنشئ أول مفتاح ترخيص لـ ESMAIRO Hub لبدء تفعيل الأجهزة.'],
  noResultsTitle: ['No matching licenses', 'نتیجه‌ای یافت نشد', 'لا توجد نتائج مطابقة'],
  noResultsDesc: ['Try adjusting your search query or filters.', 'عبارت جست‌وجو یا فیلترها را تغییر دهید.', 'جرّب تعديل عبارة البحث أو الفلاتر.'],
  clearFilters: ['Clear filters', 'پاک کردن فیلترها', 'مسح الفلاتر'],

  // Create license modal
  customKeyLabel: ['Custom license key', 'کلید دلخواه', 'مفتاح مخصص'],
  customKeyPh: ['Leave empty to auto-generate', 'برای تولید خودکار خالی بگذارید', 'اتركه فارغاً للتوليد التلقائي'],
  durationMode: ['Duration mode', 'نوع مدت‌زمان', 'نوع المدة'],
  modeMonths: ['Months', 'ماهانه', 'أشهر'],
  modeDays: ['Custom days', 'روز دلخواه', 'أيام مخصصة'],
  modeUnlimited: ['Unlimited', 'نامحدود', 'غير محدود'],
  durationLabel: ['Duration', 'مدت‌زمان', 'المدة'],
  holderLabel: ['Holder / customer name', 'نام دارنده / مشتری', 'اسم المالك / العميل'],
  holderPh: ['e.g. Ali Ahmadi', 'مثلاً علی احمدی', 'مثال: أحمد علي'],
  contactLabel: ['Contact info (admin only)', 'اطلاعات تماس (فقط مدیر)', 'جهة الاتصال (للمدير فقط)'],
  contactPh: ['Email or handle (masked in lists)', 'ایمیل یا آیدی (در لیست مخفی می‌شود)', 'بريد أو معرّف (يُخفى في القائمة)'],
  noteLabel: ['Admin note', 'یادداشت مدیریت', 'ملاحظة إدارية'],
  notePh: ['Internal note for this license…', 'یادداشت داخلی برای این لایسنس…', 'ملاحظة داخلية لهذا الترخيص…'],
  createdSuccess: ['License {key} created.', 'لایسنس \u2066{key}\u2069 ساخته شد.', 'تم إنشاء الترخيص \u2066{key}\u2069.'],
  createSubmit: ['Create license', 'ساخت لایسنس', 'إنشاء الترخيص'],
  monthOption: ['{n} month(s)', '{n} ماه', '{n} شهر'],
  extMonthOption: ['+{n} month(s)', '\u2066+{n}\u2069 ماه', '\u2066+{n}\u2069 شهر'],
  invalidDays: ['Enter an integer between 1 and 3650.', 'یک عدد صحیح بین ۱ تا ۳۶۵۰ وارد کنید.', 'أدخل عدداً صحيحاً بين 1 و 3650.'],

  // License detail drawer
  detailTitle: ['License details', 'جزئیات لایسنس', 'تفاصيل الترخيص'],
  fieldCreated: ['Created', 'تاریخ ایجاد', 'تاريخ الإنشاء'],
  fieldUpdated: ['Last updated', 'آخرین ویرایش', 'آخر تعديل'],
  fieldExpires: ['Expires', 'تاریخ انقضا', 'تاريخ الانتهاء'],
  fieldRemaining: ['Remaining', 'باقی‌مانده', 'المتبقي'],
  fieldChecks: ['Client checks', 'تعداد بررسی', 'عدد التحققات'],
  fieldLastCheck: ['Last check', 'آخرین بررسی', 'آخر تحقق'],
  fieldSuspendedUntil: ['Suspended until', 'معلق تا تاریخ', 'موقوف حتى'],
  fieldSuspendReason: ['Suspension reason', 'علت تعلیق', 'سبب الإيقاف'],
  fieldSubtractMode: ['Deduct elapsed days', 'کسر روزهای سپری‌شده', 'خصم الأيام المنقضية'],
  expiredSuspNotice: ['A previous suspension period has already ended.', 'یک دوره تعلیق قبلی به پایان رسیده است.', 'انتهت فترة إيقاف سابقة.'],
  sectionVerify: ['Live client check', 'شبیه‌سازی پاسخ به اپلیکیشن', 'محاكاة استجابة التطبيق'],
  verifyBtn: ['Test client response', 'تست پاسخ کلاینت', 'اختبار استجابة العميل'],
  verifyOk: ['Client receives HTTP {status}: Valid (plan: {plan}, expires: {exp})', 'پاسخ کلاینت (کد {status}): معتبر (پلن: \u2066{plan}\u2069، انقضا: {exp})', 'استجابة العميل (رمز {status}): صالح (الخطة: \u2066{plan}\u2069، الانتهاء: {exp})'],
  verifyFail: ['Client receives HTTP {status}: {msg}', 'پاسخ کلاینت (کد {status}): \u2066{msg}\u2069', 'استجابة العميل (رمز {status}): \u2066{msg}\u2069'],
  sectionMetadata: ['Edit metadata', 'ویرایش مشخصات', 'تعديل البيانات'],
  metadataSaved: ['License details updated.', 'مشخصات لایسنس ذخیره شد.', 'تم تحديث بيانات الترخيص.'],
  sectionExtend: ['Extend duration', 'تمدید اعتبار', 'تمديد المدة'],
  extendBtn: ['Extend', 'تمدید', 'تمديد'],
  extendConfirmTitle: ['Extend license?', 'تمدید لایسنس؟', 'تمديد الترخيص؟'],
  extendConfirmMsg: ['Add {amount} to {key}?', 'مدت {amount} به لایسنس \u2066{key}\u2069 اضافه شود؟', 'إضافة {amount} إلى \u2066{key}\u2069؟'],
  extendedSuccess: ['License extended.', 'لایسنس با موفقیت تمدید شد.', 'تم تمديد الترخيص بنجاح.'],
  daysPlaceholder: ['Or custom days', 'یا روز دلخواه', 'أو أيام مخصصة'],
  sectionSuspend: ['Temporary suspension', 'تعلیق موقت', 'تعليق مؤقت'],
  suspendDaysLabel: ['Suspension days', 'تعداد روز تعلیق', 'أيام التعليق'],
  suspendReasonPh: ['Optional reason', 'علت تعلیق (اختیاری)', 'سبب التعليق (اختياري)'],
  suspendSubtract: ['Deduct elapsed suspension days when resumed', 'کسر روزهای سپری‌شدهٔ تعلیق از اعتبار باقی‌مانده هنگام رفع تعلیق', 'خصم أيام التعليق المنقضية من المتبقي عند الاستئناف'],
  suspendBtn: ['Suspend', 'تعلیق کردن', 'تعليق'],
  suspendConfirmTitle: ['Suspend license?', 'تعلیق لایسنس؟', 'تعليق الترخيص؟'],
  suspendConfirmMsg: ['Suspend {key} for {days} day(s)? Users with this key will be blocked until resumed or expired.', 'لایسنس \u2066{key}\u2069 به‌مدت {days} روز معلق شود؟ کاربران این کلید تا زمان رفع تعلیق دسترسی نخواهند داشت.', 'تعليق \u2066{key}\u2069 لمدة {days} يوم؟ سيتم حظر المستخدمين بهذا المفتاح حتى الاستئناف.'],
  suspendedSuccess: ['License suspended.', 'لایسنس معلق شد.', 'تم تعليق الترخيص.'],
  sectionUnsuspend: ['Resume license', 'رفع تعلیق', 'استئناف الترخيص'],
  unsuspendBtn: ['Resume / Unsuspend', 'رفع تعلیق', 'رفع التعليق'],
  unsuspendConfirmTitle: ['Resume license?', 'رفع تعلیق لایسنس؟', 'استئناف الترخيص؟'],
  unsuspendConfirmMsg: ['Immediately restore access for {key}?', 'دسترسی لایسنس \u2066{key}\u2069 فوراً بازگردانده شود؟', 'استعادة الوصول فوراً للمفتاح \u2066{key}\u2069؟'],
  unsuspendedSuccess: ['License resumed.', 'تعلیق لایسنس برداشته شد.', 'تم استئناف الترخيص.'],
  sectionLimitMode: ['Plan duration mode', 'تغییر حالت محدود / نامحدود', 'وضع محدود / غير محدود'],
  sectionDevices: ['Connected Devices (1 PC + 1 Phone)', 'دستگاه‌های متصل (۱ ویندوز + ۱ گوشی)', 'الأجهزة المتصلة (1 حاسوب + 1 هاتف)'],
  deviceDesktop: ['Windows / Desktop', 'ویندوز / سیستم', 'ويندوز / حاسوب'],
  deviceMobile: ['Android / Mobile', 'اندروید / گوشی', 'أندرويد / هاتف'],
  deviceEmpty: ['Empty slot', 'خالی', 'فارغ'],
  resetDevicesBtn: ['Reset Device Slots', 'آزادسازی دستگاه‌ها', 'إعادة تعيين الأجهزة'],
  resetDevicesConfirmTitle: ['Release bound devices?', 'آزادسازی دستگاه‌های متصل؟', 'تحرير الأجهزة المرتبطة؟'],
  resetDevicesConfirmMsg: ['Release the bound PC/phone slots on {key} so new devices can activate?', 'اسلات‌های سیستم/گوشی متصل به {key} آزاد شوند تا دستگاه‌های جدید بتوانند فعال شوند؟', 'هل تريد تحرير فتحات الحاسوب/الهاتف المرتبطة بـ {key}؟'],
  resetDevicesSuccess: ['Device slots released.', 'دستگاه‌های متصل آزاد شدند.', 'تم تحرير فتحات الأجهزة.'],
  makeUnlimitedBtn: ['Make unlimited', 'تبدیل به نامحدود', 'تحويل إلى غير محدود'],
  unlimitedConfirmTitle: ['Convert to unlimited?', 'تبدیل به لایسنس نامحدود؟', 'التحويل إلى غير محدود؟'],
  unlimitedConfirmMsg: ['Remove expiration from {key} permanently (until reverted)?', 'تاریخ انقضای \u2066{key}\u2069 برداشته شود؟', 'إزالة تاريخ الانتهاء من \u2066{key}\u2069؟'],
  unlimitedSuccess: ['License is now unlimited.', 'لایسنس به حالت نامحدود تبدیل شد.', 'أصبح الترخيص غير محدود.'],
  setLimitedBtn: ['Set limited', 'تبدیل به محدود', 'تعيين كـ محدود'],
  limitConfirmTitle: ['Convert to limited?', 'تبدیل به لایسنس محدود؟', 'التحويل إلى محدود؟'],
  limitConfirmMsg: ['Set {key} to expire in {amount}?', 'لایسنس \u2066{key}\u2069 به مدت محدود ({amount}) تنظیم شود؟', 'تعيين \u2066{key}\u2069 لينتهي بعد {amount}؟'],
  limitedSuccess: ['License set to limited.', 'لایسنس به حالت محدود تنظیم شد.', 'تم تعيين الترخيص كمحدود.'],
  sectionDanger: ['Danger zone', 'منطقه حساس', 'منطقة حساسة'],
  deleteBtn: ['Delete license', 'حذف لایسنس', 'حذف الترخيص'],
  deleteConfirmTitle: ['Delete license permanently?', 'حذف دائمی لایسنس؟', 'حذف الترخيص نهائياً؟'],
  deleteConfirmMsg: ['Delete {key}? This action cannot be undone and devices checking online will lose access.', 'کلید \u2066{key}\u2069 حذف شود؟ این عملیات قابل بازگشت نیست و دستگاه‌ها پس از بررسی آنلاین دسترسی خود را از دست می‌دهند.', 'حذف \u2066{key}\u2069؟ لا يمكن التراجع عن هذا الإجراء وستفقد الأجهزة الوصول عند التحقق.'],
  deletedSuccess: ['License deleted.', 'لایسنس حذف شد.', 'تم حذف الترخيص.'],
  deletedBulk: ['Deleted {n} license(s).', '{n} لایسنس حذف شد.', 'تم حذف {n} ترخيص.'],
  colSelect: ['Select', 'انتخاب', 'تحديد'],
  selectAllPage: ['Select all on this page', 'انتخاب همه این صفحه', 'تحديد كل صفحة'],
  selectedCount: ['{n} selected', '{n} مورد انتخاب شد', 'تم تحديد {n}'],
  deleteSelected: ['Delete selected', 'حذف انتخاب‌شده‌ها', 'حذف المحدد'],
  deleteSelectedMsg: ['Delete {count} license(s)? This cannot be undone and those devices will lose access on their next online check.', '‏{count} لایسنس حذف شود؟ این عملیات قابل بازگشت نیست و دستگاه‌هایشان پس از بررسی آنلاین دسترسی را از دست می‌دهند.', 'حذف {count} ترخيص؟ لا يمكن التراجع عن هذا الإجراء وستفقد أجهزتها الوصول عند التحقق عبر الإنترنت.'],
  cannotSuspendExpired: ['Expired licenses cannot be suspended.', 'لایسنس منقضی‌شده قابل تعلیق نیست.', 'لا يمكن تعليق ترخيص منتهٍ.'],

  // Audit view
  auditDesc: ['Persistent server-side trail of sensitive administrative events.', 'همهٔ رویدادهای لایسنس و پرداخت', 'سجل دائم للعمليات الإدارية الحساسة على الخادم.'],
  auditSearchPh: ['Search action, key, details, or IP hash…', 'جست‌وجوی نوع عملیات، کلید یا جزئیات…', 'ابحث في الإجراء أو المفتاح أو التفاصيل…'],
  filterAction: ['Action', 'عملیات', 'الإجراء'],
  filterOutcome: ['Outcome', 'نتیجه', 'النتيجة'],
  outcomeOk: ['Succeeded', 'موفق', 'ناجح'],
  outcomeFail: ['Failed', 'ناموفق', 'فاشل'],
  colTime: ['Time', 'زمان', 'الوقت'],
  colAction: ['Action', 'عملیات', 'الإجراء'],
  colTarget: ['Target', 'هدف', 'الهدف'],
  colDetails: ['Details', 'جزئیات', 'التفاصيل'],
  colActor: ['Origin hash', 'شناسه هش مبدأ', 'تجزئة المصدر'],
  colOutcome: ['Result', 'نتیجه', 'النتيجة'],

  // Audit action labels
  act_auth_login_success: ['Admin sign-in', 'ورود مدیر', 'تسجيل دخول المدير'],
  act_auth_login_failed: ['Failed sign-in', 'ورود ناموفق', 'فشل تسجيل الدخول'],
  act_auth_logout: ['Admin sign-out', 'خروج مدیر', 'تسجيل خروج المدير'],
  act_auth_session_revoke: ['Session revoked', 'ابطال یک نشست', 'إلغاء جلسة'],
  act_auth_session_revoke_all: ['All sessions revoked', 'ابطال همه نشست‌ها', 'إلغاء كل الجلسات'],
  act_license_create: ['License created', 'ساخت لایسنس', 'إنشاء ترخيص'],
  act_license_update: ['License updated', 'ویرایش لایسنس', 'تعديل ترخيص'],
  act_license_extend: ['License extended', 'تمدید لایسنس', 'تمديد ترخيص'],
  act_license_suspend: ['License suspended', 'تعلیق لایسنس', 'تعليق ترخيص'],
  act_license_unsuspend: ['License resumed', 'رفع تعلیق', 'استئناف ترخيص'],
  act_license_unlimited: ['Made unlimited', 'نامحدودسازی', 'تحويل لغير محدود'],
  act_license_limit: ['Set limited', 'محدودسازی', 'تعيين كمحدود'],
  act_license_delete: ['License deleted', 'حذف لایسنس', 'حذف ترخيص'],
  act_license_export: ['Exported licenses', 'خروجی لایسنس‌ها', 'تصدير التراخيص'],
  act_settings_update: ['Settings updated', 'تغییر تنظیمات', 'تحديث الإعدادات'],

  // Settings view
  settingsDesc: ['Configure real Cloudflare Worker behavior, security limits, and active admin sessions.', 'برندینگ، متن‌ها، امنیت و نصب', 'إعدادات خادم Cloudflare Worker الفعلية وحدود الأمان والجلسات النشطة.'],
  setPublicTitle: ['Public access & service status', 'دسترسی عمومی و وضعیت سرویس', 'الوصول العام وحالة الخدمة'],
  setMaintTitle: ['Maintenance mode', 'حالت نگهداری (\u2066Maintenance\u2069)', 'وضع الصيانة'],
  setMaintDesc: ['Pause public /check validations (returns HTTP 503). Admin access remains online.', 'توقف موقت اعتبارسنجی عمومی (کد \u2066503\u2069). دسترسی پنل مدیریت فعال می‌ماند.', 'إيقاف التحقق العام مؤقتاً (رمز \u2066503\u2069). تبقى لوحة الإدارة متصلة.'],
  setMaintMsg: ['Maintenance message', 'پیام حالت نگهداری', 'رسالة الصيانة'],
  setDefaultsTitle: ['License defaults & plans', 'پیش‌فرض‌های ساخت لایسنس و پلن‌ها', 'الإعدادات الافتراضية والخطط'],
  setKeyPrefix: ['Auto-generated key prefix', 'پیشوند کلیدهای خودکار', 'بادئة المفاتيح التلقائية'],
  setKeyPrefixHelp: ['2–12 uppercase letters or digits (e.g. ESMAIRO).', '۲ تا ۱۲ حرف بزرگ انگلیسی یا عدد (مثلاً \u2066ESMAIRO\u2069).', 'من 2 إلى 12 حرفاً كبيراً أو رقماً (مثل \u2066ESMAIRO\u2069).'],
  setDefaultPlan: ['Default plan', 'پلن پیش‌فرض', 'الخطة الافتراضية'],
  setDefaultMonths: ['Default duration (months)', 'مدت پیش‌فرض (ماه)', 'المدة الافتراضية (أشهر)'],
  setExpiringDays: ['Expiring-soon threshold (days)', 'آستانه هشدار انقضا (روز)', 'عتبة التنبيه بقرب الانتهاء (أيام)'],
  setAllowedPlans: ['Allowed plans', 'پلن‌های مجاز', 'الخطط المسموح بها'],
  addPlanPh: ['Add plan slug (e.g. team)', 'افزودن پلن (مثلاً \u2066team\u2069)', 'أضف خطة (مثل \u2066team\u2069)'],
  addPlanBtn: ['Add', 'افزودن', 'إضافة'],
  setSecurityTitle: ['Security & rate limits', 'امنیت و محدودیت درخواست‌ها', 'الأمان وحدود الطلبات'],
  setSessionTtl: ['New session lifetime (hours)', 'طول عمر نشست جدید (ساعت)', 'مدة الجلسة الجديدة (ساعات)'],
  setMaxLogin: ['Max failed logins before 15m lockout', 'حداکثر تلاش ناموفق پیش از قفل ۱۵ دقیقه‌ای', 'أقصى محاولات فاشلة قبل القفل 15 د'],
  setCheckRl: ['Public /check limit per IP (per minute)', 'محدودیت \u2066/check\u2069 عمومی برای هر \u2066IP\u2069 (در دقیقه)', 'حد \u2066/check\u2069 العام لكل \u2066IP\u2069 (في الدقيقة)'],
  setBrandingTitle: ['App footer branding (Settings)', 'متن پایین تنظیمات اپلیکیشن', 'نص تذييل إعدادات التطبيق'],
  setBrandingDesc: ['Customize the “Powered by …” line shown under the version in Windows and Android Settings (auto-updates live).', 'متن «قدرت گرفته از …» را که پایین بخش تنظیمات و زیر نسخهٔ اپ در ویندوز و اندروید نمایش داده می‌شود تغییر دهید (به‌روزرسانی خودکار).', 'خصّص عبارة «مدعوم من …» الظاهرة أسفل رقم الإصدار في إعدادات ويندوز وأندرويد (تحديث تلقائي).'],
  setPoweredByFa: ['Persian text (فارسی)', 'متن فارسی', 'النص الفارسي (فارسی)'],
  setPoweredByEn: ['English text (EN)', 'متن انگلیسی (EN)', 'النص الإنجليزي (EN)'],
  setPoweredByAr: ['Arabic text (العربية)', 'متن عربی (العربية)', 'النص العربي (العربية)'],
  setBrandingPreview: ['Preview in app Settings', 'پیش‌نمایش در تنظیمات اپلیکیشن', 'معاينة في إعدادات التطبيق'],
  setPricingTitle: ['Pro pricing & payment settings', 'قیمت‌گذاری پرو و تنظیمات پرداخت', 'تسعير Pro وإعدادات الدفع'],
  setPricingDesc: ['FA users see Toman prices only (email request, 1 per 24h via Resend). Non-FA users see USDT (TRC20) only with instant auto-license verification.', 'کاربران فارسی فقط قیمت تومان را می‌بینند (درخواست ایمیلی هر ۲۴ ساعت یک‌بار با Resend). سایر زبان‌ها فقط قیمت تتر (TRC20) را می‌بینند و پس از واریز لایسنس خودکار دریافت می‌کنند.', 'يرى المستخدمون بالفارسية أسعار التومان فقط (طلب بالبريد مرة كل 24 ساعة). اللغات الأخرى ترى USDT (TRC20) فقط مع إصدار ترخيص فوري تلقائياً.'],
  setPricingToman: ['Toman prices (FA users only)', 'قیمت به تومان (فقط کاربران فارسی)', 'الأسعار بالتومان (الفارسية فقط)'],
  setPricingUsdt: ['USDT prices (non-FA users only)', 'قیمت به تتر USDT (سایر زبان‌ها)', 'الأسعار بـ USDT (لغير الفارسية)'],
  setMonthsLbl: ['{m} month(s)', '{m} ماهه', '{m} شهر'],
  setUsdtWallet: ['USDT TRC20 wallet address (TRON)', 'آدرس کیف پول تتر (TRC20 — شبکه TRON)', 'عنوان محفظة USDT (شبكة TRC20)'],
  setUsdtWalletHelp: ['Must start with T (34 chars). Only the public receive address — never enter a private key.', 'باید با T شروع شود (۳۴ کاراکتر). فقط آدرس عمومی دریافت — هرگز کلید خصوصی وارد نکنید.', 'يجب أن يبدأ بـ T (34 حرفاً). عنوان الاستلام العام فقط — لا تُدخل المفتاح الخاص أبداً.'],
  setEmailOrdersEn: ['Enable Persian email order requests (1 per 24h)', 'فعال بودن سفارش ایمیلی فارسی (هر ۲۴ ساعت ۱ بار)', 'تفعيل طلبات البريد الفارسية (مرة كل 24 ساعة)'],
  setEmailOrdersDesc: ['Requires RESEND_API_KEY and ADMIN_NOTIFY_EMAIL secrets on Cloudflare Worker (admin email is never exposed to users).', 'نیازمند تنظیم RESEND_API_KEY و ADMIN_NOTIFY_EMAIL در Secrets سرور Cloudflare (ایمیل شما هرگز به کاربر نمایش داده نمی‌شود).', 'يتطلب ضبط RESEND_API_KEY و ADMIN_NOTIFY_EMAIL في أسرار Cloudflare (لا يظهر بريدك للمستخدم أبداً).'],
  setUsdtAutoEn: ['Enable instant auto-license for TRC20 USDT', 'فعال بودن صدور خودکار لایسنس برای واریز تتر TRC20', 'تفعيل الإصدار التلقائي للترخيص عبر USDT TRC20'],
  setUsdtAutoDesc: ['Verifies confirmed transfers via TronGrid (optional TRONGRID_API_KEY secret) and blocks TXID reuse.', 'واریزهای تاییدشده را از TronGrid بررسی می‌کند (TRONGRID_API_KEY اختیاری است) و از استفاده مجدد TXID جلوگیری می‌کند.', 'يتحقق من التحويلات المؤكدة عبر TronGrid ويمنع إعادة استخدام TXID.'],
  setPurchEn: ['Enable purchases (buy tab & order endpoints)', 'فعال بودن خرید (تب خرید و سفارش‌ها)', 'تفعيل المشتريات (تبويب الشراء والطلبات)'],
  setPurchDesc: ['When off, the app shows a “purchases disabled” notice and both Toman email orders and USDT orders are rejected.', 'وقتی غیرفعال باشد، برنامه پیام «خرید غیرفعال» نشان می‌دهد و سفارش‌های تومانی و تتری پذیرفته نمی‌شوند.', 'عند الإيقاف، يعرض التطبيق إشعاراً ويرفض طلبات التومان و USDT معاً.'],
  setTrialEn: ['Free trial while purchases are off', 'نسخه آزمایشی رایگان هنگام غیرفعال بودن خرید', 'تجربة مجانية أثناء تعطيل الشراء'],
  setTrialDesc: ['Unlocks all Pro features for the first days after install — only while purchases are disabled. Changing the device clock backwards ends it.', 'در روزهای اول پس از نصب همه امکانات پرو باز است — فقط وقتی خرید غیرفعال باشد. عقب بردن ساعت دستگاه باعث پایان آن می‌شود.', 'تفتح كل مزايا Pro في الأيام الأولى بعد التثبيت — فقط أثناء تعطيل الشراء. رجوع الساعة ينهيها.'],
  setTrialDays: ['Trial days (1–30)', 'روزهای آزمایشی (۱ تا ۳۰)', 'أيام التجربة (1–30)'],
  settingsSaved: ['Settings saved to Worker.', 'تنظیمات در سرور ذخیره شد.', 'تم حفظ الإعدادات في الخادم.'],
  maintConfirmTitle: ['Enable maintenance mode?', 'فعال‌سازی حالت نگهداری؟', 'تفعيل وضع الصيانة؟'],
  maintConfirmMsg: ['Desktop and Android apps verifying licenses online will temporarily receive HTTP 503.', 'اپلیکیشن‌های ویندوز و اندروید هنگام بررسی آنلاین لایسنس موقتاً خطای \u2066503\u2069 دریافت می‌کنند.', 'ستتلقى تطبيقات ويندوز وأندرويد رمز \u2066503\u2069 مؤقتاً عند التحقق.'],
  sessionsTitle: ['Active admin sessions', 'نشست‌های فعال مدیریت', 'جلسات الإدارة النشطة'],
  sessionsSub: ['Revoke any unrecognized device immediately.', 'هر دستگاه ناشناس را فوراً ابطال کنید.', 'ألغِ أي جهاز غير معروف فوراً.'],
  sessionCurrent: ['This device', 'همین دستگاه', 'هذا الجهاز'],
  revokeBtn: ['Revoke', 'ابطال', 'إلغاء'],
  revokeAllBtn: ['Revoke all other sessions', 'ابطال سایر نشست‌ها', 'إلغاء كل الجلسات الأخرى'],
  revokeAllConfirmTitle: ['Revoke all other sessions?', 'ابطال همه نشست‌های دیگر؟', 'إلغاء كل الجلسات الأخرى؟'],
  revokeAllConfirmMsg: ['Every other signed-in admin device will need to enter ADMIN_KEY again.', 'تمام دستگاه‌های دیگر برای ادامه نیاز به ورود مجدد خواهند داشت.', 'سيتعين على كل الأجهزة الأخرى تسجيل الدخول مجدداً.'],
  revokedSuccess: ['Session revoked.', 'نشست باطل شد.', 'تم إلغاء الجلسة.'],
  revokedAllSuccess: ['Revoked {count} other session(s).', '{count} نشست دیگر باطل شد.', 'تم إلغاء {count} جلسات أخرى.'],
  serverInfoTitle: ['Service information', 'اطلاعات سرویس', 'معلومات الخدمة'],
  allowedOriginsLabel: ['Allowed origins', 'مبدأهای مجاز (CORS)', 'المصادر المسموح بها (CORS)'],
  versionLabel: ['Worker version', 'نسخه Worker', 'إصدار Worker'],
};

function detectInitialLang() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && LANGS.some(l => l.code === saved)) return saved;
  } catch {
    // ignore storage errors
  }
  return 'fa';
}

const STORAGE_KEY = 'esmairo_hub_admin_lang';
let currentLang = detectInitialLang();

export function getLang() {
  return currentLang;
}

export function getLangMeta(code = currentLang) {
  return LANGS.find(l => l.code === code) || LANGS[0];
}

export function setLang(code) {
  if (!LANGS.some(l => l.code === code)) return;
  currentLang = code;
  try {
    localStorage.setItem(STORAGE_KEY, code);
  } catch {
    // ignore storage errors
  }
  applyDocumentLang();
}

export function applyDocumentLang() {
  const meta = getLangMeta(currentLang);
  document.documentElement.lang = meta.code;
  document.documentElement.dir = meta.dir;
}

export function t(key, vars = null) {
  const entry = DICT[key];
  const idx = currentLang === 'fa' ? 1 : currentLang === 'ar' ? 2 : 0;
  let str = entry ? (entry[idx] || entry[0]) : key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      const val = (k === 'status' || k === 'key' || k === 'url') ? `\u2066${String(v)}\u2069` : String(v);
      str = str.replaceAll(`{${k}}`, val);
    }
  }
  return localizeDigits(str, currentLang);
}

export function actionLabel(action) {
  const key = 'act_' + String(action || '').replace(/\./g, '_');
  return DICT[key] ? t(key) : String(action || '—');
}
