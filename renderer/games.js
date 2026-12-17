// ESMAIRO Hub — 10 Built-in Offline Playable Arcade & Sports Games (EN / FA / AR)
// Zero external deps, zero eval, zero innerHTML. Ultra-low CPU when idle; clean clearCleanup().
(function () {
  let _cleanup = null;
  const clearCleanup = () => { if (_cleanup) { try { _cleanup(); } catch {} _cleanup = null; } };
  const getBest = k => { try { return Number(localStorage.getItem('eh_gm_best_' + k)) || 0; } catch { return 0; } };
  const setBest = (k, v) => { try { if (v > getBest(k)) localStorage.setItem('eh_gm_best_' + k, String(v)); } catch {} };
  const L = (lang, en, fa, ar) => lang === 'fa' ? fa : lang === 'ar' ? ar : en;

  const META = {
    g_racer: {
      cat: 'games',
      desc: {
        en: 'Dodge highway traffic in 3 lanes, collect gold coins, hit turbo (Space) to blast forward.',
        fa: 'در بزرگراه ۳ بانده از خودروها جاخالی بده، سکه جمع کن و با Space توربو بزن!',
        ar: 'تجاوز السيارات في ٣ مسارات، اجمع العملات واضغط Space للتوربو!'
      }
    },
    g_fight: {
      cat: 'games',
      desc: {
        en: '1P vs AI or 2P local arena fighter! P1: A/D move, W jump, F punch, G kick, H fireball, S block. P2: Arrows + J/K/L.',
        fa: 'مبارزه تن‌به‌تن (تک‌نفره با هوش مصنوعی یا دونفره)! بازیکن ۱: A/D حرکت، W پرش، F مشت، G لگد، H گلوله آتشین، S دفاع.',
        ar: 'قتال حلبة ضد الذكاء أو لاعبين! تحرك A/D، قفز W، لكم F، ركل G، كرة نار H، صد S.'
      }
    },
    g_soccer: {
      cat: 'games',
      desc: {
        en: 'Fast arcade football (1P vs AI or 2P)! Move with WASD / Arrows, Space to dash-kick and score before 60s!',
        fa: 'فوتبال آرکید هیجانی (تک‌نفره با هوش مصنوعی یا دونفره)! حرکت با WASD و شوت/داش با Space — در ۶۰ ثانیه بیشترین گل را بزن!',
        ar: 'كرة قدم سريعة (ضد الذكاء أو لاعبين)! تحرك بـ WASD وسدد بـ Space خلال ٦٠ ثانية!'
      }
    },
    g_shooter: {
      cat: 'games',
      desc: {
        en: 'Defend Earth from alien waves and boss ships! Move with A/D or Arrows/mouse, fire with Space (auto-fire toggle).',
        fa: 'از زمین در برابر موج سفینه‌های بیگانه و باس‌ها دفاع کن! حرکت با موس یا A/D و شلیک با Space.',
        ar: 'دافع عن الأرض من موجات الفضائيين! تحرك بالفأرة أو A/D وأطلق بـ Space.'
      }
    },
    g_snake: {
      cat: 'games',
      desc: {
        en: 'Classic neon snake with wrap-walls mode and golden bonus apples. Arrow keys or WASD.',
        fa: 'مار نئونی کلاسیک با حالت عبور از دیوار و سیب طلایی امتیازی! کنترل با کلیدهای جهت یا WASD.',
        ar: 'ثعبان النيون الكلاسيكي مع التفاف الجدران وتفاحة ذهبية. الأسهم أو WASD.'
      }
    },
    g_breakout: {
      cat: 'games',
      desc: {
        en: 'Shatter multi-level neon brick walls! Move paddle with mouse or A/D, catch wide-paddle & multiball orbs.',
        fa: 'دیوارهای آجر نئونی را در مراحل مختلف بشکن! کنترل با موس یا A/D؛ جایزه توپ چندتایی و راکت پهن بگیر.',
        ar: 'اكسر جدران الطوب المضيئة عبر مستويات متعددة! تحكم بالفأرة أو A/D.'
      }
    },
    g_2048: {
      cat: 'games',
      desc: {
        en: 'Slide and merge matching neon tiles to reach 2048! Supports keyboard arrows/WASD, buttons & Undo.',
        fa: 'کاشی‌های هم‌عدد را ادغام کن تا به ۲۰۴۸ برسی! پشتیبانی از کلیدهای جهت، دکمه‌ها و دکمهٔ بازگشت حرکت (Undo).',
        ar: 'ادمج المربعات المتشابهة للوصول إلى 2048! يدعم الأسهم والأزرار والتراجع.'
      }
    },
    g_tetris: {
      cat: 'games',
      desc: {
        en: 'Stack falling blocks with ghost preview and wall kicks! Arrows move/rotate, Space hard-drop.',
        fa: 'بلوک‌های در حال سقوط را بچین و ردیف‌ها را پاک کن! پیش‌نمایش سایه، چرخش با ↑ و سقوط فوری با Space.',
        ar: 'رتب الكتل المتساقطة وامسح الصفوف! تدوير بـ ↑ وإسقاط فوري بـ Space.'
      }
    },
    g_memory: {
      cat: 'games',
      desc: {
        en: 'Flip cards and match pairs fast with combo multipliers across 3 board sizes.',
        fa: 'کارت‌ها را برگردان و جفت‌های هم‌شکل را سریع پیدا کن! ۳ اندازه جدول با امتیاز ترکیبی.',
        ar: 'اقلب البطاقات وطابق الأزواج بسرعة في 3 أحجام للوحة.'
      }
    },
    g_runner: {
      cat: 'games',
      desc: {
        en: 'Pilot a neon jet through laser gates! Tap click or press Space/Up to boost and earn Gold medals.',
        fa: 'جت نئونی را از میان دروازه‌های لیزری عبور بده! با کلیک یا Space/↑ اوج بگیر و مدال طلا بگیر.',
        ar: 'قُد طائرة النيون عبر بوابات الليزر! اضغط Space أو انقر للارتفاع.'
      }
    }
  };

  function makeShell(h, key, lang, desc, controls, onStart, onPause, extraBtns) {
    const scoreEl = h('span', { class: 'gm-stat' }, L(lang, 'Score', 'امتیاز', 'النقاط') + ': 0');
    const bestEl = h('span', { class: 'gm-stat best' }, L(lang, 'Best', 'رکورد', 'الأفضل') + ': ' + getBest(key));
    const statusEl = h('span', { class: 'gm-stat muted' }, '');
    const setScore = s => {
      scoreEl.textContent = L(lang, 'Score', 'امتیاز', 'النقاط') + ': ' + s;
      if (s > getBest(key)) { setBest(key, s); bestEl.textContent = L(lang, 'Best', 'رکورد', 'الأفضل') + ': ' + s; }
    };
    const setStatus = txt => { statusEl.textContent = txt || ''; };
    const top = h('div', { class: 'gm-bar' },
      h('div', { class: 'gm-stats' }, scoreEl, bestEl, statusEl),
      h('div', { class: 'gm-btns' },
        h('button', { class: 'pr', onclick: onStart }, '▶ ' + L(lang, 'Start / Restart', 'شروع / مجدد', 'ابدأ / إعادة')),
        onPause ? h('button', { onclick: onPause }, '⏸ ' + L(lang, 'Pause', 'توقف', 'إيقاف')) : null,
        ...(extraBtns || [])
      )
    );
    const info = h('p', { class: 'ut-desc' }, desc + (controls ? '  —  ' + controls : ''));
    return { top, info, setScore, setStatus };
  }

  function bindKeys(downFn, upFn) {
    const kd = e => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      downFn(e);
    };
    const ku = upFn || (() => {});
    window.addEventListener('keydown', kd, { passive: false });
    window.addEventListener('keyup', ku);
    return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
  }

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // ---------- 1. NEON HIGHWAY RACER ----------
  function racer(h, lang) {
    const W = 520, H = 560, LANES = [140, 260, 380];
    const cv = h('canvas', { class: 'gm-cv', width: W, height: H });
    const ctx = cv.getContext('2d');
    let raf = 0, alive = true, running = false, paused = false, over = false;
    let lane = 1, px = LANES[1], py = 460, speed = 5.5, score = 0, roadY = 0, boost = 0, coins = [], foes = [], sparks = [], spawnT = 0, shield = 0;

    const reset = () => {
      lane = 1; px = LANES[1]; speed = 5.5; score = 0; boost = 0; shield = 0;
      coins = []; foes = []; sparks = []; spawnT = 0; over = false; paused = false; running = true;
      sh.setScore(0); sh.setStatus('');
    };
    const sh = makeShell(h, 'g_racer', lang, META.g_racer.desc[lang], '←/→ · A/D · Space', reset, () => { if (!over && running) paused = !paused; });
    const drawCar = (x, y, w, hh, c1, c2, foe) => {
      ctx.save(); ctx.translate(x, y);
      ctx.shadowBlur = foe ? 10 : 18; ctx.shadowColor = c1;
      const g = ctx.createLinearGradient(0, -hh / 2, 0, hh / 2); g.addColorStop(0, c1); g.addColorStop(1, c2);
      ctx.fillStyle = g; rr(ctx, -w / 2, -hh / 2, w, hh, 10); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(10,16,32,.78)'; rr(ctx, -w / 2 + 7, -hh / 4, w - 14, hh * .38, 5); ctx.fill();
      ctx.fillStyle = foe ? '#ff4466' : '#aef8ff';
      const ly = foe ? hh / 2 - 5 : -hh / 2 + 3;
      ctx.fillRect(-w / 2 + 6, ly, 10, 4); ctx.fillRect(w / 2 - 16, ly, 10, 4);
      ctx.restore();
    };
    const boom = (x, y, col) => { for (let i = 0; i < 18; i++) sparks.push({ x, y, vx: (Math.random() - .5) * 9, vy: (Math.random() - .5) * 9, life: 28, col }); };
    const tick = () => {
      if (!alive) return;
      raf = requestAnimationFrame(tick);
      if (document.hidden) return;
      ctx.fillStyle = '#090e1c'; ctx.fillRect(0, 0, W, H);
      // Side neon rails
      ctx.fillStyle = '#111b33'; ctx.fillRect(0, 0, 74, H); ctx.fillRect(W - 74, 0, 74, H);
      ctx.fillStyle = boost > 0 ? '#00ffd5' : '#38bdf8'; ctx.fillRect(70, 0, 4, H); ctx.fillRect(W - 74, 0, 4, H);
      if (running && !paused && !over) {
        const eff = speed + (boost > 0 ? 5.5 : 0);
        if (boost > 0) boost--;
        roadY = (roadY + eff * 2) % 60;
        px += (LANES[lane] - px) * 0.25;
        speed = Math.min(13, 5.5 + score / 1600);
        score += Math.round(eff * (boost > 0 ? 2 : 1) * 0.22);
        sh.setScore(score);
        if (--spawnT <= 0) {
          spawnT = Math.max(24, 58 - Math.floor(score / 400));
          const ln = Math.floor(Math.random() * 3);
          const cols = [['#ef4444', '#7f1d1d'], ['#f59e0b', '#78350f'], ['#a855f7', '#4c1d95'], ['#ec4899', '#831843']];
          const c = cols[Math.floor(Math.random() * cols.length)];
          foes.push({ lane: ln, x: LANES[ln], y: -70, v: 2 + Math.random() * 2.5, c });
          if (Math.random() < 0.6) {
            const cl = (ln + 1 + Math.floor(Math.random() * 2)) % 3;
            coins.push({ x: LANES[cl], y: -50, sh: Math.random() < 0.14 });
          }
        }
        foes.forEach(f => f.y += eff + f.v);
        coins.forEach(c => c.y += eff);
        foes = foes.filter(f => {
          if (Math.abs(f.x - px) < 38 && Math.abs(f.y - py) < 64) {
            if (shield > 0) { shield = 0; boom(f.x, f.y, '#38bdf8'); return false; }
            over = true; running = false; boom(px, py, '#ff5555'); sh.setStatus(L(lang, 'Crash! Press Start', 'تصادف! شروع مجدد', 'حادث! أعد البدء'));
          }
          return f.y < H + 80;
        });
        coins = coins.filter(c => {
          if (Math.abs(c.x - px) < 36 && Math.abs(c.y - py) < 48) {
            if (c.sh) { shield = 1; sh.setStatus(L(lang, '🛡 Shield!', '🛡 سپر فعال!', '🛡 درع!')); }
            else { score += 50; boom(c.x, c.y, '#facc15'); }
            return false;
          }
          return c.y < H + 40;
        });
      }
      // Dashed lane dividers
      ctx.fillStyle = 'rgba(255,255,255,.22)';
      for (let y = roadY - 60; y < H; y += 60) { ctx.fillRect(198, y, 4, 30); ctx.fillRect(318, y, 4, 30); }
      // Coins & Shields
      coins.forEach(c => {
        ctx.save(); ctx.translate(c.x, c.y);
        ctx.shadowBlur = 12; ctx.shadowColor = c.sh ? '#38bdf8' : '#facc15';
        ctx.fillStyle = c.sh ? '#38bdf8' : '#facc15';
        ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#090e1c'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(c.sh ? 'S' : '$', 0, 4);
        ctx.restore();
      });
      foes.forEach(f => drawCar(f.x, f.y, 48, 82, f.c[0], f.c[1], true));
      drawCar(px, py, 48, 84, '#00e5ff', '#2563eb', false);
      if (shield > 0) { ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(px, py, 54, 0, Math.PI * 2); ctx.stroke(); }
      sparks = sparks.filter(s => { s.x += s.vx; s.y += s.vy; s.life--; ctx.fillStyle = s.col; ctx.globalAlpha = s.life / 28; ctx.fillRect(s.x, s.y, 4, 4); ctx.globalAlpha = 1; return s.life > 0; });
      if (!running && !over) { ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#fff'; ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(L(lang, 'Press Start', 'برای شروع بزنید', 'اضغط ابدأ'), W / 2, H / 2); }
    };
    const offK = bindKeys(e => {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') lane = Math.max(0, lane - 1);
      if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') lane = Math.min(2, lane + 1);
      if (e.key === ' ') { if (!running) reset(); else boost = 40; }
    });
    const pad = h('div', { class: 'gm-pad' },
      h('button', { onclick: () => { lane = Math.max(0, lane - 1); } }, '◀'),
      h('button', { onclick: () => { if (!running) reset(); else boost = 40; } }, '⚡ Turbo'),
      h('button', { onclick: () => { lane = Math.min(2, lane + 1); } }, '▶'));
    tick();
    _cleanup = () => { alive = false; cancelAnimationFrame(raf); offK(); };
    return h('div', { class: 'gm-wrap' }, sh.info, sh.top, cv, pad);
  }

  // ---------- 2. SHADOW DUEL ARENA (FIGHTING) ----------
  function fight(h, lang) {
    const W = 720, H = 390, FLOOR = 330;
    const cv = h('canvas', { class: 'gm-cv', width: W, height: H });
    const ctx = cv.getContext('2d');
    let raf = 0, alive = true, running = false, twoP = false, score = 0, timer = 99, frames = 0, hitstop = 0, projs = [], parts = [];
    const keys = new Set();
    const mkF = (x, col, dir) => ({ x, y: FLOOR, vx: 0, vy: 0, hp: 100, en: 100, dir, atk: 0, atkType: '', blk: false, cd: 0, hit: 0, combo: 0 });
    let p1 = mkF(180, '#00e5ff', 1), p2 = mkF(540, '#ff4d6d', -1);

    const reset = () => { p1 = mkF(180, '#00e5ff', 1); p2 = mkF(540, '#ff4d6d', -1); projs = []; parts = []; timer = 99; running = true; sh.setStatus(''); };
    const modeBtn = h('button', { onclick: () => { twoP = !twoP; modeBtn.textContent = twoP ? '👥 2P' : '🤖 1P vs AI'; reset(); } }, '🤖 1P vs AI');
    const sh = makeShell(h, 'g_fight', lang, META.g_fight.desc[lang], 'P1: WASD+F/G/H · P2: Arrows+J/K/L', reset, null, [modeBtn]);
    const burst = (x, y, col, n = 12) => { for (let i = 0; i < n; i++) parts.push({ x, y, vx: (Math.random() - .5) * 9, vy: (Math.random() - .7) * 7, life: 18, col }); };
    const dmg = (def, atk, amt) => {
      if (def.hit > 0) return;
      const eff = def.blk ? Math.ceil(amt * 0.22) : amt;
      def.hp = Math.max(0, def.hp - eff); def.hit = 14; def.vx = atk.dir * (def.blk ? 3 : 8);
      if (!def.blk) { hitstop = 3; atk.combo++; if (atk === p1) { score += eff * 5; sh.setScore(score); } }
      burst(def.x, def.y - 54, def.blk ? '#38bdf8' : '#facc15', def.blk ? 6 : 14);
      if (def.hp <= 0) { running = false; sh.setStatus(def === p2 ? L(lang, '🏆 P1 Wins!', '🏆 بازیکن ۱ برد!', '🏆 فوز اللاعب 1!') : L(lang, '🏆 P2/AI Wins!', '🏆 بازیکن ۲ / هوش مصنوعی برد!', '🏆 فوز اللاعب 2!')); }
    };
    const drawFighter = (f, col) => {
      ctx.save(); ctx.translate(f.x, f.y); ctx.scale(f.dir, 1);
      ctx.shadowBlur = f.hit > 0 ? 22 : 12; ctx.shadowColor = f.hit > 0 ? '#fff' : col;
      // Legs
      ctx.fillStyle = col;
      const step = Math.abs(f.vx) > .5 ? Math.sin(frames * .35) * 10 : 0;
      ctx.fillRect(-14 + step, -34, 10, 34); ctx.fillRect(4 - step, -34, 10, 34);
      // Body
      rr(ctx, -18, -82, 36, 52, 8); ctx.fill();
      // Head + headband
      ctx.beginPath(); ctx.arc(0, -96, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(-14, -102, 28, 4);
      // Arm / Attack
      ctx.fillStyle = f.atkType === 'kick' ? '#facc15' : col;
      if (f.blk) { ctx.fillStyle = '#38bdf8'; ctx.fillRect(14, -84, 10, 56); }
      else if (f.atk > 0) {
        if (f.atkType === 'punch') { ctx.fillRect(16, -72, 38, 12); }
        else { ctx.fillRect(12, -38, 46, 12); }
      } else { ctx.fillRect(14, -70, 18, 10); }
      ctx.restore();
    };
    const stepF = (f, opp, L2, R2, U2, B2, P2, K2, S2) => {
      if (f.cd > 0) f.cd--; if (f.atk > 0) f.atk--; if (f.hit > 0) f.hit--;
      f.en = Math.min(100, f.en + 0.35);
      f.blk = !!B2 && f.y >= FLOOR - 1;
      if (f.atk === 0 && f.hit < 6) {
        if (L2) { f.vx = -5.2; f.dir = -1; } else if (R2) { f.vx = 5.2; f.dir = 1; } else f.vx *= 0.72;
        if (U2 && f.y >= FLOOR - 1) f.vy = -13.5;
        if (P2 && f.cd === 0) { f.atk = 11; f.atkType = 'punch'; f.cd = 16; f.dir = opp.x >= f.x ? 1 : -1; }
        else if (K2 && f.cd === 0) { f.atk = 14; f.atkType = 'kick'; f.cd = 22; f.dir = opp.x >= f.x ? 1 : -1; }
        else if (S2 && f.cd === 0 && f.en >= 35) {
          f.en -= 35; f.cd = 30; f.dir = opp.x >= f.x ? 1 : -1;
          projs.push({ x: f.x + f.dir * 34, y: f.y - 62, vx: f.dir * 10, own: f, col: f === p1 ? '#00e5ff' : '#ff4d6d' });
        }
      } else f.vx *= 0.85;
      f.vy += 0.65; f.x = Math.max(40, Math.min(W - 40, f.x + f.vx)); f.y = Math.min(FLOOR, f.y + f.vy);
      if (f.atk === 7) {
        const reach = f.atkType === 'kick' ? 86 : 74;
        if (Math.abs(opp.x - f.x) < reach && Math.abs(opp.y - f.y) < 70 && Math.sign(opp.x - f.x) === f.dir) {
          dmg(opp, f, f.atkType === 'kick' ? 14 : 9);
        }
      }
    };
    const tick = () => {
      if (!alive) return; raf = requestAnimationFrame(tick); if (document.hidden) return;
      frames++;
      // Arena BG
      const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#09091a'); bg.addColorStop(1, '#1a1030');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#0f172a'; ctx.fillRect(0, FLOOR, W, H - FLOOR);
      ctx.fillStyle = '#38bdf8'; ctx.fillRect(0, FLOOR, W, 3);
      if (running && hitstop <= 0) {
        if (frames % 60 === 0 && timer > 0) timer--;
        stepF(p1, p2, keys.has('a'), keys.has('d'), keys.has('w'), keys.has('s'), keys.has('f'), keys.has('g'), keys.has('h'));
        if (twoP) stepF(p2, p1, keys.has('arrowleft'), keys.has('arrowright'), keys.has('arrowup'), keys.has('arrowdown'), keys.has('j'), keys.has('k'), keys.has('l'));
        else {
          const dx = p1.x - p2.x, ad = Math.abs(dx);
          stepF(p2, p1, dx < -68, dx > 68, Math.random() < 0.015, ad < 90 && p1.atk > 0 && Math.random() < 0.5, ad < 78 && Math.random() < 0.09, ad < 90 && Math.random() < 0.05, ad > 190 && Math.random() < 0.025);
        }
        projs = projs.filter(pr => {
          pr.x += pr.vx;
          const opp = pr.own === p1 ? p2 : p1;
          if (Math.abs(pr.x - opp.x) < 28 && Math.abs(pr.y - (opp.y - 54)) < 48) { dmg(opp, pr.own, 16); return false; }
          return pr.x > -20 && pr.x < W + 20;
        });
      } else if (hitstop > 0) hitstop--;
      drawFighter(p1, '#00e5ff'); drawFighter(p2, '#ff4d6d');
      projs.forEach(pr => { ctx.save(); ctx.shadowBlur = 18; ctx.shadowColor = pr.col; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(pr.x, pr.y, 12, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = pr.col; ctx.lineWidth = 4; ctx.stroke(); ctx.restore(); });
      parts = parts.filter(p => { p.x += p.vx; p.y += p.vy; p.vy += .3; p.life--; ctx.fillStyle = p.col; ctx.globalAlpha = p.life / 18; ctx.fillRect(p.x, p.y, 4, 4); ctx.globalAlpha = 1; return p.life > 0; });
      // HP Bars
      ctx.fillStyle = '#1e293b'; ctx.fillRect(24, 18, 280, 18); ctx.fillRect(W - 304, 18, 280, 18);
      ctx.fillStyle = '#00e5ff'; ctx.fillRect(24, 18, 2.8 * p1.hp, 18);
      ctx.fillStyle = '#ff4d6d'; ctx.fillRect(W - 24 - 2.8 * p2.hp, 18, 2.8 * p2.hp, 18);
      ctx.fillStyle = '#334155'; ctx.fillRect(24, 40, 200, 6); ctx.fillRect(W - 224, 40, 200, 6);
      ctx.fillStyle = '#facc15'; ctx.fillRect(24, 40, 2 * p1.en, 6); ctx.fillRect(W - 24 - 2 * p2.en, 40, 2 * p2.en, 6);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 24px monospace'; ctx.textAlign = 'center'; ctx.fillText(String(timer), W / 2, 36);
      if (!running && p1.hp === 100 && p2.hp === 100) { ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#fff'; ctx.font = 'bold 24px sans-serif'; ctx.fillText(L(lang, 'Press Start to Fight!', 'برای مبارزه شروع را بزنید!', 'اضغط ابدأ للقتال!'), W / 2, H / 2); }
    };
    const offK = bindKeys(e => keys.add(e.key.toLowerCase()), e => keys.delete(e.key.toLowerCase()));
    tick();
    _cleanup = () => { alive = false; cancelAnimationFrame(raf); offK(); };
    return h('div', { class: 'gm-wrap' }, sh.info, sh.top, cv);
  }

  // ---------- 3. PIXEL PITCH SOCCER ----------
  function soccer(h, lang) {
    const W = 720, H = 400, GH = 130;
    const cv = h('canvas', { class: 'gm-cv', width: W, height: H });
    const ctx = cv.getContext('2d');
    let raf = 0, alive = true, running = false, twoP = false, s1 = 0, s2 = 0, left = 60, f = 0;
    const keys = new Set();
    let p1 = { x: 180, y: 200, vx: 0, vy: 0 }, p2 = { x: 540, y: 200, vx: 0, vy: 0 }, b = { x: W / 2, y: H / 2, vx: 0, vy: 0 };
    const kickoff = () => { p1.x = 180; p1.y = H / 2; p1.vx = 0; p1.vy = 0; p2.x = 540; p2.y = H / 2; p2.vx = 0; p2.vy = 0; b.x = W / 2; b.y = H / 2; b.vx = 0; b.vy = 0; };
    const reset = () => { s1 = 0; s2 = 0; left = 60; kickoff(); running = true; sh.setScore(0); sh.setStatus(''); };
    const modeBtn = h('button', { onclick: () => { twoP = !twoP; modeBtn.textContent = twoP ? '👥 2P' : '🤖 1P vs AI'; reset(); } }, '🤖 1P vs AI');
    const sh = makeShell(h, 'g_soccer', lang, META.g_soccer.desc[lang], 'WASD + Space · P2: Arrows', reset, null, [modeBtn]);
    const hitBall = (pl, kick) => {
      const dx = b.x - pl.x, dy = b.y - pl.y, d = Math.hypot(dx, dy);
      if (d < 34 && d > .01) {
        const nx = dx / d, ny = dy / d, pw = kick ? 11 : 6.2;
        b.vx = nx * pw + pl.vx * .4; b.vy = ny * pw + pl.vy * .4;
        b.x = pl.x + nx * 35; b.y = pl.y + ny * 35;
      }
    };
    const tick = () => {
      if (!alive) return; raf = requestAnimationFrame(tick); if (document.hidden) return;
      f++;
      // Grass stripes
      for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? '#124f2d' : '#166137'; ctx.fillRect(i * (W / 12), 0, W / 12, H); }
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3;
      ctx.strokeRect(20, 14, W - 40, H - 28);
      ctx.beginPath(); ctx.moveTo(W / 2, 14); ctx.lineTo(W / 2, H - 14); ctx.stroke();
      ctx.beginPath(); ctx.arc(W / 2, H / 2, 54, 0, Math.PI * 2); ctx.stroke();
      // Goals
      ctx.strokeStyle = '#00e5ff'; ctx.strokeRect(4, (H - GH) / 2, 16, GH);
      ctx.strokeStyle = '#ff4d6d'; ctx.strokeRect(W - 20, (H - GH) / 2, 16, GH);
      if (running) {
        if (f % 60 === 0 && --left <= 0) { running = false; sh.setStatus(s1 > s2 ? L(lang, '🏆 You Win!', '🏆 بردی!', '🏆 فزت!') : s2 > s1 ? L(lang, 'AI/P2 Wins', 'حریف برد', 'فاز الخصم') : L(lang, 'Draw!', 'مساوی!', 'تعادل!')); }
        const sp = keys.has(' ') ? 5.8 : 4.3;
        p1.vx = ((keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0)) * sp;
        p1.vy = ((keys.has('s') ? 1 : 0) - (keys.has('w') ? 1 : 0)) * sp;
        if (twoP) {
          p2.vx = ((keys.has('arrowright') ? 1 : 0) - (keys.has('arrowleft') ? 1 : 0)) * 4.4;
          p2.vy = ((keys.has('arrowdown') ? 1 : 0) - (keys.has('arrowup') ? 1 : 0)) * 4.4;
        } else {
          const tx = b.x > W * .35 ? b.x + 18 : W - 120, ty = b.y;
          p2.vx = Math.sign(tx - p2.x) * Math.min(3.5, Math.abs(tx - p2.x) * .2);
          p2.vy = Math.sign(ty - p2.y) * Math.min(3.5, Math.abs(ty - p2.y) * .2);
        }
        [p1, p2].forEach(p => { p.x = Math.max(36, Math.min(W - 36, p.x + p.vx)); p.y = Math.max(30, Math.min(H - 30, p.y + p.vy)); });
        hitBall(p1, keys.has(' ')); hitBall(p2, false);
        b.x += b.vx; b.y += b.vy; b.vx *= 0.985; b.vy *= 0.985;
        if (b.y < 26 || b.y > H - 26) { b.vy *= -0.9; b.y = Math.max(26, Math.min(H - 26, b.y)); }
        const inGoal = b.y > (H - GH) / 2 && b.y < (H + GH) / 2;
        if (b.x < 22) { if (inGoal) { s2++; kickoff(); sh.setStatus('⚽ GOAL P2!'); } else { b.vx *= -0.9; b.x = 22; } }
        if (b.x > W - 22) { if (inGoal) { s1++; sh.setScore(s1); kickoff(); sh.setStatus('⚽ GOAL!'); } else { b.vx *= -0.9; b.x = W - 22; } }
      }
      const drawP = (p, c, lbl) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(p.x, p.y, 19, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.fillStyle = '#08121f'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(lbl, p.x, p.y + 4); };
      drawP(p1, '#00e5ff', '1'); drawP(p2, '#ff4d6d', twoP ? '2' : 'AI');
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b.x, b.y, 11, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#111'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,.6)'; rr(ctx, W / 2 - 90, 10, 180, 32, 10); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 18px monospace'; ctx.textAlign = 'center'; ctx.fillText(`${s1} - ${s2}  |  ${left}s`, W / 2, 32);
    };
    const offK = bindKeys(e => keys.add(e.key.toLowerCase()), e => keys.delete(e.key.toLowerCase()));
    tick();
    _cleanup = () => { alive = false; cancelAnimationFrame(raf); offK(); };
    return h('div', { class: 'gm-wrap' }, sh.info, sh.top, cv);
  }

  // ---------- 4. STAR VANGUARD (SPACE SHOOTER) ----------
  function shooter(h, lang) {
    const W = 560, H = 500;
    const cv = h('canvas', { class: 'gm-cv', width: W, height: H });
    const ctx = cv.getContext('2d');
    let raf = 0, alive = true, running = false, score = 0, wave = 1, hp = 3, ship = W / 2, cd = 0;
    let bullets = [], foes = [], ebull = [], parts = [], stars = Array.from({ length: 65 }, () => ({ x: Math.random() * W, y: Math.random() * H, v: .8 + Math.random() * 2 }));
    const keys = new Set();
    const spawnWave = () => {
      foes = [];
      const rows = Math.min(4, 2 + Math.floor(wave / 2)), cols = 7;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) foes.push({ x: 80 + c * 66, y: 55 + r * 44, hp: wave > 2 && r === 0 ? 2 : 1, vx: 1 + wave * .2 });
    };
    const reset = () => { score = 0; wave = 1; hp = 3; ship = W / 2; bullets = []; ebull = []; parts = []; spawnWave(); running = true; sh.setScore(0); sh.setStatus('Wave 1'); };
    const sh = makeShell(h, 'g_shooter', lang, META.g_shooter.desc[lang], 'Mouse / A-D · Space', reset);
    cv.addEventListener('mousemove', e => { const r = cv.getBoundingClientRect(); ship = Math.max(24, Math.min(W - 24, (e.clientX - r.left) * W / r.width)); });
    const tick = () => {
      if (!alive) return; raf = requestAnimationFrame(tick); if (document.hidden) return;
      ctx.fillStyle = '#050814'; ctx.fillRect(0, 0, W, H);
      stars.forEach(s => { s.y = (s.y + s.v) % H; ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(s.x, s.y, 2, 2); });
      if (running) {
        if (keys.has('arrowleft') || keys.has('a')) ship = Math.max(24, ship - 6.5);
        if (keys.has('arrowright') || keys.has('d')) ship = Math.min(W - 24, ship + 6.5);
        if (--cd <= 0 && (keys.has(' ') || true)) { bullets.push({ x: ship, y: H - 56 }); cd = 11; }
        bullets.forEach(b => b.y -= 10); ebull.forEach(b => b.y += 4.5 + wave * .2);
        let edge = false; foes.forEach(f => { f.x += f.vx; if (f.x < 30 || f.x > W - 30) edge = true; if (Math.random() < 0.002 + wave * 0.0005) ebull.push({ x: f.x, y: f.y + 16 }); });
        if (edge) foes.forEach(f => { f.vx *= -1; f.y += 14; });
        bullets = bullets.filter(b => {
          for (let i = 0; i < foes.length; i++) {
            const f = foes[i];
            if (Math.abs(b.x - f.x) < 20 && Math.abs(b.y - f.y) < 16) {
              f.hp--;
              for (let k = 0; k < 8; k++) parts.push({ x: f.x, y: f.y, vx: (Math.random() - .5) * 6, vy: (Math.random() - .5) * 6, life: 16 });
              if (f.hp <= 0) { foes.splice(i, 1); score += 25; sh.setScore(score); }
              return false;
            }
          }
          return b.y > 0;
        });
        ebull = ebull.filter(b => {
          if (Math.abs(b.x - ship) < 18 && Math.abs(b.y - (H - 42)) < 18) { hp--; if (hp <= 0) { running = false; sh.setStatus(L(lang, 'Game Over', 'باختی!', 'انتهت اللعبة')); } return false; }
          return b.y < H;
        });
        if (!foes.length) { wave++; spawnWave(); sh.setStatus('Wave ' + wave); }
        if (foes.some(f => f.y > H - 70)) { running = false; sh.setStatus(L(lang, 'Invaded!', 'شکست!', 'انتهت اللعبة')); }
      }
      // Player ship
      ctx.fillStyle = '#00e5ff'; ctx.beginPath(); ctx.moveTo(ship, H - 60); ctx.lineTo(ship - 20, H - 28); ctx.lineTo(ship + 20, H - 28); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#facc15'; bullets.forEach(b => ctx.fillRect(b.x - 2, b.y - 10, 4, 14));
      ctx.fillStyle = '#ff4d6d'; ebull.forEach(b => { ctx.beginPath(); ctx.arc(b.x, b.y, 5, 0, Math.PI * 2); ctx.fill(); });
      foes.forEach(f => { ctx.fillStyle = f.hp > 1 ? '#f59e0b' : '#a855f7'; rr(ctx, f.x - 16, f.y - 12, 32, 24, 6); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(f.x - 9, f.y - 4, 5, 5); ctx.fillRect(f.x + 4, f.y - 4, 5, 5); });
      parts = parts.filter(p => { p.x += p.vx; p.y += p.vy; p.life--; ctx.fillStyle = '#facc15'; ctx.globalAlpha = p.life / 16; ctx.fillRect(p.x, p.y, 4, 4); ctx.globalAlpha = 1; return p.life > 0; });
      ctx.fillStyle = '#ff4d6d'; ctx.font = '16px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('❤'.repeat(Math.max(0, hp)), 14, 24);
    };
    const offK = bindKeys(e => keys.add(e.key.toLowerCase()), e => keys.delete(e.key.toLowerCase()));
    tick();
    _cleanup = () => { alive = false; cancelAnimationFrame(raf); offK(); };
    return h('div', { class: 'gm-wrap' }, sh.info, sh.top, cv);
  }

  // ---------- 5. CYBER SNAKE ----------
  function snake(h, lang) {
    const N = 22, SZ = 22, W = N * SZ;
    const cv = h('canvas', { class: 'gm-cv', width: W, height: W });
    const ctx = cv.getContext('2d');
    let body = [{ x: 11, y: 11 }], dir = { x: 1, y: 0 }, nxt = dir, food = { x: 16, y: 11, gold: false }, score = 0, running = false, wrap = true, iv = 0;
    const placeFood = () => { do { food = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N), gold: Math.random() < 0.2 }; } while (body.some(s => s.x === food.x && s.y === food.y)); };
    const draw = () => {
      ctx.fillStyle = '#090e1c'; ctx.fillRect(0, 0, W, W);
      ctx.strokeStyle = 'rgba(255,255,255,.04)'; for (let i = 0; i < N; i++) { ctx.beginPath(); ctx.moveTo(i * SZ, 0); ctx.lineTo(i * SZ, W); ctx.moveTo(0, i * SZ); ctx.lineTo(W, i * SZ); ctx.stroke(); }
      ctx.fillStyle = food.gold ? '#facc15' : '#ff4d6d'; ctx.beginPath(); ctx.arc(food.x * SZ + SZ / 2, food.y * SZ + SZ / 2, SZ * .4, 0, Math.PI * 2); ctx.fill();
      body.forEach((s, i) => { ctx.fillStyle = i === 0 ? '#00ffc3' : `hsl(${180 + i * 3},85%,52%)`; rr(ctx, s.x * SZ + 2, s.y * SZ + 2, SZ - 4, SZ - 4, 5); ctx.fill(); });
    };
    const step = () => {
      if (!running || document.hidden) return;
      dir = nxt; let hx = body[0].x + dir.x, hy = body[0].y + dir.y;
      if (wrap) { hx = (hx + N) % N; hy = (hy + N) % N; }
      else if (hx < 0 || hx >= N || hy < 0 || hy >= N) { running = false; sh.setStatus(L(lang, 'Wall hit!', 'برخورد به دیوار!', 'اصطدمت!')); return; }
      if (body.some(s => s.x === hx && s.y === hy)) { running = false; sh.setStatus(L(lang, 'Game Over', 'باختی!', 'انتهت اللعبة')); return; }
      body.unshift({ x: hx, y: hy });
      if (hx === food.x && hy === food.y) { score += food.gold ? 30 : 10; sh.setScore(score); placeFood(); } else body.pop();
      draw();
    };
    const reset = () => { body = [{ x: 11, y: 11 }, { x: 10, y: 11 }]; dir = { x: 1, y: 0 }; nxt = dir; score = 0; running = true; sh.setScore(0); sh.setStatus(''); placeFood(); draw(); clearInterval(iv); iv = setInterval(step, 105); };
    const wb = h('button', { onclick: () => { wrap = !wrap; wb.textContent = wrap ? '∞ Wrap' : '▦ Walls'; } }, '∞ Wrap');
    const sh = makeShell(h, 'g_snake', lang, META.g_snake.desc[lang], 'Arrows / WASD', reset, () => { running = !running; }, [wb]);
    const offK = bindKeys(e => {
      const k = e.key.toLowerCase();
      if ((k === 'arrowup' || k === 'w') && dir.y === 0) nxt = { x: 0, y: -1 };
      if ((k === 'arrowdown' || k === 's') && dir.y === 0) nxt = { x: 0, y: 1 };
      if ((k === 'arrowleft' || k === 'a') && dir.x === 0) nxt = { x: -1, y: 0 };
      if ((k === 'arrowright' || k === 'd') && dir.x === 0) nxt = { x: 1, y: 0 };
    });
    draw();
    _cleanup = () => { clearInterval(iv); offK(); };
    return h('div', { class: 'gm-wrap' }, sh.info, sh.top, cv);
  }

  // ---------- 6. PRISM BREAKOUT ----------
  function breakout(h, lang) {
    const W = 560, H = 440;
    const cv = h('canvas', { class: 'gm-cv', width: W, height: H });
    const ctx = cv.getContext('2d');
    let raf = 0, alive = true, running = false, score = 0, lvl = 1, padW = 96, padX = W / 2 - 48, balls = [], bricks = [];
    const build = () => {
      bricks = [];
      const rows = 4 + Math.min(3, lvl), cols = 9, bw = 54, bh = 18;
      const colsPal = ['#ff4d6d', '#f59e0b', '#facc15', '#34d399', '#38bdf8', '#a855f7', '#ec4899'];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) bricks.push({ x: 18 + c * (bw + 5), y: 42 + r * (bh + 6), w: bw, h: bh, c: colsPal[r % colsPal.length] });
    };
    const reset = () => { score = 0; lvl = 1; padW = 96; balls = [{ x: W / 2, y: H - 60, vx: 3.6, vy: -4.6 }]; build(); running = true; sh.setScore(0); sh.setStatus('LVL 1'); };
    const sh = makeShell(h, 'g_breakout', lang, META.g_breakout.desc[lang], 'Mouse / A-D', reset);
    cv.addEventListener('mousemove', e => { const r = cv.getBoundingClientRect(); padX = Math.max(0, Math.min(W - padW, (e.clientX - r.left) * W / r.width - padW / 2)); });
    const tick = () => {
      if (!alive) return; raf = requestAnimationFrame(tick); if (document.hidden) return;
      ctx.fillStyle = '#090e1c'; ctx.fillRect(0, 0, W, H);
      if (running) {
        balls = balls.filter(b => {
          b.x += b.vx; b.y += b.vy;
          if (b.x < 7 || b.x > W - 7) b.vx *= -1;
          if (b.y < 7) b.vy *= -1;
          if (b.y > H - 30 && b.y < H - 14 && b.x > padX && b.x < padX + padW && b.vy > 0) {
            b.vy = -Math.abs(b.vy); b.vx = ((b.x - (padX + padW / 2)) / (padW / 2)) * 5.6;
          }
          bricks = bricks.filter(br => {
            if (b.x > br.x - 6 && b.x < br.x + br.w + 6 && b.y > br.y - 6 && b.y < br.y + br.h + 6) {
              b.vy *= -1; score += 15; sh.setScore(score);
              if (Math.random() < 0.08 && balls.length < 4) balls.push({ x: b.x, y: b.y, vx: -b.vx, vy: Math.abs(b.vy) });
              return false;
            }
            return true;
          });
          return b.y < H + 12;
        });
        if (!balls.length) { running = false; sh.setStatus(L(lang, 'Game Over', 'باختی!', 'انتهت اللعبة')); }
        if (!bricks.length) { lvl++; build(); balls = [{ x: W / 2, y: H - 60, vx: 3.8 + lvl * .3, vy: -4.8 - lvl * .2 }]; sh.setStatus('LVL ' + lvl); }
      }
      bricks.forEach(br => { ctx.fillStyle = br.c; rr(ctx, br.x, br.y, br.w, br.h, 4); ctx.fill(); });
      ctx.fillStyle = '#00e5ff'; rr(ctx, padX, H - 24, padW, 12, 6); ctx.fill();
      ctx.fillStyle = '#fff'; balls.forEach(b => { ctx.beginPath(); ctx.arc(b.x, b.y, 7, 0, Math.PI * 2); ctx.fill(); });
    };
    const offK = bindKeys(e => { if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') padX = Math.max(0, padX - 28); if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') padX = Math.min(W - padW, padX + 28); });
    build(); tick();
    _cleanup = () => { alive = false; cancelAnimationFrame(raf); offK(); };
    return h('div', { class: 'gm-wrap' }, sh.info, sh.top, cv);
  }

  // ---------- 7. 2048 NEON ----------
  function g2048(h, lang) {
    let grid = Array(16).fill(0), score = 0, prev = null;
    const board = h('div', { class: 'g2048' });
    const spawn = () => { const e = []; grid.forEach((v, i) => { if (!v) e.push(i); }); if (e.length) grid[e[Math.floor(Math.random() * e.length)]] = Math.random() < .9 ? 2 : 4; };
    const cols = { 0: '#131d35', 2: '#1e3a5f', 4: '#1d4ed8', 8: '#0284c7', 16: '#0891b2', 32: '#059669', 64: '#65a30d', 128: '#ca8a04', 256: '#ea580c', 512: '#dc2626', 1024: '#9333ea', 2048: '#db2777' };
    const paint = () => {
      board.replaceChildren(...grid.map(v => h('div', { class: 'g2048-c', style: `background:${cols[v] || '#facc15'};color:${v >= 128 ? '#fff' : '#e2e8f0'}` }, v ? String(v) : '')));
      sh.setScore(score);
    };
    const slide = row => {
      let a = row.filter(Boolean);
      for (let i = 0; i < a.length - 1; i++) if (a[i] === a[i + 1]) { a[i] *= 2; score += a[i]; a.splice(i + 1, 1); }
      while (a.length < 4) a.push(0); return a;
    };
    const move = dir => {
      const snap = [...grid], scSnap = score;
      for (let i = 0; i < 4; i++) {
        let idx = [0, 1, 2, 3].map(j => dir === 0 ? i * 4 + j : dir === 1 ? i * 4 + (3 - j) : dir === 2 ? j * 4 + i : (3 - j) * 4 + i);
        const res = slide(idx.map(x => grid[x]));
        idx.forEach((x, k) => grid[x] = res[k]);
      }
      if (snap.some((v, i) => v !== grid[i])) { prev = { g: snap, s: scSnap }; spawn(); paint(); }
    };
    const reset = () => { grid = Array(16).fill(0); score = 0; prev = null; spawn(); spawn(); paint(); sh.setStatus(''); };
    const undo = h('button', { onclick: () => { if (prev) { grid = prev.g; score = prev.s; prev = null; paint(); } } }, '↩ Undo');
    const sh = makeShell(h, 'g_2048', lang, META.g_2048.desc[lang], 'Arrows / WASD', reset, null, [undo]);
    const offK = bindKeys(e => {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') move(0);
      if (k === 'arrowright' || k === 'd') move(1);
      if (k === 'arrowup' || k === 'w') move(2);
      if (k === 'arrowdown' || k === 's') move(3);
    });
    reset();
    _cleanup = offK;
    return h('div', { class: 'gm-wrap' }, sh.info, sh.top, board,
      h('div', { class: 'gm-pad' }, h('button', { onclick: () => move(0) }, '◀'), h('button', { onclick: () => move(2) }, '▲'), h('button', { onclick: () => move(3) }, '▼'), h('button', { onclick: () => move(1) }, '▶')));
  }

  // ---------- 8. BLOCK DROP (TETRIS) ----------
  function tetris(h, lang) {
    const C = 10, R = 20, SZ = 23, W = C * SZ, H = R * SZ;
    const cv = h('canvas', { class: 'gm-cv', width: W, height: H });
    const ctx = cv.getContext('2d');
    const SHAPES = [
      [[1, 1, 1, 1]], [[1, 1], [1, 1]], [[0, 1, 0], [1, 1, 1]],
      [[1, 0, 0], [1, 1, 1]], [[0, 0, 1], [1, 1, 1]], [[0, 1, 1], [1, 1, 0]], [[1, 1, 0], [0, 1, 1]]
    ];
    const PAL = ['#00e5ff', '#facc15', '#a855f7', '#3b82f6', '#f97316', '#22c55e', '#ef4444'];
    let board = [], cur = null, score = 0, running = false, iv = 0;
    const newPiece = () => { const i = Math.floor(Math.random() * SHAPES.length); return { m: SHAPES[i], c: PAL[i], x: 3, y: 0 }; };
    const hit = (m, ox, oy) => m.some((row, ry) => row.some((v, rx) => v && (ox + rx < 0 || ox + rx >= C || oy + ry >= R || (oy + ry >= 0 && board[oy + ry][ox + rx]))));
    const rot = m => m[0].map((_, i) => m.map(r => r[i]).reverse());
    const draw = () => {
      ctx.fillStyle = '#090e1c'; ctx.fillRect(0, 0, W, H);
      board.forEach((row, y) => row.forEach((c, x) => { if (c) { ctx.fillStyle = c; rr(ctx, x * SZ + 1, y * SZ + 1, SZ - 2, SZ - 2, 3); ctx.fill(); } }));
      if (cur) {
        let gy = cur.y; while (!hit(cur.m, cur.x, gy + 1)) gy++;
        ctx.globalAlpha = 0.22; cur.m.forEach((row, ry) => row.forEach((v, rx) => { if (v) { ctx.fillStyle = cur.c; ctx.fillRect((cur.x + rx) * SZ + 1, (gy + ry) * SZ + 1, SZ - 2, SZ - 2); } }));
        ctx.globalAlpha = 1;
        cur.m.forEach((row, ry) => row.forEach((v, rx) => { if (v) { ctx.fillStyle = cur.c; rr(ctx, (cur.x + rx) * SZ + 1, (cur.y + ry) * SZ + 1, SZ - 2, SZ - 2, 3); ctx.fill(); } }));
      }
    };
    const lock = () => {
      cur.m.forEach((row, ry) => row.forEach((v, rx) => { if (v && cur.y + ry >= 0) board[cur.y + ry][cur.x + rx] = cur.c; }));
      let clr = 0; board = board.filter(row => { if (row.every(Boolean)) { clr++; return false; } return true; });
      while (board.length < R) board.unshift(Array(C).fill(0));
      if (clr) { score += [0, 100, 300, 500, 800][clr] || 800; sh.setScore(score); }
      cur = newPiece(); if (hit(cur.m, cur.x, cur.y)) { running = false; sh.setStatus(L(lang, 'Top out!', 'باختی!', 'انتهت اللعبة')); }
    };
    const drop = () => { if (!running || document.hidden) return; if (!hit(cur.m, cur.x, cur.y + 1)) cur.y++; else lock(); draw(); };
    const reset = () => { board = Array.from({ length: R }, () => Array(C).fill(0)); score = 0; cur = newPiece(); running = true; sh.setScore(0); sh.setStatus(''); draw(); clearInterval(iv); iv = setInterval(drop, 420); };
    const sh = makeShell(h, 'g_tetris', lang, META.g_tetris.desc[lang], '←/→ · ↑ Rotate · Space Drop', reset, () => { running = !running; });
    const offK = bindKeys(e => {
      if (!running || !cur) return;
      if (e.key === 'ArrowLeft' && !hit(cur.m, cur.x - 1, cur.y)) cur.x--;
      else if (e.key === 'ArrowRight' && !hit(cur.m, cur.x + 1, cur.y)) cur.x++;
      else if (e.key === 'ArrowDown') drop();
      else if (e.key === 'ArrowUp') { const r = rot(cur.m); if (!hit(r, cur.x, cur.y)) cur.m = r; }
      else if (e.key === ' ') { while (!hit(cur.m, cur.x, cur.y + 1)) cur.y++; lock(); }
      draw();
    });
    board = Array.from({ length: R }, () => Array(C).fill(0)); draw();
    _cleanup = () => { clearInterval(iv); offK(); };
    return h('div', { class: 'gm-wrap' }, sh.info, sh.top, cv);
  }

  // ---------- 9. CARD FLIP MATCH (MEMORY) ----------
  function memory(h, lang) {
    const SYMS = ['🚀', '⚡', '🔥', '💎', '🎧', '🌟', '🎮', '🏆', '🌙', '🍀', '🎯', '🪐'];
    let size = 16, deck = [], open = [], done = new Set(), moves = 0, score = 0, lock = false;
    const grid = h('div', { class: 'gmem' });
    const paint = () => {
      grid.style.gridTemplateColumns = `repeat(${size === 12 ? 4 : size === 16 ? 4 : 6}, 1fr)`;
      grid.replaceChildren(...deck.map((sym, i) => {
        const up = open.includes(i) || done.has(i);
        return h('button', {
          class: 'gmem-c' + (up ? ' up' : '') + (done.has(i) ? ' ok' : ''),
          onclick: () => {
            if (lock || up) return;
            open.push(i); paint();
            if (open.length === 2) {
              moves++; lock = true;
              const [a, b] = open;
              if (deck[a] === deck[b]) {
                done.add(a); done.add(b); score += 100; open = []; lock = false; paint();
                if (done.size === deck.length) sh.setStatus(L(lang, `🎉 Done in ${moves} moves`, `🎉 تمام! (${moves} حرکت)`, `🎉 تم (${moves})`));
              } else setTimeout(() => { open = []; lock = false; paint(); }, 650);
            }
          }
        }, up ? sym : '?');
      }));
      sh.setScore(score);
    };
    const reset = () => {
      const pairs = SYMS.slice(0, size / 2);
      deck = [...pairs, ...pairs].sort(() => Math.random() - .5);
      open = []; done = new Set(); moves = 0; score = 0; lock = false; sh.setStatus(''); paint();
    };
    const szSel = h('select', { onchange: e => { size = Number(e.target.value); reset(); } },
      h('option', { value: '12' }, '4×3'), h('option', { value: '16', selected: true }, '4×4'), h('option', { value: '24' }, '6×4'));
    const sh = makeShell(h, 'g_memory', lang, META.g_memory.desc[lang], '', reset, null, [szSel]);
    reset();
    return h('div', { class: 'gm-wrap' }, sh.info, sh.top, grid);
  }

  // ---------- 10. SKY DASH (NEON FLAPPY RUNNER) ----------
  function runner(h, lang) {
    const W = 560, H = 400;
    const cv = h('canvas', { class: 'gm-cv', width: W, height: H });
    const ctx = cv.getContext('2d');
    let raf = 0, alive = true, running = false, score = 0, y = H / 2, vy = 0, pipes = [], spawn = 0;
    const flap = () => { if (!running) reset(); else vy = -7.8; };
    const reset = () => { score = 0; y = H / 2; vy = -4; pipes = []; spawn = 10; running = true; sh.setScore(0); sh.setStatus(''); };
    const sh = makeShell(h, 'g_runner', lang, META.g_runner.desc[lang], 'Click / Space / ↑', reset);
    cv.addEventListener('pointerdown', flap);
    const tick = () => {
      if (!alive) return; raf = requestAnimationFrame(tick); if (document.hidden) return;
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#071226'); g.addColorStop(1, '#12274a');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      if (running) {
        vy += 0.36; y += vy;
        if (--spawn <= 0) { spawn = 82; pipes.push({ x: W + 20, gap: 70 + Math.random() * (H - 220), got: false }); }
        pipes = pipes.filter(p => {
          p.x -= 3.6;
          if (!p.got && p.x < 120) { p.got = true; score++; sh.setScore(score); }
          if (Math.abs(p.x - 120) < 34 && (y < p.gap || y > p.gap + 124)) { running = false; sh.setStatus(L(lang, 'Crashed!', 'برخورد!', 'اصطدام!')); }
          return p.x > -60;
        });
        if (y < 14 || y > H - 14) { running = false; sh.setStatus(L(lang, 'Crashed!', 'برخورد!', 'اصطدام!')); }
      }
      pipes.forEach(p => {
        ctx.fillStyle = '#0ea5e9'; rr(ctx, p.x - 24, 0, 48, p.gap, 6); ctx.fill();
        rr(ctx, p.x - 24, p.gap + 124, 48, H - p.gap - 124, 6); ctx.fill();
        ctx.fillStyle = '#38bdf8'; ctx.fillRect(p.x - 28, p.gap - 8, 56, 8); ctx.fillRect(p.x - 28, p.gap + 124, 56, 8);
      });
      ctx.save(); ctx.translate(120, y); ctx.rotate(Math.max(-.4, Math.min(.5, vy * .06)));
      ctx.fillStyle = '#00ffc3'; ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(-16, -12); ctx.lineTo(-10, 0); ctx.lineTo(-16, 12); ctx.closePath(); ctx.fill();
      ctx.restore();
    };
    const offK = bindKeys(e => { if (e.key === ' ' || e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') flap(); });
    tick();
    _cleanup = () => { alive = false; cancelAnimationFrame(raf); offK(); };
    return h('div', { class: 'gm-wrap' }, sh.info, sh.top, cv);
  }

  const BUILDERS = {
    g_racer: racer, g_fight: fight, g_soccer: soccer, g_shooter: shooter, g_snake: snake,
    g_breakout: breakout, g_2048: g2048, g_tetris: tetris, g_memory: memory, g_runner: runner
  };

  function renderGame(key, ctx) {
    clearCleanup();
    const fn = BUILDERS[key];
    if (!fn) return ctx.h('div', { class: 'empty' }, '—');
    return fn(ctx.h, ctx.lang || 'en');
  }

  window.ESMAIRO_GAMES = { META, renderGame, clearCleanup };
})();
