(async () => {
const $ = (s, r = document) => r.querySelector(s);
const h = (tag, a = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(a)) {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) { if (typeof v === 'function') e.addEventListener(k.slice(2), v); }
    else if (k === 'html') e.innerHTML = v;
    else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(k));
  return e;
};
// ---------- i18n: [en, fa, ar] ----------
const T = {
home:['Home','خانه','الرئيسية'],apps:['Applications','برنامه‌ها','التطبيقات'],games:['Games','بازی‌ها','الألعاب'],folders:['Folders','پوشه‌ها','المجلدات'],
favs:['Favorites','علاقه‌مندی‌ها','المفضلة'],monitor:['System Monitor','مانیتور سیستم','مراقب النظام'],settings:['Settings','تنظیمات','الإعدادات'],
add:['Add','افزودن','إضافة'],search:['Search…','جستجو…','بحث…'],launch:['Launch','اجرا','تشغيل'],rename:['Rename','تغییر نام','إعادة تسمية'],
remove:['Remove from launcher','حذف از لانچر','إزالة من المشغّل'],icon:['Change icon','تغییر آیکون','تغيير الأيقونة'],pin:['Pin','سنجاق','تثبيت'],
unpin:['Unpin','برداشتن سنجاق','إلغاء التثبيت'],hide:['Hide','پنهان کردن','إخفاء'],unhide:['Show','نمایش','إظهار'],fav:['Favorite','علاقه‌مندی','المفضلة'],
moveto:['Move to','انتقال به','نقل إلى'],confirm:['Remove this entry? The real app is NOT uninstalled.','این مورد حذف شود؟ برنامه واقعی حذف نمی‌شود.','إزالة هذا العنصر؟ لن يتم حذف التطبيق الفعلي.'],
s_system:['Windows System','سیستم ویندوز','نظام ويندوز'],s_frequent:['Frequently Used','پرکاربرد','الأكثر استخداماً'],s_popular:['Popular Apps','برنامه‌های محبوب','تطبيقات شائعة'],
s_favorites:['My Favorites','علاقه‌مندی‌های من','مفضلتي'],newgroup:['New group','گروه جدید','مجموعة جديدة'],
v_xl:['Extra large icons','آیکون خیلی بزرگ','أيقونات كبيرة جداً'],v_l:['Large icons','آیکون بزرگ','أيقونات كبيرة'],v_m:['Medium icons','آیکون متوسط','أيقونات متوسطة'],
v_s:['Small icons','آیکون کوچک','أيقونات صغيرة'],v_list:['List','لیست','قائمة'],v_details:['Details','جزئیات','تفاصيل'],
o_custom:['Manual order','ترتیب دستی','ترتيب يدوي'],o_name:['Name','نام','الاسم'],o_added:['Date added','تاریخ افزودن','تاريخ الإضافة'],o_last:['Last launched','آخرین اجرا','آخر تشغيل'],o_count:['Most used','پراستفاده‌ترین','الأكثر استخداماً'],
c_type:['Type','نوع','النوع'],c_path:['Path','مسیر','المسار'],c_count:['Launches','تعداد اجرا','مرات التشغيل'],
ty_app:['Application','برنامه','تطبيق'],ty_folder:['Folder','پوشه','مجلد'],ty_url:['Web / URI','وب','ويب'],ty_system:['System','سیستم','نظام'],ty_popular:['Popular','محبوب','شائع'],ty_cmd:['Command','دستور','أمر'],
web:['web','وب','ويب'],never:['Never','هرگز','أبدًا'],cols:['Columns','ستون‌ها','الأعمدة'],resetlayout:['Reset layout','بازنشانی چیدمان','إعادة ضبط التخطيط'],
name:['Name','نام','الاسم'],path_ph:['Path, URL or command','مسیر، آدرس یا دستور','مسار أو رابط أو أمر'],browse_f:['Browse files…','انتخاب فایل…','استعراض الملفات…'],
browse_d:['Browse folders…','انتخاب پوشه…','استعراض المجلدات…'],isgame:['This is a game','این یک بازی است','هذه لعبة'],section:['Section','بخش','القسم'],
cancel:['Cancel','انصراف','إلغاء'],save:['Save','ذخیره','حفظ'],dup:['Already in list','قبلاً در لیست است','موجود مسبقاً'],invalid:['Invalid path','مسیر نامعتبر','مسار غير صالح'],
opened_web:['Opened website (app not installed)','وب‌سایت باز شد (برنامه نصب نیست)','تم فتح الموقع (التطبيق غير مثبت)'],missing:['File not found','فایل پیدا نشد','الملف غير موجود'],
droptip:['Tip: you can drop files or folders anywhere in the window.','نکته: فایل‌ها و پوشه‌ها را می‌توانید در هر جای پنجره رها کنید.','نصيحة: يمكنك إسقاط الملفات والمجلدات في أي مكان بالنافذة.'],
empty:['Nothing here yet','هنوز چیزی نیست','لا شيء هنا بعد'],showHidden:['Show/hide hidden items','نمایش/پنهان موارد مخفی','إظهار/إخفاء العناصر المخفية'],delwidget:['Delete group','حذف گروه','حذف المجموعة'],
g_general:['General','عمومی','عام'],language:['Language','زبان','اللغة'],theme:['Theme','پوسته','المظهر'],th_system:['Same as system','مطابق سیستم','حسب النظام'],th_dark:['Dark','تیره','داكن'],th_light:['Light','روشن','فاتح'],
tray:['Minimize to tray on close','کوچک شدن به سینی هنگام بستن','التصغير إلى الدرج عند الإغلاق'],autostart:['Launch on Windows startup','اجرا با شروع ویندوز','التشغيل عند بدء ويندوز'],
interval:['Refresh interval (seconds)','بازه به‌روزرسانی (ثانیه)','فترة التحديث (ثانية)'],sensors:['Visible sensors','حسگرهای نمایان','المستشعرات المرئية'],
dupes:['Detect duplicates','تشخیص موارد تکراری','اكتشاف التكرار'],defview:['Default view','نمای پیش‌فرض','العرض الافتراضي'],defsort:['Default sorting','مرتب‌سازی پیش‌فرض','الترتيب الافتراضي'],
backup:['Backup…','پشتیبان‌گیری…','نسخة احتياطية…'],restore:['Restore…','بازیابی…','استعادة…'],reset:['Reset everything','بازنشانی همه','إعادة ضبط الكل'],
imp:['Import patchapss.json…','وارد کردن patchapss.json…','استيراد patchapss.json…'],data:['Data','داده‌ها','البيانات'],
cpu:['CPU','پردازنده','المعالج'],gpu:['GPU','کارت گرافیک','كرت الشاشة'],ram:['RAM','حافظه','الذاكرة'],disk:['Disk','دیسک','القرص'],net:['Network','شبکه','الشبكة'],
temp:['Temperature','دما','الحرارة'],tunit:['Temperature unit','واحد دما','وحدة الحرارة'],tz:['Alternate timezone','منطقه زمانی دیگر','منطقة زمنية أخرى'],
local:['Local (Windows clock)','محلی (ساعت ویندوز)','محلي (ساعة ويندوز)'],opendate:['Open Windows Date & Time settings','باز کردن تنظیمات تاریخ و زمان ویندوز','فتح إعدادات التاريخ والوقت'],
na:['N/A','در دسترس نیست','غير متاح'],free:['free','آزاد','متاح'],done:['Done','انجام شد','تم'],clocknote:['The clock always follows the Windows system clock. Language only changes the calendar and numerals.','ساعت همیشه از ساعت ویندوز پیروی می‌کند. زبان فقط تقویم و ارقام را تغییر می‌دهد.','الساعة تتبع ساعة ويندوز دائماً. اللغة تغيّر التقويم والأرقام فقط.'],
f_all:['All','همه','الكل'],f_recent:['Recently added','اخیراً افزوده','أضيفت مؤخراً'],f_freq:['Frequently used','پرکاربرد','الأكثر استخداماً'],
readwrite:['Read / Write','خواندن / نوشتن','قراءة / كتابة'],vram:['VRAM','حافظه گرافیکی','ذاكرة الشاشة'],
sys_thispc:['This PC','رایانه','هذا الكمبيوتر'],sys_recycle:['Recycle Bin','سطل بازیافت','سلة المحذوفات'],sys_control:['Control Panel','کنترل پنل','لوحة التحكم'],
sys_settings:['Windows Settings','تنظیمات ویندوز','إعدادات ويندوز'],sys_store:['Microsoft Store','مایکروسافت استور','متجر Microsoft'],sys_xbox:['Xbox','ایکس‌باکس','Xbox'],
sys_explorer:['File Explorer','فایل اکسپلورر','مستكشف الملفات'],sys_taskmgr:['Task Manager','مدیر وظیفه','إدارة المهام'],sys_terminal:['Windows Terminal','ترمینال ویندوز','Windows Terminal'],
sys_cmd:['Command Prompt','خط فرمان','موجه الأوامر'],sys_powershell:['PowerShell','پاورشل','PowerShell'],sys_devmgr:['Device Manager','مدیر دستگاه','إدارة الأجهزة'],sys_network:['Network Settings','تنظیمات شبکه','إعدادات الشبكة'],
video:['Video Player','ویدئو پلیر','مشغل الفيديو'],music:['Music Player','موزیک پلیر','مشغل الموسيقى'],
mp_files:['Add files…','افزودن فایل…','إضافة ملفات…'],mp_folder:['Add folder…','افزودن پوشه…','إضافة مجلد…'],mp_clear:['Clear list','پاک کردن لیست','مسح القائمة'],
mp_empty:['Add files, or drop them here','فایل اضافه کنید یا اینجا رها کنید','أضف ملفات أو أسقطها هنا'],
resume_q:['You have played this before.','قبلاً این را پخش کرده‌اید.','لقد شغّلت هذا من قبل.'],resume_cont:['Continue from previous playback','ادامه از پخش قبلی','المتابعة من التشغيل السابق'],
resume_start:['Play from the beginning','پخش از ابتدا','التشغيل من البداية'],sub_l:['Subtitles','زیرنویس','الترجمة'],sub_off:['Off','خاموش','إيقاف'],
sub_load:['Load subtitle file…','بارگذاری فایل زیرنویس…','تحميل ملف الترجمة…'],sub_busy:['Looking for subtitles…','در حال یافتن زیرنویس…','جارٍ البحث عن الترجمة…'],
sub_none:['No text subtitles found','زیرنویس متنی پیدا نشد','لم يتم العثور على ترجمة نصية'],sub_img:['Image-based subtitles (PGS/DVD) cannot be shown','زیرنویس تصویری (PGS/DVD) قابل نمایش نیست','الترجمة المصورة (PGS/DVD) غير مدعومة'],
sub_noff:['ffmpeg missing: embedded subtitles unavailable','ffmpeg موجود نیست: زیرنویس داخل فایل در دسترس نیست','ffmpeg غير موجود: الترجمة المدمجة غير متاحة'],
nofmt:['This file cannot be played here (unsupported codec).','این فایل اینجا پخش نمی‌شود (کدک پشتیبانی نمی‌شود).','لا يمكن تشغيل هذا الملف هنا (ترميز غير مدعوم).'],
opendef:['Open with default player','باز کردن با پلیر پیش‌فرض','فتح بالمشغل الافتراضي'],speed:['Speed','سرعت','السرعة'],
tzfor:['Timezone for this language','منطقه زمانی این زبان','المنطقة الزمنية لهذه اللغة'],tzlocal:['Use the Windows local timezone instead','به‌جای آن از منطقه زمانی ویندوز استفاده شود','استخدام المنطقة الزمنية لويندوز بدلاً من ذلك'],
clocknote2:['By default the clock shows the time of the selected language country (Persian: Tehran, English: London, Arabic: Riyadh). Windows system time is never changed.','به‌طور پیش‌فرض ساعت زمان کشور مربوط به زبان را نشان می‌دهد (فارسی: تهران، انگلیسی: لندن، عربی: ریاض). ساعت ویندوز هرگز تغییر نمی‌کند.','افتراضياً تعرض الساعة وقت بلد اللغة المختارة (الفارسية: طهران، الإنجليزية: لندن، العربية: الرياض). لا يتم تغيير وقت ويندوز أبداً.'],

ty_store:['Store app','برنامه استور','تطبيق المتجر'],st_installed:['Installed apps…','برنامه‌های نصب‌شده…','التطبيقات المثبتة…'],st_none:['Could not read installed apps','خواندن برنامه‌های نصب‌شده ممکن نشد','تعذّر قراءة التطبيقات المثبتة'],
browser:['Browser','مرورگر','المتصفح'],weather:['Weather','آب‌وهوا','الطقس'],look:['Appearance','ظاهر برنامه','المظهر'],
compass:['Compass','قطب‌نما','بوصلة'],qibla:['Qibla','قبله‌نما','قبلة'],pray:['Prayer times','اوقات نماز','مواقيت الصلاة'],
m_left:['left','مانده','متبقي'],m_end:['ends at','پایان در','ينتهي في'],fx_l:['Scene','صحنه','المشهد'],fx_off:['Off','خاموش','إيقاف'],
e_mountain:['Mountain road','جاده کوهستانی','طريق جبلي'],e_desert:['Desert','کویر','صحراء'],e_forest:['Forest','جنگل','غابة'],e_snow:['Snowy pass','گردنه برفی','ممر ثلجي'],e_coast:['Coast','ساحل','شاطئ'],e_city:['City','شهر','مدينة'],
x_sun:['Sunny','آفتابی','مشمس'],x_rain:['Rain','بارانی','ماطر'],x_storm:['Storm','طوفانی','عاصف'],x_fog:['Fog','مه‌آلود','ضباب'],x_snow:['Snow','برفی','ثلج'],x_night:['Night','شب','ليل'],x_sunset:['Sunset','غروب','غروب'],x_neon:['Neon night','شب نئونی','ليل نيون'],
c_side:['Side view','نمای کناری','منظر جانبي'],c_pov:["Driver's view",'دید راننده','منظر السائق'],c_orbit:['Orbit','چرخش دور ماشین','دوران حول السيارة'],
b_new:['New tab','تب جدید','تبويب جديد'],b_ph:['Search or enter address','جستجو یا وارد کردن آدرس','ابحث أو أدخل عنوانًا'],b_bm:['Bookmarks','نشان‌ها','الإشارات'],b_hist:['History','تاریخچه','السجل'],b_dl:['Downloads','دانلودها','التنزيلات'],
b_blk:['Ad & tracker blocker','مسدودکننده تبلیغ و ردیاب','حاجب الإعلانات والمتتبعات'],b_priv:['Private tab','تب خصوصی','تبويب خاص'],b_find:['Find in page','جستجو در صفحه','بحث في الصفحة'],b_dark:['Dark pages','صفحات تیره','صفحات داكنة'],
b_read:['Reader mode','حالت مطالعه','وضع القراءة'],b_dev:['Developer tools','ابزار توسعه‌دهنده','أدوات المطور'],b_vt:['Vertical tabs','تب‌های عمودی','تبويبات عمودية'],b_eng:['Search engine','موتور جستجو','محرك البحث'],
b_clr:['Clear history','پاک کردن تاریخچه','مسح السجل'],b_zin:['Zoom in','بزرگ‌نمایی','تكبير'],b_zout:['Zoom out','کوچک‌نمایی','تصغير'],b_ext:['Open in default browser','باز کردن در مرورگر پیش‌فرض','فتح في المتصفح الافتراضي'],b_empty:['Nothing here','موردی نیست','لا يوجد شيء'],
w_ask:['Use your location for weather?','برای آب‌وهوا از موقعیت شما استفاده شود؟','استخدام موقعك لعرض الطقس؟'],w_allow:['Allow (Windows location)','اجازه (موقعیت ویندوز)','السماح (موقع ويندوز)'],w_manual:['Enter manually','واردکردن دستی','إدخال يدوي'],
w_ip:['Approximate location via internet','موقعیت تقریبی از طریق اینترنت','موقع تقريبي عبر الإنترنت'],w_fail:['Windows location is off or unavailable.','موقعیت ویندوز خاموش یا در دسترس نیست.','موقع ويندوز متوقف أو غير متاح.'],w_search:['Search city…','جستجوی شهر…','ابحث عن مدينة…'],
w_feels:['Feels like','احساس‌شده','الشعور'],w_hum:['Humidity','رطوبت','الرطوبة'],w_wind:['Wind','باد','الرياح'],w_press:['Pressure','فشار','الضغط'],w_uv:['UV index','شاخص UV','مؤشر UV'],w_sun:['Sunrise / Sunset','طلوع / غروب','الشروق / الغروب'],
w_hour:['Next 24 hours','۲۴ ساعت آینده','الـ 24 ساعة القادمة'],w_day:['7-day forecast','پیش‌بینی ۷ روزه','توقعات 7 أيام'],w_err:['Could not load weather (check internet).','دریافت آب‌وهوا ممکن نشد (اینترنت را بررسی کنید).','تعذّر تحميل الطقس (تحقق من الإنترنت).'],
w_cur:['Change location','تغییر موقعیت','تغيير الموقع'],w_my:['My location','موقعیت من','موقعي'],w_save:['Saved places','مکان‌های ذخیره‌شده','الأماكن المحفوظة'],
wc_clear:['Clear','صاف','صافٍ'],wc_part:['Partly cloudy','نیمه ابری','غائم جزئياً'],wc_cloud:['Cloudy','ابری','غائم'],wc_fog:['Fog','مه','ضباب'],wc_drz:['Drizzle','نم‌نم باران','رذاذ'],wc_rain:['Rain','باران','مطر'],wc_snow:['Snow','برف','ثلج'],wc_thun:['Thunderstorm','رعد و برق','عاصفة رعدية'],
l_scheme:['Color schemes','طرح‌های رنگی','أنظمة الألوان'],l_layout:['Layout','چیدمان','التخطيط'],l_den:['Density','تراکم','الكثافة'],l_cozy:['Cozy','معمولی','عادي'],l_compact:['Compact','فشرده','مضغوط'],l_roomy:['Spacious','باز','واسع'],
l_nav:['Navigation','ناوبری','التنقل'],l_side:['Sidebar','نوار کناری','شريط جانبي'],l_top:['Top bar','نوار بالا','شريط علوي'],l_rad:['Corner radius','گردی گوشه‌ها','استدارة الزوايا'],l_glass:['Glass effect','افکت شیشه‌ای','تأثير زجاجي'],l_font:['Text size','اندازه متن','حجم النص'],
l_cust:['Custom colors','رنگ‌های دلخواه','ألوان مخصصة'],l_sv:['Save as new scheme…','ذخیره به‌عنوان طرح جدید…','حفظ كنظام جديد…'],l_name:['Scheme name','نام طرح','اسم النظام'],l_def:['Default','پیش‌فرض','افتراضي'],
c_ac:['Accent','رنگ اصلی','اللون الرئيسي'],c_bg:['Background','پس‌زمینه','الخلفية'],c_pn:['Panels','پنل‌ها','اللوحات'],c_tx:['Text','متن','النص'],c_mu:['Muted text','متن کم‌رنگ','نص خافت'],c_bd:['Borders','حاشیه‌ها','الحدود'],
sc_ocean:['Ocean','اقیانوس','المحيط'],sc_emerald:['Emerald','زمرد','زمرد'],sc_sunset:['Sunset','غروب','غروب'],sc_rose:['Rose','رز','وردي'],sc_sand:['Sand','شن','رمل'],sc_midnight:['Midnight','نیمه‌شب','منتصف الليل'],sc_cyber:['Cyber','سایبر','سايبر'],sc_mono:['Mono','تک‌رنگ','أحادي'],

apps_only:['Applications only (not on Home)','فقط در برنامه‌ها (نه در خانه)','التطبيقات فقط (ليس في الرئيسية)'],sys_only:['This section is only for Windows system apps','این بخش فقط برای برنامه‌های سیستمی ویندوز است','هذا القسم لتطبيقات نظام ويندوز فقط'],sys_stay:['System apps stay in the System section','برنامه‌های سیستمی در بخش سیستم می‌مانند','تطبيقات النظام تبقى في قسم النظام'],
s_web:['Web Apps','برنامه‌های تحت وب','تطبيقات الويب'],f_web:['Web apps','برنامه‌های تحت وب','تطبيقات الويب'],s_webopen:['Open web apps in','باز کردن برنامه‌های وب در','فتح تطبيقات الويب في'],s_inbr:['Built-in browser','مرورگر داخلی','المتصفح المدمج'],s_sysbr:['Default browser','مرورگر پیش‌فرض','المتصفح الافتراضي'],
downloads:['Downloads','دانلودها','التنزيلات'],dm_add:['Add download','افزودن دانلود','إضافة تنزيل'],dm_urls:['One link per line. Batch: file[01-20].jpg','هر لینک در یک خط. دسته‌ای: file[01-20].jpg','رابط في كل سطر. دفعة: file[01-20].jpg'],dm_conn:['Connections','تعداد اتصال','عدد الاتصالات'],dm_start:['Start now','شروع فوری','ابدأ الآن'],
dm_resumeall:['Start all','شروع همه','ابدأ الكل'],dm_pauseall:['Pause all','توقف همه','إيقاف الكل'],dm_clear:['Clear finished','پاک‌کردن تمام‌شده‌ها','مسح المكتملة'],dm_set:['Download settings','تنظیمات دانلود','إعدادات التنزيل'],dm_max:['Simultaneous downloads','دانلود هم‌زمان','تنزيلات متزامنة'],
dm_limit:['Speed limit (KB/s, 0 = none)','محدودیت سرعت (KB/s، ۰ = نامحدود)','حد السرعة (KB/s، 0 = بلا حد)'],dm_dir:['Save folder','پوشه ذخیره','مجلد الحفظ'],dm_clip:['Watch clipboard for links','پایش لینک‌های کلیپ‌بورد','مراقبة الروابط في الحافظة'],
dm_capture:['Capture downloads from the built-in browser','دریافت دانلودهای مرورگر داخلی','التقاط تنزيلات المتصفح المدمج'],dm_sniff:['Detect videos/audio on pages','تشخیص ویدئو/صدا در صفحات','اكتشاف الفيديو/الصوت في الصفحات'],dm_sched:['Start queue daily at','شروع صف هر روز ساعت','بدء القائمة يومياً في'],
dm_open:['Open file','باز کردن فایل','فتح الملف'],dm_folder:['Show in folder','نمایش در پوشه','إظهار في المجلد'],dm_copy:['Copy link','کپی لینک','نسخ الرابط'],dm_rm:['Remove from list','حذف از لیست','إزالة من القائمة'],dm_rmf:['Delete file too','حذف فایل هم','حذف الملف أيضاً'],
dm_eta:['ETA','زمان باقی‌مانده','المتبقي'],dm_clipq:['Download this link?','این لینک دانلود شود؟','تنزيل هذا الرابط؟'],dm_added:['Added to downloads','به دانلودها اضافه شد','تمت الإضافة للتنزيلات'],
dm_paused:['Paused','متوقف','متوقف'],dm_queued:['Queued','در صف','في الانتظار'],dm_downloading:['Downloading','در حال دانلود','قيد التنزيل'],dm_completed:['Completed','تمام‌شده','مكتمل'],dm_error:['Failed','ناموفق','فشل'],
b_media:['Detected media on page','رسانه‌های شناسایی‌شده','وسائط مكتشفة'],b_edit:['Edit','ویرایش','تعديل'],b_rem:['Remove','حذف','إزالة'],b_rst:['Reset to defaults','بازگشت به پیش‌فرض','استعادة الافتراضي'],
aq_l:['Air quality','کیفیت هوا','جودة الهواء'],aq1:['Good','خوب','جيدة'],aq2:['Moderate','متوسط','متوسطة'],aq3:['Unhealthy for sensitive','ناسالم برای حساسان','غير صحية للحساسين'],aq4:['Unhealthy','ناسالم','غير صحية'],aq5:['Very unhealthy','بسیار ناسالم','سيئة جداً'],aq6:['Hazardous','خطرناک','خطرة'],
w_moon:['Moon','ماه','القمر'],w_gust:['Gusts','تندباد','هبات'],w_cloud:['Cloud cover','پوشش ابر','الغيوم'],w_rainmap:['Rain radar','رادار باران','رادار المطر'],w_windmap:['Wind map','نقشه باد','خريطة الرياح'],w_tempmap:['Temperature map','نقشه دما','خريطة الحرارة'],
fxn_synth:['Synthwave drive','رانندگی سینت‌ویو','قيادة سينثويف'],fxn_warp:['Warp speed','سرعت نور','سرعة الضوء'],fxn_solar:['Solar system','منظومه شمسی','المجموعة الشمسية'],fxn_plane:['Plane above the clouds','هواپیما بالای ابرها','طائرة فوق السحب'],fxn_aurora:['Aurora borealis','شفق قطبی','الشفق القطبي'],
fxn_ocean:['Ocean sunset','غروب اقیانوس','غروب المحيط'],fxn_lofi:['Lo-fi rainy window','پنجره بارانی لوفای','نافذة ماطرة لوفاي'],fxn_eq:['Neon equalizer','اکولایزر نئونی','معادل نيون'],fxn_galaxy:['Spiral galaxy','کهکشان مارپیچ','مجرة حلزونية'],fxn_lava:['Lava lamp','لامپ گدازه','مصباح الحمم'],
fxn_matrix:['Digital rain','باران دیجیتال','مطر رقمي'],fxn_fireflies:['Firefly forest','جنگل کرم شب‌تاب','غابة اليراعات'],fxn_deep:['Deep sea','اعماق دریا','أعماق البحر'],fxn_road1:['Rainy mountain drive','رانندگی کوهستان بارانی','قيادة جبلية ماطرة'],fxn_road2:['Desert sunset orbit','چرخش غروب کویر','دوران غروب الصحراء'],

fx_auto:['Auto (matches the track)','خودکار (متناسب با آهنگ)','تلقائي (يناسب المقطع)'],rep_off:['Repeat: off','تکرار: خاموش','التكرار: متوقف'],rep_all:['Repeat: whole list','تکرار: کل لیست','التكرار: القائمة كاملة'],rep_one:['Repeat: this track','تکرار: همین مورد','التكرار: هذا المقطع'],
dm_pause:['Pause','توقف','إيقاف مؤقت'],dm_resume:['Resume','ادامه','استئناف'],
w_model:['Model','مدل','النموذج'],w_avg:['Average of models','میانگین چند مدل','متوسط عدة نماذج'],w_best:['Best match','بهترین تطبیق','الأنسب'],w_avgnote:['Average of ECMWF, GFS and ICON models','میانگین مدل‌های ECMWF، GFS و ICON','متوسط نماذج ECMWF وGFS وICON'],
b_explorer:['Explorer tab','تب مرورگر فایل','تبويب مستكشف الملفات'],b_cols:['Two columns','دو ستونه','عمودان'],b_pin:['Pin tab','سنجاق تب','تثبيت التبويب'],b_unpin:['Unpin tab','برداشتن سنجاق','إلغاء التثبيت'],b_dup:['Duplicate','تکثیر تب','تكرار التبويب'],
b_mute:['Mute tab','بی‌صدا کردن تب','كتم التبويب'],b_unmute:['Unmute tab','صدادار کردن تب','إلغاء الكتم'],b_pane:['Move to the other column','انتقال به ستون دیگر','نقل إلى العمود الآخر'],b_closeo:['Close other tabs','بستن بقیه تب‌ها','إغلاق بقية التبويبات'],
b_reopen:['Reopen closed tab','بازکردن تب بسته‌شده','إعادة فتح تبويب مغلق'],b_ctr:['Container tab','تب محیط جدا','تبويب معزول'],b_print:['Print','چاپ','طباعة'],b_shot:['Screenshot','عکس از صفحه','لقطة شاشة'],b_tr:['Translate page','ترجمه صفحه','ترجمة الصفحة'],
b_aloud:['Read aloud','خواندن با صدا','قراءة بصوت عالٍ'],b_mobile:['Mobile view','نمای موبایل','عرض الجوال'],b_src:['View source','مشاهده سورس','عرض المصدر'],b_pip:['Picture in picture','تصویر در تصویر','صورة داخل صورة'],b_zrst:['Reset zoom','بازنشانی بزرگ‌نمایی','إعادة التكبير'],
b_apps:['Web apps','برنامه‌های وب','تطبيقات الويب'],b_reload:['Reload','بارگذاری مجدد','إعادة التحميل'],
ex_quick:['Quick access','دسترسی سریع','وصول سريع'],ex_mod:['Modified','تاریخ تغییر','تاريخ التعديل'],ex_size:['Size','اندازه','الحجم'],ex_win:['Open in Windows Explorer','باز کردن در اکسپلورر ویندوز','فتح في مستكشف ويندوز'],ex_copy:['Copy path','کپی مسیر','نسخ المسار'],
s_pcin:['Open This PC and folders in','باز کردن رایانه و پوشه‌ها در','فتح هذا الكمبيوتر والمجلدات في'],s_wsp:['Browser tab','تب مرورگر','تبويب المتصفح'],s_winx:['Windows Explorer','اکسپلورر ویندوز','مستكشف ويندوز'],open_ws:['Open in Browser (web version)','باز کردن در مرورگر (نسخه وب)','فتح في المتصفح (نسخة الويب)'],
g_title:['Google sync (Drive)','همگام‌سازی گوگل (درایو)','مزامنة جوجل (درايف)'],g_cid:['OAuth client ID','شناسه کلاینت OAuth','معرّف عميل OAuth'],g_cs:['Client secret','رمز کلاینت','سر العميل'],g_in:['Sign in with Google','ورود با گوگل','تسجيل الدخول بجوجل'],g_out:['Sign out','خروج از حساب','تسجيل الخروج'],
g_ok:['Signed in as','واردشده با','مسجّل باسم'],g_up:['Upload to Drive','ارسال به درایو','رفع إلى درايف'],g_down:['Download from Drive','دریافت از درایو','تنزيل من درايف'],g_done:['Done','انجام شد','تم'],g_err:['Error','خطا','خطأ'],g_overwrite:['Replace local bookmarks, layout and settings with the Drive copy?','نشان‌ها، چیدمان و تنظیمات این دستگاه با نسخه‌ی درایو جایگزین شود؟','استبدال الإشارات والتخطيط والإعدادات المحلية بنسخة درايف؟'],
g_hint:['Syncs bookmarks, speed dial, layout, theme, saved places and your added apps to a private folder in your Google Drive. Needs an OAuth "Desktop app" client (see README). Chrome Sync itself cannot be used by third-party apps.','نشان‌ها، دسترسی سریع، چیدمان، پوسته، مکان‌های ذخیره‌شده و برنامه‌های افزوده‌شده را در یک پوشه‌ی خصوصی گوگل درایو شما همگام می‌کند. به یک کلاینت OAuth از نوع «Desktop app» نیاز دارد (README). همگام‌سازی خود کروم برای برنامه‌های دیگر ممکن نیست.','تتم مزامنة الإشارات والوصول السريع والتخطيط والمظهر والأماكن المحفوظة وتطبيقاتك المضافة إلى مجلد خاص في Google Drive. يتطلب عميل OAuth من نوع Desktop (راجع README). لا يمكن استخدام مزامنة Chrome نفسها.'],

analysis:['Analysis','تحلیل','التحليل'],
an_warn:['⚠ HIGH RISK: trading can lose all of your money. This is an automated, rule-based analysis for education only — not financial advice and not a guarantee of any result. No method can avoid losses. Every trading decision and its outcome is entirely YOUR responsibility.','⚠ ریسک بالا: معامله‌گری می‌تواند تمام سرمایه‌ی شما را از بین ببرد. این تحلیل خودکار و قاعده‌محور است و فقط جنبه‌ی آموزشی دارد؛ توصیه‌ی مالی یا تضمین هیچ نتیجه‌ای نیست. هیچ روشی ضرر را حذف نمی‌کند. مسئولیت هر معامله و نتیجه‌ی آن کاملاً با خود شماست.','⚠ مخاطرة عالية: قد تخسر كل أموالك في التداول. هذا تحليل آلي قائم على قواعد لأغراض تعليمية فقط، وليس نصيحة مالية ولا ضماناً لأي نتيجة. لا توجد طريقة تتجنب الخسائر. كل قرار تداول ونتيجته مسؤوليتك بالكامل.'],
an_sym:['Symbol (XAUUSD, BTCUSDT, طلا…)','نماد (XAUUSD، BTCUSDT، طلا…)','الرمز (XAUUSD, BTCUSDT, ذهب…)'],an_load:['Analyze','تحلیل کن','حلّل'],an_auto:['Auto-refresh every 60 s','به‌روزرسانی خودکار هر ۶۰ ثانیه','تحديث تلقائي كل 60 ثانية'],
an_o_liq:['Liquidity','نقدینگی','السيولة'],an_o_str:['Structure','ساختار','الهيكل'],an_o_zone:['Zones','نواحی','المناطق'],an_o_fc:['Forecast','پیش‌بینی مسیر','التوقع'],an_o_wick:['Stop-hunts','شکار استاپ','صيد الوقف'],an_o_plan:['Plan','پلن','الخطة'],
an_c_up:['Bullish candle','کندل صعودی','شمعة صاعدة'],an_c_dn:['Bearish candle','کندل نزولی','شمعة هابطة'],an_c_grid:['Grid','شبکه','الشبكة'],an_reset:['Reset colors','بازنشانی رنگ‌ها','إعادة الألوان'],
an_bull:['Bullish bias','سوگیری صعودی','انحياز صاعد'],an_bear:['Bearish bias','سوگیری نزولی','انحياز هابط'],an_neut:['Neutral / unclear','خنثی / نامشخص','محايد / غير واضح'],an_conf:['Confidence','اطمینان مدل','ثقة النموذج'],an_horizon:['Forecast horizon','افق پیش‌بینی','أفق التوقع'],
an_plan:['Trade idea (educational)','ایده‌ی معامله (آموزشی)','فكرة صفقة (تعليمية)'],an_entry:['Entry','ورود','الدخول'],an_wait:['Wait for price to reach the zone — do not chase.','صبر کنید قیمت به ناحیه برسد؛ دنبال قیمت نروید.','انتظر وصول السعر إلى المنطقة ولا تلاحقه.'],an_nosetup:['No clean setup — staying out is a valid decision.','ستاپ تمیزی وجود ندارد؛ وارد نشدن هم تصمیم درستی است.','لا توجد فرصة واضحة؛ عدم الدخول قرار سليم.'],
an_wicks:['Likely stop-hunt zones (wicks)','نواحی محتمل شکار استاپ (سایه‌ها)','مناطق صيد الوقف المحتملة (الظلال)'],an_sweepf:['Stop-hunt tendency on this chart','تمایل شکار استاپ در این نمودار','ميل صيد الوقف في هذا الرسم'],
an_bt:['Rule hit-rate on loaded history','نرخ درستی قاعده روی تاریخچه‌ی بارگذاری‌شده','نسبة صحة القاعدة على السجل المحمّل'],an_vs:['vs naive','در برابر حدس ساده','مقابل التخمين البسيط'],an_btnote:['Past accuracy does not predict the future; a hit-rate near the naive value means no real edge.','دقت گذشته آینده را تضمین نمی‌کند؛ اگر نزدیک حدس ساده باشد یعنی مزیت واقعی ندارد.','الدقة السابقة لا تضمن المستقبل؛ القرب من التخمين البسيط يعني عدم وجود ميزة حقيقية.'],
an_cal:['High-impact news (next 48 h)','اخبار مهم (۴۸ ساعت آینده)','أخبار مهمة (48 ساعة)'],an_news:['Headlines','تیترهای خبری','العناوين'],an_sent:['Headline sentiment (rough)','احساس تیترها (تقریبی)','مزاج العناوين (تقريبي)'],an_src:['Data source','منبع داده','مصدر البيانات'],
an_hint:['Scroll to zoom · drag to pan · double-click to reset','اسکرول برای زوم · کشیدن برای جابه‌جایی · دابل‌کلیک برای بازنشانی','تمرير للتكبير · سحب للتحريك · نقر مزدوج للإعادة'],an_few:['Not enough data for this symbol / timeframe.','داده‌ی کافی برای این نماد / تایم‌فریم نیست.','لا توجد بيانات كافية لهذا الرمز / الإطار.'],
an_usd:['Enter the USD price in Toman to see the Iranian gold chart.','برای نمودار طلای ایران قیمت دلار (تومان) را وارد کنید.','أدخل سعر الدولار بالتومان لعرض رسم الذهب الإيراني.'],an_usdl:['USD (Toman)','دلار (تومان)','الدولار (تومان)'],an_iran:['Iran market (best effort)','بازار ایران (تا حد امکان)','السوق الإيراني (قدر الإمكان)'],
an_iran_na:['Live Iranian prices are unavailable right now; enter the USD rate manually.','قیمت زنده‌ی بازار ایران فعلاً در دسترس نیست؛ نرخ دلار را دستی وارد کنید.','الأسعار الإيرانية المباشرة غير متاحة؛ أدخل سعر الدولار يدوياً.'],
an_derived:['Derived from global gold × USD rate; it does not include the Iranian market premium.','از روی طلای جهانی × نرخ دلار محاسبه می‌شود و حباب بازار ایران را شامل نمی‌شود.','مشتق من الذهب العالمي × سعر الدولار ولا يشمل علاوة السوق الإيراني.'],
ms_l:['Control style','سبک کنترل‌ها','نمط التحكم'],ms_ring:['Ring','حلقه‌ای','حلقي'],ms_neon:['Neon','نئونی','نيون'],ms_bar:['Bar','نواری','شريط'],ms_pill:['Pill','کپسولی','حبة'],ms_minimal:['Minimal','مینیمال','بسيط'],
fxn_dance:['Dancing crowd','رقص گروهی','رقص جماعي'],fxn_club:['Night club','کلاب شبانه','نادٍ ليلي'],fxn_fireworks:['Fireworks','آتش‌بازی','ألعاب نارية'],fxn_tunnel:['Neon tunnel','تونل نئونی','نفق نيون'],fxn_vinyl:['Spinning vinyl','صفحه‌ی گرامافون','أسطوانة دوارة'],fxn_ripples:['Pulse rings','حلقه‌های ضربان','حلقات نابضة'],fxn_birds:['Flock at sunset','پرندگان در غروب','طيور عند الغروب'],fxn_campfire:['Campfire','آتش کمپ','نار المخيم'],
s_eco:['Power saving','صرفه‌جویی در مصرف','توفير الطاقة'],eco_auto:['Auto (on battery)','خودکار (روی باتری)','تلقائي (على البطارية)'],eco_on:['Always on','همیشه روشن','دائماً'],eco_off:['Off','خاموش','متوقف'],
defapps:['Default apps','برنامه‌های پیش‌فرض','التطبيقات الافتراضية'],defapps_txt:['Windows does not let an app make itself the default. Open Windows Default apps and choose ESMAIRO Hub for web links (browser) and for video / audio file types. Links opened from other programs then load in the Browser tab and downloads are captured by the download manager.','ویندوز اجازه نمی‌دهد برنامه خودش را پیش‌فرض کند. تنظیمات برنامه‌های پیش‌فرض ویندوز را باز کنید و ESMAIRO Hub را برای لینک‌های وب (مرورگر) و فایل‌های ویدئو و صدا انتخاب کنید. بعد از آن لینک‌هایی که از برنامه‌های دیگر باز می‌شوند در تب مرورگر باز می‌شوند و دانلودها به دانلود منیجر می‌روند.','لا يسمح ويندوز للتطبيق بتعيين نفسه افتراضياً. افتح إعدادات التطبيقات الافتراضية واختر ESMAIRO Hub لروابط الويب (المتصفح) وملفات الفيديو والصوت. ستُفتح الروابط في المتصفح وتلتقط التنزيلات في مدير التنزيل.'],defapps_btn:['Open Windows Default apps','باز کردن تنظیمات برنامه‌های پیش‌فرض ویندوز','فتح إعدادات التطبيقات الافتراضية'],
};
T.s_popular = ['Windows Apps', 'برنامه‌های ویندوز', 'تطبيقات ويندوز'];
T.tools = ['Tools', 'ابزار', 'الأدوات'];
T.tools_back = ['Back to Tools', 'بازگشت به ابزار', 'العودة إلى الأدوات'];
T.tools_hub_desc = ['All extra modules and utilities are organized inside Tools.', 'تمام امکانات و ابزارهای جانبی داخل این بخش قرار گرفته‌اند.', 'تم جمع جميع الأدوات والمزايا الإضافية داخل هذا القسم.'];
T.tools_locked_title = ['Tools are locked', 'بخش ابزار کاملاً بسته است', 'قسم الأدوات مقفل بالكامل'];
T.tools_locked_desc = ['Free mode is restricted to Home (up to 5 added apps) and Settings. Activate a valid license key to unlock all 12 tools and unlimited apps.', 'در حالت بدون لایسنس، برنامه محدود به خانه (حداکثر ۵ برنامهٔ افزوده‌شده) و تنظیمات است و تمام ابزارها بسته هستند. برای باز کردن کامل، کلید لایسنس معتبر را فعال کنید.', 'في الوضع المجاني يقتصر التطبيق على الرئيسية (بحد أقصى 5 تطبيقات مضافة) والإعدادات. فعّل مفتاح ترخيص صالحاً لفتح جميع الأدوات وتطبيقات بلا حدود.'];
T.free_mode = ['Free Mode (Limited)', 'حالت محدود (بدون لایسنس)', 'الوضع المجاني (محدود)'];
T.licensed = ['Licensed', 'لایسنس فعال', 'مرخّص'];
T.lic_title = ['License', 'لایسنس', 'الترخيص'];
T.lic_activate = ['Activate License', 'فعال‌سازی لایسنس', 'تفعيل الترخيص'];
T.lic_change = ['Change Key', 'تغییر کلید', 'تغيير المفتاح'];
T.lic_remove = ['Remove License', 'حذف لایسنس', 'إزالة الترخيص'];
T.lic_refresh = ['Refresh Status', 'بررسی مجدد', 'تحديث الحالة'];
T.lic_ph = ['ESMAIRO-XXXX-XXXX-XXXX-XXXX', 'ESMAIRO-XXXX-XXXX-XXXX-XXXX', 'ESMAIRO-XXXX-XXXX-XXXX-XXXX'];
T.lic_free_desc = ['Without a real license key, you can add up to 5 custom apps and Tools remain completely locked.', 'بدون کلید لایسنس واقعی، فقط امکان افزودن ۵ برنامه دارید و بخش ابزار کاملاً قفل است.', 'بدون مفتاح ترخيص حقيقي يمكنك إضافة 5 تطبيقات فقط وتبقى الأدوات مقفلة.'];
T.lic_active_desc = ['Full access is unlocked: Tools and unlimited custom apps are available.', 'دسترسی کامل فعال است: تمام ابزارها و افزودن نامحدود برنامه باز هستند.', 'الوصول الكامل مفعّل: الأدوات والتطبيقات غير المحدودة متاحة.'];
T.lic_quota = ['Added apps', 'برنامه‌های افزوده‌شده', 'التطبيقات المضافة'];
T.lic_limit_reached = ['Limit reached (5 / 5)', 'محدودیت پر شد (۵ از ۵)', 'تم بلوغ الحد (5 / 5)'];
T.lic_limit_msg = ['Free mode allows adding up to 5 apps. Activate a valid license key to add unlimited apps and unlock Tools.', 'در حالت محدود فقط می‌توانید حداکثر ۵ برنامه اضافه کنید. برای افزودن نامحدود و باز کردن ابزارها لایسنس معتبر را فعال کنید.', 'يسمح الوضع المجاني بإضافة 5 تطبيقات كحد أقصى. فعّل ترخيصاً صالحاً لفتح التطبيقات غير المحدودة والأدوات.'];
T.lic_plan = ['Plan', 'پلن', 'الخطة'];
T.lic_expires = ['Expires', 'انقضا', 'الانتهاء'];
T.lic_unlimited = ['Unlimited', 'نامحدود', 'غير محدود'];
T.lic_checking = ['Checking license…', 'در حال بررسی لایسنس…', 'جارٍ التحقق من الترخيص…'];
T.lic_ok = ['License activated — full access unlocked!', 'لایسنس فعال شد — تمام امکانات باز شدند!', 'تم تفعيل الترخيص وفتح جميع المزايا!'];
T.lic_removed = ['License removed. Switched to Free (limited) mode.', 'لایسنس حذف شد. برنامه به حالت محدود برگشت.', 'تمت إزالة الترخيص والعودة للوضع المحدود.'];
T.lic_key_label = ['Enter your license key (issued in ESMAIRO Hub Admin)', 'کلید لایسنس خود را وارد کنید (ساخته‌شده در پنل ادمین)', 'أدخل مفتاح الترخيص (المُنشأ في لوحة الإدارة)'];
T.lic_key_hint = ['Enter a license key from ESMAIRO Hub Admin (never enter ADMIN_KEY).', 'کلید لایسنس دریافتی از پنل مدیریت ESMAIRO Hub را وارد کنید (ADMIN_KEY را نزنید).', 'أدخل مفتاح الترخيص من لوحة إدارة ESMAIRO Hub (لا تُدخل ADMIN_KEY).'];
T.lic_locked_toast = ['Tools are locked. Activate a valid license key.', 'بخش ابزار قفل است. کلید لایسنس معتبر را فعال کنید.', 'الأدوات مقفلة. فعّل مفتاح ترخيص صالحاً.'];
T.app_version = ['App version', 'نسخهٔ برنامه', 'إصدار التطبيق'];
T.lic_group_limit = ['Free allows 1 custom group. Upgrade to Pro for unlimited groups.', 'در نسخهٔ فری فقط ۱ گروه سفارشی مجاز است. برای گروه‌های نامحدود به پرو ارتقا دهید.', 'تتيح النسخة المجانية مجموعة مخصصة واحدة فقط. قم بالترقية إلى Pro لمجموعات غير محدودة.'];
T.lic_pro_only = ['This feature requires Pro.', 'این قابلیت مخصوص نسخهٔ پرو است.', 'هذه الميزة خاصة بنسخة Pro.'];
T.cmp_title = ['Free vs Pro', 'مقایسه نسخهٔ فری و پرو', 'المقارنة بين Free و Pro'];
T.cmp_free = ['Free', 'فری', 'Free'];
T.cmp_pro = ['Pro', 'پرو', 'Pro'];
T.cmp_apps = ['Custom apps & shortcuts', 'برنامه‌ها و میانبرهای سفارشی', 'التطبيقات والاختصارات المخصصة'];
T.cmp_groups = ['Custom Home groups', 'گروه‌های سفارشی خانه', 'المجموعات المخصصة بالرئيسية'];
T.cmp_ctabs = ['Custom sidebar tabs (+)', 'ساخت تب دلخواه زیر تنظیمات (+)', 'تبويبات مخصصة أسفل الإعدادات (+)'];
T.cmp_tools = ['All 7 Tools (Video, Music, Browser, Downloads, Weather, Monitor, Look)', 'همه ۷ ابزار (ویدئو، موزیک، مرورگر، دانلود، آب‌وهوا، مانیتور، ظاهر)', 'جميع الأدوات الـ 7 (الفيديو، الموسيقى، المتصفح، التنزيلات، الطقس، المراقب، المظهر)'];
T.cmp_backup = ['Backup, Restore & Import', 'پشتیبان‌گیری، بازیابی و وارد کردن', 'النسخ الاحتياطي والاستعادة والاستيراد'];
T.cmp_sync = ['Google Drive Sync', 'همگام‌سازی گوگل درایو', 'مزامنة Google Drive'];
T.cmp_unlim = ['Unlimited', 'نامحدود', 'غير محدود'];
T.cmp_locked = ['Locked', 'قفل', 'مقفل'];
T.cmp_unlocked = ['Full access', 'دسترسی کامل', 'وصول كامل'];
T.ct_add = ['New custom tab', 'ساخت تب دلخواه', 'تبويب مخصص جديد'];
T.ct_name = ['Tab name', 'نام تب', 'اسم التبويب'];
T.ct_icon = ['Icon', 'آیکن', 'الأيقونة'];
T.ct_rename = ['Rename tab', 'تغییر نام تب', 'إعادة تسمية التبويب'];
T.ct_del = ['Delete tab', 'حذف تب', 'حذف التبويب'];
T.ct_del_q = ['Delete this custom tab? (Files on disk stay safe.)', 'این تب سفارشی حذف شود؟ (فایل‌های اصلی روی هارد حذف نمی‌شوند.)', 'هل تريد حذف هذا التبويب المخصص؟ (تبقى ملفاتك آمنة.)'];
T.ct_empty = ['No apps added to this tab yet. Click “+ Add” or drop files here.', 'هنوز برنامه‌ای به این تب اضافه نشده. روی «+ افزودن» بزنید یا فایل را اینجا رها کنید.', 'لم تُضف تطبيقات لهذا التبويب بعد. اضغط «+ إضافة» أو أسقط الملفات هنا.'];
T.ct_pro_only = ['Creating custom tabs is a Pro feature. Upgrade to Pro to unlock unlimited custom tabs.', 'ساخت تب با نام دلخواه و برنامه‌های دلخواه مخصوص نسخهٔ پرو است. برای فعال‌سازی به پرو ارتقا دهید.', 'إنشاء التبويبات المخصصة ميزة Pro. قم بالترقية لفتح تبويبات مخصصة غير محدودة.'];
T.buy_tab_buy = ['Upgrade to Pro', 'خرید نسخهٔ پرو', 'شراء Pro'];
T.buy_tab_key = ['Have a key', 'کد لایسنس دارم', 'لديّ مفتاح'];
T.buy_months = ['{m} months', '{m} ماهه', '{m} أشهر'];
T.buy_month_1 = ['1 month', '۱ ماهه', 'شهر واحد'];
T.buy_toman = ['Toman', 'تومان', 'تومان'];
T.buy_email_lbl = ['Your email address', 'ایمیل شما', 'بريدك الإلكتروني'];
T.buy_email_ph = ['you@example.com', 'example@email.com', 'you@example.com'];
T.buy_subj_lbl = ['Subject (auto)', 'موضوع ایمیل (خودکار)', 'الموضوع (تلقائي)'];
T.buy_msg_lbl = ['Order message (pre-filled)', 'متن درخواست (از پیش آماده‌شده)', 'نص الطلب (معدّ مسبقاً)'];
T.buy_send_fa = ['Send purchase request', 'ارسال درخواست خرید', 'إرسال طلب الشراء'];
T.buy_fa_note = ['You can send 1 request every 24 hours. Your request is sent directly to the admin without exposing the admin address.', 'هر ۲۴ ساعت فقط ۱ بار می‌توانید درخواست ثبت کنید. درخواست مستقیماً و بدون نمایش ایمیل ادمین ارسال می‌شود.', 'يمكنك إرسال طلب واحد كل 24 ساعة.'];
T.buy_fa_ok = ['Purchase request sent! Please wait for activation details in your email. (1 request / 24h)', 'درخواست خرید شما با موفقیت ارسال شد! منتظر پاسخ در ایمیل خود باشید. (محدودیت: هر ۲۴ ساعت ۱ بار)', 'تم إرسال طلب الشراء بنجاح!'];
T.buy_usdt_note = ['Send exact USDT on TRON (TRC20) network only, then paste your transaction hash (TXID) to activate Pro instantly.', 'Send exact USDT on TRON (TRC20) network only, then paste your transaction hash (TXID) to activate Pro instantly.', 'أرسل مبلغ USDT بالضبط عبر شبكة TRON (TRC20) فقط، ثم الصق معرّف العملية (TXID) لتفعيل Pro فوراً.'];
T.buy_wallet_lbl = ['TRC20 USDT wallet address', 'آدرس کیف پول', 'عنوان محفظة USDT (TRC20)'];
T.buy_copy = ['Copy', 'کپی', 'نسخ'];
T.buy_copied = ['Copied!', 'کپی شد!', 'تم النسخ!'];
T.buy_txid_lbl = ['Transaction Hash (TXID)', 'TXID', 'معرّف العملية (TXID)'];
T.buy_txid_ph = ['64-character TRON transaction ID', '64-character TRON transaction ID', 'معرّف معاملة TRON مكون من 64 حرفاً'];
T.buy_email_opt = ['Email (optional, for record)', 'ایمیل (اختیاری)', 'البريد الإلكتروني (اختياري)'];
T.buy_verify_usdt = ['Verify payment & activate Pro instantly', 'تایید و فعال‌سازی', 'التحقق من الدفع وتفعيل Pro فوراً'];
T.buy_verifying = ['Verifying on TRON network…', 'در حال بررسی…', 'جارٍ التحقق على شبكة TRON…'];
T.buy_usdt_ok = ['Payment verified! Pro license activated automatically.', 'پرداخت تایید و پرو فعال شد.', 'تم التحقق من الدفع وتفعيل Pro تلقائياً!'];
T.buy_usdt_na = ['Automated USDT (TRC20) wallet is not configured yet in Admin Settings.', 'در حال حاضر کیف پول تنظیم نشده است.', 'لم يتم ضبط محفظة USDT (TRC20) في لوحة الإدارة بعد.'];
T.buy_disabled = ['Purchases are temporarily disabled by the admin. Please try again later.', 'خرید موقتاً توسط ادمین غیرفعال شده است. لطفاً بعداً تلاش کنید.', 'الشراء معطّل مؤقتاً من قبل المدير. حاول لاحقاً.'];
T.th_auto = ['Automatic (day/night)', 'خودکار (روز/شب)', 'تلقائي (نهار/ليل)'];
T.th_auto_from = ['Day starts at', 'شروع روز از', 'بداية النهار'];
T.th_auto_to = ['Night starts at', 'شروع شب از', 'بداية الليل'];
T.th_auto_loc = ['Use sunrise & sunset (saved location)', 'با طلوع و غروب خورشید (موقعیت ذخیره‌شده)', 'حسب شروق و غروب الشمس (الموقع المحفوظ)'];
T.th_loc_fail = ['Location unavailable; using the manual schedule.', 'موقعیت در دسترس نیست؛ زمان‌بندی دستی استفاده می‌شود.', 'الموقع غير متاح؛ سيتم استخدام الجدول اليدوي.'];
T.th_auto_note = ['Light during the selected interval; dark outside it. Location mode uses sunrise and sunset, falling back to these times.', 'در بازهٔ انتخابی روشن و خارج از آن تیره است. در حالت موقعیت از طلوع و غروب استفاده می‌شود؛ در صورت نبود موقعیت از ساعت‌های دستی استفاده می‌شود.', 'فاتح خلال الفترة المحددة وداكن خارجها. يستخدم الموقع وقت الشروق والغروب عند توفره.'];
T.cmp_trial = ['Trial', 'نسخه آزمایشی', 'تجريبي'];
T.hardlock_t = ['Internet connection required', 'اتصال به اینترنت لازم است', 'يلزم الاتصال بالإنترنت'];
T.hardlock_d = ['Your license must be verified online every 30 days. Connect to the internet and retry — otherwise the app stays locked.', 'هر ۳۰ روز یک‌بار باید لایسنس به‌صورت آنلاین تایید شود. به اینترنت وصل شوید و دوباره تلاش کنید — در غیر این صورت برنامه قفل می‌ماند.', 'يجب التحقق من الترخيص عبر الإنترنت كل 30 يوماً. اتصل بالإنترنت وأعد المحاولة — وإلا يبقى التطبيق مقفلًا.'];
T.hardlock_retry = ['Retry verification', 'تلاش مجدد', 'إعادة المحاولة'];
T.cal_view = ['Calendar', 'تقویم', 'التقويم'];
T.cal_show = ['Show', 'نمایش', 'عرض'];
T.kb_hint = ['Space: Play/Pause · F: Fullscreen · ←/→: 5s (Shift: 30s, Ctrl: 3m) · ↑/↓: Volume (Shift/Ctrl: bigger)', 'Space: پخش/توقف · F: تمام‌صفحه · ←/→: ۵ث (Shift: ۳۰ث، Ctrl: ۳د) · ↑/↓: صدا (Shift/Ctrl: بیشتر)', 'Space: تشغيل/إيقاف · F: ملء الشاشة · ←/→: 5ث (Shift: 30ث، Ctrl: 3د) · ↑/↓: الصوت'];
T.fr_title = ['Factory Reset (Wipe All App Data)', 'بازنشانی کارخانه‌ای (پاک‌سازی کامل داده‌ها)', 'إعادة ضبط المصنع (مسح جميع بيانات التطبيق)'];
T.fr_btn = ['Wipe all data & reset app', 'پاک کردن همهٔ اطلاعات و خام کردن برنامه', 'مسح جميع البيانات وإعادة تعيين التطبيق'];
T.fr_desc = ['Removes all saved folders, playlists, added apps, groups, lyrics, playback positions, browser history/cache, settings, and logs so the app starts completely fresh. Your real media files on disk are NEVER deleted.', 'تمام پوشه‌ها و لیست‌های پخش، برنامه‌های اضافه‌شده، گروه‌ها، لیریک‌ها، زمان پخش‌ها، تاریخچه و کش مرورگر، تنظیمات و لاگ‌ها پاک می‌شوند تا برنامه کاملاً خام شود. فایل‌های اصلی موزیک و فیلم شما روی هارد هرگز حذف نمی‌شوند.', 'يمسح جميع المجلدات وقوائم التشغيل والتطبيقات المضافة والمجموعات وكلمات الأغاني ومواضع التشغيل وسجل المتصفح والإعدادات ليبدأ التطبيق من الصفر تماماً. ملفاتك الحقيقية على القرص لن تُحذف أبداً.'];
T.fr_incl_lic = ['Also remove saved license key from this device', 'کلید لایسنس ذخیره‌شده روی این دستگاه هم حذف شود', 'إزالة مفتاح الترخيص المحفوظ من هذا الجهاز أيضاً'];
T.fr_confirm = ['All ESMAIRO Hub data will be permanently cleared. Continue?', 'تمام اطلاعات ESMAIRO Hub به‌طور کامل پاک شوند؟', 'سيتم مسح جميع بيانات ESMAIRO Hub نهائياً. هل تريد المتابعة؟'];
T.fr_done = ['All app data cleared — fresh start complete.', 'تمام اطلاعات پاک شد — برنامه به حالت خام برگشت.', 'تم مسح جميع البيانات — تمت إعادة التعيين بنجاح.'];
T.mp_expand_all = ['Expand all', 'باز کردن همه', 'توسيع الكل'];
T.mp_collapse_all = ['Collapse all', 'بستن همه', 'طي الكل'];
T.mp_search = ['Filter list…', 'فیلتر لیست…', 'تصفية القائمة…'];
T.mp_no_match = ['No matching items', 'موردی پیدا نشد', 'لا توجد نتائج'];
T.fx_toggle = ['Visual effect', 'افکت تصویری', 'التأثير المرئي'];
T.lyr_btn = ['Lyrics', 'متن آهنگ', 'كلمات الأغنية'];
T.lyr_title = ['Lyrics', 'متن آهنگ (لیریک)', 'كلمات الأغنية'];
T.lyr_add = ['Add / Edit lyrics', 'افزودن / ویرایش متن', 'إضافة / تعديل الكلمات'];
T.lyr_import = ['Import .lrc / .txt', 'وارد کردن فایل .lrc / .txt', 'استيراد .lrc / .txt'];
T.lyr_del = ['Delete lyrics', 'حذف متن', 'حذف الكلمات'];
T.lyr_empty = ['No lyrics added yet. Click “Add / Edit lyrics” or place a matching .lrc/.txt file next to the song.', 'هنوز متن آهنگی اضافه نشده. روی «افزودن / ویرایش متن» بزنید یا فایل هم‌نام .lrc/.txt کنار آهنگ بگذارید.', 'لم تُضف كلمات بعد. اضغط على «إضافة / تعديل الكلمات» أو ضع ملف .lrc/.txt بجانب الأغنية.'];
T.lyr_hint = ['Paste plain lyrics or synced LRC timestamps like [00:12.50] Line text', 'متن ساده یا متن زمان‌بندی‌شده LRC مانند [00:12.50] متن خط را وارد کنید', 'ألصق كلمات عادية أو متزامنة بصيغة LRC مثل [00:12.50] نص السطر'];
T.lyr_saved = ['Lyrics saved', 'متن آهنگ ذخیره شد', 'تم حفظ الكلمات'];
T.lyr_sidecar = ['Auto-loaded from folder', 'بارگذاری خودکار از پوشه', 'تم التحميل تلقائياً من المجلد'];
T.aud_btn = ['Audio track', 'صدا / دوبله', 'المسار الصوتي'];
T.aud_title = ['Audio track (Dub / Language)', 'انتخاب صدا / دوبله', 'المسار الصوتي (الدبلجة / اللغة)'];
T.aud_orig = ['Original (Default)', 'صدای اصلی (پیش‌فرض)', 'الأصلي (الافتراضي)'];
T.aud_load_ext = ['Load external audio file…', 'بارگذاری فایل صدای جداگانه…', 'تحميل ملف صوت خارجي…'];
T.aud_switching = ['Switching audio track…', 'در حال تغییر صدا / دوبله…', 'جارٍ تبديل المسار الصوتي…'];
T.aud_none = ['Only 1 audio track detected', 'فقط ۱ ترک صوتی در این ویدئو یافت شد', 'تم اكتشاف مسار صوتي واحد فقط'];
T.aud_noff = ['ffmpeg missing: embedded audio track switching unavailable', 'ffmpeg موجود نیست: تغییر صدای داخل ویدئو در دسترس نیست', 'ffmpeg غير موجود: تبديل الصوت المدمج غير متاح'];
T.aud_err = ['Could not switch audio track. Try opening with default player.', 'تغییر صدای این فایل ممکن نشد. با پلیر پیش‌فرض باز کنید.', 'تعذّر تبديل المسار الصوتي. جرّب المشغل الافتراضي.'];
T.aud_ext_loaded = ['External dub audio synced', 'فایل دوبلهٔ خارجی همگام شد', 'تمت مزامنة ملف الدبلجة الخارجي'];

const LI = { en: 0, fa: 1, ar: 2 };
const VIEWS = ['xl', 'l', 'm', 's', 'list', 'details'], SZ = { xl: 96, l: 64, m: 48, s: 28, list: 20, details: 20 };
const SORTS = ['custom', 'name', 'added', 'last', 'count'];

// Unified modern crisp SVG vector icon set (no emojis across shell / sidebar / tools / system)
const sIcon = (d, sz = 18, sw = 1.9, cls = '') => `<svg class="ui-svg ${cls}" viewBox="0 0 24 24" width="${sz}" height="${sz}" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const UI_ICO = {
  home: sIcon('<path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 001 1h4.5v-6h3v6H18a1 1 0 001-1V9.5"/>'),
  tools: sIcon('<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>'),
  settings: sIcon('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09a1.65 1.65 0 001.51-1 1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9c.26.6.77 1.02 1.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z"/>'),
  menu: sIcon('<path d="M4 6h16M4 12h16M4 18h16"/>'),
  lock: sIcon('<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 018 0v4"/>', 16),
  key: sIcon('<circle cx="8" cy="14" r="4"/><path d="M11 11l9-9M16 6l3 3M19 3l2 2"/>', 16),
  check: sIcon('<path d="M20 6L9 17l-5-5"/>', 16, 2.2),
  apps: sIcon('<rect x="3" y="3" width="7" height="7" rx="1.8"/><rect x="14" y="3" width="7" height="7" rx="1.8"/><rect x="3" y="14" width="7" height="7" rx="1.8"/><path d="M17.5 14v7M14 17.5h7"/>', 22),
  games: sIcon('<rect x="2" y="6" width="20" height="12" rx="5"/><path d="M6 12h4M8 10v4"/><circle cx="15.5" cy="11" r="1"/><circle cx="17.5" cy="13" r="1"/>', 22),
  folders: sIcon('<path d="M3 6a2 2 0 012-2h4l2 2h8a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V6z"/>', 22),
  favs: sIcon('<path d="M12 3l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.8l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 3z"/>', 22),
  video: sIcon('<rect x="2" y="5" width="15" height="14" rx="2.5"/><path d="M17 10l5-3v10l-5-3z"/>', 22),
  mail: sIcon('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>', 22),
  music: sIcon('<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>', 22),
  browser: sIcon('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18"/>', 22),
  downloads: sIcon('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', 22),
  weather: sIcon('<path d="M18 10h-1.26A8 8 0 109 20h9a5 5 0 000-10z"/>', 22),
  analysis: sIcon('<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>', 22),
  monitor: sIcon('<path d="M3 12h4l3-7 4 14 3-7h4"/>', 22),
  look: sIcon('<circle cx="12" cy="12" r="9"/><circle cx="9" cy="10" r="1.2"/><circle cx="13" cy="8" r="1.2"/><circle cx="16" cy="11" r="1.2"/><circle cx="10" cy="15" r="1.2"/>', 22),
  compass: sIcon('<circle cx="12" cy="12" r="9"/><path d="M14.8 9.2l-1.7 4.6-4.6 1.7 1.7-4.6z"/>', 22),
  qibla: sIcon('<path d="M4 21h16M6.5 21V9.5L12 5l5.5 4.5V21"/><rect x="10" y="12" width="4" height="4" rx=".5"/>', 22),
  pray: sIcon('<path d="M12 3c1.4 1.4 2 2.8 2 4.2a2 2 0 11-4 0C10 5.8 10.6 4.4 12 3z"/><path d="M5.5 21v-6.5a6.5 6.5 0 0113 0V21"/><path d="M3 21h18"/>', 22),
  folderSm: sIcon('<path d="M3 6a2 2 0 012-2h4l2 2h8a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V6z"/>', 16),
  expandAll: sIcon('<path d="M7 7l5-4 5 4M7 17l5 4 5-4M4 12h16"/>', 16),
  collapseAll: sIcon('<path d="M7 4l5 4 5-4M7 20l5-4 5 4M4 12h16"/>', 16),
  lyrics: sIcon('<path d="M4 6h16M4 11h12M4 16h8M17 14v5a2 2 0 11-2-2h2"/>', 18),
  audioTrack: sIcon('<path d="M12 2a3 3 0 00-3 3v7a3 3 0 006 0V5a3 3 0 00-3-3z"/><path d="M19 10v2a7 7 0 01-14 0v-2M12 19v3M8 22h8"/>', 18),
  trash: sIcon('<path d="M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6M10 11v6M14 11v6"/>', 16),
  sys_pc: sIcon('<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>', 24),
  sys_bin: sIcon('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13a2 2 0 002 2h6a2 2 0 002-2l1-13M9 7V4h6v3"/>', 24),
  sys_ctrl: sIcon('<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>', 24),
  sys_settings: sIcon('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09a1.65 1.65 0 001.51-1 1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33h.09a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82v.09a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z"/>', 24),
  sys_store: sIcon('<path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4zM3 6h18M16 10a4 4 0 01-8 0"/>', 24),
  sys_xbox: sIcon('<circle cx="12" cy="12" r="9"/><path d="M7.5 6.8c2.2 1.4 3.7 3.6 4.5 5.2.8-1.6 2.3-3.8 4.5-5.2M6.8 17.5c1.5-2.6 3.5-4.7 5.2-5.5 1.7.8 3.7 2.9 5.2 5.5"/>', 24),
  sys_explorer: sIcon('<path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><path d="M3 10h18"/>', 24),
  sys_taskmgr: sIcon('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M6 13h3l2-5 2.5 8L15 11l1.5 2H18"/>', 24),
  sys_term: sIcon('<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M7 9l3 3-3 3M13 15h4"/>', 24),
  sys_cmd: sIcon('<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M6 10l2.5 2L6 14M11 14h6"/>', 24),
  sys_ps: sIcon('<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M7 15l4-6M10 15l3.5-2.5L11 10M14 15h4"/>', 24),
  sys_wrench: sIcon('<path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/>', 24),
  sys_net: sIcon('<circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a13 13 0 010 18M12 3a13 13 0 000 18"/>', 24),
  esdoc: sIcon('<path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6M8 12h8M8 16h8M8 8h2"/>', 22),
  essheet: sIcon('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>', 22),
  esslide: sIcon('<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M12 17v4M8 21h8M7 9h6M7 13h10"/>', 22),
  esbase: sIcon('<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>', 22),
  eslink: sIcon('<rect x="2" y="4" width="13" height="10" rx="2"/><path d="M6 17h5M8.5 14v3"/><rect x="16" y="8" width="6" height="12" rx="1.5"/><path d="M19 17h.01M10 9l5 3"/>', 22),
  salavat: sIcon('<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2M12 2v2M12 20v2"/>', 22),
  quran: sIcon('<path d="M12 5c-2-2-5-2-9-2v15c4 0 7 0 9 2 2-2 5-2 9-2V3c-4 0-7 0-9 2zM12 5v15"/>', 22),
  supplications: sIcon('<path d="M12 3l2 4 4 .5-3 3 .8 4L12 12.7 8.2 14.5l.8-4-3-3L10 7zM5 18c2 2 4 3 7 3s5-1 7-3"/>', 22),
  fortune: sIcon('<path d="M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8z"/><path d="M19 16l.7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7z"/>', 22),
  esphone: '<img class="comms-art-icon" src="assets/comms-phone.png" alt="" aria-hidden="true">',
  essms: '<img class="comms-art-icon" src="assets/comms-sms.png" alt="" aria-hidden="true">',
  refresh: sIcon('<path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/>', 18),
  plus: sIcon('<path d="M12 5v14M5 12h14"/>', 20),
  calculator: sIcon('<rect x="4" y="2" width="16" height="20" rx="2"/><rect x="8" y="6" width="8" height="3" rx="0.5"/><path d="M8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01M16 17h.01"/>', 22),
  ruler: sIcon('<path d="M21 7L7 21a2 2 0 01-2.8 0L3 19.8a2 2 0 010-2.8L17 3a2 2 0 012.8 0L21 4.2a2 2 0 010 2.8z"/><path d="M14 6l2 2M11 9l2 2M8 12l2 2"/>', 22),
  binary: sIcon('<rect x="5" y="4" width="6" height="7" rx="1.5"/><path d="M16 4v7M14 11h4M5 13v7M13 13h6v7h-6z"/>', 22),
  percent: sIcon('<line x1="19" y1="5" x2="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>', 22),
  calendar: sIcon('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M8 14h.01M12 14h.01M16 14h.01"/>', 22),
  clock: sIcon('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 22),
  timer: sIcon('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M9 2h6M12 2v3"/>', 22),
  note: sIcon('<path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>', 22),
  checklist: sIcon('<path d="M9 6h11M9 12h11M9 18h11M4 6l1.2 1.2L7 5M4 12l1.2 1.2L7 11M4 18l1.2 1.2L7 17"/>', 22),
  clipboard: sIcon('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 2h6v4H9zM9 11h6M9 15h4"/>', 22),
  textTool: sIcon('<path d="M4 7V4h16v3M9 20h6M12 4v16"/>', 22),
  braces: sIcon('<path d="M8 3H7a2 2 0 00-2 2v5a2 2 0 01-2 2 2 2 0 012 2v5c0 1.1.9 2 2 2h1M16 3h1a2 2 0 012 2v5a2 2 0 002 2 2 2 0 00-2 2v5a2 2 0 01-2 2h-1"/>', 22),
  regex: sIcon('<path d="M17 3v10M12.67 5.5l8.66 5M12.67 10.5l8.66-5M9 17a2 2 0 00-2-2H5a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2v-2z"/>', 22),
  hash: sIcon('<path d="M4 9h16M4 15h16M10 3L8 21M16 3l-2 18"/>', 22),
  shield: sIcon('<path d="M12 2l8 4v6c0 5-3.4 9.7-8 10-4.6-.3-8-5-8-10V6l8-4z"/><path d="M9 12l2 2 4-4"/>', 22),
  palette: sIcon('<path d="M12 2a10 10 0 100 20c1.4 0 2-1 2-2 0-.6-.2-1-.5-1.4-.3-.4-.5-.8-.5-1.4 0-1.1.9-2 2-2h2a5 5 0 005-5c0-4.4-4.5-8-10-8z"/><circle cx="7.5" cy="11.5" r="1"/><circle cx="10" cy="7.5" r="1"/><circle cx="14.5" cy="7.5" r="1"/>', 22),
  qr: sIcon('<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM18 18h3v3h-3zM18 14h3M14 18v3"/>', 22),
  imageTool: sIcon('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>', 22),
  markdown: sIcon('<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 15V9l3 3 3-3v6M16 12v3m0 0l-2-2m2 2l2-2"/>', 22),
  wifi: sIcon('<path d="M5 12.5a11 11 0 0114 0M8.5 16a6 6 0 017 0M12 20h.01M2 9a16 16 0 0120 0"/>', 22),
  diskScan: sIcon('<circle cx="12" cy="12" r="9"/><path d="M12 12l4-4"/><circle cx="12" cy="12" r="2"/>', 22),
  bell: sIcon('<path d="M18 8a6 6 0 00-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0"/>', 22),
  heart: sIcon('<path d="M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 00-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 000-7.8z"/>', 22),
  grid: sIcon('<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>', 22),
  gamepad: sIcon('<rect x="2" y="6" width="20" height="12" rx="4"/><path d="M6 12h4M8 10v4M15 11h.01M18 13h.01"/>', 22),
};
const uiEl = (key, cls = '') => h('span', { class: 'ui-ic ' + cls, html: UI_ICO[key] || '' });

// New tool translations & categories
T.library = ['My Library', 'کتابخانه من', 'مكتبتي'];
T.s_games = ['My Games', 'بازی‌های من', 'ألعابي'];
T.mail = ['Mail accounts', 'حساب‌های ایمیل', 'حسابات البريد'];
T.explorer = ['File Manager', 'مدیریت فایل', 'مدير الملفات'];
T.alarms = ['Alarms & Reminders', 'هشدار و یادآور', 'المنبهات والتذكيرات'];
T.loan = ['Loan / EMI Calc', 'محاسبه وام و قسط', 'حاسبة القروض'];
T.bmi = ['BMI & Calories', 'BMI و کالری', 'مؤشر الكتلة والسعرات'];
T.uuid = ['UUID & NanoID', 'تولید UUID و NanoID', 'مولد UUID و NanoID'];
T.textops = ['Text Transform', 'ویرایش و مرتب‌سازی متن', 'تحويل وفرز النصوص'];
T.gradient = ['CSS Gradient', 'گرادینت CSS', 'تدرجات CSS'];
T.csv = ['CSV Table Viewer', 'نمایشگر جدول CSV', 'عارض جداول CSV'];
T.cron = ['Cron Inspector', 'مفسر Cron', 'محلل Cron'];
T.imgcomp = ['Image Compressor', 'فشرده‌ساز تصویر', 'ضغط الصور'];
T.esdoc = ['ESMAIRO Docs', 'اسناد ESMAIRO', 'مستندات ESMAIRO'];
T.essheet = ['ESMAIRO Sheets', 'کاربرگ ESMAIRO', 'جداول ESMAIRO'];
T.esslide = ['ESMAIRO Slides', 'ارائه ESMAIRO', 'عروض ESMAIRO'];
T.esbase = ['ESMAIRO VaultDB', 'پایگاه‌داده ESMAIRO', 'قواعد بيانات ESMAIRO'];
T.eslink = ['ESMAIRO Link', 'لینک ESMAIRO (کنترل از راه دور)', 'رابط ESMAIRO (تحكم عن بُعد)'];
T.salavat = ['Salawat Counter', 'صلوات‌شمار', 'عداد الصلاة على النبي'];
T.quran = ['Quran', 'قرآن کریم', 'القرآن الكريم'];
T.supplications = ['Supplications', 'دعا و مناجات', 'الأدعية والمناجاة'];
T.fortune = ['Fortune & Reflection', 'فال و نیت', 'التأمل والفأل'];
T.esphone = ['ESMAIRO Phone', 'تماس ESMAIRO', 'هاتف ESMAIRO'];
T.essms = ['Smart SMS', 'پیامک هوشمند ESMAIRO', 'رسائل ESMAIRO الذكية'];
T.free_badge = ['FREE', 'رایگان', 'مجاني'];
T.exit_back_hint = ['Press back again to exit', 'برای خروج دوباره بازگشت را بزنید', 'اضغط رجوع مرة أخرى للخروج'];
T.playing_native = ['Playing in built-in LibVLC player', 'در حال پخش با پخش‌کننده داخلی همه‌کاره', 'جارٍ التشغيل داخل المشغل المدمج'];
T.overall_temp = ['Overall Temp', 'دمای کلی سیستم', 'الحرارة الكلية'];
T.batt_lbl = ['Battery', 'باتری', 'البطارية'];
T.wp_title = ['Launcher Background (Zero-CPU CSS)', 'پس‌زمینه لانچر (کم‌مصرف)', 'خلفية المشغل (خفيفة)'];
T.l_bg_open = ['Open background studio', 'باز کردن استودیوی پس‌زمینه', 'فتح استوديو الخلفية'];
T.w_ncity = ['No results — check the spelling or try another city name', 'نتیجه‌ای پیدا نشد — املای نام را بررسی کنید یا نام شهر دیگری بنویسید', 'لا توجد نتائج — تحقق من الإملاء أو جرّب اسم مدينة أخرى'];
T.wp_aurora = ['Sapphire Aurora', 'شفق یاقوتی', 'شفق الياقوت'];
T.wp_obsidian = ['OLED Obsidian', 'مشکی OLED کم‌مصرف', 'أسود OLED'];
T.wp_nebula = ['Cosmic Nebula', 'سحابی کیهانی', 'سديم كوني'];
T.wp_emerald = ['Emerald Carbon', 'زمرد کربن', 'زمردي كربوني'];
T.wp_solar = ['Warm Dusk', 'غروب گرم', 'غروب دافئ'];
T.wp_frost = ['Daylight Frost', 'یخی روشن', 'جليدي نهاري'];
T.lm_title = ['Launcher Mode', 'حالت لانچر سیستم', 'وضع المشغل'];
T.lm_app = ['Normal App', 'برنامه معمولی', 'تطبيق عادي'];
T.lm_app_d = ['Open only when you launch it. Windows Explorer stays unchanged.', 'هر وقت خواستید باز کنید؛ دسکتاپ اصلی ویندوز دست‌نخورده می‌ماند.', 'يعمل فقط عند فتحه دون تغيير واجهة ويندوز.'];
T.lm_auto = ['Startup Launcher', 'لانچر هنگام شروع', 'مشغل عند بدء التشغيل'];
T.lm_auto_d = ['Starts automatically when Windows opens. Explorer taskbar stays available.', 'با روشن شدن سیستم خودکار اجرا می‌شود؛ تسک‌بار ویندوز هم در دسترس است.', 'يعمل تلقائياً عند تشغيل النظام مع بقاء شريط المهام.'];
T.lm_shell = ['Replace Windows Shell', 'جایگزین لانچر ویندوز', 'استبدال واجهة ويندوز'];
T.lm_shell_d = ['Sets HKCU Winlogon Shell (per-user, no admin). Reversible in 1 click.', 'جایگزینی Explorer با ESMAIRO Hub برای همین کاربر (بدون نیاز به ادمین، قابل برگشت با یک کلیک).', 'استبدال Explorer لهذا المستخدم فقط مع إمكانية الاستعادة بنقرة.'];
T.lm_open_exp = ['Open Explorer', 'باز کردن دسکتاپ ویندوز', 'فتح Explorer'];
T.lm_and_home = ['Set as Phone Home Launcher', 'تنظیم به عنوان لانچر اصلی گوشی', 'تعيين كمشغل رئيسي للهاتف'];
T.lm_and_active = ['Active as Default Home Launcher', 'به‌عنوان لانچر اصلی گوشی فعال است', 'نشط كمشغل رئيسي للهاتف'];
T.lm_and_desc = ['Pick ESMAIRO Hub in Android Home settings to replace your phone launcher with ultra-low RAM/battery usage.', 'در تنظیمات Home اندروید، ESMAIRO Hub را انتخاب کنید تا جایگزین لانچر اصلی با مصرف بسیار پایین شود.', 'اختر ESMAIRO Hub في إعدادات الشاشة الرئيسية كمشغل خفيف للهاتف.'];
T.lm_gest_oem = ['Note: Xiaomi/POCO (HyperOS/MIUI), Realme & ColorOS disable system full-screen gestures for all 3rd-party HOME launchers at the OS level. Enable built-in ESMAIRO gestures below, OR keep your phone\'s stock launcher to retain OS gestures.', 'نکته مهم (شیائومی/پوکو HyperOS و MIUI، ریلمی و ColorOS): خود سیستم‌عامل اندروید در این گوشی‌ها ژست‌های حرکتی سیستم را برای همه لانچرهای متفرقه غیرفعال می‌کند. می‌توانید ژست‌های داخلی ESMAIRO Hub زیر را روشن کنید یا برای حفظ ژست‌های سیستم، لانچر اصلی گوشی را برگردانید.', 'ملاحظة: تقوم واجهات HyperOS/MIUI وColorOS بتعطيل إيماءات النظام لجميع المشغلات الخارجية. فعّل إيماءات ESMAIRO المدمجة أدناه أو أعد المشغل الافتراضي.'];
T.lm_gest_inapp = ['In-app Launcher Gestures (Swipe Up: Home/Tools, Edge: Back, Down: Shade)', 'ژست‌های حرکتی داخلی (بالا: خانه/ابزارها، لبه: بازگشت، پایین: اعلانات)', 'إيماءات المشغل الداخلية (أعلى: الرئيسية/الأدوات، الحافة: رجوع، أسفل: الإشعارات)'];
T.lm_nav_settings = ['System Navigation Settings', 'تنظیمات ناوبری گوشی', 'إعدادات التنقل في النظام'];
T.lm_switch_back = ['Change / Restore Phone Launcher', 'تغییر / بازگشت به لانچر گوشی', 'تغيير / استعادة مشغل الهاتف'];
T.lm_shell_confirm = ['Replace your Windows Shell (Explorer) with ESMAIRO Hub on next sign-in? You can restore Explorer anytime from Settings or press Open Explorer.', 'آیا می‌خواهید ESMAIRO Hub جایگزین لانچر اصلی ویندوز (Explorer) در ورود بعدی شود؟ هر زمان با یک کلیک از تنظیمات قابل برگشت است.', 'هل تريد استبدال واجهة ويندوز في تسجيل الدخول القادم؟ يمكنك الاستعادة بأي وقت.'];
T.lm_saved = ['Launcher mode updated ✓', 'حالت لانچر ذخیره شد ✓', 'تم تحديث وضع المشغل ✓'];
T.lm_relogin = ['Sign out and sign back in to apply Windows Shell change.', 'برای اعمال جایگزینی Shell یک‌بار Sign out و دوباره وارد شوید.', 'سجّل الخروج ثم ادخل لتطبيق التغيير.'];
T.lh_greet_m = ['Good morning', 'صبح بخیر', 'صباح الخير'];
T.lh_greet_a = ['Good afternoon', 'عصر بخیر', 'مساء الخير'];
T.lh_greet_e = ['Good evening', 'شب بخیر', 'مساء النور'];
T.lh_sub = ['Ultra-light Command Launcher · zero background bloat', 'لانچر فوق‌کم‌مصرف و یکپارچه · بدون مصرف اضافی رم و باتری', 'مشغل فائق الخفة · بدون استهلاك زائد للموارد'];
T.lm_wp_cycle = ['Wallpaper', 'پس‌زمینه', 'الخلفية'];
T.l_bottom = ['Bottom bar', 'نوار افقی پایین', 'شريط سفلي'];
T.sys_and_settings = ['Phone Settings', 'تنظیمات گوشی', 'إعدادات الهاتف'];
T.sys_and_wifi = ['Wi-Fi', 'وای‌فای', 'واي فاي'];
T.sys_and_bt = ['Bluetooth', 'بلوتوث', 'بلوتوث'];
T.sys_and_net = ['Hotspot & Network', 'هات‌اسپات و شبکه', 'نقطة الاتصال والشبكة'];
T.sys_and_display = ['Display', 'صفحه‌نمایش', 'الشاشة'];
T.sys_and_sound = ['Sound', 'صدا و ویبره', 'الصوت'];
T.sys_and_battery = ['Battery', 'باتری', 'البطارية'];
T.sys_and_storage = ['Storage', 'حافظه', 'التخزين'];
T.sys_and_apps = ['Apps', 'برنامه‌ها', 'التطبيقات'];
T.sys_and_files = ['Downloads', 'دانلودها', 'التنزيلات'];
T.sys_and_date = ['Date & Time', 'تاریخ و ساعت', 'التاريخ والوقت'];
T.br_prof_add = ['Add Account', 'افزودن اکانت', 'إضافة حساب'];
T.br_prof_name = ['Account / Profile name (e.g. Work, Google 2)', 'نام اکانت / پروفایل (مثلاً کاری یا گوگل ۲)', 'اسم الحساب / الملف الشخصي'];
T.br_prof_del = ['Delete profile', 'حذف پروفایل', 'حذف الملف'];
T.br_android_note = ['Android WebView shares one sign-in session. Add and switch accounts on the provider’s account page; profile names here do not create separate sessions.', 'در اندروید حساب‌ها یک نشست مشترک دارند؛ افزودن و تعویض حساب را در صفحه خود سرویس انجام دهید. نام پروفایل نشست جداگانه نمی‌سازد.', 'افتح الرابط بحساب Google المحدد أو في متصفح الهاتف:'];
T.br_open_chrome = ['Open in Browser', 'باز کردن در مرورگر', 'فتح في المتصفح'];
T.open_phone_player = ['Open in Phone Player', 'پخش در پلیر گوشی', 'فتح في مشغل الهاتف'];
T.cal_sys = ['Calendar System', 'تقویم برنامه', 'نظام التقويم'];
T.cal_auto = ['Auto (Follow language)', 'خودکار (هماهنگ با زبان)', 'تلقائي (حسب اللغة)'];
T.cal_greg = ['Gregorian (میلادی)', 'میلادی (Gregorian)', 'ميلادي (Gregorian)'];
T.cal_persian = ['Solar Hijri (شمسی)', 'هجری شمسی (Jalali)', 'شمسي (جلالي)'];
T.cal_hijri = ['Lunar Hijri (قمری)', 'هجری قمری (Hijri)', 'هجري قمري'];
T.mp_refresh = ['Refresh folders', 'بروزرسانی پوشه‌ها', 'تحديث المجلدات'];
T.dm_cat_video = ['Videos', 'ویدیوها', 'الفيديو'];
T.dm_cat_music = ['Music', 'موسیقی', 'الموسيقى'];
T.dm_cat_arch = ['Archives', 'فایل‌های فشرده', 'الأرشيف'];
T.dm_cat_docs = ['Documents', 'اسناد', 'المستندات'];
T.dm_cat_prog = ['Programs', 'برنامه‌ها', 'البرامج'];
T.wx_hdr_on = ['Show in header', 'نمایش در هدر', 'إظهار في الرأس'];
T.wx_hdr_off = ['Hide from header', 'حذف از هدر', 'إخفاء من الرأس'];
T.alm_dismiss = ['Dismiss', 'رد کردن / خاموش', 'إغلاق'];
T.alm_snooze = ['Snooze 5 min', 'تعویق ۵ دقیقه‌ای', 'غفوة 5 د'];
T.sec_desc_home = ['Launch apps, organize custom groups, and drag widgets freely.', 'اجرای سریع برنامه‌ها، مدیریت گروه‌ها و جابه‌جایی ویجت‌ها.', 'شغّل التطبيقات ونظّم المجموعات بسهولة.'];
T.sec_desc_settings = ['Manage license, language, performance, header options, and backup.', 'مدیریت لایسنس، زبان، صرفه‌جویی سخت‌افزار، تنظیمات هدر و ریست.', 'إدارة الترخيص واللغة والأداء والنسخ الاحتياطي.'];
T.sec_desc_browser = ['Fast tabbed browser with ad-blocker, vertical tabs, tab sleep, split view & built-in file explorer.', 'مرورگر سریع با مسدودساز تبلیغ، خواباندن تب‌های بیکار، نمای دوتایی و فایل منیجر داخلی.', 'متصفح سريع مع حاجب إعلانات وعرض مزدوج وإسبات التبويبات.'];
T.sec_desc_dm = ['Multi-connection resumable download manager with speed graph, priority queue, SHA-256 verifier & night schedule.', 'دانلود منیجر چندکاناله با نمودار زنده سرعت، اولویت صف، بررسی SHA-256 و زمان‌بندی شبانه.', 'مدير تنزيلات متعدد الاتصالات مع جدول ليلي وفحص SHA-256.'];
T.sec_desc_weather = ['Live multi-model forecast, air quality, radar maps & optional compact header widget.', 'پیش‌بینی زنده چندمدله، کیفیت هوا، رادار و نمایش اختیاری در نوار بالای برنامه.', 'توقعات طقس مباشرة وخرائط رادار وخيار إظهار في الشريط العلوي.'];
T.sec_desc_video = ['Hardware-accelerated player with multi-audio switcher, dub track, 12-color folders & optional subtitles.', 'پخش‌کننده ویدیو با تغییر صدای داخلی/دوبله، رنگ‌بندی ۱۲ سطحی پوشه‌ها و زیرنویس اختیاری.', 'مشغل فيديو سريع مع تبديل الصوت والترجمة الاختيارية.'];
T.sec_desc_music = ['Audio player with lyrics editor, 1,299 visual scenes & 12-color nested folder playlists.', 'پخش‌کننده موسیقی با ویرایشگر متن ترانه، ۱۲۹۹ افکت تصویری و پوشه‌بندی ۱۲ رنگ.', 'مشغل موسيقى مع كلمات الأغاني و1299 مؤثراً بصرياً.'];
T.fx_cat_all = ['All', 'همه', 'الكل'];
T.fx_cat_classic = ['Classic (23)', 'کلاسیک (۲۳)', 'كلاسيكي (23)'];
T.fx_cat_art = ['Artistic (37)', 'هنری (۳۷)', 'فني (37)'];
T.fx_cat_3d = ['3D (8)', 'سه‌بعدی (۸)', 'ثلاثي الأبعاد (8)'];
T.auto_next = ['Auto Next', 'پخش خودکار بعدی', 'تشغيل التالي تلقائياً'];
T.lic_reclaim = ['Transfer license to this device', 'انتقال لایسنس به این دستگاه', 'نقل الترخيص إلى هذا الجهاز'];
T.fav_added = ['Added to Favorites', 'به علاقه‌مندی‌ها اضافه شد', 'تمت الإضافة إلى المفضلة'];
T.fav_removed = ['Removed from Favorites', 'از علاقه‌مندی‌ها حذف شد', 'تمت الإزالة من المفضلة'];
T.audio_compat = ['Playing via built-in decoder…', 'در حال پخش با رمزگشای داخلی…', 'جارٍ التشغيل عبر مفكك الترميز المدمج…'];
T.calc = ['Calculator', 'ماشین‌حساب علمی', 'آلة حاسبة علمية'];
T.units = ['Unit Converter', 'تبدیل واحدها', 'محوّل الوحدات'];
T.base = ['Base Converter', 'تبدیل مبنای عدد', 'محوّل الأنظمة'];
T.fin = ['Finance & Loan', 'درصد، وام و تخفیف', 'القرض والخصم'];
T.calendar = ['Date Converter', 'تبدیل تاریخ شمسی', 'محوّل التاريخ'];
T.clock = ['World Clock', 'ساعت جهانی', 'الساعة العالمية'];
T.timer = ['Timer & Pomodoro', 'تایمر و پومودورو', 'المؤقت وبومودورو'];
T.notes = ['Quick Notes', 'یادداشت‌های سریع', 'ملاحظات سريعة'];
T.todo = ['To-Do List', 'لیست کارها', 'قائمة المهام'];
T.clip = ['Clipboard History', 'تاریخچه کلیپ‌بورد', 'سجل الحافظة'];
T.text = ['Text Lab', 'جعبه ابزار متن', 'مختبر النصوص'];
T.json = ['JSON & Diff', 'مرتب‌سازی JSON', 'تنسيق JSON'];
T.regex = ['Regex Tester', 'تست Regex', 'مختبر Regex'];
T.hash = ['Hash & JWT', 'هش و Base64 / JWT', 'التجزئة و JWT'];
T.pass = ['Password & UUID', 'ساخت رمز و UUID', 'كلمة مرور و UUID'];
T.color = ['Color Studio', 'استودیو رنگ', 'استوديو الألوان'];
T.qr = ['QR Generator', 'ساخت کیوآرکد', 'مولّد QR'];
T.imgtool = ['Image Tool', 'فشرده‌ساز تصویر', 'ضاغط الصور'];
T.md = ['Markdown Studio', 'ویرایشگر Markdown', 'محرر Markdown'];
T.net = ['Network & Ping', 'شبکه و پینگ', 'الشبكة والبنغ'];
T.screen = ['Screen & Bitrate', 'نسبت تصویر و حجم', 'الشاشة ومعدل البت'];
T.disk = ['Large & Dupes', 'فایل‌های حجیم و تکراری', 'الملفات الكبيرة والمكررة'];
T.tcat_all = ['All', 'همه', 'الكل'];
T.tcat_media = ['Media', 'رسانه', 'الوسائط'];
T.tcat_web = ['Web & Downloads', 'وب و دانلود', 'الويب والتنزيل'];
T.tcat_prod = ['Productivity', 'بهره‌وری', 'الإنتاجية'];
T.tcat_dev = ['Text & Dev', 'متن و برنامه‌نویسی', 'النص والبرمجة'];
T.tcat_math = ['Math & Date', 'ریاضی و تاریخ', 'الرياضيات والتاريخ'];
T.tcat_sec = ['Security', 'امنیت', 'الأمان'];
T.tcat_sys = ['System & Files', 'سیستم و فایل', 'النظام والملفات'];
T.ct_tools = ['Tools in this tab', 'ابزارهای این تب', 'الأدوات في التبويب'];
T.ct_edit = ['Edit tab', 'ویرایش تب', 'تعديل التبويب'];
T.ct_move_up = ['Move tab up', 'انتقال تب به بالا', 'تحريك لأعلى'];
T.ct_move_down = ['Move tab down', 'انتقال تب به پایین', 'تحريك لأسفل'];
T.br_hibernate = ['Sleep idle tabs', 'خواباندن تب‌های بیکار', 'إسبات التبويبات الخاملة'];
T.br_switcher = ['Search tabs', 'جستجو در تب‌ها', 'البحث في التبويبات'];
T.br_clear_site = ['Clear browser cache', 'پاک‌سازی کش مرورگر', 'مسح ذاكرة المتصفح'];
T.br_allow_site = ['Allow ads on this site', 'اجازه نمایش در این سایت', 'السماح لهذا الموقع'];
T.dm_hash = ['Verify SHA-256', 'بررسی SHA-256', 'تحقق SHA-256'];
T.dm_export = ['Export queue', 'خروجی لیست دانلود', 'تصدير القائمة'];
T.dm_end = ['End time', 'ساعت پایان', 'وقت الانتهاء'];
T.dm_autopause = ['Pause automatically at end time', 'توقف خودکار در ساعت پایان', 'إيقاف تلقائي عند الانتهاء'];
T.dm_onfinish = ['When finished', 'پس از اتمام صف', 'عند الانتهاء'];
T.dm_days = ['Active days', 'روزهای فعال', 'الأيام النشطة'];
T.dm_search = ['Search downloads…', 'جستجو در دانلودها…', 'بحث في التنزيلات…'];
T.dm_prio = ['Priority ↑', 'اولویت ↑', 'أولوية ↑'];

// 12 crisp distinct colors for nested media folder depth levels
const FOLDER_PALETTE = [
  '#38bdf8', '#34d399', '#a78bfa', '#fbbf24', '#fb7185', '#60a5fa',
  '#a3e635', '#fb923c', '#e879f9', '#2dd4bf', '#818cf8', '#facc15'
];

const CT_ICONS = ['folderSm', 'apps', 'favs', 'tools', 'video', 'music', 'browser', 'esdoc', 'essheet', 'esslide', 'esbase', 'eslink', 'calculator', 'note', 'checklist', 'shield', 'palette', 'qr', 'wifi', 'calendar', 'bell'];
T.player = ['Player', 'پخش‌کننده', 'المشغّل'];
const CORE_TOOLS = [
  ['esphone', 'esphone', 'sys'], ['essms', 'essms', 'sys'],
  ['video', 'video', 'media'], ['browser', 'browser', 'web'],
  ['downloads', 'downloads', 'web'], ['mail', 'mail', 'web'], ['explorer', 'folderSm', 'sys'], ['weather', 'weather', 'sys'],
  ['esdoc', 'esdoc', 'prod'], ['essheet', 'essheet', 'prod'], ['esslide', 'esslide', 'prod'], ['esbase', 'esbase', 'prod'],
  ['eslink', 'eslink', 'sys'],
  ['monitor', 'monitor', 'sys'], ['look', 'look', 'sys'],
  ['compass', 'compass', 'sys'], ['qibla', 'qibla', 'sys'], ['pray', 'pray', 'sys']
];
// Phone and SMS remain accessible: Android may use them as default system apps.
const FREE_TOOL_KEYS = new Set(['esphone', 'essms']);
const OFFICE_KEYS = new Set(['esdoc', 'essheet', 'esslide', 'esbase']);
const NATIVE_VIDEO_RE = /\.(mkv|ts|m2ts|mts|avi|flv|wmv|vob|asf|rmvb|divx|f4v)(\?|&|$)/i;
const mediaTitleOf = p => {
  const s = String(p || '');
  try {
    if (s.includes('__esmairo_uri?')) {
      const nm = new URL(s).searchParams.get('name');
      if (nm) return nm;
    }
  } catch {}
  return s.split(/[\\/]/).pop() || 'ESMAIRO Player';
};
const NAV_HIST = [];
let _lastTab = 'home', _backExitTs = 0;
const TOOLS_ITEMS = [...CORE_TOOLS, ...((window.ESMAIRO_TOOLS && window.ESMAIRO_TOOLS.META) || []).filter(x => !CORE_TOOLS.some(core => core[0] === x[0]))];
// Keep the legacy music route available for old shortcuts while exposing one player.
const TOOL_KEYS = new Set([...TOOLS_ITEMS.map(x => x[0]), 'music']);
const EXTRA_TOOL_KEYS = new Set(((window.ESMAIRO_TOOLS && window.ESMAIRO_TOOLS.META) || []).map(x => x[0]));
const TOOL_CATS = ['all', 'prod', 'media', 'web', 'dev', 'math', 'sec', 'sys'];
let toolCat = 'all', toolQ = '', ctSubTool = null;
function activeToolKey() {
  if (ctSubTool && tab === ctSubTool.ctId && TOOL_KEYS.has(ctSubTool.tool)) return ctSubTool.tool;
  return tab;
}

const IS_ANDROID = !!(window.EsmairoAndroidHub || (typeof document !== 'undefined' && document.documentElement && document.documentElement.classList && document.documentElement.classList.contains('is-android')));
T.ping = ['Ping', 'پینگ', 'بنج'];
T.m_np = ['Now playing', 'در حال پخش', 'قيد التشغيل'];
if (IS_ANDROID) {
  // Phones never show Windows wording anywhere in the UI
  T.s_system = ['System Apps', 'برنامه‌های سیستمی', 'تطبيقات النظام'];
  T.s_popular = ['Popular Apps', 'برنامه‌های محبوب', 'تطبيقات شائعة'];
  T.sys_only = ['This section is only for device system apps', 'این بخش فقط برای برنامه‌های سیستمی گوشی است', 'هذا القسم لتطبيقات النظام في الجهاز فقط'];
  T.w_allow = ['Allow (device location)', 'اجازه (موقعیت دستگاه)', 'السماح (موقع الجهاز)'];
  T.w_fail = ['Device location is off or unavailable.', 'موقعیت دستگاه خاموش یا در دسترس نیست.', 'موقع الجهاز متوقف أو غير متاح.'];
  T.clocknote = ['The clock follows the device clock. Language only changes the calendar and numerals.', 'ساعت از ساعت دستگاه پیروی می‌کند. زبان فقط تقویم و ارقام را تغییر می‌دهد.', 'الساعة تتبع ساعة الجهاز. اللغة تغيّر التقويم والأرقام فقط.'];
  T.clocknote2 = ['By default the clock shows the time of the selected language country (Persian: Tehran, English: London, Arabic: Riyadh). Device time is never changed.', 'به‌طور پیش‌فرض ساعت زمان کشور مربوط به زبان را نشان می‌دهد (فارسی: تهران، انگلیسی: لندن، عربی: ریاض). ساعت دستگاه هرگز تغییر نمی‌کند.', 'افتراضياً تعرض الساعة وقت البلد المختار (فارسية: طهران، الإنجليزية: لندن، العربية: الرياض). وقت الجهاز لا يتغيّر أبداً.'];
  T.tzlocal = ['Use the device local timezone instead', 'به‌جای آن از منطقه زمانی دستگاه استفاده شود', 'استخدام المنطقة الزمنية للجهاز بدلاً من ذلك'];
  T.ex_win = ['Open in Files app', 'باز کردن در فایل‌های گوشی', 'فتح في تطبيق الملفات'];
}
const PROF_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4', '#f43f5e', '#84cc16', '#f97316', '#14b8a6'];
const DEF = () => ({
  v: 1, items: [], customTabs: [], cols: 3, widths: [1, 1, 1], tv: {}, media: { pos: {}, video: { list: [], folders: [], i: -1 }, music: { list: [], folders: [], i: -1 } },
  look: { scheme: 'default', wp: 'signature', custom: [], layout: { nav: IS_ANDROID ? 'bottom' : 'side', den: 'cozy', radius: 14, glass: 55, font: 100 } },
  pray: { lat: 0, lon: 0, name: '', tz: '', method: 'tehran', asr: 1, hdr: false },
  b: { dial: null, engine: 'google', bm: [], hist: [], adblock: true, dark: false, vt: false, panel: null, dl: [], sess: [], profiles: [{ id: 'default', name: 'Personal', color: '#3b82f6' }], activeProf: 'default' }, weather: { loc: null, saved: [], cache: null, model: 'best' },
  widgets: [
    { id: 'system', kind: 'system', col: 0, view: 's', sort: 'custom', h: 0 },
    { id: 'popular', kind: 'popular', col: 0, view: 's', sort: 'custom', h: 0 },
    { id: 'frequent', kind: 'frequent', col: 1, view: 's', sort: 'custom', h: 0 },
    { id: 'web', kind: 'web', col: 1, view: 's', sort: 'custom', h: 0 },
    { id: 'favorites', kind: 'favorites', col: 1, view: 's', sort: 'custom', h: 0 },
    { id: 'games', kind: 'games', col: 2, view: 's', sort: 'custom', h: 0 }
  ],
  s: { lang: 'fa', cal: 'auto', theme: 'system', themeAuto: { from: '07:00', to: '19:00', useLoc: false }, tray: true, autostart: false, interval: 30, sensors: { cpu: 1, gpu: IS_ANDROID ? 0 : 1, ram: 1, disk: 1, net: 1 }, tf: 'C', dupes: true, sort: 'custom', view: 's', tzl: { fa: 'Asia/Tehran', en: 'Europe/London', ar: 'Asia/Riyadh' }, local: true, sb: true, fx: -1, autoNext: true, webOpen: 'builtin', pcIn: 'workspace', eco: 'auto', mstyle: 'ring', navOrder: ['home', 'tools', 'settings'], wxInHeader: false }
});
const DEFAULT_PRICING = {
  plans: [1, 3, 6, 9, 12],
  toman: { '1': 150000, '3': 390000, '6': 690000, '9': 950000, '12': 1190000 },
  usdt: { '1': 5, '3': 12, '6': 21, '9': 29, '12': 36 },
  usdtTrc20Wallet: '',
  network: 'TRC20',
  emailOrdersEnabled: true,
  usdtAutoEnabled: false,
  purchasesEnabled: true,
  trialMode: false,
  trialDays: 3,
};
const LICENSE_META_URL = 'https://esmairo-hub-license.pocof5-2302.workers.dev/meta';
let PRICING = { ...DEFAULT_PRICING };
const DEFAULT_BRANDING = { en: 'Powered by Esmaeil', fa: 'قدرت گرفته از اسماعیل', ar: 'مدعوم من إسماعيل' };
let BRANDING = { ...DEFAULT_BRANDING };
let APP_VER = '3.0.12';
const brandingText = () => (BRANDING && BRANDING[D.s.lang]) || DEFAULT_BRANDING[D.s.lang] || DEFAULT_BRANDING.en;
let D = DEF(), boot = { pop: [] }, LIC = { licensed: false, maxFreeApps: 5, maxFreeGroups: 1, plan: null, expires: null, keyMasked: '' }, mon = null, monInfo = {}, tab = 'home', drag = null, filt = 'all', q = '', monOpen = false;
const isLicensedRaw = () => Boolean(LIC && LIC.licensed);
const isHardLocked = () => Boolean(LIC && LIC.hardLock);
const trialCfg = () => ({ purch: PRICING.purchasesEnabled !== false, on: PRICING.trialMode === true, days: Math.max(1, Math.min(30, Number(PRICING.trialDays) || 3)) });
function trialActive() {
  if (isLicensedRaw() || !D || !D.s) return false;
  const c = trialCfg();
  if (c.purch || !c.on) return false;
  const now = Date.now();
  if (!D.s.firstRunTs) { D.s.firstRunTs = now; D.s.maxSeenTs = now; save(); return true; }
  const seen = Number(D.s.maxSeenTs) || 0;
  if (seen && now < seen - 26 * 3600e3) return false; // clock rolled back — trial refuses to resume
  if (now - seen > 300000) { D.s.maxSeenTs = now; save(); }
  return now - D.s.firstRunTs <= c.days * 864e5;
}
function trialDaysLeft() {
  if (!D || !D.s || !D.s.firstRunTs) return 0;
  const c = trialCfg();
  return Math.max(0, Math.ceil((D.s.firstRunTs + c.days * 864e5 - Date.now()) / 864e5));
}
const isLicensed = () => isLicensedRaw() || (!(LIC && LIC.keyMasked) && trialActive());
const freeMaxApps = () => (LIC && Number(LIC.maxFreeApps)) || 5;
const freeMaxGroups = () => (LIC && Number(LIC.maxFreeGroups)) || 1;
const userAddedCount = () => D.items.filter(x => x && typeof x.id === 'string' && x.id.startsWith('u:')).length;
const userGroupCount = () => D.widgets.filter(w => w && w.kind === 'group').length;
const canAddMoreApps = (adding = 1) => isLicensed() || (userAddedCount() + adding <= freeMaxApps());
const t = k => { const v = T[k]; return v ? (v[LI[D.s.lang]] || v[0]) : k; };
const FA_D = '۰۱۲۳۴۵۶۷۸۹', AR_D = '٠١٢٣٤٥٦٧٨٩';
const locDigits = v => {
  const s = String(v ?? '');
  if (D.s.lang === 'fa') return s.replace(/\d/g, d => FA_D[d]);
  if (D.s.lang === 'ar') return s.replace(/\d/g, d => AR_D[d]);
  return s;
};
const SKIP_LOC_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT', 'OPTION', 'CODE', 'PRE', 'KBD', 'SCRIPT', 'STYLE', 'SVG', 'CANVAS', 'BDI']);
function localizeTree(root) {
  if (!root || D.s.lang === 'en') return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = w.nextNode())) {
    if (!/\d/.test(n.nodeValue)) continue;
    let p = n.parentElement, skip = false;
    while (p) {
      if (SKIP_LOC_TAGS.has(p.tagName) || p.hasAttribute('data-no-localize') || p.getAttribute('dir') === 'ltr' || (p.classList && (p.classList.contains('mono') || p.classList.contains('lic-key-input')))) { skip = true; break; }
      p = p.parentElement;
    }
    if (!skip) n.nodeValue = locDigits(n.nodeValue);
  }
}
let st = null;
const flushSave = () => {
  if (st === null) return;
  clearTimeout(st); st = null;
  const write = api.saveNow || api.save;
  try { Promise.resolve(write(D)).catch(() => {}); } catch {}
};
const save = () => { clearTimeout(st); st = setTimeout(flushSave, 250); };
// Android can suspend the WebView before a debounced write fires.
document.addEventListener('visibilitychange', () => { if (document.hidden) flushSave(); });
addEventListener('pagehide', flushSave);
const dn = it => it.renamed || it.type !== 'system' ? it.name : t('sys_' + it.id.slice(4));
const wt = w => w.kind === 'group' ? w.title : t('s_' + w.kind);
const effectiveCal = () => {
  const c = D.s.cal || 'auto';
  if (c !== 'auto') return c;
  return D.s.lang === 'fa' ? 'persian' : D.s.lang === 'ar' ? 'islamic-umalqura' : 'gregory';
};
const loc = () => {
  const cal = effectiveCal();
  const base = D.s.lang === 'fa' ? 'fa-IR' : D.s.lang === 'ar' ? 'ar-SA' : 'en-US';
  const nu = D.s.lang === 'fa' ? 'arabext' : D.s.lang === 'ar' ? 'arab' : 'latn';
  return `${base}-u-ca-${cal}-nu-${nu}`;
};
const tzv = () => D.s.local ? undefined : (D.s.tzl || {})[D.s.lang];
const FMT = {};
const fmtc = (o, z) => { const k = loc() + JSON.stringify(o) + z; return FMT[k] || (FMT[k] = new Intl.DateTimeFormat(loc(), { ...o, timeZone: z })); };
const fmtD = ts => ts ? fmtc({ dateStyle: 'medium' }, tzv()).format(ts) : t('never');

const SYSI = [
  ['thispc', 'This PC', '', '', 'sys_pc'],
  ['recycle', 'Recycle Bin', '', '', 'sys_bin'],
  ['control', 'Control Panel', '', '', 'sys_ctrl'],
  ['settings', 'Windows Settings', '', '', 'sys_settings'],
  ['store', 'Microsoft Store', '', '', 'sys_store'],
  ['xbox', 'Xbox', '', '', 'sys_xbox'],
  ['explorer', 'File Explorer', '', '%SystemRoot%\\explorer.exe', 'sys_explorer'],
  ['taskmgr', 'Task Manager', '', '%SystemRoot%\\System32\\Taskmgr.exe', 'sys_taskmgr'],
  ['terminal', 'Windows Terminal', '', '', 'sys_term'],
  ['cmd', 'Command Prompt', '', '%SystemRoot%\\System32\\cmd.exe', 'sys_cmd'],
  ['powershell', 'PowerShell', '', '%SystemRoot%\\System32\\WindowsPowerShell\\v1.0\\powershell.exe', 'sys_ps'],
  ['devmgr', 'Device Manager', '', '', 'sys_wrench'],
  ['network', 'Network Settings', '', '', 'sys_net'],
];
const ANDROID_SYSI = [
  ['and_settings', 'Phone Settings', '', 'android-setting:SETTINGS', 'sys_settings'],
  ['and_wifi', 'Wi-Fi', '', 'android-setting:WIFI', 'sys_net'],
  ['and_bt', 'Bluetooth', '', 'android-setting:BT', 'sys_wrench'],
  ['and_net', 'Hotspot & Network', '', 'android-setting:HOTSPOT', 'wifi'],
  ['and_display', 'Display', '', 'android-setting:DISPLAY', 'palette'],
  ['and_sound', 'Sound', '', 'android-setting:SOUND', 'music'],
  ['and_battery', 'Battery', '', 'android-setting:BATTERY', 'shield'],
  ['and_storage', 'Storage', '', 'android-setting:STORAGE', 'diskScan'],
  ['and_apps', 'Apps', '', 'android-setting:APPS', 'apps'],
  ['and_files', 'Downloads', '', 'android-setting:DOWNLOADS', 'downloads'],
  ['and_date', 'Date & Time', '', 'android-setting:DATE', 'calendar'],
];
const WIN_ONLY_SYS_IDS = new Set(SYSI.map(x => 'sys:' + x[0]));
const WEBI = [['telegram', 'Telegram Web', 'https://web.telegram.org/', 'telegram'], ['instagram', 'Instagram', 'https://www.instagram.com/', 'instagram'], ['whatsapp', 'WhatsApp Web', 'https://web.whatsapp.com/', 'whatsapp'], ['youtube', 'YouTube', 'https://www.youtube.com/', 'youtube'],
  ['spotify', 'Spotify Web', 'https://open.spotify.com/', 'spotify'], ['discord', 'Discord Web', 'https://discord.com/app', 'discord'], ['gmail', 'Gmail', 'https://mail.google.com/'], ['x', 'X (Twitter)', 'https://x.com/'], ['facebook', 'Facebook', 'https://www.facebook.com/'],
  ['linkedin', 'LinkedIn', 'https://www.linkedin.com/'], ['reddit', 'Reddit', 'https://www.reddit.com/'], ['github', 'GitHub', 'https://github.com/'], ['chatgpt', 'ChatGPT', 'https://chatgpt.com/'], ['netflix', 'Netflix', 'https://www.netflix.com/'], ['twitch', 'Twitch', 'https://www.twitch.tv/']];
function seed() {
  const has = new Set(D.items.map(i => i.id)), now = Date.now();
  if (IS_ANDROID) {
    D.items = D.items.filter(i => !WIN_ONLY_SYS_IDS.has(i.id));
    ANDROID_SYSI.forEach(([id, name, em, path, ico]) => { if (!has.has('sys:' + id)) D.items.push({ id: 'sys:' + id, name, type: 'system', path, emoji: em, iconKey: ico || 'sys_settings', iconPath: '', widget: 'system', added: now, last: 0, count: 0 }); });
  } else {
    SYSI.forEach(([id, name, em, ip, ico]) => { if (!has.has('sys:' + id)) D.items.push({ id: 'sys:' + id, name, type: 'system', path: '', emoji: em, iconKey: ico || '', iconPath: ip || '', widget: 'system', added: now, last: 0, count: 0 }); });
  }
  boot.pop.forEach(p => { if (!has.has(p.id)) D.items.push({ id: p.id, name: p.name, type: 'popular', path: '', widget: 'popular', added: now, last: 0, count: 0 }); });
  WEBI.forEach(([id, name, url, gl]) => { if (!has.has('web:' + id)) D.items.push({ id: 'web:' + id, name, type: 'web', path: url, glyph: gl || '', widget: 'web', added: now, last: 0, count: 0 }); });
}
function applyLoaded(o) {
  const d = DEF();
  D = { ...d, ...o, s: { ...d.s, ...(o.s || {}), sensors: { ...d.s.sensors, ...((o.s || {}).sensors || {}) } }, tv: { ...(o.tv || {}) } };
  if (!Array.isArray(D.items)) D.items = []; if (!Array.isArray(D.widgets) || !D.widgets.length) D.widgets = d.widgets;
  // Keep old music shortcuts and custom-tab entries pointing at the unified player.
  if (D.homeLayout && Array.isArray(D.homeLayout.slots)) D.homeLayout.slots = D.homeLayout.slots.map(k => k === 'tool:music' ? 'tool:video' : k);
  if (Array.isArray(D.customTabs)) D.customTabs.forEach(ct => { if (ct && Array.isArray(ct.toolKeys)) ct.toolKeys = [...new Set(ct.toolKeys.map(k => k === 'music' ? 'video' : k))]; });
  D.media = { ...d.media, ...(D.media || {}) };
  ['video', 'music'].forEach(k => { D.media[k] = D.media[k] || { list: [], folders: [], i: -1 }; if (!Array.isArray(D.media[k].folders)) D.media[k].folders = []; }); D.media.pos = migrateMediaPositions(D.media.pos);
  D.s.tzl = { ...d.s.tzl, ...(D.s.tzl || {}) }; D.cols = Math.min(3, Math.max(1, D.cols | 0 || 3));
  if (!D.s.cal) D.s.cal = 'auto';
  seed();
  if (!D.m) { const keep = ['pop:telegram', 'pop:spotify', 'pop:discord', 'pop:youtube', 'pop:chrome']; D.items.forEach(i => { if (i.type === 'popular' && !keep.includes(i.id)) i.hidden = true; }); D.m = 1; }
  D.look = { ...d.look, ...(D.look || {}), layout: { ...d.look.layout, ...((D.look || {}).layout || {}) } }; D.look.custom = D.look.custom || [];
  if (IS_ANDROID && !D.look._mobNavSet) { D.look.layout.nav = 'bottom'; D.look._mobNavSet = 1; }
  if (!D.look._wpv) { if (D.look.wp === 'aurora') D.look.wp = 'verdant'; D.look._wpv = 216; }
  if (!D.s._v216) {
    if (D.s.interval === 8) D.s.interval = 30;
    if (D.s.view === 'm' || D.s.view === 'l') D.s.view = 's';
    (D.widgets || []).forEach(wv0 => { if (wv0 && (wv0.view === 'm' || wv0.view === 'l')) wv0.view = 's'; });
    if (!D.s.themeAuto) D.s.themeAuto = { from: '07:00', to: '19:00', useLoc: false };
    D.s._v216 = 1;
  }
  if (!D.s._v217) { if (IS_ANDROID) D.s.sensors = { ...D.s.sensors, gpu: 0 }; D.s._v217 = 1; }
  D.b = { ...d.b, ...(D.b || {}) }; D.weather = { ...d.weather, ...(D.weather || {}) }; D.pray = { ...d.pray, ...(D.pray || {}) };
  if (!Array.isArray(D.b.profiles) || !D.b.profiles.length) D.b.profiles = [{ id: 'default', name: 'Personal', color: '#3b82f6' }];
  if (!D.b.activeProf || !D.b.profiles.some(p => p.id === D.b.activeProf)) D.b.activeProf = D.b.profiles[0].id;
  // Deduplicate customTabs & navOrder to prevent duplicate sidebar entries
  const seenCt = new Set();
  D.customTabs = Array.isArray(D.customTabs) ? D.customTabs.filter(x => x && x.id && x.name && !seenCt.has(x.id) && seenCt.add(x.id)) : [];
  if (Array.isArray(D.s.navOrder)) D.s.navOrder = [...new Set(D.s.navOrder)];
  D.items.forEach(i => {
    if (i && i.widget === 'favorites') {
      i.fav = true;
      i.widget = i.type === 'system' ? 'system' : i.type === 'popular' ? 'popular' : i.type === 'web' ? 'web' : null;
    }
  });
  if ((D.m | 0) < 3) {
    const d3 = DEF(); ['frequent', 'web'].forEach(k => { if (!D.widgets.some(w => w.kind === k)) D.widgets.push(d3.widgets.find(w => w.kind === k)); });
    const pw = D.widgets.find(w => w.kind === 'popular'); if (pw) pw.sort = 'custom';
    D.items.forEach(i => { if (i.type === 'popular') i.hidden = false; if (i.type === 'url' && /^https?:/i.test(i.path)) i.type = 'web'; }); seed(); D.m = 3;
  }
  if ((D.m | 0) < 4) { D.s.fx = -2; D.m = 4; }
  for (const kind of ['favorites', 'games']) { if (!D.widgets.some(w => w.kind === kind)) D.widgets.push({ ...d.widgets.find(w => w.kind === kind) }); }
  D.colc = []; // Obsolete per-column collapse no longer hides the user's layout.
  if ((D.m | 0) < 2) { D.widgets = D.widgets.filter(w => w.kind !== 'frequent'); const pw = D.widgets.find(w => w.kind === 'popular'); if (pw) pw.sort = 'count'; D.m = 2; }
}

// ---------- helpers: toast / modal / menu (fullscreen-aware: always mount inside fullscreenElement!) ----------
const uiHost = () => document.fullscreenElement || document.body;
const toast = m => { const e = h('div', { class: 'toast' }, m); uiHost().append(e); setTimeout(() => e.remove(), 2800); };
function modal(title, content, actions) {
  return new Promise(res => {
    const m = h('div', { class: 'ov' });
    const close = v => { m.remove(); res(v); };
    m.append(h('div', { class: 'md' }, h('h3', {}, title), typeof content === 'function' ? content(close) : content,
      h('div', { class: 'ma' }, actions.map(([l, v, c]) => h('button', { class: c || '', onclick: () => close(typeof v === 'function' ? v() : v) }, l)))));
    m._close = close; m.addEventListener('mousedown', e => { if (e.target === m) close(null); });
    uiHost().append(m); const i = m.querySelector('input'); if (i) i.focus();
  });
}
const ask = async (title, val = '') => {
  const i = h('input', { value: val }); i.onkeydown = e => { if (e.key === 'Enter') i.closest('.md').querySelector('.pr').click(); };
  return modal(title, i, [[t('cancel'), null], [t('save'), () => i.value.trim(), 'pr']]);
};
const yes = m => modal(m, '', [[t('cancel'), false], ['OK', true, 'pr']]);
const sel = (opts, val, on) => h('select', { onchange: e => on(e.target.value) }, opts.map(([v, l]) => h('option', { value: v, selected: v === val }, l)));
const closeMenu = () => document.querySelectorAll('.cm').forEach(x => x.remove());

// ---------- icons ----------
const IC = new Map();
// Installed-app entries saved by older versions may not have their Android icon.
let androidAppsForIcons = null;
function androidInstalledIcon(id) {
  if (!androidAppsForIcons) androidAppsForIcons = Promise.resolve().then(() => api.apps()).catch(() => { androidAppsForIcons = null; return []; });
  return androidAppsForIcons.then(apps => { const app = (apps || []).find(a => a.id === id || a.path === id); return app && app.icon || null; });
}
const GL = {
  telegram: '<rect width="48" height="48" rx="11" fill="#27a7e7"/><path fill="#fff" d="M10 23l27-11-4.5 24-7.5-5.5-4 4v-7l12-11-15 9z"/>',
  instagram: '<defs><linearGradient id="g" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#feda75"/><stop offset=".4" stop-color="#d62976"/><stop offset="1" stop-color="#4f5bd5"/></linearGradient></defs><rect width="48" height="48" rx="11" fill="url(#g)"/><rect x="12" y="12" width="24" height="24" rx="7" fill="none" stroke="#fff" stroke-width="3"/><circle cx="24" cy="24" r="6" fill="none" stroke="#fff" stroke-width="3"/><circle cx="31" cy="17" r="1.8" fill="#fff"/>',
  spotify: '<rect width="48" height="48" rx="11" fill="#1db954"/><g fill="none" stroke="#0b2d16" stroke-width="3.2" stroke-linecap="round"><path d="M12 19c8-2.5 17-2 24 2"/><path d="M13 26c7-2 14-1.5 20 2"/><path d="M14.5 32.5c6-1.7 11-1.2 16 1.5"/></g>',
  whatsapp: '<rect width="48" height="48" rx="11" fill="#25d366"/><path d="M24 11a12.5 12.5 0 00-10.7 18.9L11.5 37l7.3-1.8A12.5 12.5 0 1024 11z" fill="none" stroke="#fff" stroke-width="2.8"/><path fill="#fff" d="M19 18c0 6 5 11 11 11l1.7-2.7-3.6-1.8-1.6 1.3c-1.7-.8-3.3-2.4-4.1-4.1l1.3-1.6-1.8-3.6z"/>',
  discord: '<rect width="48" height="48" rx="11" fill="#5865f2"/><path fill="#fff" d="M13 16c3-2 6-3 8-3l1 2h4l1-2c2 0 5 1 8 3 3 6 4 12 3 18-3 2-6 3-8 3l-1.5-3h-8L18 37c-2 0-5-1-8-3-1-6 0-12 3-18z"/><circle cx="19" cy="26" r="3" fill="#5865f2"/><circle cx="29" cy="26" r="3" fill="#5865f2"/>',
  youtube: '<rect width="48" height="48" rx="11" fill="#fff"/><rect x="6" y="12" width="36" height="24" rx="8" fill="#ff0000"/><path fill="#fff" d="M20 18v12l11-6z"/>',
  steam: '<rect width="48" height="48" rx="11" fill="#171a21"/><circle cx="30" cy="19" r="7" fill="none" stroke="#fff" stroke-width="3"/><circle cx="18" cy="31" r="5" fill="none" stroke="#fff" stroke-width="3"/><path d="M22 28l5-4" stroke="#fff" stroke-width="3"/>',
  epic: '<rect width="48" height="48" rx="11" fill="#2a2a2a"/><path d="M13 11h22v22l-11 7-11-7z" fill="#fff"/><text x="24" y="31" font-size="16" font-weight="700" text-anchor="middle" fill="#2a2a2a" font-family="Arial">E</text>',
  chrome: '<rect width="48" height="48" rx="11" fill="#fff"/><path d="M24 24L9.3 15.5A17 17 0 0138.7 15.5z" fill="#ea4335"/><path d="M24 24L38.7 15.5A17 17 0 0124 41z" fill="#fbbc05"/><path d="M24 24L24 41A17 17 0 019.3 15.5z" fill="#34a853"/><circle cx="24" cy="24" r="8" fill="#fff"/><circle cx="24" cy="24" r="6" fill="#4285f4"/>',
  edge: '<defs><linearGradient id="e" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#35c1f1"/><stop offset="1" stop-color="#0f7ed8"/></linearGradient></defs><rect width="48" height="48" rx="11" fill="url(#e)"/><path d="M12 29a12 12 0 1123 4H20c0 4 4 5 8 4" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/>'
};
const glyph = id => GL[id] ? 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">' + GL[id] + '</svg>') : null;
function icon(it, sz) {
  const e = h('span', { class: 'ic' }); e.style.setProperty('--z', sz + 'px');
  const pop = it.type === 'popular' ? boot.pop.find(p => p.id === it.id) : null;
  const img = u => { e.className = 'ic'; e.style.background = ''; e.textContent = ''; e.append(h('img', { src: u, draggable: 'false', loading: 'lazy', decoding: 'async' })); };
  const badge = () => {
    const g = pop && glyph(pop.id.slice(4)); if (g) { img(g); return; }
    const sysMeta = it.type === 'system' ? SYSI.find(x => 'sys:' + x[0] === it.id) : null;
    const ik = sysMeta ? sysMeta[4] : it.iconKey;
    if (ik && UI_ICO[ik]) { e.className = 'ic vec-ic' + (it.type === 'system' ? ' sys-vec-badge' : ''); e.innerHTML = UI_ICO[ik]; return; }
    if (it.type === 'folder') { e.className = 'ic vec-ic'; e.innerHTML = UI_ICO.folders; return; }
    if (it.type === 'url') { e.className = 'ic vec-ic'; e.innerHTML = UI_ICO.browser; return; }
    if (it.type === 'cmd') { e.className = 'ic vec-ic'; e.innerHTML = UI_ICO.sys_term; return; }
    if (it.emoji) e.textContent = it.emoji;
    else { e.className = 'ic bd'; e.textContent = (dn(it) || '?')[0].toUpperCase(); }
  };
  // Always use crisp uniform SVG vector badges for ALL Windows System apps!
  if (it.type === 'system') { badge(); return e; }
  if (it.icon) { img(it.icon); return e; }
  if (it.type === 'web') {
    const g0 = it.glyph && glyph(it.glyph); if (g0) { img(g0); return e; }
    let hn = ''; try { hn = new URL(it.path).hostname; } catch {}
    if (hn) { img('https://www.google.com/s2/favicons?domain=' + hn + '&sz=128'); const im = e.querySelector('img'); if (im) im.addEventListener('error', () => { e.textContent = ''; badge(); }); return e; }
  }
  let key = null, fn = null;
  if (pop && pop.exe) { key = 'x:' + pop.exe; fn = () => api.icon(pop.exe); }
  else if (pop && pop.appid) { key = 'a:' + pop.appid; fn = () => api.iconApp(pop.appid); }
  else if (it.type === 'store') { key = 'a:' + it.path; fn = () => IS_ANDROID ? androidInstalledIcon(it.path) : api.iconApp(it.path); }
  else if ((it.type === 'app' || it.type === 'folder') && it.path) { key = 'x:' + it.path; fn = () => api.icon(it.path); }
  if (!key) { badge(); return e; }
  if (IC.has(key)) { IC.get(key) ? img(IC.get(key)) : badge(); } else { badge(); fn().then(u => { IC.set(key, u); if (u) img(u); }); }
  return e;
}

// ---------- items ----------
const sortItems = (a, m) => {
  const c = [...a];
  if (m === 'name') c.sort((x, y) => dn(x).localeCompare(dn(y), D.s.lang));
  else if (m === 'added') c.sort((x, y) => y.added - x.added);
  else if (m === 'last') c.sort((x, y) => y.last - x.last);
  else if (m === 'count') c.sort((x, y) => y.count - x.count);
  return c;
};
const isWeb = it => it.type === 'popular' && boot.pop.find(p => p.id === it.id && p.via === 'web');
function collection(items, view, opt = {}) {
  if (!items.length) return h('div', { class: 'empty' }, t('empty'));
  const dr = opt.noDrag ? null : 'true';
  const cls = it => (it.hidden ? ' dim' : '');
  if (view === 'details') return h('table', { class: 'dt' }, h('thead', {}, h('tr', {}, ['name', 'c_type', 'c_path', 'o_added', 'o_last', 'c_count'].map(k => h('th', {}, t(k))))),
    h('tbody', {}, items.map(it => h('tr', { class: cls(it).trim(), 'data-iid': it.id, draggable: dr },
      h('td', {}, icon(it, 20), dn(it)), h('td', {}, t('ty_' + it.type)), h('td', { class: 'pth' }, it.path || '—'), h('td', {}, fmtD(it.added)), h('td', {}, fmtD(it.last)), h('td', {}, String(it.count))))));
  return h('div', { class: 'tiles v-' + view }, items.map(it => h('div', { class: 'tile' + cls(it), 'data-iid': it.id, draggable: dr, title: it.path || dn(it) },
    icon(it, SZ[view]), h('span', { class: 'nm' }, dn(it)), isWeb(it) ? h('i', { class: 'web' }, t('web')) : null,
    h('button', { class:'item-actions', type:'button', title:D.s.lang === 'fa' ? 'گزینه‌های برنامه' : D.s.lang === 'ar' ? 'خيارات التطبيق' : 'App options', 'aria-label': (D.s.lang === 'fa' ? 'گزینه‌های ' : D.s.lang === 'ar' ? 'خيارات ' : 'Options for ') + dn(it), onclick:e => { e.stopPropagation(); itemMenu(e, it); } }, '⋯'))));
}
function openWebItem(u) { openWeb(u); }
const popWeb = it => { const w = WEBI.find(x => 'pop:' + x[0] === it.id); return w ? w[2] : null; };
async function launch(it) {
  if ((D.s.pcIn !== 'windows' && isLicensed()) && ((it.type === 'system' && (it.id === 'sys:thispc' || it.id === 'sys:explorer')) || it.type === 'folder')) { it.count++; it.last = Date.now(); save(); openExplorer(it.type === 'folder' ? it.path : ''); return; }
  if (it.type === 'web' && D.s.webOpen !== 'system' && isLicensed()) { it.count++; it.last = Date.now(); save(); openWebItem(it.path); return; }
  const r = await api.launch({ type: it.type, id: it.id, path: it.path });
  if (r.ok) { it.count++; it.last = Date.now(); save(); if (r.web) toast(t('opened_web')); if (tab === 'home') render(); }
  else toast(r.error === 'missing' ? t('missing') + ': ' + it.path : (r.error || 'Error'));
}
const builtin = it => it.type === 'system' || it.type === 'popular' || it.id.startsWith('web:');
function itemMenu(e, it) {
  e.preventDefault(); closeMenu();
  const A = [[t('launch'), () => launch(it)], ...(isLicensed() && it.type === 'popular' && popWeb(it) ? [[t('open_ws'), () => openWeb(popWeb(it))]] : []),
    [t('rename'), async () => { const n = await ask(t('rename'), dn(it)); if (n) { it.name = n; it.renamed = true; save(); render(); } }],
    [t('icon'), async () => { const u = await api.pick('image'); if (u) { it.icon = u; save(); render(); } }],
    [it.pin ? t('unpin') : t('pin'), () => { it.pin = !it.pin; save(); render(); }],
    [(it.fav ? '★ ' : '☆ ') + (D.s.lang === 'fa' ? (it.fav ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها') : it.fav ? 'Remove from favorites' : 'Add to favorites'), () => { it.fav = !it.fav; if (!it.fav && it.widget === 'favorites') { it.widget = it.type === 'system' ? 'system' : it.type === 'popular' ? 'popular' : it.type === 'web' ? 'web' : null; } save(); render(); toast(t(it.fav ? 'fav_added' : 'fav_removed')); }],
    [(it.game ? '✓ ' : '＋ ') + (D.s.lang === 'fa' ? (it.game ? 'حذف از بازی‌ها' : 'افزودن به بازی‌ها') : it.game ? 'Remove from games' : 'Add to games'), () => { it.game = !it.game; save(); render(); }],
    [it.hidden ? t('unhide') : t('hide'), () => { it.hidden = !it.hidden; save(); render(); }],
    ...D.widgets.filter(w => w.kind !== 'frequent' && w.kind !== 'favorites' && w.kind !== 'games' && w.id !== it.widget && (it.type === 'system' ? w.kind === 'system' : w.kind !== 'system')).map(w => [t('moveto') + ' ' + wt(w), () => moveItem(it.id, w.id)]),
    ...(it.widget && it.type !== 'system' ? [[t('apps_only'), () => { it.widget = null; save(); render(); }]] : [])];
  if (!builtin(it)) A.push([t('remove'), async () => { if (await yes(t('confirm'))) { D.items = D.items.filter(x => x !== it); save(); render(); } }]);
  const m = h('div', { class: 'cm' }, A.map(([l, f]) => h('div', { onclick: () => { closeMenu(); f(); } }, l)));
  document.body.append(m);
  m.style.left = Math.min(e.clientX, innerWidth - m.offsetWidth - 6) + 'px'; m.style.top = Math.min(e.clientY, innerHeight - m.offsetHeight - 6) + 'px';
}
async function showLicenseModal(noticeText = '', startTab = 'buy') {
  api.pricingRefresh().then(p => p || (IS_ANDROID ? api.json(LICENSE_META_URL).then(r => (r && r.data && r.data.ok && r.data.pricing) ? r.data.pricing : null) : null)).then(p => { if (p) PRICING = { ...DEFAULT_PRICING, ...p }; paintMode(); }).catch(() => {});
  const isFa = D.s.lang === 'fa';
  const PLANS = [1, 3, 6, 9, 12];
  let mode = startTab;
  let selMonths = 3;
  let busy = false;
  const monthLabel = m => m === 1 ? t('buy_month_1') : t('buy_months').replace('{m}', locDigits(m));
  const fmtToman = v => Number(v || 0).toLocaleString('fa-IR') + ' ' + t('buy_toman');
  const fmtUsdt = v => locDigits(Number(v || 0).toFixed(Number(v) % 1 ? 2 : 0)) + ' USDT';
  const faSubject = () => 'خرید برنامه اسمایرو هاب';
  const faMsg = m => `سلام،\nدرخواست خرید اشتراک پرو ESMAIRO Hub به مدت ${locDigits(m)} ماه (مبلغ ${fmtToman(PRICING.toman && PRICING.toman[String(m)])}) را دارم.\nلطفاً راهنمای پرداخت و فعال‌سازی را به ایمیل من ارسال کنید.`;

  const keyInp = h('input', { class: 'lic-key-input', placeholder: t('lic_ph'), autocomplete: 'off', spellcheck: 'false' });
  const faEmail = h('input', { type: 'email', dir: 'ltr', placeholder: t('buy_email_ph'), autocomplete: 'email' });
  const usdtTx = h('input', { type: 'text', dir: 'ltr', class: 'lic-key-input', placeholder: t('buy_txid_ph'), autocomplete: 'off', spellcheck: 'false' });
  const usdtEmail = h('input', { type: 'email', dir: 'ltr', placeholder: t('buy_email_opt'), autocomplete: 'email' });
  const msgEl = h('div', { class: 'lic-err' }, '');
  const bodyHost = h('div', { class: 'frm' });
  const tabBuy = h('button', { type: 'button', class: 'chip', onclick: () => { mode = 'buy'; msgEl.textContent = ''; msgEl.className = 'lic-err'; paintMode(); } }, t('buy_tab_buy'));
  const tabKey = h('button', { type: 'button', class: 'chip', onclick: () => { mode = 'key'; msgEl.textContent = ''; msgEl.className = 'lic-err'; paintMode(); } }, t('buy_tab_key'));
  const actBtn = h('button', { class: 'pr' }, '');
  let closeFn = () => {};

  function paintMode() {
    tabBuy.classList.toggle('on', mode === 'buy');
    tabKey.classList.toggle('on', mode === 'key');
    if (mode === 'key') {
      actBtn.textContent = t('lic_activate');
      actBtn.style.display = '';
      bodyHost.replaceChildren(...[
        noticeText ? h('small', { style: 'color:#f59e0b;line-height:1.5' }, noticeText) : null,
        h('label', {}, t('lic_key_label')),
        keyInp,
        h('small', { style: 'opacity:.75;line-height:1.45' }, t('lic_key_hint')),
        msgEl,
        reclaimBtn
      ].filter(Boolean));
      setTimeout(() => keyInp.focus(), 0);
      return;
    }

    const planGrid = h('div', { class: 'plan-grid' },
      PLANS.map(m => {
        const priceTxt = isFa
          ? fmtToman(PRICING.toman && PRICING.toman[String(m)])
          : fmtUsdt(PRICING.usdt && PRICING.usdt[String(m)]);
        return h('button', {
          type: 'button',
          class: 'plan-card' + (selMonths === m ? ' on' : ''),
          onclick: () => { selMonths = m; paintMode(); }
        },
          h('b', {}, monthLabel(m)),
          h('span', { class: 'plan-price' }, priceTxt)
        );
      })
    );

    if (PRICING.purchasesEnabled === false) {
      actBtn.style.display = 'none';
      bodyHost.replaceChildren(
        planGrid,
        h('div', { class: 'order-preview', style: 'color:#f59e0b;line-height:1.7' }, t('buy_disabled'))
      );
      localizeTree(bodyHost);
      return;
    }

    if (isFa) {
      // Persian users: TOMAN ONLY + email request (1 / 24h, admin email hidden!)
      actBtn.textContent = t('buy_send_fa');
      actBtn.style.display = '';
      bodyHost.replaceChildren(...[
        noticeText ? h('small', { style: 'color:#f59e0b;line-height:1.5' }, noticeText) : null,
        planGrid,
        h('label', {}, t('buy_email_lbl')),
        faEmail,
        h('label', {}, t('buy_subj_lbl')),
        h('div', { class: 'order-preview' }, faSubject(selMonths)),
        h('label', {}, t('buy_msg_lbl')),
        h('div', { class: 'order-preview', style: 'white-space:pre-line' }, faMsg(selMonths)),
        h('small', { class: 'mu', style: 'line-height:1.55' }, t('buy_fa_note')),
        msgEl
      ].filter(Boolean));
    } else {
      // Non-Persian users: USDT (TRC20) ONLY + auto verification & instant Pro key!
      const wallet = (PRICING.usdtTrc20Wallet || '').trim();
      actBtn.textContent = t('buy_verify_usdt');
      actBtn.style.display = wallet ? '' : 'none';
      const walletBox = wallet ? h('div', { class: 'wallet-box' },
        h('code', { dir: 'ltr' }, wallet),
        h('button', {
          type: 'button',
          onclick: () => { navigator.clipboard.writeText(wallet).catch(() => {}); toast(t('buy_copied')); }
        }, t('buy_copy'))
      ) : h('div', { class: 'order-preview', style: 'color:#f59e0b' }, t('buy_usdt_na'));
      bodyHost.replaceChildren(...[
        noticeText ? h('small', { style: 'color:#f59e0b;line-height:1.5' }, noticeText) : null,
        planGrid,
        h('small', { class: 'mu', style: 'line-height:1.55' }, t('buy_usdt_note')),
        h('label', {}, t('buy_wallet_lbl')),
        walletBox,
        wallet ? h('label', {}, t('buy_txid_lbl')) : null,
        wallet ? usdtTx : null,
        wallet ? h('label', {}, t('buy_email_opt')) : null,
        wallet ? usdtEmail : null,
        msgEl
      ].filter(Boolean));
    }
    localizeTree(bodyHost);
  }

  const reclaimBtn = h('button', {
    type: 'button',
    class: 'btn',
    style: 'display:none;margin-top:8px;width:100%;border-color:#f59e0b;color:#f59e0b',
    onclick: () => submitLicenseKey(keyInp.value.trim(), true)
  }, t('lic_reclaim'));

  function clearReclaim() {
    reclaimBtn.style.display = 'none';
  }

  async function submitLicenseKey(val, reclaim = false) {
    if (busy) return;
    msgEl.className = 'lic-err';
    clearReclaim();
    if (!val) { msgEl.textContent = t('lic_key_label'); keyInp.focus(); return; }
    busy = true; actBtn.disabled = true; reclaimBtn.disabled = true; msgEl.textContent = t('lic_checking');
    const r = await api.licenseSubmit(val, Boolean(reclaim));
    busy = false; actBtn.disabled = false; reclaimBtn.disabled = false;
    if (r && r.ok) {
      LIC = r.status || { ...LIC, licensed: true };
      toast(t('lic_ok'));
      closeFn(true);
      render();
      return;
    }
    msgEl.textContent = (r && r.error) || 'Invalid license key.';
    const errLow = String((r && r.error) || '').toLowerCase();
    const isSlotErr = Boolean(r && (r.canReclaim || r.code === 'DEVICE_SLOT_TAKEN' ||
      /device|slot|seat|already|used|limit|max|دستگاه|استفاده/.test(errLow)));
    if (isSlotErr && !reclaim) {
      reclaimBtn.style.display = '';
    }
  }

  async function doAction() {
    if (busy) return;
    msgEl.className = 'lic-err';
    clearReclaim();
    if (mode === 'key') {
      await submitLicenseKey(keyInp.value.trim(), false);
      return;
    }
    if (isFa) {
      const em = faEmail.value.trim();
      if (!em || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) { msgEl.textContent = t('buy_email_lbl'); faEmail.focus(); return; }
      busy = true; actBtn.disabled = true; msgEl.textContent = '…';
      const r = await api.orderFa(em, selMonths, faMsg(selMonths));
      busy = false; actBtn.disabled = false;
      if (r && r.ok) {
        msgEl.className = 'lic-ok-msg';
        msgEl.textContent = t('buy_fa_ok');
        toast(t('buy_fa_ok'));
      } else {
        msgEl.textContent = (r && r.error) || 'Request failed.';
      }
      return;
    }
    // Non-Persian USDT TRC20 auto verify -> auto activate!
    const txid = usdtTx.value.trim();
    if (!/^[a-fA-F0-9]{64}$/.test(txid)) { msgEl.textContent = t('buy_txid_ph'); usdtTx.focus(); return; }
    busy = true; actBtn.disabled = true; msgEl.textContent = t('buy_verifying');
    const r = await api.orderUsdtVerify(txid, selMonths, usdtEmail.value.trim());
    if (r && r.ok && r.key) {
      const act = await api.licenseSubmit(r.key);
      busy = false; actBtn.disabled = false;
      if (act && act.ok) {
        LIC = act.status || { ...LIC, licensed: true };
        toast(t('buy_usdt_ok'));
        closeFn(true);
        render();
        return;
      }
      msgEl.className = 'lic-ok-msg';
      msgEl.textContent = t('buy_usdt_ok') + ' Key: ' + r.key;
      return;
    }
    busy = false; actBtn.disabled = false;
    msgEl.textContent = (r && r.error) || 'Verification failed.';
  }

  actBtn.onclick = doAction;
  keyInp.onkeydown = e => { if (e.key === 'Enter') doAction(); };
  await new Promise(res => {
    const m = h('div', { class: 'ov' });
    closeFn = v => { m.remove(); res(v); };
    m.append(h('div', { class: 'md lic-modal' },
      h('h3', {}, uiEl('key'), ' ', 'ESMAIRO Hub Pro'),
      h('div', { class: 'row', style: 'margin-bottom:10px' }, tabBuy, tabKey),
      bodyHost,
      h('div', { class: 'ma' }, h('button', { onclick: () => closeFn(false) }, t('cancel')), actBtn)
    ));
    m._close = closeFn;
    m.addEventListener('mousedown', e => { if (e.target === m) closeFn(false); });
    document.body.append(m);
    paintMode();
  });
}
function guardLimit() {
  if (isLicensed()) return true;
  if (userAddedCount() >= freeMaxApps()) {
    showLicenseModal(t('lic_limit_msg'));
    return false;
  }
  return true;
}
function fallbackSection(kind) {
  const prefer = kind === 'url' ? ['web', 'popular'] : ['popular', 'system', 'group'];
  for (const k of prefer) { const w = D.widgets.find(x => (x.id === k || x.kind === k) && x.kind !== 'frequent' && x.kind !== 'favorites' && x.kind !== 'games'); if (w) return w.id; }
  const w = D.widgets.find(x => x.kind !== 'frequent' && x.kind !== 'favorites' && x.kind !== 'games');
  return w ? w.id : null;
}
async function addPaths(list, o = {}) {
  let n = 0; const isFavTarget = o.widget === 'favorites' || !!o.fav;
  const w = o.widget !== 'favorites' && D.widgets.some(x => x.id === o.widget) ? o.widget : null;
  for (const p of list) {
    if (!canAddMoreApps(1)) { showLicenseModal(t('lic_limit_msg')); break; }
    const i = await api.info(p);
    if (!i.kind) { toast(t('invalid') + ': ' + p); continue; }
    if (D.s.dupes && D.items.some(x => x.path && x.path.toLowerCase() === i.path.toLowerCase())) { toast(t('dup') + ': ' + i.name); continue; }
    const wv = w || (isFavTarget ? null : fallbackSection(i.kind));
    D.items.push({ id: 'u:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: o.name || i.name, type: i.kind === 'url' && /^https?:/i.test(i.path) ? 'web' : i.kind, path: i.path, widget: wv, fav: isFavTarget, game: !!o.game, added: Date.now(), last: 0, count: 0 }); n++;
  }
  if (n) { save(); render(); } return n;
}
async function pickStore() {
  const list = await api.apps(); if (!list || !list.length) { toast(t('st_none')); return null; }
  const q = h('input', { placeholder: t('search') }), box = h('div', { class: 'apl' });
  return modal(t('st_installed'), close => { const draw = () => { const f = q.value.toLowerCase(); box.replaceChildren(...list.filter(a => a.name.toLowerCase().includes(f)).slice(0, 150).map(a => h('div', { class: 'pi', onclick: () => close(a) }, a.name))); }; q.oninput = draw; draw(); return h('div', { class: 'frm' }, q, box); }, [[t('cancel'), null]]);
}
async function addStore(a, wid, opts = {}) {
  if (!guardLimit()) return;
  if (D.s.dupes && D.items.some(x => x.path === a.id)) { toast(t('dup') + ': ' + a.name); return; }
  D.items.push({ id: 'u:' + Date.now().toString(36), name: a.name, type: 'store', path: a.id, icon: IS_ANDROID && a.icon ? a.icon : null, widget: wid === 'favorites' ? null : (D.widgets.some(w => w.id === wid) ? wid : fallbackSection()), fav: wid === 'favorites' || !!opts.fav, game: !!opts.game, added: Date.now(), last: 0, count: 0 }); save(); render();
}
async function addDlg(opts = {}) {
  if (!guardLimit()) return;
  const p = h('input', { placeholder: t('path_ph') }), nm = h('input', { placeholder: t('name') }), g = h('input', { type: 'checkbox', checked: !!opts.game }), fav = h('input', { type: 'checkbox', checked: !!opts.fav });
  const defSec = (D.widgets.find(w => !['frequent', 'system', 'favorites', 'games'].includes(w.kind)) || {}).id || '';
  const ws = sel([...D.widgets.filter(w => !['frequent', 'system', 'favorites', 'games'].includes(w.kind)).map(w => [w.id, wt(w)]), ['', t('apps_only')]], defSec, () => {});
  p.onchange = async () => { const i = await api.info(p.value); if (i.kind && !nm.value) nm.value = i.name; };
  const multi = k => async close => { const f = await api.pick(k); if (!f) return; if (f.length === 1) { p.value = f[0]; p.onchange(); } else { await addPaths(f, { widget: ws.value, game: g.checked, fav: fav.checked }); close(false); } };
  const r = await modal(t('add'), close => h('div', { class: 'frm' }, p, nm,
    h('div', { class: 'row' }, h('button', { onclick: () => multi('files')(close) }, t('browse_f')), h('button', { onclick: () => multi('folder')(close) }, t('browse_d')), h('button', { onclick: async () => { const a = await pickStore(); if (a) { await addStore(a, ws.value, { game: g.checked, fav: fav.checked }); close(false); } } }, t('st_installed'))),
    h('label', {}, fav, ' ', D.s.lang === 'fa' ? 'افزودن به علاقه‌مندی‌ها' : D.s.lang === 'ar' ? 'إضافة إلى المفضلة' : 'Add to favorites'), h('label', {}, g, ' ', D.s.lang === 'fa' ? 'افزودن به بازی‌ها' : D.s.lang === 'ar' ? 'إضافة إلى الألعاب' : 'Add to games'), h('label', {}, t('section') + ': ', ws), h('small', {}, t('droptip'))), [[t('cancel'), null], [t('add'), () => true, 'pr']]);
  if (r && p.value.trim()) addPaths([p.value], { name: nm.value.trim(), widget: ws.value, fav: fav.checked, game: g.checked || tab === 'games' });
}

// ---------- dashboard ----------
function wItems(w) {
  if (w.kind === 'frequent') {
    const v = D.items.filter(i => !i.hidden && !isWeb(i));
    return [...v.filter(i => i.pin), ...v.filter(i => !i.pin && i.count > 0).sort((a, b) => b.count - a.count)].slice(0, 5);
  }
  if (w.kind === 'favorites') {
    return sortItems(D.items.filter(i => (i.fav || i.widget === w.id) && (w.showHidden || !i.hidden)), w.sort);
  }
  if (w.kind === 'games') return sortItems(D.items.filter(i => i.game && (w.showHidden || !i.hidden)), w.sort);
  let a = D.items.filter(i => i.widget === w.id && (w.showHidden || !i.hidden));
  if (w.kind === 'popular' && !w.showHidden) a = a.filter(i => !isWeb(i));
  return sortItems(a, w.sort);
}
function widgetEl(w) {
  const rtl = D.s.lang !== 'en';
  const arrow = h('button', { class: 'cl', onclick: () => { w.collapsed = !w.collapsed; save(); render(); } }, w.collapsed ? (rtl ? '◂' : '▸') : '▾');
  const body = h('div', { class: 'wb', 'data-wid': w.id }, collection(wItems(w), w.view, {}));
  if (w.h) body.style.height = w.h + 'px';
  let h0 = 0; body.addEventListener('mousedown', () => { h0 = body.offsetHeight; });
  body.addEventListener('mouseup', () => { const n = Math.round(body.offsetHeight); if (h0 && Math.abs(n - h0) > 3) { w.h = n; save(); } });
  const peers = D.widgets.filter(x => (Number(x.col) || 0) === (Number(w.col) || 0));
  const shift = delta => { const target = peers[peers.indexOf(w) + delta]; if (!target) return; const a = D.widgets.indexOf(w), b = D.widgets.indexOf(target); [D.widgets[a], D.widgets[b]] = [D.widgets[b], D.widgets[a]]; save(); render(); };
  const ctl = [h('button', {type:'button', title: D.s.lang === 'fa' ? 'انتقال به بالا' : 'Move up', onclick:()=>shift(-1)}, '↑'), h('button', {type:'button', title: D.s.lang === 'fa' ? 'انتقال به پایین' : 'Move down', onclick:()=>shift(1)}, '↓'), sel(VIEWS.map(v => [v, t('v_' + v)]), w.view, v => { w.view = v; save(); render(); })];
  if (w.kind !== 'frequent') ctl.push(sel(SORTS.map(v => [v, t('o_' + v)]), w.sort, v => { w.sort = v; save(); render(); }));
  if (w.kind !== 'frequent') ctl.push(h('button', { title: t('showHidden'), onclick: () => { w.showHidden = !w.showHidden; save(); render(); } }, '👁'));
  if (w.kind === 'group') ctl.push(h('button', { title: t('rename'), onclick: async () => { const n = await ask(t('rename'), w.title); if (n) { w.title = n; save(); render(); } } }, '✎'),
    h('button', { title: t('delwidget'), onclick: async () => { if (await yes(t('delwidget') + '?')) { D.items.forEach(i => { if (i.widget === w.id) i.widget = null; }); D.widgets = D.widgets.filter(x => x !== w); save(); render(); } } }, '✕'));
  return h('section', { class: 'wg' + (w.collapsed ? ' cc' : ''), 'data-w': w.id }, h('div', { class: 'wh' }, arrow, h('span', { class: 'ti', draggable: 'true', 'data-drag-w': w.id }, '⠿ ' + wt(w)), w.collapsed ? null : ctl), w.collapsed ? null : body);
}
function splitter(i) {
  const s = h('div', { class: 'spl' });
  s.onpointerdown = ev => {
    ev.preventDefault(); s.setPointerCapture(ev.pointerId);
    const cs = [...s.parentNode.querySelectorAll(':scope>.col')], tot = cs[i].offsetWidth + cs[i + 1].offsetWidth, sw = D.widths[i] + D.widths[i + 1];
    const x0 = ev.clientX, w0 = cs[i].offsetWidth, sg = document.documentElement.dir === 'rtl' ? -1 : 1;
    s.onpointermove = e => {
      const w = Math.max(160, Math.min(tot - 160, w0 + (e.clientX - x0) * sg));
      D.widths[i] = sw * w / tot; D.widths[i + 1] = sw - D.widths[i];
      cs[i].style.flex = `${D.widths[i]} 1 0`; cs[i + 1].style.flex = `${D.widths[i + 1]} 1 0`;
    };
    s.onpointerup = () => { s.onpointermove = null; save(); };
  };
  return s;
}
const colBtns = () => h('div', { class: 'library-column-control', role: 'group', 'aria-label': t('cols') }, [1, 2, 3].map(n => h('button', { class: D.cols === n ? 'pr' : '', onclick: () => { D.cols = n; save(); render(); } }, String(n))));
function resetLayout() { const d = DEF(); D.cols = 3; D.widths = d.widths; D.widgets = d.widgets; D.colc = []; D.items.forEach(i => { if (i.type === 'system') i.widget = 'system'; else if (i.type === 'popular') i.widget = 'popular'; }); save(); render(); }
const WPS = (window.ESMAIRO_WP && window.ESMAIRO_WP.PRESETS) || [
  ['aurora', 'linear-gradient(135deg,#040814,#0b2548 52%,#10b981)'],
  ['obsidian', 'linear-gradient(135deg,#02040a,#081226 65%,#1d4ed8)'],
  ['nebula', 'linear-gradient(135deg,#070513,#3b1d6b 54%,#ec4899)'],
  ['emerald', 'linear-gradient(135deg,#03100d,#064e3b 58%,#06b6d4)'],
  ['solar', 'linear-gradient(135deg,#120a07,#78350f 56%,#e11d48)'],
  ['frost', 'linear-gradient(135deg,#eef5ff,#cfe4ff 55%,#d1fae5)']
];
let LAUNCHER_INFO = { mode: 'app', isDefault: false, platform: IS_ANDROID ? 'android' : 'win32' };
const LAST_TEMPS = { overallT: null, cpuT: null, gpuT: null, battT: null };
const stableTemp = (key, v) => { if (typeof v === 'number' && isFinite(v) && v > 5 && v < 120) { LAST_TEMPS[key] = v; return v; } return LAST_TEMPS[key]; };
const tempCls = c => c == null ? '' : c >= 72 ? 'hot' : c >= 52 ? 'warm' : 'cool';
function refreshLauncherInfo() {
  if (api && typeof api.launcherGetMode === 'function') {
    api.launcherGetMode().then(r => { if (r) { LAUNCHER_INFO = r; if (tab === 'home' || tab === 'settings') render(); } }).catch(() => {});
  }
}
const HOME_MESSAGES = [
  ['poem','توانا بود هر که دانا بود — فردوسی'],
  ['advice','هر قدم کوچک می‌تواند آغاز یک راه بزرگ باشد.'],
  ['hafez','الا یا ایها الساقی ادر کأساً و ناولها — حافظ'],
  ['coffee','فال قهوه: امروز فرصتی برای یک گفت‌وگوی دلنشین پیدا کن.'],
  ['tarot','تاروت، ستاره: با امید و آرامش به هدف‌هایت نگاه کن.'],
  ['poem','به نام خداوند جان و خرد — فردوسی'],
  ['advice','برای خودت و دیگران کمی مهربانی کنار بگذار.'],
  ['hafez','دوش وقت سحر از غصه نجاتم دادند — حافظ']
];
const homeMessage = (() => { let n = 0; try { n = Number(localStorage.getItem('eh_home_message_index') || '-1') + 1; localStorage.setItem('eh_home_message_index', String(n % HOME_MESSAGES.length)); } catch { n = Math.floor(Math.random()*HOME_MESSAGES.length); } return HOME_MESSAGES[n % HOME_MESSAGES.length]; })();
function launcherHero() {
  const L = (en,fa,ar) => D.s.lang === 'fa' ? fa : D.s.lang === 'ar' ? ar : en;
  const hr = new Date().getHours();
  const gr = hr < 5 ? L('Good night','شب خوش','ليلة سعيدة') : hr < 12 ? L('Good morning','صبح بخیر','صباح الخير') : hr < 15 ? L('Good afternoon','ظهر بخیر','نهارك سعيد') : hr < 19 ? L('Good afternoon','عصر بخیر','مساء الخير') : L('Good evening','شب بخیر','مساء الخير');
  return h('div', { class: 'launch-hero' },
    h('div', { class: 'launch-hero-l' },
      h('b', {}, '✦ ' + gr, LAUNCHER_INFO.isDefault ? h('span', { class: 'lv-pill cool' }, '⌂ Launcher') : null),
      h('small', {}, D.s.lang === 'fa' ? homeMessage[1] : D.s.lang === 'ar' ? 'يوم جديد، وفرصة جديدة.' : 'A new day, a new possibility.')
    )
  );
}
function launcherModeSec() {
  if (IS_ANDROID) {
    return h('section', { class: 'card' },
      h('h3', {}, '⌂ ' + t('lm_title')),
      h('p', { style: 'margin:0 0 8px;font-size:12.5px;color:var(--mu);line-height:1.55' }, LAUNCHER_INFO.isDefault ? t('lm_and_active') : t('lm_and_desc')),
      h('p', { style: 'margin:0 0 10px;font-size:11.5px;color:#fbbf24;line-height:1.55;padding:8px 10px;border-radius:10px;background:rgba(245,158,11,.10);border:1px solid rgba(245,158,11,.32)' }, 'ℹ️ ' + t('lm_gest_oem')),
      h('label', { style: 'display:flex;align-items:center;gap:8px;margin-bottom:10px;font-size:12.5px;cursor:pointer' }, chk(D.s.gestures !== 0, v => { D.s.gestures = v ? 1 : 0; save(); render(); }), ' ' + t('lm_gest_inapp')),
      h('label', { class:'launcher-nav-option' }, chk(LAUNCHER_INFO.hideNavigation !== false, v => { LAUNCHER_INFO.hideNavigation = v; if (api.launcherSetHideNavigation) api.launcherSetHideNavigation(v); render(); }), ' ' + (D.s.lang === 'fa' ? 'پنهان کردن نوار ناوبری هنگام لانچر بودن' : D.s.lang === 'ar' ? 'إخفاء شريط التنقل عند استخدام المشغّل' : 'Hide navigation bar when used as launcher')),
      h('div', { class: 'row' },
        h('button', { class: 'pr', onclick: () => { api.launcherSetMode && api.launcherSetMode('shell'); setTimeout(refreshLauncherInfo, 1200); } }, LAUNCHER_INFO.isDefault ? ('↺ ' + t('lm_switch_back')) : ('⌂ ' + t('lm_and_home'))),
        api.openNavSettings ? h('button', { onclick: () => api.openNavSettings() }, '⚙ ' + t('lm_nav_settings')) : null
      )
    );
  }
  const setMode = async m => {
    if (m === 'shell' && !(await yes(t('lm_shell_confirm')))) return;
    const r = await (api.launcherSetMode && api.launcherSetMode(m));
    if (r && r.ok) {
      LAUNCHER_INFO.mode = r.mode || m;
      LAUNCHER_INFO.isDefault = m === 'shell';
      toast(t('lm_saved') + (m === 'shell' ? ' — ' + t('lm_relogin') : ''));
      render();
    } else toast(r && r.error === 'dev_mode' ? 'Packaged .exe required for Shell mode' : ((r && r.error) || 'Failed'));
  };
  const opts = [['app', t('lm_app'), t('lm_app_d')], ['autostart', t('lm_auto'), t('lm_auto_d')], ['shell', t('lm_shell'), t('lm_shell_d')]];
  return h('section', { class: 'card' },
    h('h3', {}, '⌂ ' + t('lm_title')),
    h('div', { class: 'lm-row' }, opts.map(([id, ti, ds]) =>
      h('button', { class: 'lm-opt' + (LAUNCHER_INFO.mode === id ? ' on' : ''), onclick: () => setMode(id) },
        h('b', {}, (LAUNCHER_INFO.mode === id ? '✓ ' : '') + ti),
        h('small', {}, ds)
      )
    )),
    h('div', { class: 'row', style: 'margin-top:10px' },
      h('button', { onclick: () => api.openExplorer && api.openExplorer() }, '⊞ ' + t('lm_open_exp'))
    )
  );
}
// The clock stays separate from the user's configurable premium dashboard slots.
function dashboardOverview() {
  return h('div', { class: 'dashboard-stage' },
    h('div', { class: 'dash-center' },
      h('div', { id: 'dashboard-clock', class: 'dashboard-clock', dir: 'ltr' }),
      h('div', { id: 'dashboard-date', class: 'dashboard-date' })),
    homePanels());
}
// Small dashboard widgets reuse local settings and cached forecasts; no background polling.
let homeMonth = new Date(), homeLayoutEditing = false, homeExpanded = null;
function homePanels() {
  const L = (en, fa, ar) => D.s.lang === 'fa' ? fa : D.s.lang === 'ar' ? ar : en;
  const all = ['search', 'calendar', 'pray', 'weather', 'todo', 'notes', ...TOOLS_ITEMS.map(x => 'tool:' + x[0]), ...D.items.filter(Boolean).map(x => 'app:' + x.id)];
  const labels = { search: t('search'), calendar: t('calendar'), pray: t('pray'), weather: t('weather'), todo: t('todo'), notes: t('notes') };
  for (const [key] of TOOLS_ITEMS) labels['tool:' + key] = t(key === 'video' ? 'player' : key);
  for (const item of D.items) if (item) labels['app:' + item.id] = dn(item);
  const update = () => { save(); render(); };
  // Eight positions in two rows allow widgets above and on either side of search.
  if (!D.homeLayout || typeof D.homeLayout !== 'object') D.homeLayout = { slots: ['search', 'calendar', 'pray', 'weather', null, null], collapsed: {} };
  if (!Array.isArray(D.homeLayout.slots)) D.homeLayout.slots = ['search', 'calendar', 'pray', 'weather', null, null];
  const seen = new Set();
  D.homeLayout.slots = Array.from({length: Math.max(11, D.homeLayout.slots.length)}, (_, i) => { const k = D.homeLayout.slots[i]; if (!all.includes(k) || seen.has(k)) return null; seen.add(k); return k; });
  if (!D.homeLayout.collapsed || typeof D.homeLayout.collapsed !== 'object') D.homeLayout.collapsed = {};
  if (!D.homeLayout.fourTileMigrated) {
    const original = ['search','calendar','pray','weather',null,null];
    if (D.homeLayout.slots.slice(0, 6).every((k,i) => k === original[i])) [D.homeLayout.slots[0], D.homeLayout.slots[1]] = [D.homeLayout.slots[1], D.homeLayout.slots[0]];
    D.homeLayout.fourTileMigrated = true; save();
  }
  const slots = D.homeLayout.slots;
  // Search is a primary action, not a removable premium widget. Preserve all
  // saved positions and restore it only in an unused slot if it was removed.
  if (!slots.includes('search')) { const empty = slots.indexOf(null); if (empty >= 0) slots[empty] = 'search'; else slots.push('search'); save(); }
  const swap = (from, to) => { if (from === to || from < 0 || from >= slots.length || to < 0 || to >= slots.length) return; [slots[from], slots[to]] = [slots[to], slots[from]]; update(); };
  const search = () => {
    const input = h('input', { type:'search', dir:'auto', autocomplete:'off', placeholder:L('Search the web or enter an address', 'جست‌وجو در وب یا ورود نشانی', 'ابحث في الويب أو أدخل عنواناً'), 'aria-label':t('search') });
    const go = e => { e.preventDefault(); const url = toUrl(input.value); if (url) openWeb(url); };
    return h('form', { class:'dashboard-search', role:'search', onsubmit:go },
      h('span', {class:'dashboard-search-icon','aria-hidden':'true',html:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="10.8" cy="10.8" r="6.4"/><path d="m16 16 4.2 4.2"/></svg>'}),
      input, h('button', {type:'submit', class:'dashboard-search-submit', 'aria-label':t('search')}, h('span',{'aria-hidden':'true'},'↗')));

  };
  const listWidget = key => {
    let items = []; try { const raw = JSON.parse(localStorage.getItem('eh_tool_' + (key === 'todo' ? 'todos' : 'notes')) || '[]'); if (Array.isArray(raw)) items = raw; } catch {}
    if (key === 'notes') items = [...items].sort((a,b) => (b.at || 0) - (a.at || 0));
    return h('div', { class:'home-list-widget' }, items.length ? items.slice(0,4).map(x => h('button', { class:'home-list-entry', onclick:() => openTool(key) }, key === 'todo' ? (x.done ? '☑ ' : '☐ ') + (x.t || '—') : '▤ ' + (x.title || L('Untitled','بدون عنوان','بدون عنوان')))) : h('small', { class:'mu' }, L('Nothing here yet', 'هنوز موردی ثبت نشده', 'لا توجد عناصر بعد')), h('button', { class:'home-open', onclick:() => openTool(key) }, t(key) + ' ↗'));
  };
  const calendar = () => {
    const cal = ['persian','gregory','hijri'].includes(D.homeCalendar) ? D.homeCalendar : 'persian', locBase = D.s.lang === 'fa' ? 'fa-IR' : D.s.lang === 'ar' ? 'ar-SA' : 'en-US';
    const locale = locBase + '-u-ca-' + (cal === 'hijri' ? 'islamic' : cal);
    const monthFormat = new Intl.DateTimeFormat('en-US-u-ca-' + (cal === 'hijri' ? 'islamic' : cal), {year:'numeric',month:'numeric'}), dayFormat = new Intl.DateTimeFormat(locale, {day:'numeric'});
    const monthKey = d => monthFormat.format(d);
    const dayNum = d => dayFormat.format(d);
    let first = new Date(homeMonth.getFullYear(), homeMonth.getMonth(), homeMonth.getDate(), 12);
    const key = monthKey(first);
    for (let i = 0; i < 32; i++) { const prev = new Date(first); prev.setDate(prev.getDate()-1); if (monthKey(prev) !== key) break; first = prev; }
    let last = new Date(first); for (let i = 0; i < 32; i++) { const next = new Date(last); next.setDate(next.getDate()+1); if (monthKey(next) !== key) break; last = next; }
    const weekStart = D.s.lang === 'fa' ? 6 : 0, offset = (first.getDay()-weekStart+7)%7, start = new Date(first); start.setDate(start.getDate()-offset);
    const today = new Date();
    return h('div', { class: 'mini-calendar' },
      h('div', { class:'mini-cal-nav' }, h('button', {onclick: () => { homeMonth = new Date(first); homeMonth.setDate(homeMonth.getDate()-1); render(); }}, '‹'), h('b', {}, new Intl.DateTimeFormat(locale,{month:'long',year:'numeric'}).format(first)), h('button', {onclick: () => { homeMonth = new Date(last); homeMonth.setDate(homeMonth.getDate()+1); render(); }}, '›')),
      h('select', { 'aria-label': t('cal_sys'), onchange: e => { D.homeCalendar=e.target.value; update(); } }, [['persian',t('cal_persian')],['gregory',t('cal_greg')],['hijri',t('cal_hijri')]].map(([v,n]) => h('option',{value:v,selected:cal===v},n))),
      h('div',{class:'mini-cal-grid'}, Array.from({length:7}, (_,i)=> { const d=new Date(2023,0,1+(weekStart+i)%7); return h('small',{},new Intl.DateTimeFormat(locBase,{weekday:'short'}).format(d)); }), Array.from({length:42}, (_,i)=> { const d=new Date(start); d.setDate(d.getDate()+i); return h('span',{class:(monthKey(d)!==key?'muted ':'')+(d.toDateString()===today.toDateString()?'today':'')},dayNum(d)); })),
      h('button', { class:'home-open', onclick: () => openTool('calendar') }, L('Open calendar', 'باز کردن تقویم', 'فتح التقويم'), ' ↗'));
  };
  const prayer = () => {
    const P = D.pray, lib = window.ESMAIRO_TOOLS, calc = lib && lib._prayer;
    if (!P || !calc || (!P.name && !P.lat && !P.lon)) return h('button', {class:'home-open',onclick:()=>openTool('pray')}, L('Set prayer location', 'تنظیم موقعیت اوقات شرعی', 'تحديد موقع الصلاة'));
    const now = new Date(), zone = P.tz || undefined, parts = new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'numeric',day:'numeric'}).formatToParts(now).reduce((a,x)=>(a[x.type]=x.value,a),{});
    const values = calc.prayCompute(P.lat,P.lon,+parts.year,+parts.month,+parts.day,calc.tzOffsetHours(zone,now),P.method,P.asr||1);
    const labels = [['fajr',L('Fajr','اذان صبح','الفجر')],['sunrise',L('Sunrise','طلوع آفتاب','الشروق')],['dhuhr',L('Dhuhr','اذان ظهر','الظهر')],['asr',L('Asr','عصر','العصر')],['maghrib',L('Maghrib','اذان مغرب','المغرب')],['isha',L('Isha','عشا','العشاء')]];
    return h('div',{class:'home-prayers'}, h('small',{class:'mu'},P.name || ''),labels.map(([k,name])=>h('div',{},h('span',{},name),h('b',{dir:'ltr'},lib.prayFmt(values[k],D.s.lang)))),h('small',{class:'mu'},L('Calculated times; verify local guidance.', 'زمان‌ها محاسباتی‌اند؛ با اوقات محلی تطبیق دهید.', 'الأوقات محسوبة؛ تحقق محلياً.')),h('button',{class:'home-open',onclick:()=>openTool('pray')},t('pray')+' ↗'));
  };
  const weather = () => {
    const W=D.weather, d=W && W.cache && W.cache.d;
    if (!d || !d.current || !d.hourly) { if (W && W.loc && !WX.busy && !WX.err) setTimeout(wxEnter,0); return h('button',{class:'home-open',onclick:()=>openTool('weather')},L('Set weather location', 'تنظیم موقعیت آب‌وهوا', 'تحديد موقع الطقس')); }
    const c=d.current, times=d.hourly.time||[], index=Math.max(0,times.findIndex(x=>x>=c.time.slice(0,13)));
    return h('div',{class:'home-weather'},h('div',{class:'home-weather-now'},h('b',{},WC(c.weather_code)[0]+' '+temp(c.temperature_2m)),h('span',{},(W.loc && W.loc.name)||t('weather'))),
      h('details',{},h('summary',{},L('Next 24 hours','۲۴ ساعت آینده','الساعات ٢٤ القادمة')),h('div',{class:'home-hour-grid'},times.slice(index,index+24).map((x,i)=>h('div',{},h('small',{},x.slice(11,16)),h('span',{},WC((d.hourly.weather_code||[])[index+i] ?? 0)[0]),h('b',{},temp((d.hourly.temperature_2m||[])[index+i])))))),h('button',{class:'home-open',onclick:()=>openTool('weather')},t('weather')+' ↗'));
  };
  const makers = { search, calendar, pray:prayer, weather, todo:() => listWidget('todo'), notes:() => listWidget('notes') };
  const premium = isLicensed();
  if (!premium) homeExpanded = null;
  const icons = {search:'browser',calendar:'calendar',pray:'pray',weather:'weather',todo:'checklist',notes:'note'};
  for (const [key, ic] of TOOLS_ITEMS) icons['tool:' + key] = ic;
  for (const item of D.items) if (item) icons['app:' + item.id] = 'apps';
  const summary = key => {
    if (key === 'calendar') return new Intl.DateTimeFormat(D.s.lang === 'fa' ? 'fa-IR' : D.s.lang === 'ar' ? 'ar-SA' : 'en-US', {day:'numeric',month:'short'}).format(new Date());
    if (key === 'weather') { const w = D.weather, c = w && w.cache && w.cache.d && w.cache.d.current; if (!c && w && w.loc && !WX.busy && !WX.err) setTimeout(wxEnter,0); return c && Number.isFinite(Number(c.temperature_2m)) ? temp(c.temperature_2m) : '—'; }
    if (key === 'search') return L('Search','جست‌وجو','بحث');
    if (key === 'pray') { try { const lib=window.ESMAIRO_TOOLS, next=lib && lib.prayNext(D); return next ? ((({fa:{fajr:'صبح',dhuhr:'ظهر',asr:'عصر',maghrib:'مغرب',isha:'عشا'},ar:{fajr:'الفجر',dhuhr:'الظهر',asr:'العصر',maghrib:'المغرب',isha:'العشاء'},en:{fajr:'Fajr',dhuhr:'Dhuhr',asr:'Asr',maghrib:'Maghrib',isha:'Isha'}}[D.s.lang] || {})[next.key] || next.key) + ' ' + lib.prayFmt(next.hour,D.s.lang)).trim() : L('Set location','تنظیم موقعیت','تحديد الموقع'); } catch { return L('Set location','تنظیم موقعیت','تحديد الموقع'); } }
    return L('Open','باز کردن','فتح');
  };
  const openSlot = (i, edit) => { homeExpanded = {i, edit}; render(); };
  const slotView = i => {
    const key = premium ? slots[i] : (i === 1 ? 'search' : null);
    const slot = h('div', { class:'home-slot' + (key ? ' filled slot-' + key : ' empty'), 'data-slot':String(i),
      ondragover:e => { if (premium && Array.from(e.dataTransfer.types).includes('text/esmairo-slot')) e.preventDefault(); },
      ondrop:e => { if (!premium || !Array.from(e.dataTransfer.types).includes('text/esmairo-slot')) return; e.preventDefault(); e.stopPropagation(); const from = Number(e.dataTransfer.getData('text/esmairo-slot')); if (Number.isInteger(from) && key !== 'search' && slots[from] !== 'search') swap(from, i); } });
    if (!premium && !key) { slot.setAttribute('aria-hidden','true'); return slot; }
    if (key === 'search') {
      const panel = h('section',{class:'home-search-area','data-widget':'search'}, search());
      slot.append(panel); return slot;
    }
    if (!key) {
      slot.append(h('button', {class:'home-empty-tile', 'aria-label':L('Add widget in position ','افزودن ابزار در جایگاه ','إضافة أداة في الموضع ')+(i+1), onclick:()=>openSlot(i,true)}, h('span',{},'＋')));
      return slot;
    }
    slot.append(h('section', { class:'home-tile', draggable:'true', 'data-widget':key,
      ondragstart:e => { e.dataTransfer.setData('text/esmairo-slot', String(i)); e.dataTransfer.effectAllowed = 'move'; } },
      h('button', {class:'home-tile-main', onclick:()=>{ if (homeLayoutEditing) return openSlot(i,true); if (key.startsWith('tool:')) return key === 'tool:explorer' ? openExplorer() : openTool(key.slice(5)); if (key.startsWith('app:')) { const item = D.items.find(x=>x.id===key.slice(4)); if (item) launch(item); return; } openSlot(i,false); }, 'aria-label':labels[key]},
        h('span',{class:'home-tile-icon'},uiEl(icons[key])), h('strong',{class:'home-tile-label'},['calendar','weather','pray'].includes(key) ? summary(key) : labels[key]), h('small',{class:'home-tile-summary'},['calendar','weather','pray'].includes(key) ? (key === 'weather' && D.weather && D.weather.loc ? D.weather.loc.name || '' : key === 'pray' ? (D.pray && D.pray.name || '') : new Intl.DateTimeFormat(D.s.lang === 'fa' ? 'fa-IR' : D.s.lang === 'ar' ? 'ar-SA' : 'en-US', {weekday:'long'}).format(new Date())) : summary(key)))));
    return slot;
  };
  let overlay = null;
  if (premium && homeExpanded && Number.isInteger(homeExpanded.i) && homeExpanded.i >= 0 && homeExpanded.i < slots.length) {
    const i = homeExpanded.i, key = slots[i];
    const dismiss = () => { homeExpanded = null; render(); };
    let body;
    if (homeExpanded.edit) {
      if (key) {
        const move = h('select', { class:'home-slot-move', 'aria-label':L('Move widget','جابجایی ابزار','نقل الأداة'), onchange:e => { const to=Number(e.target.value); if (slots[to] === 'search') return; homeExpanded=null; swap(i,to); } }, Array.from({length:slots.length}, (_,j)=>h('option',{value:String(j),selected:i===j,disabled:slots[j]==='search'}, L('Position ','جایگاه ','الموضع ')+(j+1))));
        body = h('div',{class:'home-widget-edit'}, h('label',{},L('Move to position','انتقال به جایگاه','نقل إلى الموضع'),move), key === 'search' ? null : h('button',{class:'home-panel-remove',onclick:()=>{slots[i]=null;homeExpanded=null;update();}},L('Remove widget','حذف ابزار','إزالة الأداة')));
      } else {
        const options = all.filter(k => !slots.includes(k));
        const select = h('select', {class:'home-slot-add', 'aria-label':L('Add widget','افزودن ابزار','إضافة أداة'), onchange:e=>{if(options.includes(e.target.value)){slots[i]=e.target.value;homeExpanded=null;update();}}}, h('option',{value:'',selected:true},L('Choose a widget','انتخاب ابزار','اختر أداة')), options.map(k=>h('option',{value:k},labels[k])));
        body = h('div',{class:'home-widget-edit'}, options.length ? select : h('small',{},L('All widgets are already placed.','همه ابزارها در چیدمان هستند.','جميع الأدوات موجودة بالفعل.')));
      }
    } else if (key) body = makers[key]();
    if (body) overlay = h('div',{class:'home-widget-overlay',role:'presentation',onmousedown:e=>{if(e.target===e.currentTarget)dismiss();}},
      h('section',{class:'home-widget-dialog card',role:'dialog','aria-modal':'true','aria-label':key ? labels[key] : L('Add widget','افزودن ابزار','إضافة أداة')},
        h('div',{class:'home-widget-dialog-head'},h('b',{},key ? labels[key] : L('Add widget','افزودن ابزار','إضافة أداة')),h('button',{class:'home-widget-close','aria-label':L('Close','بستن','إغلاق'),onclick:dismiss},'×')),body));
  }
  return h('div', {class:'home-widgets' + (homeLayoutEditing ? ' is-editing' : '')}, premium ? h('div',{class:'home-layout-bar'},h('button',{class:'home-layout-toggle',onclick:()=>{homeLayoutEditing=!homeLayoutEditing;homeExpanded=null;render();}},homeLayoutEditing ? L('Done','پایان چیدمان','تم') : L('Customize','چیدمان','تخصيص'))) : null,
    (() => {
      const searchIndex = premium ? slots.indexOf('search') : 1;
      const positions = slots.map((_,i) => i).filter(i => i !== searchIndex);
      const primary = positions.slice(0,6).map(i => { const el=slotView(i); el.classList.add('home-primary-slot'); return el; });
      return h('div', {class:'home-widget-grid home-search-layout'},
        h('div',{class:'home-slot-row home-slots-above'}, primary.slice(0,3)),
        slotView(searchIndex),
        h('div',{class:'home-slot-row home-slots-below'}, primary.slice(3,6)),
        h('div',{class:'home-slot-row home-slots-extra'}, positions.slice(6).map(i => slotView(i))));
    })(), overlay);

}
// A direct, keyboard-accessible workspace switcher. All actions use the same
// tool routing and license checks as the existing navigation.
function dashboardApplications() {
  const L = (en,fa,ar) => D.s.lang === 'fa' ? fa : D.s.lang === 'ar' ? ar : en;
  const entries = [
    ['essms', L('Messages','پیام‌ها','الرسائل'), L('Conversations and SMS','گفتگوها و پیامک','المحادثات والرسائل'), '<path d="M4 5.5h16v11H9l-5 3z"/><path d="M8 9.5h8M8 12.5h5"/>'],
    ['esphone', L('Phone','تلفن','الهاتف'), L('Calls and contacts','تماس‌ها و مخاطبان','المكالمات وجهات الاتصال'), '<path d="M6 3.5 9 3l2 4-2 2a14 14 0 0 0 6 6l2-2 4 2-.5 3c-.3 1.5-1.6 2.4-3.1 2C10 18.5 5.5 14 4 6.6c-.3-1.5.5-2.8 2-3.1z"/>'],
    ['browser', L('Browser','مرورگر','المتصفح'), L('Explore the web','کاوش در وب','تصفح الويب'), '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>'],
    ['downloads', L('Downloads','دانلودها','التنزيلات'), L('Your download queue','صف دانلودهای شما','قائمة التنزيلات'), '<path d="M12 3v12m-4-4 4 4 4-4M5 18v3h14v-3"/>']
  ];
  return h('section',{class:'home-applications','aria-label':L('Applications','برنامه‌ها','التطبيقات')},
    h('div',{class:'home-applications-heading'},h('div',{},h('small',{},'ESMAIRO'),h('h2',{},L('Your workspace','فضای کار شما','مساحة عملك'))),h('span',{},L('FOUR ESSENTIALS','چهار ابزار کاربردی','أربع أدوات أساسية'))),
    h('div',{class:'home-applications-grid'},entries.map(([key,title,subtitle,paths]) =>
      h('button',{type:'button',class:'home-application app-'+key,'data-app':key,onclick:()=>openTool(key)},
        h('span',{class:'home-application-icon',html:sIcon(paths,26,1.65)}),
        h('span',{class:'home-application-copy'},h('b',{},title),h('small',{},subtitle)),
        h('span',{class:'home-application-arrow','aria-hidden':'true'},'↗')))),
    IS_ANDROID && typeof api.pinToolShortcut === 'function' ? h('div',{class:'home-module-pins',role:'group','aria-label':L('Add launcher shortcut','افزودن میان‌بر به صفحهٔ اصلی','إضافة اختصار للشاشة الرئيسية')},
      entries.map(([key,title])=>h('button',{type:'button',class:'home-module-pin','data-shortcut':key,'aria-label':L('Add launcher shortcut: ','افزودن میان‌بر به صفحهٔ اصلی: ','إضافة اختصار: ')+title,onclick:()=>pinToolShortcut(key)},h('span',{'aria-hidden':'true'},'＋'),title))) : null);
}
function dashboardShortcuts() {
  const entries = [
    ['browser', 'browser'], ['explorer', 'folderSm'],
    ['video', 'video'], ['downloads', 'downloads'], ['mail', 'mail'], ['notes', 'note'], ['todo', 'checklist']
  ];
  return h('section', { class: 'dashboard-shortcuts', 'aria-label': D.s.lang === 'fa' ? 'دسترسی سریع' : D.s.lang === 'ar' ? 'وصول سريع' : 'Quick access' },
    entries.map(([key, icon]) => h('button', { class: 'dashboard-shortcut', onclick: () => key === 'explorer' ? openExplorer() : openTool(key) },
      uiEl(icon), h('span', {}, t(key === 'video' ? 'player' : key)))));
}
async function shelfChooser(kind) {
  const lang = D.s.lang, game = kind === 'games';
  const title = game ? t('games') : t('favs');
  const search = h('input', { type:'search', placeholder:t('search') }), list = h('div', { class:'shelf-picker-list' });
  const draw = () => {
    const q = search.value.trim().toLocaleLowerCase();
    const items = D.items.filter(x => x && !x.hidden && (!q || dn(x).toLocaleLowerCase().includes(q))).slice(0, 150);
    list.replaceChildren(...(items.length ? items.map(it => {
      const active = game ? !!it.game : !!it.fav;
      const btn = h('button', { class:'shelf-picker-item' + (active ? ' on' : ''), type:'button', 'aria-pressed':String(active), onclick:() => { if (game) it.game = !it.game; else it.fav = !it.fav; save(); draw(); } }, icon(it,32), h('span',{},dn(it)), h('b',{},active ? '✓' : '＋'));
      return btn;
    }) : [h('div', {class:'empty'}, t('empty'))]));
  };
  draw(); search.addEventListener('input', draw);
  await modal(title, h('div', {class:'shelf-picker'}, h('p', {class:'mu'}, lang === 'fa' ? 'برنامه‌ها را برای افزودن یا برداشتن انتخاب کنید.' : lang === 'ar' ? 'اختر التطبيقات لإضافتها أو إزالتها.' : 'Select apps to add or remove.'), search, list), [[t('done'), true, 'pr']]);
  render();
}
function homeCollections() {
  const lang = D.s.lang;
  const L = (en, fa, ar) => lang === 'fa' ? fa : lang === 'ar' ? ar : en;
  const shelf = (kind, iconKey, title, desc) => {
    const games = kind === 'games', items = D.items.filter(it => it && !it.hidden && (games ? it.game : it.fav));
    return h('section', { class:'home-shelf ' + (games ? 'game-shelf' : 'favorite-shelf') },
      h('div', {class:'home-shelf-head'}, h('span',{class:'home-shelf-icon'},uiEl(iconKey)), h('div',{class:'home-shelf-title'},h('small',{},desc), h('h2',{},title)), h('span',{class:'home-shelf-count'},locDigits(items.length))),
      h('div', { class:'home-shelf-items' }, items.length ? collection(items.slice(0,8), 's', { noDrag:true }) : h('div', {class:'home-shelf-empty'}, L('Your collection starts here.', 'مجموعه‌ات را از اینجا بساز.', 'ابدأ مجموعتك من هنا.'))),
      h('div', {class:'home-shelf-actions'},
        h('button', {class:'home-shelf-pick', onclick:() => shelfChooser(kind)}, '＋ ' + L('Choose apps','انتخاب برنامه','اختيار التطبيقات')),
        h('button', {onclick:() => addDlg(games ? {game:true} : {fav:true})}, '＋ ' + L('Add new','افزودن جدید','إضافة جديد')),
        h('button', {onclick:() => {tab='library'; render();}}, L('Open library','کتابخانه','المكتبة') + ' ↗')));
  };
  return h('div', {class:'home-shelves'}, shelf('favorites','favs',t('favs'),L('YOUR PICKS','منتخب‌های شما','مختاراتك')), shelf('games','games',t('games'),L('PLAY SPACE','دنیای بازی','عالم الألعاب')));
}
let androidRootPower = false;
window.__esmairoPowerRootChanged = granted => {
  const next = granted === true;
  if (next === androidRootPower) return;
  androidRootPower = next;
  if (tab === 'home') render();
};
function powerMenu(e) {
  if (IS_ANDROID && !androidRootPower) return;
  const L = (en, fa, ar) => D.s.lang === 'fa' ? fa : D.s.lang === 'ar' ? ar : en;
  const actions = [
    ['shutdown', L('Shut down', 'خاموش کردن', 'إيقاف التشغيل')],
    ['restart', L('Restart', 'راه‌اندازی مجدد', 'إعادة التشغيل')],
    ['sleep', L('Sleep', 'خواب', 'السكون')],
    ...(!IS_ANDROID ? [['hibernate', L('Hibernate', 'هایبرنیت', 'الإسبات')], ['lock', L('Lock', 'قفل', 'قفل')]] : [])
  ];
  popMenu(e, actions.map(([action, label]) => [label, async () => {
    if (!await yes(L('Confirm: ', 'تأیید: ', 'تأكيد: ') + label + '?')) return;
    try { const r = await api.powerAct(action); if (IS_ANDROID && r && r.reason === 'need_root') window.__esmairoPowerRootChanged(false); toast(r && r.ok ? L('Command sent', 'دستور ارسال شد', 'تم إرسال الأمر') : r && r.reason === 'need_root' ? L('Android requires root for this action.', 'این عملیات در اندروید به روت نیاز دارد.', 'يتطلب هذا الإجراء صلاحية الروت.') : L('Action unavailable: ', 'عملیات در دسترس نیست: ', 'الإجراء غير متاح: ') + ((r && (r.reason || r.error)) || '')); }
    catch (err) { toast(String(err.message || err)); }
  }]));
}
function toolWorkspaceOn(key) {
  const overrides = D.s.toolWorkspace;
  return overrides && typeof overrides[key] === 'boolean' ? overrides[key] : D.s.toolWorkspaceDefault !== false;
}
function syncToolWorkspace() {
  const key = activeToolKey();
  document.documentElement.classList.toggle('tool-workspace-full', TOOL_KEYS.has(key) && toolWorkspaceOn(key));
  document.documentElement.classList.toggle('tool-comms-active', TOOL_KEYS.has(key) && (key === 'esphone' || key === 'essms'));
}
function toggleToolWorkspace() {
  const key = activeToolKey(); if (!TOOL_KEYS.has(key)) return;
  const on = !toolWorkspaceOn(key);
  if (!D.s.toolWorkspace || typeof D.s.toolWorkspace !== 'object') D.s.toolWorkspace = {};
  D.s.toolWorkspace[key] = on;
  save(); syncToolWorkspace();
  const button = document.querySelector('.tool-full-toggle');
  if (button) { button.setAttribute('aria-pressed', String(on)); button.textContent = on ? (D.s.lang === 'fa' ? '⤢ خروج از تمام‌صفحه' : D.s.lang === 'ar' ? '⤢ خروج من ملء الشاشة' : '⤢ Exit full screen') : (D.s.lang === 'fa' ? '⛶ تمام‌صفحه' : D.s.lang === 'ar' ? '⛶ ملء الشاشة' : '⛶ Full screen'); }
  requestAnimationFrame(() => { placeBrowser(); positionInlineVideo(); });
}
function toolFullscreenButton() {
  const on = document.documentElement.classList.contains('tool-workspace-full');
  const L = (en,fa,ar) => D.s.lang === 'fa' ? fa : D.s.lang === 'ar' ? ar : en;
  return h('button', {class:'tool-full-toggle', 'aria-pressed':String(on), onclick:toggleToolWorkspace}, on ? L('⤢ Exit full screen','⤢ خروج از تمام‌صفحه','⤢ خروج من ملء الشاشة') : L('⛶ Full screen','⛶ تمام‌صفحه','⛶ ملء الشاشة'));
}
function workspacePageHeader(title, description, iconName) {
  return h('section', {class:'workspace-page-header'},
    h('div',{class:'workspace-page-icon','aria-hidden':'true'},uiEl(iconName)),
    h('div',{class:'workspace-page-copy'},h('small',{},'ESMAIRO HUB'),h('h1',{},title),h('p',{},description)));
}
function home() {
  const L = (en, fa, ar) => D.s.lang === 'fa' ? fa : D.s.lang === 'ar' ? ar : en;
  return h('div', {class:'dashboard home-v2'},
    !IS_ANDROID || androidRootPower ? h('div', {class:'home-intro'}, h('div',{class:'home-intro-actions'},h('button',{class:'home-power',onclick:powerMenu, 'aria-label':L('Power','روشن و خاموش','الطاقة')},'⏻'))) : null,
    launcherHero(),
    dashboardOverview(), dashboardApplications(), homeCollections(),
    h('section', {class:'home-quick-section'}, h('div',{class:'home-section-heading'},h('div',{},h('small',{},L('QUICK ACCESS','دسترسی سریع','وصول سريع')),h('h2',{},L('Your essentials','ابزارهای شما','أدواتك'))),h('button',{onclick:()=>{tab='tools';render();}},t('tools')+' ↗')),dashboardShortcuts()));
}
function libraryView() {
  const L = (en, fa, ar) => D.s.lang === 'fa' ? fa : D.s.lang === 'ar' ? ar : en;
  const count = IS_ANDROID ? 1 : D.cols;
  const cols = h('div', { class:'cols library-columns', 'data-columns':count });
  const librarySearch = h('input', {type:'search', placeholder:t('search'), 'aria-label':t('search'), oninput:e=>{ const term=e.target.value.trim().toLocaleLowerCase(); cols.querySelectorAll('[data-iid]').forEach(el=>{ const item=D.items.find(x=>x.id===el.dataset.iid); el.style.display = !term || (item && (dn(item)+' '+(item.path||'')).toLocaleLowerCase().includes(term)) ? '' : 'none'; }); }});
  for (let c = 0; c < count; c++) {
    if (c && !IS_ANDROID) cols.append(splitter(c - 1));
    cols.append(h('div', { class:'col', 'data-col':c, style:`flex:${Number(D.widths[c]) || 1} 1 0` },
      D.widgets.filter(w => !w.hidden && Math.min(Math.max(0, Number(w.col) || 0), count - 1) === c).map(widgetEl)));
  }
  const quota = !isLicensed() ? h('div', {class:'quota-bar'}, h('div',{},h('b',{},t('free_mode')),h('small',{},`${userAddedCount()}/${freeMaxApps()} ${t('apps')} · ${userGroupCount()}/${freeMaxGroups()} ${t('newgroup')}`)),h('button',{class:'pr',onclick:()=>showLicenseModal(t('lic_free_desc'))},uiEl('key'),' '+t('lic_activate'))) : null;
  const addGroup = async () => { if (!isLicensed() && userGroupCount() >= freeMaxGroups()) { showLicenseModal(t('lic_group_limit')); return; } const n = await ask(t('newgroup')); if (n) { D.widgets.push({ id:'g:' + Date.now(), kind:'group', title:n, col:0, view:D.s.view, sort:'custom', h:0 }); save(); render(); } };
  return h('div', {class:'library-page'},
    workspacePageHeader(t('library'), L('Organize your apps and collections in one place.','برنامه‌ها و مجموعه‌های خود را یک‌جا مرتب کنید.','نظّم تطبيقاتك ومجموعاتك في مكان واحد.'), 'apps'),
    quota,
    h('div', {class:'library-toolbar'},librarySearch,h('button',{class:'pr',onclick:() => addDlg()},'＋ '+t('add')),h('button',{onclick:addGroup},uiEl('tools'),' '+t('newgroup')),
      IS_ANDROID ? h('span',{class:'library-mobile-note'},L('One column on phone','نمایش تک‌ستونی در گوشی','عمود واحد على الهاتف')) : h('div',{class:'library-columns-picker'},h('span',{},t('cols')),colBtns()),
      h('button',{onclick:() => {const all=D.widgets.every(w=>w.collapsed);D.widgets.forEach(w=>{w.collapsed=!all;});save();render();},title:L('Expand / collapse sections','باز و بسته کردن بخش‌ها','طي الأقسام')},'⇕'),
      h('button',{onclick:resetLayout},t('resetlayout'))), cols);
}
function moveWidget(id, col, y, colEl) {
  const w = D.widgets.find(x => x.id === id); if (!w) return;
  D.widgets = D.widgets.filter(x => x !== w); w.col = col; D.colc = D.colc || []; D.colc[col] = false; let before = null;
  for (const el of colEl.querySelectorAll(':scope>.wg')) { if (el.dataset.w === id) continue; const r = el.getBoundingClientRect(); if (y < r.top + r.height / 2) { before = D.widgets.find(x => x.id === el.dataset.w); break; } }
  if (before) D.widgets.splice(D.widgets.indexOf(before), 0, w); else D.widgets.push(w);
  save(); render();
}
function moveItem(id, wid, beforeId) {
  const w = D.widgets.find(x => x.id === wid); if (!w || w.kind === 'frequent') return;
  const it = D.items.find(x => x.id === id); if (!it) return;
  if (w.kind === 'games') { it.game = true; save(); render(); return; }
  if (w.kind === 'favorites') {
    const wasFav = !!it.fav;
    it.fav = true;
    if (beforeId && beforeId !== id) {
      D.items = D.items.filter(x => x !== it);
      const b = D.items.find(x => x.id === beforeId);
      if (b) D.items.splice(D.items.indexOf(b), 0, it); else D.items.push(it);
    }
    save(); render();
    if (!wasFav) toast(t('fav_added'));
    return;
  }
  if (w.kind === 'system' && it.type !== 'system') { toast(t('sys_only')); return; }
  if (it.type === 'system' && w.kind !== 'system') { toast(t('sys_stay')); return; }
  D.items = D.items.filter(x => x !== it); it.widget = wid;
  const b = beforeId && beforeId !== id ? D.items.find(x => x.id === beforeId) : null;
  if (b) D.items.splice(D.items.indexOf(b), 0, it); else D.items.push(it);
  save(); render();
}
// ---------- drag & drop ----------
const clearOver = () => document.querySelectorAll('.over').forEach(x => x.classList.remove('over'));
document.addEventListener('dragstart', e => {
  if (!e.target.closest) return;
  const w = e.target.closest('[data-drag-w]'), it = e.target.closest('[data-iid][draggable=true]');
  if (w) drag = { t: 'w', id: w.dataset.dragW }; else if (it) drag = { t: 'i', id: it.dataset.iid };
  if (drag) { e.dataTransfer.setData('text/plain', drag.t); e.dataTransfer.effectAllowed = 'move'; }
});
document.addEventListener('dragover', e => {
  const files = e.dataTransfer.types.includes('Files');
  if (!drag && !files) return; e.preventDefault(); clearOver();
  const el = drag && drag.t === 'w' ? e.target.closest('.col') : e.target.closest('.wb'); if (el) el.classList.add('over');
});
document.addEventListener('dragend', () => { drag = null; clearOver(); });
document.addEventListener('drop', async e => {
  e.preventDefault(); clearOver(); const d = drag; drag = null;
  if (d && d.t === 'w') { const c = e.target.closest('.col'); if (c) moveWidget(d.id, +c.dataset.col, e.clientY, c); }
  else if (d && d.t === 'i') { const b = e.target.closest('.wb'); if (b) { const r = e.target.closest('[data-iid]'); moveItem(d.id, b.dataset.wid, r && r.dataset.iid); } }
  else if (e.dataTransfer.files.length) {
    const b = e.target.closest('.wb'), paths = [...e.dataTransfer.files].map(f => api.pathOf(f)).filter(Boolean);
    const ak = activeToolKey();
    if (ak === 'video' || ak === 'music') { if (!isLicensed()) { showLicenseModal(t('lic_locked_toast')); return; } return addMedia(ak, paths); }
    const ct = D.customTabs.find(x => x.id === tab);
    if (ct) {
      for (const p of paths) {
        const i = await api.info(p); if (!i.kind) continue;
        const id = 'u:' + Date.now() + Math.random().toString(36).slice(2, 6);
        const it = { id, type: i.kind, name: i.name, path: i.path, icon: i.kind === 'app' ? await api.icon(i.path) : null, added: Date.now(), count: 0 };
        D.items.push(it); ct.itemIds.push(id);
      }
      save(); render(); return;
    }
    const rawWid = b && b.dataset.wid !== 'frequent' ? b.dataset.wid : '';
    const n = await addPaths(paths, rawWid === 'favorites' ? { widget: '', fav: true } : rawWid === 'games' ? { widget: '', game: true } : { widget: rawWid }); if (n) toast('+' + n);
  }
});
document.addEventListener('click', e => {
  if (!e.target.closest('.cm')) closeMenu();
  const el = e.target.closest('[data-iid]'); if (el) { const it = D.items.find(x => x.id === el.dataset.iid); if (it) launch(it); }
});
document.addEventListener('contextmenu', e => { const el = e.target.closest('[data-iid]'); if (el) { const it = D.items.find(x => x.id === el.dataset.iid); if (it) itemMenu(e, it); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeMenu(); const o = [...document.querySelectorAll('.ov')].pop(); if (o && o._close) o._close(null); else if (tab === 'home' && homeExpanded) { homeExpanded = null; render(); } } });

// ---------- custom sidebar tabs (Pro-only, created via "+" below Settings, supports Tools + reorder) ----------
async function createCustomTabModal(existingCt = null) {
  if (!isLicensed()) { showLicenseModal(t('ct_pro_only')); return; }
  const nameIn = h('input', { placeholder: t('ct_name'), maxlength: 40, value: existingCt ? existingCt.name : '' });
  let pickIc = (existingCt && existingCt.icon) || CT_ICONS[0];
  const selTools = new Set((existingCt && Array.isArray(existingCt.toolKeys)) ? existingCt.toolKeys : []);
  const grid = h('div', { class: 'ct-icon-grid' },
    CT_ICONS.map(ic => h('button', {
      type: 'button',
      class: 'ct-ic-btn' + (pickIc === ic ? ' on' : ''),
      onclick: e => {
        pickIc = ic;
        grid.querySelectorAll('.ct-ic-btn').forEach(b => b.classList.remove('on'));
        e.currentTarget.classList.add('on');
      }
    }, uiEl(ic)))
  );
  const toolsPick = h('div', { class: 'ct-tools-pick' },
    TOOLS_ITEMS.map(([tk, ic]) => {
      const b = h('button', {
        type: 'button',
        class: 'ct-tool-opt' + (selTools.has(tk) ? ' on' : ''),
        onclick: () => {
          if (selTools.has(tk)) { selTools.delete(tk); b.classList.remove('on'); }
          else { selTools.add(tk); b.classList.add('on'); }
        }
      }, uiEl(ic), ' ', t(tk === 'video' ? 'player' : tk));
      return b;
    })
  );
  const ok = await modal(existingCt ? t('ct_edit') : t('ct_add'),
    h('div', { class: 'frm' },
      h('label', {}, t('ct_name')), nameIn,
      h('label', {}, t('ct_icon')), grid,
      h('label', {}, t('ct_tools')), toolsPick
    ),
    [[t('cancel'), false], [t('save'), true, 'pr']]);
  if (!ok) return;
  let nm = nameIn.value.trim();
  if (!nm && selTools.size) nm = t([...selTools][0]);
  if (!nm) { toast(t('ct_name')); return; }
  if (existingCt) {
    existingCt.name = nm; existingCt.icon = pickIc; existingCt.toolKeys = [...selTools];
    save(); toast('✓ ' + nm); render(); return;
  }
  const id = 'ct:' + Date.now();
  D.customTabs = Array.isArray(D.customTabs) ? D.customTabs : [];
  D.customTabs.push({ id, name: nm, icon: pickIc, itemIds: [], toolKeys: [...selTools] });
  // NOTE: getOrderedNavIds() ALREADY includes the new id — never .concat(id) again (that caused duplicate tabs!)
  D.s.navOrder = getOrderedNavIds();
  tab = id; ctSubTool = null; save(); toast('✓ ' + nm); render();
}
function toolCtx() { return { h, toast, lang: D.s.lang, cal: effectiveCal(), tz: tzv(), loc: loc(), locDigits, D, save }; }
function customTabView(ct) {
  ct.itemIds = Array.isArray(ct.itemIds) ? ct.itemIds : [];
  ct.toolKeys = Array.isArray(ct.toolKeys) ? ct.toolKeys : [];
  if (ctSubTool && ctSubTool.ctId === ct.id && TOOL_KEYS.has(ctSubTool.tool)) {
    const tk = ctSubTool.tool, rtl = D.s.lang !== 'en';
    const body = tk === 'monitor' ? h('div', { class: 'mgrid', id: 'mtab' })
      : (tk === 'video' || tk === 'music') ? mediaView(tk)
      : tk === 'browser' ? brView()
      : tk === 'explorer' ? explorerView()
      : tk === 'downloads' ? dmView()
      : tk === 'weather' ? weatherView()
      : tk === 'look' ? lookView()
      : tk === 'eslink' ? (window.ESMAIRO_LINK ? window.ESMAIRO_LINK.render(toolCtx()) : h('div', { class: 'empty' }, '—'))
      : tk === 'esphone' ? (window.ESMAIRO_COMMS ? window.ESMAIRO_COMMS.renderPhone(toolCtx()) : h('div', { class: 'empty' }, '—'))
      : tk === 'essms' ? (window.ESMAIRO_COMMS ? window.ESMAIRO_COMMS.renderSms(toolCtx()) : h('div', { class: 'empty' }, '—'))
      : (window.ESMAIRO_OFFICE && OFFICE_KEYS.has(tk)) ? window.ESMAIRO_OFFICE.renderApp(tk, toolCtx())
      : (window.ESMAIRO_TOOLS && EXTRA_TOOL_KEYS.has(tk)) ? window.ESMAIRO_TOOLS.renderTool(tk, toolCtx())
      : h('div', { class: 'empty' }, '—');
    return h('div', {},
      h('div', { class: 'tool-back-bar' },
        h('button', { onclick: () => { if (window.ESMAIRO_TOOLS) window.ESMAIRO_TOOLS.clearCleanup(); if (window.ESMAIRO_OFFICE) window.ESMAIRO_OFFICE.clearCleanup(); if (window.ESMAIRO_LINK) window.ESMAIRO_LINK.clearCleanup(); ctSubTool = null; render(); } }, h('span', { dir:'ltr', class:'back-arrow', 'aria-hidden':'true' }, rtl ? '→' : '←'), ' ', ct.name),
        h('b', {}, t(tk)), toolFullscreenButton()
      ),
      body
    );
  }
  const items = ct.itemIds.map(id => D.items.find(x => x.id === id)).filter(Boolean);
  const tools = ct.toolKeys.map(k => TOOLS_ITEMS.find(x => x[0] === k)).filter(Boolean);
  const addApp = async () => {
    const f = await api.pick('files'); if (!f) return;
    for (const p of f) {
      const i = await api.info(p); if (!i.kind) continue;
      const id = 'u:' + Date.now() + Math.random().toString(36).slice(2, 6);
      D.items.push({ id, type: i.kind, name: i.name, path: i.path, icon: i.kind === 'app' ? await api.icon(i.path) : null, added: Date.now(), count: 0 });
      ct.itemIds.push(id);
    }
    save(); render();
  };
  const addFolder = async () => {
    const f = await api.pick('folder'); if (!f) return;
    for (const p of f) {
      const i = await api.info(p); if (!i.kind) continue;
      const id = 'u:' + Date.now() + Math.random().toString(36).slice(2, 6);
      D.items.push({ id, type: 'folder', name: i.name, path: i.path, icon: null, added: Date.now(), count: 0 });
      ct.itemIds.push(id);
    }
    save(); render();
  };
  const moveArr = (arr, i, d) => { const j = i + d; if (j < 0 || j >= arr.length) return; const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp; save(); render(); };
  const del = async () => {
    if (!await yes(t('ct_del_q'))) return;
    D.customTabs = D.customTabs.filter(x => x.id !== ct.id);
    if (Array.isArray(D.s.navOrder)) D.s.navOrder = D.s.navOrder.filter(x => x !== ct.id);
    ctSubTool = null; tab = 'home'; save(); render();
  };
  return h('div', {},
    h('div', { class: 'bar2' },
      h('b', { style: 'font-size:15px;display:inline-flex;align-items:center;gap:8px;margin-inline-end:6px' }, uiEl(ct.icon || 'folderSm'), ct.name),
      h('button', { class: 'pr', onclick: addApp }, '＋ ' + t('add')),
      h('button', { onclick: addFolder }, uiEl('folderSm'), ' ' + t('mp_folder')),
      h('button', { onclick: () => createCustomTabModal(ct) }, uiEl('tools'), ' ' + t('ct_edit')),
      h('span', { class: 'sp' }),
      h('button', { class: 'danger-btn', onclick: del }, uiEl('trash'), ' ' + t('ct_del'))
    ),
    tools.length ? h('div', { class: 'card', style: 'margin-bottom:12px' },
      h('h3', { style: 'margin:0 0 10px' }, t('ct_tools')),
      h('div', { class: 'tools-grid' },
        tools.map(([tk, ic], idx) => h('div', { class: 'ct-card-wrap' },
          h('button', { class: 'tool-card', style: 'width:100%', onclick: () => { ctSubTool = { ctId: ct.id, tool: tk }; render(); } },
            h('span', { class: 'tic' }, uiEl(ic)), h('b', {}, t(tk))
          ),
          h('div', { class: 'ct-mv-bar' },
            idx > 0 ? h('button', { onclick: e => { e.stopPropagation(); moveArr(ct.toolKeys, idx, -1); } }, '◀') : null,
            idx < tools.length - 1 ? h('button', { onclick: e => { e.stopPropagation(); moveArr(ct.toolKeys, idx, 1); } }, '▶') : null,
            h('button', { onclick: e => { e.stopPropagation(); ct.toolKeys = ct.toolKeys.filter(x => x !== tk); save(); render(); } }, '✕')
          )
        ))
      )
    ) : null,
    items.length
      ? h('div', { class: 'card' },
          h('div', { class: 'grid', style: '--z:56px' },
            items.map((it, idx) =>
              h('div', { class: 'ct-card-wrap' },
                h('div', { class: 'tile', 'data-iid': it.id, title: it.path,
                  oncontextmenu: e => { e.preventDefault(); e.stopPropagation(); popMenu(e, [[t('launch'), () => launch(it)], [t('ct_del'), () => { ct.itemIds = ct.itemIds.filter(x => x !== it.id); save(); render(); }]]); }
                }, icon(it, 52), h('span', { class: 'nm' }, dn(it))),
                h('div', { class: 'ct-mv-bar' },
                  idx > 0 ? h('button', { onclick: e => { e.stopPropagation(); moveArr(ct.itemIds, idx, -1); } }, '◀') : null,
                  idx < items.length - 1 ? h('button', { onclick: e => { e.stopPropagation(); moveArr(ct.itemIds, idx, 1); } }, '▶') : null
                )
              )
            )
          )
        )
      : (!tools.length ? h('div', { class: 'card empty' }, t('ct_empty')) : null)
  );
}

// ---------- monitor ----------
let _pingMs = null, _pingAt = 0;
async function pingTick() {
  try {
    const now = Date.now();
    if (now - _pingAt < 25000) return;
    _pingAt = now;
    const url = LICENSE_META_URL.replace(/\/$/, '').replace(/\/meta$/, '/health');
    let ms = null;
    try {
      const r = window.api && window.api.netPing ? await window.api.netPing(url) : null;
      if (r && r.ok && typeof r.ms === 'number') ms = r.ms;
    } catch {}
    if (ms == null) {
      const t0 = Date.now();
      try { await fetch(url, { method: 'HEAD', cache: 'no-store', mode: 'cors' }); ms = Date.now() - t0; }
      catch { try { await fetch(url, { method: 'HEAD', cache: 'no-store', mode: 'no-cors' }); ms = Date.now() - t0; } catch {} }
    }
    if (ms != null && ms !== _pingMs) { _pingMs = ms; paintMon(); }
  } catch {}
}
const pc = v => v == null ? t('na') : Math.round(v) + '%';
const B = n => { if (n == null) return t('na'); const u = ['B', 'KB', 'MB', 'GB', 'TB']; let i = 0; while (n >= 1024 && i < 4) { n /= 1024; i++; } return n.toFixed(i ? 1 : 0) + ' ' + u[i]; };
const temp = c => c == null ? t('na') : D.s.tf === 'F' ? Math.round(c * 9 / 5 + 32) + '°F' : Math.round(c) + '°C';
const bar = v => h('div', { class: 'bar' }, h('i', { style: `width:${v == null ? 0 : Math.min(100, v)}%` }));
const mcard = (ic, ti, main, sub, ...x) => h('div', { class: 'card mc' }, h('div', {}, ic + ' ' + ti), h('b', {}, main), h('small', {}, sub || ''), x);
function cards() {
  const S = D.s.sensors, m = mon || {}, c = [];
  const ovT = stableTemp('overallT', m.overallT != null ? m.overallT : (m.cpuT != null ? m.cpuT : (m.gpu && m.gpu.temp != null ? m.gpu.temp : (m.batt ? m.batt.temp : null))));
  const btT = stableTemp('battT', m.batt ? m.batt.temp : null);
  c.push(mcard('🌡', t('overall_temp'), temp(ovT), m.batt && m.batt.pct != null ? `${t('batt_lbl')}: ${m.batt.pct}%${m.batt.charging ? ' ⚡' : ''} · ${temp(btT)}` : (IS_ANDROID ? 'Android Thermal' : 'Composite CPU/GPU'), ovT != null ? bar(Math.min(100, ovT)) : null));
  if (m.appRamBytes) c.push(mcard('⚡', 'ESMAIRO Hub RAM', Math.round(m.appRamBytes / 1048576) + ' MB', D.s.lang === 'fa' ? 'مصرف واقعی خود برنامه (نه کل گوشی!)' : 'Actual app memory footprint', api.trimAppMemory ? h('button', { onclick: async () => { await api.trimAppMemory(); toast('Cache trimmed ✓'); } }, D.s.lang === 'fa' ? '🧹 آزادسازی حافظه کش' : '🧹 Trim Cache') : null));
  if (S.cpu) { const cT = stableTemp('cpuT', m.cpuT); c.push(mcard('💻', t('cpu'), pc(m.cpu), monInfo.cpu || t('na'), bar(m.cpu), h('div', {}, t('temp') + ': ' + temp(cT)))); }
  if (S.gpu) { const g = m.gpu || {}; const gT = stableTemp('gpuT', g.temp); c.push(mcard('🎮', t('gpu'), pc(g.load), monInfo.gpu || t('na'), bar(g.load), h('div', {}, t('temp') + ': ' + temp(gT)), h('div', {}, t('vram') + ': ' + (g.vu != null && g.vt ? `${Math.round(g.vu)} / ${Math.round(g.vt)} MB` : t('na'))))); }
  if (S.ram) { const r = m.ram; const p = r ? r.used / r.total * 100 : null; c.push(mcard('🧠', IS_ANDROID ? (D.s.lang === 'fa' ? 'رم کل گوشی (OS + همه اپ‌ها)' : 'Total Device RAM') : t('ram'), pc(p), r ? `${B(r.used)} / ${B(r.total)} · ${B(r.avail)} ${t('free')}` : t('na'), bar(p))); }
  if (S.disk) {
    const ds = m.disk || [];
    const ioSub = m.io ? `${t('readwrite')}: ${B(m.io.r)}/s · ${B(m.io.w)}/s`
      : (IS_ANDROID && ds[0] ? `${t('free')}: ${B(ds[0].size - ds[0].used)} / ${B(ds[0].size)}` : `${t('readwrite')}: ${t('na')}`);
    c.push(mcard('💾', t('disk'), ds[0] ? pc(ds[0].used / ds[0].size * 100) : t('na'), ioSub, ds.map(d => h('div', {}, `${d.mount} — ${B(d.size - d.used)} ${t('free')} / ${B(d.size)}`, bar(d.used / d.size * 100)))));
  }
  if (S.net) c.push(mcard('🌐', t('net'), m.net ? '↓ ' + B(m.net.d) + '/s' : t('na'), [m.net ? '↑ ' + B(m.net.u) + '/s' : '', _pingMs != null ? '🏓 ' + _pingMs + ' ms' : ''].filter(Boolean).join(' · ')));
  return c;
}
function paintMon() {
  if (document.hidden) return;
  pingTick();
  const S = D.s.sensors, m = mon || {}, ch = $('#chips'), mv = $('#mob-vitals');
  const ovT = stableTemp('overallT', m.overallT != null ? m.overallT : (m.cpuT != null ? m.cpuT : (m.gpu && m.gpu.temp != null ? m.gpu.temp : (m.batt ? m.batt.temp : null))));
  const appMb = m.appRamBytes ? Math.round(m.appRamBytes / 1048576) : null;
  const ramPct = m.ram && m.ram.total ? Math.round(m.ram.used / m.ram.total * 100) : null;
  const makePills = (withPct) => {
    const a = [];
    if (ovT != null) a.push(h('span', { class: tempCls(ovT) }, `🌡 ${temp(ovT)}`));
    if (S.cpu && m.cpu != null) a.push(h('span', {}, `CPU ${pc(m.cpu)}`));
    if (S.gpu && m.gpu && m.gpu.load != null) a.push(h('span', {}, `GPU ${pc(m.gpu.load)}`));
    if (appMb != null) a.push(h('span', { class: 'cool' }, `App ${appMb}MB`));
    if (withPct && ramPct != null) a.push(h('span', {}, `${IS_ANDROID ? 'Phone' : 'RAM'} ${ramPct}%`));
    else if (!appMb && S.ram && ramPct != null) a.push(h('span', {}, `RAM ${ramPct}%`));
    if (withPct && m.batt && m.batt.pct != null) a.push(h('span', {}, `${m.batt.charging ? '⚡' : '🔋'} ${m.batt.pct}%`));
    if (S.net && m.net) a.push(h('span', {}, `↓${B(m.net.d)}/s`));
    if (_pingMs != null) a.push(h('span', {}, `🏓${_pingMs}ms`));
    if (!a.length) a.push(h('span', {}, '🌡 …'));
    return a;
  };
  if (ch) { ch.replaceChildren(...makePills(false)); localizeTree(ch); }
  if (mv) { mv.replaceChildren(...makePills(true)); localizeTree(mv); }
  const p = $('#mpanel'); if (p) { p.replaceChildren(...cards()); localizeTree(p); }
  const g = $('#mtab'); if (g) { g.replaceChildren(...cards()); localizeTree(g); }
}

// ---------- settings ----------
const row = (l, c) => h('div', { class: 'srow' }, h('label', {}, l), c);
const chk = (v, on) => h('input', { type: 'checkbox', checked: v, onchange: e => on(e.target.checked) });
function licenseSec() {
  const act = isLicensed(), cnt = userAddedCount(), maxA = freeMaxApps();
  const expText = !act ? '' : (LIC.expires ? fmtD(new Date(LIC.expires).getTime()) : t('lic_unlimited'));
  return h('section', { class: 'card lic-card-set' },
    h('h3', {}, '🔑 ' + t('lic_title')),
    h('div', { class: 'lic-status-row' },
      h('span', { class: 'lic-pill ' + (act ? 'pro' : 'free') }, act ? ('✓ ' + (LIC.licensed ? t('licensed') : t('cmp_trial'))) : ('🔒 ' + t('free_mode'))),
      act ? h('small', { class: 'mono', style: 'opacity:.78;direction:ltr;unicode-bidi:isolate' }, LIC.keyMasked || '') : h('small', {}, `${t('lic_quota')}: ${cnt} / ${maxA}`)
    ),
    h('p', { style: 'margin:0 0 10px;font-size:12.5px;color:var(--mu);line-height:1.55' }, act ? t('lic_active_desc') : t('lic_free_desc')),
    act ? h('div', { style: 'font-size:12.5px;margin-bottom:10px;display:flex;gap:14px;flex-wrap:wrap' },
      h('span', {}, t('lic_plan') + ': ', h('b', {}, (LIC.plan || 'pro').toUpperCase())),
      h('span', {}, t('lic_expires') + ': ', h('b', {}, expText))
    ) : null,
    h('div', { class: 'row' },
      h('button', { class: 'pr', onclick: () => showLicenseModal() }, act ? t('lic_change') : t('lic_activate')),
      h('button', { onclick: async () => { const s = await api.licenseStatus(true); if (s) { LIC = s; render(); toast(t('done')); } } }, t('lic_refresh')),
      act ? h('button', { onclick: async () => { if (await yes(t('lic_remove') + '?')) { const r = await api.licenseClear(); if (r && r.status) LIC = r.status; if (TOOL_KEYS.has(tab)) tab = 'tools'; render(); toast(t('lic_removed')); } } }, t('lic_remove')) : null
    )
  );
}
async function showFactoryResetModal() {
  const inclLic = h('input', { type: 'checkbox' });
  const ok = await modal(t('fr_title'), h('div', { class: 'frm' },
    h('p', { style: 'margin:0;font-size:13px;line-height:1.6;color:var(--mu)' }, t('fr_desc')),
    h('p', { style: 'margin:0;font-size:13px;font-weight:600;color:#f87171' }, t('fr_confirm')),
    h('label', { style: 'display:flex;align-items:center;gap:8px;font-size:12.5px;cursor:pointer;margin-top:4px' }, inclLic, ' ' + t('fr_incl_lic'))
  ), [[t('cancel'), false], [t('fr_btn'), true, 'danger-btn']]);
  if (!ok) return;
  try { clearTimeout(st); } catch {}
  try { stopEl('video'); } catch {}
  try { stopEl('music'); } catch {}
  try { if (FXSTOP) { FXSTOP(); FXSTOP = null; } } catch {}
  try { await api.streamStop(); } catch {}
  const r = await api.factoryReset(inclLic.checked);
  if (!r || !r.ok) { toast((r && r.error) || 'Error'); return; }
  try { localStorage.clear(); sessionStorage.clear(); } catch {}
  if (IS_ANDROID && typeof api.inlineClose === 'function') BR.tabs.forEach(x => api.inlineClose(x.id));
  BR.tabs = []; BR.cur = [-1, -1]; BR.init = 0; BR.closed = []; BR.media = [];
  MP.video.pend = null; MP.video.subs = []; MP.video.audioTracks = []; MP.video.audioIdx = -1; MP.video.streamOffset = 0; MP.video.col = new Set(); MP.video.q = '';
  MP.music.pend = null; MP.music.lyrics = null; MP.music.lyrOpen = false; MP.music.col = new Set(); MP.music.q = '';
  if (r.license) LIC = r.license;
  const keepLang = D.s.lang;
  D = DEF(); D.s.lang = keepLang; seed(); save();
  api.prefs(D.s); api.monCfg(D.s.interval * 1000, D.s.sensors); api.adblock(D.b.adblock);
  api.brandingRefresh().catch(() => {});
  tab = 'home'; render(); toast(t('fr_done'));
}
// Separate numeric hour/minute selectors keep the format 24-hour on every OS locale.
function themeTimeControl(key, S) {
  const fallback = key === 'from' ? '07:00' : '19:00';
  const raw = (S.themeAuto && S.themeAuto[key]) || fallback;
  const parts = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(raw) || /^([01]\d|2[0-3]):([0-5]\d)$/.exec(fallback);
  const choose = (index, value) => {
    const h0 = index === 0 ? value : parts[1], m0 = index === 1 ? value : parts[2];
    S.themeAuto = { ...(S.themeAuto || {}), [key]: h0 + ':' + m0 };
    S.theme = 'auto'; save(); render();
  };
  const opts = n => Array.from({length:n}, (_,i) => { const v=String(i).padStart(2,'0'); return h('option', { value:v }, v); });
  const hour = h('select', { 'aria-label': 'Hour (00–23)', value:parts[1], onchange:e => choose(0,e.target.value) }, ...opts(24));
  const minute = h('select', { 'aria-label': 'Minute (00–59)', value:parts[2], onchange:e => choose(1,e.target.value) }, ...opts(60));
  hour.value = parts[1]; minute.value = parts[2];
  return h('span', { class:'theme-time', dir:'ltr' }, hour, ':', minute);
}
const openSettingsSections = new Set();
function settings() {
  const S = D.s, set = (k, v, r = true) => { S[k] = v; save(); if (r) render(); };
  const L = (en,fa,ar) => S.lang === 'fa' ? fa : S.lang === 'ar' ? ar : en;
  const sec = (ti, ...r) => h('section', { class: 'card' }, h('h3', {}, ti), r);
  const proGate = fn => async () => { if (!isLicensed()) { showLicenseModal(t('lic_pro_only')); return; } await fn(); };
  const page = h('div', { class: 'set' },
    licenseSec(),
    launcherModeSec(),
    sec('🎨 ' + t('wp_title'), row('', h('button', { class: 'pr', onclick: () => { tab = 'look'; render(); } }, t('l_bg_open')))),
    sec(t('g_general'),
      row(t('pray'), h('div', { class: 'row' }, ...['pray', 'compass', 'qibla'].map(k => h('button', { onclick: () => { tab = k; render(); } }, t(k))))),
      row(t('language'), sel([['en', 'English'], ['fa', 'فارسی'], ['ar', 'العربية']], S.lang, v => set('lang', v))),
      row(t('l_nav'), sel([['bottom', t('l_bottom')], ['top', t('l_top')], ['side', t('l_side')]], D.look.layout.nav || (IS_ANDROID ? 'bottom' : 'side'), v => { D.look.layout.nav = v; D.look._mobNavSet = 1; save(); render(); })),
      row(t('cal_sys'), sel([['auto', t('cal_auto')], ['persian', t('cal_persian')], ['islamic-umalqura', t('cal_hijri')], ['gregory', t('cal_greg')]], S.cal || 'auto', v => set('cal', v))),
      row(t('theme'), sel([['system', t('th_system')], ['auto', t('th_auto')], ['dark', t('th_dark')], ['light', t('th_light')]], S.theme, v => set('theme', v))),
      ...[
        row(t('th_auto'), h('div', { class: 'row', style: 'flex:1;gap:14px' },
          h('label', { style: 'display:flex;align-items:center;gap:6px' }, t('th_auto_from'), themeTimeControl('from', S)),
          h('label', { style: 'display:flex;align-items:center;gap:6px' }, t('th_auto_to'), themeTimeControl('to', S)),
          h('label', { style: 'display:flex;align-items:center;gap:6px;font-size:12.5px' }, chk(Boolean(S.themeAuto && S.themeAuto.useLoc), async v => { S.themeAuto = { ...(S.themeAuto || {}), useLoc: v }; S.theme = 'auto'; save(); render(); if (v) { try { const g = await api.geo(); if (g && Number.isFinite(g.lat) && Number.isFinite(g.lon)) { D.weather = D.weather || {}; D.weather.loc = { ...(D.weather.loc || {}), lat: g.lat, lon: g.lon }; save(); render(); } else toast(t('th_loc_fail')); } catch { toast(t('th_loc_fail')); } } }), ' ' + t('th_auto_loc'))
        )),
        row('', h('small', { class: 'mu', style: 'line-height:1.6' }, t('th_auto_note')))
      ],
      ...(IS_ANDROID ? [row(t('autostart'), chk(S.autostart, v => { set('autostart', v, false); }))] : [row(t('tray'), chk(S.tray, v => { set('tray', v, false); api.prefs(S); })), row(t('autostart'), chk(S.autostart, v => { set('autostart', v, false); api.prefs(S); }))]), row(t('s_eco'), sel([['auto', t('eco_auto')], ['on', t('eco_on')], ['off', t('eco_off')]], S.eco, v => { set('eco', v, false); applyEco(); }))),
    sec(t('home'), row(t('cols'), colBtns()), row(t('defview'), sel(VIEWS.map(v => [v, t('v_' + v)]), S.view, v => set('view', v, false))),
      ...D.widgets.map(w => row(wt(w), chk(!w.hidden, v => { w.hidden = !v; save(); }))), row('', h('button', { onclick: resetLayout }, t('resetlayout')))),
    sec(t('monitor'), row(t('interval'), sel([2, 3, 5, 10, 30].map(n => [String(n), String(n)]), String(S.interval), v => { set('interval', +v, false); api.monCfg(+v * 1000, D.s.sensors); })),
      row(t('tunit'), sel([['C', '°C'], ['F', '°F']], S.tf, v => set('tf', v))),
      row(t('sensors'), h('div', { class: 'row' }, ['cpu', 'gpu', 'ram', 'disk', 'net'].map(k => h('label', {}, chk(S.sensors[k], v => { S.sensors[k] = v ? 1 : 0; save(); api.monCfg(S.interval * 1000, S.sensors); paintMon(); }), ' ' + t(k)))))),
    sec(t('apps'), row(t('dupes'), chk(S.dupes, v => set('dupes', v, false))), ...(IS_ANDROID ? [] : [row(t('s_pcin'), sel([['workspace', t('s_wsp')], ['windows', t('s_winx')]], S.pcIn, v => set('pcIn', v, false)))]), row(t('s_webopen'), sel([['builtin', t('s_inbr')], ['system', t('s_sysbr')]], S.webOpen, v => set('webOpen', v, false))), row(t('defsort'), sel(SORTS.map(v => [v, t('o_' + v)]), S.sort, v => set('sort', v, false)))),
    ...(IS_ANDROID ? [] : [gsyncSec(), defAppsSec()]),
    sec(t('data') + (!isLicensed() ? ' (Pro)' : ''), h('div', { class: 'row' },
      h('button', { onclick: proGate(async () => { if (await api.jsonSave(D)) toast(t('done')); }) }, (!isLicensed() ? '🔒 ' : '') + t('backup')),
      h('button', { onclick: proGate(async () => { const o = await api.jsonOpen(); if (!o) return; if (o.__error || !Array.isArray(o.items)) return toast(t('invalid')); applyLoaded(o); save(); api.prefs(D.s); api.monCfg(D.s.interval * 1000, D.s.sensors); render(); }) }, (!isLicensed() ? '🔒 ' : '') + t('restore')),
      h('button', { onclick: proGate(async () => { const o = await api.jsonOpen(); if (!o || o.__error) return o && toast(t('invalid')); let n = 0; for (const [k, v] of Object.entries(o)) if (typeof v === 'string') n += await addPaths([v], { name: k }); toast('+' + n); }) }, (!isLicensed() ? '🔒 ' : '') + t('imp')),
      h('button', { onclick: async () => { if (await yes(t('reset') + '?')) { D = DEF(); seed(); save(); render(); } } }, t('reset')))),
    h('section', { class: 'card danger-card' },
      h('h3', {}, uiEl('trash'), ' ' + t('fr_title')),
      h('p', { style: 'margin:0 0 12px;font-size:12.5px;color:var(--mu);line-height:1.6' }, t('fr_desc')),
      h('div', { class: 'row' },
        h('button', { class: 'danger-btn', onclick: showFactoryResetModal }, uiEl('trash'), ' ' + t('fr_btn'))
      )
    ),
    h('section', { class: 'card app-footer-brand' },
      h('div', { class: 'app-ver' }, `${t('app_version')}: ESMAIRO Hub ${APP_VER}`),
      h('div', { class: 'app-powered', dir: 'auto' }, brandingText())
    ));
  [...page.children].forEach((section, index) => {
    if (section.classList.contains('app-footer-brand')) return;
    const heading = section.querySelector('h3');
    const label = heading ? heading.textContent.trim() : (index === 0 ? t('license') : t('g_general'));
    if (heading) heading.remove();
    [...section.children].filter(el => el.classList.contains('srow')).forEach((item, rowIndex) => {
      const title = item.firstElementChild;
      if (!title || !title.textContent.trim()) return;
      const key = index + ':' + rowIndex;
      const option = h('details', {class:'settings-option', open:openSettingsSections.has(key)}, h('summary',{},title.textContent.trim()));
      option.addEventListener('toggle', () => { if (option.open) openSettingsSections.add(key); else openSettingsSections.delete(key); });
      title.remove(); item.replaceWith(option); option.append(item);
    });
    const details = h('details', {class:'settings-section', open:openSettingsSections.has(index)}, h('summary',{},label));
    details.addEventListener('toggle', () => { if (details.open) openSettingsSections.add(index); else openSettingsSections.delete(index); });
    page.replaceChild(details, section); details.append(section);
  });
  page.prepend(h('section',{class:'card settings-workspace-control'},
    h('div',{},h('b',{},L('Tool display','نمایش ابزارها','عرض الأدوات')),h('p',{},L('Apply fullscreen or windowed mode to all tools. Individual tools can still be changed.','تمام ابزارها را یکجا تمام‌صفحه یا پنجره‌ای کنید؛ تنظیم جداگانه هر ابزار هم امکان‌پذیر است.','تطبيق ملء الشاشة أو الوضع العادي على كل الأدوات مع إمكانية تغيير كل أداة.'))),
    h('button',{class:'tool-default-toggle',type:'button','aria-pressed':String(S.toolWorkspaceDefault !== false),onclick:()=>{S.toolWorkspaceDefault = S.toolWorkspaceDefault === false; S.toolWorkspace = {}; save(); render();}}, S.toolWorkspaceDefault !== false ? L('Fullscreen on','تمام‌صفحه روشن','ملء الشاشة مفعّل') : L('Fullscreen off','تمام‌صفحه خاموش','ملء الشاشة متوقف'))));
  page.prepend(workspacePageHeader(t('settings'), L('Personalize your workspace and manage your preferences.','محیط کار و تنظیمات برنامه را مطابق سلیقه‌تان مدیریت کنید.','خصص مساحة العمل وأدر تفضيلاتك.'), 'settings'));
  return page;
}
async function clockDlg() {
  const zones = (Intl.supportedValuesOf ? Intl.supportedValuesOf('timeZone') : []), cur = D.s.lang;
  const lc = chk(D.s.local, v => { D.s.local = v; save(); tickClock(); });
  const z = sel(zones.map(x => [x, x]), D.s.tzl[cur], v => { D.s.tzl[cur] = v; save(); tickClock(); });
  await modal(t('tz'), h('div', { class: 'frm' }, h('small', {}, t('clocknote2')), h('label', {}, t('tzfor') + ': '), z, h('label', {}, lc, ' ' + t('tzlocal')), IS_ANDROID ? null : h('button', { onclick: () => api.openDate() }, t('opendate'))), [[t('done'), true, 'pr']]);
}
function tickClock() {
  const e = $('#clk'); if (!e || document.hidden) return; const z = tzv(), d = new Date();
  const time = fmtc({ hour:'2-digit', minute:'2-digit', second:'2-digit', hourCycle:'h23' }, z).format(d);
  const date = fmtc({ dateStyle: 'full' }, z).format(d) + (z ? ' · ' + z : '');
  const heroTime = $('#dashboard-clock'), heroDate = $('#dashboard-date');
  if (heroTime) heroTime.textContent = fmtc({ hour:'2-digit', minute:'2-digit', hourCycle:'h23' }, z).format(d);
  if (heroDate) heroDate.textContent = date;
  if (!e.firstChild) e.replaceChildren(h('b', {}, time), h('span', {}, date));
  else { if (e.firstChild.textContent !== time) e.firstChild.textContent = time; if (e.lastChild.textContent !== date) e.lastChild.textContent = date; }
}

// ---------- media players (video + music: fast, nested tree, lyrics, VLC-style embedded audio track switch) ----------
const MEXT = {
  video: ['.mp4', '.mkv', '.webm', '.avi', '.mov', '.m4v', '.wmv', '.ts', '.mpg', '.mpeg', '.flv', '.vob', '.3gp', '.ogv', '.asf', '.m2ts', '.mts'],
  music: ['.mp3', '.flac', '.wav', '.ogg', '.m4a', '.aac', '.opus', '.wma', '.aiff', '.aif', '.alac', '.ac3', '.eac3', '.dts', '.ape', '.wv', '.mka', '.amr', '.mp2', '.mp1', '.weba', '.caf', '.tta', '.mpc', '.tak']
};
const MP = {
  video: { el: null, pend: null, subs: [], embSubs: [], sub: -1, msg: '', col: new Set(), q: '', audioTracks: [], audioIdx: -1, streamOffset: 0, duration: 0, switching: false, compat: false, _compatTried: false, extAudio: null, extAudioName: '' },
  music: { el: null, pend: null, col: new Set(), q: '', lyrics: null, lyrOpen: false, lyrIdx: -1, transcode: false, streamOffset: 0, duration: 0, switching: false, _compatTried: false }
};
const _furlC = new Map();
const mkey = p => String(p || '').toLowerCase(), bn = p => {
  const s = String(p || '');
  if (s.includes('__esmairo_uri?')) {
    try { const nm = new URL(s).searchParams.get('name'); if (nm) return nm; } catch {}
  }
  return s.split(/[\\/]/).pop();
};
// Older versions shared resume positions across both players. Preserve each
// legacy position for both kinds, then maintain independent values thereafter.
const posKey = (kind, path) => '@' + kind + ':' + mkey(path);
function migrateMediaPositions(value) {
  const pos = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  for (const [key, state] of Object.entries(pos)) {
    if (key.startsWith('@music:') || key.startsWith('@video:')) continue;
    for (const kind of ['music', 'video']) {
      const dst = '@' + kind + ':' + key;
      if (!(dst in pos)) pos[dst] = state && typeof state === 'object' ? {...state} : state;
    }
    delete pos[key];
  }
  return pos;
}
const fmtT = s => { s = isFinite(s) ? Math.max(0, Math.floor(s)) : 0; const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
const fileUrl = p => {
  if (!p) return '';
  if (/^(https?:|blob:|data:|file:|content:)/i.test(String(p))) return String(p);
  let u = _furlC.get(p); if (!u) { u = 'file:///' + encodeURI(p.replace(/\\/g, '/')).replace(/[#?]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase()); if (_furlC.size > 4000) _furlC.clear(); _furlC.set(p, u); } return u;
};
const svg = (d, st) => `<svg viewBox="0 0 24 24" width="20" height="20" ${st ? 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"' : 'fill="currentColor"'}><path d="${d}"/></svg>`;
const ICO = { stop: svg('M6 6h12v12H6z'), play: svg('M8 5v14l11-7z'), pause: svg('M6 5h4v14H6zM14 5h4v14h-4z'), prev: svg('M6 6h2v12H6zM9.5 12L18 6v12z'), next: svg('M16 6h2v12h-2zM6 6l8.5 6L6 18z'),
  back: svg('M3 12a9 9 0 109-9M3 4v5h5', 1), fwd: svg('M21 12a9 9 0 11-9-9M21 4v5h-5', 1), vol: svg('M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 010 6M18.5 6.5a8 8 0 010 11', 1),
  fs: svg('M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', 1), shuf: svg('M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3M18 14l3 3-3 3', 1), rep: svg('M4 11V9a3 3 0 013-3h11M15 3l3 3-3 3M20 13v2a3 3 0 01-3 3H6M9 21l-3-3 3-3', 1), cc: svg('M4 5h16v12H8l-4 3zM8 10h8M8 13h5', 1),
  mute: svg('M4 9v6h4l5 4V5L8 9zM17 9l4 6M21 9l-4 6', 1), pip: svg('M3 5h18v14H3zM12 12h7v5h-7z', 1), moon: svg('M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z', 1),
  scene: svg('M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6', 1), style: svg('M12 3a9 9 0 100 18c1.5 0 2-1 1.5-2.2-.5-1.2.3-2.3 1.7-2.3H18a3 3 0 003-3A9 9 0 0012 3z', 1),
  lyr: UI_ICO.lyrics, aud: UI_ICO.audioTrack };
const ib = (html, fn, cls, id, title) => h('button', { class: 'rb ' + (cls || ''), id, title, onclick: fn, html });

const isStreaming = k => (k === 'video' && (MP.video.audioIdx >= 0 || MP.video.compat)) || (k === 'music' && MP.music.transcode);
function trueDur(k) {
  const S = MP[k], el = S.el;
  if (isStreaming(k) && S.duration > 0) return S.duration;
  return el && isFinite(el.duration) && el.duration > 0 ? el.duration : (S.duration > 0 ? S.duration : 0);
}
function trueCur(k) {
  const S = MP[k], el = S.el;
  if (k === 'video' && S.native) return S.nativeTime || 0;
  if (!el) return 0;
  return (isStreaming(k) ? (S.streamOffset || 0) : 0) + (isFinite(el.currentTime) ? el.currentTime : 0);
}
function seekTrue(k, sec) {
  const S = MP[k], M = D.media[k], el = S.el;
  if (k === 'video' && S.native) { api.inlineVideoCommand('seek', Math.max(0, sec)); return; }
  if (!el) return;
  const dur = trueDur(k);
  const tgt = Math.max(0, Math.min(dur > 0 ? dur : 1e9, sec));
  if (k === 'music' && S.transcode && M.i >= 0) {
    startCompatStream('music', M.list[M.i], tgt, !el.paused, false);
    return;
  }
  if (k === 'video' && (S.audioIdx >= 0 || S.compat) && M.i >= 0) {
    if (S.compat) startCompatStream('video', M.list[M.i], tgt, !el.paused, false);
    else startAudioStream(M.list[M.i], S.audioIdx, tgt, !el.paused);
    return;
  }
  el.currentTime = tgt;
  if (k === 'video' && S.extAudio) { try { S.extAudio.currentTime = tgt; } catch {} }
}

function parseVtt(txt) {
  const out = [];
  for (const b of String(txt).replace(/\r/g, '').split(/\n\n+/)) {
    const L = b.split('\n'), k = L.findIndex(l => l.includes('-->')); if (k < 0) continue;
    const m = L[k].match(/(?:(\d+):)?(\d+):(\d+)[.,](\d+)\s*-->\s*(?:(\d+):)?(\d+):(\d+)[.,](\d+)/); if (!m) continue;
    const T2 = (a, b2, c, d) => (+a || 0) * 3600 + +b2 * 60 + +c + +('0.' + d);
    out.push({ s: T2(m[1], m[2], m[3], m[4]), e: T2(m[5], m[6], m[7], m[8]), x: L.slice(k + 1).join('\n').replace(/\{\\[^}]*\}/g, '') });
  }
  return out;
}
function parseLrc(txt) {
  const raw = String(txt || '').replace(/\r/g, '').trim();
  if (!raw) return { text: '', lines: [], synced: false };
  const timed = [];
  for (const line of raw.split('\n')) {
    const tags = [...line.matchAll(/\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g)];
    if (!tags.length) continue;
    const clean = line.replace(/\[[^\]]+\]/g, '').trim();
    if (!clean) continue;
    for (const tg of tags) {
      const ms = tg[3] ? +('0.' + tg[3]) : 0;
      timed.push({ t: (+tg[1]) * 60 + (+tg[2]) + ms, x: clean });
    }
  }
  if (timed.length >= 2) {
    timed.sort((a, b) => a.t - b.t);
    return { text: raw, lines: timed, synced: true };
  }
  return { text: raw, lines: raw.split('\n').map(x => ({ t: -1, x })), synced: false };
}
function savePos(k, force = false) {
  const S = MP[k], M = D.media[k], el = S.el; if ((!el && !(k === 'video' && S.native)) || S.pend || M.i < 0) return;
  const p = M.list[M.i], d = trueDur(k), c = trueCur(k); if (!p || !isFinite(d) || !d) return;
  const prev = D.media.pos[posKey(k, p)];
  if (!force && prev && Math.abs(prev.t - c) < 2) return;
  if ((el && el.ended) || c < 5 || d - c < 10) delete D.media.pos[posKey(k, p)]; else D.media.pos[posKey(k, p)] = { t: c, d, at: Date.now() };
  const ks = Object.keys(D.media.pos); if (ks.length > 500) ks.sort((a, b) => D.media.pos[a].at - D.media.pos[b].at).slice(0, ks.length - 500).forEach(x => delete D.media.pos[x]);
  save();
}
function stopExtAudio() {
  const S = MP.video;
  if (S.extAudio) { try { S.extAudio.pause(); S.extAudio.removeAttribute('src'); S.extAudio.load(); } catch {} S.extAudio = null; }
  S.extAudioName = '';
}
function stopEl(k) {
  const S = MP[k];
  if (IS_ANDROID && k === 'video' && S.native && api.inlineVideoStop) { document.documentElement.classList.remove('native-video-fullscreen'); api.inlineVideoFullscreen(false); api.inlineVideoStop(); S.native = false; S.duration = 0; S.nativeTime = 0; }
  if (k === 'video') { if (api.streamStop) api.streamStop('video').catch(() => {}); stopExtAudio(); S.audioIdx = -1; S.compat = false; S._compatTried = false; S.streamOffset = 0; S.switching = false; }
  else { if (IS_ANDROID && api.musicSessionStop) api.musicSessionStop(); if ((S.transcode || S.switching) && api.streamStop) api.streamStop('music').catch(() => {}); S.transcode = false; S._compatTried = false; S.streamOffset = 0; S.duration = 0; S.switching = false; }
  const oldEl = S.el; S.el = null;
  if (oldEl) { try { oldEl.pause(); oldEl.removeAttribute('src'); oldEl.load(); oldEl.remove(); } catch {} }
}
const toggleFs = () => { const w = $('#vw'); if (document.fullscreenElement) document.exitFullscreen(); else if (w) w.requestFullscreen(); };

function updateLyrHighlight() {
  const S = MP.music;
  if (!S.lyrOpen || !S.lyrics || !S.lyrics.synced || !S.el) return;
  const c = trueCur('music'), lines = S.lyrics.lines;
  let idx = -1;
  for (let i = 0; i < lines.length; i++) { if (lines[i].t <= c + 0.15) idx = i; else break; }
  if (idx === S.lyrIdx) return;
  const prev = S.lyrIdx >= 0 ? document.getElementById('ly-' + S.lyrIdx) : null;
  if (prev) prev.classList.remove('act');
  S.lyrIdx = idx;
  const cur = idx >= 0 ? document.getElementById('ly-' + idx) : null;
  if (cur) { cur.classList.add('act'); try { cur.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch {} }
}

function updUI(k) {
  const S = MP[k], el = S.el, g = x => $('#' + k + '-' + x), sk = g('seek'); if (!sk) return;
  const d = trueDur(k), c = trueCur(k);
  let b = 0; try { if (el && el.buffered.length) b = (isStreaming(k) ? (S.streamOffset || 0) : 0) + el.buffered.end(el.buffered.length - 1); } catch {}
  if (!S.seeking) { sk.max = d || 0; sk.value = c; sk.style.setProperty('--p', (d ? Math.min(100, c / d * 100) : 0) + '%'); }
  sk.style.setProperty('--b', (d ? Math.min(100, b / d * 100) : 0) + '%');
  const ce = g('cur'), te = g('tot'), le = g('left');
  const cs = locDigits(fmtT(c)), ts = locDigits(fmtT(d));
  if (ce && ce.textContent !== cs) ce.textContent = cs;
  if (te && te.textContent !== ts) te.textContent = ts;
  if (le) { const lv = locDigits(fmtT(Math.max(0, d - c))) + ' ' + t('m_left'); if (le.textContent !== lv) le.textContent = lv; }
  const pb = g('play'); if (pb) { const want = (el && !el.paused) || (k === 'video' && S.native && S.nativePlaying) ? ICO.pause : ICO.play; if (pb._ic !== want) { pb._ic = want; pb.innerHTML = want; } }
  const mb = g('mute'); if (mb) { const want = el && (el.muted || el.volume === 0) ? ICO.mute : ICO.vol; if (mb._ic !== want) { mb._ic = want; mb.innerHTML = want; } }
  const en = g('end'); if (en) { const ev = d && el && !el.paused ? t('m_end') + ' ' + locDigits(fmtc({ timeStyle: 'short' }, tzv()).format(Date.now() + Math.max(0, d - c) / (el.playbackRate || 1) * 1000)) : ''; if (en.textContent !== ev) en.textContent = ev; }
  const sp = g('spd'); if (sp) { const sv = locDigits((S.rate || 1) + '×'); if (sp.textContent !== sv) sp.textContent = sv; }
  if (k === 'music') updateLyrHighlight();
}

function attachMediaListeners(k, el) {
  const S = MP[k], M = D.media[k];
  const on = (ev, f) => el.addEventListener(ev, () => { if (S.el === el) f(); });
  on('timeupdate', () => {
    const n = Date.now();
    if (n - (S.uiTs || 0) >= 220) { S.uiTs = n; updUI(k); }
    if (k === 'music' && IS_ANDROID && n - (S.nativeStateTs || 0) > 4000) { S.nativeStateTs = n; syncNativeMusic(); }
    if (n - (S.ts || 0) > 15000) { S.ts = n; savePos(k); }
    if (k === 'video' && S.extAudio && !el.paused && Math.abs(S.extAudio.currentTime - el.currentTime) > 0.35) {
      try { S.extAudio.currentTime = el.currentTime; } catch {}
    }
  });
  on('pause', () => { if (k === 'music') syncNativeMusic(); S.pausedAt = Date.now(); savePos(k, true); updUI(k); if (k === 'video' && S.extAudio) S.extAudio.pause();
    if (k === 'music' && activeToolKey() !== 'music') { const pp = document.getElementById('mp-pill'); if (pp) pp.remove(); } });
  on('play', () => {
    if (k === 'music' && activeToolKey() !== 'music' && !document.getElementById('mp-pill')) {
      const clkE = document.getElementById('clk');
      if (clkE && clkE.parentElement) clkE.insertAdjacentElement('afterend', mpPillEl());
    }
    // Resume the existing decoder and buffered data without a forced seek or
    // transcoder restart. Both can make a paused film take a long time to return.
    S.pausedAt = 0;
    updUI(k);
    updateMediaSession(k);
    if (k === 'music') syncNativeMusic();
    if (k === 'video' && S.extAudio) { S.extAudio.currentTime = el.currentTime; S.extAudio.play().catch(() => {}); }
  });
  on('durationchange', () => updUI(k));
  on('ratechange', () => { S.rate = el.playbackRate; if (k === 'video' && S.extAudio) S.extAudio.playbackRate = el.playbackRate; updUI(k); });
  on('volumechange', () => { S.vol = el.volume; if (k === 'video' && S.extAudio) { S.extAudio.volume = el.volume; S.extAudio.muted = el.muted; } updUI(k); });
  on('seeked', () => { if (k === 'music') syncNativeMusic(); if (k === 'video' && S.extAudio) { try { S.extAudio.currentTime = el.currentTime; } catch {} } updUI(k); });
  on('error', () => {
    if (S.switching) return;
    const curFile = M.list[M.i];
    if (IS_ANDROID && k === 'video' && curFile && typeof api.openNativePlayer === 'function') {
      const fUrl = fileUrl(curFile);
      const plJson = JSON.stringify(M.list.map(x => ({ u: fileUrl(x), t: mediaTitleOf(x) })));
      api.openNativePlayer(fUrl, mediaTitleOf(curFile), plJson, Math.max(0, M.i));
      toast(t('playing_native'));
      return;
    }
    if (!IS_ANDROID && curFile && !S._compatTried && typeof api.streamStart === 'function') {
      const pos = trueCur(k) || 0;
      startCompatStream(k, curFile, pos, true, true);
      return;
    }
    if (k === 'video' && S.audioIdx >= 0 && !S.compat) {
      toast(t('aud_err'));
      switchAudioTrack(-1);
      return;
    }
    S.err = curFile; if (activeToolKey() === k) render();
  });
  on('ended', () => {
    if (k === 'video' && S.switching) return;
    savePos(k, true);
    if (S.rep === 'one') { seekTrue(k, 0); el.play().catch(() => {}); return; }
    const autoOn = D.s.autoNext !== false;
    if (!autoOn && S.rep !== 'all') { updUI(k); return; }
    if (!mediaQueueStep(k, 1, S.rep === 'all')) updUI(k);
  });
  if (k === 'video') {
    // Do NOT toggle play/pause on single click — user explicitly requested clicking on video does nothing!
    el.addEventListener('dblclick', toggleFs);
    el.addEventListener('contextmenu', e => openVideoContextMenu(e));
  }
}

function activeMediaKey() {
  const ak = activeToolKey();
  // A transport key on a visible player targets that player, even when the
  // other player is concurrently playing. Background fallback is unchanged.
  if (ak === 'video' && (MP.video.el || MP.video.native)) return 'video';
  if (ak === 'music' && MP.music.el) return 'music';
  if (MP.music.el && !MP.music.el.paused && !MP.music.el.ended) return 'music';
  if ((MP.video.native && MP.video.nativePlaying) || (MP.video.el && !MP.video.el.paused && !MP.video.el.ended)) return 'video';
  if (MP.music.el) return 'music';
  if (MP.video.el || MP.video.native) return 'video';
  return null;
}
function mediaStep(k, d) { mediaQueueStep(k, d, true); }

function syncNativeMusic() {
  if (!IS_ANDROID || !api.musicSessionUpdate) return;
  const el = MP.music.el, M = D.media.music, cur = M && M.i >= 0 ? M.list[M.i] : null;
  if (!el || !cur) return;
  api.musicSessionUpdate(bn(cur), !el.paused, trueCur('music'), trueDur('music'));
}
window.__esmairoMusicAction = action => {
  const el = MP.music.el; if (!el) return;
  if (action === 'play') el.play().catch(() => {});
  else if (action === 'pause') el.pause();
  else if (action === 'stop') stopMusicPlayback();
  else if (action === 'next') mediaStep('music', 1);
  else if (action === 'previous') mediaStep('music', -1);
  else if (action === 'forward') seekTrue('music', trueCur('music') + 10);
  else if (action === 'rewind') seekTrue('music', trueCur('music') - 10);
  else if (action.startsWith('seek:')) { const value = Number(action.slice(5)); if (Number.isFinite(value)) seekTrue('music', value); }
};
let mediaSessionOwner = null;
function updateMediaSession(k) {
  try {
    if (!('mediaSession' in navigator)) return;
    const M = D.media[k], cur = M && M.i >= 0 ? M.list[M.i] : null;
    mediaSessionOwner = k;
    if (cur && typeof MediaMetadata !== 'undefined') navigator.mediaSession.metadata = new MediaMetadata({title:bn(cur)});
    navigator.mediaSession.setActionHandler('play', () => { if (MP[k].el) MP[k].el.play().catch(() => {}); else if (D.media[k].i >= 0) playIdx(k, D.media[k].i); });
    navigator.mediaSession.setActionHandler('pause', () => { if (MP[k].el) MP[k].el.pause(); });
    navigator.mediaSession.setActionHandler('previoustrack', () => mediaStep(k, -1));
    navigator.mediaSession.setActionHandler('nexttrack', () => mediaStep(k, 1));
    try { navigator.mediaSession.setActionHandler('stop', () => { if (k === 'music') stopMusicPlayback(); }); } catch {}
    const seekBy = delta => { if (MP[k].el) seekTrue(k, Math.max(0, trueCur(k) + delta)); };
    try { navigator.mediaSession.setActionHandler('seekbackward', e => seekBy(-(e.seekOffset || 10))); } catch {}
    try { navigator.mediaSession.setActionHandler('seekforward', e => seekBy(e.seekOffset || 10)); } catch {}
    try { navigator.mediaSession.setActionHandler('seekto', e => { if (Number.isFinite(e.seekTime)) seekTrue(k, e.seekTime); }); } catch {}
  } catch {}
}
function stopMusicPlayback() {
  const S=MP.music, M=D.media.music, path=M.i >= 0 ? M.list[M.i] : null;
  // Discard the decoder and transcoder, but retain the selected item and queue.
  stopEl('music'); S.pend=null; S.seeking=false; S.err=null; S.lyrIdx=-1;
  if (path) delete D.media.pos[posKey('music', path)];
  save();
  if (mediaSessionOwner === 'music' && 'mediaSession' in navigator) { try { navigator.mediaSession.playbackState='none'; } catch {} mediaSessionOwner = null; }
  if (activeToolKey() === 'music') render(); else updUI('music');
}

async function loadTrackLyrics(p) {
  const S = MP.music;
  S.lyrIdx = -1;
  try {
    const r = await api.lyricsGet(p);
    if (D.media.music.list[D.media.music.i] !== p) return;
    S.lyrics = r && r.text ? { ...parseLrc(r.text), source: r.source } : { text: '', lines: [], synced: false, source: 'none' };
  } catch { S.lyrics = { text: '', lines: [], synced: false, source: 'none' }; }
  paintLyrics();
}
function paintLyrics() {
  const box = $('#lyr-panel');
  if (!box) return;
  const S = MP.music, M = D.media.music, cur = M.i >= 0 ? M.list[M.i] : null;
  if (!S.lyrOpen) { box.style.display = 'none'; return; }
  box.style.display = '';
  const L = S.lyrics;
  const body = (!L || !L.text)
    ? h('div', { class: 'lyr-empty' }, t('lyr_empty'))
    : h('div', { class: 'lyr-lines', dir: 'auto' },
        L.lines.map((ln, idx) =>
          h('div', {
            id: 'ly-' + idx,
            class: 'lyr-line' + (L.synced ? ' sync' : ''),
            dir: 'auto',
            onclick: L.synced ? () => { if (S.el) { seekTrue('music', ln.t); S.el.play().catch(() => {}); } } : null
          }, ln.x || ' ')
        )
      );
  box.replaceChildren(
    h('div', { class: 'lyr-head' },
      h('b', {}, uiEl('lyrics'), ' ', t('lyr_title')),
      L && L.source === 'sidecar' ? h('small', { class: 'mu' }, t('lyr_sidecar')) : null,
      h('span', { class: 'sp' }),
      cur ? h('button', { onclick: () => openLyricsEditor(cur) }, t('lyr_add')) : null,
      h('button', { title: '✕', onclick: () => { S.lyrOpen = false; paintLyrics(); } }, '✕')
    ),
    body
  );
  S.lyrIdx = -1;
  updateLyrHighlight();
}
async function openLyricsEditor(filePath) {
  const cur = await api.lyricsGet(filePath).catch(() => ({ text: '' }));
  const ta = h('textarea', {
    class: 'lyr-ta',
    dir: 'auto',
    rows: 12,
    placeholder: t('lyr_hint')
  }, (cur && cur.text) || '');
  const pickBtn = h('button', {
    onclick: async () => {
      const f = await api.lyricsPick();
      if (f && typeof f.text === 'string') { ta.value = f.text; toast('✓ ' + f.name); }
    }
  }, uiEl('folderSm'), ' ', t('lyr_import'));
  const delBtn = (cur && cur.source === 'saved') ? h('button', {
    class: 'danger-btn',
    onclick: async () => {
      await api.lyricsDelete(filePath);
      MP.music.lyrics = { text: '', lines: [], synced: false, source: 'none' };
      paintLyrics();
      const ov = document.querySelector('.ov'); if (ov && ov._close) ov._close(false);
    }
  }, t('lyr_del')) : null;
  const saved = await modal(t('lyr_add') + ' — ' + bn(filePath), h('div', { class: 'frm' },
    h('div', { class: 'row' }, pickBtn, delBtn),
    h('small', { class: 'mu' }, t('lyr_hint')),
    ta
  ), [[t('cancel'), false], [t('save'), true, 'pr']]);
  if (!saved) return;
  await api.lyricsSave(filePath, ta.value);
  MP.music.lyrics = ta.value.trim() ? { ...parseLrc(ta.value), source: 'saved' } : { text: '', lines: [], synced: false, source: 'none' };
  MP.music.lyrOpen = true;
  paintLyrics();
  toast(t('lyr_saved'));
}

function mountMusicFx(cur) {
  const ap = document.getElementById('ap');
  const fxw = ap && ap.querySelector('.fxw');
  if (!fxw) return;
  const fxi = D.s.fx === -2 ? autoFx(cur) : D.s.fx;
  if (FXSTOP) { try { FXSTOP(); } catch {} FXSTOP = null; }
  const cv = h('canvas', { class: 'fxc' });
  fxw.replaceChildren(fxi >= 0 ? cv : h('div', { class: 'big' }, uiEl('music')), h('div', { class: 'fxt' }, cur ? bn(cur) : '—'));
  try { FXSTOP = (fxi >= 0 && window.SENFX) ? SENFX.create(cv, fxi, () => !!(MP.music.el && !MP.music.el.paused)) : null; } catch { FXSTOP = null; }
}

function playIdx(k, i) {
  const M = D.media[k], S = MP[k]; savePos(k, true); stopEl(k); S.pend = null; S.err = null;
  if (k === 'video') { S.subs = []; S.embSubs = []; S.sub = -1; S.msg = ''; S.audioTracks = []; S.audioIdx = -1; S.compat = false; S._compatTried = false; S.streamOffset = 0; S.duration = 0; }
  else { S.transcode = false; S._compatTried = false; S.streamOffset = 0; S.duration = 0; S.switching = false; }
  const isShowing = activeToolKey() === k;
  if (i < 0 || i >= M.list.length) { M.i = -1; save(); if (isShowing && !document.fullscreenElement) render(); return; }
  M.i = i; const p = M.list[i]; save();
  if (IS_ANDROID && k === 'video' && typeof api.inlineVideoPlay === 'function') {
    S.native = true; S.nativePlaying = false;
    const pos = D.media.pos[posKey(k, p)]; if (pos && pos.t >= 5 && pos.d - pos.t >= 10) S.pend = pos;
    if (isShowing) render();
    api.inlineVideoPlay(fileUrl(p));
    requestAnimationFrame(() => positionInlineVideo());
    return;
  }
  const el = document.createElement(k === 'video' ? 'video' : 'audio');
  el.preload = 'auto';
  if (k === 'video') { el.setAttribute('playsinline', ''); el.setAttribute('webkit-playsinline', ''); el.style.background = '#000'; }
  el.volume = S.vol == null ? 1 : S.vol; el.playbackRate = S.rate || 1; S.el = el;
  const pos = D.media.pos[posKey(k, p)]; if (pos && pos.t >= 5 && pos.d - pos.t >= 10) S.pend = pos;
  attachMediaListeners(k, el);
  // Mount video/audio element into DOM BEFORE setting src & calling play() so Chromium attaches a live compositor surface!
  if (isShowing) {
    const host = document.getElementById(k === 'video' ? 'vw' : 'ap');
    if (host) {
      if (k === 'video') {
        const old = host.querySelector('video, .vph');
        if (old) old.replaceWith(el); else host.insertBefore(el, host.firstChild);
        el.src = fileUrl(p);
        try { el.load(); } catch {}
        el.play().catch(() => {});
        paintNotice('video'); paintSubs(); paintAudioBadge();
      } else {
        el.setAttribute('playsinline', '');
        el.setAttribute('webkit-playsinline', '');
        el.style.display = 'none';
        host.appendChild(el);
        el.src = fileUrl(p);
        try { el.load(); } catch {}
        el.play().catch(() => {});
        mountMusicFx(p);
        paintNotice('music'); paintLyrics();
      }
      refreshPl(k); updUI(k);
      const a = document.querySelector('#pl-list-' + k + ' .pi.on'); if (a) a.scrollIntoView({ block: 'nearest' });
    } else {
      if (k === 'music') { el.style.display = 'none'; document.body.appendChild(el); }
      el.src = fileUrl(p);
      try { el.load(); } catch {}
      el.play().catch(() => {});
      render();
    }
  } else {
    if (k === 'music') { el.style.display = 'none'; document.body.appendChild(el); }
    el.src = fileUrl(p);
    try { el.load(); } catch {}
    el.play().catch(() => {});
  }
  if (k === 'video') { if (!IS_ANDROID) probeVideo(p, el); }
  else loadTrackLyrics(p);
}

function addSub(S, x) {
  const cues = parseVtt(x.vtt || ''); if (!cues.length) return false;
  const tt = S.el.addTextTrack('subtitles', x.label, x.lang || 'und'); tt.mode = 'disabled';
  for (const c of cues) { try { tt.addCue(new VTTCue(c.s, c.e, c.x)); } catch {} }
  S.subs.push({ label: x.label, lang: x.lang, tt, src: x.src || 'file' });
  return true;
}
const setSub = (S, j) => { S.sub = j; S.subs.forEach((s, i) => { s.tt.mode = i === j ? 'showing' : 'disabled'; }); };
async function ensureEmbSub(S, embIdx) {
  const M = D.media.video, p = M.list[M.i];
  const emb = S.embSubs[embIdx]; if (!emb || !p || !S.el) return;
  const exist = S.subs.findIndex(x => x.src === 'emb:' + emb.idx);
  if (exist >= 0) { setSub(S, exist); return; }
  toast(t('sub_busy'));
  const vtt = await api.subExtract(p, emb.idx);
  if (vtt && S.el && M.list[M.i] === p) {
    if (addSub(S, { label: emb.label, lang: emb.lang, vtt, src: 'emb:' + emb.idx })) {
      setSub(S, S.subs.length - 1);
    }
  }
}
const subBox = () => [MP.video.msg ? h('small', {}, MP.video.msg) : null];
const paintSubs = () => { const b = $('#subbox'); if (b) b.replaceChildren(...subBox().filter(Boolean)); };
function paintAudioBadge() {
  const b = $('#video-aud-btn');
  if (!b) return;
  const n = MP.video.audioTracks.length;
  b.classList.toggle('on', n > 1 || MP.video.audioIdx >= 0 || !!MP.video.extAudio);
  b.setAttribute('data-cnt', n > 1 ? locDigits(n) : '');
}
async function probeVideo(p, el) {
  const S = MP.video; S.msg = t('sub_busy'); paintSubs();
  let r; try { r = await api.mediaProbe(p); } catch { r = { ffmpeg: false, duration: 0, audio: [], subs: [], sidecars: [], skipped: 0 }; }
  if (S.el !== el) return;
  S.duration = r.duration || 0;
  S.audioTracks = Array.isArray(r.audio) ? r.audio : [];
  S.embSubs = Array.isArray(r.subs) ? r.subs : [];
  paintAudioBadge();
  // Fast sidecar subtitle loading (no heavy ffmpeg extraction on startup!)
  for (const sc of (r.sidecars || [])) {
    try {
      const subObj = await api.subFile(sc.file);
      if (S.el !== el) return;
      if (subObj && subObj.vtt) addSub(S, { ...subObj, src: 'side:' + sc.file });
    } catch {}
  }
  // Auto-select matching language sidecar, or lazy-extract only ONE best-match embedded subtitle
  const want = ({ fa: ['fa', 'per', 'fas'], ar: ['ar', 'ara'], en: ['en', 'eng'] })[D.s.lang] || [];
  const sideMatch = S.subs.findIndex(s => { const l = (s.lang || '').toLowerCase(); return want.includes(l) || want.includes(l.slice(0, 2)); });
  if (sideMatch >= 0) setSub(S, sideMatch);
  else if (S.embSubs.length) {
    const embMatch = S.embSubs.findIndex(s => { const l = (s.lang || '').toLowerCase(); return want.includes(l) || want.includes(l.slice(0, 2)) || want.includes(l.slice(0, 3)); });
    if (embMatch >= 0) ensureEmbSub(S, embMatch).catch(() => {});
  }
  // NEVER show a permanent "No text subtitles found" banner over the video corner!
  S.msg = '';
  paintSubs(); updUI('video');
}

async function startCompatStream(k, file, startSec, autoPlay, showToast) {
  const S = MP[k], el = S.el;
  if (!el || !file || typeof api.streamStart !== 'function') { S.err = file; if (activeToolKey() === k) render(); return false; }
  S._compatTried = true;
  S.switching = true;
  if (showToast) toast(t('audio_compat'));
  const mode = k === 'music' ? 'audio' : 'video-compat';
  const aIdx = k === 'video' && S.audioIdx >= 0 ? S.audioIdx : -1;
  const r = await api.streamStart(file, aIdx, startSec || 0, { mode }).catch(() => ({ ok: false }));
  if (!r || !r.ok || S.el !== el) {
    if (S.el === el) {
      S.switching = false;
      if (k === 'video') S.compat = false; else S.transcode = false;
      S.err = file;
      if (activeToolKey() === k) render();
    }
    return false;
  }
  if (k === 'music') S.transcode = true; else S.compat = true;
  S.err = null;
  S.streamOffset = r.offset || 0;
  if (r.duration) S.duration = r.duration;
  const vol = S.vol == null ? 1 : S.vol, muted = el.muted, rate = S.rate || 1;
  const prevSubIdx = k === 'video' ? S.sub : -1;
  el.src = r.url;
  el.muted = muted; el.volume = vol; el.playbackRate = rate;
  try { el.load(); } catch {}
  if (autoPlay) el.play().catch(() => {});
  setTimeout(() => { if (S.el === el) S.switching = false; }, 700);
  if (k === 'video' && prevSubIdx >= 0 && S.subs[prevSubIdx]) setSub(S, prevSubIdx);
  if (activeToolKey() === k) {
    const errCard = document.querySelector('.vwrap-col > .card');
    if (errCard && k === 'video') errCard.remove();
  }
  updUI(k);
  return true;
}

async function startAudioStream(file, audioIdx, startSec, autoPlay) {
  const S = MP.video, oldEl = S.el;
  if (!oldEl) return;
  S.switching = true;
  toast(t('aud_switching'));
  stopExtAudio();
  const r = await api.streamStart(file, audioIdx, startSec, {mode:'video-audio'});
  if (!r || !r.ok) {
    S.switching = false;
    toast(t('aud_err'));
    return;
  }
  S.audioIdx = audioIdx;
  S.streamOffset = r.offset || 0;
  if (r.duration) S.duration = r.duration;
  const vol = S.vol == null ? 1 : S.vol, muted = oldEl.muted, rate = S.rate || 1;
  // Save loaded subtitle VTT cues so we keep showing subtitles seamlessly!
  const prevSubIdx = S.sub;
  oldEl.src = r.url;
  oldEl.muted = muted;
  oldEl.volume = vol;
  oldEl.playbackRate = rate;
  if (autoPlay) oldEl.play().catch(() => {});
  setTimeout(() => { S.switching = false; }, 600);
  if (prevSubIdx >= 0 && S.subs[prevSubIdx]) setSub(S, prevSubIdx);
  paintAudioBadge();
  updUI('video');
}
async function switchAudioTrack(audioIdx) {
  const S = MP.video, M = D.media.video, el = S.el;
  if (!el || M.i < 0) return;
  const file = M.list[M.i];
  const curPos = trueCur('video');
  const wasPlaying = !el.paused;
  if (audioIdx < 0) {
    // Switch back to native direct file playback
    await api.streamStop('video').catch(() => {});
    stopExtAudio();
    S.audioIdx = -1;
    S.streamOffset = 0;
    S.switching = true;
    el.muted = false;
    el.src = fileUrl(file);
    el.addEventListener('loadedmetadata', () => {
      try { el.currentTime = curPos; } catch {}
      if (wasPlaying) el.play().catch(() => {});
      S.switching = false;
      updUI('video');
    }, { once: true });
    paintAudioBadge();
    return;
  }
  await startAudioStream(file, audioIdx, curPos, wasPlaying);
}
async function loadExtAudioDub() {
  const S = MP.video, el = S.el; if (!el) return;
  const f = await api.pickExtAudio(); if (!f) return;
  stopExtAudio();
  const ae = new Audio(fileUrl(f));
  ae.volume = el.volume; ae.playbackRate = el.playbackRate; ae.muted = false;
  ae.currentTime = trueCur('video');
  el.muted = true;
  S.extAudio = ae; S.extAudioName = bn(f);
  if (!el.paused) ae.play().catch(() => {});
  paintAudioBadge();
  toast(t('aud_ext_loaded') + ': ' + S.extAudioName);
}
function audioTrackItems() {
  const S = MP.video, tracks = S.audioTracks || [];
  const items = [
    [(S.audioIdx < 0 && !S.extAudio ? '● ' : '○ ') + t('aud_orig'), () => switchAudioTrack(-1)]
  ];
  tracks.forEach(tr => {
    items.push([
      (S.audioIdx === tr.idx ? '● ' : '○ ') + tr.label,
      () => switchAudioTrack(tr.idx)
    ]);
  });
  if (tracks.length <= 1) items.push(['ⓘ ' + (tracks.length === 1 ? t('aud_none') : t('aud_noff')), () => {}]);
  items.push(['＋ ' + t('aud_load_ext'), () => loadExtAudioDub()]);
  if (S.extAudio) items.push(['✕ ' + S.extAudioName, () => { stopExtAudio(); if (S.el) S.el.muted = false; paintAudioBadge(); }]);
  return items;
}
function subMenuItems() {
  const S = MP.video;
  const out = [[(S.sub < 0 ? '● ' : '○ ') + t('sub_off'), () => setSub(S, -1)]];
  S.subs.forEach((x, i) => out.push([(S.sub === i ? '● ' : '○ ') + x.label, () => setSub(S, i)]));
  S.embSubs.forEach((e, i) => {
    if (!S.subs.some(x => x.src === 'emb:' + e.idx)) out.push(['○ ' + e.label, () => ensureEmbSub(S, i)]);
  });
  out.push([t('sub_load'), loadSubFile]);
  if (S.msg) out.push(['ⓘ ' + S.msg, () => {}]);
  return out;
}
function openVideoContextMenu(e) {
  e.preventDefault();
  const S = MP.video, el = S.el;
  const menu = [
    [el && !el.paused ? '⏸ Pause' : '▶ Play', () => { if (el) { if (el.paused) el.play().catch(() => {}); else el.pause(); } }],
    ['── ' + t('aud_title') + ' ──', () => {}],
    ...audioTrackItems(),
    ['── ' + t('sub_l') + ' ──', () => {}],
    ...subMenuItems().slice(0, 8),
    ['⛶ Fullscreen', () => toggleFsEl('vw')]
  ];
  popMenu(e, menu);
}

async function loadSubFile() {
  const S = MP.video, f = await api.pick('sub'); if (!f || !S.el) return;
  for (const p of f) { const x = await api.subFile(p); if (x && x.vtt) { if (addSub(S, x)) setSub(S, S.subs.length - 1); } }
  paintSubs();
}
function noticeEl(k) {
  const S = MP[k]; if (!S.pend) return null; const pd = S.pend;
  const go = ts => { S.pend = null; if (S.el) { seekTrue(k, ts); S.el.play().catch(() => {}); } else if (k === 'video' && S.native) { seekTrue(k, ts); api.inlineVideoCommand('play', 0); } paintNotice(k); };
  return h('div', { class: 'mnotice' }, h('span', {}, t('resume_q')), h('button', { class: 'pr', onclick: () => go(pd.t) }, '▶ ' + t('resume_cont') + ' (' + locDigits(fmtT(pd.t)) + ')'),
    h('button', { onclick: () => go(0) }, '⏮ ' + t('resume_start')), h('button', { title: '✕', onclick: () => { S.pend = null; paintNotice(k); } }, '✕'));
}
const paintNotice = k => { const c = $('#n-' + k); if (c) { const n = noticeEl(k); c.replaceChildren(...(n ? [n] : [])); } };

async function addMedia(k, paths, quiet = false) {
  const M = D.media[k], have = new Set(M.list.map(mkey)); let n = 0;
  M.folders = Array.isArray(M.folders) ? M.folders : [];
  const fHave = new Set(M.folders.map(mkey));
  if (!quiet) toast('…');
  const infos = await Promise.all(paths.map(p0 => api.info(p0).catch(() => ({}))));
  for (const i of infos) {
    if (!i || !i.kind || i.kind === 'url' || i.kind === 'cmd') continue;
    if (i.kind === 'folder' && !fHave.has(mkey(i.path))) { fHave.add(mkey(i.path)); M.folders.push(i.path); }
    const files = i.kind === 'folder' ? await api.scan(i.path, k) : [i.path];
    for (const f of files) {
      const mm = typeof mediaMetaFromPath === 'function' ? mediaMetaFromPath(f) : null;
      const checkName = String(mm ? mm.name : ((i.kind !== 'folder' && i.name) ? i.name : bn(f)));
      if (!MEXT[k].includes(('.' + checkName.split('.').pop()).toLowerCase()) || have.has(mkey(f))) continue;
      have.add(mkey(f)); M.list.push(f); n++;
    }
  }
  if (!n) { if (!quiet) toast(t('invalid')); return 0; }
  save();
  // Never auto-start playback when adding files or folders — just queue them ready to play!
  if (['music','video'].includes(activeToolKey())) refreshPl(k);
  if (!quiet) toast('+' + locDigits(n));
  return n;
}
async function rescanMedia(k) {
  const M = D.media[k];
  M.folders = Array.isArray(M.folders) ? M.folders : [];
  // Also infer parent directories from existing playlist items for legacy libraries added before folders tracking
  const roots = new Set(M.folders.map(x => x));
  if (!roots.size && M.list.length) M.list.forEach(p => { const d = dirOf(p); if (d) roots.add(d); });
  if (!roots.size) { toast(t('empty')); return; }
  toast('⟳ …');
  const have = new Set(M.list.map(mkey));
  let added = 0;
  for (const dir of roots) {
    try {
      const files = await api.scan(dir, k);
      for (const f of (files || [])) {
        const mm = typeof mediaMetaFromPath === 'function' ? mediaMetaFromPath(f) : null;
        const cn = String(mm ? mm.name : bn(f));
        if (!MEXT[k].includes(('.' + cn.split('.').pop()).toLowerCase()) || have.has(mkey(f))) continue;
        have.add(mkey(f)); M.list.push(f); added++;
      }
    } catch {}
  }
  if (added) { save(); refreshPl(k); toast(`✓ +${locDigits(added)}`); }
  else { toast('✓ ' + locDigits(0)); }
}
function removeAt(k, i) {
  const M = D.media[k];
  if (i === M.i) { savePos(k, true); stopEl(k); MP[k].pend = null; M.list.splice(i, 1); M.i = -1; save(); render(); return; }
  if (i < M.i) M.i--;
  M.list.splice(i, 1); save(); refreshPl(k);
}
function popMenu(e, A) {
  e.stopPropagation(); closeMenu();
  const host = uiHost();
  const m = h('div', { class: 'cm' }, A.map(([l, f]) => h('div', { onclick: () => { closeMenu(); f(); } }, l)));
  host.append(m);
  let x, y; if (e.type === 'contextmenu') { x = e.clientX; y = e.clientY; } else { const r = e.currentTarget.getBoundingClientRect(); x = r.left; y = r.top - m.offsetHeight - 6; if (y < 6) y = r.bottom + 4; }
  m.style.left = Math.max(6, Math.min(x, innerWidth - m.offsetWidth - 6)) + 'px';
  m.style.top = Math.max(6, Math.min(y, innerHeight - m.offsetHeight - 6)) + 'px';
}
const SLEEP = { t: 0 };
function setSleep(m) { clearTimeout(SLEEP.t); if (m) { SLEEP.t = setTimeout(() => { ['music', 'video'].forEach(k => { if (MP[k].el) MP[k].el.pause(); }); toast(t('done')); }, m * 60000); toast(locDigits(m + ' min')); } else toast('✕'); }
function scenePicker() {
  return modal(t('fx_l') + ` (${locDigits(SENFX.count)})`, close => {
    const q = h('input', { placeholder: t('search') }), grid = h('div', { class: 'scg' });
    let cat = 'all', cap = 120;
    const catRow = h('div', { class: 'row', style: 'flex-wrap:wrap;gap:6px' });
    const pick = i => {
      D.s.fx = i; save(); close(null);
      if (activeToolKey() === 'music' && document.getElementById('ap')) {
        const cur = D.media.music.i >= 0 ? D.media.music.list[D.media.music.i] : null;
        mountMusicFx(cur);
        const sb = document.getElementById('music-scene-btn'); if (sb) sb.classList.toggle('on', D.s.fx >= -2 && D.s.fx !== -1);
      } else render();
    };
    const drawCats = () => catRow.replaceChildren(...[['all', 'fx_cat_all'], ['classic', 'fx_cat_classic'], ['art', 'fx_cat_art'], ['3d', 'fx_cat_3d']].map(([k, l]) =>
      h('button', { type: 'button', class: 'chip' + (cat === k ? ' on' : ''), onclick: () => { cat = k; cap = 120; drawCats(); draw(); } }, t(l))));
    const draw = () => {
      const f = q.value.trim().toLowerCase(), out = [];
      let matched = 0;
      const put = (i, label) => {
        if (f && !label.toLowerCase().includes(f)) return;
        matched++;
        if (out.length < cap) out.push(h('button', { class: 'sc' + (D.s.fx === i ? ' on' : ''), onclick: () => pick(i) }, label));
      };
      if (cat === 'all') { put(-2, t('fx_auto')); put(-1, t('fx_off')); }
      for (let i = 0; i < SENFX.count; i++) {
        const mk = String(SENFX.meta[i]?.k || '');
        const is3d = mk.startsWith('x3d');
        const isArt = mk.startsWith('art_');
        if (cat === 'classic' && (is3d || isArt)) continue;
        if (cat === 'art' && !isArt) continue;
        if (cat === '3d' && !is3d) continue;
        put(i, fxName(i));
      }
      if (matched > cap) out.push(h('button', { class: 'sc pr', onclick: () => { cap += 240; draw(); } }, `+ ${locDigits(matched - cap)}…`));
      grid.replaceChildren(...out);
    };
    q.oninput = () => { cap = 120; draw(); };
    drawCats(); draw();
    return h('div', { class: 'frm' }, q, catRow, grid);
  }, [[t('cancel'), null]]);
}

function ctlBar(k) {
  const S = MP[k], M = D.media[k], id = x => k + '-' + x, isV = k === 'video';
  const step = d => () => mediaStep(k, d);
  const skip = s => () => { if (S.el || (isV && S.native)) seekTrue(k, trueCur(k) + s); };
  const seek = h('input', { id: id('seek'), class: 'seek', type: 'range', min: 0, max: 0, step: 'any', value: 0,
    oninput: e => { S.seeking = true; const ce = $('#' + id('cur')); if (ce) ce.textContent = locDigits(fmtT(e.target.value)); e.target.style.setProperty('--p', (+e.target.max ? e.target.value / e.target.max * 100 : 0) + '%'); },
    onchange: e => { seekTrue(k, +e.target.value); S.seeking = false; } });
  const tip = h('span', { class: 'tip' }), sw = h('div', { class: 'seekw' }, seek, tip);
  seek.addEventListener('mousemove', e => { const r = seek.getBoundingClientRect(), f = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); tip.textContent = locDigits(fmtT(f * trueDur(k))); tip.style.left = (f * 100) + '%'; });
  const vol = h('input', { class: 'seek vol', type: 'range', min: 0, max: 1, step: 0.02, value: S.vol == null ? 1 : S.vol, oninput: e => { S.vol = +e.target.value; if (S.el) { S.el.volume = S.vol; S.el.muted = false; } else if (isV && S.native) api.inlineVideoCommand('volume', S.vol); e.target.style.setProperty('--p', S.vol * 100 + '%'); } });
  vol.style.setProperty('--p', (S.vol == null ? 1 : S.vol) * 100 + '%');
  const toggle = () => { if (isV && S.native) { api.inlineVideoCommand('toggle', 0); return; } if (!S.el) { if (M.list.length) playIdx(k, Math.max(M.i, 0)); } else if (S.el.paused) S.el.play().catch(() => {}); else S.el.pause(); };
  const speedMenu = e => popMenu(e, [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map(x => [((S.rate || 1) === x ? '● ' : '○ ') + locDigits(x + '×'), () => { S.rate = x; if (S.el) S.el.playbackRate = x; else if (isV && S.native) api.inlineVideoCommand('rate', x); updUI(k); }]));
  const subMenu = e => popMenu(e, subMenuItems());
  const audMenu = e => popMenu(e, audioTrackItems());
  const sleepMenu = e => popMenu(e, [['✕', () => setSleep(0)], ...[15, 30, 45, 60, 90].map(m => [locDigits(m + ' min'), () => setSleep(m)])]);
  const mute = () => { if (isV && S.native) { api.inlineVideoCommand('mute', 0); } else if (S.el) { S.el.muted = !S.el.muted; updUI(k); } };
  const pip = () => { if (S.el && S.el.requestPictureInPicture) S.el.requestPictureInPicture().catch(() => {}); };
  const repBtn = () => ib(ICO.rep, () => { S.rep = !S.rep ? 'all' : S.rep === 'all' ? 'one' : ''; const el = document.getElementById(id('rep')); if (el) el.classList.toggle('on', !!S.rep); }, S.rep ? 'on' : '', id('rep'), S.rep === 'one' ? t('rep_one') : S.rep === 'all' ? t('rep_all') : t('rep_off'));
  const autoNextBtn = h('button', {
    class: 'pillb' + (D.s.autoNext !== false ? ' on' : ''),
    id: id('autonext'),
    title: t('auto_next'),
    onclick: () => {
      D.s.autoNext = D.s.autoNext === false;
      save();
      ['video-autonext', 'music-autonext'].forEach(bid => document.getElementById(bid)?.classList.toggle('on', D.s.autoNext !== false));
      toast(t('auto_next') + ': ' + (D.s.autoNext !== false ? 'ON' : 'OFF'));
    }
  }, '⏭');
  const cur = h('span', { id: id('cur'), class: 'tm' }, locDigits('0:00')), tot = h('span', { id: id('tot'), class: 'tm' }, locDigits('0:00'));
  const left = h('span', { id: id('left'), class: 'pill' }), end = h('span', { id: id('end'), class: 'pill' });
  const spd = h('button', { class: 'pillb', id: id('spd'), onclick: speedMenu }, locDigits((S.rate || 1) + '×'));
  const fsId = isV ? 'vw' : 'ap';
  const playB = ib(((S.el && !S.el.paused) || (isV && S.native && S.nativePlaying)) ? ICO.pause : ICO.play, toggle, 'big', id('play'), D.s.lang === 'fa' ? 'پخش یا مکث' : D.s.lang === 'ar' ? 'تشغيل أو إيقاف مؤقت' : 'Play or pause');
  playB.setAttribute('aria-label', D.s.lang === 'fa' ? 'پخش یا مکث' : D.s.lang === 'ar' ? 'تشغيل أو إيقاف مؤقت' : 'Play or pause');
  const stopB = !isV ? ib(ICO.stop, stopMusicPlayback, '', id('stop'), D.s.lang === 'fa' ? 'توقف' : D.s.lang === 'ar' ? 'إيقاف' : 'Stop') : null;
  if (stopB) stopB.setAttribute('aria-label', D.s.lang === 'fa' ? 'توقف' : D.s.lang === 'ar' ? 'إيقاف' : 'Stop');
  const fsB = ib(ICO.fs, () => toggleFsEl(fsId), '', null, 'F');
  const moonB = ib(ICO.moon, sleepMenu, '', null, 'Sleep');
  const shufB = ib(ICO.shuf, e => { S.shuf = !S.shuf; e.currentTarget.classList.toggle('on', !!S.shuf); }, S.shuf ? 'on' : '', id('shuf'), 'Shuffle');
  const sceneBtn = ib(ICO.scene, () => scenePicker(), D.s.fx >= -2 && D.s.fx !== -1 ? 'on' : '', 'music-scene-btn', t('fx_l'));
  const lyrBtn = h('button', {
    class: 'pillb lyr-btn' + (MP.music.lyrOpen ? ' on' : ''),
    id: 'music-lyr-btn',
    title: t('lyr_btn'),
    onclick: () => { MP.music.lyrOpen = !MP.music.lyrOpen; document.getElementById('music-lyr-btn')?.classList.toggle('on', MP.music.lyrOpen); paintLyrics(); }
  }, uiEl('lyrics'), ' ', t('lyr_btn'));
  const audBtn = h('button', {
    class: 'pillb aud-btn' + (MP.video.audioTracks.length > 1 || MP.video.audioIdx >= 0 ? ' on' : ''),
    id: 'video-aud-btn',
    'data-cnt': MP.video.audioTracks.length > 1 ? locDigits(MP.video.audioTracks.length) : '',
    title: t('aud_title'),
    onclick: audMenu
  }, uiEl('audioTrack'), ' ', t('aud_btn'));
  const right = isV
    ? [audBtn, ib(ICO.cc, subMenu, S.subs.length || S.embSubs.length ? 'on' : '', null, t('sub_l')), spd, ib(ICO.pip, pip, '', null, 'PiP'), autoNextBtn, repBtn(), moonB, fsB]
    : [lyrBtn, spd, shufB, autoNextBtn, repBtn(), moonB, sceneBtn, fsB];
  return h('div', { class: 'ctl vc media-controls' + (isV ? '' : ' mus') }, sw,
    h('div', { class: 'media-control-row media-playback-row' },
      h('div', { class: 'grp media-transport' }, ib(ICO.prev, step(-1), '', null, 'Prev'), playB, stopB, ib(ICO.next, step(1), '', null, 'Next'), ib(ICO.back, skip(-10), '', null, '-10s'), ib(ICO.fwd, skip(10), '', null, '+10s')),
      h('span', { class: 'tmx' }, cur, ' / ', tot), left, end),
    h('div', { class: 'media-control-row media-extra-row' },
      h('div', { class: 'grp volw' }, ib(ICO.vol, mute, '', id('mute'), 'Volume'), vol),
      h('div', { class: 'grp media-options' }, ...right)));
}
function toggleFsEl(id) { if (id === 'vw' && IS_ANDROID && MP.video.native) { document.documentElement.classList.toggle('native-video-fullscreen'); api.inlineVideoFullscreen(document.documentElement.classList.contains('native-video-fullscreen')); document.getElementById('vw')?.dispatchEvent(new Event('nativefullscreenchange')); requestAnimationFrame(positionInlineVideo); return; } const w = document.getElementById(id); if (document.fullscreenElement && document.fullscreenElement !== document.documentElement) document.exitFullscreen(); else if (w) w.requestFullscreen(); }
let _autoHideOff = null;
function autoHide(el) {
  if (_autoHideOff) { try { _autoHideOff(); } catch {} _autoHideOff = null; }
  let t0 = 0, wasBlurredFs = false;
  const forceCursor = hideOn => {
    const v = el.querySelector('video');
    el.style.cursor = hideOn ? 'none' : '';
    if (v) v.style.cursor = hideOn ? 'none' : '';
    if (hideOn) { try { void el.offsetHeight; } catch {} }
  };
  const isFullscreen = () => document.fullscreenElement === el || (IS_ANDROID && el.id === 'vw' && document.documentElement.classList.contains('native-video-fullscreen'));
  const updateNativePosition = () => { if (IS_ANDROID && el.id === 'vw' && MP.video.native) requestAnimationFrame(positionInlineVideo); };
  const menuOpen = () => !!(document.querySelector('.cm') || document.querySelector('.ov'));
  const hide = () => {
    if (!isFullscreen()) return;
    if (menuOpen()) { arm(); return; }
    el.classList.add('idle');
    forceCursor(true);
    updateNativePosition();
  };
  const arm = () => {
    clearTimeout(t0);
    if (isFullscreen()) t0 = setTimeout(hide, 2500);
  };
  const wake = () => {
    el.classList.remove('idle');
    forceCursor(false);
    updateNativePosition();
    arm();
  };
  const onBlur = () => { if (isFullscreen()) wasBlurredFs = true; };
  const onReturn = () => {
    if (!el.isConnected) { cleanup(); return; }
    if (isFullscreen()) {
      // Returning via Alt+Tab: immediately hide cursor & controls without requiring mouse movement!
      if (wasBlurredFs || el.classList.contains('idle')) {
        wasBlurredFs = false;
        hide();
      } else {
        arm();
      }
    }
  };
  const onVis = () => { if (!document.hidden) onReturn(); };
  const events = ['mousemove', 'mousedown', 'pointermove', 'touchstart', 'keydown', 'wheel'];
  const onFsChange = () => { if (isFullscreen()) wake(); else { clearTimeout(t0); el.classList.remove('idle'); forceCursor(false); updateNativePosition(); } };
  const cleanup = () => {
    clearTimeout(t0);
    events.forEach(ev => el.removeEventListener(ev, wake));
    el.removeEventListener('fullscreenchange', onFsChange);
    el.removeEventListener('nativefullscreenchange', onFsChange);
    forceCursor(false);
    window.removeEventListener('blur', onBlur);
    window.removeEventListener('focus', onReturn);
    document.removeEventListener('visibilitychange', onVis);
    if (_autoHideOff === cleanup) _autoHideOff = null;
  };
  events.forEach(ev => el.addEventListener(ev, wake, { passive: true }));
  el.addEventListener('fullscreenchange', onFsChange);
  el.addEventListener('nativefullscreenchange', onFsChange);
  if (isFullscreen()) arm();
  window.addEventListener('blur', onBlur);
  window.addEventListener('focus', onReturn);
  document.addEventListener('visibilitychange', onVis);
  _autoHideOff = cleanup;
}
let FXSTOP = null, WX_FXSTOP = null;
const FX_CLASSIC = {
  synth: ['Synthwave Horizon', 'افق سینت‌ویو', 'أفق سينثويف'],
  warp: ['Hyper Warp Stars', 'ستارگان پرسرعت', 'نجوم السفر الفائق'],
  solar: ['Solar System', 'منظومه شمسی', 'المجموعة الشمسية'],
  plane: ['Sky Flight', 'پرواز در آسمان', 'رحلة في السماء'],
  aurora: ['Northern Aurora', 'شفق قطبی', 'الشفق القطبي'],
  ocean: ['Ocean Sunset', 'غروب اقیانوس', 'غروب المحيط'],
  lofi: ['Lo-Fi Rain Window', 'باران لو-فای پشت پنجره', 'مطر لو-فاي'],
  eq: ['Classic Equalizer', 'اکولایزر کلاسیک', 'المعادل الكلاسيكي'],
  galaxy: ['Spiral Galaxy', 'کهکشان مارپیچی', 'المجرة الحلزونية'],
  lava: ['Lava Lamp', 'چراغ گدازه', 'مصباح الحمم'],
  matrix: ['Digital Rain', 'باران کدهای ماتریکس', 'مطر الماتريكس'],
  fireflies: ['Night Fireflies', 'کرم‌های شب‌تاب', 'اليراعات الليلية'],
  deep: ['Deep Ocean', 'اعماق اقیانوس', 'أعماق المحيط'],
  skyline: ['Neon City Skyline', 'شهر شبانه نئونی', 'أفق المدينة النيوني'],
  sakura: ['Sakura Petals', 'شکوفه‌های گیلاس', 'بتلات الكرز'],
  dance: ['Stage Dance Lights', 'نورپردازی صحنه', 'أضواء المسرح'],
  club: ['Club Strobes', 'ریتم کلاب', 'أضواء النادي'],
  fireworks: ['Fireworks Night', 'آتش‌بازی شبانه', 'الألعاب النارية'],
  tunnel: ['Neon Tunnel', 'تونل نئونی', 'نفق النيون'],
  vinyl: ['Vinyl Record', 'صفحه گرامافون', 'أسطوانة الفينيل'],
  ripples: ['Water Ripples', 'موج‌های سطح آب', 'تموجات الماء'],
  birds: ['Evening Birds', 'پرندگان عصرگاهی', 'طيور المساء'],
  campfire: ['Campfire Sparks', 'آتش اردوگاه', 'نار المخيم']
};
const fxName = i => {
  const m = SENFX.meta[i];
  if (!m) return '';
  if (D.s.lang === 'fa' && m.fa) return m.fa;
  if (D.s.lang === 'ar' && m.ar) return m.ar;
  const c = FX_CLASSIC[m.k];
  if (c) return c[D.s.lang === 'fa' ? 1 : D.s.lang === 'ar' ? 2 : 0];
  const k = 'fxn_' + m.k;
  return T[k] ? t(k) : (m.name || m.k);
};
const dirOf = p => String(p || '').replace(/[\\/][^\\/]*$/, '');
const isUnderDir = (p, d) => { const pl = mkey(p), dl = mkey(d); return pl === dl || pl.startsWith(dl + '\\') || pl.startsWith(dl + '/'); };

function mediaMetaFromPath(p) {
  const s = String(p || '');
  if (s.includes('__esmairo_uri?')) {
    try {
      const u = new URL(s);
      const name = u.searchParams.get('name') || '';
      const dir = u.searchParams.get('dir') || '';
      const cleanName = name || bn(s);
      return { name: cleanName, dir: dir.replace(/^\/+|\/+$/g, '') };
    } catch {}
  }
  return null;
}

// Recursive nested folder tree builder (handles arbitrarily deep movie/music folder hierarchies!)
function buildMediaTree(list, filterQ) {
  const f = (filterQ || '').trim().toLowerCase();
  const root = { name: '', key: '', dirs: new Map(), files: [], count: 0 };
  const allDirKeys = [];
  const seenKeys = new Set();
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    const mm = mediaMetaFromPath(p);
    const displayPath = mm ? (mm.dir ? mm.dir + '/' + mm.name : mm.name) : p;
    if (f && !displayPath.toLowerCase().includes(f)) continue;
    const parts = displayPath.split(/[\\/]+/).filter(Boolean);
    const sep = displayPath.includes('\\') ? '\\' : '/';
    let node = root, pathAcc = displayPath.startsWith('/') ? '/' : '';
    for (let d = 0; d < parts.length - 1; d++) {
      const seg = parts[d];
      pathAcc = pathAcc && pathAcc !== '/' ? pathAcc + sep + seg : pathAcc + seg;
      let next = node.dirs.get(seg);
      if (!next) {
        next = { name: seg, key: pathAcc, dirs: new Map(), files: [], count: 0 };
        node.dirs.set(seg, next);
        if (!seenKeys.has(pathAcc)) { seenKeys.add(pathAcc); allDirKeys.push(pathAcc); }
      }
      next.count++;
      node = next;
    }
    node.files.push({ p, i, name: parts[parts.length - 1] || displayPath });
    root.count++;
  }
  // Compress single-child outer root prefixes (e.g. D:\Media\Movies -> Movies) when no files sit there directly
  let top = root;
  while (top.files.length === 0 && top.dirs.size === 1) {
    const only = [...top.dirs.values()][0];
    if (only.dirs.size === 0) break;
    top = only;
  }
  const activeKeys = [];
  const collect = n => { for (const d of n.dirs.values()) { activeKeys.push(d.key); collect(d); } };
  collect(top);
  return { root: top, allDirKeys: activeKeys };
}

function removeGroup(k, d) {
  const M = D.media[k], cur = M.i >= 0 ? M.list[M.i] : null;
  savePos(k, true);
  M.list = M.list.filter(p => !isUnderDir(p, d));
  if (cur && !M.list.includes(cur)) { stopEl(k); MP[k].pend = null; M.i = -1; save(); render(); return; }
  M.i = cur ? M.list.indexOf(cur) : -1;
  save(); refreshPl(k);
}
function firstIdxInNode(node) {
  if (node.files.length) return node.files[0].i;
  for (const d of node.dirs.values()) { const x = firstIdxInNode(d); if (x >= 0) return x; }
  return -1;
}
function renderPlTree(k) {
  const S = MP[k], M = D.media[k]; S.col = S.col || new Set();
  if (!M.list.length) return [h('div', { class: 'empty' }, t('mp_empty'))];
  const { root, allDirKeys } = buildMediaTree(M.list, S.q);
  S._dirKeys = allDirKeys;
  if (!root.count) return [h('div', { class: 'empty' }, t('mp_no_match'))];
  const out = [];
  const emitNode = (node, depth, parentCol) => {
    for (const d of node.dirs.values()) {
      const col = FOLDER_PALETTE[depth % FOLDER_PALETTE.length];
      const closed = S.col.has(d.key) && !(S.q && S.q.trim());
      const tg = () => { if (S.col.has(d.key)) S.col.delete(d.key); else S.col.add(d.key); refreshPl(k); };
      out.push(h('div', {
        class: 'pg fd-colored',
        style: `--fd-c:${col};padding-inline-start:${8 + Math.min(depth, 14) * 10}px`
      },
        h('span', { class: 'ar', onclick: tg }, closed ? '▸' : '▾'),
        h('span', { class: 'nm', onclick: tg, title: d.key }, uiEl('folderSm'), ' ', d.name),
        h('span', { class: 'fd-lvl', title: 'Level ' + (depth + 1) }, 'L' + locDigits(depth + 1)),
        h('small', {}, locDigits(d.count)),
        h('button', { title: '▶', onclick: () => { const fi = firstIdxInNode(d); if (fi >= 0) playIdx(k, fi); } }, '▶'),
        h('button', { title: '✕', onclick: () => removeGroup(k, d.key) }, '✕')
      ));
      if (!closed) emitNode(d, depth + 1, col);
    }
    for (const f of node.files) {
      const on = f.i === M.i;
      const fc = parentCol || FOLDER_PALETTE[0];
      out.push(h('div', {
        class: 'pi sub fd-sub' + (on ? ' on' : ''),
        style: `--fd-c:${fc};padding-inline-start:${10 + Math.min(depth, 14) * 10}px`,
        onclick: () => { if (k === 'video' && S.native && f.i === M.i) api.inlineVideoCommand('play', 0); else playIdx(k, f.i); }
      },
        h('span', { class: 'nm', title: f.p }, (on ? '▶ ' : '') + f.name),
        !IS_ANDROID && api.fsList ? h('button', {title:D.s.lang === 'fa' ? 'جزئیات فایل' : 'File details', onclick:async e=>{e.stopPropagation(); const r=await api.fsList(dirOf(f.p)); const entry=r && r.items && r.items.find(x=>x.n===f.name); if(!entry){toast((r&&r.error)||'File unavailable');return;} alert(f.name+'\n'+(D.s.lang==='fa'?'حجم: ':'Size: ')+B(entry.s)+'\n'+(D.s.lang==='fa'?'ویرایش: ':'Modified: ')+(entry.m ? new Date(entry.m).toLocaleString() : '—')+'\n'+(D.s.lang==='fa'?'ایجاد: ':'Created: ')+(entry.c ? new Date(entry.c).toLocaleString() : '—'));}}, 'ⓘ') : null,
        !IS_ANDROID && api.fsAction ? h('button', {title:D.s.lang === 'fa' ? 'انتقال فایل اصلی به سطل بازیافت' : 'Move original file to recycle bin', onclick:async e=>{e.stopPropagation(); if(!await yes((D.s.lang==='fa'?'فایل اصلی به سطل بازیافت منتقل شود؟ ':'Move the original file to the recycle bin? ')+f.name))return; if(D.media[k].list[D.media[k].i]===f.p){stopEl(k); D.media[k].i=-1;} const r=await api.fsAction('trash',f.p); if(!r || !r.ok){toast((r&&r.error)||'Failed');return;} const i=D.media[k].list.indexOf(f.p); if(i>=0)removeAt(k,i);}}, '🗑') : null,
        h('button', {title:D.s.lang === 'fa' ? 'حذف فقط از فهرست' : 'Remove from playlist only', onclick: e => { e.stopPropagation(); removeAt(k, f.i); } }, '✕')
      ));
    }
  };
  emitNode(root, 0, null);
  return out;
}
function showPlayerKind(kind) {
  if (ctSubTool && ctSubTool.ctId === tab && ['music','video'].includes(ctSubTool.tool)) {
    ctSubTool.tool = kind; render();
  } else if (tab === 'music' || tab === 'video') {
    tab = kind; _lastTab = kind; render();
  }
}
function selectMediaItem(kind, index) {
  if (kind === 'video' && MP.video.native && D.media.video.i === index) {
    showPlayerKind(kind);
    api.inlineVideoCommand('play', 0); return;
  }
  showPlayerKind(kind);
  playIdx(kind,index);
}

function mediaQueueStep(kind, delta, wrap = true) {
  const items = D.media[kind].list; if (!items.length) return false;
  const current = D.media[kind].i;
  let next = current < 0 ? 0 : current + delta;
  if (MP[kind].shuf && items.length > 1) { do next = Math.floor(Math.random()*items.length); while (next === current); }
  if (wrap) next = (next + items.length) % items.length;
  if (next < 0 || next >= items.length) return false;
  playIdx(kind, next); return true;
}
function refreshPl(k) {
  const box = document.getElementById('pl-list-unified'); if (!box) return;
  if (activeToolKey() !== k) return;
  const q = (MP[k].q || '').trim().toLocaleLowerCase();
  const all = D.media[k].list.map((path,index) => ({kind:k,index,path})), tree = buildMediaTree(all.map(x => x.path), q);
  const count = document.querySelector('.media-toolbar-count');
  if (count) count.textContent = locDigits(all.length) + ' · ' + (D.s.lang === 'fa' ? 'فایل' : D.s.lang === 'ar' ? 'ملفات' : 'items');
  const L = (en,fa,ar) => D.s.lang === 'fa' ? fa : D.s.lang === 'ar' ? ar : en;
  const closed = MP[k].col, out = [];
  const emit = (node, depth) => {
    for (const dir of node.dirs.values()) {
      const folded = closed.has(dir.key), label = (folded ? L('Open folder','باز کردن پوشه','فتح المجلد') : L('Close folder','بستن پوشه','إغلاق المجلد')) + ' · ' + dir.name;
      out.push(h('button',{type:'button',class:'unified-folder',style:`--folder-depth:${Math.min(depth,12)}`,'aria-label':label,'aria-expanded':String(!folded),onclick:()=>{if(folded)closed.delete(dir.key);else closed.add(dir.key);refreshPl(k);}},
        uiEl('folderSm'),h('span',{class:'unified-folder-name',title:dir.key},dir.name),h('small',{},locDigits(dir.count)),h('span',{class:'unified-folder-disclosure','aria-hidden':'true'})));
      if (!folded) emit(dir,depth+1);
    }
    for (const file of node.files) {
      const x = all[file.i]; if (!x) continue;
      out.push(h('div',{class:'unified-media-row' + (x.kind === activeToolKey() && D.media[x.kind].i === x.index ? ' on' : ''),style:`--folder-depth:${Math.min(depth,12)}`},
        h('button',{type:'button',class:'unified-media-play',title:x.path,onclick:()=>selectMediaItem(x.kind,x.index)},uiEl(x.kind === 'music'?'music':'video'),h('span',{},file.name)),
        h('button',{type:'button',class:'unified-media-remove','aria-label':L('Remove from playlist','حذف از فهرست پخش','إزالة من قائمة التشغيل')+' · '+file.name,onclick:()=>removeAt(x.kind,x.index)},'×')));
    }
  };
  emit(tree.root,0);
  box.replaceChildren(...(out.length ? out : [h('div',{class:'empty'},t('mp_no_match'))]));
}
function setPlayerFolders(expand, k) {
  MP[k].col.clear();
  if (!expand) buildMediaTree(D.media[k].list, MP[k].q || '').allDirKeys.forEach(key => MP[k].col.add(key));
  refreshPl(k);
}

function plView(k) {
  const input = h('input',{class:'pl-search',type:'search','aria-label':t('mp_search'),placeholder:t('mp_search'),value:MP[k].q || '',oninput:e=>{MP[k].q=e.target.value;refreshPl(k);}});
  const box = h('div',{class:'pl card unified-playlist',id:'pl-'+k},h('div',{class:'pl-head'},input),h('div',{id:'pl-list-unified',class:'pl-list'}));
  setTimeout(()=>refreshPl(k),0);
  return box;
}

const FXMAP = [[/rain|lofi|chill|study|jazz|coffee|piano|sad|slow|باران|غم|تنهایی/i, 'lofi'], [/night|city|neon|club|dance|disco|remix|شب|شهر/i, 'skyline'], [/synth|retro|80s|drive|wave/i, 'synth'], [/space|star|cosmic|orbit|moon|universe|ستاره|فضا|ماه/i, 'galaxy'], [/solar|planet/i, 'solar'], [/fly|sky|cloud|wing|plane|air|travel|آسمان|پرواز/i, 'plane'], [/snow|winter|north|aurora|ice|cold|برف|زمستان/i, 'aurora'], [/sea|ocean|beach|summer|sunset|دریا|ساحل|غروب/i, 'ocean'], [/bass|drop|edm|rave|hip|rap|trap|beat|electro|techno/i, 'eq'], [/love|romantic|spring|flower|sakura|rose|heart|عشق|دل|بهار|گل/i, 'sakura'], [/dream|psyche|trip|lava|fire/i, 'lava'], [/code|hack|matrix|cyber|digital|robot/i, 'matrix'], [/forest|fairy|magic|firefly|nature|folk|acoustic|جنگل|طبیعت/i, 'fireflies'], [/deep|dive|blue|whale|water|عمق/i, 'deep'], [/speed|fast|warp|race|run|power|rock|metal/i, 'warp']];
function autoFx(p) {
  const name = (p || '').split(/[\\/]/).slice(-3).join(' ');
  for (const [re, k] of FXMAP) if (re.test(name)) return SENFX.meta.findIndex(m => m.k === k);
  let hh = 0; for (const ch of name) hh = (hh * 31 + ch.charCodeAt(0)) >>> 0; return hh % SENFX.count;
}
function mediaView(k) {
  const S = MP[k], M = D.media[k], cur = M.i >= 0 ? M.list[M.i] : null;
  const pl = plView(k);
  const L = (en,fa,ar) => D.s.lang === 'fa' ? fa : D.s.lang === 'ar' ? ar : en;
  const top = h('div', { class: 'bar2 media-toolbar' },
    h('div',{class:'media-toolbar-heading'},h('small',{},'ESMAIRO MEDIA'),h('strong',{},k === 'music' ? L('Music player','پخش‌کننده موسیقی','مشغل الموسيقى') : L('Video player','پخش‌کننده ویدئو','مشغل الفيديو')),h('span',{class:'media-toolbar-count'},locDigits(M.list.length) + ' · ' + L('items','فایل','ملفات'))),
    h('div',{class:'media-kind-switch',role:'group','aria-label':L('Player section','بخش پخش‌کننده','قسم المشغل')},
      ...['music','video'].map(kind => h('button',{type:'button',class:kind === k ? 'on' : '', 'aria-pressed':String(kind === k),onclick:()=>showPlayerKind(kind)},uiEl(kind),h('span',{},kind === 'music' ? L('Music','موسیقی','الموسيقى') : L('Video','ویدئو','الفيديو'))))),
    h('div',{class:'media-toolbar-actions'},
      h('button', { class: 'pr', onclick: async () => { const f = await api.pick(k === 'music' ? 'audio' : 'video'); if (f) await addMedia(k, f); } }, '＋ ' + (k === 'music' ? L('Audio','موسیقی','الصوت') : L('Video','ویدئو','الفيديو'))),
      h('button', { onclick: async () => { const f = await api.pick('folder'); if (f) { const n = await addMedia(k, f, true); toast(n ? '+' + locDigits(n) : t('invalid')); } } }, uiEl('folderSm'), ' ', t('mp_folder')),
      h('button', {class:'player-expand-all',onclick:()=>setPlayerFolders(true,k)},uiEl('expandAll'),' ',t('mp_expand_all')),
      h('button', {class:'player-collapse-all',onclick:()=>setPlayerFolders(false,k)},uiEl('collapseAll'),' ',t('mp_collapse_all')),
      h('button', { onclick: async () => { await rescanMedia(k); } }, uiEl('refresh'), ' ', t('mp_refresh')),
      k === 'music' && cur ? h('button', { onclick: () => openLyricsEditor(cur) }, uiEl('lyrics'), ' ', t('lyr_add')) : null,
      k === 'video' && cur ? h('button', { onclick: e => popMenu(e, audioTrackItems()) }, uiEl('audioTrack'), ' ', t('aud_btn')) : null,
      h('button', {class:'player-clear',onclick: async () => { if (M.list.length && !await yes(L('Clear this playlist? The original files will not be deleted.','فهرست این بخش پاک شود؟ فایل‌های اصلی حذف نمی‌شوند.','مسح قائمة هذا القسم؟ لن تُحذف الملفات الأصلية.'))) return; savePos(k,true); stopEl(k); S.pend = null; S.col.clear(); S.q = ''; M.list = []; M.folders = []; M.i = -1; save(); render(); } }, t('mp_clear'))));
  const err = S.err && !S.switching ? h('div', { class: 'card row', style: 'justify-content:space-between;align-items:center' },
    h('span', {}, t('nofmt')),
    h('button', { class: 'pr', onclick: () => api.launch({ type: 'app', id: '', path: S.err }) }, IS_ANDROID ? ('▶ ' + t('open_phone_player')) : t('opendef'))
  ) : null;
  let player;
  if (k === 'video') {
    const vw = h('div', { class: 'vw', id: 'vw' }, S.el || h('div', { class: S.native ? 'vph native-video-surface' : 'vph' }, S.native ? null : uiEl('video')), h('div', { id: 'n-video', class: 'nv' }, noticeEl('video') || ''), h('div', { id: 'subbox', class: 'subbox' }, subBox().filter(Boolean)), ctlBar('video'));
    autoHide(vw); player = h('div', { class: 'vwrap-col' }, vw, err);
  } else {
    const fxi = D.s.fx === -2 ? autoFx(cur) : D.s.fx, cv = h('canvas', { class: 'fxc' });
    if (FXSTOP) { try { FXSTOP(); } catch {} FXSTOP = null; }
    try { FXSTOP = (fxi >= 0 && window.SENFX) ? SENFX.create(cv, fxi, () => !!(MP.music.el && !MP.music.el.paused)) : null; } catch { FXSTOP = null; }
    const lyrPanel = h('div', { id: 'lyr-panel', class: 'lyr-panel', style: MP.music.lyrOpen ? '' : 'display:none' });
    const ap = h('div', { class: 'card ap', id: 'ap' },
      k === 'music' && S.el ? S.el : null,
      h('div', { class: 'fxw' }, fxi >= 0 ? cv : h('div', { class: 'big' }, uiEl('music')), h('div', { class: 'fxt' }, cur ? bn(cur) : '—')),
      lyrPanel,
      h('div', { id: 'n-music', class: 'nv' }, noticeEl('music') || ''), err, ctlBar('music'));
    autoHide(ap); player = ap;
  }
  setTimeout(() => { updUI(k); if (k === 'music') paintLyrics(); const a = $('.pi.on'); if (a) a.scrollIntoView({ block: 'nearest' }); }, 0);
  return h('div', { class: 'media-workspace media-' + k }, top, h('div', { class: 'mw' }, player, pl), IS_ANDROID ? null : h('small', { class: 'mu', style: 'display:block;margin-top:8px;text-align:center' }, t('kb_hint')));
}
addEventListener('beforeunload', () => { savePos('video', true); savePos('music', true); api.streamStop().catch(() => {}); api.save(D); });
let _lastBlurOrFocusAt = 0;
addEventListener('blur', () => { _lastBlurOrFocusAt = Date.now(); });
addEventListener('focus', () => { _lastBlurOrFocusAt = Date.now(); });
function showMediaHud(text) {
  const host = document.fullscreenElement || document.body;
  let hud = document.getElementById('media-hud');
  if (!hud) { hud = h('div', { id: 'media-hud', class: 'media-hud' }); }
  if (hud.parentElement !== host) host.appendChild(hud);
  hud.textContent = locDigits(text);
  hud.classList.add('on');
  clearTimeout(hud._t);
  hud._t = setTimeout(() => hud.classList.remove('on'), 900);
}
function adjustVol(k, delta) {
  const S = MP[k], el = S.el; if (!el) return;
  const next = Math.max(0, Math.min(1, Math.round((el.volume + delta) * 100) / 100));
  el.volume = next; el.muted = false; S.vol = next;
  const vs = document.querySelector('.ctl input.vol'); if (vs) { vs.value = String(next); vs.style.setProperty('--p', next * 100 + '%'); }
  updUI(k);
  showMediaHud(`🔊 ${Math.round(next * 100)}%`);
}
document.addEventListener('keydown', e => {
  // Browser guests own their transport; do not redirect their keys to music.
  if (activeToolKey() === 'browser') return;
  // Media transport keys work on other app tabs.
  if (e.code === 'MediaTrackNext') { const ak = activeMediaKey(); if (ak) { e.preventDefault(); mediaStep(ak, 1); } return; }
  if (e.code === 'MediaTrackPrevious') { const ak = activeMediaKey(); if (ak) { e.preventDefault(); mediaStep(ak, -1); } return; }
  if (e.code === 'MediaPlayPause') { const ak = activeMediaKey(); if (ak === 'video' && MP.video.native) { e.preventDefault(); api.inlineVideoCommand(MP.video.nativePlaying ? 'pause' : 'play', 0); } else if (ak && MP[ak].el) { e.preventDefault(); const el = MP[ak].el; if (el.paused) el.play().catch(() => {}); else el.pause(); } return; }

  const ak = activeToolKey();
  if (ak !== 'video' && ak !== 'music') return;
  const tg = e.target;
  const isTyping = tg && (tg.isContentEditable || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || (tg.tagName === 'INPUT' && !['range', 'checkbox', 'radio', 'button'].includes(tg.type)));
  if (isTyping || document.querySelector('.ov')) return;
  const S = MP[ak], el = S.el;

  // F always toggles fullscreen (layout-independent e.code — works in FA/AR/EN keyboards!)
  if (e.code === 'KeyF' && !e.ctrlKey && !e.altKey && !e.metaKey) {
    e.preventDefault(); e.stopPropagation();
    toggleFsEl(ak === 'video' ? 'vw' : 'ap');
    return;
  }
  if (!el) return;
  // Space always toggles play/pause (even if a button or slider has focus!)
  if (e.code === 'Space' && !e.ctrlKey && !e.altKey && !e.metaKey) {
    e.preventDefault(); e.stopPropagation();
    if (el.paused) el.play().catch(() => {}); else el.pause();
    showMediaHud(el.paused ? '⏸' : '▶');
    return;
  }
  // Ignore Alt+Arrow (prevents Alt+Tab stray jumps!) and brief focus-return window after Alt+Tab
  if (e.altKey || Date.now() - _lastBlurOrFocusAt < 220) return;

  const isCtrl = e.ctrlKey || e.metaKey;
  if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') {
    e.preventDefault(); e.stopPropagation();
    const dir = e.code === 'ArrowRight' ? 1 : -1;
    const step = isCtrl ? 180 : e.shiftKey ? 30 : 5;
    seekTrue(ak, trueCur(ak) + dir * step);
    const lbl = step >= 60 ? `${dir > 0 ? '+' : '−'}${step / 60}m` : `${dir > 0 ? '+' : '−'}${step}s`;
    showMediaHud(`${dir > 0 ? '⏩' : '⏪'} ${lbl}`);
    return;
  }
  if (e.code === 'ArrowUp' || e.code === 'ArrowDown') {
    e.preventDefault(); e.stopPropagation();
    const dir = e.code === 'ArrowUp' ? 1 : -1;
    const step = isCtrl ? 0.35 : e.shiftKey ? 0.15 : 0.05;
    adjustVol(ak, dir * step);
    return;
  }
  if (e.code === 'KeyM' && !isCtrl && !e.altKey) {
    e.preventDefault(); el.muted = !el.muted; updUI(ak);
    showMediaHud(el.muted ? '🔇' : '🔊 ' + Math.round(el.volume * 100) + '%');
  }
}, { capture: true });

// ---------- workspace: tabs (web pages + built-in file explorer) in 1 or 2 panes, with browser features ----------
const bhost = h('div', { id: 'bhost' }); document.body.append(bhost);
const BR = { tabs: [], cur: [-1, -1], ap: 0, n: 0, find: false, blk: 0, init: 0, media: [], dd: -1, closed: [], hq: '' };
const ENG = { google: 'https://www.google.com/search?q=', ddg: 'https://duckduckgo.com/?q=', bing: 'https://www.bing.com/search?q=', brave: 'https://search.brave.com/search?q=' };
const DIAL = [['Google', 'https://www.google.com'], ['YouTube', 'https://www.youtube.com'], ['Wikipedia', 'https://www.wikipedia.org'], ['GitHub', 'https://github.com'], ['Reddit', 'https://www.reddit.com'], ['X', 'https://x.com'], ['Telegram', 'https://web.telegram.org'], ['Gmail', 'https://mail.google.com']];
const CONT = [['personal', '#4a8cff'], ['work', '#ff9f43'], ['shopping', '#2ecc71'], ['banking', '#ff5c5c']];
const hostOf = u => { try { return new URL(u).hostname; } catch { return ''; } };
const toUrl = s => {
  s = s.trim(); if (!s) return '';
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(s) || /^view-source:/i.test(s)) return s;
  if (!/\s/.test(s) && /^(localhost|[\w-]+(\.[\w-]+)+)(:\d+)?([/?#].*)?$/i.test(s)) return 'https://' + s;
  return (ENG[D.b.engine] || ENG.google) + encodeURIComponent(s);
};
const bcur = () => BR.tabs[BR.cur[BR.ap]];
const partOf = c => c.priv ? 'sen-private' : c.ct ? 'persist:sen-ct-' + c.ct : 'persist:sen-prof-' + (c.prof || (D.b && D.b.activeProf) || 'default');
const profList = () => (Array.isArray(D.b.profiles) && D.b.profiles.length) ? D.b.profiles : [{ id: 'default', name: 'Personal', color: '#3b82f6' }];
const activeProfObj = () => profList().find(p => p.id === D.b.activeProf) || profList()[0];
const authUserIdx = () => Math.max(0, profList().findIndex(p => p.id === (D.b.activeProf || 'default')));
// The provider, not an ESMAIRO profile index, chooses the signed-in account.
const withGoogleAuth = u => u;
const mobileUA = () => 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) ' + ((boot.ua || '').match(/Chrome\/[\d.]+/) || ['Chrome/130.0.0.0'])[0] + ' Mobile Safari/537.36';
const DARKCSS = 'html{filter:invert(1) hue-rotate(180deg)!important}img,video,canvas,picture{filter:invert(1) hue-rotate(180deg)!important}';
const READER = `(function(){const a=document.querySelector('article')||document.querySelector('main')||document.body;const ps=[...a.querySelectorAll('h1,h2,h3,p,li,blockquote,img')].filter(e=>e.tagName==='IMG'?e.width>200:/^H/.test(e.tagName)||e.textContent.trim().length>30);const t=document.title;document.body.innerHTML='';document.body.style.cssText='max-width:720px;margin:40px auto;padding:0 20px;font:19px/1.8 Georgia,serif;background:#faf8f3;color:#222';const h=document.createElement('h1');h.textContent=t;document.body.append(h);ps.forEach(e=>{const c=e.cloneNode(true);if(c.tagName==='IMG')c.style.maxWidth='100%';document.body.append(c)})})()`;
const ALOUD = `(function(){if(speechSynthesis.speaking){speechSynthesis.cancel();return}const t=(getSelection().toString()||(document.querySelector('article')||document.body).innerText).slice(0,9000);const u=new SpeechSynthesisUtterance(t);speechSynthesis.speak(u)})()`;
const PIPJS = `(function(){const v=[...document.querySelectorAll('video')].sort((a,b)=>b.clientWidth*b.clientHeight-a.clientWidth*a.clientHeight)[0];if(v)v.requestPictureInPicture()})()`;
function histAdd(c) {
  if (c.priv || !/^https?:/.test(c.url)) return; const H = D.b.hist;
  if (H[0] && H[0].url === c.url) return; H.unshift({ url: c.url, title: c.title || hostOf(c.url), at: Date.now() }); if (H.length > 1000) H.length = 1000; save();
}
function syncSess() { D.b.sess = BR.tabs.filter(x => !x.priv && (x.url || x.kind === 'fs')).map(x => ({ k: x.kind, u: x.url, path: x.fs.path, pin: x.pin, ct: x.ct, prof: x.prof, pane: x.pane })).slice(0, 14); save(); }
function fixCur() {
  for (const p of [0, 1]) { const c = BR.tabs[BR.cur[p]]; if (!c || c.pane !== p) { let k = -1; BR.tabs.forEach((x, i) => { if (x.pane === p) k = i; }); BR.cur[p] = k; } }
  if (!BR.tabs.some(x => x.pane === BR.ap)) BR.ap = BR.ap ? 0 : 1;
}
function mkWv(c) {
  if (IS_ANDROID || c.wv || c.mk) return; c.mk = true;
  api.brPart(partOf(c)).then(() => {
    c.mk = false; if (!BR.tabs.includes(c)) return;
    const wv = document.createElement('webview');
    wv.setAttribute('partition', partOf(c)); wv.setAttribute('useragent', c.mobile ? mobileUA() : (boot.ua || '')); wv.setAttribute('src', c.url);
    wv.addEventListener('dom-ready', () => { c.ready = true; if (D.b.dark) wv.insertCSS(DARKCSS).catch(() => {}); if (c.muted) { try { wv.setAudioMuted(true); } catch {} } paintBr(); });
    wv.addEventListener('did-start-loading', () => { c.loading = true; paintBr(); });
    wv.addEventListener('did-stop-loading', () => { c.loading = false; try { c.url = wv.getURL(); } catch {} paintBr(); });
    wv.addEventListener('page-title-updated', e => { c.title = e.title; if (D.b.hist[0] && D.b.hist[0].url === c.url) D.b.hist[0].title = e.title; paintBr(); });
    wv.addEventListener('page-favicon-updated', e => { c.fav = (e.favicons || [])[0] || ''; paintBr(); });
    wv.addEventListener('did-navigate', e => { if (c === bcur()) BR.media = []; c.url = e.url; histAdd(c); syncSess(); paintBr(); });
    wv.addEventListener('did-navigate-in-page', e => { if (e.isMainFrame) { c.url = e.url; paintBr(); } });
    wv.addEventListener('media-started-playing', () => { c.audible = true; paintBr(); }); wv.addEventListener('media-paused', () => { c.audible = false; paintBr(); });
    wv.addEventListener('focus', () => { if (BR.ap !== c.pane) { BR.ap = c.pane; paintBr(); } });
    bhost.append(wv); c.wv = wv; paintBr();
  });
}
function newTab(o = {}) {
  const c = { id: ++BR.n, kind: o.kind || 'web', url: o.url || '', title: '', fav: '', priv: !!o.priv, ct: o.ct || '', prof: o.prof || D.b.activeProf || 'default', pane: D.b.cols === 2 ? (o.pane != null ? o.pane : BR.ap) : 0, pin: !!o.pin,
    muted: false, audible: false, loading: false, ready: false, wv: null, mobile: false, at: Date.now(), fsv: 0, fs: { path: '', back: [], fwd: [], items: [], drives: [], known: [], err: '' } };
  BR.tabs.push(c); const i = BR.tabs.length - 1;
  if (!o.bg) { BR.cur[c.pane] = i; BR.ap = c.pane; } else if (BR.cur[c.pane] < 0) BR.cur[c.pane] = i;
  if (c.kind === 'fs') fsGo(c, o.path || '', false);
  paintBr(); syncSess(); return c;
}
function closeTab(i) {
  const c = BR.tabs[i]; if (!c) return;
  if (c.kind === 'web' && c.url && !c.priv) { BR.closed.unshift({ url: c.url, ct: c.ct, pane: c.pane }); BR.closed.length = Math.min(BR.closed.length, 15); }
  if (IS_ANDROID && typeof api.inlineClose === 'function') api.inlineClose(c.id);
  if (c.wv) c.wv.remove(); BR.tabs.splice(i, 1); BR.cur = BR.cur.map(x => x > i ? x - 1 : x === i ? -1 : x); fixCur();
  if (!BR.tabs.length) newTab({}); paintBr(); syncSess();
}
function selectTab(i) { const c = BR.tabs[i]; if (!c) return; BR.cur[c.pane] = i; BR.ap = c.pane; paintBr(); }
function setCols(n) {
  D.b.cols = n; save();
  if (n === 1) { BR.tabs.forEach(x => { x.pane = 0; }); BR.cur[1] = -1; BR.ap = 0; fixCur(); } else if (!BR.tabs.some(x => x.pane === 1)) newTab({ pane: 1 });
  render();
}
function movePane(i) { const c = BR.tabs[i]; if (!c || D.b.cols !== 2) return; const old = c.pane; c.pane = 1 - old; if (BR.cur[old] === i) BR.cur[old] = -1; BR.cur[c.pane] = i; BR.ap = c.pane; fixCur(); paintBr(); }
function toggleMute(x) { x.muted = !x.muted; if (x.wv && x.ready) { try { x.wv.setAudioMuted(x.muted); } catch {} } paintBr(); }
function navTo(u) {
  if (IS_ANDROID) { let c = bcur(); if (!c) { c = newTab({}); } c.kind = 'web'; c.url = withGoogleAuth(u); api.inlineNavigate(c.url, c.id); paintBr(); return; }
  let c = bcur(); if (!c) { newTab({ url: u }); return; }
  if (c.kind === 'fs') c.kind = 'web';
  c.url = u; c.ready = false; if (!c.wv) mkWv(c); else c.wv.setAttribute('src', u); paintBr();
}
const wvDo = f => { const c = bcur(); if (c && c.kind === 'web' && c.wv && c.ready) { try { return f(c.wv, c); } catch {} } };
function openWeb(u) { if (IS_ANDROID && typeof api.inlineNavigate === 'function') { tab = 'browser'; if (!BR.init) { BR.init = 1; initBr(); } render(); navTo(u); return; } if (!isLicensed()) { showLicenseModal(t('lic_locked_toast')); return; } tab = 'browser'; if (!BR.init) { BR.init = 1; initBr(); } newTab({ url: u }); render(); }
let fsClipboard = '';
const EXPLORER = { title: '', fsv: 0, fs: { path: '', back: [], fwd: [], items: [], drives: [], known: [], err: '' } };
function openExplorer(p) {
  if (!isLicensed()) { showLicenseModal(t('lic_locked_toast')); return; }
  tab = 'explorer'; ctSubTool = null;
  if (IS_ANDROID) { render(); return; }
  EXPLORER.loaded = true; render(); fsGo(EXPLORER, p == null ? EXPLORER.fs.path : p, false);
}
function explorerView() {
  const L = (en,fa,ar) => D.s.lang === 'fa' ? fa : D.s.lang === 'ar' ? ar : en;
  if (IS_ANDROID) return h('div',{class:'explorer-workspace explorer-mobile-workspace'},
    workspacePageHeader(t('explorer'), L('Browse your files using the secure Android file picker.','فایل‌هایت را با انتخابگر امن اندروید مرور کن.','تصفح ملفاتك باستخدام منتقي أندرويد الآمن.'),'folderSm'),
    h('section',{class:'explorer-mobile card'},
      h('div',{class:'explorer-mobile-art','aria-hidden':'true'},uiEl('folders')),
      h('small',{},'ESMAIRO FILES'),h('h2',{},L('Your files, in one place','فایل‌های تو، یک‌جا','ملفاتك في مكان واحد')),
      h('p',{},L('Choose a folder to open the Android system picker. Available actions depend on your device’s file app.','برای انتخاب پوشه، فایل‌گردان سیستم اندروید باز می‌شود. امکانات آن به برنامه فایل دستگاه بستگی دارد.','اختر مجلداً لفتح منتقي ملفات النظام. تعتمد الإجراءات المتاحة على تطبيق الملفات في جهازك.')),
      h('button',{class:'pr explorer-open-picker',type:'button',onclick:()=>api.pick('folder')},uiEl('folderSm'),' ',L('Browse folders','مرور پوشه‌ها','تصفح المجلدات')),
      h('div',{class:'explorer-mobile-note'},uiEl('shield'),h('span',{},L('Folder access is managed by Android.','دسترسی به پوشه‌ها توسط اندروید مدیریت می‌شود.','يتولى أندرويد إدارة الوصول إلى المجلدات.')))));
  if (!EXPLORER.loaded) { EXPLORER.loaded = true; setTimeout(() => fsGo(EXPLORER, EXPLORER.fs.path, false), 0); }
  return h('div',{class:'explorer-workspace'},
    workspacePageHeader(t('explorer'),L('Browse folders and manage your files.','پوشه‌ها و فایل‌هایتان را مدیریت کنید.','تصفح المجلدات وأدر ملفاتك.'),'folderSm'),
    h('section', { class: 'explorer-shell card', id: 'explorer-shell' }, explorerContent(EXPLORER)));
}
function explorerContent(c) {
  const f = c.fs;
  const item = (icon, name, path) => h('button', { class: 'explorer-side-item' + (f.path === path ? ' on' : ''), title: path || t('sys_thispc'), 'aria-current': f.path === path ? 'page' : null, onclick: () => fsGo(c, path) }, uiEl(icon), h('span', {}, name));
  return h('div', { class: 'explorer-layout' },
    h('aside', { class: 'explorer-side' },
      h('h3', {}, t('explorer')),
      item('sys_pc', t('sys_thispc'), ''),
      f.known.length ? h('small', {}, t('ex_quick')) : null,
      f.known.map(([name, path]) => item('folderSm', name || path, path)),
      f.drives.length ? h('small', {}, t('sys_thispc')) : null,
      f.drives.map(d => item('sys_pc', d.p, d.p))
    ),
    h('div', { class: 'explorer-content' }, fsView(c))
  );
}
function initBr() {
  const s = D.b.sess || []; if (D.b.cols !== 2) D.b.cols = 1;
  const legacyExplorer = s.find(e => e && typeof e === 'object' && e.k === 'fs');
  if (legacyExplorer && !EXPLORER.loaded) EXPLORER.fs.path = legacyExplorer.path || '';
  s.filter(e => typeof e === 'string' || e.k !== 'fs').forEach((e, i) => { const o = typeof e === 'string' ? { u: e } : e; newTab({ kind: 'web', url: o.u, path: o.path, pin: o.pin, ct: o.ct, prof: o.prof, pane: o.pane, bg: i > 0 }); });
  if (!BR.tabs.length) newTab({}); if (D.b.cols === 2 && !BR.tabs.some(x => x.pane === 1)) newTab({ pane: 1, bg: true });
}
function placeBrowser() {
  const activeCt = (D.customTabs || []).find(x => x.id === tab);
  const on = tab === 'browser' || !!(activeCt && ctSubTool && ctSubTool.ctId === activeCt.id && ctSubTool.tool === 'browser');
  bhost.style.visibility = on ? 'visible' : 'hidden';
  if (IS_ANDROID && typeof api.inlinePosition === 'function') {
    const current = on ? bcur() : null;
    const pe = current && current.url ? $('#bp' + BR.ap) : null;
    const r = pe && pe.getBoundingClientRect();
    api.inlinePosition(r ? r.left : 0, r ? r.top : 0, r ? r.width : 0, r ? r.height : 0, window.devicePixelRatio || 1, Boolean(r), current ? current.id : 0, current ? current.url : '');
  }
  if (!on) return;
  BR.tabs.forEach((x, i) => {
    if (!x.wv) return; const pe = $('#bp' + x.pane), vis = x.kind === 'web' && x.url && BR.cur[x.pane] === i && pe;
    if (!vis) { x.wv.style.display = 'none'; return; }
    const r = pe.getBoundingClientRect(); Object.assign(x.wv.style, { display: 'flex', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  });
}
addEventListener('resize', placeBrowser);
let _inlineFrame = 0; document.addEventListener('scroll', () => { if (!_inlineFrame) _inlineFrame = requestAnimationFrame(() => { _inlineFrame = 0; placeBrowser(); }); }, true);
window.__esmairoInlineUrl = (tabId, u) => {
  const c = BR.tabs.find(x => x.id === tabId); if (!c) return;
  c.url = u; histAdd(c); syncSess();
  if (c !== bcur() || activeToolKey() !== 'browser') return;
  const inp = $('#brurl'); if (inp && document.activeElement !== inp) inp.value = u;
  const security = $('#brsecurity'); if (security) { const secure = /^https:/i.test(u); security.classList.toggle('ok', secure); security.replaceChildren(uiEl(secure ? 'lock' : 'browser')); }
};
// ----- built-in file explorer -----
const parentOf = p => { if (!p) return ''; const m = p.replace(/[\\/]+$/, ''); if (/^[A-Za-z]:$/.test(m)) return ''; const q = m.replace(/[\\/][^\\/]*$/, ''); return /^[A-Za-z]:$/.test(q) ? q + '\\' : q; };
const joinP = (a, b) => a.replace(/[\\/]+$/, '') + '\\' + b;
const EXT = [[/\.(png|jpe?g|gif|webp|bmp|svg|ico)$/i, '🖼️'], [/\.(mp4|mkv|avi|mov|wmv|webm|m4v)$/i, '🎬'], [/\.(mp3|flac|wav|ogg|m4a|aac|opus)$/i, '🎵'], [/\.(zip|rar|7z|tar|gz)$/i, '🗜️'], [/\.(exe|msi|bat|lnk)$/i, '⚙️'], [/\.pdf$/i, '📕'], [/\.(txt|md|log|json|xml|csv)$/i, '📝'], [/\.(docx?|xlsx?|pptx?)$/i, '📄']];
async function fsGo(c, p, push = true) {
  const f = c.fs, request = c.fsRequest = (c.fsRequest || 0) + 1; if (push) { f.back.push(f.path); f.fwd = []; }
  f.path = p; f.err = '';
  if (!p) { const drives = await api.fsDrives(), known = await api.fsKnown(); if (request !== c.fsRequest) return; f.drives = drives; f.known = known; f.items = []; }
  else { const r = await api.fsList(p); if (request !== c.fsRequest) return; if (r.error) { f.err = r.error; f.items = []; } else f.items = r.items.sort((a, b) => (b.d - a.d) || a.n.localeCompare(b.n, undefined, { numeric: true })); }
  c.title = p ? (p.replace(/[\\/]+$/, '').split(/[\\/]/).pop() || p) : t('sys_thispc'); c.fsv++; if (c === EXPLORER) { const host = $('#explorer-shell'); if (host) host.replaceChildren(explorerContent(c)); } else { paintBr(); syncSess(); }
}
function openFsFile(p) {
  const lo = p.toLowerCase();
  if (MEXT.video.some(e => lo.endsWith(e))) { tab = 'video'; addMedia('video', [p]); render(); }
  else if (MEXT.music.some(e => lo.endsWith(e))) { tab = 'music'; addMedia('music', [p]); render(); }
  else api.launch({ type: 'app', id: '', path: p });
}
function fsView(c) {
  const f = c.fs, go = p => fsGo(c, p), rt = D.s.lang !== 'en', nb = (l, fn, ttl) => h('button', { type:'button', class: 'rb sm', title: ttl, 'aria-label':ttl, onclick: fn }, l);
  const L = (en,fa,ar) => D.s.lang === 'fa' ? fa : D.s.lang === 'ar' ? ar : en;
  const pin = h('input', { class: 'brurl', 'aria-label':L('Folder path','مسیر پوشه','مسار المجلد'), value: f.path || t('sys_thispc'), onkeydown: e => { if (e.key === 'Enter') { const v = e.target.value.trim(); go(!v || v === t('sys_thispc') ? '' : v); } } });
  const back = () => { if (f.back.length) { f.fwd.push(f.path); fsGo(c, f.back.pop(), false); } }, fwd = () => { if (f.fwd.length) { f.back.push(f.path); fsGo(c, f.fwd.pop(), false); } };
  const act = async (action, path, arg) => { const r = await api.fsAction(action, path, arg); if (r && r.error) toast('⚠ ' + r.error); else fsGo(c, f.path, false); };
  const newFolder = async () => { const n = await ask(D.s.lang === 'fa' ? 'نام پوشه جدید' : D.s.lang === 'ar' ? 'اسم المجلد الجديد' : 'New folder name'); if (n) act('mkdir', f.path, n); };
  const bar = h('div', { class: 'brbar fsbar' }, nb(rt ? '▶' : '◀', back, L('Back','قبلی','السابق')), nb(rt ? '◀' : '▶', fwd, L('Forward','بعدی','التالي')), nb('↑', () => go(parentOf(f.path)), L('Parent folder','پوشه بالاتر','المجلد الأعلى')), pin, nb('⟳', () => fsGo(c, f.path, false), L('Refresh','تازه‌سازی','تحديث')), f.path ? nb('＋ 📁', newFolder, D.s.lang === 'fa' ? 'پوشه جدید' : 'New folder') : null, f.path && fsClipboard ? nb('📋', () => act('copy', fsClipboard, f.path), D.s.lang === 'fa' ? 'چسباندن کپی' : 'Paste copy') : null, nb('↗', () => api.launch({ type: 'folder', id: '', path: f.path || 'C:\\' }), t('ex_win')));
  let body;
  if (!f.path) {
    body = h('div', { class: 'fsb' }, h('h4', {}, t('ex_quick')), h('div', { class: 'fsq' }, f.known.map(([k, p]) => h('button', { type:'button', class: 'tile', title:p, onclick: () => go(p) }, h('span', { class: 'ic', style: '--z:40px' }, '📁'), h('span', { class: 'nm' }, p.split(/[\\/]/).pop())))),
      h('h4', {}, t('sys_thispc')), f.drives.map(d => h('button', { type:'button', class: 'fsd', onclick: () => go(d.p) }, h('span', { class: 'ic', style: '--z:34px' }, '💽'), h('div', { class: 'dmb' }, h('b', {}, d.p), h('div', { class: 'bar' }, h('i', { style: `width:${d.t ? (d.t - d.f) / d.t * 100 : 0}%` })), h('small', {}, d.t ? `${B(d.f)} ${t('free')} / ${B(d.t)}` : '')))));
  } else {
    const list = h('tbody', {}), count = h('span',{class:'fs-count','aria-live':'polite'});
    const empty = h('div',{class:'fs-empty',hidden:true},L('No matching files','فایلی با این نام پیدا نشد','لا توجد ملفات مطابقة'));
    const filter = h('input',{type:'search',class:'fs-search','aria-label':L('Filter this folder','جست‌وجو در این پوشه','تصفية هذا المجلد'),placeholder:L('Filter this folder…','جست‌وجو در این پوشه…','تصفية هذا المجلد…'),oninput:e=>{
      const q=e.target.value.trim().toLocaleLowerCase(); let n=0;
      for(const row of list.children){const show=!q || row.dataset.name.toLocaleLowerCase().includes(q);row.hidden=!show;if(show)n++;}
      count.textContent=locDigits(n)+' / '+locDigits(f.items.length); empty.hidden=!!n || !!f.err;
    }});
    count.textContent=locDigits(f.items.length)+' / '+locDigits(f.items.length);
    list.replaceChildren(...f.items.map(it => {
        const full = joinP(f.path, it.n), open = () => { if (it.d) go(full); else openFsFile(full); };
        const menu = e => { e.preventDefault(); popMenu(e, [[t('launch'), open], [D.s.lang === 'fa' ? 'کپی فایل / پوشه' : 'Copy file / folder', () => { fsClipboard = full; toast('✓'); }], [D.s.lang === 'fa' ? 'تغییر نام' : 'Rename', async () => { const n = await ask(t('rename'), it.n); if (n && n !== it.n) act('rename', full, n); }], [D.s.lang === 'fa' ? 'انتقال به سطل بازیافت' : 'Move to recycle bin', async () => { if (await yes((D.s.lang === 'fa' ? 'انتقال به سطل بازیافت؟' : 'Move to recycle bin?') + ' ' + it.n)) act('trash', full); }], [L('Hide (Windows)','مخفی کردن (ویندوز)','إخفاء (ويندوز)'), () => act('hide', full)], [L('Unhide (Windows)','نمایان کردن (ویندوز)','إظهار (ويندوز)'), () => act('unhide', full)], [t('ex_copy'), () => { navigator.clipboard.writeText(full).catch(() => {}); toast('✓'); }], [t('ex_win'), () => api.launch({ type: 'folder', id: '', path: it.d ? full : f.path })]]); };
        return h('tr', { 'data-name':it.n, onclick: open, oncontextmenu: menu },
          h('td', {}, h('span', { class: 'fs-file-icon', 'aria-hidden':'true' }, it.d ? uiEl('folderSm') : ((EXT.find(([r]) => r.test(it.n)) || [0, '📄'])[1])), h('span',{class:'fs-file-name'},it.n)), h('td', {}, it.m ? fmtc({ dateStyle: 'medium', timeStyle: 'short' }, tzv()).format(it.m) : ''), h('td', {}, it.d ? '' : B(it.s)), h('td', {}, h('button', { class: 'rb sm', title:L('Actions','عملیات','الإجراءات'), 'aria-label':L('Actions for ','عملیات برای ','إجراءات لـ ')+it.n, onclick: e => { e.stopPropagation(); menu(e); } }, '⋯')));
      }));
    if (!f.items.length && !f.err) empty.hidden=false;
    body = h('div', { class: 'fsb' }, h('div',{class:'fs-list-heading'},h('div',{},h('small',{},L('CURRENT FOLDER','پوشه فعلی','المجلد الحالي')),h('h3',{},c.title || f.path)), h('div',{class:'fs-filter'},filter,count)),
      f.err ? h('div', { class: 'empty',role:'alert' }, f.err) : h('div',{class:'fs-table-wrap'},h('table', { class: 'dt' }, h('thead', {}, h('tr', {}, h('th', {}, t('name')), h('th', {}, t('ex_mod')), h('th', {}, t('ex_size')), h('th',{'aria-label':L('Actions','عملیات','الإجراءات')}))), list),empty));
  }
  return h('div', { class: 'fsw' }, bar, body);
}
// ----- speed dial (editable) -----
const dialList = () => D.b.dial || DIAL.map(([t_, u]) => ({ t: t_, u }));
const dialSet = a => { D.b.dial = a; save(); render(); };
function dialMove(a, b) { if (a < 0 || a === b) return; const l = [...dialList()], [x] = l.splice(a, 1); l.splice(b, 0, x); dialSet(l); }
async function dialAdd() { const n = await ask(t('name')); if (!n) return; const u = await ask('URL', 'https://'); if (!u) return; dialSet([...dialList(), { t: n, u: toUrl(u) }]); }
function dialMenu(e, i) {
  popMenu(e, [[t('b_edit'), async () => { const l = [...dialList()], n = await ask(t('name'), l[i].t); if (!n) return; const u = await ask('URL', l[i].u); if (!u) return; l[i] = { t: n, u: toUrl(u) }; dialSet(l); }],
    [t('b_rem'), () => { const l = [...dialList()]; l.splice(i, 1); dialSet(l); }], [t('b_rst'), () => { D.b.dial = null; save(); render(); }]]);
}
function dialEl() {
  const tile = (x, i) => h('div', { class: 'tile', draggable: 'true', onclick: () => navTo(x.u), oncontextmenu: e => { e.preventDefault(); dialMenu(e, i); },
    ondragstart: () => { BR.dd = i; }, ondragover: e => e.preventDefault(), ondrop: e => { e.preventDefault(); e.stopPropagation(); dialMove(BR.dd, i); } },
    h('img', { src: 'https://www.google.com/s2/favicons?domain=' + hostOf(x.u) + '&sz=64', width: 40, height: 40 }), h('span', { class: 'nm' }, x.t));
  const L = (en,fa,ar) => D.s.lang === 'fa' ? fa : D.s.lang === 'ar' ? ar : en;
  return h('div',{class:'br-start br-desktop-start'},
    h('div',{class:'br-start-hero'},h('span',{class:'br-start-icon'},uiEl('browser')),h('small',{},'ESMAIRO BROWSER'),h('h2',{},L('The web, on your terms','وب، به سبک شما','الويب بطريقتك')),h('p',{},L('Find your way from the address bar, or return to a favorite destination.','از نوار نشانی جست‌وجو کنید یا به یکی از مقصدهای محبوب خود برگردید.','ابحث من شريط العنوان أو عد إلى إحدى وجهاتك المفضلة.'))),
    h('section',{class:'br-destinations'},h('div',{class:'br-start-label'},L('Your destinations','مقصدهای شما','وجهاتك')),h('div', { class: 'dial' }, dialList().map(tile), h('button', { type:'button', class: 'tile br-dial-add', onclick: dialAdd }, h('span', { class: 'ic bd', style: '--z:40px' }, uiEl('plus')), h('span', { class: 'nm' }, t('add'))))));
}
// ----- painting -----
function androidBrowserPane() {
  const ap = activeProfObj(), idx = authUserIdx();
  const quickLinks = [
    ['Gmail', 'https://mail.google.com/'],
    ['YouTube', 'https://www.youtube.com/'],
    ['Google Drive', 'https://drive.google.com/'],
    ['Gemini', 'https://gemini.google.com/'],
    ['Google Account', 'https://myaccount.google.com/'],
    ['Add Google Account', 'https://accounts.google.com/AddSession']
  ];
  const L = (en,fa,ar) => D.s.lang === 'fa' ? fa : D.s.lang === 'ar' ? ar : en;
  return h('div', { class: 'br-start br-start-mobile' },
    h('div',{class:'br-start-hero'},h('span',{class:'br-start-icon'},uiEl('browser')),h('small',{},'ESMAIRO BROWSER'),
      h('h2',{},L('A better place to browse','فضایی بهتر برای وب‌گردی','مكان أفضل للتصفح')),
      h('p',{},L('Search or enter an address above, or choose a shortcut.','بالا جست‌وجو کن یا یک میان‌بر را انتخاب کن.','ابحث أو أدخل عنواناً أعلاه، أو اختر اختصاراً.'))),
    h('div',{class:'br-account-note'},h('i',{class:'br-pdot',style:`background:${ap.color}`}),h('b',{},ap.name),h('small',{},t('br_android_note'))),
    h('div',{class:'br-start-label'},L('Quick access','دسترسی سریع','وصول سريع')),
    h('div',{class:'br-quick-links'},quickLinks.map(([lbl,u])=>h('button',{type:'button',onclick:()=>navTo(u)},h('span',{'aria-hidden':'true'},lbl.slice(0,1)),h('b',{},lbl)))),
    h('div',{class:'br-start-label'},L('Your shortcuts','میان‌برهای شما','اختصاراتك')),
    h('div', { class:'dial' }, dialList().map(x => h('button', {type:'button', class:'tile', onclick:()=>navTo(x.u)},
      h('img',{src:'https://www.google.com/s2/favicons?domain='+hostOf(x.u)+'&sz=64',width:38,height:38,alt:''}), h('span',{class:'nm'},x.t)))));

}
function paintPane(p) {
  const el = $('#bp' + p); if (!el) return; const c = BR.tabs[BR.cur[p]];
  el.classList.toggle('act', D.b.cols === 2 && BR.ap === p);
  const key = c ? `${c.id}:${c.kind}:${c.url ? 1 : 0}:${c.fsv}:${D.s.lang}:${D.b.activeProf}:${IS_ANDROID ? 1 : 0}` : 'none';
  if (el._k === key) return; el._k = key;
  if (IS_ANDROID) { el.replaceChildren(androidBrowserPane()); return; }
  el.replaceChildren(...(c && c.kind === 'fs' ? [fsView(c)] : !c || !c.url ? [dialEl()] : []));
}
function paintBr() {
  BR.tabs.forEach((x, i) => { if (x.kind === 'web' && x.url && !x.wv && (i === BR.cur[0] || i === BR.cur[1])) mkWv(x); });
  [0, 1].forEach(i => { const x = BR.tabs[BR.cur[i]]; if (x) x.at = Date.now(); });
  const tb = $('#brtabs'), c = bcur();
  if (tb) {
    const order = BR.tabs.map((_, i) => i).sort((a, b) => (BR.tabs[b].pin ? 1 : 0) - (BR.tabs[a].pin ? 1 : 0) || a - b);
    tb.replaceChildren(...order.map(i => {
      const x = BR.tabs[i], on = i === BR.cur[BR.ap], on2 = D.b.cols === 2 && i === BR.cur[1 - BR.ap], ct = CONT.find(k => k[0] === x.ct);
      return h('div', { class: 'bt' + (on ? ' on' : on2 ? ' on2' : '') + (x.pin ? ' pin' : ''), style: ct ? `border-bottom:3px solid ${ct[1]}` : '', title: x.title || x.url, onclick: () => selectTab(i), oncontextmenu: e => { e.preventDefault(); tabMenu(e, i); } },
        x.kind === 'fs' ? h('span', {}, '🗂️') : x.fav ? h('img', { src: x.fav }) : h('span', {}, x.priv ? '🕶' : '🌐'),
        x.pin ? null : h('span', { class: 'nm' }, (D.b.cols === 2 ? (x.pane ? '◨ ' : '◧ ') : '') + (x.title || hostOf(x.url) || t('b_new'))),
        x.audible || x.muted ? h('span', { class: 'au', onclick: e => { e.stopPropagation(); toggleMute(x); } }, x.muted ? '🔇' : '🔊') : null, x.loading ? h('i', { class: 'spn' }) : null,
        x.pin ? null : h('button', { onclick: e => { e.stopPropagation(); closeTab(i); } }, '✕'));
    }), h('button', { class: 'bt plus', title: t('b_new'), onclick: () => newTab({}), oncontextmenu: e => { e.preventDefault(); plusMenu(e); } }, '＋'), h('button', { class: 'bt plus', onclick: plusMenu }, '▾'));
  }
  const u = $('#brurl'); if (u && document.activeElement !== u) u.value = c ? (c.kind === 'fs' ? (c.fs.path || t('sys_thispc')) : c.url) : '';
  const security = $('#brsecurity'); if (security) { const secure=!!(c && c.url && /^https:/i.test(c.url)); security.classList.toggle('ok',secure); security.replaceChildren(uiEl(secure ? 'lock' : 'browser')); }
  const mb = $('#brmedia'); if (mb) mb.textContent = '📥 ' + BR.media.length;
  const st = $('#brstar'); if (st) st.textContent = c && c.url && D.b.bm.some(b => b.url === c.url) ? '★' : '☆';
  paintPane(0); paintPane(1); placeBrowser();
}
function toggleBm() {
  const c = bcur(); if (!c || !c.url) return; const i = D.b.bm.findIndex(b => b.url === c.url);
  if (i >= 0) D.b.bm.splice(i, 1); else D.b.bm.push({ url: c.url, title: c.title || hostOf(c.url) }); save(); render();
}
// ----- menus -----
const mediaMenu = e => popMenu(e, BR.media.length ? BR.media.map(m => [`${m.type.split('/')[1] || m.type} · ${B(m.size)} · ${hostOf(m.url)}`, () => dmAddUrl(m.url, m.referer)]) : [[t('b_empty'), () => {}]]);
function plusMenu(e) {
  popMenu(e, [[t('b_new'), () => newTab({})], [t('b_explorer'), () => openExplorer()], [t('b_priv'), () => newTab({ priv: true })], ...CONT.map(([k]) => [t('b_ctr') + ': ' + k, () => newTab({ ct: k })]), ...(BR.closed.length ? [[t('b_reopen'), reopenTab]] : [])]);
}
function reopenTab() { const x = BR.closed.shift(); if (x) newTab({ url: x.url, ct: x.ct, pane: x.pane }); }
function tabMenu(e, i) {
  const x = BR.tabs[i];
  popMenu(e, [[x.pin ? t('b_unpin') : t('b_pin'), () => { x.pin = !x.pin; paintBr(); syncSess(); }], [t('b_dup'), () => newTab({ kind: x.kind, url: x.url, path: x.fs.path, ct: x.ct, priv: x.priv })],
    ...(x.kind === 'web' ? [[x.muted ? t('b_unmute') : t('b_mute'), () => toggleMute(x)], [t('b_reload'), () => { if (x.wv && x.ready) x.wv.reload(); }]] : []),
    ...(D.b.cols === 2 ? [[t('b_pane'), () => movePane(i)]] : []),
    [t('b_closeo'), () => { for (let k = BR.tabs.length - 1; k >= 0; k--) if (k !== i && !BR.tabs[k].pin) closeTab(k); }], [t('b_rem'), () => closeTab(BR.tabs.indexOf(x))]]);
}
function hibernateIdleTabs() {
  let n = 0;
  BR.tabs.forEach((x, i) => {
    if (x.wv && i !== BR.cur[0] && i !== BR.cur[1] && !x.loading && !x.audible) {
      x.wv.remove(); x.wv = null; x.ready = false; n++;
    }
  });
  toast('💤 ' + n + ' tabs');
  paintBr();
}
function brTabSwitcher() {
  const q = h('input', { placeholder: t('br_switcher'), autofocus: true });
  const list = h('div', { class: 'ut-list', style: 'margin-top:8px' });
  let closeFn = () => {};
  const fill = () => {
    const f = q.value.trim().toLowerCase();
    const hits = BR.tabs.map((x, i) => ({ x, i })).filter(({ x }) => !f || (x.title + ' ' + x.url).toLowerCase().includes(f));
    list.replaceChildren(...hits.map(({ x, i }) => h('div', { class: 'ut-hi', onclick: () => { selectTab(i); closeFn(null); } },
      h('span', { style: 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap' }, (x.wv ? '🟢 ' : '💤 ') + (x.title || hostOf(x.url) || t('b_new'))),
      h('small', { class: 'mu ltr-in' }, hostOf(x.url))
    )));
  };
  q.oninput = fill;
  modal(t('br_switcher'), close => { closeFn = close; fill(); return h('div', { class: 'frm' }, q, list); }, [[t('cancel'), null]]);
  setTimeout(() => q.focus(), 20);
}
function brMenu(e) {
  const B2 = D.b, c = bcur(), web = c && c.kind === 'web', curHost = web && c.url ? hostOf(c.url) : '';
  popMenu(e, [[t('b_priv'), () => newTab({ priv: true })], [t('b_explorer'), () => openExplorer()], ...(BR.closed.length ? [[t('b_reopen'), reopenTab]] : []),
    [t('br_switcher') + ' (Ctrl+Shift+A)', brTabSwitcher],
    [t('br_hibernate'), hibernateIdleTabs],
    [t('b_find'), () => { BR.find = true; render(); setTimeout(() => { const f = $('#brfind'); if (f) f.focus(); }, 30); }],
    ...(web && c.url ? [['⬇ ' + t('dm_add'), () => dmAddUrl(c.url, c.url)]] : []),
    ...(curHost ? [[t('br_allow_site') + ': ' + curHost, async () => { await api.brAllow(curHost, true); toast('✓ ' + curHost); wvDo(w => w.reload()); }]] : []),
    [t('br_clear_site'), async () => { const r = await api.brClearSite(partOf(c || {})); toast(r && r.ok ? '✓ Cache cleared' : 'Error'); }],
    [t('b_print'), () => wvDo(w => w.print())], [t('b_shot'), () => wvDo(async w => { const img = await w.capturePage(); const f = await api.shot(img.toDataURL()); toast('📷 ' + f); })],
    [t('b_tr'), () => { if (web && c.url) navTo('https://translate.google.com/translate?sl=auto&tl=' + D.s.lang + '&u=' + encodeURIComponent(c.url)); }],
    [t('b_aloud'), () => wvDo(w => w.executeJavaScript(ALOUD))], [t('b_read'), () => wvDo(w => w.executeJavaScript(READER))], [t('b_pip'), () => wvDo(w => w.executeJavaScript(PIPJS, true))],
    [(B2.dark ? '✓ ' : '') + t('b_dark'), () => { B2.dark = !B2.dark; save(); BR.tabs.forEach(x => { if (x.wv && x.ready) { if (B2.dark) x.wv.insertCSS(DARKCSS).catch(() => {}); else x.wv.reload(); } }); }],
    [((c && c.mobile) ? '✓ ' : '') + t('b_mobile'), () => { if (web && c.wv) { c.mobile = !c.mobile; try { c.wv.setUserAgent(c.mobile ? mobileUA() : (boot.ua || '')); c.wv.reload(); } catch {} } }],
    [t('b_src'), () => { if (web && c.url) newTab({ url: 'view-source:' + c.url }); }], [t('b_dev'), () => wvDo(w => w.openDevTools())],
    [t('b_zin'), () => wvDo(w => w.setZoomLevel(w.getZoomLevel() + .5))], [t('b_zout'), () => wvDo(w => w.setZoomLevel(w.getZoomLevel() - .5))], [t('b_zrst'), () => wvDo(w => w.setZoomLevel(0))],
    [(B2.vt ? '✓ ' : '') + t('b_vt'), () => { B2.vt = !B2.vt; save(); render(); }],
    ...Object.keys(ENG).map(k => [(B2.engine === k ? '● ' : '○ ') + t('b_eng') + ': ' + k, () => { B2.engine = k; save(); }]),
    [t('b_ext'), () => { if (web && c.url) api.launch({ type: 'url', id: '', path: c.url }); }]]);
}
function brPanel() {
  const B2 = D.b; if (!B2.panel) return null;
  const row = (ti, sub, fn, del) => h('div', { class: 'pi', onclick: fn }, h('span', { class: 'nm', title: sub }, ti), del ? h('button', { onclick: e => { e.stopPropagation(); del(); } }, '✕') : null);
  let body;
  if (B2.panel === 'bm') body = B2.bm.length ? B2.bm.map((b, i) => row(b.title, b.url, () => navTo(b.url), () => { B2.bm.splice(i, 1); save(); render(); })) : [h('div', { class: 'empty' }, t('b_empty'))];
  else if (B2.panel === 'hist') {
    const q = h('input', { placeholder: t('search'), value: BR.hq }), box = h('div', {}), fill = () => { const f = q.value.toLowerCase(); BR.hq = q.value; box.replaceChildren(...(B2.hist.filter(x => !f || (x.title + x.url).toLowerCase().includes(f)).slice(0, 200).map(x => row(x.title, x.url, () => navTo(x.url), () => { const idx = B2.hist.indexOf(x); if (idx >= 0) { B2.hist.splice(idx, 1); save(); fill(); } })))); };
    q.oninput = fill; fill(); body = [h('div', { class: 'row' }, q, h('button', { onclick: () => { B2.hist = []; save(); render(); } }, t('b_clr'))), box];
  } else if (B2.panel === 'apps') body = D.items.filter(i => i.type === 'web' && !i.hidden).map(i => h('div', { class: 'tile row1', onclick: () => newTab({ url: i.path }) }, icon(i, 24), h('span', { class: 'nm' }, dn(i))));
  else body = [h('button', { class: 'pr', onclick: () => { tab = 'downloads'; render(); } }, '⬇ ' + t('downloads')), ...(DMS.jobs.slice(0, 8).map(j => row((j.status === 'completed' ? '✓ ' : '… ') + j.name, j.url, () => {})))];
  return h('div', { class: 'brpanel card' }, h('h3', {}, t(B2.panel === 'bm' ? 'b_bm' : B2.panel === 'hist' ? 'b_hist' : B2.panel === 'apps' ? 'b_apps' : 'b_dl')), body);
}
function brView() {
  const B2 = D.b, rt = D.s.lang !== 'en', nb = (l, fn, ttl, cls) => h('button', { type:'button', class: 'rb sm ' + (cls || ''), title: ttl, 'aria-label':ttl, onclick: fn }, l);
  const L = (en,fa,ar) => D.s.lang === 'fa' ? fa : D.s.lang === 'ar' ? ar : en;
  const browserCommand = (name, desktop) => IS_ANDROID && typeof api.inlineCommand === 'function' ? api.inlineCommand(name) : wvDo(desktop);
  const panel = k => () => { B2.panel = B2.panel === k ? null : k; save(); render(); };
  const url = h('input', { id: 'brurl', class: 'brurl', 'aria-label': t('b_ph'), placeholder: t('b_ph'), onkeydown: e => { if (e.key === 'Enter') { const c = bcur(), v = e.target.value; if (c && c.kind === 'fs') fsGo(c, v.trim() === t('sys_thispc') ? '' : v.trim()); else { const u2 = toUrl(v); if (u2) navTo(u2); } e.target.blur(); } } });
  url.addEventListener('focus', () => url.select());
  const curTab = bcur(), isSec = curTab && curTab.url && /^https:/i.test(curTab.url);
  const omni = h('div', { class: 'br-omni' },
    h('span', { id:'brsecurity', class: 'br-lock' + (isSec ? ' ok' : ''), 'aria-hidden':'true' }, isSec ? uiEl('lock') : uiEl('browser')),
    url,
    h('button', { id: 'brstar', class: 'br-inbtn', onclick: toggleBm, title: t('b_bm'), 'aria-label':t('b_bm') }, '☆')
  );
  const bar = h('div', { class: 'brbar pro' },
    h('div', { class: 'br-navgrp' },
      nb(rt ? '→' : '←', () => browserCommand('back', w => { if (w.canGoBack()) w.goBack(); }), L('Back','قبلی','السابق')),
      nb(rt ? '←' : '→', () => browserCommand('forward', w => { if (w.canGoForward()) w.goForward(); }), L('Forward','بعدی','التالي')),
      nb(uiEl('refresh'), () => browserCommand('reload', w => w.reload()), t('b_reload')),
      nb(uiEl('home'), () => { const c = bcur(); if (c) { c.kind = 'web'; c.url = ''; paintBr(); } }, L('New tab page','صفحه آغازین','صفحة البداية'))
    ),
    omni,
    h('div', { class: 'br-actgrp' },
      h('button', { id: 'brmedia', class: 'chip br-pill', title: t('b_media'), onclick: mediaMenu }, '📥 ' + BR.media.length),
      h('button', { class: 'chip br-pill' + (B2.adblock ? ' on' : ''), title: t('b_blk'), onclick: () => { B2.adblock = !B2.adblock; api.adblock(B2.adblock); save(); render(); } }, '🛡 ', h('span', { id: 'brblk' }, String(BR.blk))),
      nb(B2.cols === 2 ? '◫' : '▢', () => setCols(B2.cols === 2 ? 1 : 2), t('b_cols'), B2.cols === 2 ? 'on' : ''),
      nb('🗂️', () => openExplorer(), t('b_explorer')),
      nb('📑', panel('bm'), t('b_bm'), B2.panel === 'bm' ? 'on' : ''),
      nb('📜', panel('hist'), t('b_hist'), B2.panel === 'hist' ? 'on' : ''),
      nb('🧭', panel('apps'), t('b_apps'), B2.panel === 'apps' ? 'on' : ''),
      nb('⬇', panel('dl'), t('b_dl'), B2.panel === 'dl' ? 'on' : ''),
      nb('⋯', brMenu, L('Browser menu','منوی مرورگر','قائمة المتصفح'))
    )
  );
  const find = BR.find ? h('div', { class: 'brbar find' }, h('input', { id: 'brfind', placeholder: t('b_find'), style: 'flex:1', onkeydown: e => {
    if (e.key === 'Enter') wvDo(w => { if (e.target.value) w.findInPage(e.target.value, { forward: !e.shiftKey, findNext: true }); });
    if (e.key === 'Escape') { wvDo(w => w.stopFindInPage('clearSelection')); BR.find = false; render(); } } }), nb('✕', () => { wvDo(w => w.stopFindInPage('clearSelection')); BR.find = false; render(); })) : null;
  const bms = B2.bm.length ? h('div', { class: 'bmbar pro' }, B2.bm.slice(0, 14).map((b, bi) => h('button', {
    class: 'chip',
    onclick: () => navTo(b.url),
    oncontextmenu: e => {
      e.preventDefault();
      popMenu(e, [
        [t('b_new'), () => newTab({ url: b.url })],
        [t('dm_copy'), () => { navigator.clipboard.writeText(b.url).catch(() => {}); toast('✓'); }],
        [t('b_rem'), () => { B2.bm.splice(bi, 1); save(); render(); }]
      ]);
    }
  }, b.title.slice(0, 22)))) : null;
  const act = p => () => { if (BR.ap !== p) { BR.ap = p; paintBr(); } };
  const profBar = h('div', { class: 'br-profs', id: 'brprofs' },
    profList().map((p, pi) => h('button', {
      type: 'button',
      class: 'br-prof' + (p.id === D.b.activeProf ? ' on' : ''),
      title: p.name + (IS_ANDROID ? ` (authuser=${pi})` : ' (isolated session)'),
      onclick: () => {
        D.b.activeProf = p.id; save();
        if (!IS_ANDROID) {
          const hit = BR.tabs.findIndex(x => x.kind === 'web' && !x.priv && !x.ct && (x.prof || 'default') === p.id);
          if (hit >= 0) selectTab(hit);
          else newTab({ prof: p.id, url: 'https://accounts.google.com/' });
        }
        render();
      },
      oncontextmenu: e => {
        e.preventDefault();
        const list = profList();
        popMenu(e, [
          [t('rename'), async () => { const nm = await ask(t('br_prof_name'), p.name); if (nm && nm.trim()) { p.name = nm.trim(); save(); render(); } }],
          ...(list.length > 1 ? [[t('br_prof_del'), () => {
            D.b.profiles = list.filter(x => x.id !== p.id);
            if (D.b.activeProf === p.id) D.b.activeProf = D.b.profiles[0].id;
            save(); render();
          }]] : [])
        ]);
      }
    }, h('i', { class: 'br-pdot', style: `background:${p.color}` }), h('span', {}, p.name))),
    h('button', {
      type: 'button', class: 'br-prof add', title: t('br_prof_add'),
      onclick: async () => {
        const list = profList();
        const nm = await ask(t('br_prof_name'), `Account ${list.length + 1}`);
        if (!nm || !nm.trim()) return;
        const np = { id: 'p' + Date.now(), name: nm.trim(), color: PROF_COLORS[list.length % PROF_COLORS.length] };
        D.b.profiles = [...list, np];
        D.b.activeProf = np.id;
        save();
        if (!IS_ANDROID) newTab({ prof: np.id, url: 'https://accounts.google.com/' });
        render();
      }
    }, '＋ ' + t('br_prof_add'))
  );
  const panes = h('div', { class: 'panes' }, h('div', { id: 'bp0', class: 'bpane', onmousedown: act(0) }), B2.cols === 2 ? h('div', { id: 'bp1', class: 'bpane', onmousedown: act(1) }) : null, brPanel());
  return h('div', { class: 'brw pro' + (B2.vt ? ' vt' : '') }, h('div', { id: 'brtabs', class: 'brtabs pro' }), h('div', { class: 'brmain' }, profBar, bar, find, bms, panes));
}
api.onBrOpen(u => { if (!isLicensed()) return; newTab({ url: u }); if (activeToolKey() === 'browser') render(); });
api.onMedia(m => { if (!BR.media.some(x => x.url === m.url)) { BR.media.unshift(m); BR.media.length = Math.min(BR.media.length, 15); const mb = $('#brmedia'); if (mb) mb.textContent = '📥 ' + BR.media.length; } });
setInterval(() => { BR.tabs.forEach((x, i) => { if (x.wv && i !== BR.cur[0] && i !== BR.cur[1] && !x.loading && !x.audible && Date.now() - (x.at || 0) > 180000) { x.wv.remove(); x.wv = null; x.ready = false; } }); }, 30000);
api.onBlocked(n => { BR.blk = n; const e = $('#brblk'); if (e) e.textContent = String(n); });
document.addEventListener('keydown', e => {
  if (tab !== 'browser' || !e.ctrlKey || document.querySelector('.ov')) return; const k = e.key.toLowerCase();
  if (k === 'a' && e.shiftKey) { e.preventDefault(); brTabSwitcher(); } else if (k === 't' && e.shiftKey) { e.preventDefault(); reopenTab(); } else if (k === 't') { e.preventDefault(); newTab({}); } else if (k === 'w') { e.preventDefault(); closeTab(BR.cur[BR.ap]); } else if (k === 'l') { e.preventDefault(); const u = $('#brurl'); if (u) u.focus(); }
  else if (k === 'f') { e.preventDefault(); BR.find = true; render(); setTimeout(() => { const f = $('#brfind'); if (f) f.focus(); }, 30); } else if (k === 'r') { e.preventDefault(); wvDo(w => w.reload()); }
  else if (k === 'd') { e.preventDefault(); toggleBm(); } else if (k === 'p') { e.preventDefault(); wvDo(w => w.print()); }
  else if (k === 'tab') { e.preventDefault(); const l = BR.tabs.map((_, i) => i).filter(i => BR.tabs[i].pane === BR.ap), j = l.indexOf(BR.cur[BR.ap]); selectTab(l[(j + (e.shiftKey ? l.length - 1 : 1)) % l.length]); }
  else if (/^[1-8]$/.test(k)) { const l = BR.tabs.map((_, i) => i).filter(i => BR.tabs[i].pane === BR.ap); if (l[+k - 1] != null) { e.preventDefault(); selectTab(l[+k - 1]); } }
});

// ---------- weather (Open-Meteo forecast + air quality, Nominatim/Open-Meteo place search, Windows location) ----------
const WX = { manual: false, fail: false, busy: false, err: '', auto: false };
const WC = c => c === 0 ? ['☀️', 'wc_clear'] : c <= 2 ? ['⛅', 'wc_part'] : c === 3 ? ['☁️', 'wc_cloud'] : c <= 48 ? ['🌫️', 'wc_fog'] : c <= 57 ? ['🌦️', 'wc_drz'] : c <= 67 ? ['🌧️', 'wc_rain'] : c <= 77 ? ['❄️', 'wc_snow'] : c <= 82 ? ['🌦️', 'wc_rain'] : c <= 86 ? ['🌨️', 'wc_snow'] : ['⛈️', 'wc_thun'];
const WS = (c, day) => c >= 95 ? 'storm' : (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'snow' : c >= 51 && c <= 82 ? 'rain' : c === 45 || c === 48 ? 'fog' : !day ? 'night' : c >= 2 ? 'cloud' : 'sun';
const geoName = a => [a.city || a.town || a.village || a.suburb || a.county, a.state, a.country].filter(Boolean).join(', ');
async function revName(lat, lon) { const r = await api.json(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=10&accept-language=${D.s.lang}&lat=${lat}&lon=${lon}`); return r.data && r.data.address ? geoName(r.data.address) : ''; }
async function setLoc(l) { if (l.auto && (!l.name || l.name === t('w_my'))) { const n = await revName(l.lat, l.lon); if (n) l.name = n; } D.weather.loc = l; D.weather.cache = null; save(); WX.manual = false; WX.fail = false; WX.err = ''; wxFetch(); }
async function wxFetch() {
  const L = D.weather.loc; if (!L || WX.busy) return; WX.busy = true; WX.err = ''; if (activeToolKey() === 'weather') render();
  const base = `https://api.open-meteo.com/v1/forecast?latitude=${L.lat}&longitude=${L.lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,surface_pressure,cloud_cover,wind_speed_10m,wind_gusts_10m,wind_direction_10m&hourly=temperature_2m,weather_code,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max&timezone=auto&forecast_days=7`;
  const model = D.weather.model || 'avg';
  const MODELS = ['ecmwf_ifs025', 'gfs_seamless', 'icon_seamless'], avg = model === 'avg';
  const get = url => Promise.resolve().then(() => api.json(url)).catch(() => ({}));
  const [r, aq, ...ms] = await Promise.all([get(base), get(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${L.lat}&longitude=${L.lon}&current=us_aqi,pm2_5,pm10&timezone=auto`), ...(avg ? MODELS.map(m => get(base + '&models=' + m)) : [])]);
  WX.busy = false;
  // A location/model change while the request was in flight needs a fresh forecast.
  if (D.weather.loc !== L || (D.weather.model || 'avg') !== model) { wxFetch(); return; }
  if (r && r.data && r.data.current && r.data.hourly && r.data.daily && Array.isArray(r.data.hourly.temperature_2m) && Array.isArray(r.data.daily.temperature_2m_max) && Array.isArray(r.data.daily.temperature_2m_min)) {
    const d = r.data, ok = ms.filter(x => x && x.data && x.data.current && x.data.hourly && x.data.daily).map(x => x.data), all = [d, ...ok];
    if (ok.length) {
      const mean = a => { const v = a.filter(x => typeof x === 'number'); return v.length ? v.reduce((p, q) => p + q, 0) / v.length : null; };
      ['temperature_2m', 'apparent_temperature', 'relative_humidity_2m', 'surface_pressure', 'cloud_cover', 'wind_speed_10m', 'wind_gusts_10m'].forEach(k => { const m = mean(all.map(x => x.current[k])); if (m != null) d.current[k] = m; });
      d.hourly.temperature_2m = d.hourly.temperature_2m.map((v, i) => { const m = mean(all.map(x => x.hourly.temperature_2m && x.hourly.temperature_2m[i])); return m != null ? m : v; });
      ['temperature_2m_max', 'temperature_2m_min'].forEach(k => { d.daily[k] = d.daily[k].map((v, i) => { const m = mean(all.map(x => x.daily[k] && x.daily[k][i])); return m != null ? m : v; }); });
    }
    d.nmodels = all.length; D.weather.cache = { at: Date.now(), d, aq: aq && aq.data && aq.data.current ? aq.data.current : null }; save();
  } else WX.err = t('w_err');
  if (activeToolKey() === 'weather' || activeToolKey() === 'home') render();
}
function wxEnter() {
  const W = D.weather; if (!W.loc || WX.busy) return;
  if (W.loc.auto && !WX.auto) { WX.auto = true; api.geo().then(g => { if (g) { W.loc = { ...W.loc, lat: g.lat, lon: g.lon }; save(); wxFetch(); } }); }
  if (!WX.err && (!W.cache || Date.now() - W.cache.at > 9e5)) wxFetch();
}
const moonEmoji = () => ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘'][Math.round(((((Date.now() / 86400000 + 2440587.5 - 2451550.1) % 29.530588) + 29.530588) % 29.530588) / 29.530588 * 8) % 8];
const wxChart = (vals, pr) => { const mn = Math.min(...vals), mx = Math.max(...vals), w = 240, hh = 60, sx = i => i * (w / (vals.length - 1)), sy = v => hh - 8 - (v - mn) / Math.max(1, mx - mn) * (hh - 22);
  return `<svg viewBox="0 0 ${w} ${hh}" preserveAspectRatio="none" style="width:100%;height:90px">${pr.map((p, i) => `<rect x="${sx(i) - 3}" y="${hh - p * .3}" width="6" height="${p * .3}" fill="rgba(80,160,255,.35)"/>`).join('')}<polyline fill="none" stroke="var(--ac)" stroke-width="2" points="${vals.map((v, i) => sx(i) + ',' + sy(v)).join(' ')}"/></svg>`; };
function weatherView() {
  const W = D.weather, L = W.loc;
  const label = (en,fa,ar) => D.s.lang === 'fa' ? fa : D.s.lang === 'ar' ? ar : en;
  if (!L || WX.manual) {
    const q = h('input', { type:'search', 'aria-label':t('w_search'), placeholder: t('w_search') }), res = h('div', { class: 'apl wx-results', 'aria-live':'polite' });
    const doS = async () => {
      const q0 = q.value.trim(); if (!q0) return; res.textContent = '…';
      const [a, b] = await Promise.all([api.json('https://geocoding-api.open-meteo.com/v1/search?count=6&language=' + D.s.lang + '&name=' + encodeURIComponent(q0)), api.json('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=' + D.s.lang + '&q=' + encodeURIComponent(q0))]);
      const out = []; ((a && a.data && a.data.results) || []).forEach(x => out.push({ lat: x.latitude, lon: x.longitude, name: [x.name, x.admin1, x.country].filter(Boolean).join(', ') }));
      if (b && Array.isArray(b.data)) b.data.forEach(x => { if (!out.some(o => Math.abs(o.lat - +x.lat) < .05 && Math.abs(o.lon - +x.lon) < .05)) out.push({ lat: +x.lat, lon: +x.lon, name: String(x.display_name).split(',').slice(0, 3).join(',').trim() }); });
      res.replaceChildren(...(out.length ? out.map(x => h('button', { type:'button', class: 'pi wx-result', onclick: () => setLoc({ ...x }) }, '📍 ' + x.name)) : [h('div', { class: 'empty' }, '🔍 ' + t('w_ncity')), h('div', { class: 'empty' }, h('button', { onclick: doS }, '↻ ' + t('search')))]));
    };
    q.addEventListener('keydown', e => { if (e.key === 'Enter') doS(); });
    return h('div', { class:'weather-workspace' },
      workspacePageHeader(t('weather'),label('Choose a location to see the forecast.','برای مشاهده پیش‌بینی، موقعیت خود را انتخاب کنید.','اختر موقعاً لعرض توقعات الطقس.'),'weather'),
      h('div', { class: 'card wxask' }, h('h3', {}, t('w_ask')),
      !WX.manual ? h('div', { class: 'row' }, h('button', { class: 'pr', onclick: async () => { toast('…'); const g = await api.geo(); if (g) setLoc({ lat: g.lat, lon: g.lon, name: '', auto: true }); else { WX.fail = true; render(); } } }, t('w_allow')), h('button', { onclick: () => { WX.manual = true; render(); } }, t('w_manual'))) : null,
      WX.fail && !WX.manual ? h('div', { class: 'frm' }, h('p', {}, t('w_fail')), h('div', { class: 'row' }, h('button', { onclick: async () => { const r = await api.json('https://ipwho.is/'), d = r.data; if (d && d.latitude != null) setLoc({ lat: d.latitude, lon: d.longitude, name: [d.city, d.country].filter(Boolean).join(', ') || t('w_my') }); else toast(t('w_err')); } }, t('w_ip')), h('button', { onclick: () => { WX.manual = true; render(); } }, t('w_manual')))) : null,
      WX.manual ? h('div', { class: 'frm' }, h('div', { class: 'row' }, q, h('button', { class: 'pr', onclick: doS }, t('search')), L ? h('button', { onclick: () => { WX.manual = false; render(); } }, t('cancel')) : null), res) : null));
  }
  const d = W.cache && W.cache.d, aq = W.cache && W.cache.aq;
  const windSelect = sel([['kmh', 'km/h'], ['ms', 'm/s'], ['mph', 'mph']], W.wu || 'kmh', v => { W.wu = v; save(); render(); });
  windSelect.setAttribute('aria-label', label('Wind speed unit','واحد سرعت باد','وحدة سرعة الرياح'));
  const modelSelect = sel([['avg', t('w_avg')], ['best', t('w_best')]], W.model || 'avg', v => { W.model = v; W.cache = null; save(); wxFetch(); });
  modelSelect.setAttribute('aria-label', label('Forecast model','مدل پیش‌بینی','نموذج التوقعات'));
  const head = h('div', { class: 'bar2 wx-toolbar' }, h('b', { class: 'wxh1' }, '📍 ' + (L.name || t('w_my'))), h('button', { onclick: () => { WX.manual = true; render(); } }, t('w_cur')),
    h('button', { class: D.s.wxInHeader ? 'chip on' : 'chip', 'aria-pressed': String(!!D.s.wxInHeader), onclick: () => { D.s.wxInHeader = !D.s.wxInHeader; save(); render(); } }, (D.s.wxInHeader ? '✓ ' : '') + t(D.s.wxInHeader ? 'wx_hdr_off' : 'wx_hdr_on')),
    h('button', { title: t('w_save'), onclick: () => { if (!W.saved.some(x => x.lat === L.lat && x.lon === L.lon)) W.saved.push({ lat: L.lat, lon: L.lon, name: L.name }); save(); render(); } }, '★'),
    h('button', { title:label('Refresh','تازه‌سازی','تحديث'), 'aria-label':label('Refresh','تازه‌سازی','تحديث'), onclick: () => { WX.err = ''; wxFetch(); } }, '⟳'), windSelect, modelSelect,
    W.saved.map((x, i) => h('button', { class: 'chip', onclick: () => setLoc({ ...x }), oncontextmenu: e => { e.preventDefault(); W.saved.splice(i, 1); save(); render(); } }, (x.name || '').split(',')[0])));
  if (!d) return h('div', {}, head, h('div', { class: 'card' }, WX.busy ? '…' : (WX.err || '…')));
  const c = d.current, day = !!c.is_day, [em, lab] = WC(c.weather_code), dl = d.daily;
  if (WX_FXSTOP) { try { WX_FXSTOP(); } catch {} WX_FXSTOP = null; }
  const cv = h('canvas', {}); try { WX_FXSTOP = window.SENFX ? SENFX.create(cv, ['mountain', WS(c.weather_code, day), 'none'], () => !document.hidden) : null; } catch { WX_FXSTOP = null; }
  let hi = d.hourly.time.findIndex(x => x >= c.time.slice(0, 13)); if (hi < 0) hi = 0;
  const wv = v => { const u = W.wu || 'kmh'; return u === 'ms' ? (v / 3.6).toFixed(1) + ' m/s' : u === 'mph' ? Math.round(v / 1.609) + ' mph' : Math.round(v) + ' km/h'; };
  const stat = (l, v) => h('div', { class: 'wxs' }, h('small', {}, l), h('b', {}, v));
  const wd = x => new Intl.DateTimeFormat(loc(), { weekday: 'short' }).format(new Date(x + 'T12:00:00'));
  const radar = ov => () => openWeb(`https://embed.windy.com/embed2.html?lat=${L.lat}&lon=${L.lon}&detailLat=${L.lat}&detailLon=${L.lon}&zoom=7&level=surface&overlay=${ov}&product=ecmwf&marker=true`);
  const aqi = aq && aq.us_aqi != null ? aq.us_aqi : null, aqk = aqi == null ? null : 'aq' + (aqi <= 50 ? 1 : aqi <= 100 ? 2 : aqi <= 150 ? 3 : aqi <= 200 ? 4 : aqi <= 300 ? 5 : 6);
  const t24 = d.hourly.temperature_2m.slice(hi, hi + 24), p24 = d.hourly.precipitation_probability.slice(hi, hi + 24).map(x => x || 0);
  return h('div', { class: 'wxpage' }, h('div', { class: 'wxbgw' }, cv),
    h('div', { class: 'wxin' }, head, WX.err ? h('div', { class: 'card' }, WX.err) : null,
      h('div', { class: 'wxhero' }, h('div', { class: 'wxt' }, em + ' ' + temp(c.temperature_2m)), h('div', {}, t(lab) + ' · ' + t('w_feels') + ' ' + temp(c.apparent_temperature)), d.nmodels > 1 ? h('small', {}, t('w_avgnote')) : null),
      h('div', { class: 'wxg' }, stat(t('w_hum'), Math.round(c.relative_humidity_2m) + '%'), stat(t('w_wind'), wv(c.wind_speed_10m)), stat(t('w_gust'), wv(c.wind_gusts_10m)), stat(t('w_cloud'), Math.round(c.cloud_cover) + '%'),
        stat(t('w_press'), Math.round(c.surface_pressure) + ' hPa'), stat(t('w_uv'), String(Math.round(dl.uv_index_max[0] * 10) / 10)), stat(t('w_sun'), dl.sunrise[0].slice(11, 16) + ' / ' + dl.sunset[0].slice(11, 16)),
        aqk ? stat(t('aq_l'), aqi + ' · ' + t(aqk)) : null, stat(t('w_moon'), moonEmoji())),
      h('div', { class: 'row', style: 'margin-bottom:12px' }, h('button', { onclick: radar('rain') }, '🛰 ' + t('w_rainmap')), h('button', { onclick: radar('wind') }, '💨 ' + t('w_windmap')), h('button', { onclick: radar('temp') }, '🌡 ' + t('w_tempmap'))),
      h('div', { class: 'card' }, h('h3', {}, t('w_hour')), h('div', { html: wxChart(t24, p24) }), h('div', { class: 'wxh' }, d.hourly.time.slice(hi, hi + 24).map((x, i) => h('div', { class: 'wxc' }, h('small', {}, x.slice(11, 16)), h('span', {}, WC(d.hourly.weather_code[hi + i])[0]), h('b', {}, temp(d.hourly.temperature_2m[hi + i])), h('small', {}, '💧' + p24[i] + '%'))))),
      h('div', { class: 'card' }, h('h3', {}, t('w_day')), dl.time.map((x, i) => h('div', { class: 'wxd' }, h('span', {}, wd(x)), h('span', {}, WC(dl.weather_code[i])[0]), h('small', {}, '💧' + (dl.precipitation_probability_max[i] || 0) + '%'), h('b', {}, temp(dl.temperature_2m_max[i]) + ' / ' + temp(dl.temperature_2m_min[i]))))),
      h('small', { class: 'mu' }, 'Open-Meteo · ECMWF · GFS · ICON · OpenStreetMap · Windy')));
}

// Desktop mail data is kept separately from the Hub profile and never contains tokens here.
const MAIL = {initialized:false, busy:false, error:'', accounts:[], selected:'all', messages:[], reading:null, request:0, folder:'inbox', search:'', searchInput:'', composing:false, draft:{to:'',subject:'',body:''}, draftsByAccount:Object.create(null), filesByAccount:Object.create(null), draftTimers:Object.create(null), draftSaves:Object.create(null), sendStatus:''};
const mailText = (en, fa, ar) => D.s.lang === 'fa' ? fa : D.s.lang === 'ar' ? ar : en;
function paintMail() { if (activeToolKey() === 'mail') render(); }
async function refreshEmailAccounts() {
  MAIL.busy = true; MAIL.error = ''; paintMail();
  try {
    const result = await api.emailList();
    if (!result || !result.ok || !Array.isArray(result.data)) throw Error(result?.error || 'Could not load accounts.');
    MAIL.accounts = result.data;
    if (MAIL.selected !== 'all' && !MAIL.accounts.some(a => a.id === MAIL.selected)) MAIL.selected = 'all';
  } catch (e) { MAIL.error = e.message; }
  finally { MAIL.busy = false; paintMail(); }
  if (!MAIL.error) await refreshEmailInbox();
}
async function refreshEmailInbox() {
  const request = ++MAIL.request, selected = MAIL.selected, folder = MAIL.folder, search = MAIL.search;
  const accounts = selected === 'all' ? MAIL.accounts.slice() : MAIL.accounts.filter(a => a.id === selected);
  MAIL.busy = true; MAIL.error = ''; MAIL.messages = []; MAIL.reading = null; paintMail();
  try {
    const results = await Promise.all(accounts.map(async a => ({account:a, result:await api.emailInbox(a.id, folder, search)})));
    if (request !== MAIL.request) return;
    const failures = results.filter(x => !x.result?.ok || !Array.isArray(x.result.data));
    MAIL.messages = results.filter(x => x.result?.ok && Array.isArray(x.result.data)).flatMap(x => x.result.data.map(m => ({...m, accountEmail:x.account.email})));
    MAIL.messages.sort((a,b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0));
    if (failures.length) MAIL.error = failures.map(x => x.account.email + ': ' + (x.result?.error || 'Synchronization failed.')).join(' · ');
  } catch (e) { if (request === MAIL.request) MAIL.error = e.message || 'Synchronization failed.'; }
  finally { if (request === MAIL.request) { MAIL.busy = false; paintMail(); } }
}
async function openEmailMessage(item) {
  const request = ++MAIL.request;
  MAIL.busy = true; MAIL.error = ''; paintMail();
  try {
    const r = await api.emailMessage(item.accountId, item.id);
    if (request !== MAIL.request) return;
    if (!r?.ok || !r.data) throw Error(r?.error || 'Could not load message.');
    MAIL.reading = {...r.data, accountEmail:item.accountEmail};
  } catch (e) { if (request === MAIL.request) MAIL.error = e.message || 'Could not load message.'; }
  finally { if (request === MAIL.request) { MAIL.busy = false; paintMail(); } }
}
async function connectEmail(provider) {
  const id = await ask(mailText('OAuth client ID (system browser will open)', 'شناسهٔ OAuth Client ID (مرورگر سیستم باز می‌شود)', 'معرّف عميل OAuth (سيفتح متصفح النظام)'), '');
  if (!id) return;
  MAIL.busy = true; MAIL.error = ''; paintMail();
  try {
    const result = await api.emailConnect(provider,id.trim());
    if (!result?.ok || !result.data?.account) throw Error(result?.error || 'Could not connect.');
    const saved = await api.emailList();
    if (!saved?.ok || !Array.isArray(saved.data)) throw Error(saved?.error || 'Could not load saved accounts.');
    if (MAIL.selected !== 'all' && MAIL.composing) { MAIL.draftsByAccount[MAIL.selected]=MAIL.draft; flushEmailDraft(MAIL.selected).catch(()=>{}); }
    MAIL.composing=false; MAIL.accounts = saved.data; MAIL.selected = result.data.account.id; MAIL.draft=MAIL.draftsByAccount[MAIL.selected] || {to:'',subject:'',body:''}; MAIL.reading = null; MAIL.folder='inbox'; MAIL.search=''; MAIL.searchInput='';
    MAIL.messages = (result.data.messages || []).map(m => ({...m,accountEmail:result.data.account.email}));
    MAIL.error = result.data.syncError || '';
  } catch (e) { MAIL.error = e.message || 'Could not connect.'; }
  finally { MAIL.busy = false; paintMail(); }
}
async function updateEmailMessage(action) {
  const item=MAIL.reading;
  if (!item || MAIL.busy) return;
  const destructive = ['trash','spam'].includes(action);
  if (destructive && !await yes(action === 'trash'
    ? mailText('Move this message to Trash?', 'این پیام به حذف‌شده‌ها منتقل شود؟', 'نقل الرسالة إلى المحذوفات؟')
    : mailText('Move this message to Spam?', 'این پیام به هرزنامه منتقل شود؟', 'نقل الرسالة إلى البريد المزعج؟'))) return;
  if (MAIL.reading !== item || MAIL.busy) return;
  MAIL.busy=true; MAIL.error=''; MAIL.sendStatus=''; paintMail();
  try {
    const r=await api.emailUpdateMessage(item.accountId,item.id,action);
    if (!r?.ok || !r.data?.updated) throw Error(r?.error || 'Could not update message.');
    if (['archive','trash','spam'].includes(action)) {
      MAIL.busy=false; await refreshEmailInbox(); return;
    }
    if (action === 'read' || action === 'unread') item.unread = action === 'unread';
    else item.starred = action === 'star';
    const row=MAIL.messages.find(x=>x.accountId===item.accountId && x.id===item.id);
    if (row) { row.unread=item.unread; row.starred=item.starred; }
  } catch(e) { MAIL.error=e.message || 'Could not update message.'; }
  finally { MAIL.busy=false; paintMail(); }
}
async function saveEmailAttachment(attachment) {
  if (!MAIL.reading || MAIL.busy) return;
  const current=MAIL.reading;
  MAIL.busy=true; MAIL.error=''; MAIL.sendStatus=''; paintMail();
  try {
    const r=await api.emailSaveAttachment(current.accountId,current.id,attachment.id);
    if (!r?.ok) throw Error(r?.error || 'Could not save attachment.');
    if (r.data?.saved) MAIL.sendStatus=mailText('Attachment saved.','پیوست ذخیره شد.','تم حفظ المرفق.');
  } catch(e) { MAIL.error=e.message || 'Could not save attachment.'; }
  finally { MAIL.busy=false; paintMail(); }
}
function queueEmailDraft(id, snapshot) {
  clearTimeout(MAIL.draftTimers[id]); delete MAIL.draftTimers[id];
  const previous=MAIL.draftSaves[id] || Promise.resolve();
  const next=previous.catch(()=>{}).then(async()=>{
    const r=await api.emailDraftSave(id, snapshot);
    if (!r?.ok) throw Error(r?.error || 'Could not save draft securely.');
  });
  MAIL.draftSaves[id]=next;
  next.catch(e=>{ MAIL.error=e.message || 'Could not save draft securely.'; paintMail(); });
  return next;
}
function scheduleEmailDraft() {
  const id=MAIL.selected;
  if (id === 'all') return;
  MAIL.draftsByAccount[id]=MAIL.draft;
  // Queue each edit immediately; callers can explicitly flush before closing or sending.
  queueEmailDraft(id,{...MAIL.draftsByAccount[id]}).catch(()=>{});
}
function flushEmailDraft(id) {
  if (!id || id === 'all' || !MAIL.draftsByAccount[id]) return Promise.resolve();
  return queueEmailDraft(id,{...MAIL.draftsByAccount[id]});
}
async function toggleEmailComposer() {
  const id=MAIL.selected;
  if (id === 'all' || MAIL.busy) return;
  if (MAIL.composing) { flushEmailDraft(id).catch(()=>{}); MAIL.composing=false; paintMail(); return; }
  MAIL.busy=true; MAIL.error=''; MAIL.sendStatus=''; paintMail();
  try {
    if (!Object.hasOwn(MAIL.draftsByAccount,id)) {
      const r=await api.emailDraftGet(id);
      if (!r?.ok || !r.data) throw Error(r?.error || 'Could not load draft securely.');
      MAIL.draftsByAccount[id]=r.data;
    }
    const files=await api.emailFilesList(id);
    if (!files?.ok || !Array.isArray(files.data)) throw Error(files?.error || 'Could not load attachments.');
    MAIL.filesByAccount[id]=files.data;
    MAIL.draft=MAIL.draftsByAccount[id]; MAIL.composing=true;
  } catch(e) { MAIL.error=e.message || 'Could not load composer.'; }
  finally { MAIL.busy=false; paintMail(); }
}
async function editEmailFiles(removeId) {
  const id=MAIL.selected; if (id === 'all' || MAIL.busy) return;
  MAIL.busy=true; MAIL.error=''; paintMail();
  try {
    const r=removeId ? await api.emailFilesRemove(id,removeId) : await api.emailFilesPick(id);
    if (!r?.ok || !Array.isArray(r.data)) throw Error(r?.error || 'Could not update attachments.');
    MAIL.filesByAccount[id]=r.data;
  } catch(e) { MAIL.error=e.message || 'Could not update attachments.'; }
  finally { MAIL.busy=false; paintMail(); }
}
async function sendEmailDraft() {
  const account = MAIL.accounts.find(a => a.id === MAIL.selected);
  if (!account || MAIL.busy) return;
  const draft = {...MAIL.draft};
  if (!await yes(mailText('Send this email from ', 'ارسال این ایمیل از ', 'إرسال الرسالة من ') + account.email + '?')) return;
  if (MAIL.selected !== account.id || MAIL.busy) return;
  MAIL.busy = true; MAIL.error = ''; MAIL.sendStatus = ''; paintMail();
  try {
    MAIL.draftsByAccount[account.id]=draft;
    await flushEmailDraft(account.id);
    const r = await api.emailSend(account.id, draft);
    if (!r?.ok || !r.data?.accepted) throw Error(r?.error || 'The provider did not accept the message.');
    MAIL.draft = {to:'',subject:'',body:''}; MAIL.draftsByAccount[account.id]=MAIL.draft; MAIL.filesByAccount[account.id]=[]; MAIL.composing = false;
    try { await flushEmailDraft(account.id); } catch { MAIL.error=mailText('Message accepted, but local draft could not be cleared. Check Sent before retrying.', 'پیام پذیرفته شد اما پیش‌نویس محلی پاک نشد. پیش از ارسال مجدد پوشهٔ ارسال‌شده را بررسی کنید.', 'تم قبول الرسالة لكن لم تُمسح المسودة. تحقق من المرسلة قبل إعادة المحاولة.'); }
    MAIL.sendStatus = mailText('Accepted by the provider; delivery is not confirmed.', 'پیام از طرف سرویس‌دهنده پذیرفته شد؛ تحویل به گیرنده تأیید نشده است.', 'قبل مزود الخدمة الرسالة؛ لم يتم تأكيد التسليم.');
  } catch (e) { MAIL.error = e.message || 'Could not send.'; }
  finally { MAIL.busy = false; paintMail(); }
}
function nativeMailView() {
  const L = mailText;
  if (!MAIL.initialized) { MAIL.initialized = true; setTimeout(refreshEmailAccounts,0); }
  const chosen = MAIL.accounts.find(a => a.id === MAIL.selected);
  const folders = [['inbox',L('Inbox','ورودی','الوارد')],['sent',L('Sent','ارسال‌شده','المرسلة')],['drafts',L('Drafts','پیش‌نویس','المسودات')],['trash',L('Trash','حذف‌شده','المحذوفات')],['spam',L('Spam','هرزنامه','البريد المزعج')]];
  const select = id => { if (MAIL.busy) return; if (MAIL.selected !== 'all' && MAIL.composing) { MAIL.draftsByAccount[MAIL.selected]=MAIL.draft; flushEmailDraft(MAIL.selected).catch(()=>{}); } MAIL.selected=id; MAIL.draft=MAIL.draftsByAccount[id] || {to:'',subject:'',body:''}; MAIL.composing=false; MAIL.sendStatus=''; refreshEmailInbox(); };
  return h('section',{class:'mail-client'},
    h('header',{class:'mail-client-head'},
      h('div',{},h('small',{},'ESMAIRO EMAIL'),h('h2',{},folders.find(x=>x[0]===MAIL.folder)?.[1] || L('Inbox','صندوق ورودی','البريد الوارد')),h('p',{},L('Windows preview','پیش‌نمایش ویندوز','معاينة ويندوز'))),
      h('details',{class:'mail-switcher'},h('summary',{'aria-label':L('Switch account','تغییر حساب','تبديل الحساب')},h('span',{class:'mail-avatar'},(chosen?.email || '@').slice(0,1).toUpperCase()),h('span',{},chosen?.email || L('All accounts','همهٔ حساب‌ها','كل الحسابات'))),
        h('div',{class:'mail-switcher-panel'},h('button',{type:'button',disabled:MAIL.busy,'aria-pressed':String(MAIL.selected==='all'),onclick:()=>select('all')},L('All accounts','همهٔ حساب‌ها','كل الحسابات')),
          MAIL.accounts.map(a=>h('button',{type:'button',disabled:MAIL.busy,'aria-pressed':String(MAIL.selected===a.id),onclick:()=>select(a.id)},h('b',{class:'mail-avatar'},a.email.slice(0,1).toUpperCase()),h('span',{dir:'ltr'},a.email))))),
      h('button',{type:'button',disabled:MAIL.busy,onclick:refreshEmailAccounts},L('Refresh','به‌روزرسانی','تحديث'))),
    h('div',{class:'mail-connect-row'},
      h('button',{type:'button',disabled:MAIL.busy,onclick:()=>connectEmail('google')},L('Connect Google','اتصال Google','ربط Google')),
      h('button',{type:'button',disabled:MAIL.busy,onclick:()=>connectEmail('microsoft')},L('Connect Microsoft','اتصال Microsoft','ربط Microsoft')),
      chosen ? h('button',{type:'button',disabled:MAIL.busy,onclick:async()=>{if(!await yes(L('Remove local account? Provider access is not revoked.','حساب محلی حذف شود؟ دسترسی نزد سرویس‌دهنده لغو نمی‌شود.','إزالة الحساب المحلي؟ لن يُلغى الوصول لدى المزود.')))return;const r=await api.emailRemove(chosen.id);if(!r?.ok){MAIL.error=r?.error || 'Could not remove account.';paintMail();return;}MAIL.selected='all';await refreshEmailAccounts();}},L('Remove account','حذف حساب','إزالة الحساب')) : null),
    h('p',{class:'mail-notice',dir:'auto'},L('Experimental provider integration: first 25 messages only. Search syntax varies by provider. Attachments are limited to 2 MiB and must be reselected after restart. Mailbox offline access is unavailable.', 'اتصال آزمایشی به سرویس‌دهنده: فقط ۲۵ پیام نخست. شیوهٔ جستجو به سرویس‌دهنده بستگی دارد. پیوست‌ها حداکثر ۲ مگابایت هستند و پس از بستن برنامه باید دوباره انتخاب شوند. صندوق آفلاین در دسترس نیست.', 'اتصال تجريبي: أول ٢٥ رسالة فقط. تختلف صيغة البحث حسب المزود. الحد الأقصى للمرفقات ٢ ميبيبايت ويلزم اختيارها بعد إعادة التشغيل. البريد دون اتصال غير متاح.')),
    h('nav',{class:'mail-folder-nav','aria-label':L('Mail folders','پوشه‌های ایمیل','مجلدات البريد')},folders.map(([id,label])=>h('button',{type:'button',disabled:MAIL.busy,'aria-pressed':String(MAIL.folder===id),onclick:()=>{MAIL.folder=id;refreshEmailInbox();}},label))),
    h('form',{class:'mail-search',onsubmit:e=>{e.preventDefault(); MAIL.search=MAIL.searchInput.trim();refreshEmailInbox();}},
      h('label',{for:'mail-search-field'},L('Search this folder','جستجو در این پوشه','البحث في هذا المجلد')),
      h('input',{id:'mail-search-field',type:'search',maxlength:200,dir:'auto',value:MAIL.searchInput,oninput:e=>{MAIL.searchInput=e.target.value;}}),
      h('button',{type:'submit',disabled:MAIL.busy},L('Search','جستجو','بحث'))),
    chosen ? h('button',{type:'button',disabled:MAIL.busy,onclick:toggleEmailComposer},MAIL.composing ? L('Close composer','بستن نوشتن','إغلاق المحرر') : L('Compose','نوشتن پیام','رسالة جديدة')) : null,
    MAIL.sendStatus ? h('p',{class:'mail-status',role:'status'},MAIL.sendStatus) : null,
    MAIL.composing && chosen ? h('form',{class:'mail-compose',onsubmit:e=>{e.preventDefault();sendEmailDraft();}},
      h('p',{dir:'auto'},L('From: ','از: ','من: '),h('b',{dir:'ltr'},chosen.email)),
      h('label',{},L('Recipient','گیرنده','المستلم'),h('input',{type:'email',dir:'ltr',required:true,maxlength:254,value:MAIL.draft.to,oninput:e=>{MAIL.draft.to=e.target.value;scheduleEmailDraft();}})),
      h('label',{},L('Subject','موضوع','الموضوع'),h('input',{type:'text',dir:'auto',maxlength:300,value:MAIL.draft.subject,oninput:e=>{MAIL.draft.subject=e.target.value;scheduleEmailDraft();}})),
      h('label',{},L('Message','متن پیام','الرسالة'),h('textarea',{dir:'auto',maxlength:100000,oninput:e=>{MAIL.draft.body=e.target.value;scheduleEmailDraft();}},MAIL.draft.body)),
      h('div',{class:'mail-compose-files'}, h('button',{type:'button',disabled:MAIL.busy,onclick:()=>editEmailFiles()},L('Attach files','افزودن پیوست','إرفاق ملفات')),
        (MAIL.filesByAccount[chosen.id] || []).map(f=>h('span',{class:'mail-compose-file'},h('span',{dir:'auto'},f.name+' · '+f.size+' B'),h('button',{type:'button',disabled:MAIL.busy,'aria-label':L('Remove attachment ','حذف پیوست ','إزالة المرفق ')+f.name,onclick:()=>editEmailFiles(f.id)},'×')))),
      h('div',{class:'mail-compose-actions'},h('button',{type:'button',disabled:MAIL.busy,onclick:async()=>{try { await flushEmailDraft(chosen.id); MAIL.sendStatus=L('Draft saved locally and encrypted.','پیش‌نویس محلی رمزگذاری و ذخیره شد.','تم حفظ المسودة محلياً بشكل مشفر.'); } catch {} paintMail();}},L('Save draft','ذخیرهٔ پیش‌نویس','حفظ المسودة')),h('button',{type:'submit',disabled:MAIL.busy},L('Send','ارسال','إرسال')))) : null,
    MAIL.error ? h('div',{class:'mail-error',role:'alert',dir:'auto'},MAIL.error) : null,
    MAIL.busy ? h('p',{class:'mail-status',role:'status'},L('Connecting or synchronizing…','در حال اتصال یا همگام‌سازی…','جارٍ الاتصال أو المزامنة…')) : null,
    MAIL.reading ? h('article',{class:'mail-reader'},h('button',{type:'button',onclick:()=>{MAIL.reading=null;paintMail();}},L('Back to messages','بازگشت به پیام‌ها','العودة إلى الرسائل')),h('h3',{dir:'auto'},MAIL.reading.subject || L('(No subject)','(بدون موضوع)','(بلا موضوع)')),h('p',{dir:'auto'},MAIL.reading.from),h('small',{dir:'ltr'},MAIL.reading.accountEmail),
      h('div',{class:'mail-message-actions',role:'group','aria-label':L('Message actions','عملیات پیام','إجراءات الرسالة')},
        h('button',{type:'button',disabled:MAIL.busy,onclick:()=>updateEmailMessage(MAIL.reading.unread?'read':'unread')},MAIL.reading.unread?L('Mark read','خوانده‌شده','تحديد كمقروءة'):L('Mark unread','خوانده‌نشده','تحديد كغير مقروءة')),
        h('button',{type:'button',disabled:MAIL.busy,onclick:()=>updateEmailMessage(MAIL.reading.starred?'unstar':'star')},MAIL.reading.starred?L('Remove star','حذف ستاره','إزالة النجمة'):L('Star','ستاره‌دار','تمييز بنجمة')),
        h('button',{type:'button',disabled:MAIL.busy,onclick:()=>updateEmailMessage('archive')},L('Archive','بایگانی','أرشفة')),
        h('button',{type:'button',disabled:MAIL.busy,onclick:()=>updateEmailMessage('trash')},L('Move to Trash','انتقال به حذف‌شده‌ها','نقل للمحذوفات')),
        h('button',{type:'button',disabled:MAIL.busy,onclick:()=>updateEmailMessage('spam')},L('Mark spam','انتقال به هرزنامه','بريد مزعج'))), MAIL.reading.unavailable ? h('p',{},L('A plain-text body is not available.','متن سادهٔ پیام در دسترس نیست.','النص العادي غير متاح.')) : h('pre',{dir:'auto'},MAIL.reading.body),
      MAIL.reading.attachments?.length ? h('section',{class:'mail-attachments'},h('h4',{},L('Attachments','پیوست‌ها','المرفقات')), MAIL.reading.attachments.map(a=>h('button',{type:'button',disabled:MAIL.busy,onclick:()=>saveEmailAttachment(a)},h('span',{dir:'auto'},a.name),h('small',{},' · '+a.size+' B')))) : null) :
    h('div',{class:'mail-inbox', 'aria-label':L('Folder messages','پیام‌های پوشه','رسائل المجلد')},
      !MAIL.busy && !MAIL.error && !MAIL.messages.length ? h('div',{class:'mail-empty'}, MAIL.accounts.length ? L('No messages to display.','پیامی برای نمایش نیست.','لا توجد رسائل للعرض.') : L('Connect an account to load the inbox.','برای دریافت صندوق، حسابی متصل کنید.','اربط حساباً لعرض البريد.')) : null,
      MAIL.messages.map(m=>h('button',{type:'button',disabled:MAIL.busy,onclick:()=>openEmailMessage(m),class:'mail-message'+(m.unread?' unread':'' )},h('div',{class:'mail-message-meta'},h('strong',{dir:'auto'},m.from || '—'),h('time',{dir:'auto'},m.date || '')),h('b',{dir:'auto'},m.starred ? '★ ' : '',m.subject || L('(No subject)','(بدون موضوع)','(بلا موضوع)')),h('p',{dir:'auto'},m.preview || ''),h('small',{dir:'ltr'},m.accountEmail)))));
}

// Mail shortcuts never collect credentials; authentication stays with the provider.
function mailView() {
  if (!IS_ANDROID && typeof api.emailList === 'function') return nativeMailView();
  const L = (en, fa, ar) => D.s.lang === 'fa' ? fa : D.s.lang === 'ar' ? ar : en;
  D.mailAccounts = Array.isArray(D.mailAccounts) ? D.mailAccounts : [];
  const providers = [['Gmail', 'https://mail.google.com/'], ['Outlook / Hotmail', 'https://outlook.live.com/mail/'], ['Yahoo Mail', 'https://mail.yahoo.com/'], ['Proton Mail', 'https://mail.proton.me/']];
  const add = async (provider, defaultUrl) => {
    const name = await ask(L('Shortcut name (no password)', 'نام میان‌بر (بدون رمز عبور)', 'اسم الاختصار دون كلمة مرور'), provider);
    if (!name || !name.trim()) return;
    const url = defaultUrl || await ask(L('Webmail HTTPS address', 'نشانی HTTPS وب‌میل', 'عنوان HTTPS للبريد'), 'https://');
    try { const parsed = new URL(url); if (parsed.protocol !== 'https:' || parsed.username || parsed.password) throw Error('https'); } catch { toast(t('invalid')); return; }
    const exists = D.mailAccounts.some(a => a && a.url === url && a.profile === D.b.activeProf && String(a.name || '').toLocaleLowerCase() === name.trim().toLocaleLowerCase());
    if (exists) { toast(L('This shortcut already exists.', 'این میان‌بر قبلاً ثبت شده است.', 'هذا الاختصار موجود بالفعل.')); return; }
    D.mailAccounts.push({ id: 'mail:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), name: name.trim().slice(0, 100), url, profile: D.b.activeProf }); save(); render();
  };
  const open = a => {
    try { const parsed = new URL(a.url); if (parsed.protocol !== 'https:' || parsed.username || parsed.password) throw Error('https'); } catch { toast(t('invalid')); return; }
    if (!IS_ANDROID && D.b.profiles.some(p => p.id === a.profile)) D.b.activeProf = a.profile;
    openWeb(a.url);
  };
  return h('section', { class: 'mail-workspace' },
    h('div', { class: 'mail-heading card' }, h('div', {}, h('small', {}, 'ESMAIRO HUB'), h('h2', {}, t('mail')), h('p', {}, L('These are webmail shortcuts, not connected email accounts. Opening one takes you to ESMAIRO Browser; sign-in and inbox remain with the provider. OAuth, synchronization and sending from Hub are not implemented.', 'این‌ها میان‌بر وب‌میل هستند، نه حساب ایمیل متصل. با باز کردن آن‌ها مرورگر ESMAIRO باز می‌شود؛ ورود و صندوق در اختیار سرویس‌دهنده است. اتصال OAuth، همگام‌سازی و ارسال ایمیل از Hub پیاده‌سازی نشده‌اند.', 'هذه اختصارات للبريد على الويب وليست حسابات متصلة. تفتح في متصفح ESMAIRO؛ تسجيل الدخول والبريد لدى المزود. الربط والمزامنة والإرسال من Hub غير متاحة.'))), uiEl('mail')),
    h('div', { class: 'mail-providers' }, providers.map(([name, url]) => h('button', { class: 'card', onclick: () => add(name, url) }, uiEl('mail'), h('span', {}, name), h('small', {}, L('Add shortcut', 'افزودن میان‌بر', 'إضافة اختصار')))), h('button', { class: 'card', onclick: () => add('', '') }, h('b', {}, '＋'), h('span', {}, L('Other webmail', 'وب‌میل دیگر', 'بريد آخر')))),
    h('section', { class: 'card mail-accounts' }, h('h3', {}, L('Saved webmail shortcuts','میان‌برهای وب‌میل','اختصارات البريد')), D.mailAccounts.length ? D.mailAccounts.map(a => h('div', { class: 'mail-account' }, h('button', { onclick: () => open(a) }, uiEl('mail'), h('span', {}, h('b', {}, a.name), h('small', {}, hostOf(a.url)))), h('button', { title: t('b_rem'), onclick: async () => { if (await yes(t('b_rem') + '?')) { D.mailAccounts = D.mailAccounts.filter(x => x.id !== a.id); save(); render(); } } }, '✕'))) : h('p', { class: 'mu' }, L('Add a shortcut above to get started.', 'برای شروع یک میان‌بر در بالا اضافه کنید.', 'أضف اختصاراً للبدء.'))),
    h('p', { class: 'mu' }, IS_ANDROID ? L('Android webmail uses the browser session; switch accounts on the provider’s page.', 'وب‌میل اندروید از نشست مرورگر استفاده می‌کند؛ تعویض حساب را در خود سرویس انجام دهید.', 'يستخدم بريد أندرويد جلسة المتصفح؛ بدّل الحساب من المزود.') : L('Shortcuts use the selected browser profile. Separate accounts may need separate profiles.', 'میان‌برها با پروفایل مرورگر انتخاب‌شده باز می‌شوند؛ برای حساب‌های جداگانه ممکن است پروفایل جدا لازم باشد.', 'تستخدم الاختصارات ملف المتصفح المختار.')));
}

// ---------- appearance (colour schemes + layout) ----------
const SCHEMES = [{ id: 'default' },
  { id: 'ocean', dark: 1, ac: '#2aa7ff', bg: '#0b1622', pn: '#122233', tx: '#e6f1fb', mu: '#8aa6bf', bd: '#1f3850' }, { id: 'emerald', dark: 1, ac: '#2ecc8f', bg: '#0c1713', pn: '#13241d', tx: '#e5f5ee', mu: '#86a897', bd: '#1f3a2f' },
  { id: 'sunset', dark: 1, ac: '#ff7a45', bg: '#1c0f14', pn: '#2a1820', tx: '#fbece6', mu: '#b99088', bd: '#43252d' }, { id: 'rose', dark: 0, ac: '#e0457b', bg: '#fdf1f5', pn: '#ffffff', tx: '#2a1520', mu: '#8b6573', bd: '#f0d3dd' },
  { id: 'sand', dark: 0, ac: '#c1862b', bg: '#f6f0e4', pn: '#fffdf8', tx: '#2d2616', mu: '#857a63', bd: '#e6dcc4' }, { id: 'midnight', dark: 1, ac: '#8b7bff', bg: '#07070f', pn: '#11111f', tx: '#ececff', mu: '#8e8eb3', bd: '#232340' },
  { id: 'cyber', dark: 1, ac: '#00f0c8', bg: '#070b10', pn: '#0e1620', tx: '#d8fff7', mu: '#6aa9a0', bd: '#123a3a' }, { id: 'mono', dark: 0, ac: '#222222', bg: '#ededed', pn: '#fafafa', tx: '#1a1a1a', mu: '#707070', bd: '#d4d4d4' }];
const CK = ['ac', 'bg', 'pn', 'tx', 'mu', 'bd'];
const lum = c => { const v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); return (.299 * v[0] + .587 * v[1] + .114 * v[2]) / 255; };
const fix6 = c => { c = (c || '').trim(); return /^#[0-9a-f]{3}$/i.test(c) ? '#' + [...c.slice(1)].map(x => x + x).join('') : /^#[0-9a-f]{6}$/i.test(c) ? c : '#888888'; };
const cssv = k => fix6(getComputedStyle(document.documentElement).getPropertyValue('--' + k));
function applyLook(vars) {
  const L = D.look, r = document.documentElement, sc = [...SCHEMES, ...L.custom].find(x => x.id === L.scheme), v = vars || (sc && sc.ac && Boolean(sc.dark) === (effThemeOf() === 'dark') ? sc : null);
  if (v) { CK.forEach(k => r.style.setProperty('--' + k, v[k])); r.dataset.t = (vars ? lum(v.bg) < .5 : v.dark) ? 'dark' : 'light'; } else CK.forEach(k => r.style.removeProperty('--' + k));
  r.style.setProperty('--actx', lum(cssv('ac')) > .62 ? '#111111' : '#ffffff');
  const g = L.layout; r.style.setProperty('--r', g.radius + 'px'); r.style.setProperty('--pa', (100 - g.glass * .45) + '%'); r.style.setProperty('--bl', (g.glass * .24) + 'px'); r.style.setProperty('--fz', g.font / 100); r.dataset.nav = g.nav; r.dataset.den = g.den; r.dataset.wp = L.wp || 'aurora'; if (window.ESMAIRO_WP) window.ESMAIRO_WP.apply(L, IS_ANDROID);
}
function lookView() {
  const L = D.look, g = L.layout, all = [...SCHEMES, ...L.custom];
  const sw = x => h('div', { class: 'swc' + (L.scheme === x.id ? ' on' : ''), onclick: () => { L.scheme = x.id; save(); render(); } },
    x.ac ? h('div', { class: 'swp', style: `background:${x.bg};border-color:${x.bd}` }, h('i', { style: `background:${x.pn}` }), h('i', { style: `background:${x.ac}` }), h('i', { style: `background:${x.tx}` })) : h('div', { class: 'swp def' }, '✦'),
    h('span', {}, x.id === 'default' ? t('l_def') : x.name || t('sc_' + x.id)), x.name ? h('button', { onclick: e => { e.stopPropagation(); L.custom = L.custom.filter(c => c !== x); if (L.scheme === x.id) L.scheme = 'default'; save(); render(); } }, '✕') : null);
  const act = all.find(x => x.id === L.scheme), base = {}; CK.forEach(k => { base[k] = act && act[k] ? act[k] : cssv(k); });
  const draft = { ...base };
  const ins = CK.map(k => h('label', { class: 'cpk' }, t('c_' + k), h('input', { type: 'color', value: base[k], oninput: e => { draft[k] = e.target.value; applyLook(draft); } })));
  const lay = (lbl, ctl) => h('div', { class: 'srow' }, h('label', {}, lbl), ctl);
  const rng = (key, min, max, step) => h('input', { type: 'range', min, max, step, value: g[key], oninput: e => { g[key] = +e.target.value; applyLook(); }, onchange: () => save() });
  return h('div', { class: 'set' },
    window.ESMAIRO_WP ? window.ESMAIRO_WP.renderStudio({ h, D, save, api, isAndroid: IS_ANDROID, toast, render }) :
    h('section', { class: 'card' }, h('h3', {}, '🎨 ' + t('wp_title')), h('div', { class: 'wp-grid' }, WPS.map(([id, grad]) =>
      h('button', { class: 'wp-card' + ((L.wp || 'aurora') === id ? ' on' : ''), onclick: () => { L.wp = id; save(); applyLook(); render(); } },
        h('div', { class: 'wp-prev', style: `background:${grad}` }),
        t('wp_' + id)
      )
    ))),
    h('section', { class: 'card' }, h('h3', {}, t('l_scheme')), h('div', { class: 'swg' }, all.map(sw))),
    h('section', { class: 'card' }, h('h3', {}, t('l_layout')),
      lay(t('l_nav'), sel([['bottom', t('l_bottom')], ['top', t('l_top')], ['side', t('l_side')]], g.nav || (IS_ANDROID ? 'bottom' : 'side'), v => { g.nav = v; D.look._mobNavSet = 1; save(); render(); })),
      lay(t('l_den'), sel([['compact', t('l_compact')], ['cozy', t('l_cozy')], ['roomy', t('l_roomy')]], g.den, v => { g.den = v; save(); render(); })),
      lay(t('l_rad'), rng('radius', 0, 28, 1)), lay(t('l_glass'), rng('glass', 0, 100, 1)), lay(t('l_font'), rng('font', 85, 125, 1))),
    h('section', { class: 'card' }, h('h3', {}, t('l_cust')), h('div', { class: 'cpg' }, ins),
      h('div', { class: 'row', style: 'margin-top:10px' }, h('button', { class: 'pr', onclick: async () => { const n = await ask(t('l_name')); if (!n) return; const id = 'c:' + Date.now(); L.custom.push({ id, name: n, dark: lum(draft.bg) < .5 ? 1 : 0, ...draft }); L.scheme = id; save(); render(); } }, t('l_sv')))));
}

// ---------- download manager (UI) ----------
const DMS = { jobs: [], cfg: null, f: 'all' };
const DCAT = { Video: '🎬', Music: '🎵', Documents: '📄', Programs: '⚙️', Compressed: '🗜️', Images: '🖼️', Other: '📦' };
api.dmList().then(r => { if (r && Array.isArray(r.jobs)) { DMS.jobs = r.jobs; DMS.cfg = r.cfg; DMS.speedHist = r.speedHist || []; if (activeToolKey() === 'downloads') paintDm(); } }).catch(() => {});
api.onDm((ty, d) => {
  if (ty === 'all') DMS.jobs = d;
  else {
    d.forEach(u => { const j = DMS.jobs.find(x => x.id === u.id); if (j) Object.assign(j, u); });
    const sp = DMS.jobs.reduce((a, j) => a + (j.status === 'downloading' ? j.speed || 0 : 0), 0);
    DMS.speedHist = Array.isArray(DMS.speedHist) ? DMS.speedHist : [];
    DMS.speedHist.push(sp); if (DMS.speedHist.length > 40) DMS.speedHist.shift();
  }
  if (activeToolKey() === 'downloads') paintDm();
});
api.onDmClip(async u => { if (document.querySelector('.ov')) return; const r = await modal(t('dm_clipq'), h('div', { class: 'pth2' }, u), [[t('cancel'), null], [t('dm_add'), true, 'pr']]); if (r) dmAddUrl(u); });
api.onDmDone(d => toast('✓ ' + d.name)); api.onDmCap(() => toast('⬇ ' + t('dm_added')));
const dmCall = (a, id) => api.dmAct(a, id);
function dmAddUrl(u, ref) { api.dmAdd([{ url: u, referer: ref || '' }]); toast('⬇ ' + t('dm_added')); }
const expandPat = u => { const m = /\[(\d+)-(\d+)\]/.exec(u); if (!m) return [u]; const a = +m[1], b = +m[2], w = m[1].length, out = []; for (let i = a; i <= b && out.length < 500; i++) out.push(u.replace(m[0], String(i).padStart(w, '0'))); return out; };
async function dmAddDlg() {
  const ta = h('textarea', { rows: 6, placeholder: 'https://…\nhttps://site/img[01-20].jpg' }), cn = sel([1, 2, 4, 8, 16, 32].map(n => [String(n), String(n)]), String((DMS.cfg && DMS.cfg.conn) || 8), () => {}), st = h('input', { type: 'checkbox', checked: true });
  const r = await modal(t('dm_add'), h('div', { class: 'frm' }, ta, h('small', {}, t('dm_urls')), h('label', {}, t('dm_conn') + ': ', cn), h('label', {}, st, ' ' + t('dm_start'))), [[t('cancel'), null], [t('dm_add'), true, 'pr']]);
  if (!r) return; const urls = ta.value.split(/\s+/).filter(x => /^https?:\/\//i.test(x)).flatMap(expandPat);
  if (!urls.length) { toast(t('invalid')); return; } api.dmAdd(urls.map(u => ({ url: u, conn: +cn.value, paused: !st.checked }))); toast('⬇ ' + urls.length);
}
async function dmSettings() {
  const c = DMS.cfg; if (!c) return; const sv = p => api.dmCfg(p).then(x => { DMS.cfg = x; });
  const r2 = (l, ctl) => h('div', { class: 'srow' }, h('label', {}, l), ctl);
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const curDays = new Set(Array.isArray(c.sched.days) && c.sched.days.length ? c.sched.days : [0, 1, 2, 3, 4, 5, 6]);
  const dayBar = h('div', { class: 'dm-days' }, DAYS.map((lbl, idx) => {
    const b = h('button', { type: 'button', class: curDays.has(idx) ? 'on' : '', onclick: () => {
      if (curDays.has(idx) && curDays.size > 1) { curDays.delete(idx); b.classList.remove('on'); }
      else { curDays.add(idx); b.classList.add('on'); }
      sv({ sched: { days: [...curDays].sort() } });
    } }, lbl);
    return b;
  }));
  await modal(t('dm_set'), h('div', {},
    r2(t('dm_max'), sel([1, 2, 3, 4, 5, 6, 8].map(n => [String(n), String(n)]), String(c.max), v => sv({ max: +v }))),
    r2(t('dm_conn'), sel([1, 2, 4, 8, 16, 32].map(n => [String(n), String(n)]), String(c.conn), v => sv({ conn: +v }))),
    r2(t('dm_limit'), h('input', { type: 'number', min: 0, value: c.limit, style: 'width:90px', onchange: e => sv({ limit: Math.max(0, +e.target.value || 0) }) })),
    r2(t('dm_dir'), h('button', { onclick: async () => { const f = await api.pick('folder'); if (f && f[0]) { await sv({ dir: f[0] }); toast(f[0]); } } }, '…' + String(c.dir).slice(-26))),
    r2(t('dm_clip'), chk(c.clip, v => sv({ clip: v }))), r2(t('dm_capture'), chk(c.capture, v => sv({ capture: v }))), r2(t('dm_sniff'), chk(c.sniff, v => sv({ sniff: v }))),
    r2(t('dm_sched'), h('span', {}, chk(c.sched.on, v => sv({ sched: { on: v } })), ' ',
      h('input', { type: 'time', value: c.sched.start || c.sched.time || '02:00', onchange: e => sv({ sched: { start: e.target.value, time: e.target.value } }) }),
      ' → ',
      h('input', { type: 'time', value: c.sched.end || '07:00', onchange: e => sv({ sched: { end: e.target.value } }) }))),
    r2(t('dm_days'), dayBar),
    r2(t('dm_autopause'), chk(c.sched.autoPause !== false, v => sv({ sched: { autoPause: v } }))),
    r2(t('dm_onfinish'), sel([['notify', 'Notify'], ['none', 'None'], ['sleep', 'Sleep PC']], c.sched.onFinish || 'notify', v => sv({ sched: { onFinish: v } })))
  ), [[t('done'), true, 'pr']]);
}
let dmSig = '';
const dmFiltered = () => {
  const f = DMS.f, q2 = (DMS.q || '').trim().toLowerCase();
  return DMS.jobs.filter(j => {
    const matchF = f === 'all'
      || (f === 'active' && j.status === 'downloading')
      || (f === 'queued' && (j.status === 'queued' || j.status === 'paused'))
      || (f === 'done' && j.status === 'completed')
      || (f === 'fail' && j.status === 'error')
      || (f === 'cat:Video' && j.cat === 'Video')
      || (f === 'cat:Music' && j.cat === 'Music')
      || (f === 'cat:Compressed' && j.cat === 'Compressed')
      || (f === 'cat:Documents' && j.cat === 'Documents')
      || (f === 'cat:Programs' && j.cat === 'Programs');
    return matchF && (!q2 || (String(j.name || '') + String(j.url || '') + String(j.cat || '')).toLowerCase().includes(q2));
  });
};
function dmText(j) {
  const pct = j.size ? Math.min(100, j.got / j.size * 100) : (j.status === 'completed' ? 100 : 0), eta = j.speed && j.size ? (j.size - j.got) / j.speed : 0;
  const st = j.status === 'completed' ? '✓' : j.status === 'error' ? '⚠ ' + (j.error || '') : j.status === 'downloading' ? `${B(j.speed)}/s${eta ? ' · ' + t('dm_eta') + ' ' + fmtT(eta) : ''}` : t('dm_' + j.status);
  return [pct, locDigits(`${B(j.got)} / ${j.size ? B(j.size) : '?'} · ${Math.round(pct)}% · ${st}` + (j.hash ? ' · SHA256 ✓' : ''))];
}
function dmRowMenu(e, j) {
  e.preventDefault();
  const items = [];
  if (j.status === 'completed') items.push(['📂 ' + t('dm_open'), () => dmCall('open', j.id)]);
  if (j.status === 'downloading' || j.status === 'queued') items.push(['⏸ ' + t('dm_pause'), () => dmCall('pause', j.id)]);
  if (j.status === 'paused' || j.status === 'error') items.push(['▶ ' + t('dm_resume'), () => dmCall(j.status === 'error' ? 'retry' : 'resume', j.id)]);
  items.push(['🗁 ' + t('dm_folder'), () => dmCall('folder', j.id)]);
  items.push(['🔗 ' + t('dm_copy'), () => { navigator.clipboard.writeText(j.url).catch(() => {}); toast('✓'); }]);
  if (j.status === 'completed') items.push(['# ' + t('dm_hash'), async () => { toast('…'); const r = await api.dmHash(j.id); if (r && r.ok) { navigator.clipboard.writeText(r.sha256).catch(() => {}); toast('SHA-256 ✓'); } else toast('✕'); }]);
  else items.push(['↑ ' + t('dm_prio'), () => dmCall('prio_up', j.id)]);
  items.push(['🗑 ' + t('dm_rm'), () => dmCall('remove', j.id)]);
  items.push(['⚠ ' + t('dm_rmf'), async () => { if (await yes(t('dm_rmf') + '?')) dmCall('removefile', j.id); }]);
  popMenu(e, items);
}
function dmRow(j) {
  const [pct, txt] = dmText(j), lbl = (ic, tx, fn, cls) => h('button', { class: 'pillb ' + (cls || ''), onclick: fn }, ic + ' ' + tx), bt = (ic, ttl, fn) => h('button', { class: 'rb sm', title: ttl, onclick: fn }, ic);
  const main = j.status === 'downloading' || j.status === 'queued' ? lbl('⏸', t('dm_pause'), () => dmCall('pause', j.id)) : j.status === 'completed' ? lbl('📂', t('dm_open'), () => dmCall('open', j.id), 'pr') : lbl('▶', t('dm_resume'), () => dmCall(j.status === 'error' ? 'retry' : 'resume', j.id), 'pr');
  return h('div', { class: 'dmr pro', 'data-id': j.id, oncontextmenu: e => dmRowMenu(e, j) },
    h('span', { class: 'dmi' }, DCAT[j.cat] || '📦'),
    h('div', { class: 'dmb' },
      h('div', { class: 'nm', title: j.url }, j.name || j.url, j.prio > 0 ? h('span', { class: 'dm-prio-tag' }, 'P+' + locDigits(j.prio)) : null),
      h('div', { class: 'bar' }, h('i', { style: `width:${pct}%` })),
      h('small', { class: 'dmt' }, txt)),
    h('div', { class: 'dma' }, main,
      j.status === 'completed' ? bt('#', t('dm_hash'), async () => { toast('…'); const r = await api.dmHash(j.id); if (r && r.ok) { navigator.clipboard.writeText(r.sha256).catch(() => {}); toast('SHA-256 ✓'); } else toast('✕ ' + (r?.error || 'err')); }) : bt('↑', t('dm_prio'), () => dmCall('prio_up', j.id)),
      bt('🗁', t('dm_folder'), () => dmCall('folder', j.id)),
      bt('⋯', t('dm_rm'), e => dmRowMenu(e, j))));
}
function paintDmSpark() {
  const cv = $('#dmspark'); if (!cv) return;
  const arr = DMS.speedHist || [], w = cv.width, hh = cv.height, ctx2 = cv.getContext('2d');
  ctx2.clearRect(0, 0, w, hh);
  if (arr.length < 2) return;
  const mx = Math.max(1024, ...arr);
  const grad = ctx2.createLinearGradient(0, 0, 0, hh);
  grad.addColorStop(0, 'rgba(56,189,248,0.42)'); grad.addColorStop(1, 'rgba(56,189,248,0.0)');
  ctx2.beginPath();
  arr.forEach((v, i) => { const x = i / (arr.length - 1) * w, y = hh - 4 - (v / mx) * (hh - 10); if (i === 0) ctx2.moveTo(x, y); else ctx2.lineTo(x, y); });
  ctx2.strokeStyle = '#38bdf8'; ctx2.lineWidth = 2.2; ctx2.stroke();
  ctx2.lineTo(w, hh); ctx2.lineTo(0, hh); ctx2.closePath(); ctx2.fillStyle = grad; ctx2.fill();
}
function paintDm() {
  const c = $('#dml'); if (!c) return; const list = dmFiltered(), sig = DMS.f + '|' + (DMS.q || '') + '|' + D.s.lang + '|' + list.map(j => j.id + j.status + (j.prio || 0) + (j.hash ? 'h' : '') + (j.error || '')).join(',');
  if (sig !== dmSig) { dmSig = sig; c.replaceChildren(...(list.length ? list.map(dmRow) : [h('div', { class: 'empty' }, t('empty'))])); }
  else list.forEach(j => { const r = c.querySelector(`[data-id="${j.id}"]`); if (r) { const [pct, txt] = dmText(j); r.querySelector('.bar i').style.width = pct + '%'; r.querySelector('.dmt').textContent = txt; } });
  const s = $('#dmsum'); if (s) { const sp = DMS.jobs.reduce((a, j) => a + (j.status === 'downloading' ? j.speed || 0 : 0), 0); s.textContent = sp ? '⚡ ' + locDigits(B(sp)) + '/s' : ''; }
  paintDmSpark();
}
function dmView() {
  const L = (en,fa,ar) => D.s.lang === 'fa' ? fa : D.s.lang === 'ar' ? ar : en;
  if (IS_ANDROID) return h('div', { class: 'dm-wrap' }, workspacePageHeader(t('downloads'), L('Access downloads on your device.','به دانلودهای دستگاه خود دسترسی داشته باشید.','الوصول إلى التنزيلات على جهازك.'), 'downloads'), h('div', { class: 'card dm-android' }, uiEl('downloads'), h('h3', {}, t('downloads')), h('p', {}, L('Open the Android download manager to view your downloads.','برای مشاهده دانلودها، مدیریت دانلود اندروید را باز کنید.','افتح مدير تنزيلات أندرويد لعرض التنزيلات.')), h('button', { class: 'pr', onclick: () => api.openDownloads() }, '⬇ ' + t('downloads'))));
  const jobs = DMS.jobs || [];
  const activeCnt = jobs.filter(j => j.status === 'downloading').length;
  const queuedCnt = jobs.filter(j => j.status === 'queued' || j.status === 'paused').length;
  const doneCnt = jobs.filter(j => j.status === 'completed').length;
  const errCnt = jobs.filter(j => j.status === 'error').length;
  const totSpd = jobs.reduce((a, j) => a + (j.status === 'downloading' ? j.speed || 0 : 0), 0);
  const catCnt = c => jobs.filter(j => j.cat === c).length;
  const statCard = (lbl, val, cls = '') => h('div', { class: 'dm-stat ' + cls }, h('small', {}, lbl), h('b', {}, locDigits(val)));
  const stats = h('div', { class: 'dm-stats' },
    statCard(t('dm_downloading'), activeCnt, 'ac'),
    statCard(L('Current speed','سرعت فعلی','السرعة الحالية'), totSpd ? B(totSpd) + '/s' : '0 B/s', 'sp'),
    statCard(t('dm_queued'), queuedCnt),
    statCard(t('dm_completed'), doneCnt, 'ok')
  );
  const sideBtn = (id, ic, lbl, cnt) => h('button', { class: 'dm-side-btn' + (DMS.f === id ? ' on' : ''), 'aria-pressed':String(DMS.f === id), onclick: () => { DMS.f = id; render(); } },
    h('span', {class:'dm-side-label'}, uiEl(ic), h('span',{},lbl)), h('small', {}, locDigits(cnt)));
  const sidebar = h('aside', { class: 'dm-side card' },
    sideBtn('all', 'downloads', t('f_all'), jobs.length),
    sideBtn('active', 'monitor', t('dm_downloading'), activeCnt),
    sideBtn('queued', 'clock', t('dm_queued'), queuedCnt),
    sideBtn('done', 'check', t('dm_completed'), doneCnt),
    sideBtn('fail', 'settings', t('dm_error'), errCnt),
    h('div', { class: 'nav-sep' }),
    sideBtn('cat:Video', 'video', t('dm_cat_video'), catCnt('Video')),
    sideBtn('cat:Music', 'music', t('dm_cat_music'), catCnt('Music')),
    sideBtn('cat:Compressed', 'folders', t('dm_cat_arch'), catCnt('Compressed')),
    sideBtn('cat:Documents', 'note', t('dm_cat_docs'), catCnt('Documents')),
    sideBtn('cat:Programs', 'apps', t('dm_cat_prog'), catCnt('Programs'))
  );
  const srch = h('input', { type: 'search', 'aria-label':t('dm_search'), placeholder: t('dm_search'), value: DMS.q || '', style: 'max-width:240px;flex:1', oninput: e => { DMS.q = e.target.value; paintDm(); } });
  const bar = h('div', { class: 'dm-toolbar card' },
    h('div', { class: 'bar2', style: 'margin:0' },
      h('button', { class: 'pr', onclick: dmAddDlg }, '＋ ' + t('dm_add')),
      h('button', { onclick: () => dmCall('resumeall') }, '▶ ' + t('dm_resumeall')),
      h('button', { onclick: () => dmCall('pauseall') }, '⏸ ' + t('dm_pauseall')),
      h('button', { onclick: () => dmCall('clear') }, '🧹 ' + t('dm_clear')),
      h('button', { onclick: async () => { const json = await api.dmExport(); if (api.saveTextFile) api.saveTextFile('downloads-queue.json', json); } }, '⤓ ' + t('dm_export')),
      h('button', { title:t('settings'), 'aria-label':t('settings'), onclick: dmSettings }, '⚙'),
      srch,
      h('span', { id: 'dmsum', class: 'pill' })
    )
  );
  const schedInfo = DMS.cfg && DMS.cfg.sched && DMS.cfg.sched.on ? h('span', { class: 'pill on' }, locDigits(`🕒 ${DMS.cfg.sched.start || DMS.cfg.sched.time} → ${DMS.cfg.sched.end || '07:00'}`)) : null;
  dmSig = ''; setTimeout(paintDm, 0);
  return h('div', { class: 'dm-wrap' },
    workspacePageHeader(t('downloads'), t('sec_desc_dm'), 'downloads'),
    h('div', { class: 'dm-shell' },
      sidebar,
      h('div', { class: 'dm-main' },
        stats,
        bar,
        h('div', { class: 'card dm-spark-card' }, h('canvas', { id: 'dmspark', class: 'dm-spark', width: 800, height: 52 }), schedInfo),
        h('div', { class: 'card dm-list-card', id: 'dml' })
      )
    )
  );
}

// ---------- Google sync (Drive appDataFolder) ----------
const GS = { email: '', cid: '', has: false };
const gRefresh = () => api.gStatus().then(s => Object.assign(GS, s));
gRefresh();
function syncPack() {
  return { at: Date.now(), b: { bm: D.b.bm, dial: D.b.dial, sess: D.b.sess, engine: D.b.engine, adblock: D.b.adblock, vt: D.b.vt, dark: D.b.dark, cols: D.b.cols }, weather: { saved: D.weather.saved, loc: D.weather.loc, wu: D.weather.wu, model: D.weather.model },
    look: D.look, s: { lang: D.s.lang, theme: D.s.theme, tf: D.s.tf, webOpen: D.s.webOpen, pcIn: D.s.pcIn, fx: D.s.fx, tzl: D.s.tzl, local: D.s.local }, items: D.items.filter(i => !builtin(i)), cols: D.cols, widths: D.widths, widgets: D.widgets };
}
function syncApply(p) {
  Object.assign(D.b, p.b || {}); Object.assign(D.weather, p.weather || {}); if (p.look) D.look = p.look; Object.assign(D.s, p.s || {});
  if (Array.isArray(p.items)) D.items = [...D.items.filter(builtin), ...p.items]; if (Array.isArray(p.widgets)) D.widgets = p.widgets; if (p.cols) D.cols = p.cols; if (Array.isArray(p.widths)) D.widths = p.widths;
  D.syncAt = p.at; save(); BR.init = 0; render();
}
async function gUp() { const pk = syncPack(), r = await api.gPush(pk); if (r.error) toast(t('g_err') + ': ' + r.error); else { D.syncAt = pk.at; save(); toast('⬆ ' + t('g_done')); } }
async function gDown() { const r = await api.gPull(); if (r.error) toast(t('g_err') + ': ' + r.error); else if (!r.data) toast(t('b_empty')); else if (await yes(t('g_overwrite'))) { syncApply(r.data); toast('⬇ ' + t('g_done')); } }
function gsyncSec() {
  if (!isLicensed()) {
    return h('section', { class: 'card' },
      h('h3', {}, uiEl('lock'), ' ' + t('g_title') + ' (Pro)'),
      h('small', { class: 'mu', style: 'display:block;margin-bottom:10px' }, t('lic_pro_only')),
      h('button', { class: 'pr', onclick: () => showLicenseModal(t('lic_pro_only')) }, uiEl('key'), ' ' + t('lic_activate'))
    );
  }
  const cid = h('input', { placeholder: t('g_cid'), value: GS.cid || '' }), cs = h('input', { type: 'password', placeholder: t('g_cs') });
  return h('section', { class: 'card' }, h('h3', {}, t('g_title')), h('small', { class: 'mu' }, t('g_hint')),
    GS.has ? h('div', { class: 'frm' }, h('p', {}, '✓ ' + t('g_ok') + ' ' + GS.email), h('div', { class: 'row' }, h('button', { class: 'pr', onclick: gUp }, '⬆ ' + t('g_up')), h('button', { onclick: gDown }, '⬇ ' + t('g_down')), h('button', { onclick: async () => { await api.gOut(); await gRefresh(); render(); } }, t('g_out'))))
      : h('div', { class: 'frm' }, cid, cs, h('button', { class: 'pr', onclick: async () => { toast('…'); const r = await api.gSignin(cid.value.trim(), cs.value.trim()); if (r.error) toast(t('g_err') + ': ' + r.error); else { await gRefresh(); render(); } } }, t('g_in'))));
}

// ---------- analysis section removed completely ----------

// ---------- power saving ----------
const BATT = { low: false }; let ecoLast = null;
const ecoOn = () => D.s.eco === 'on' || (D.s.eco === 'auto' && BATT.low);
function applyEco() { const on = ecoOn(); window.SEN_ECO = on; document.documentElement.classList.toggle('eco', on); if (on !== ecoLast) { ecoLast = on; api.monCfg(D.s.interval * 1000 * (on ? 2 : 1), D.s.sensors); } }
if (navigator.getBattery) navigator.getBattery().then(b => { const u = () => { BATT.low = !b.charging && b.level < .5; applyEco(); }; b.addEventListener('chargingchange', u); b.addEventListener('levelchange', u); u(); }).catch(() => {});
function defAppsSec() { return h('section', { class: 'card' }, h('h3', {}, t('defapps')), h('p', { class: 'mu' }, t('defapps_txt')), h('button', { class: 'pr', onclick: () => api.openDefaults() }, t('defapps_btn'))); }
api.onOpen(r => {
  if (!isLicensed()) {
    if (r && r.url) api.launch({ type: 'url', id: '', path: r.url });
    else if (r && r.file) api.launch({ type: 'app', id: '', path: r.file });
    return;
  }
  if (r.url) { openWeb(r.url); return; } const lo = String(r.file || '').toLowerCase();
  if (MEXT.video.some(e => lo.endsWith(e))) { tab = 'video'; addMedia('video', [r.file]); render(); } else if (MEXT.music.some(e => lo.endsWith(e))) { tab = 'music'; addMedia('music', [r.file]); render(); } else api.launch({ type: 'app', id: '', path: r.file });
});

// ---------- shell (strictly 3 tabs: Home, Tools, Settings) ----------
const mq = matchMedia('(prefers-color-scheme: dark)');
const TABS = [['home', 'home'], ['library', 'apps'], ['tools', 'tools'], ['settings', 'settings']];
const LOGO = '<img src="logo.png" width="32" height="32" class="app-brand-logo" alt="ESMAIRO Hub">';
function openTool(k) {
  if (k === 'explorer') { openExplorer(); return; }
  if (!FREE_TOOL_KEYS.has(k) && !isLicensed()) { showLicenseModal(t('tools_locked_desc')); return; }
  tab = k; q = ''; render();
}
function freeProCompare() {
  const rows = [
    [t('cmp_apps'), `${freeMaxApps()}`, t('cmp_unlim')],
    [t('cmp_groups'), `${freeMaxGroups()}`, t('cmp_unlim')],
    [t('cmp_ctabs'), t('cmp_locked'), t('cmp_unlocked')],
    [t('cmp_tools'), t('cmp_locked'), t('cmp_unlocked')],
    [t('cmp_backup'), t('cmp_locked'), t('cmp_unlocked')],
    [t('cmp_sync'), t('cmp_locked'), t('cmp_unlocked')],
  ];
  return h('section', { class: 'card cmp-card' },
    h('h3', {}, uiEl('key'), ' ' + t('cmp_title')),
    h('table', { class: 'dt cmp-tbl' },
      h('thead', {}, h('tr', {}, h('th', {}, ''), h('th', {}, t('cmp_free')), h('th', { class: 'pro-col' }, t('cmp_pro')))),
      h('tbody', {}, rows.map(([f, fr, pr]) =>
        h('tr', {}, h('td', {}, f), h('td', { class: 'mu' }, fr), h('td', { class: 'pro-col' }, '✓ ' + pr))
      ))
    )
  );
}
function getOrderedNavIds() {
  const builtinIds = TABS.map(x => x[0]);
  const customIds = isLicensed() ? [...new Set((D.customTabs || []).map(x => x.id))] : [];
  const all = [...builtinIds, ...customIds];
  const saved = Array.isArray(D.s.navOrder) ? [...new Set(D.s.navOrder)] : [];
  const ordered = saved.filter(id => all.includes(id));
  if (!ordered.includes('library') && ordered.includes('home')) ordered.splice(ordered.indexOf('home') + 1, 0, 'library');
  for (const id of all) if (!ordered.includes(id)) ordered.push(id);
  return ordered;
}
function moveNavTab(id, delta) {
  const list = getOrderedNavIds();
  const i = list.indexOf(id), j = i + delta;
  if (i < 0 || j < 0 || j >= list.length) return;
  const tmp = list[i]; list[i] = list[j]; list[j] = tmp;
  D.s.navOrder = list; save(); render();
}
function reorderNavTab(srcId, dstId) {
  if (!srcId || !dstId || srcId === dstId) return;
  const list = getOrderedNavIds();
  const si = list.indexOf(srcId), di = list.indexOf(dstId);
  if (si < 0 || di < 0) return;
  list.splice(si, 1);
  list.splice(di, 0, srcId);
  D.s.navOrder = list; save(); render();
}
async function pinToolShortcut(key) {
  if (!IS_ANDROID || !TOOL_KEYS.has(key) || !api.pinToolShortcut) return;
  const L = (en,fa,ar) => D.s.lang === 'fa' ? fa : D.s.lang === 'ar' ? ar : en;
  if (!FREE_TOOL_KEYS.has(key) && !isLicensed()) { showLicenseModal(t('tools_locked_desc')); return; }
  try {
    const r = await api.pinToolShortcut(key, t(key === 'video' || key === 'music' ? 'player' : key));
    if (r && r.ok) { toast(L('Confirm the shortcut in your launcher.', 'درخواست افزودن میان‌بر را در صفحه اصلی تأیید کنید.', 'أكد إضافة الاختصار في الشاشة الرئيسية.')); return; }
    // Some launchers do not implement Android pinning. For licensed users,
    // offer a non-destructive fallback in the Hub's own customizable home.
    if (r && r.error === 'unsupported' && isLicensed() && !['essms','esphone','browser','downloads'].includes(key)) {
      if (!D.homeLayout || !Array.isArray(D.homeLayout.slots)) homePanels();
      const slots = D.homeLayout && D.homeLayout.slots;
      if (slots && slots.includes('tool:' + key)) { toast(L('Already on Hub home; your launcher does not support pinning.', 'این ابزار در خانه هاب هست؛ لانچر دستگاه از افزودن میان‌بر پشتیبانی نمی‌کند.', 'الأداة موجودة في واجهة هاب؛ المشغّل لا يدعم الاختصارات.')); return; }
      const empty = slots ? slots.slice(0,11).findIndex(x => !x) : -1;
      if (empty >= 0) { slots[empty] = 'tool:' + key; save(); toast(L('Launcher pinning unavailable; added to Hub home instead.', 'لانچر دستگاه پشتیبانی نکرد؛ ابزار به خانه خود هاب اضافه شد.', 'المشغّل لا يدعم الاختصارات؛ أضيفت الأداة إلى واجهة هاب.')); return; }
    }
    toast(L('Your launcher could not add this shortcut.', 'لانچر نتوانست میان‌بر را اضافه کند؛ لانچر دیگری را امتحان کنید.', 'تعذر على المشغّل إضافة هذا الاختصار.'));
  } catch { toast(L('Could not request the shortcut.', 'درخواست میان‌بر انجام نشد.', 'تعذر طلب الاختصار.')); }
}
function renderToolsGridCards() {
  const locked = !isLicensed();
  const qLo = (toolQ || '').trim().toLowerCase();
  const filtered = TOOLS_ITEMS.filter(([k, , cat]) =>
    (toolCat === 'all' || cat === toolCat) &&
    (!qLo || t(k).toLowerCase().includes(qLo) || k.toLowerCase().includes(qLo))
  );
  return filtered.length ? filtered.map(([k, ic, cat]) => {
    const itemFree = FREE_TOOL_KEYS.has(k);
    const itemLocked = locked && !itemFree;
    const card = h('button', {
      class: 'tool-card' + (itemLocked ? ' locked' : ''),
      'aria-disabled': itemLocked ? 'true' : null,
      onclick: () => openTool(k)
    },
      itemLocked ? h('span', { class: 'tlock' }, uiEl('lock'), ' Pro')
        : (itemFree ? h('span', { class: 'tlock', style: 'background:rgba(16,185,129,.18);color:#10b981;border-color:#10b981' }, t('free_badge')) : null),
      h('span', { class: 'tic' }, uiEl(ic)),
      h('b', {}, t(k === 'video' ? 'player' : k)),
      h('small', {class:'tool-card-category'}, t('tcat_' + cat))
    );
    if (!IS_ANDROID || !api.pinToolShortcut) return card;
    const label = D.s.lang === 'fa' ? 'افزودن میان‌بر' : D.s.lang === 'ar' ? 'إضافة اختصار' : 'Add shortcut';
    return h('div',{class:'tool-card-wrap'},card,h('button',{class:'tool-pin', type:'button', title:label + ' · ' + t(k === 'video' ? 'player' : k), 'aria-label':label + ' · ' + t(k === 'video' ? 'player' : k), onclick:()=>pinToolShortcut(k)},'＋'));
  }) : [h('div', { class: 'empty', style: 'grid-column:1/-1' }, t('b_empty'))];
}
function toolsView() {
  const locked = !isLicensed();
  const L = (en,fa,ar) => D.s.lang === 'fa' ? fa : D.s.lang === 'ar' ? ar : en;
  return h('div', { class: 'tools-wrap' },
    workspacePageHeader(t('tools'), L('Find the right tool for the task at hand.','ابزار موردنیازتان را سریع پیدا کنید.','اعثر على الأداة المناسبة لمهمتك.'), 'tools'),
    locked ? h('div', { class: 'tools-hero locked' },
      h('div', { class: 'tools-hero-text' },
        h('div', { class: 'tools-lock-ic' }, uiEl(locked ? 'lock' : 'tools')),
        h('div', {},
          h('h2', {}, locked ? t('tools_locked_title') : `${t('tools')} (${locDigits(TOOLS_ITEMS.length)})`),
          h('p', {}, locked ? t('tools_locked_desc') : t('tools_hub_desc'))
        )
      ),
      h('button', { class: 'pr', onclick: () => showLicenseModal(t('tools_locked_desc')) }, uiEl('key'), ' ' + t('lic_activate'))
    ) : null,
    h('div', { class: 'tools-bar' },
      h('input', {
        class: 'tools-search',
        type: 'search',
        'aria-label': t('search'),
        placeholder: t('search'),
        value: toolQ,
        oninput: e => {
          toolQ = e.target.value;
          const g = document.getElementById('tools-grid-box');
          if (g) { g.replaceChildren(...renderToolsGridCards()); localizeTree(g); }
        }
      }),
      h('div', { class: 'tools-cats' },
        TOOL_CATS.map(c => h('button', {
          class: 'chip' + (toolCat === c ? ' on' : ''),
          'aria-pressed': String(toolCat === c),
          onclick: () => { toolCat = c; render(); }
        }, t('tcat_' + c)))
      )
    ),
    h('div', { class: 'tools-grid', id: 'tools-grid-box' }, renderToolsGridCards()),
    locked ? freeProCompare() : null
  );
}
// ---------- Global 3-Level Alarm Alert UI (Level 1: Full-screen cover, Level 2: Persistent top banner, Level 3: Toast/OS) ----------
let _activeAlm = null;
function showAlarmAlert(alm) {
  if (!alm) return;
  const lv = Number(alm.level) || 2;
  if (lv === 3) {
    toast('🔔 ' + alm.title);
    if (window.api && window.api.notifyShow) window.api.notifyShow('ESMAIRO Hub — Alarm', alm.title);
    if (window.ESMAIRO_ALARMS) { window.ESMAIRO_ALARMS.testSound(alm.sound, alm.customPath); setTimeout(() => window.ESMAIRO_ALARMS.stopSound(), 4500); }
    return;
  }
  _activeAlm = alm;
  if (window.ESMAIRO_ALARMS) window.ESMAIRO_ALARMS.testSound(alm.sound, alm.customPath);
  paintAlarmOverlay();
}
function dismissAlarm() {
  if (window.ESMAIRO_ALARMS) window.ESMAIRO_ALARMS.stopSound();
  _activeAlm = null;
  paintAlarmOverlay();
}
function snoozeAlarm() {
  const a = _activeAlm;
  dismissAlarm();
  if (a) {
    toast('⏰ +5m: ' + a.title);
    setTimeout(() => showAlarmAlert(a), 5 * 60000);
  }
}
function paintAlarmOverlay() {
  let host = document.getElementById('alm-overlay-root');
  if (!_activeAlm) { if (host) host.remove(); return; }
  if (!host) { host = document.createElement('div'); host.id = 'alm-overlay-root'; document.body.append(host); }
  const a = _activeAlm, isL1 = Number(a.level) === 1;
  host.className = isL1 ? 'alm-l1' : 'alm-l2';
  host.replaceChildren(
    h('div', { class: 'alm-box' },
      h('div', { class: 'alm-ic' }, '🔔'),
      h('div', { class: 'alm-txt' },
        h('b', {}, a.title),
        h('small', {}, isL1 ? 'CRITICAL ALARM · Level 1' : 'REMINDER · Level 2')
      ),
      h('div', { class: 'alm-acts' },
        h('button', { onclick: snoozeAlarm }, '⏰ ' + t('alm_snooze')),
        h('button', { class: 'pr', onclick: dismissAlarm }, '✓ ' + t('alm_dismiss'))
      )
    )
  );
  localizeTree(host);
}

let _navDragState = null;
function startNavPointerDrag(ev, id, rowEl, navEl) {
  // On touch, swipes scroll the navigation instead of starting a desktop drag.
  if (ev.pointerType === 'touch' || ev.button !== 0 || ev.target.closest('.nav-mv-btn')) return;
  const startY = ev.clientY;
  let moved = false, dropTargetId = null, dropAfter = false;
  const onMove = e => {
    if (!moved && Math.abs(e.clientY - startY) < 6) return;
    moved = true;
    rowEl.classList.add('dragging');
    navEl.querySelectorAll('.nav-item').forEach(el => el.classList.remove('drag-before', 'drag-after'));
    const els = [...navEl.querySelectorAll('.nav-item')].filter(el => el.dataset.nid && el.dataset.nid !== id);
    for (const el of els) {
      const r = el.getBoundingClientRect();
      if (e.clientY >= r.top && e.clientY <= r.bottom) {
        dropTargetId = el.dataset.nid;
        dropAfter = e.clientY > r.top + r.height / 2;
        el.classList.add(dropAfter ? 'drag-after' : 'drag-before');
        break;
      }
    }
  };
  const onUp = () => {
    document.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerup', onUp);
    document.removeEventListener('pointercancel', onCancel);
    rowEl.classList.remove('dragging');
    navEl.querySelectorAll('.nav-item').forEach(el => el.classList.remove('drag-before', 'drag-after'));
    if (moved && dropTargetId && dropTargetId !== id) {
      _navDragState = { ignoreClickAt: Date.now() };
      const list = getOrderedNavIds();
      const si = list.indexOf(id);
      if (si >= 0) list.splice(si, 1);
      let di = list.indexOf(dropTargetId);
      if (di < 0) list.push(id);
      else list.splice(dropAfter ? di + 1 : di, 0, id);
      D.s.navOrder = list; save(); render();
    }
  };
  const onCancel = () => { dropTargetId = null; onUp(); };
  document.addEventListener('pointermove', onMove);
  document.addEventListener('pointerup', onUp);
  document.addEventListener('pointercancel', onCancel);
}
function wxHeaderPill() {
  if (!D.s.wxInHeader || !D.weather || !D.weather.loc) return null;
  const d = D.weather.cache && D.weather.cache.d;
  if (!d || !d.current) {
    if (!WX.busy && !WX.err) wxFetch();
    return h('button', { class: 'wx-pill', onclick: () => { tab = 'weather'; render(); } }, '⛅ ' + (D.weather.loc.name || t('weather')).split(',')[0]);
  }
  const c = d.current, [em] = WC(c.weather_code);
  return h('button', { class: 'wx-pill', title: D.weather.loc.name || t('weather'), onclick: () => { tab = 'weather'; render(); } },
    em, ' ', h('b', {}, locDigits(temp(c.temperature_2m))), ' ',
    h('small', {}, (D.weather.loc.name || '').split(',')[0])
  );
}
function prayHeaderPill() {
  try {
    if (!D.pray || !D.pray.hdr || !D.pray.lat) return null;
    const T = window.ESMAIRO_TOOLS;
    if (!T || !T.prayNext) return null;
    const nx = T.prayNext(D);
    if (!nx) return null;
    const NAMES = {
      en: { fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' },
      fa: { fajr: 'صبح', dhuhr: 'ظهر', asr: 'عصر', maghrib: 'غروب', isha: 'شب' },
      ar: { fajr: 'الفجر', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' }
    };
    const nm = (NAMES[D.s.lang] || NAMES.en)[nx.key] || nx.key;
    const time = T.prayFmt ? T.prayFmt(nx.hour, D.s.lang) : '';
    return h('button', { class: 'wx-pill', title: t('pray'), onclick: () => { tab = 'pray'; render(); } },
      '🕌 ', h('b', {}, nm), ' ', h('small', {}, time + (nx.tomorrow ? ' +' : '')));
  } catch { return null; }
}
// ---------- auto day/night theme (Telegram-like) ----------
const _GLOBE_SVG = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.7 3.9 5.7 3.9 9S14.6 18.3 12 21c-2.6-2.7-3.9-5.7-3.9-9S9.4 5.7 12 3z"/></svg>';
const LANG_NAMES = { en: 'English', fa: 'فارسی', ar: 'العربية' };
const LANG_ORDER = ['fa', 'en', 'ar'];
function langBtn() {
  const cur = D.s.lang;
  return h('button', {
    class: 'lang-pill', title: t('language'), 'aria-label': t('language'), 'aria-haspopup': 'dialog',
    onclick: async () => {
      const choice = await modal(t('language'), close => {
        const list = h('div', {class:'language-picker', role:'group', 'aria-label':t('language')},
          LANG_ORDER.map(code => h('button', {
            type:'button', class:'language-choice' + (code === D.s.lang ? ' on' : ''),
            lang:code, 'aria-pressed':String(code === D.s.lang), onclick:() => close(code)
          }, h('span',{class:'language-code',dir:'ltr'},code.toUpperCase()), h('span',{class:'language-name'},LANG_NAMES[code]), h('span',{class:'language-check','aria-hidden':'true'},code === D.s.lang ? '✓' : ''))));
        setTimeout(() => list.querySelector('.language-choice.on')?.focus(), 0);
        return list;
      }, [[t('cancel'), null]]);
      if (!choice || !LANG_ORDER.includes(choice) || choice === D.s.lang) return;
      D.s.lang = choice;
      save(); render(); toast(LANG_NAMES[choice]);
    }
  }, h('span', { class: 'lp-ic', html: _GLOBE_SVG }), h('span', {}, LANG_NAMES[cur] || cur), h('span', {class:'language-chevron','aria-hidden':'true'}, '⌄'));
}
function mpPillEl() {
  const M = D && D.media && D.media.music, cur = M && M.i >= 0 ? M.list[M.i] : null;
  const nm = cur ? bn(cur) : '';
  return h('button', { id: 'mp-pill', class: 'lang-pill mp-pill', title: t('m_np'), onclick: () => { ctSubTool = null; tab = 'music'; render(); } },
    '♪ ', h('span', {}, nm.length > 22 ? nm.slice(0, 21) + '…' : nm));
}
function sunTimes(date, lat, lon) {
  try {
    const rad = Math.PI / 180, deg = 180 / Math.PI;
    const start = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
    const days = Math.floor((start - Date.UTC(2000, 0, 1)) / 86400000);
    const g = (357.529 + 0.98560028 * days) * rad;
    const q = (280.459 + 0.98564736 * days) % 360;
    const L = (q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * rad;
    const e = (23.439 - 0.00000036 * days) * rad;
    const decl = Math.asin(Math.sin(e) * Math.sin(L));
    const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) * deg;
    let eqt = ((q - ra + 180) % 360 + 360) % 360 - 180;
    const eqtMin = eqt * 4;
    const haCos = Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(decl)) - Math.tan(lat * rad) * Math.tan(decl);
    if (haCos > 1 || haCos < -1) return null;
    const ha = Math.acos(haCos) * deg;
    const noonUTC = 720 - 4 * lon - eqtMin;
    const off = -new Date(start + 12 * 3600e3).getTimezoneOffset();
    const norm = m => ((m % 1440) + 1440) % 1440;
    return { rise: norm(noonUTC - 4 * ha + off), set: norm(noonUTC + 4 * ha + off) };
  } catch { return null; }
}
function autoThemeNow() {
  const A = (D && D.s && D.s.themeAuto) || { from: '07:00', to: '19:00' };
  const n = new Date();
  const m = n.getHours() * 60 + n.getMinutes();
  let day = null;
  const loc = D && D.weather && D.weather.loc;
  if (A.useLoc && loc && typeof loc.lat === 'number' && typeof loc.lon === 'number') {
    const st = sunTimes(n, loc.lat, loc.lon);
    if (st) day = st.rise <= st.set ? (m >= st.rise && m < st.set) : (m >= st.rise || m < st.set);
  }
  if (day == null) {
    const p = s => { const x = String(s || '').split(':'); return (Number(x[0]) || 0) * 60 + (Number(x[1]) || 0); };
    const f = p(A.from), t0 = p(A.to);
    day = f <= t0 ? (m >= f && m < t0) : (m >= f || m < t0);
  }
  return day ? 'light' : 'dark';
}
const effThemeOf = () => D.s.theme === 'auto' ? autoThemeNow() : (D.s.theme === 'system' ? (mq.matches ? 'dark' : 'light') : D.s.theme);
let _hlTimer = null;
function renderHardLock(root) {
  const rtl = D.s.lang !== 'en';
  root.lang = D.s.lang; root.dir = rtl ? 'rtl' : 'ltr'; root.dataset.t = effThemeOf();
  applyLook();
  const btn = h('button', { class: 'pr' }, t('hardlock_retry'));
  let busy = false;
  btn.onclick = async () => {
    if (busy) return;
    busy = true; btn.disabled = true; btn.textContent = '…';
    try { const s = await api.licenseStatus(true); if (s) LIC = { ...LIC, ...s }; } catch {}
    busy = false; render();
  };
  $('#app').replaceChildren(h('div', { class: 'hardlock' }, h('div', { class: 'hardlock-card' },
    h('div', { class: 'hl-ic' }, '🔒'),
    h('h2', {}, t('hardlock_t')),
    h('p', {}, t('hardlock_d')),
    btn
  )));
  const hlMe = MP.music.el;
  if (hlMe && !hlMe.isConnected) { try { hlMe.style.display = 'none'; document.body.appendChild(hlMe); } catch {} }
  localizeTree($('#app'));
  clearTimeout(_hlTimer);
  _hlTimer = setTimeout(async () => {
    if (!isHardLocked()) return;
    try { const s = await api.licenseStatus(true); if (s) LIC = { ...LIC, ...s }; } catch {}
    if (isHardLocked()) render();
  }, 20000);
}
function render() {
  if (tab !== 'home') homeExpanded = null;
  if (IS_ANDROID && tab === 'downloads' && typeof api.openDownloads === 'function') {
    const allowed = isLicensed(); tab = 'tools'; _lastTab = 'tools'; render();
    if (allowed) api.openDownloads(); else showLicenseModal(t('tools_locked_desc'));
    return;
  }
  if (tab !== _lastTab) {
    if (_lastTab) {
      if (NAV_HIST[NAV_HIST.length - 1] !== _lastTab) NAV_HIST.push(_lastTab);
      if (NAV_HIST.length > 30) NAV_HIST.shift();
    }
    _lastTab = tab;
  }
  const activeCustomTab = (D.customTabs || []).find(x => x.id === tab);
  if (((TOOL_KEYS.has(tab) && !FREE_TOOL_KEYS.has(tab)) || (activeCustomTab && !isLicensed())) && !isLicensed()) tab = TOOL_KEYS.has(tab) ? 'tools' : 'home';
  if (IS_ANDROID && MP.video.native && activeToolKey() !== 'video') {
    if (document.documentElement.classList.contains('native-video-fullscreen')) { document.documentElement.classList.remove('native-video-fullscreen'); api.inlineVideoFullscreen(false); }
  }
  if (tab !== 'music' && !(activeCustomTab && ctSubTool && ctSubTool.tool === 'music') && FXSTOP) { try { FXSTOP(); } catch {} FXSTOP = null; }
  if (tab !== 'weather' && !(activeCustomTab && ctSubTool && ctSubTool.tool === 'weather') && WX_FXSTOP) { try { WX_FXSTOP(); } catch {} WX_FXSTOP = null; }
  if (!EXTRA_TOOL_KEYS.has(tab) && !(activeCustomTab && ctSubTool && EXTRA_TOOL_KEYS.has(ctSubTool.tool)) && window.ESMAIRO_TOOLS) window.ESMAIRO_TOOLS.clearCleanup();
  if (!OFFICE_KEYS.has(tab) && !(activeCustomTab && ctSubTool && OFFICE_KEYS.has(ctSubTool.tool)) && window.ESMAIRO_OFFICE) window.ESMAIRO_OFFICE.clearCleanup();
  if (tab !== 'eslink' && !(activeCustomTab && ctSubTool && ctSubTool.tool === 'eslink') && window.ESMAIRO_LINK) window.ESMAIRO_LINK.clearCleanup();
  const vs = MP.video.el, was = vs && !vs.paused && !vs.ended;
  closeMenu(); document.body.classList.remove('mob-nav-open'); const rtl = D.s.lang !== 'en', root = document.documentElement;
  if (isHardLocked()) { renderHardLock(root); return; }
  if (MP.music.el && MP.music.el.isConnected && $('#app').contains(MP.music.el)) document.body.appendChild(MP.music.el);
  const oldMain = $('#app main');
  const oldViewKey = oldMain && oldMain.dataset.viewKey;
  const oldScroll = oldMain ? oldMain.scrollTop : 0;
  const effTheme = effThemeOf();
  root.lang = D.s.lang; root.dir = rtl ? 'rtl' : 'ltr'; root.dataset.t = effTheme; applyLook(); applyEco();
  if (api && typeof api.syncTheme === 'function') {
    try {
      const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || (effTheme === 'dark' ? '#070b14' : '#f1f5f9');
      api.syncTheme(effTheme === 'dark', bg);
    } catch {}
  }
  syncToolWorkspace();
  const inSubTool = TOOL_KEYS.has(tab);
  const standaloneTool = IS_ANDROID && window.__esmairoShortcutRoot === tab && inSubTool;
  const standaloneComms = standaloneTool && ['esphone','essms'].includes(tab);
  root.classList.toggle('comms-standalone', standaloneComms);
  const backBar = inSubTool && !standaloneTool ? h('div', { class: 'tool-back-bar' },
    h('button', { onclick: () => { if (window.__esmairoHandleBack() === 'shortcut_exit' && api.exitCommsShortcut) api.exitCommsShortcut(); } }, h('span', { class:'back-arrow back-chevron', 'aria-hidden':'true' }), t('tools_back')),
    h('b', {}, t(tab === 'video' || tab === 'music' ? 'player' : tab)),
    IS_ANDROID && api.pinToolShortcut ? h('button', {class:'tool-add-shortcut', type:'button', onclick:()=>pinToolShortcut(tab)}, h('span',{'aria-hidden':'true'},'＋'), D.s.lang === 'fa' ? 'افزودن میان‌بر' : D.s.lang === 'ar' ? 'إضافة اختصار' : 'Add shortcut') : null,
    toolFullscreenButton()
  ) : null;
  const secDescKey = tab === 'weather' ? 'sec_desc_weather' : tab === 'video' ? 'sec_desc_video' : tab === 'music' ? 'sec_desc_music' : null;
  const content = tab === 'home' ? home()
    : tab === 'library' ? libraryView()
    : tab === 'tools' ? toolsView()
    : tab === 'settings' ? settings()
    : tab === 'monitor' ? h('div', { class: 'mgrid', id: 'mtab' })
    : (tab === 'video' || tab === 'music') ? mediaView(tab)
    : tab === 'browser' ? brView()
    : tab === 'explorer' ? explorerView()
    : tab === 'mail' ? mailView()
    : tab === 'downloads' ? dmView()
    : tab === 'weather' ? weatherView()
    : tab === 'look' ? lookView()
    : tab === 'eslink' ? (window.ESMAIRO_LINK ? window.ESMAIRO_LINK.render(toolCtx()) : h('div', { class: 'empty' }, '—'))
    : tab === 'esphone' ? (window.ESMAIRO_COMMS ? window.ESMAIRO_COMMS.renderPhone(toolCtx()) : h('div', { class: 'empty' }, '—'))
    : tab === 'essms' ? (window.ESMAIRO_COMMS ? window.ESMAIRO_COMMS.renderSms(toolCtx()) : h('div', { class: 'empty' }, '—'))
    : (window.ESMAIRO_OFFICE && OFFICE_KEYS.has(tab)) ? window.ESMAIRO_OFFICE.renderApp(tab, toolCtx())
    : (window.ESMAIRO_TOOLS && EXTRA_TOOL_KEYS.has(tab)) ? window.ESMAIRO_TOOLS.renderTool(tab, toolCtx())
    : activeCustomTab ? customTabView(activeCustomTab)
    : home();
  const activeNav = inSubTool ? 'tools' : tab;
  const activeIsBr = tab === 'browser' || (activeCustomTab && ctSubTool && ctSubTool.ctId === activeCustomTab.id && ctSubTool.tool === 'browser');
  const activeIsWx = tab === 'weather' || (activeCustomTab && ctSubTool && ctSubTool.ctId === activeCustomTab.id && ctSubTool.tool === 'weather');
  const viewKey = tab + '|' + activeToolKey();
  const previousMain = $('#app main');
  const previousNav = $('#app nav');
  const mainScroll = previousMain && oldViewKey === viewKey ? oldScroll : 0;
  const navScroll = previousNav ? previousNav.scrollLeft : 0;
  const main = h('main', { class: activeIsBr ? 'br' : '', 'data-view-key': viewKey }, backBar, (secDescKey && !activeIsBr) ? h('p', { class: 'sec-desc' }, t(secDescKey)) : null, content);
  const orderedIds = getOrderedNavIds();
  const isHorizNav = (D.look.layout.nav === 'bottom' || D.look.layout.nav === 'top');
  const navEl = h('nav', { class: (!isHorizNav && !D.s.sb) ? 'mini' : '' });
  const navBtn = (id, ic, label, lockedFlag, extraMenu, ctObj) => {
    const idx = orderedIds.indexOf(id);
    const el = h('div', {
      role: 'button',
      tabindex: 0,
      'data-nid': id,
      class: 'nav-item' + (activeNav === id ? ' on' : ''),
      title: label,
      onpointerdown: e => startNavPointerDrag(e, id, el, navEl),
      oncontextmenu: e => {
        e.preventDefault();
        const items = [];
        if (idx > 0) items.push(['↑ ' + t('ct_move_up'), () => moveNavTab(id, -1)]);
        if (idx < orderedIds.length - 1) items.push(['↓ ' + t('ct_move_down'), () => moveNavTab(id, 1)]);
        if (extraMenu) items.push(...extraMenu);
        if (items.length) popMenu(e, items);
      },
      onclick: () => {
        if (_navDragState && Date.now() - _navDragState.ignoreClickAt < 250) return;
        ctSubTool = null; tab = id; q = ''; render();
      }
    },
      D.s.sb ? h('span', { class: 'nav-grip', title: 'Drag to reorder' }, '⋮⋮') : null,
      uiEl(ic, 'nav-ic'),
      h('span', { class: 'l' }, label),
      lockedFlag ? h('span', { class: 'nav-lock' }, uiEl('lock')) : null,
      D.s.sb ? h('span', { class: 'nav-mv-grp' },
        idx > 0 ? h('button', { class: 'nav-mv-btn', title: t('ct_move_up'), onclick: e => { e.stopPropagation(); moveNavTab(id, -1); } }, '▲') : null,
        idx < orderedIds.length - 1 ? h('button', { class: 'nav-mv-btn', title: t('ct_move_down'), onclick: e => { e.stopPropagation(); moveNavTab(id, 1); } }, '▼') : null
      ) : null
    );
    // Show custom tab's attached tools right beneath it in the sidebar!
    if (ctObj && D.s.sb && Array.isArray(ctObj.toolKeys) && ctObj.toolKeys.length && activeNav === id) {
      return h('div', { class: 'nav-group' }, el,
        h('div', { class: 'nav-subtools' }, ctObj.toolKeys.filter(tk => TOOL_KEYS.has(tk)).map(tk => {
          const meta = TOOLS_ITEMS.find(x => x[0] === tk);
          return h('button', {
            class: 'nav-sub-btn' + (ctSubTool && ctSubTool.ctId === ctObj.id && ctSubTool.tool === tk ? ' on' : ''),
            onclick: e => { e.stopPropagation(); tab = ctObj.id; ctSubTool = { ctId: ctObj.id, tool: tk }; render(); }
          }, uiEl(meta ? meta[1] : 'tools', 'nav-ic'), h('span', {}, t(tk)));
        }))
      );
    }
    return el;
  };
  const navEls = orderedIds.map(id => {
    const bi = TABS.find(x => x[0] === id);
    if (bi) return navBtn(bi[0], bi[1], t(bi[0]), bi[0] === 'tools' && !isLicensed(), null, null);
    const ct = (D.customTabs || []).find(x => x.id === id);
    if (ct) return navBtn(ct.id, ct.icon || 'folderSm', ct.name, false, [
      [t('ct_edit'), () => createCustomTabModal(ct)],
      [t('ct_del'), async () => { if (await yes(t('ct_del_q'))) { D.customTabs = D.customTabs.filter(x => x.id !== ct.id); if (Array.isArray(D.s.navOrder)) D.s.navOrder = D.s.navOrder.filter(x => x !== ct.id); if (tab === ct.id) tab = 'home'; save(); render(); } }]
    ], ct);
    return null;
  }).filter(Boolean);
  const addTabBtn = h('button', {
    class: 'nav-add-tab' + (!isLicensed() ? ' locked' : ''),
    title: isLicensed() ? t('ct_add') : t('ct_pro_only'),
    onclick: () => createCustomTabModal()
  }, uiEl('plus', 'nav-ic'), h('span', { class: 'l' }, t('ct_add')), !isLicensed() ? h('span', { class: 'nav-lock' }, uiEl('lock')) : null);
  navEl.append(
    h('button', { class: 'nav-tgl', onclick: () => { D.s.sb = !D.s.sb; save(); render(); } }, uiEl('menu')),
    ...navEls,
    h('div', { class: 'nav-sep' }),
    addTabBtn
  );
  const mobBackdrop = h('div', { class: 'mob-nav-backdrop', onclick: () => document.body.classList.remove('mob-nav-open') });
  $('#app').replaceChildren(...(standaloneComms ? [main] : [
    h('header', {},
      h('button', { class: 'mob-menu-btn', 'aria-label': 'Menu', onclick: () => document.body.classList.toggle('mob-nav-open') }, uiEl('menu')),
      IS_ANDROID ? null : h('div', { class: 'logo', html: LOGO + '<b>ESMAIRO Hub</b>' }),
      h('button', { class: 'lic-pill ' + (isLicensed() ? 'pro' : 'free'), onclick: () => { if (!isLicensed()) showLicenseModal(t('tools_locked_desc')); else { tab = 'settings'; render(); } } }, uiEl(isLicensed() ? 'check' : 'lock'), ' ', isLicensed() ? (LIC.licensed ? t('cmp_pro') : t('cmp_trial') + ' · ' + locDigits(trialDaysLeft()) + 'd') : `${t('cmp_free')} · ${userAddedCount()}/${freeMaxApps()}`),
      h('div', { class: 'sp' }),
      wxHeaderPill(),
      prayHeaderPill(),
      h('div', { id: 'chips', class: 'chips', onclick: () => { monOpen = !monOpen; render(); } }),
      h('div', { id: 'clk', class: 'clk', onclick: clockDlg }), langBtn(),
      (MP.music.el && !MP.music.el.paused && tab !== 'music') ? mpPillEl() : null,
      monOpen ? h('div', { id: 'mpanel', class: 'mpanel' }) : null),
    h('div', { id: 'mob-vitals', class: 'mob-vitals', onclick: () => { tab = (tab === 'monitor' ? 'home' : 'monitor'); render(); } }),
    mobBackdrop,
    navEl, main,
    (IS_ANDROID && LAUNCHER_INFO.isDefault && D.s.gestures !== 0) ? h('div', { class: 'mob-gest-bar' }) : null
  ].filter(Boolean)));
  main.scrollTop = mainScroll;
  navEl.scrollLeft = navScroll;
  if (vs) { if (activeToolKey() !== 'video') { if (!vs.paused) vs.pause(); } else if (was && vs.paused) vs.play().catch(() => {}); }
  const mEl0 = MP.music.el;
  if (mEl0 && !mEl0.isConnected) { try { mEl0.style.display = 'none'; document.body.appendChild(mEl0); } catch {} }
  tickClock(); paintMon();
  localizeTree($('#app'));
  if (activeIsBr) { if (!BR.init) { BR.init = 1; initBr(); } paintBr(); } placeBrowser();
  if (activeIsWx) wxEnter();
  if (IS_ANDROID && MP.video.native) requestAnimationFrame(positionInlineVideo);
}

function positionInlineVideo() {
  if (!IS_ANDROID || !api.inlineVideoPosition || !MP.video.native) return;
  const el = activeToolKey() === 'video' ? document.querySelector('#vw .native-video-surface') : null;
  const r = el && el.getBoundingClientRect();
  api.inlineVideoPosition(r ? r.left : 0, r ? r.top : 0, r ? r.width : 0, r ? r.height : 0, window.devicePixelRatio || 1, Boolean(r));
}
window.__esmairoPositionInlineVideo = positionInlineVideo;
window.__esmairoInlineVideoTouch = () => { const el = document.getElementById('vw'); if (el && document.documentElement.classList.contains('native-video-fullscreen')) el.dispatchEvent(new Event('touchstart')); };
window.__esmairoInlineVideoState = state => {
  const s = MP.video; if (!s.native || !state) return;
  const wasPlaying = s.nativePlaying;
  s.nativeTime = Math.max(0, Number(state.time) || 0); s.duration = Math.max(0, Number(state.duration) || 0); s.nativePlaying = !!state.playing;
  const now = Date.now();
  if ((wasPlaying && !s.nativePlaying) || (s.nativePlaying && now - (s.ts || 0) >= 15000)) { s.ts = now; savePos('video', wasPlaying && !s.nativePlaying); }
  if (activeToolKey() === 'video') updUI('video');
};
window.__esmairoInlineVideoEnded = () => {
  const m = D.media.video, s = MP.video;
  if (!s.native) return;
  if (m.i >= 0 && m.list[m.i]) { delete D.media.pos[posKey('video', m.list[m.i])]; save(); }
  if (s.rep === 'one') playIdx('video', m.i);
  else if (D.s.autoNext !== false || s.rep === 'all') mediaQueueStep('video', 1, s.rep === 'all');
};
addEventListener('resize', positionInlineVideo);
document.addEventListener('scroll', positionInlineVideo, true);

// Apply scheduled transitions without rebuilding the active view.
function refreshScheduledTheme() {
  if (!D || !D.s || D.s.theme !== 'auto') return;
  const root = document.documentElement, next = effThemeOf();
  if (root.dataset.t !== next) {
    root.dataset.t = next; applyLook();
    try { api.syncTheme(next === 'dark', getComputedStyle(root).getPropertyValue('--bg').trim()); } catch {}
  }
}
setInterval(() => { if (!document.hidden) refreshScheduledTheme(); }, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshScheduledTheme(); else if (IS_ANDROID && MP.video.native && api.inlineVideoCommand) api.inlineVideoCommand('pause', 0); });
// ---------- start ----------
mq.onchange = () => render();
boot = await api.boot();
if (IS_ANDROID && typeof api.checkPowerRoot === 'function') { try { api.checkPowerRoot(); } catch {} }
if (boot && boot.license) LIC = { ...boot.license, maxFreeApps: boot.maxFreeApps || 5, maxFreeGroups: boot.maxFreeGroups || 1 };
if (boot && boot.appVersion) APP_VER = boot.appVersion;
if (boot && boot.branding) BRANDING = { ...DEFAULT_BRANDING, ...boot.branding };
if (boot && boot.pricing) PRICING = { ...DEFAULT_PRICING, ...boot.pricing };
async function refreshPublicMeta() {
  try {
    const res = await api.json(LICENSE_META_URL), meta = res && res.data;
    if (!meta || !meta.ok) return;
    if (meta.poweredBy && typeof meta.poweredBy === 'object') BRANDING = { ...DEFAULT_BRANDING, ...meta.poweredBy };
    if (meta.pricing && typeof meta.pricing === 'object') PRICING = { ...DEFAULT_PRICING, ...meta.pricing };
    if (tab === 'settings') render();
  } catch {}
}
refreshPublicMeta();
api.onLicenseChanged(s => { if (s) { LIC = s; if (!isLicensed() && ((TOOL_KEYS.has(tab) && !FREE_TOOL_KEYS.has(tab)) || tab.startsWith('ct:'))) tab = 'tools'; render(); } });
window.__esmairoHandleBack = () => {
  try {
    if (document.documentElement.classList.contains('native-video-fullscreen')) { toggleFsEl('vw'); return 'handled'; }
    if (document.fullscreenElement) { document.exitFullscreen().catch(() => {}); return 'handled'; }
    const cm = document.querySelector('.cm'); if (cm) { closeMenu(); return 'handled'; }
    const ov = document.querySelector('.ov');
    if (ov) {
      const cancelBtn = ov.querySelector('[data-cancel], .ov-close, button.x');
      if (ov._close) ov._close(null); else if (cancelBtn) cancelBtn.click(); else ov.remove();
      return 'handled';
    }
    if (homeExpanded && tab === 'home') { homeExpanded = null; render(); return 'handled'; }
    if (document.body.classList.contains('mob-nav-open')) { document.body.classList.remove('mob-nav-open'); return 'handled'; }
    if (monOpen) { monOpen = false; render(); return 'handled'; }
    const inner = document.querySelector('main .cm-wrap');
    if (inner && inner._handleBack && inner._handleBack()) return 'handled';
    if ((OFFICE_KEYS.has(tab) || (ctSubTool && OFFICE_KEYS.has(ctSubTool.tool))) && window.ESMAIRO_OFFICE && window.ESMAIRO_OFFICE.handleBack()) return 'handled';
    if (ctSubTool) { ctSubTool = null; render(); return 'handled'; }
    if (window.__esmairoShortcutRoot === tab && TOOL_KEYS.has(tab)) { window.__esmairoShortcutRoot = null; return 'shortcut_exit'; }
    while (NAV_HIST.length) {
      const prev = NAV_HIST.pop();
      if (prev && prev !== tab) { tab = prev; _lastTab = prev; render(); return 'handled'; }
    }
    if (TOOL_KEYS.has(tab)) { tab = 'tools'; q = ''; _lastTab = tab; render(); return 'handled'; }
    if (tab !== 'home') { tab = 'home'; _lastTab = 'home'; render(); return 'handled'; }
    if (IS_ANDROID && LAUNCHER_INFO.isDefault) return 'handled';
    const now = Date.now();
    if (now - _backExitTs < 2000) return 'exit';
    _backExitTs = now;
    toast(t('exit_back_hint'));
    return 'handled';
  } catch { return 'exit'; }
};
window.__esmairoGoHome = () => {
  try {
    if (TOOL_KEYS.has(tab)) {
      if (window.ESMAIRO_TOOLS) window.ESMAIRO_TOOLS.clearCleanup();
      if (window.ESMAIRO_OFFICE) window.ESMAIRO_OFFICE.clearCleanup();
      if (window.ESMAIRO_LINK) window.ESMAIRO_LINK.clearCleanup();
    }
    closeMenu(); document.body.classList.remove('mob-nav-open'); monOpen = false; ctSubTool = null;
    document.querySelectorAll('.ov').forEach(x => x.remove());
    if (tab !== 'home') { tab = 'home'; _lastTab = 'home'; render(); }
  } catch {}
};
window.__esmairoOpenTab = (t0) => {
  try {
    const k = String(t0 || '');
    if (!k || !(k === 'home' || k === 'library' || k === 'tools' || k === 'settings' || k === 'monitor' || k === 'look' || TOOL_KEYS.has(k))) return;
    if (TOOL_KEYS.has(tab) && tab !== k) {
      if (window.ESMAIRO_TOOLS) window.ESMAIRO_TOOLS.clearCleanup();
      if (window.ESMAIRO_OFFICE) window.ESMAIRO_OFFICE.clearCleanup();
      if (window.ESMAIRO_LINK) window.ESMAIRO_LINK.clearCleanup();
    }
    closeMenu(); document.body.classList.remove('mob-nav-open'); monOpen = false; ctSubTool = null;
    if (tab !== k) { tab = k; render(); }
  } catch {}
};
// An external dial or SMS intent is user-initiated; it only prefills fields,
// never places a call or sends a message without an explicit action.
let commsIntentReady = false;
window.__esmairoConsumeShortcut = async () => {
  if (!commsIntentReady || !IS_ANDROID || typeof api.takeShortcutTab !== 'function') return;
  try { const target = await api.takeShortcutTab(); if (target) { const same = tab === target; window.__esmairoOpenTab(target); if (same) render(); } } catch {}
};
window.__esmairoConsumeCommsIntent = async () => {
  if (!commsIntentReady || !IS_ANDROID || typeof api.takeCommsIntent !== 'function') return;
  try {
    const data = await api.takeCommsIntent();
    if (!data || !['esphone','essms'].includes(data.tool)) return;
    const draft = document.querySelector('.cm-sms textarea, .cm-sms .cm-composer input');
    if (draft && draft.value.trim()) {
      const warning = D.s.lang === 'fa' ? 'پیام نوشته‌شده هنوز ارسال نشده است. با باز کردن درخواست جدید، متن فعلی پاک می‌شود. ادامه می‌دهید؟' : D.s.lang === 'ar' ? 'لديك رسالة غير مرسلة. فتح الطلب الجديد سيمسحها. هل تريد المتابعة؟' : 'You have an unsent message. Opening this request will discard it. Continue?';
      if (!window.confirm(warning)) return;
    }
    window.__esmairoCommsDraft = {tool:data.tool, number:String(data.number || '').slice(0,128), body:String(data.body || '').slice(0,10000)};
    window.__esmairoOpenTab(data.tool);
    if (tab === data.tool && window.__esmairoCommsDraft) render();
  } catch {}
};
api.onBrandingChanged(b => { if (b) { BRANDING = { ...DEFAULT_BRANDING, ...b }; if (tab === 'settings') render(); } });
api.onPricingChanged(p => { if (p) PRICING = { ...DEFAULT_PRICING, ...p }; });
api.onMediaKey(act => {
  if (activeToolKey() === 'browser') return;
  const ak = activeMediaKey(); if (!ak) return;
  if (act === 'next') mediaStep(ak, 1);
  else if (act === 'prev') mediaStep(ak, -1);
  else if (act === 'playpause' && MP[ak].el) {
    const el = MP[ak].el;
    if (el.paused) el.play().catch(() => {}); else el.pause();
  }
});
const saved = await api.load(); applyLoaded(saved || {});
if (!saved) save();
try {
  const qp = new URLSearchParams(location.search);
  const startTab = qp.get('tab') || (location.hash.match(/tab=([a-z0-9_:-]+)/i) || [])[1] || '';
  if (IS_ANDROID && qp.get('shortcut') === '1' && TOOL_KEYS.has(startTab)) window.__esmairoShortcutRoot = startTab;
  if (startTab && (['home', 'library', 'tools', 'settings', 'monitor', 'look'].includes(startTab) || TOOL_KEYS.has(startTab))) tab = startTab;
} catch {}
api.prefs(D.s); api.monCfg(D.s.interval * 1000, D.s.sensors); api.adblock(D.b.adblock);
api.monStatic().then(i => { monInfo = i || {}; paintMon(); });
api.onMon(m => { mon = m; if (m && m.batt && m.batt.pct != null) BATT.low = m.batt.pct <= 20 && !m.batt.charging; paintMon(); });
if (IS_ANDROID && typeof api.setFullscreenMode === 'function') {
  document.addEventListener('fullscreenchange', () => {
    const fsOn = !!document.fullscreenElement;
    const isVid = activeToolKey() === 'video' || !!(document.fullscreenElement && document.fullscreenElement.querySelector && document.fullscreenElement.querySelector('video'));
    api.setFullscreenMode(fsOn, fsOn && isVid);
  });
}
if (IS_ANDROID && typeof api.monLive === 'function') {
  const fetchAndroidMonOnce = async () => {
    try { const m = await api.monLive(); if (m) { mon = m; if (m.batt && m.batt.pct != null) BATT.low = m.batt.pct <= 20 && !m.batt.charging; paintMon(); } } catch {}
  };
  fetchAndroidMonOnce();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) fetchAndroidMonOnce(); });
  // Single-source telemetry: HubWebActivity pushes full stats every 8s while foreground (zero double polling!).
}
if (IS_ANDROID) {
  let _gsX = 0, _gsY = 0, _gsT = 0, _gsOk = false;
  document.addEventListener('touchstart', e => {
    if (D.s.gestures === 0 || !e.touches || e.touches.length !== 1) { _gsOk = false; return; }
    const tg = e.target;
    if (tg && tg.closest && tg.closest('.cm-dial-shell,input[type=range],.vw,canvas,.brw,.sl-present,nav,.lnk-screen-wrap')) { _gsOk = false; return; }
    _gsX = e.touches[0].clientX; _gsY = e.touches[0].clientY; _gsT = Date.now(); _gsOk = true;
  }, { passive: true });
  document.addEventListener('touchend', e => {
    if (!_gsOk || D.s.gestures === 0 || !e.changedTouches || !e.changedTouches.length) return;
    _gsOk = false;
    if (Date.now() - _gsT > 650) return;
    const dx = e.changedTouches[0].clientX - _gsX;
    const dy = e.changedTouches[0].clientY - _gsY;
    const W = window.innerWidth, H = window.innerHeight;
    if (_gsY > H - 76 && dy < -56 && Math.abs(dx) < 52) {
      // A list scroll inside Phone/SMS must never be interpreted as launcher Home.
      // The OS Home gesture remains under Android's control.
      if (['esphone', 'essms'].includes(activeToolKey())) return;
      if (tab !== 'home') { tab = 'home'; render(); }
      else { tab = 'tools'; render(); }
      return;
    }
    if ((_gsX < 24 && dx > 52 || _gsX > W - 24 && dx < -52) && Math.abs(dy) < 48) {
      if (window.__esmairoHandleBack) {
        const r = window.__esmairoHandleBack();
        if (r === 'shortcut_exit' && api.exitCommsShortcut) api.exitCommsShortcut();
        else if (r === 'exit' && tab !== 'home') { tab = 'home'; render(); }
      }
      return;
    }
    const mainEl = document.querySelector('main');
    if (_gsY < 160 && dy > 78 && Math.abs(dx) < 52 && (!mainEl || mainEl.scrollTop <= 2)) {
      if (api && api.expandShade) api.expandShade();
    }
  }, { passive: true });
}
refreshLauncherInfo();
setInterval(() => { if (!document.hidden) tickClock(); }, 1000);
if (IS_ANDROID) {
  let lastLicenseOnlineAttempt = 0, licenseChecking = false;
  setInterval(async () => {
    if (document.hidden || licenseChecking) return;
    try {
      let next = await api.licenseStatus(false);
      if (!next) return;
      const interval = next.licensed ? 3600000 : 15 * 60000;
      if (next.keyMasked && Date.now() - lastLicenseOnlineAttempt >= interval) {
        licenseChecking = true; lastLicenseOnlineAttempt = Date.now();
        try { next = await api.licenseStatus(true) || next; } finally { licenseChecking = false; }
      }
      if (!!next.licensed !== !!LIC.licensed || !!next.hardLock !== !!LIC.hardLock || next.keyMasked !== LIC.keyMasked) {
        LIC = { ...LIC, ...next };
        if (!isLicensed() && ((TOOL_KEYS.has(tab) && !FREE_TOOL_KEYS.has(tab)) || tab.startsWith('ct:'))) tab = 'tools';
        render();
      }
    } catch { licenseChecking = false; }
  }, 60000);
}

if (!IS_ANDROID && window.ESMAIRO_ALARMS) window.ESMAIRO_ALARMS.startDaemon(showAlarmAlert);
let _lastFocusSync = 0;
addEventListener('focus', async () => {
  if (Date.now() - _lastFocusSync < 60000) return;
  _lastFocusSync = Date.now();
  boot = await api.boot();
  if (boot && boot.license) LIC = { ...boot.license, maxFreeApps: boot.maxFreeApps || 5, maxFreeGroups: boot.maxFreeGroups || 1 };
  if (boot && boot.branding) BRANDING = { ...DEFAULT_BRANDING, ...boot.branding };
  api.brandingRefresh().catch(() => {});
  refreshPublicMeta();
});
render(); applyEco(); api.appReady();
commsIntentReady = true; window.__esmairoConsumeShortcut(); window.__esmairoConsumeCommsIntent();
if (window.ESMAIRO_WP) window.ESMAIRO_WP.start({ h, D, save, api, isAndroid: IS_ANDROID, toast, render });
api.boot().then(b => {
  if (!b) return;
  const changed = (b.license && !!b.license.licensed !== !!LIC.licensed) || (b.appVersion && b.appVersion !== APP_VER);
  boot = b;
  if (b.license) LIC = { ...b.license, maxFreeApps: b.maxFreeApps || 5, maxFreeGroups: b.maxFreeGroups || 1 };
  if (b.appVersion) APP_VER = b.appVersion;
  if (changed) render();
}).catch(() => {});
})();
