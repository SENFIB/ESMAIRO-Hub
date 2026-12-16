# ESMAIRO Hub — راهنمای راه‌اندازی سرور لایسنس (Cloudflare Worker v2.0)

این Worker بک‌اند واقعی و امن پنل مدیریت **ESMAIRO Hub** است و روی **Cloudflare KV** اجرا می‌شود:

- **بخش عمومی** — بررسی لایسنس اپلیکیشن ویندوز و اندروید از طریق `/check?key=...` (کاملاً سازگار با نسخهٔ فعلی اپلیکیشن)
- **بخش مدیریت امن** — ورود مبتنی بر **نشست (Session) سمت سرور + توکن CSRF + محافظت در برابر حدس‌زدن رمز (Rate Limit / Lockout)**، مدیریت کامل لایسنس‌ها، داشبورد آماری واقعی، لاگ رویدادهای مدیریتی (Audit Log)، تنظیمات زنده، خروجی CSV/JSON امن و مدیریت نشست‌های فعال

## مراحل راه‌اندازی

### ۱) ایجاد KV namespace
1. وارد [Cloudflare Dashboard](https://dash.cloudflare.com) شوید → **Workers & Pages** → **KV**.
2. روی **Create namespace** بزنید و نام آن را `LICENSES` بگذارید.

### ۲) اتصال خودکار به GitHub (پیشنهادی — بدون کپی دستی)
از این پس با هر تغییری که روی شاخهٔ `main` در مسیر `license-worker/` ثبت شود، Worker به‌صورت خودکار روی Cloudflare دیپلوی می‌شود:

**روش ۱ — مستقیم از Cloudflare Workers Builds (ساده‌تر):**
1. در Cloudflare Dashboard وارد **Workers & Pages → `esmairo-hub-license` → Settings → Builds** شوید و **Connect** (اتصال به Git) را بزنید.
2. مخزن `SENFIB/ESMAIRO-Hub`، شاخهٔ `main` و **Root directory** را روی `license-worker` بگذارید.
3. **Build command** را خالی بگذارید و **Deploy command** را روی `node deploy.mjs` قرار دهید.
4. یک بار در **Build variables** متغیر `LICENSES_KV_ID` را برابر با شناسهٔ ۳۲ کاراکتری KV namespace (`esmairo-hub-licenses`) قرار دهید تا اتصال KV هیچ‌وقت پاک نشود.
5. **Save and Deploy** را بزنید.

**روش ۲ — از طریق GitHub Actions (`.github/workflows/deploy-worker.yml`):**
در **GitHub → Settings → Secrets and variables → Actions** این سه Secret را اضافه کنید:
- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`
- `LICENSES_KV_ID`

*(یا به‌صورت دستی: تمام محتوای `license-worker/worker.js` را در **Edit code** جایگزین و **Deploy** کنید.)*

### ۳) تنظیم Binding، Secret و Origins
در مسیر **Settings → Variables and Secrets**:
- در بخش **Bindings** یک KV binding با نام دقیق `LICENSES` بسازید و به namespace ایجادشده وصل کنید.
- در بخش **Secrets** یک Secret با نام دقیق `ADMIN_KEY` بسازید و مقدار آن را یک رشتهٔ طولانی و تصادفی (حداقل ۱۶ تا ۳۲ کاراکتر) قرار دهید. **این کلید را هرگز در گیت‌هاب قرار ندهید.**
- برای فعال شدن **سفارش ایمیلی کاربران فارسی (هر ۲۴ ساعت یک‌بار از طریق Resend، بدون افشای ایمیل شما)** این Secrets را هم اضافه کنید:
  - `RESEND_API_KEY` (کلید API از [resend.com](https://resend.com))
  - `ADMIN_NOTIFY_EMAIL` (ایمیل خودتان برای دریافت درخواست‌های خرید — هرگز داخل برنامه نمایش داده نمی‌شود)
  - `RESEND_FROM` (اختیاری؛ پیش‌فرض: `ESMAIRO Hub <onboarding@resend.dev>`)
- برای **تایید خودکار واریز تتر (TRC20) و صدور لحظه‌ای لایسنس پرو** کافی است آدرس عمومی کیف پول `T...` خود را در **تنظیمات پنل ادمین** وارد کنید. (اضافه کردن `TRONGRID_API_KEY` در Secrets اختیاری است و سقف درخواست TronGrid را بالا می‌برد.)
- در بخش **Variables** یک متغیر به نام `ALLOWED_ORIGINS` اضافه کنید و آدرس دامنهٔ پنل مدیریت (مثلاً `https://senfib.github.io`) را در آن بگذارید (چند دامنه را با کاما جدا کنید).

### ۴) تست سلامت Worker
آدرس `https://esmairo-hub-license.pocof5-2302.workers.dev/health` را در مرورگر باز کنید. پاسخ باید شامل `"ok":true` و `"service":"ESMAIRO Hub License"` باشد.

## ویژگی‌های امنیتی نسخهٔ ۲.۱ (بدون کلید دموی داخلی)
- کلید اصلی ادمین (`ADMIN_KEY`) دیگر در مرورگر ذخیره نمی‌شود و روی هر درخواست ارسال نمی‌گردد.
- در زمان ورود (`POST /admin/auth/login`) یک **Session Token** تصادفی ساخته می‌شود و فقط **هش SHA-256** آن همراه با **CSRF Token** در KV ذخیره می‌گردد.
- مقایسهٔ `ADMIN_KEY` و `CSRF Token` به‌صورت **زمان‌ثابت (Constant-time)** با SHA-256 انجام می‌شود.
- پس از ۵ تلاش ناموفق (قابل تنظیم از پنل)، IP به‌مدت ۱۵ دقیقه مسدود می‌شود (`429 Too Many Requests`).
- در زمان خروج یا ابطال نشست، توکن در سمت سرور فوراً باطل می‌شود.
- همهٔ عملیات حساس (ورود، ورود ناموفق، خروج، ساخت، ویرایش، تمدید، تعلیق، رفع تعلیق، نامحدود/محدودسازی، حذف، خروجی و تغییر تنظیمات) در **Audit Log** ثبت می‌شوند (بدون ذخیرهٔ کلید یا رمز).
- تولید کلیدهای لایسنس با `crypto.getRandomValues` انجام می‌شود.
- خروجی CSV در برابر تزریق فرمول (Formula Injection) ایمن‌سازی شده است.
- خطاهای داخلی سرور جزئیات حساس را افشا نمی‌کنند.

## اجرای محلی برای توسعه و پیش‌نمایش
در ریشهٔ مخزن با Node.js نسخهٔ ۲۰ یا بالاتر:

```bash
ADMIN_KEY="یک-کلید-تصادفی-طولانی-محلی" node tools/admin-dev-server.mjs
```

این سرور فایل‌های پنل (`admin/`) و همان `license-worker/worker.js` واقعی را به‌صورت یکجا اجرا می‌کند (اطلاعات آزمایشی در `.cache/admin-dev-kv.json` ذخیره می‌شوند و در Git ثبت نمی‌شوند).
