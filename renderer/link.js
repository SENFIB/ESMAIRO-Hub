// ESMAIRO Link — Offline Wi-Fi / Hotspot / Bluetooth Remote Desktop & Control UI
// Supports PC <-> Phone screen viewing, mouse/touch/keyboard/clipboard control,
// saved peers, AND touch-friendly Virtual Gamepad overlay (WASD/Arrows + action buttons).
// Zero internet required. Strictly PIN-authenticated & user opt-in.

(function () {
  'use strict';

  const LS_KEY = 'eslink_peers_v1';
  const loadPeers = () => { try { return JSON.parse(localStorage.getItem(LS_KEY) || '[]'); } catch { return []; } };
  const savePeers = arr => { try { localStorage.setItem(LS_KEY, JSON.stringify(arr.slice(0, 12))); } catch {} };
  let _cleanup = null;
  const clearCleanup = () => { if (_cleanup) { try { _cleanup(); } catch {} _cleanup = null; } };

  const TXT = {
    en: {
      title: 'ESMAIRO Link',
      sub: 'Offline Wi-Fi / Hotspot / Bluetooth Remote Screen & Control (PC ↔ Phone)',
      tab_ctrl: 'Remote Control (Connect)', tab_host: 'Host This Device (Share)',
      transport: 'Connection Mode', wifi: 'Wi-Fi / LAN', hotspot: 'Hotspot (Offline)', bt: 'Bluetooth',
      host_start: 'Start Hosting', host_stop: 'Stop Hosting', running: 'Hosting Active', stopped: 'Host Stopped',
      pin: 'Pairing PIN', regen: 'New PIN', ip_addr: 'Local Address(es)', copy: 'Copy',
      connect: 'Connect', disconnect: 'Disconnect', connected: 'Connected',
      target_ip: 'Host IP', port: 'Port', enter_pin: '6-digit PIN',
      saved_peers: 'Saved Devices', no_peers: 'No saved devices yet.',
      screen_perm: 'Share Screen', fullscreen: 'Fullscreen', gamepad: 'Gamepad',
      right_clk: 'Right Click', send_text: 'Send Text', pull_clip: 'Pull Clip', push_clip: 'Push Clip',
      bt_devices: 'Paired Bluetooth Devices', bt_scan: 'Refresh Bluetooth',
      bt_note: 'For high-FPS gaming over Bluetooth without internet: enable Bluetooth Tethering on your phone Hotspot settings, connect your PC to that Bluetooth network, then connect using the IP shown above.',
      hotspot_note: 'No router needed! Turn on Phone Hotspot or Windows Mobile Hotspot, connect the other device to it, then enter the IP & 6-digit PIN.',
      wifi_note: 'Connect both PC and Phone to the same Wi-Fi router (internet not required). Click Start Hosting on the target device, then enter its IP & PIN on the controller.'
    },
    fa: {
      title: 'ESMAIRO Link',
      sub: 'مشاهده صفحه و کنترل از راه دور آفلاین (کامپیوتر ↔ گوشی) بدون نیاز به اینترنت',
      tab_ctrl: 'کنترل دستگاه دیگر (اتصال)', tab_host: 'اشتراک این دستگاه (میزبان)',
      transport: 'روش ارتباط', wifi: 'وای‌فای / شبکه محلی', hotspot: 'هات‌اسپات (آفلاین)', bt: 'بلوتوث',
      host_start: 'شروع اشتراک', host_stop: 'توقف اشتراک', running: 'میزبان فعال است', stopped: 'میزبان متوقف است',
      pin: 'کد اتصال (PIN)', regen: 'کد جدید', ip_addr: 'آدرس‌های محلی', copy: 'کپی',
      connect: 'اتصال', disconnect: 'قطع اتصال', connected: 'متصل شد',
      target_ip: 'آدرس IP میزبان', port: 'پورت', enter_pin: 'PIN شش‌رقمی',
      saved_peers: 'دستگاه‌های ذخیره‌شده', no_peers: 'هنوز دستگاهی ذخیره نشده.',
      screen_perm: 'مجوز اشتراک صفحه', fullscreen: 'تمام‌صفحه', gamepad: 'دسته بازی',
      right_clk: 'کلیک راست', send_text: 'ارسال متن', pull_clip: 'دریافت کلیپ‌بورد', push_clip: 'ارسال کلیپ‌بورد',
      bt_devices: 'دستگاه‌های بلوتوث جفت‌شده', bt_scan: 'بروزرسانی بلوتوث',
      bt_note: 'برای کنترل و بازی با سرعت بالا از طریق بلوتوث بدون اینترنت: Bluetooth Tethering را در تنظیمات هات‌اسپات گوشی روشن کنید، سیستم را به آن متصل کنید و سپس با IP نمایش‌داده‌شده وصل شوید.',
      hotspot_note: 'بدون نیاز به مودم! هات‌اسپات گوشی یا Windows Mobile Hotspot را روشن کنید، دستگاه دوم را به آن وصل کنید و IP و کد PIN شش‌رقمی را وارد نمایید.',
      wifi_note: 'گوشی و کامپیوتر را به یک وای‌فای مشترک وصل کنید (اینترنت لازم نیست). روی دستگاه مقصد «شروع اشتراک» را بزنید و در دستگاه کنترل‌کننده IP و PIN را وارد کنید.'
    },
    ar: {
      title: 'ESMAIRO Link',
      sub: 'عرض الشاشة والتحكم عن بُعد دون إنترنت (حاسوب ↔ هاتف)',
      tab_ctrl: 'التحكم بجهاز آخر (اتصال)', tab_host: 'مشاركة هذا الجهاز (مضيف)',
      transport: 'وضع الاتصال', wifi: 'واي فاي / LAN', hotspot: 'نقطة اتصال (أوفلاين)', bt: 'بلوتوث',
      host_start: 'بدء المشاركة', host_stop: 'إيقاف المشاركة', running: 'المضيف نشط', stopped: 'المضيف متوقف',
      pin: 'رمز الإقران (PIN)', regen: 'رمز جديد', ip_addr: 'العناوين المحلية', copy: 'نسخ',
      connect: 'اتصال', disconnect: 'قطع الاتصال', connected: 'متصل',
      target_ip: 'عنوان IP للمضيف', port: 'المنفذ', enter_pin: 'PIN من 6 أرقام',
      saved_peers: 'الأجهزة المحفوظة', no_peers: 'لا توجد أجهزة محفوظة بعد.',
      screen_perm: 'مشاركة الشاشة', fullscreen: 'ملء الشاشة', gamepad: 'يد تحكم',
      right_clk: 'نقر يمين', send_text: 'إرسال نص', pull_clip: 'سحب الحافظة', push_clip: 'إرسال الحافظة',
      bt_devices: 'أجهزة البلوتوث المقترنة', bt_scan: 'تحديث البلوتوث',
      bt_note: 'للتحكم واللعب عبر البلوتوث بدون إنترنت: فعّل مشاركة الإنترنت عبر البلوتوث في الهاتف ثم اتصل باستخدام عنوان IP الظاهر.',
      hotspot_note: 'بدون راوتر! شغّل نقطة اتصال الهاتف أو الحاسوب ووصل الجهاز الآخر ثم أدخل IP ورمز PIN.',
      wifi_note: 'وصّل الهاتف والحاسوب بنفس شبكة Wi-Fi (الإنترنت غير مطلوب). شغّل الاستضافة على الجهاز الهدف ثم اتصل بالـ IP وPIN.'
    }
  };

  function render(ctx) {
    clearCleanup();
    const { h, toast, lang } = ctx;
    const t = k => (TXT[lang] && TXT[lang][k]) || TXT.en[k] || k;
    const isAndroid = /ESMAIROHubAndroid/i.test(navigator.userAgent || '');
    const api = window.api || {};

    let mode = 'ctrl';
    let transport = 'wifi';
    let hostState = { running: false, port: 48250, pin: '------', ifaces: [], clients: [], hasProjection: false };
    let conn = { active: false, baseUrl: '', token: '', peerName: '', peerPlatform: '', rtt: 0, fps: 0 };
    let peers = loadPeers();
    let btList = [];
    let frameTimer = null, fpsCounter = 0, fpsAt = Date.now();
    let padOpen = isAndroid;
    let rightClickNext = false;
    let quality = 55, scaleW = isAndroid ? 900 : 1120, targetFps = 15;
    let isDragging = false;

    const root = h('div', { class: 'lnk-studio' });
    const body = h('div', {});

    const copyTxt = async s => {
      try { await navigator.clipboard.writeText(String(s)); toast('✓ ' + t('copy')); }
      catch { if (api.clipWrite) { await api.clipWrite(String(s)); toast('✓ ' + t('copy')); } }
    };

    const stopPolling = () => {
      if (frameTimer) { clearTimeout(frameTimer); frameTimer = null; }
    };

    _cleanup = () => stopPolling();

    const postInput = async payload => {
      if (!conn.active) return;
      try {
        await fetch(`${conn.baseUrl}/api/input`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${conn.token}` },
          body: JSON.stringify(payload)
        });
      } catch {}
    };

    const refreshHost = async () => {
      if (typeof api.linkStatus === 'function') {
        try { const st = await api.linkStatus(); if (st) hostState = { ...hostState, ...st }; } catch {}
      }
      if (mode === 'host') paintBody();
    };

    const loadBt = async () => {
      if (typeof api.linkBtDevices === 'function') {
        try { const list = await api.linkBtDevices(); btList = Array.isArray(list) ? list : []; } catch { btList = []; }
        if (mode === 'host') paintBody();
      }
    };

    const paintHero = () => h('div', { class: 'lnk-hero' },
      h('div', { class: 'lnk-badge' }, '⇆'),
      h('div', { class: 'lnk-hero-txt' }, h('b', {}, t('title')), h('small', {}, t('sub'))),
      h('div', { class: 'lnk-mode-tabs' },
        h('button', { class: mode === 'ctrl' ? 'on' : '', onclick: () => { mode = 'ctrl'; paint(); } }, t('tab_ctrl')),
        h('button', { class: mode === 'host' ? 'on' : '', onclick: () => { mode = 'host'; refreshHost(); paint(); } }, t('tab_host'))
      )
    );

    const transportCard = () => h('div', { class: 'lnk-card' },
      h('h3', {}, '📡 ' + t('transport')),
      h('div', { class: 'lnk-transports' },
        ['wifi', 'hotspot', 'bt'].map(k => h('button', {
          class: transport === k ? 'on' : '',
          onclick: () => { transport = k; paintBody(); if (k === 'bt') loadBt(); }
        }, t(k)))
      ),
      h('div', { class: 'lnk-info-note' }, t(transport === 'bt' ? 'bt_note' : transport === 'hotspot' ? 'hotspot_note' : 'wifi_note'))
    );

    const paintHost = () => {
      const portIn = h('input', { type: 'number', value: String(hostState.port || 48250), style: 'max-width:120px' });
      const ifaces = Array.isArray(hostState.ifaces) ? hostState.ifaces : [];
      body.replaceChildren(
        h('div', { class: 'lnk-grid' },
          transportCard(),
          h('div', { class: 'lnk-card' },
            h('h3', {}, h('span', { class: 'lnk-status-dot' + (hostState.running ? ' on' : '') }), hostState.running ? t('running') : t('stopped')),
            h('div', { class: 'lnk-row' },
              h('label', { style: 'font-size:12px;color:var(--mu)' }, t('port')),
              portIn,
              hostState.running
                ? h('button', { onclick: async () => { if (api.linkStop) hostState = await api.linkStop() || { ...hostState, running: false }; paintBody(); } }, '■ ' + t('host_stop'))
                : h('button', { class: 'pr', onclick: async () => {
                  if (typeof api.linkStart !== 'function') { toast('Host unavailable on this build'); return; }
                  const r = await api.linkStart(Number(portIn.value) || 48250);
                  if (r && r.ok) hostState = { ...hostState, ...r };
                  else toast((r && r.error) || 'Failed to start');
                  paintBody();
                } }, '▶ ' + t('host_start')),
              isAndroid && typeof api.linkRequestScreen === 'function' ? h('button', {
                onclick: async () => { await api.linkRequestScreen(); toast('Screen share permission requested'); setTimeout(refreshHost, 1200); }
              }, '📺 ' + t('screen_perm')) : null
            ),
            h('div', { class: 'lnk-pin-box' },
              h('div', {}, h('small', { style: 'display:block;color:var(--mu);font-size:11px' }, t('pin')), h('span', { class: 'lnk-pin-num' }, hostState.pin || '------')),
              hostState.running && api.linkRegenPin ? h('button', { onclick: async () => { hostState = { ...hostState, ...(await api.linkRegenPin()) }; paintBody(); } }, '↻ ' + t('regen')) : null
            ),
            h('div', { class: 'lnk-ip-list' },
              h('small', { style: 'color:var(--mu);font-size:11.5px' }, t('ip_addr')),
              ifaces.length
                ? ifaces.map(ifc => h('div', { class: 'lnk-ip-pill' },
                  h('span', {}, `${ifc.address || ifc.ip || '—'}:${hostState.port || 48250} (${ifc.name || 'LAN'})`),
                  h('button', { onclick: () => copyTxt(`${ifc.address || ifc.ip || ''}:${hostState.port || 48250}`) }, t('copy'))
                ))
                : h('div', { class: 'lnk-ip-pill' }, h('span', {}, '— (Connect Wi-Fi or turn on Hotspot)'))
            ),
            hostState.clients && hostState.clients.length ? h('small', { style: 'color:#34d399;font-weight:700' }, `✓ ${hostState.clients.length} connected client(s)`) : null
          ),
          transport === 'bt' || isAndroid ? h('div', { class: 'lnk-card' },
            h('h3', {}, 'ᛒ ' + t('bt_devices')),
            h('div', { class: 'lnk-row' }, h('button', { onclick: loadBt }, '↻ ' + t('bt_scan'))),
            btList.length
              ? btList.map(d => h('div', { class: 'lnk-peer' }, h('span', {}, d.name || 'Device'), h('small', { style: 'direction:ltr;color:var(--mu)' }, d.address || '')))
              : h('small', { style: 'color:var(--mu)' }, isAndroid ? 'Tap Refresh Bluetooth to list paired devices.' : 'Enable Bluetooth Tethering on your phone to link via Bluetooth IP.')
          ) : null
        )
      );
    };

    const paintCtrl = () => {
      const ipIn = h('input', { placeholder: '192.168.1.10', value: peers[0] ? peers[0].ip : '', dir: 'ltr' });
      const portIn = h('input', { type: 'number', value: peers[0] ? String(peers[0].port || 48250) : '48250', style: 'max-width:105px', dir: 'ltr' });
      const pinIn = h('input', { placeholder: t('enter_pin'), maxlength: '6', style: 'max-width:130px;font-family:monospace;letter-spacing:2px', dir: 'ltr' });
      const imgEl = h('img', { class: 'lnk-screen', alt: 'Remote screen', draggable: 'false' });
      const metricsEl = h('span', { class: 'lnk-metrics' }, conn.active ? '0 fps · 0 ms' : 'Offline');
      const wrap = h('div', { class: 'lnk-screen-wrap' });

      const mapPos = ev => {
        const rect = imgEl.getBoundingClientRect();
        if (!rect.width || !rect.height) return { x: 0.5, y: 0.5 };
        return {
          x: Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width)),
          y: Math.max(0, Math.min(1, (ev.clientY - rect.top) / rect.height))
        };
      };

      imgEl.addEventListener('pointerdown', ev => {
        if (!conn.active) return;
        ev.preventDefault();
        isDragging = true;
        const p = mapPos(ev);
        const btn = (rightClickNext || ev.button === 2) ? 'right' : 'left';
        rightClickNext = false;
        postInput({ type: 'down', x: p.x, y: p.y, btn });
      });
      imgEl.addEventListener('pointermove', ev => {
        if (!conn.active || !isDragging) return;
        const p = mapPos(ev);
        postInput({ type: 'move', x: p.x, y: p.y });
      });
      imgEl.addEventListener('pointerup', ev => {
        if (!conn.active || !isDragging) return;
        isDragging = false;
        const p = mapPos(ev);
        postInput({ type: 'up', x: p.x, y: p.y, btn: ev.button === 2 ? 'right' : 'left' });
      });
      imgEl.addEventListener('contextmenu', ev => {
        ev.preventDefault();
        if (!conn.active) return;
        const p = mapPos(ev);
        postInput({ type: 'click', x: p.x, y: p.y, btn: 'right' });
      });
      imgEl.addEventListener('wheel', ev => {
        if (!conn.active) return;
        ev.preventDefault();
        postInput({ type: 'wheel', delta: ev.deltaY < 0 ? 120 : -120 });
      }, { passive: false });

      const gBtn = (lbl, key, cls = '') => h('button', {
        type: 'button', class: 'lnk-gbtn ' + cls,
        onpointerdown: e => { e.preventDefault(); e.stopPropagation(); if (key === 'lmb' || key === 'rmb') postInput({ type: 'click', x: 0.5, y: 0.5, btn: key === 'rmb' ? 'right' : 'left' }); else postInput({ type: 'key', key, dir: 'down' }); },
        onpointerup: e => { e.preventDefault(); e.stopPropagation(); if (key !== 'lmb' && key !== 'rmb') postInput({ type: 'key', key, dir: 'up' }); }
      }, lbl);

      const padOverlay = () => !padOpen ? null : h('div', { class: 'lnk-pad' },
        h('div', { class: 'lnk-dpad' },
          h('span', { class: 'lnk-gbtn blank' }), gBtn('W', 'w'), h('span', { class: 'lnk-gbtn blank' }),
          gBtn('A', 'a'), gBtn('S', 's'), gBtn('D', 'd'),
          h('span', { class: 'lnk-gbtn blank' }), gBtn('↓', 'down'), h('span', { class: 'lnk-gbtn blank' })
        ),
        h('div', { class: 'lnk-abxy' },
          gBtn('ESC', 'esc'), gBtn('SHIFT', 'shift'), gBtn('R', 'r'),
          gBtn('E', 'e'), gBtn('F', 'f'), gBtn('LMB', 'lmb', 'fire'),
          gBtn('SPC', 'space', 'fire'), gBtn('ENT', 'enter'), gBtn('RMB', 'rmb')
        )
      );

      let activeBlobUrl = null;
      const pumpFrame = async () => {
        if (!conn.active) return;
        const t0 = Date.now();
        try {
          const res = await fetch(`${conn.baseUrl}/api/frame?w=${scaleW}&q=${quality}&t=${encodeURIComponent(conn.token)}&_=${t0}`);
          if (res.ok) {
            const blob = await res.blob();
            const nextUrl = URL.createObjectURL(blob);
            imgEl.src = nextUrl;
            if (activeBlobUrl) URL.revokeObjectURL(activeBlobUrl);
            activeBlobUrl = nextUrl;
            conn.rtt = Date.now() - t0;
            fpsCounter++;
            const now = Date.now();
            if (now - fpsAt >= 1000) {
              conn.fps = Math.round(fpsCounter * 1000 / (now - fpsAt));
              fpsCounter = 0; fpsAt = now;
            }
            metricsEl.textContent = `${conn.fps} fps · ${conn.rtt} ms`;
          }
        } catch {
          metricsEl.textContent = 'Reconnecting…';
        }
        if (conn.active) {
          const delay = Math.max(16, Math.round(1000 / targetFps) - (Date.now() - t0));
          frameTimer = setTimeout(pumpFrame, delay);
        }
      };

      const doConnect = async () => {
        const ip = ipIn.value.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
        const port = Number(portIn.value) || 48250;
        const pin = pinIn.value.trim();
        if (!ip || !pin) { toast('Enter IP & 6-digit PIN'); return; }
        const base = `http://${ip}:${port}`;
        try {
          const r = await fetch(`${base}/api/pair`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ pin, name: isAndroid ? 'Android Phone' : 'Windows PC' })
          });
          const j = await r.json();
          if (!r.ok || !j.ok) { toast(j.error || 'Pairing failed'); return; }
          conn = { active: true, baseUrl: base, token: j.token, peerName: j.name || ip, peerPlatform: j.platform || '', rtt: 0, fps: 0 };
          peers = [{ ip, port, name: j.name || ip }, ...peers.filter(p => p.ip !== ip || p.port !== port)];
          savePeers(peers);
          toast(`✓ ${t('connected')}: ${conn.peerName}`);
          paintBody();
          setTimeout(pumpFrame, 50);
        } catch {
          toast('Cannot reach host. Check Wi-Fi / Hotspot / Firewall.');
        }
      };

      const doDisconnect = () => {
        conn.active = false;
        stopPolling();
        if (activeBlobUrl) { URL.revokeObjectURL(activeBlobUrl); activeBlobUrl = null; }
        paintBody();
      };

      wrap.replaceChildren(
        conn.active ? imgEl : h('div', { class: 'lnk-empty' }, '⇆ Enter the Host IP & 6-digit Pairing PIN above, then tap Connect.'),
        conn.active ? padOverlay() : null
      );

      body.replaceChildren(
        h('div', { class: 'lnk-grid' },
          transportCard(),
          h('div', { class: 'lnk-card' },
            h('h3', {}, h('span', { class: 'lnk-status-dot' + (conn.active ? ' on' : '') }), conn.active ? `${t('connected')} · ${conn.peerName}` : t('connect')),
            h('div', { class: 'lnk-row' }, ipIn, portIn, pinIn),
            h('div', { class: 'lnk-row' },
              conn.active
                ? h('button', { onclick: doDisconnect }, '■ ' + t('disconnect'))
                : h('button', { class: 'pr', onclick: doConnect }, '⇆ ' + t('connect')),
              h('select', { onchange: e => { quality = Number(e.target.value); } },
                [['40', 'Fast (40%)'], ['55', 'Balanced (55%)'], ['80', 'HD (80%)']].map(([v, l]) => h('option', { value: v, selected: String(quality) === v }, l))
              ),
              h('select', { onchange: e => { targetFps = Number(e.target.value); } },
                [['8', '8 FPS'], ['15', '15 FPS'], ['24', '24 FPS'], ['30', '30 FPS (Game)']].map(([v, l]) => h('option', { value: v, selected: String(targetFps) === v }, l))
              )
            ),
            h('small', { style: 'color:var(--mu);font-size:11.5px' }, t('saved_peers')),
            peers.length
              ? peers.map(p => h('div', { class: 'lnk-peer', onclick: () => { ipIn.value = p.ip; portIn.value = String(p.port || 48250); pinIn.focus(); } },
                h('span', {}, p.name || p.ip),
                h('small', { style: 'direction:ltr;color:var(--mu)' }, `${p.ip}:${p.port || 48250}`)
              ))
              : h('small', { style: 'color:var(--mu)' }, t('no_peers'))
          )
        ),
        h('div', { class: 'lnk-stage-card', style: 'margin-top:10px' },
          h('div', { class: 'lnk-stage-bar' },
            h('button', { class: padOpen ? 'on' : '', onclick: () => { padOpen = !padOpen; paintBody(); } }, '🎮 ' + t('gamepad')),
            h('button', { class: rightClickNext ? 'on' : '', onclick: () => { rightClickNext = !rightClickNext; paintBody(); } }, '🖱 ' + t('right_clk')),
            h('button', { onclick: () => { const s = prompt('Type text to send:'); if (s) postInput({ type: 'text', text: s }); } }, '⌨ ' + t('send_text')),
            h('button', { onclick: () => postInput({ type: 'key', key: 'esc' }) }, 'Esc'),
            h('button', { onclick: () => postInput({ type: 'key', key: 'win' }) }, 'Win/Home'),
            h('button', { onclick: () => postInput({ type: 'combo', keys: ['alt', 'tab'] }) }, 'Alt+Tab'),
            h('button', { onclick: async () => { if (!conn.active) return; try { const r = await fetch(`${conn.baseUrl}/api/clip`, { headers: { Authorization: `Bearer ${conn.token}` } }); const j = await r.json(); if (j && j.text) { await copyTxt(j.text); } } catch {} } }, '⤓ ' + t('pull_clip')),
            h('button', { onclick: async () => { if (!conn.active) return; try { const txt = await (api.clipRead ? api.clipRead() : navigator.clipboard.readText()); await fetch(`${conn.baseUrl}/api/clip`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${conn.token}` }, body: JSON.stringify({ text: String(txt || '') }) }); toast('✓ Sent'); } catch {} } }, '⤒ ' + t('push_clip')),
            h('button', { onclick: () => { if (wrap.requestFullscreen) wrap.requestFullscreen().catch(() => {}); } }, '⛶ ' + t('fullscreen')),
            metricsEl
          ),
          wrap
        )
      );

      if (conn.active) setTimeout(pumpFrame, 40);
    };

    const paintBody = () => { if (mode === 'host') paintHost(); else paintCtrl(); };
    const paint = () => { root.replaceChildren(paintHero(), body); paintBody(); };
    paint();
    return root;
  }

  window.ESMAIRO_LINK = { render, clearCleanup };
})();
