# ماتریس بررسی ماژول‌ها — نسخه 3.0.11

این ماتریس دامنه آزمون‌های موجود را نشان می‌دهد، نه تأیید تکمیل ماژول. آزمون‌های DOM از jsdom و bridge آزمایشی استفاده می‌کنند. آزمون Electron از WebView واقعی ولی میزبان و bridge آزمایشی استفاده می‌کند. هیچ‌یک جایگزین دستگاه واقعی یا سرویس‌دهنده نیست.

| ماژول | پوشش خودکار موجود | موارد مشخص تأییدنشده |
|---|---|---|
| Dashboard | `tests/workspace-dom.cjs`: مقصدها، زبان و جهت و بخشی از ناوبری | همه دکمه‌ها، پایداری پس از راه‌اندازی مجدد، چیدمان همه اندازه‌ها روی دستگاه |
| Messages | `tests/mobile-dom.cjs`: پیش‌نویس، انتخاب SIM، مجوز و خطا با bridge آزمایشی | ارسال/دریافت واقعی SMS، مجوز و پایداری روی گوشی و اپراتور؛ MMS جدید اصلاً پیاده‌سازی نشده |
| Phone | `tests/mobile-dom.cjs`: جست‌وجو، ناوبری و انتخاب SIM با bridge آزمایشی | تماس واقعی، لاگ تماس، مجوز و بازگشت از پس‌زمینه روی گوشی |
| Browser | `tests/workspace-dom.cjs` و `tests/playback-electron.cjs`: حفظ تب و پخش صوت WebView در میزبان آزمایشی | ویدئوی واقعی وب، چند نشست و Android WebView روی گوشی؛ پوشش کامل دکمه‌ها و خطاهای شبکه |
| Downloads | `tests/download-destination.test.mjs`: مقصد و ازسرگیری در شرایط آزمایش | دانلود واقعی، وقفه شبکه، مجوز و ادامه پس از restart در هر دو سیستم |
| Email | `tests/email-client.test.mjs` و `tests/email-compose-dom.cjs`: حساب، پیش‌نویس و ارسال با سرویس‌دهنده شبیه‌سازی‌شده | ورود OAuth و ارسال/دریافت واقعی Gmail و Microsoft؛ اتصال اندروید |
| Music | `tests/workspace-dom.cjs` و `tests/playback-electron.cjs`: Stop و صف در DOM و صوت واقعی در Electron آزمایشی | صدا و اعلان در Android WebView و پس‌زمینه روی گوشی؛ همه کدک‌ها و نشست‌های سیستم |
| Connect | `tests/link-regression.test.mjs` و `tests/link-host-integration.test.mjs`: قطع/رد اتصال، مقصد برق، توکن میزبان، ابطال و بسته WOL در localhost | ارتباط امن انتهابه‌انتها، اتصال واقعی Windows/Android، Relay، revoke و قطع هم‌زمان روی شبکه واقعی؛ ارسال WOL تا سخت‌افزار |
| Settings و utilities | `tests/workspace-dom.cjs`، `tests/mobile-dom.cjs` و آزمون‌های ابزار منتخب: زبان، جهت و ابزارهای مشخص | همه تنظیمات، پایداری پس از restart، light/dark و RTL/LTR روی همه صفحات و دستگاه‌ها |

نصب و اجرای کوتاه APK و فایل‌های Windows جداگانه در CI بررسی می‌شوند؛ این بررسی‌ها عملکرد داخلی ماژول‌ها، مجوزها، رابط تعاملی یا دستگاه فیزیکی را تأیید نمی‌کنند. بازطراحی ساختاری تمام صفحات هنوز تکمیل نشده است.
