# ESMAIRO Hub

ESMAIRO Hub یک داشبورد و لانچر چندمنظوره است. نسخهٔ اصلی ویندوز با Electron اجرا می‌شود و بخش Android فعلی یک همراه موبایلی سبک بر پایهٔ همان Renderer است؛ امکاناتی که به APIهای مخصوص ویندوز نیاز دارند، در Android در دسترس نیستند.

## نسخهٔ رایگان و Premium

- نسخهٔ Free حداکثر ۵ ورودی شخصی (برنامه یا لینک) می‌پذیرد.
- ابزارهای سیستم، آب‌وهوا، تحلیل، دانلودها، مرورگر و پخش‌کننده‌ها در صفحهٔ «ابزارها» دیده می‌شوند اما قفل‌اند.
- گزینهٔ نمایش آب‌وهوا در سربرگ از ابتدا خاموش است و در تنظیمات قابل انتخاب است.
- نمایش خانه به سه ستون بازی‌ها، علاقه‌مندی‌ها و پوشه‌ها تغییر کرده است؛ فایل/پوشهٔ رهاشده در ستون مربوطه دسته‌بندی می‌شود.
- ظاهر برنامه در تنظیمات قرار دارد و طرح تیرهٔ طلایی، چیدمان واکنش‌گرا و زبان فارسی پیش‌فرض شده است.

**توجه دربارهٔ فروش لایسنس:** سرویس Cloudflare و API تأیید لایسنس هنوز در این مخزن/اطلاعات ارائه‌شده وجود ندارد. قفل فعلی فقط رابط کاربری نسخهٔ Free است و به‌تنهایی حفاظت تجاری/ضد‌دستکاری محسوب نمی‌شود. پیش از فروش Premium باید Worker/endpoint واقعی، اعتبارسنجی امضاشدهٔ لایسنس، انقضا و سیاست آفلاین به برنامه متصل شود. هیچ کلید مدیریتی یا رمز داخل کد قرار نگرفته است.

## ساخت ESMAIRO Hub ویندوز

نیازمندی‌ها: Node.js 20، Python 3 و Pillow.

```bash
npm install
npm run icon
npm run start
npm run dist
```

نصاب NSIS در `dist/ESMAIRO-Hub-Setup-<version>.exe` ساخته می‌شود. GitHub Actions همین خروجی را به‌صورت artifact منتشر می‌کند.

## Android همراه ESMAIRO Hub

این APK از UI موجود استفاده می‌کند، داده‌های ساده را محلی نگه می‌دارد و لینک‌ها را باز می‌کند. فهرست برنامه‌های نصب‌شده، اجرای native اپ‌های ویندوز، سنسورهای سخت‌افزاری، پخش/زیرنویس پیشرفته، دانلودمنیجر و مرورگر داخلی هنوز به APIهای Android منتقل نشده‌اند؛ ابزارهای Premium در این نسخه قفل‌اند.

نیازمندی‌ها: Node.js 20، Java 17 و Android SDK.

```bash
cd apps/hub-mobile
npm install
npm run prepare-web
npx cap add android       # فقط بار اول
npm run android:icons
npx cap sync android
cd android
./gradlew assembleDebug
```

APK توسعه در `apps/hub-mobile/android/app/build/outputs/apk/debug/app-debug.apk` قرار می‌گیرد. برای انتشار عمومی باید APK با کلید انتشار امضا شود.

## اپ جداگانهٔ ESMAIRO Party Admin

این برنامه با ESMAIRO Hub فرق دارد و فقط پوستهٔ صفحهٔ پنل موجود است؛ محتوای پنل را دوباره طراحی نمی‌کند:
`https://senparty.efmfib-1373.workers.dev/admin`

- ویندوز: Electron 31، پنجرهٔ 1280×820، یک نمونه، امنیت فعال و لینک‌های خارجی در مرورگر سیستم. در خطای بارگذاری، صفحهٔ فارسی «اتصال برقرار نشد» و دکمهٔ «تلاش دوباره» نشان داده می‌شود.
- Android: Capacitor 6، شناسهٔ `com.sen.party.admin`، فقط دامنهٔ پنل در allowNavigation و ترافیک cleartext غیرفعال.
- SVG آیکن مطابق رنگ‌های طلایی درخواست‌شده در `public/admin-icon.svg` است؛ اسکریپت‌ها ICO و mipmapهای mdpi تا xxxhdpi را تولید می‌کنند.
- پنل وب خودش مسئول دریافت ADMIN_KEY، ذخیرهٔ محلی آن و درخواست‌های API است؛ این wrapper هیچ کلیدی را hardcode نمی‌کند.

### ساخت دستی پنل ادمین

ویندوز:

```bash
cd apps/admin-desktop
npm install
npm run icons
npm run package:win
```

Electron Packager پوشهٔ برنامه را در `apps/admin-desktop/release/` می‌سازد؛ workflow آن را به ZIP قابل دانلود تبدیل می‌کند. این خروجی نصاب نصب‌شونده نیست.

Android:

```bash
cd apps/admin-mobile
npm install
npx cap add android       # فقط بار اول
npm run android:secure
npm run android:assets
npx cap sync android
cd android
./gradlew assembleDebug
```

APK debug در `apps/admin-mobile/android/app/build/outputs/apk/debug/app-debug.apk` ساخته می‌شود و برای انتشار باید امضا شود.

## GitHub Actions

از تب **Actions**، workflow با نام **Build all ESMAIRO apps (manual entry point)** را انتخاب، شاخهٔ فعال را انتخاب و **Run workflow** را بزنید. این workflow، `build-admin-apps.yml` را به‌عنوان reusable workflow اجرا می‌کند. خروجی‌های ویندوز Hub، بستهٔ ویندوز پنل، APK اندروید Hub و APK پنل به‌صورت چهار artifact جداگانه منتشر می‌شوند. workflow روی push به `main` نیز اجرا می‌شود. همراه Android Hub نیز در همین workflow ساخته می‌شود.
