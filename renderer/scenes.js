// ESMAIRO Hub — 36 Truly Distinct Artistic & Mathematical Visualizers (Zero Clones!)
// Freezes 100% motionless when music is paused (0% movement, near-0% CPU/GPU).
(() => {
  'use strict';
  const BASE = window.SENFX;
  if (!BASE) return;
  const TAU = Math.PI * 2;
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;

  // Each entry has a UNIQUE algorithm + native EN / FA / AR names!
  const SCENES = [
    { k: 'art_spiro', en: 'Spirograph Web', fa: 'تار اسپیروگراف', ar: 'شبكة سبيروغراف',
      draw(g, w, h, t) {
        g.fillStyle = '#070a14'; g.fillRect(0, 0, w, h);
        const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.34, r = R * 0.36, d = R * 0.58;
        for (let k = 0; k < 3; k++) {
          g.beginPath(); g.strokeStyle = `hsla(${190 + k * 55 + t * 18},92%,65%,0.75)`; g.lineWidth = 1.6;
          for (let i = 0; i <= 260; i++) {
            const a = i * 0.08 + t * (0.4 + k * 0.15);
            const x = cx + (R - r) * Math.cos(a) + d * Math.cos(((R - r) / r) * a + k);
            const y = cy + (R - r) * Math.sin(a) - d * Math.sin(((R - r) / r) * a + k);
            i ? g.lineTo(x, y) : g.moveTo(x, y);
          }
          g.stroke();
        }
      } },
    { k: 'art_lissa', en: 'Lissajous Knot', fa: 'گره لیساژو', ar: 'عقدة ليساجو',
      draw(g, w, h, t) {
        g.fillStyle = '#050811'; g.fillRect(0, 0, w, h);
        const cx = w / 2, cy = h / 2, rx = w * 0.36, ry = h * 0.38;
        for (let l = 0; l < 4; l++) {
          g.beginPath(); g.strokeStyle = `hsla(${280 + l * 32 + t * 15},90%,66%,0.75)`; g.lineWidth = 2;
          for (let i = 0; i <= 220; i++) {
            const a = i / 220 * TAU;
            const x = cx + Math.sin(a * (3 + l * 0.02) + t * 0.7) * rx;
            const y = cy + Math.sin(a * 4 + t * 0.5 + l * 0.4) * ry;
            i ? g.lineTo(x, y) : g.moveTo(x, y);
          }
          g.stroke();
        }
      } },
    { k: 'art_fibo', en: 'Fibonacci Bloom', fa: 'شکوفه فیبوناچی', ar: 'زهرة فيبوناتشي',
      draw(g, w, h, t) {
        g.fillStyle = '#080614'; g.fillRect(0, 0, w, h);
        const cx = w / 2, cy = h / 2, sc = Math.min(w, h) * 0.026, ga = 2.3999632;
        for (let i = 1; i < 220; i++) {
          const r = sc * Math.sqrt(i), a = i * ga + t * 0.35;
          const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
          const rad = 1.6 + (i / 220) * 5 + Math.sin(t * 3 + i * 0.15) * 1.4;
          g.fillStyle = `hsl(${(i * 1.7 + t * 40) % 360},88%,64%)`;
          g.beginPath(); g.arc(x, y, Math.max(0.8, rad), 0, TAU); g.fill();
        }
      } },
    { k: 'art_rose', en: 'Polar Rose', fa: 'گل رز قطبی', ar: 'الوردة القطبية',
      draw(g, w, h, t) {
        g.fillStyle = '#0b0410'; g.fillRect(0, 0, w, h);
        const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.41;
        for (let p = 0; p < 5; p++) {
          const k = 3 + p;
          g.beginPath(); g.strokeStyle = `hsla(${315 + p * 26 + t * 14},90%,66%,0.65)`; g.lineWidth = 1.8;
          for (let i = 0; i <= 240; i++) {
            const a = i / 240 * TAU;
            const rr = R * Math.cos(k * a + t * (0.4 + p * 0.1));
            const x = cx + rr * Math.cos(a), y = cy + rr * Math.sin(a);
            i ? g.lineTo(x, y) : g.moveTo(x, y);
          }
          g.stroke();
        }
      } },
    { k: 'art_eclipse', en: 'Solar Eclipse', fa: 'خورشیدگرفتگی', ar: 'كسوف الشمس',
      draw(g, w, h, t) {
        g.fillStyle = '#020208'; g.fillRect(0, 0, w, h);
        const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.24;
        for (let i = 0; i < 64; i++) {
          const a = i / 64 * TAU + t * 0.12;
          const len = R * (1.28 + 0.35 * Math.sin(i * 3.7 + t * 2.1));
          const gr = g.createLinearGradient(cx + Math.cos(a) * R, cy + Math.sin(a) * R, cx + Math.cos(a) * len, cy + Math.sin(a) * len);
          gr.addColorStop(0, 'rgba(255,190,80,0.85)'); gr.addColorStop(1, 'rgba(255,80,20,0)');
          g.strokeStyle = gr; g.lineWidth = 4;
          g.beginPath(); g.moveTo(cx + Math.cos(a) * R * 0.96, cy + Math.sin(a) * R * 0.96); g.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len); g.stroke();
        }
        g.fillStyle = '#000'; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
        g.strokeStyle = 'rgba(255,230,170,0.9)'; g.lineWidth = 2.5; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.stroke();
      } },
    { k: 'art_lightning', en: 'Plasma Arcs', fa: 'آذرخش پلاسما', ar: 'برق البلازما',
      draw(g, w, h, t) {
        g.fillStyle = '#040612'; g.fillRect(0, 0, w, h);
        const cx = w / 2, cy = h / 2;
        const glow = g.createRadialGradient(cx, cy, 4, cx, cy, Math.min(w, h) * 0.48);
        glow.addColorStop(0, 'rgba(120,210,255,0.45)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = glow; g.fillRect(0, 0, w, h);
        for (let b = 0; b < 7; b++) {
          const base = b / 7 * TAU + t * 0.55;
          g.beginPath(); g.strokeStyle = b % 2 ? '#7dd3fc' : '#c084fc'; g.lineWidth = 2.1;
          g.moveTo(cx, cy);
          let x = cx, y = cy, rad = Math.min(w, h) * 0.42;
          for (let s = 1; s <= 12; s++) {
            const jit = Math.sin(t * 14 + b * 7 + s * 3.1) * 16;
            x = cx + Math.cos(base) * (rad * s / 12) - Math.sin(base) * jit;
            y = cy + Math.sin(base) * (rad * s / 12) + Math.cos(base) * jit;
            g.lineTo(x, y);
          }
          g.stroke();
        }
        g.fillStyle = '#e0f2fe'; g.beginPath(); g.arc(cx, cy, 10 + Math.sin(t * 7) * 3, 0, TAU); g.fill();
      } },
    { k: 'art_ecg', en: 'Heartbeat Pulse', fa: 'ضربان نبض نئونی', ar: 'نبض القلب',
      draw(g, w, h, t) {
        g.fillStyle = '#030d0b'; g.fillRect(0, 0, w, h);
        g.strokeStyle = 'rgba(16,185,129,0.12)'; g.lineWidth = 1;
        for (let x = 0; x < w; x += 28) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
        for (let y = 0; y < h; y += 28) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
        g.beginPath(); g.strokeStyle = '#34d399'; g.lineWidth = 3;
        for (let x = 0; x <= w; x += 3) {
          const p = ((x / w * 3.2 - t * 0.7) % 1 + 1) % 1;
          let off = 0;
          if (p > 0.42 && p < 0.45) off = -h * 0.08;
          else if (p >= 0.45 && p < 0.49) off = h * 0.14;
          else if (p >= 0.49 && p < 0.54) off = -h * 0.34;
          else if (p >= 0.54 && p < 0.59) off = h * 0.2;
          else if (p >= 0.66 && p < 0.74) off = -h * 0.1 * Math.sin((p - 0.66) / 0.08 * Math.PI);
          const y = h / 2 + off;
          x ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.stroke();
      } },
    { k: 'art_radar', en: 'Sonar Radar', fa: 'رادار سونار', ar: 'رادار السونار',
      draw(g, w, h, t) {
        g.fillStyle = '#020b09'; g.fillRect(0, 0, w, h);
        const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.42;
        g.strokeStyle = 'rgba(52,211,153,0.28)'; g.lineWidth = 1.4;
        for (let i = 1; i <= 4; i++) { g.beginPath(); g.arc(cx, cy, R * i / 4, 0, TAU); g.stroke(); }
        g.beginPath(); g.moveTo(cx - R, cy); g.lineTo(cx + R, cy); g.moveTo(cx, cy - R); g.lineTo(cx, cy + R); g.stroke();
        const ang = t * 1.4;
        for (let s = 0; s < 16; s++) {
          g.strokeStyle = `rgba(52,211,153,${(1 - s / 16) * 0.4})`; g.lineWidth = 3;
          g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(ang - s * 0.04) * R, cy + Math.sin(ang - s * 0.04) * R); g.stroke();
        }
        for (let b = 0; b < 6; b++) {
          const ba = b * 1.15 + 0.4, br = R * (0.25 + (b * 0.13) % 0.68);
          const diff = ((ang - ba) % TAU + TAU) % TAU;
          const fade = Math.max(0.15, 1 - diff / 2.6);
          g.fillStyle = `rgba(110,231,183,${fade})`;
          g.beginPath(); g.arc(cx + Math.cos(ba) * br, cy + Math.sin(ba) * br, 4 + fade * 3, 0, TAU); g.fill();
        }
      } },
    { k: 'art_hex', en: 'Honeycomb Pulse', fa: 'کندوی شش‌ضلعی', ar: 'خلية النحل',
      draw(g, w, h, t) {
        g.fillStyle = '#0c0804'; g.fillRect(0, 0, w, h);
        const r = 24, dx = r * 1.5, dy = r * Math.sqrt(3), cx = w / 2, cy = h / 2;
        for (let col = -1; col <= w / dx + 1; col++) for (let row = -1; row <= h / dy + 1; row++) {
          const x = col * dx, y = row * dy + (col & 1 ? dy / 2 : 0);
          const dist = Math.hypot(x - cx, y - cy);
          const p = 0.5 + 0.5 * Math.sin(dist * 0.045 - t * 3);
          g.strokeStyle = `hsla(${30 + p * 35},95%,${42 + p * 28}%,${0.35 + p * 0.65})`;
          g.lineWidth = 1.6; g.beginPath();
          for (let i = 0; i < 6; i++) {
            const a = i * Math.PI / 3;
            const px = x + Math.cos(a) * (r * (0.72 + p * 0.22)), py = y + Math.sin(a) * (r * (0.72 + p * 0.22));
            i ? g.lineTo(px, py) : g.moveTo(px, py);
          }
          g.closePath(); g.stroke();
        }
      } },
    { k: 'art_pendulum', en: 'Pendulum Wave', fa: 'موج آونگ‌ها', ar: 'موجة البندول',
      draw(g, w, h, t) {
        g.fillStyle = '#060812'; g.fillRect(0, 0, w, h);
        const n = 18;
        for (let i = 0; i < n; i++) {
          const x = w * (0.1 + 0.8 * i / (n - 1));
          const len = h * (0.28 + 0.025 * i);
          const ang = Math.sin(t * (1.2 + i * 0.14)) * 0.45;
          const bx = x + Math.sin(ang) * len, by = h * 0.08 + Math.cos(ang) * len;
          g.strokeStyle = 'rgba(200,220,255,0.28)'; g.lineWidth = 1.2;
          g.beginPath(); g.moveTo(x, h * 0.08); g.lineTo(bx, by); g.stroke();
          g.fillStyle = `hsl(${180 + i * 10},90%,65%)`;
          g.beginPath(); g.arc(bx, by, 7, 0, TAU); g.fill();
        }
      } },
    { k: 'art_moire', en: 'Moire Interference', fa: 'تداخل موآره', ar: 'تداخل مواريه',
      draw(g, w, h, t) {
        g.fillStyle = '#07070f'; g.fillRect(0, 0, w, h);
        const c1x = w * (0.5 + Math.cos(t * 0.6) * 0.16), c1y = h * (0.5 + Math.sin(t * 0.4) * 0.14);
        const c2x = w * (0.5 - Math.cos(t * 0.5) * 0.16), c2y = h * (0.5 - Math.sin(t * 0.7) * 0.14);
        g.lineWidth = 1.5;
        for (let r = 10; r < Math.max(w, h) * 0.65; r += 12) {
          g.strokeStyle = 'rgba(56,189,248,0.42)'; g.beginPath(); g.arc(c1x, c1y, r, 0, TAU); g.stroke();
          g.strokeStyle = 'rgba(232,121,249,0.42)'; g.beginPath(); g.arc(c2x, c2y, r, 0, TAU); g.stroke();
        }
      } },
    { k: 'art_gears', en: 'Clockwork Gears', fa: 'چرخ‌دنده‌های زمان', ar: 'تروس الساعة',
      draw(g, w, h, t) {
        g.fillStyle = '#0f0c0a'; g.fillRect(0, 0, w, h);
        const gear = (cx, cy, r, teeth, ang, col) => {
          g.save(); g.translate(cx, cy); g.rotate(ang); g.strokeStyle = col; g.fillStyle = 'rgba(245,158,11,0.12)'; g.lineWidth = 2.4;
          g.beginPath();
          for (let i = 0; i < teeth * 2; i++) {
            const a = i / (teeth * 2) * TAU, rr = i % 2 ? r : r * 0.84;
            i ? g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
          }
          g.closePath(); g.fill(); g.stroke();
          g.beginPath(); g.arc(0, 0, r * 0.32, 0, TAU); g.stroke();
          g.restore();
        };
        gear(w * 0.36, h * 0.48, Math.min(w, h) * 0.24, 14, t * 0.4, '#fbbf24');
        gear(w * 0.62, h * 0.48, Math.min(w, h) * 0.17, 10, -t * 0.56 + 0.3, '#f97316');
        gear(w * 0.54, h * 0.74, Math.min(w, h) * 0.12, 8, t * 0.7, '#38bdf8');
      } },
    { k: 'art_circspec', en: 'Circular Spectrum', fa: 'طیف صوتی دایره‌ای', ar: 'الطيف الدائري',
      draw(g, w, h, t) {
        g.fillStyle = '#070612'; g.fillRect(0, 0, w, h);
        const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.22, n = 64;
        for (let i = 0; i < n; i++) {
          const a = i / n * TAU - Math.PI / 2;
          const v = 0.25 + 0.75 * Math.abs(Math.sin(t * 3.1 + i * 0.28) * Math.cos(t * 1.4 - i * 0.17));
          const len = R * (0.18 + v * 0.9);
          g.strokeStyle = `hsl(${(i / n * 360 + t * 50) % 360},92%,62%)`; g.lineWidth = 4; g.lineCap = 'round';
          g.beginPath(); g.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.lineTo(cx + Math.cos(a) * (R + len), cy + Math.sin(a) * (R + len)); g.stroke();
        }
        g.fillStyle = '#0f172a'; g.beginPath(); g.arc(cx, cy, R * 0.92, 0, TAU); g.fill();
      } },
    { k: 'art_kaleido', en: 'Crystal Kaleidoscope', fa: 'زیبابین کریستالی', ar: 'مشكال بلوري',
      draw(g, w, h, t) {
        g.fillStyle = '#05040d'; g.fillRect(0, 0, w, h);
        const cx = w / 2, cy = h / 2, m = Math.min(w, h) * 0.42;
        g.save(); g.translate(cx, cy);
        for (let s = 0; s < 12; s++) {
          g.save(); g.rotate(s * TAU / 12 + t * 0.18);
          for (let j = 0; j < 4; j++) {
            const x = m * (0.2 + 0.18 * j + 0.08 * Math.sin(t * 1.5 + j));
            const y = m * 0.14 * Math.cos(t * 1.1 + j * 1.6);
            g.fillStyle = `hsla(${(j * 65 + s * 20 + t * 40) % 360},90%,62%,0.48)`;
            g.beginPath(); g.moveTo(x, y); g.lineTo(x + 26, y - 16); g.lineTo(x + 12, y + 26); g.closePath(); g.fill();
          }
          g.restore();
        }
        g.restore();
      } },
    { k: 'art_accretion', en: 'Black Hole Halo', fa: 'هاله سیاه‌چاله', ar: 'هالة الثقب الأسود',
      draw(g, w, h, t) {
        g.fillStyle = '#010105'; g.fillRect(0, 0, w, h);
        const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.17;
        for (let i = 0; i < 40; i++) {
          const rad = R * (1.2 + i * 0.045);
          g.strokeStyle = `hsla(${20 + i * 1.4},100%,${55 + Math.sin(t * 2 + i) * 15}%,${0.55 - i * 0.011})`;
          g.lineWidth = 3;
          g.beginPath(); g.ellipse(cx, cy, rad * 1.5, rad * 0.42, -0.14, 0, TAU); g.stroke();
        }
        g.strokeStyle = 'rgba(255,220,160,0.85)'; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, R * 1.06, 0, TAU); g.stroke();
        g.fillStyle = '#000'; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
      } },
    { k: 'art_ribbon', en: 'Silk Wave Ribbon', fa: 'روبان ابریشمی موج', ar: 'شريط الموجة الحريري',
      draw(g, w, h, t) {
        g.fillStyle = '#070414'; g.fillRect(0, 0, w, h);
        for (let k = 0; k < 14; k++) {
          g.beginPath(); g.strokeStyle = `hsla(${195 + k * 9 + t * 20},90%,62%,0.42)`; g.lineWidth = 2.2;
          for (let x = 0; x <= w; x += 6) {
            const y = h / 2 + Math.sin(x * 0.01 + t * 1.6 + k * 0.24) * h * 0.22 + Math.cos(x * 0.005 - t + k * 0.1) * h * 0.1;
            x ? g.lineTo(x, y) : g.moveTo(x, y);
          }
          g.stroke();
        }
      } },
    { k: 'art_stained', en: 'Stained Glass', fa: 'شیشه‌رنگی موزاییک', ar: 'الزجاج الملون',
      draw(g, w, h, t) {
        const cols = 8, rows = 5, cw = w / cols, ch = h / rows;
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          const x = c * cw, y = r * ch;
          const h1 = (c * 41 + r * 67 + t * 24) % 360;
          g.fillStyle = `hsl(${h1},72%,${34 + 14 * Math.sin(t + c + r)}%)`;
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + cw, y); g.lineTo(x + cw / 2, y + ch / 2); g.closePath(); g.fill();
          g.fillStyle = `hsl(${(h1 + 38) % 360},72%,30%)`;
          g.beginPath(); g.moveTo(x + cw, y); g.lineTo(x + cw, y + ch); g.lineTo(x + cw / 2, y + ch / 2); g.closePath(); g.fill();
          g.fillStyle = `hsl(${(h1 + 85) % 360},72%,36%)`;
          g.beginPath(); g.moveTo(x, y + ch); g.lineTo(x + cw, y + ch); g.lineTo(x + cw / 2, y + ch / 2); g.closePath(); g.fill();
          g.fillStyle = `hsl(${(h1 + 140) % 360},72%,26%)`;
          g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + ch); g.lineTo(x + cw / 2, y + ch / 2); g.closePath(); g.fill();
        }
        g.strokeStyle = '#090b12'; g.lineWidth = 2;
        for (let r = 0; r <= rows; r++) { g.beginPath(); g.moveTo(0, r * ch); g.lineTo(w, r * ch); g.stroke(); }
        for (let c = 0; c <= cols; c++) { g.beginPath(); g.moveTo(c * cw, 0); g.lineTo(c * cw, h); g.stroke(); }
      } },
    { k: 'art_tree', en: 'Fractal Tree', fa: 'درخت فراکتال', ar: 'الشجرة الكسورية',
      draw(g, w, h, t) {
        g.fillStyle = '#070a12'; g.fillRect(0, 0, w, h);
        const branch = (x, y, len, ang, d) => {
          if (d <= 0 || len < 4) return;
          const nx = x + Math.cos(ang) * len, ny = y + Math.sin(ang) * len;
          g.strokeStyle = d > 3 ? '#c084fc' : `hsl(${150 + d * 24 + t * 25},85%,62%)`;
          g.lineWidth = d * 1.1; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
          const sw = 0.36 + 0.14 * Math.sin(t * 0.9 + d);
          branch(nx, ny, len * 0.72, ang - sw, d - 1);
          branch(nx, ny, len * 0.72, ang + sw, d - 1);
        };
        branch(w / 2, h * 0.92, Math.min(w, h) * 0.25, -Math.PI / 2, 8);
      } },
    { k: 'art_circuit', en: 'Cyber Circuit', fa: 'مدار سایبری', ar: 'دائرة سايبر',
      draw(g, w, h, t) {
        g.fillStyle = '#020b14'; g.fillRect(0, 0, w, h);
        const n = 14;
        for (let i = 0; i < n; i++) {
          const y = h * (0.08 + 0.84 * i / (n - 1));
          g.strokeStyle = 'rgba(14,165,233,0.25)'; g.lineWidth = 1.6;
          g.beginPath(); g.moveTo(0, y); g.lineTo(w * 0.35, y); g.lineTo(w * 0.42, y + (i % 2 ? 14 : -14)); g.lineTo(w, y + (i % 2 ? 14 : -14)); g.stroke();
          const px = ((t * (90 + i * 18) + i * 110) % (w + 40)) - 20;
          g.fillStyle = i % 3 === 0 ? '#34d399' : '#38bdf8';
          g.beginPath(); g.arc(px, px < w * 0.38 ? y : y + (i % 2 ? 14 : -14), 3.4, 0, TAU); g.fill();
        }
      } },
    { k: 'art_laser', en: 'Concert Lasers', fa: 'لیزر کنسرت', ar: 'ليزر الحفل',
      draw(g, w, h, t) {
        g.fillStyle = '#03010a'; g.fillRect(0, 0, w, h);
        g.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 12; i++) {
          const sx = w * (i % 2 ? 0.15 : 0.85), sy = h;
          const ex = w * (0.5 + Math.sin(t * (1.2 + i * 0.17) + i) * 0.55);
          g.strokeStyle = `hsla(${(i * 32 + t * 50) % 360},100%,60%,0.42)`; g.lineWidth = 4;
          g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, 0); g.stroke();
        }
        g.globalCompositeOperation = 'source-over';
      } },
    { k: 'art_lantern', en: 'Floating Lanterns', fa: 'فانوس‌های آسمان', ar: 'الفوانيس الطائرة',
      draw(g, w, h, t) {
        const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#070b1a'); bg.addColorStop(1, '#261420');
        g.fillStyle = bg; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 24; i++) {
          const x = ((i * 97.3) % w) + Math.sin(t * 0.7 + i) * 14;
          const y = h - (((t * (18 + (i % 5) * 6) + i * 53) % (h + 60)) - 30);
          const sz = 7 + (i % 4) * 4;
          const gr = g.createRadialGradient(x, y, 1, x, y, sz * 2.2);
          gr.addColorStop(0, 'rgba(255,220,120,0.95)'); gr.addColorStop(0.5, 'rgba(251,146,60,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = gr; g.beginPath(); g.arc(x, y, sz * 2.2, 0, TAU); g.fill();
          g.fillStyle = '#fde68a'; g.fillRect(x - sz * 0.35, y - sz * 0.5, sz * 0.7, sz);
        }
      } },
    { k: 'art_jelly', en: 'Cosmic Jellyfish', fa: 'عروس‌دریایی کیهانی', ar: 'قنديل البحر الكوني',
      draw(g, w, h, t) {
        g.fillStyle = '#030816'; g.fillRect(0, 0, w, h);
        const cx = w / 2 + Math.sin(t * 0.6) * w * 0.14, cy = h * 0.4 + Math.cos(t * 0.9) * 16;
        const R = Math.min(w, h) * 0.16;
        const gr = g.createRadialGradient(cx, cy, 4, cx, cy, R * 1.4);
        gr.addColorStop(0, 'rgba(232,121,249,0.9)'); gr.addColorStop(1, 'rgba(56,189,248,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R * 1.2, Math.PI, 0); g.fill();
        for (let i = 0; i < 8; i++) {
          const sx = cx - R + i * (R * 2 / 7);
          g.beginPath(); g.strokeStyle = `hsla(${270 + i * 14},90%,68%,0.7)`; g.lineWidth = 2;
          g.moveTo(sx, cy);
          for (let s = 1; s <= 12; s++) g.lineTo(sx + Math.sin(t * 2.8 + i + s * 0.45) * (s * 2.4), cy + s * 10);
          g.stroke();
        }
      } },
    { k: 'art_tornado', en: 'Vortex Funnel', fa: 'گردباد نورانی', ar: 'دوامة الضوء',
      draw(g, w, h, t) {
        g.fillStyle = '#07060f'; g.fillRect(0, 0, w, h);
        const cx = w / 2;
        for (let i = 0; i < 28; i++) {
          const f = i / 28, y = h * (0.1 + 0.8 * f);
          const rx = Math.min(w, h) * (0.06 + (1 - f) * 0.34);
          g.strokeStyle = `hsla(${200 + f * 120 + t * 20},85%,62%,${0.25 + (1 - f) * 0.55})`;
          g.lineWidth = 2;
          g.beginPath(); g.ellipse(cx + Math.sin(t * 2.2 + i * 0.3) * 14, y, rx, rx * 0.24, 0, 0, TAU); g.stroke();
        }
      } },
    { k: 'art_comets', en: 'Meteor Shower', fa: 'بارش شهابی', ar: 'زخة شهب',
      draw(g, w, h, t) {
        g.fillStyle = '#020410'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 16; i++) {
          const p = ((t * (0.45 + (i % 4) * 0.14) + i * 0.17) % 1);
          const sx = (i * 137 % w) * 1.15 - w * 0.05;
          const x = sx - p * w * 0.55, y = p * h * 1.15 - h * 0.08;
          const gr = g.createLinearGradient(x, y, x + 70, y - 48);
          gr.addColorStop(0, '#fff'); gr.addColorStop(0.3, '#38bdf8'); gr.addColorStop(1, 'rgba(56,189,248,0)');
          g.strokeStyle = gr; g.lineWidth = 2.6;
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + 70, y - 48); g.stroke();
        }
      } },
    { k: 'art_chess', en: 'Perspective Floor', fa: 'صفحه پرسپکتیو نئونی', ar: 'أرضية المنظور',
      draw(g, w, h, t) {
        g.fillStyle = '#05040d'; g.fillRect(0, 0, w, h);
        const hy = h * 0.42;
        for (let r = 0; r < 14; r++) {
          const f = ((r + (t * 1.5) % 1) / 14);
          const y1 = hy + Math.pow(f, 2) * (h - hy), y2 = hy + Math.pow(Math.min(1, f + 1 / 14), 2) * (h - hy);
          for (let c = -6; c < 6; c++) {
            const on = (r + c + Math.floor(t * 1.5)) & 1;
            g.fillStyle = on ? `rgba(124,58,237,${0.25 + f * 0.7})` : `rgba(14,165,233,${0.12 + f * 0.25})`;
            const x1 = w / 2 + c * f * w * 0.18, x2 = w / 2 + (c + 1) * f * w * 0.18;
            const x3 = w / 2 + (c + 1) * (f + 1 / 14) * w * 0.18, x4 = w / 2 + c * (f + 1 / 14) * w * 0.18;
            g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y1); g.lineTo(x3, y2); g.lineTo(x4, y2); g.closePath(); g.fill();
          }
        }
      } },
    { k: 'art_caustics', en: 'Pool Caustics', fa: 'بازتاب نور آب', ar: 'انعاكس ضوء الماء',
      draw(g, w, h, t) {
        g.fillStyle = '#032030'; g.fillRect(0, 0, w, h);
        g.strokeStyle = 'rgba(125,211,252,0.34)'; g.lineWidth = 2;
        for (let i = 0; i < 16; i++) {
          const cx = ((i * 89) % w) + Math.sin(t + i) * 26;
          const cy = ((i * 53) % h) + Math.cos(t * 0.8 + i) * 22;
          g.beginPath();
          for (let a = 0; a <= TAU + 0.1; a += 0.3) {
            const r = 34 + 14 * Math.sin(a * 3 + t * 2 + i);
            a === 0 ? g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r) : g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
          }
          g.stroke();
        }
      } },
    { k: 'art_eqmirror', en: 'Mirror Equalizer', fa: 'اکولایزر آینه‌ای', ar: 'معادل صوتي مرآتي',
      draw(g, w, h, t) {
        g.fillStyle = '#090910'; g.fillRect(0, 0, w, h);
        const n = 36, bw = (w - 36) / n;
        for (let i = 0; i < n; i++) {
          const v = 0.14 + 0.86 * Math.abs(Math.sin(t * 3.8 + i * 0.33) * Math.cos(t * 1.9 - i * 0.12));
          const bh = v * h * 0.42;
          g.fillStyle = `hsl(${(i / n * 160 + 180 + t * 30) % 360},90%,60%)`;
          g.fillRect(18 + i * bw + 1, h / 2 - bh, bw - 3, bh);
          g.globalAlpha = 0.45;
          g.fillRect(18 + i * bw + 1, h / 2 + 2, bw - 3, bh * 0.72);
          g.globalAlpha = 1;
        }
      } },
    { k: 'art_bubbles', en: 'Iridescent Bubbles', fa: 'حباب‌های رنگین‌کمانی', ar: 'فقاعات قزحية',
      draw(g, w, h, t) {
        g.fillStyle = '#080e1c'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 22; i++) {
          const r = 14 + (i % 5) * 10;
          const x = ((i * 93.7) % w) + Math.sin(t * 0.8 + i) * 20;
          const y = h + r - (((t * (26 + (i % 4) * 10) + i * 71) % (h + r * 2)));
          g.strokeStyle = `hsla(${(i * 35 + t * 40) % 360},90%,72%,0.75)`; g.lineWidth = 2;
          g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
          g.fillStyle = 'rgba(255,255,255,0.45)';
          g.beginPath(); g.arc(x - r * 0.32, y - r * 0.32, r * 0.2, 0, TAU); g.fill();
        }
      } },
    { k: 'art_origami', en: 'Geometric Origami', fa: 'اوریگامی هندسی', ar: 'أوريغامي هندسي',
      draw(g, w, h, t) {
        g.fillStyle = '#0a0a12'; g.fillRect(0, 0, w, h);
        const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.36;
        for (let i = 0; i < 12; i++) {
          const a1 = i * TAU / 12 + t * 0.3, a2 = a1 + TAU / 12;
          g.fillStyle = `hsla(${(i * 30 + t * 25) % 360},80%,${46 + 18 * Math.sin(t * 2 + i)}%,0.65)`;
          g.beginPath(); g.moveTo(cx, cy);
          g.lineTo(cx + Math.cos(a1) * R, cy + Math.sin(a1) * R);
          g.lineTo(cx + Math.cos(a2) * R * (0.65 + 0.35 * Math.sin(t * 1.4 + i)), cy + Math.sin(a2) * R * (0.65 + 0.35 * Math.sin(t * 1.4 + i)));
          g.closePath(); g.fill();
        }
      } },
    { k: 'art_prism', en: 'Prism Light Split', fa: 'تجزیه نور منشور', ar: 'تشتيت ضوء المنشور',
      draw(g, w, h, t) {
        g.fillStyle = '#05050a'; g.fillRect(0, 0, w, h);
        const cx = w * 0.45, cy = h * 0.52, r = Math.min(w, h) * 0.22;
        g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 5;
        g.beginPath(); g.moveTo(0, cy + 28); g.lineTo(cx - r * 0.45, cy - 6); g.stroke();
        const cols = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#6366f1', '#c084fc'];
        cols.forEach((c, i) => {
          g.strokeStyle = c; g.lineWidth = 5;
          g.beginPath(); g.moveTo(cx + r * 0.4, cy - 6 + i * 3);
          g.lineTo(w, cy - 85 + i * 32 + Math.sin(t * 1.5 + i) * 14); g.stroke();
        });
        g.fillStyle = 'rgba(255,255,255,0.08)'; g.strokeStyle = '#e2e8f0'; g.lineWidth = 2.5;
        g.beginPath(); g.moveTo(cx, cy - r); g.lineTo(cx + r * 0.95, cy + r * 0.72); g.lineTo(cx - r * 0.95, cy + r * 0.72); g.closePath(); g.fill(); g.stroke();
      } },
    { k: 'art_constel', en: 'Star Constellation', fa: 'صورت فلکی متصل', ar: 'كوكبة النجوم',
      draw(g, w, h, t) {
        g.fillStyle = '#030510'; g.fillRect(0, 0, w, h);
        const pts = Array.from({ length: 34 }, (_, i) => ({
          x: ((i * 113) % w) + Math.sin(t * 0.6 + i * 1.3) * 26,
          y: ((i * 79) % h) + Math.cos(t * 0.5 + i * 0.9) * 22
        }));
        const maxD = Math.min(w, h) * 0.28;
        for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
          const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
          if (d < maxD) { g.strokeStyle = `rgba(147,197,253,${(1 - d / maxD) * 0.55})`; g.lineWidth = 1; g.beginPath(); g.moveTo(pts[i].x, pts[i].y); g.lineTo(pts[j].x, pts[j].y); g.stroke(); }
        }
        g.fillStyle = '#e0f2fe';
        pts.forEach(p => { g.beginPath(); g.arc(p.x, p.y, 2.5, 0, TAU); g.fill(); });
      } },
    { k: 'art_dunes', en: 'Desert Sound Dunes', fa: 'تپه‌های صوتی کویر', ar: 'كثبان الصوت',
      draw(g, w, h, t) {
        const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#1e1b4b'); bg.addColorStop(0.55, '#c2410c'); bg.addColorStop(1, '#451a03');
        g.fillStyle = bg; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 6; i++) {
          const base = h * (0.42 + i * 0.1);
          g.fillStyle = `hsl(${22 + i * 4},${65 - i * 5}%,${48 - i * 7}%)`;
          g.beginPath(); g.moveTo(0, h);
          for (let x = 0; x <= w; x += 12) g.lineTo(x, base + Math.sin(x * 0.008 + t * (0.4 + i * 0.08) + i * 2) * 26);
          g.lineTo(w, h); g.closePath(); g.fill();
        }
      } },
    { k: 'art_dna_2d', en: 'Neon Helix Wave', fa: 'مارپیچ نئونی دوبعدی', ar: 'الحلزون النيوني',
      draw(g, w, h, t) {
        g.fillStyle = '#050814'; g.fillRect(0, 0, w, h);
        const n = 28, cy = h / 2, amp = h * 0.28;
        for (let i = 0; i < n; i++) {
          const x = w * (0.06 + 0.88 * i / (n - 1)), ph = t * 2 + i * 0.35;
          const y1 = cy + Math.sin(ph) * amp, y2 = cy - Math.sin(ph) * amp;
          g.strokeStyle = 'rgba(148,163,184,0.35)'; g.lineWidth = 1.6;
          g.beginPath(); g.moveTo(x, y1); g.lineTo(x, y2); g.stroke();
          g.fillStyle = '#38bdf8'; g.beginPath(); g.arc(x, y1, 5 + Math.cos(ph) * 2, 0, TAU); g.fill();
          g.fillStyle = '#f472b6'; g.beginPath(); g.arc(x, y2, 5 - Math.cos(ph) * 2, 0, TAU); g.fill();
        }
      } },
    { k: 'art_compass', en: 'Celestial Rings', fa: 'حلقه‌های افلاک', ar: 'الحلقات السماوية',
      draw(g, w, h, t) {
        g.fillStyle = '#050712'; g.fillRect(0, 0, w, h);
        const cx = w / 2, cy = h / 2;
        for (let i = 1; i <= 7; i++) {
          const r = Math.min(w, h) * 0.055 * i, a = t * (i % 2 ? 0.5 : -0.38) * (1 + i * 0.08);
          g.strokeStyle = `hsla(${175 + i * 24},90%,65%,0.65)`; g.lineWidth = 2.4;
          g.beginPath(); g.arc(cx, cy, r, a, a + TAU * 0.72); g.stroke();
          g.fillStyle = '#fff';
          g.beginPath(); g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3.2, 0, TAU); g.fill();
        }
      } },
    { k: 'art_snow', en: 'Crystal Snowflakes', fa: 'دانه‌های بلور برف', ar: 'بلورات الثلج',
      draw(g, w, h, t) {
        g.fillStyle = '#040a1a'; g.fillRect(0, 0, w, h);
        const drawFlake = (x, y, r, rot) => {
          g.save(); g.translate(x, y); g.rotate(rot); g.strokeStyle = 'rgba(224,242,254,0.8)'; g.lineWidth = 1.6;
          for (let i = 0; i < 6; i++) {
            g.rotate(TAU / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r);
            g.moveTo(0, -r * 0.6); g.lineTo(-r * 0.25, -r * 0.8);
            g.moveTo(0, -r * 0.6); g.lineTo(r * 0.25, -r * 0.8);
            g.stroke();
          }
          g.restore();
        };
        for (let i = 0; i < 14; i++) {
          const r = 10 + (i % 4) * 5;
          const x = ((i * 119) % w) + Math.sin(t * 0.9 + i) * 18;
          const y = ((t * (22 + i * 2) + i * 67) % (h + 50)) - 25;
          drawFlake(x, y, r, t * (i % 2 ? 0.5 : -0.5) + i);
        }
      } },
    { k: 'art_pulse_grid', en: 'Matrix Sound Tiles', fa: 'کاشی‌های صوتی ماتریکس', ar: 'بلاطات الصوت',
      draw(g, w, h, t) {
        g.fillStyle = '#05050a'; g.fillRect(0, 0, w, h);
        const cols = 16, rows = 9, cw = w / cols, ch = h / rows;
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          const v = 0.5 + 0.5 * Math.sin(c * 0.5 + t * 2.4) * Math.cos(r * 0.7 - t * 1.9);
          g.fillStyle = `hsla(${150 + v * 160},90%,${25 + v * 40}%,${0.25 + v * 0.75})`;
          g.fillRect(c * cw + 3, r * ch + 3, cw - 6, ch - 6);
        }
      } },
    { k: 'art_plasma', en: 'Aurora Plasma Field', fa: 'میدان پلاسمای رنگی', ar: 'حقل البلازما',
      draw(g, w, h, t) {
        const s = 18;
        for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) {
          const v = Math.sin(x * 0.015 + t) + Math.sin(y * 0.02 - t * 0.8) + Math.sin((x + y) * 0.01 + t * 1.3);
          g.fillStyle = `hsl(${(v * 60 + 210 + t * 30) % 360},85%,${42 + v * 8}%)`;
          g.fillRect(x, y, s, s);
        }
      } }
  ];

  const BASEN = BASE.count;
  function make(idx, canvas, playing) {
    const sc = SCENES[idx];
    let raf = 0, alive = true, last = 0, t = 0, drawn = false;
    const paint = () => {
      const rw = (canvas.clientWidth || 600) * (window.SEN_ECO ? 0.5 : 0.68);
      const rh = (canvas.clientHeight || 300) * (window.SEN_ECO ? 0.5 : 0.68);
      const scF = Math.min(1, 720 / Math.max(1, rw));
      const cw = Math.max(240, Math.round(rw * scF)), ch = Math.max(120, Math.round(rh * scF));
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
      const ctx = canvas.getContext('2d');
      if (ctx) sc.draw(ctx, cw, ch, t);
    };
    const frame = now => {
      raf = 0;
      if (!alive || !canvas.isConnected) { alive = false; return; }
      const pl = typeof playing === 'function' ? playing() : !!playing;
      if (!pl || document.hidden) {
        if (!drawn) { paint(); drawn = true; }
        raf = setTimeout(() => { raf = 0; if (alive) raf = requestAnimationFrame(frame); }, document.hidden ? 3000 : 1000);
        return;
      }
      if (last && now - last < (window.SEN_ECO ? 110 : 45)) {
        raf = setTimeout(() => { raf = 0; if (alive) raf = requestAnimationFrame(frame); }, Math.max(1, (window.SEN_ECO ? 110 : 45) - (now - last) - 8));
        return;
      }
      raf = requestAnimationFrame(frame);
      if (last) t += clamp((now - last) / 1000, 0, 0.06);
      last = now;
      paint(); drawn = true;
    };
    paint(); drawn = true;
    raf = requestAnimationFrame(frame);
    const destroy = () => { alive = false; if (raf) { try { clearTimeout(raf); } catch {} cancelAnimationFrame(raf); raf = 0; } };
    return Object.assign(destroy, { destroy });
  }

  const META_NEW = SCENES.map(s => ({ k: s.k, name: s.en, fa: s.fa, ar: s.ar }));
  window.SENFX = {
    count: BASEN + SCENES.length,
    meta: [...BASE.meta, ...META_NEW],
    create(canvas, spec, playing) {
      if (typeof spec === 'number' && spec >= BASEN && spec < BASEN + SCENES.length) return make(spec - BASEN, canvas, playing);
      return BASE.create(canvas, spec, playing);
    }
  };
})();
