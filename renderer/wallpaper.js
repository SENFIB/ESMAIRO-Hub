(() => {
  'use strict';

  const PRESETS = [
    ['signature', "center/cover url('assets/esmairo-signature.jpg')"],
    ['aurora', 'linear-gradient(135deg,#040814,#0b2548 52%,#10b981)'],
    ['obsidian', 'linear-gradient(135deg,#02040a,#081226 65%,#1d4ed8)'],
    ['nebula', 'linear-gradient(135deg,#070513,#3b1d6b 54%,#ec4899)'],
    ['emerald', 'linear-gradient(135deg,#03100d,#064e3b 58%,#06b6d4)'],
    ['solar', 'linear-gradient(135deg,#120a07,#78350f 56%,#e11d48)'],
    ['cybergrid', 'linear-gradient(160deg,#050618,#191147 50%,#06b6d4)'],
    ['midnight', 'linear-gradient(145deg,#030712,#0f172a 55%,#2563eb)'],
    ['oceanic', 'linear-gradient(155deg,#021019,#0c4a6e 54%,#14b8a6)'],
    ['crimson', 'linear-gradient(145deg,#0d0507,#450a0a 54%,#f43f5e)'],
    ['dune', 'linear-gradient(155deg,#1c1208,#78350f 55%,#f59e0b)'],
    ['sakura', 'linear-gradient(155deg,#170a1c,#581c4f 52%,#f472b6)'],
    ['frost', 'linear-gradient(135deg,#eef5ff,#cfe4ff 55%,#d1fae5)'],
    ['verdant', 'linear-gradient(150deg,#04120b,#0b3d24 55%,#4ade80)']
  ];

  const CATS = [
    { id: 'cars', q: 'car', ic: '🚗', n: ['Cars', 'ماشین', 'سيارات'] },
    { id: 'nature', q: 'nature landscape forest', ic: '🌿', n: ['Nature', 'طبیعت', 'طبيعة'] },
    { id: 'sports', q: 'sport', ic: '⚽', n: ['Sports', 'ورزش', 'رياضة'] },
    { id: 'space', q: 'space galaxy nebula', ic: '🌌', n: ['Space', 'فضا', 'فضاء'] },
    { id: 'mountains', q: 'mountain peaks sunrise', ic: '🏔️', n: ['Mountains', 'کوهستان', 'جبال'] },
    { id: 'ocean', q: 'ocean beach waves', ic: '🌊', n: ['Ocean', 'دریا', 'بحر'] },
    { id: 'city', q: 'city skyline night', ic: '🌃', n: ['City Night', 'شهر شب', 'مدينة ليلاً'] },
    { id: 'architecture', q: 'modern architecture', ic: '🏛️', n: ['Architecture', 'معماری', 'عمارة'] },
    { id: 'minimal', q: 'minimalist aesthetic dark', ic: '◻️', n: ['Minimal', 'مینیمال', 'بسيط'] },
    { id: 'cyberpunk', q: 'cyberpunk neon rain', ic: '🌆', n: ['Cyberpunk', 'سایبرپانک', 'سايبربانك'] },
    { id: 'tech', q: 'technology dark setup', ic: '💻', n: ['Tech', 'تکنولوژی', 'تقنية'] },
    { id: 'animals', q: 'wildlife animals portrait', ic: '🦁', n: ['Animals', 'حیوانات', 'حيوانات'] },
    { id: 'abstract', q: 'abstract 3d dark', ic: '🎨', n: ['Abstract', 'انتزاعی', 'تجريدي'] }
  ];

  const QUALS = {
    hd:  { label: 'HD (720p)',     land: [1280, 720],  port: [720, 1280],  maxMob: 1280, maxDesk: 1280 },
    fhd: { label: 'Full HD (1080p)', land: [1920, 1080], port: [1080, 1920], maxMob: 1920, maxDesk: 1920 },
    '2k':{ label: '2K (QHD)',      land: [2560, 1440], port: [1440, 2560], maxMob: 2400, maxDesk: 2560 },
    '4k':{ label: '4K (UHD)',      land: [3840, 2160], port: [2160, 3840], maxMob: 2800, maxDesk: 3840 },
    '8k':{ label: '8K (Max)',      land: [7680, 4320], port: [4320, 7680], maxMob: 3200, maxDesk: 7680 }
  };
  const QUAL_ORDER = ['8k', '4k', '2k', 'fhd', 'hd'];

  const UNIT_MS = {
    minute: 60 * 1000,
    hour: 3600 * 1000,
    day: 24 * 3600 * 1000,
    week: 7 * 24 * 3600 * 1000,
    month: 30 * 24 * 3600 * 1000
  };

  const I18N = {
    title: ['Wallpaper & Background Studio', 'استودیو پس‌زمینه و تصویر زمینه', 'استوديو الخلفيات'],
    mode_preset: ['Designer Themes (0% CPU)', 'مدل‌های طراحی‌شده (کم‌مصرف)', 'ثيمات مصممة (خفيفة)'],
    mode_auto: ['Online Slideshow / Daily', 'آنلاین / اسلایدشو خودکار', 'تلقائي من الإنترنت'],
    mode_fixed: ['Fixed Photo (Manual)', 'تصویر ثابت (دستی)', 'صورة ثابتة (يدوي)'],
    cats: ['Categories (pick 1 or more — rotates between them)', 'دسته‌بندی‌ها (یکی یا چندتا انتخاب کنید — چرخش خودکار)', 'الفئات (اختر واحدة أو أكثر)'],
    custom_ph: ['Custom topic (e.g. ferrari, rain, anime)…', 'موضوع دلخواه (مثلاً ferrari، باران، انیمه)…', 'موضوع مخصص…'],
    custom_add: ['Add topic', 'افزودن', 'إضافة'],
    sched: ['Change Interval', 'زمان‌بندی تغییر خودکار', 'فترة التغيير'],
    every: ['Every', 'هر', 'كل'],
    u_minute: ['Minutes', 'دقیقه', 'دقيقة'],
    u_hour: ['Hours', 'ساعت', 'ساعة'],
    u_day: ['Days', 'روز', 'يوم'],
    u_week: ['Weeks', 'هفته', 'أسبوع'],
    u_month: ['Months', 'ماه', 'شهر'],
    q_5m: ['5m', '۵ د', '5د'],
    q_30m: ['30m', '۳۰ د', '30د'],
    q_1h: ['1h', '۱ س', '1س'],
    q_6h: ['6h', '۶ س', '6س'],
    q_day: ['Daily', 'روزانه', 'يومي'],
    q_week: ['Weekly', 'هفتگی', 'أسبوعي'],
    q_month: ['Monthly', 'ماهانه', 'شهري'],
    orient: ['Orientation / Device', 'جهت و نوع تصویر', 'الاتجاه / الجهاز'],
    o_auto: ['Auto (Phone Portrait / PC Landscape)', 'خودکار (گوشی عمودی / سیستم افقی)', 'تلقائي (عمودي للهاتف / أفقي للحاسوب)'],
    o_port: ['Phone (Portrait)', 'مناسب گوشی (عمودی)', 'مناسب للهاتف (عمودي)'],
    o_land: ['Desktop (Landscape)', 'مناسب سیستم (افقی)', 'مناسب للحاسوب (أفقي)'],
    qual: ['Resolution / Quality', 'کیفیت و رزولوشن', 'الجودة والدقة'],
    dim: ['Readability Dim', 'تیرگی پس‌زمینه (خوانایی)', 'تعتيم الخلفية'],
    next: ['Next Wallpaper Now', 'تغییر تصویر همین الان', 'تغيير الخلفية الآن'],
    fetching: ['Fetching wallpaper…', 'در حال دریافت تصویر جدید…', 'جاري جلب الخلفية…'],
    upload: ['Choose Local Photo', 'انتخاب عکس از دستگاه', 'اختر صورة من الجهاز'],
    lock: ['Keep Fixed', 'ثابت کردن همین عکس', 'تثبيت هذه الصورة'],
    unlock: ['Resume Slideshow', 'فعال‌سازی اسلایدشو', 'استئناف العرض'],
    clear: ['Use Designer Theme', 'بازگشت به تم پیش‌فرض', 'العودة للثيم'],
    offline_kept: ['Offline / failed — keeping your previous wallpaper.', 'عدم دسترسی به اینترنت یا خطا — تصویر قبلی نگه داشته شد.', 'لا يوجد اتصال — تم الاحتفاظ بالصورة السابقة.'],
    err_all: ['No image matched this topic (a source may be blocked) — previous image kept. Tap 🔄 to retry.', 'هیچ تصویری مطابق این موضوع پیدا نشد (ممکن است منبعی مسدود باشد) — تصویر قبلی حفظ شد. برای تلاش دوباره 🔄 بزنید.', 'لم يتم العثور على صورة مطابقة للموضوع (قد يكون المصدر محجوباً) — تم الاحتفاظ بالصورة السابقة. اضغط 🔄 للمحاولة مجدداً.'],
    ok_updated: ['Wallpaper updated', 'تصویر زمینه به‌روز شد', 'تم تحديث الخلفية'],
    local_saved: ['Local photo saved', 'تصویر محلی ذخیره شد', 'تم حفظ الصورة المحلية'],
    status_none: ['No photo cached yet — click "Next Wallpaper Now".', 'هنوز عکسی ذخیره نشده — روی «تغییر تصویر همین الان» بزنید.', 'لا توجد صورة محفوظة بعد.'],
    last_cat: ['Topic', 'موضوع', 'الموضوع'],
    last_src: ['Source', 'منبع', 'المصدر'],
    last_at: ['Updated', 'به‌روزرسانی', 'آخر تحديث'],
    next_in: ['Next change', 'تغییر بعدی', 'التغيير القادم'],
    note_8k: ['Tip: On phones, 8K downloads are safely scaled to fit your screen so RAM stays low.', 'نکته: در گوشی، تصاویر 4K/8K متناسب با نمایشگر بهینه‌سازی می‌شوند تا مصرف رم پایین بماند.', 'ملاحظة: في الهاتف يتم تحسين دقة 4K/8K للحفاظ على الذاكرة.'],
    wp_names: {
      signature: ['ESMAIRO Signature', 'پس‌زمینه اختصاصی ESMAIRO', 'خلفية ESMAIRO المميزة'],
      aurora: ['Sapphire Aurora', 'شفق یاقوتی', 'شفق الياقوت'],
      obsidian: ['Obsidian OLED', 'مشکی ابسیدین', 'أوبسيديان داكن'],
      nebula: ['Violet Nebula', 'سحابی بنفش', 'سديم بنفسجي'],
      emerald: ['Emerald Matrix', 'ماتریکس زمردی', 'زمردي داكن'],
      solar: ['Solar Ember', 'اخگر خورشیدی', 'وهج شمسي'],
      cybergrid: ['Cyber Grid', 'شبکه سایبری', 'شبكة سيبرانية'],
      midnight: ['Midnight Carbon', 'کربن نیمه‌شب', 'كربون منتصف الليل'],
      oceanic: ['Abyssal Ocean', 'اقیانوس عمیق', 'المحيط العميق'],
      crimson: ['Crimson Noir', 'یاقوت سرخ تاریک', 'أحمر قرمزي'],
      dune: ['Desert Gold', 'طلای کویر', 'ذهب الصحراء'],
      sakura: ['Tokyo Twilight', 'غروب توکیو', 'شفق طوكيو'],
      frost: ['Daylight Frost', 'یخی روشن', 'جليدي نهاري'],
      verdant: ['Verdant Forest', 'طبیعت سرسبز', 'غابة خضراء']
    }
  };

  let _busy = false;
  let _lastMsg = '';
  let _lastErr = false;
  let _timer = null;
  let _ctx = null;

  const langIdx = (lang) => lang === 'fa' ? 1 : lang === 'ar' ? 2 : 0;
  const tr = (key, lang) => { const a = I18N[key]; return Array.isArray(a) ? (a[langIdx(lang)] || a[0]) : key; };
  const presetName = (id, lang) => { const a = I18N.wp_names[id]; return a ? (a[langIdx(lang)] || a[0]) : id; };

  function ensureCfg(L, isAndroid) {
    if (!L || typeof L !== 'object') return {};
    if (!L.wpCfg || typeof L.wpCfg !== 'object') {
      L.wpCfg = {
        mode: 'preset', // Keep the built-in signature until the user selects another background
        cats: ['nature'],
        custom: [],
        catIdx: 0,
        intervalVal: 1,
        intervalUnit: 'day',
        orient: 'auto', // 'auto' | 'portrait' | 'landscape'
        quality: isAndroid ? 'fhd' : '4k',
        dim: 48,
        imgUrl: '',
        lastAt: 0,
        lastSrc: '',
        lastCat: '',
        lastRes: ''
      };
    }
    const c = L.wpCfg;
    // v2.16: untouched installs (old preset default, never fetched/uploaded) move to online nature
    if (c.mode === 'preset' && !c.lastAt && !c.imgUrl && c.catIdx === 0 &&
        Array.isArray(c.cats) && c.cats.length === 2 && c.cats[0] === 'cars' && c.cats[1] === 'nature' &&
        (!Array.isArray(c.custom) || !c.custom.length)) {
      c.mode = 'auto';
      c.cats = ['nature'];
    }
    if (!['preset', 'auto', 'fixed'].includes(c.mode)) c.mode = 'preset';
    if (!Array.isArray(c.cats)) c.cats = ['nature'];
    if (!Array.isArray(c.custom)) c.custom = [];
    if (!c.intervalVal || c.intervalVal < 1) c.intervalVal = 1;
    if (!UNIT_MS[c.intervalUnit]) c.intervalUnit = 'day';
    if (!['auto', 'portrait', 'landscape'].includes(c.orient)) c.orient = 'auto';
    if (!QUALS[c.quality]) c.quality = isAndroid ? 'fhd' : '4k';
    if (typeof c.dim !== 'number' || isNaN(c.dim)) c.dim = 48;
    return c;
  }

  function effOrient(c, isAndroid) {
    if (c.orient === 'portrait' || c.orient === 'landscape') return c.orient;
    return isAndroid ? 'portrait' : 'landscape';
  }

  function intervalMs(c) {
    return Math.max(60000, Math.min(365 * UNIT_MS.day, (Number(c.intervalVal) || 1) * (UNIT_MS[c.intervalUnit] || UNIT_MS.day)));
  }

  function topicPool(c) {
    const out = [];
    for (const cid of (c.cats || [])) {
      const m = CATS.find(x => x.id === cid);
      if (m) out.push({ label: m.id, q: m.q, ic: m.ic, n: m.n });
    }
    for (const kw of (c.custom || [])) {
      const clean = String(kw || '').trim();
      if (clean) out.push({ label: clean, q: clean, ic: '🏷️', n: [clean, clean, clean] });
    }
    if (!out.length) out.push({ label: 'nature', q: 'nature landscape', ic: '🌿', n: CATS[1].n });
    return out;
  }

  function apply(L, isAndroid) {
    const root = document.documentElement;
    const c = ensureCfg(L, isAndroid);
    const bg = document.getElementById('wp-bg');
    const dim = document.getElementById('wp-dim');
    root.dataset.wp = L.wp || 'aurora';
    const showPhoto = (c.mode === 'auto' || c.mode === 'fixed') && !!c.imgUrl;
    if (showPhoto) {
      root.classList.add('has-photo-wp');
      if (bg) {
        const nextBg = `url("${String(c.imgUrl).replace(/"/g, '%22')}")`;
        if (bg.style.backgroundImage !== nextBg) bg.style.backgroundImage = nextBg;
        bg.style.display = 'block';
      }
      if (dim) {
        const alpha = Math.max(0, Math.min(0.88, c.dim / 100));
        dim.style.background = root.dataset.t === 'light' ? `rgba(248,251,255,${Math.min(0.65, alpha).toFixed(2)})` : `rgba(3,7,18,${alpha.toFixed(2)})`;
        dim.style.display = 'block';
      }
    } else {
      root.classList.remove('has-photo-wp');
      if (bg) { bg.style.backgroundImage = ''; bg.style.display = 'none'; }
      if (dim) dim.style.display = 'none';
    }
  }

  async function fetchJsonSafe(api, url) {
    if (api && typeof api.json === 'function') {
      try {
        const r = await api.json(url);
        if (r && typeof r === 'object') {
          if (r.error == null && r.data !== undefined && r.data !== null && typeof r.data === 'object') return r.data;
          if (r.error == null) return r;
        }
      } catch {}
      return null; // The native/desktop adapter already attempted the request.
    }
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) return null;
      return await res.json();
    } catch { return null; }
  }

  async function pickOnlineCandidates(api, query, orient, qualityKey) {
    const q = String(query || '').trim();
    const ratio = orient === 'portrait' ? 'portrait' : 'landscape';
    const [w, h] = QUALS[qualityKey][orient === 'portrait' ? 'port' : 'land'];
    // Native requests may take longer than 5 seconds on mobile networks.
    const bounded = url => new Promise(resolve => {
      let done = false; const finish = value => { if (!done) { done = true; clearTimeout(timer); resolve(value); } };
      const timer = setTimeout(() => finish(null), 12000);
      fetchJsonSafe(api, url).then(finish, () => finish(null));
    });
    const seed = Math.random().toString(36).slice(2, 8);
    const wall = `https://wallhaven.cc/api/v1/search?q=${encodeURIComponent(q)}&categories=100&purity=100&atleast=720x720&ratios=${orient === 'portrait' ? '9x16' : '16x9'}&sorting=random&seed=${seed}`;
    const open = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&page_size=20&mature=false&aspect_ratio=${ratio}`;
    const commons = `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrsearch=${encodeURIComponent(q.split(/\s+/)[0] + ' filetype:bitmap')}&gsrnamespace=6&gsrlimit=30&prop=imageinfo&iiprop=url%7Csize&iiurlwidth=${w}`;
    const [wj, oj, cj] = await Promise.all([bounded(wall), bounded(open), bounded(commons)]);
    const out = [];
    for (const p of (wj && Array.isArray(wj.data) ? wj.data : []).slice(0, 6)) {
      if (p && /^https?:\/\//i.test(p.path || '')) out.push({ url: p.path, src: 'Wallhaven', width: p.dimension_x, height: p.dimension_y, res: p.resolution || `${w}x${h}` });
    }
    for (const p of (oj && Array.isArray(oj.results) ? oj.results : [])) {
      if (p && /^https?:\/\//i.test(p.url || ''))
        out.push({ url: p.url, src: 'Openverse', width: p.width, height: p.height, res: p.width && p.height ? `${p.width}x${p.height}` : ratio });
    }
    const pages = cj && cj.query && cj.query.pages ? Object.values(cj.query.pages) : [];
    for (const p of pages) {
      const ii = p && Array.isArray(p.imageinfo) ? p.imageinfo[0] : null;
      const url = ii && (ii.thumburl || ii.url);
      if (typeof url === 'string' && /^https?:\/\//i.test(url) && /\.(jpe?g|png|webp)(\?|$)/i.test(url)) out.push({ url, src: 'Wikimedia', width: ii.width, height: ii.height, res: ii.width && ii.height ? `${ii.width}x${ii.height}` : ratio });
    }
    if (q) out.push({ url: `https://loremflickr.com/${w}/${h}/${encodeURIComponent(q.split(/\s+/).slice(0, 3).join(','))}?lock=${Date.now()}`, src: 'Flickr', res: `${w}x${h}` });
    return out;
  }

  function verifyImageLoadBrowser(url, timeoutMs) {
    return new Promise(resolve => {
      const img = new Image();
      let done = false;
      const fin = (ok) => { if (done) return; done = true; clearTimeout(t); img.onload = img.onerror = null; resolve(ok ? { w: img.naturalWidth, h: img.naturalHeight } : null); };
      const t = setTimeout(() => fin(false), timeoutMs || 8000);
      img.onload = () => fin(img.naturalWidth >= 300 && img.naturalHeight >= 300);
      img.onerror = () => fin(false);
      img.src = url;
    });
  }

  async function refreshNow(ctx, opts) {
    if (_busy || !ctx || !ctx.D || !ctx.D.look) return false;
    const { D, save, api, isAndroid, toast, render } = ctx;
    const L = D.look;
    const c = ensureCfg(L, isAndroid);
    const lang = (D.s && D.s.lang) || 'en';
    _busy = true; _lastErr = false; _lastMsg = tr('fetching', lang);
    if (opts && opts.ui && render) render();

    try {
      const pool = topicPool(c);
      const nextIdx = (Number(c.catIdx) || 0) % pool.length;
      const chosen = pool[nextIdx];
      c.catIdx = (nextIdx + 1) % pool.length;
      const orient = effOrient(c, isAndroid);
      const qk = c.quality || (isAndroid ? 'fhd' : '4k');
      const maxDim = isAndroid ? QUALS[qk].maxMob : QUALS[qk].maxDesk;

      const found = await pickOnlineCandidates(api, chosen.q, orient, qk);
      const recent = Array.isArray(c.recentUrls) ? c.recentUrls : [];
      const seen = new Set();
      const unique = found.filter(x => x.url && !seen.has(x.url) && (seen.add(x.url), true));
      // Randomize each source's results and prefer files not recently used.
      for (let i = unique.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [unique[i], unique[j]] = [unique[j], unique[i]]; }
      unique.sort((a, b) => Number(recent.includes(a.url)) - Number(recent.includes(b.url)));
      const candidates = [];
      for (const src of ['Wallhaven', 'Openverse', 'Wikimedia', 'Flickr']) candidates.push(...unique.filter(x => x.src === src).slice(0, 4));
      const wrongOrientation = x => x.width && x.height ? Number(orient === 'portrait' ? x.width > x.height : x.height > x.width) : 0;
      candidates.sort((a, b) => Number(recent.includes(a.url)) - Number(recent.includes(b.url)) || wrongOrientation(a) - wrongOrientation(b));
      let success = null;
      for (const cand of candidates) {
        if (isAndroid && api && typeof api.cacheWallpaper === 'function') {
          const r = await api.cacheWallpaper(cand.url, maxDim);
          if (r && r.ok && r.url) {
            success = { originalUrl: cand.url, url: r.url, src: cand.src, res: `${r.w || ''}x${r.h || ''}`.replace(/^x|x$/g, '') || cand.res, cat: chosen.n[langIdx(lang)] || chosen.label };
            break;
          }
        } else {
          const ok = await verifyImageLoadBrowser(cand.url, 7000);
          if (ok) {
            success = { originalUrl: cand.url, url: cand.url, src: cand.src, res: `${ok.w}x${ok.h}`, cat: chosen.n[langIdx(lang)] || chosen.label };
            break;
          }
        }
      }

      if (success) {
        failureCount = 0; retryAfter = 0;
        c.imgUrl = success.url;
        c.recentUrls = [success.originalUrl, ...recent.filter(u => u !== success.originalUrl)].slice(0, 20);
        c.lastAt = Date.now();
        c.lastSrc = success.src;
        c.lastCat = success.cat;
        c.lastRes = success.res;
        if (c.mode === 'preset') c.mode = 'auto';
        _lastMsg = `${tr('ok_updated', lang)} · ${success.cat} (${success.src} ${success.res})`;
        _lastErr = false;
        save();
        apply(L, isAndroid);
        if (opts && opts.ui && toast) toast(_lastMsg);
        return true;
      } else {
        // Keep previous cached image untouched!
        _lastMsg = tr('err_all', lang);
        _lastErr = true;
        if (opts && opts.ui && toast) toast(_lastMsg);
        return false;
      }
    } catch {
      _lastMsg = tr('err_all', lang);
      _lastErr = true;
      if (opts && opts.ui && toast) toast(_lastMsg);
      return false;
    } finally {
      if (_lastErr) { failureCount = Math.min(6, failureCount + 1); retryAfter = Date.now() + Math.min(3600000, 60000 * 2 ** failureCount); }
      _busy = false;
      if (opts && opts.ui && render) render();
    }
  }

  function handleLocalUpload(ctx, file) {
    if (!file || !ctx) return;
    const { D, save, api, isAndroid, toast, render } = ctx;
    const L = D.look;
    const c = ensureCfg(L, isAndroid);
    const lang = (D.s && D.s.lang) || 'en';
    const maxDim = isAndroid ? QUALS[c.quality].maxMob : QUALS[c.quality].maxDesk;

    const fr = new FileReader();
    fr.onload = async () => {
      const dataUrl = String(fr.result || '');
      if (!dataUrl.startsWith('data:image/')) return;
      if (isAndroid && api && typeof api.saveWallpaperDataUrl === 'function') {
        const r = await api.saveWallpaperDataUrl(dataUrl, maxDim);
        if (r && r.ok && r.url) {
          c.imgUrl = r.url; c.mode = 'fixed'; c.lastAt = Date.now();
          c.lastSrc = 'Local'; c.lastCat = file.name.slice(0, 28); c.lastRes = `${r.w || ''}x${r.h || ''}`;
          _lastMsg = tr('local_saved', lang); _lastErr = false;
          save(); apply(L, isAndroid); if (toast) toast(_lastMsg); if (render) render();
        }
      } else {
        // Desktop: downscale to clean JPEG so localStorage stays lean
        try {
          const img = new Image();
          img.onload = () => {
            const ratio = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
            const cv = document.createElement('canvas');
            cv.width = Math.max(1, Math.round(img.width * ratio));
            cv.height = Math.max(1, Math.round(img.height * ratio));
            cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
            const compact = cv.toDataURL('image/jpeg', 0.85);
            c.imgUrl = compact; c.mode = 'fixed'; c.lastAt = Date.now();
            c.lastSrc = 'Local'; c.lastCat = file.name.slice(0, 28); c.lastRes = `${cv.width}x${cv.height}`;
            _lastMsg = tr('local_saved', lang); _lastErr = false;
            save(); apply(L, isAndroid); if (toast) toast(_lastMsg); if (render) render();
          };
          img.src = dataUrl;
        } catch {}
      }
    };
    fr.readAsDataURL(file);
  }

  let retryAfter = 0, failureCount = 0;
  function start(ctx) {
    _ctx = ctx;
    if (!ctx || !ctx.D || !ctx.D.look) return;
    const L = ctx.D.look;
    const c = ensureCfg(L, ctx.isAndroid);
    apply(L, ctx.isAndroid);

    // Sync cached file URI on Android if disk cache exists
    if (ctx.isAndroid && ctx.api && typeof ctx.api.getCachedWallpaper === 'function' && (c.mode === 'auto' || c.mode === 'fixed')) {
      ctx.api.getCachedWallpaper().then(r => {
        if (r && r.ok && r.url && !c.imgUrl) {
          c.imgUrl = r.url;
          apply(L, ctx.isAndroid);
        }
      }).catch(() => {});
    }

    const maybeTick = () => {
      if (!_ctx || document.hidden || _busy || Date.now() < retryAfter) return;
      const cfg = ensureCfg(_ctx.D.look, _ctx.isAndroid);
      if (cfg.mode !== 'auto') return;
      const due = !cfg.imgUrl || !cfg.lastAt || (Date.now() - cfg.lastAt >= intervalMs(cfg));
      if (due) refreshNow(_ctx, { ui: false });
    };
    // Gentle initial check after startup paint (never blocks boot)
    setTimeout(maybeTick, 4500);
    if (_timer) clearInterval(_timer);
    _timer = setInterval(maybeTick, 60000);
  }

  function fmtNext(c, lang) {
    if (c.mode !== 'auto' || !c.lastAt) return '—';
    const rem = (c.lastAt + intervalMs(c)) - Date.now();
    if (rem <= 60000) return lang === 'fa' ? 'به‌زودی' : lang === 'ar' ? 'قريباً' : 'Soon';
    const mins = Math.round(rem / 60000);
    if (mins < 60) return `${mins} ${tr('u_minute', lang)}`;
    const hrs = Math.round(mins / 60);
    if (hrs < 48) return `${hrs} ${tr('u_hour', lang)}`;
    const days = Math.round(hrs / 24);
    return `${days} ${tr('u_day', lang)}`;
  }

  function renderStudio(ctx) {
    const { h, D, save, api, isAndroid, toast, render } = ctx;
    const L = D.look;
    const c = ensureCfg(L, isAndroid);
    const lang = (D.s && D.s.lang) || 'en';
    const li = langIdx(lang);

    const setMode = (m) => {
      c.mode = m;
      save();
      apply(L, isAndroid);
      render();
      if (m === 'auto' && !c.imgUrl) refreshNow(ctx, { ui: true });
    };

    const fileInput = h('input', {
      type: 'file', accept: 'image/*', style: 'display:none',
      onchange: e => { const f = e.target.files && e.target.files[0]; if (f) handleLocalUpload(ctx, f); e.target.value = ''; }
    });

    let customInp;
    const addCustom = () => {
      const v = String((customInp && customInp.value) || '').trim();
      if (!v) return;
      if (!c.custom.includes(v)) c.custom.push(v);
      customInp.value = '';
      save(); render();
    };
    customInp = h('input', {
      type: 'text', placeholder: tr('custom_ph', lang), style: 'flex:1;min-width:140px',
      onkeydown: e => { if (e.key === 'Enter') addCustom(); }
    });

    const quickBtns = [
      ['q_5m', 5, 'minute'], ['q_30m', 30, 'minute'], ['q_1h', 1, 'hour'],
      ['q_6h', 6, 'hour'], ['q_day', 1, 'day'], ['q_week', 7, 'day'], ['q_month', 30, 'day']
    ];

    const unitSel = h('select', {
      onchange: e => { c.intervalUnit = e.target.value; save(); render(); }
    }, ['minute', 'hour', 'day', 'week', 'month'].map(u => h('option', { value: u, selected: c.intervalUnit === u }, tr('u_' + u, lang))));

    const orientSel = h('select', {
      onchange: e => { c.orient = e.target.value; save(); }
    }, ['auto', 'portrait', 'landscape'].map(o => h('option', { value: o, selected: c.orient === o }, tr('o_' + (o === 'portrait' ? 'port' : o === 'landscape' ? 'land' : 'auto'), lang))));

    return h('section', { class: 'card wp-studio' },
      h('h3', {}, '🖼️ ' + tr('title', lang)),
      h('div', { class: 'wp-mode-bar' },
        h('button', { class: c.mode === 'preset' ? 'pr' : '', onclick: () => setMode('preset') }, '🎨 ' + tr('mode_preset', lang)),
        h('button', { class: c.mode === 'auto' ? 'pr' : '', onclick: () => setMode('auto') }, '🌐 ' + tr('mode_auto', lang)),
        h('button', { class: c.mode === 'fixed' ? 'pr' : '', onclick: () => setMode('fixed') }, '🔒 ' + tr('mode_fixed', lang))
      ),

      // 12 Designer Themes grid
      c.mode === 'preset' ? h('div', { class: 'wp-grid' }, PRESETS.map(([id, grad]) =>
        h('button', {
          class: 'wp-card' + ((L.wp || 'aurora') === id ? ' on' : ''),
          onclick: () => {
            L.wp = id;
            if (id === 'frost') D.s.theme = 'light';
            save(); apply(L, isAndroid); render();
          }
        }, h('div', { class: 'wp-prev', style: `background:${grad}` }), presetName(id, lang))
      )) : null,

      // Online / Fixed Photo Studio
      (c.mode === 'auto' || c.mode === 'fixed') ? h('div', { class: 'wp-photo-box' },
        // Live preview card
        h('div', { class: 'wp-prev-big', style: c.imgUrl ? `background-image:url("${String(c.imgUrl).replace(/"/g, '%22')}")` : '' },
          h('div', { class: 'wp-prev-shade', style: `background:rgba(3,7,18,${(c.dim / 100).toFixed(2)})` }),
          h('div', { class: 'wp-prev-meta' },
            c.imgUrl
              ? [
                  h('b', {}, `${c.lastCat || 'Wallpaper'} · ${c.lastSrc || ''} ${c.lastRes ? '(' + c.lastRes + ')' : ''}`),
                  h('span', {}, `${tr('last_at', lang)}: ${c.lastAt ? new Date(c.lastAt).toLocaleString() : '—'}${c.mode === 'auto' ? ' · ' + tr('next_in', lang) + ': ' + fmtNext(c, lang) : ''}`)
                ]
              : h('span', {}, tr('status_none', lang))
          )
        ),
        _lastMsg ? h('div', { class: 'wp-status' + (_lastErr ? ' err' : ' ok') }, _lastMsg) : null,
        h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap;margin:10px 0' },
          h('button', { class: 'pr', disabled: _busy, onclick: () => refreshNow(ctx, { ui: true }) }, _busy ? '⏳ ' + tr('fetching', lang) : '🔄 ' + tr('next', lang)),
          h('button', { onclick: () => fileInput.click() }, '📁 ' + tr('upload', lang)),
          c.imgUrl ? h('button', { onclick: () => { c.mode = c.mode === 'fixed' ? 'auto' : 'fixed'; save(); render(); } }, c.mode === 'fixed' ? '▶️ ' + tr('unlock', lang) : '🔒 ' + tr('lock', lang)) : null,
          h('button', { onclick: () => { c.mode = 'preset'; c.imgUrl = ''; if (isAndroid && api && api.clearCachedWallpaper) api.clearCachedWallpaper(); save(); apply(L, isAndroid); render(); } }, '✕ ' + tr('clear', lang)),
          fileInput
        ),

        // Categories (multi-select + custom)
        h('div', { class: 'wp-sub' }, tr('cats', lang)),
        h('div', { class: 'wp-cats' },
          CATS.map(cat => {
            const on = c.cats.includes(cat.id);
            return h('button', {
              class: 'wp-cat' + (on ? ' on' : ''),
              onclick: () => {
                if (on) c.cats = c.cats.filter(x => x !== cat.id);
                else c.cats = [...c.cats, cat.id];
                save(); render();
              }
            }, `${cat.ic} ${cat.n[li] || cat.n[0]}`);
          }),
          (c.custom || []).map(kw => h('button', {
            class: 'wp-cat on custom',
            title: 'Remove',
            onclick: () => { c.custom = c.custom.filter(x => x !== kw); save(); render(); }
          }, `🏷️ ${kw} ✕`))
        ),
        h('div', { class: 'row', style: 'gap:6px;margin:8px 0 12px' },
          customInp,
          h('button', { onclick: addCustom }, '+ ' + tr('custom_add', lang))
        ),

        // Slideshow schedule (when Auto mode)
        c.mode === 'auto' ? h('div', { class: 'wp-sched' },
          h('div', { class: 'wp-sub' }, tr('sched', lang)),
          h('div', { class: 'wp-cats', style: 'margin-bottom:8px' }, quickBtns.map(([lbl, v, u]) =>
            h('button', {
              class: 'wp-cat' + (c.intervalVal === v && c.intervalUnit === u ? ' on' : ''),
              onclick: () => { c.intervalVal = v; c.intervalUnit = u; save(); render(); }
            }, tr(lbl, lang))
          )),
          h('div', { class: 'row', style: 'gap:8px;align-items:center' },
            h('span', { style: 'font-size:12.5px;color:var(--mu)' }, tr('every', lang)),
            h('input', {
              type: 'number', min: 1, max: 999, value: c.intervalVal, style: 'width:76px',
              onchange: e => { c.intervalVal = Math.max(1, Math.min(999, Number(e.target.value) || 1)); save(); render(); }
            }),
            unitSel
          )
        ) : null,

        // Orientation + Quality + Dim
        h('div', { class: 'srow', style: 'margin-top:10px' }, h('label', {}, tr('orient', lang)), orientSel),
        h('div', { class: 'wp-sub', style: 'margin-top:10px' }, tr('qual', lang)),
        h('div', { class: 'wp-qual-bar' }, ['hd', 'fhd', '2k', '4k', '8k'].map(qk =>
          h('button', {
            class: 'wp-cat' + (c.quality === qk ? ' on' : ''),
            onclick: () => { c.quality = qk; save(); render(); }
          }, QUALS[qk].label)
        )),
        h('div', { class: 'srow', style: 'margin-top:10px' },
          h('label', {}, `${tr('dim', lang)} (${c.dim}%)`),
          h('input', {
            type: 'range', min: 0, max: 85, step: 1, value: c.dim,
            oninput: e => { c.dim = +e.target.value; apply(L, isAndroid); const el = e.target.closest('.wp-photo-box')?.querySelector('.wp-prev-shade'); if (el) el.style.background = `rgba(3,7,18,${(c.dim / 100).toFixed(2)})`; },
            onchange: () => save()
          })
        ),
        isAndroid ? h('div', { style: 'font-size:11.5px;color:var(--mu);margin-top:8px;line-height:1.5' }, tr('note_8k', lang)) : null
      ) : null
    );
  }

  window.ESMAIRO_WP = { PRESETS, CATS, ensureCfg, apply, start, refreshNow, renderStudio };
})();
