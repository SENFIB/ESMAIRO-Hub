// DOM-level phone regression tests. Run with jsdom@26 in NODE_PATH.
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { JSDOM } = require('jsdom');
const source = readFileSync(join(__dirname, '../renderer/comms.js'), 'utf8');
const tick = () => new Promise(resolve => setTimeout(resolve, 0));

function setup() {
  const dom = new JSDOM('<!doctype html><html class="is-android"><body><main></main></body></html>', { url: 'https://example.test/', runScripts: 'outside-only' });
  const { window: w } = dom;
  w.EsmairoAndroidHub = {};
  w.h = (tag, attrs = {}, ...children) => {
    const el = w.document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (key === 'class') el.className = value;
      else if (key === 'html') el.innerHTML = value;
      else if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2), value);
      else if (value !== false && value != null) el.setAttribute(key, value === true ? '' : value);
    }
    for (const child of children.flat()) if (child != null && child !== false) el.append(child.nodeType ? child : w.document.createTextNode(child));
    return el;
  };
  const contacts = Array.from({ length: 250 }, (_, i) => ({ id: String(i), name: `Person ${i}`, number: `0912${String(i).padStart(7, '0')}` }));
  const messages = Array.from({ length: 150 }, (_, i) => ({ id: String(i), threadId: String(i), address: `Number ${i}`, body: `message ${i}`, date: Date.now() - i, type: 1 }));
  let resolveSend, sends = 0;
  w.api = {
    phonePermStatus: async () => ({ contacts: true, callLog: true, callPhone: true, phoneState: true, sms: true, sendSms: true }),
    getSims: async () => [{ subId: 1, slotNum: 1, label: 'SIM 1' }, { subId: 2, slotNum: 2, label: 'SIM 2' }],
    getContacts: async () => contacts, getCallLogs: async () => [], getSmsList: async () => messages,
    placeCall() {}, sendSmsDirect: () => { sends++; return new Promise(resolve => { resolveSend = resolve; }); }
  };
  w.eval(source);
  const ctx = { h: w.h, toast() {}, lang: 'en' };
  return { w, ctx, messages, main: w.document.querySelector('main'), resolveSend: value => resolveSend(value), sends: () => sends, close: () => dom.window.close() };
}
function clickText(root, text) {
  const button = [...root.querySelectorAll('button')].find(b => b.textContent.trim() === text);
  assert.ok(button, `button not found: ${text}`);
  button.click();
}
function input(w, el, value) {
  el.value = value;
  el.dispatchEvent(new w.Event('input', { bubbles: true }));
}

test('contact list pages and search keeps the input focused', async () => {
  const { w, ctx, main, close } = setup();
  try {
    main.replaceChildren(w.ESMAIRO_COMMS.renderPhone(ctx));
    await tick(); await tick();
    clickText(main, 'Contacts (250)');
    assert.equal(main.querySelectorAll('.cm-list .cm-card').length, 100);
    clickText(main, 'Show more (100/250)');
    assert.equal(main.querySelectorAll('.cm-list .cm-card').length, 200);
    const search = main.querySelector('input[type=search]'); search.focus();
    input(w, search, 'Person 23');
    assert.equal(w.document.activeElement, search);
    assert.equal(main.querySelectorAll('.cm-list .cm-card').length, 11);
    input(w, search, 'Person 234');
    assert.equal(main.querySelectorAll('.cm-list .cm-card').length, 1);
  } finally { close(); }
});

test('message drafts survive SIM switching and concurrent send is suppressed', async () => {
  const x = setup();
  try {
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderSms(x.ctx));
    await tick(); await tick();
    assert.equal(x.main.querySelectorAll('.cm-list > .cm-msg').length, 100);
    clickText(x.main, 'Show more (100/150)');
    assert.equal(x.main.querySelectorAll('.cm-list > .cm-msg').length, 150);
    clickText(x.main, '＋ New SMS');
    input(x.w, x.main.querySelector('input[type=tel]'), '09123456789');
    input(x.w, x.main.querySelector('textarea'), 'Hello from phone');
    clickText(x.main, 'SIM 2');
    assert.equal(x.main.querySelector('input[type=tel]').value, '09123456789');
    assert.equal(x.main.querySelector('textarea').value, 'Hello from phone');
    clickText(x.main, '➤ Send');
    clickText(x.main, '➤ Send');
    assert.equal(x.sends(), 1);
    x.resolveSend({ ok: true });
    await tick();
    assert.ok(x.main.querySelector('input[type=search]'));
  } finally { x.close(); }
});

test('chat input retains a draft when changing SIM and after selecting messages', async () => {
  const { w, ctx, main, close } = setup();
  try {
    main.replaceChildren(w.ESMAIRO_COMMS.renderSms(ctx));
    await tick(); await tick();
    main.querySelector('.cm-list > .cm-msg').click();
    input(w, main.querySelector('.cm-composer input'), 'Unsent draft');
    clickText(main, 'SIM 2');
    assert.equal(main.querySelector('.cm-composer input').value, 'Unsent draft');
    main.querySelector('.cm-msg-list input[type=checkbox]').click();
    assert.equal(main.querySelector('.cm-composer input').value, 'Unsent draft');
  } finally { close(); }
});

test('Android shell preserves scroll on refresh and flushes pending changes on background', async () => {
  const dom = new JSDOM('<!doctype html><html class="is-android"><body><div id="app"></div></body></html>', { url: 'https://example.test/', runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window;
  let saved = 0, branding, pinnedTool, pinUnsupported = false, rootChecks = 0; const pinRequests = [];
  w.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {} });
  w.EsmairoAndroidHub = {};
  w.api = new Proxy({
    onBrandingChanged: fn => { branding = fn; },
    pinToolShortcut: async (key, label) => { pinnedTool = [key, label]; pinRequests.push(key); return pinUnsupported ? {ok:false,error:'unsupported'} : {ok:true}; },
    saveNow: async () => { saved++; },
    save: async () => { saved++; },
    boot: async () => ({ pop: [], license: { licensed: true }, appVersion: '2.17.0' }),
    load: async () => null,
    launcherGetMode: async () => ({ mode: 'app', isDefault: false, platform: 'android' }),
    checkPowerRoot: () => { rootChecks++; },
    phonePermStatus: async () => ({contacts:true,callLog:true,callPhone:true,phoneState:true,sms:true,sendSms:true}),
    getContacts: async () => [], getCallLogs: async () => [], getSmsList: async () => [], getSims: async () => [],
    dmList: async () => ({ jobs: [], cfg: {}, speedHist: [] }),
    monStatic: async () => ({}), monLive: async () => null, pricingRefresh: async () => null,
    json: async () => ({ error: 'offline' })
  }, { get(target, key) { if (key in target) return target[key]; return key.startsWith('on') ? () => {} : async () => null; } });
  try {
    for (const file of ['fx.js', 'scenes.js', 'fx3d.js', 'tools.js', 'office.js', 'link.js', 'comms.js', 'app.js']) {
      let src = readFileSync(join(__dirname, '../renderer', file), 'utf8');
      if (file === 'app.js') src = src.replace(/\}\)\(\);\s*$/, 'window.__testMedia = { MP, render, toggleFsEl, icon, addStore };\n})();');
      w.eval(src);
    }
    await tick(); await tick();
    assert.ok(w.document.querySelector('#app main'), 'shell should render');
    assert.deepEqual(pinRequests, [], 'opening the Hub requests no launcher shortcuts');
    const modulePins = [...w.document.querySelectorAll('.home-module-pin')];
    assert.deepEqual(modulePins.map(b => b.dataset.shortcut), ['essms','esphone','browser','downloads']);
    assert.ok(modulePins.every(b => b.getAttribute('aria-label')));
    for (const button of modulePins) { button.click(); await tick(); }
    assert.deepEqual(pinRequests, ['essms','esphone','browser','downloads'], 'only explicit clicks request their respective shortcuts');
    assert.equal(w.document.documentElement.lang, 'fa');
    w.document.querySelector('header .lang-pill:not(.mp-pill)').click();
    w.document.querySelector('.language-choice[lang=en]').click(); await tick();
    assert.equal(rootChecks,1);
    assert.equal(w.document.querySelector('.home-library-link'),null);
    assert.equal(w.document.querySelector('.home-power'),null, 'unverified root is hidden');
    w.__esmairoPowerRootChanged(true);
    assert.ok(w.document.querySelector('.home-power'), 'root-granted phone shows power menu');
    w.__esmairoPowerRootChanged(false);
    assert.equal(w.document.querySelector('.home-power'),null, 'root-denied phone hides power menu');
    // A normal upward scroll at the bottom of a communication tool is not Home.
    const swipeUp = () => {
      const target = w.document.querySelector('#app main');
      const start = new w.Event('touchstart', {bubbles:true});
      Object.defineProperty(start, 'touches', {value:[{clientX:100,clientY:w.innerHeight-30}]});
      target.dispatchEvent(start);
      const end = new w.Event('touchend', {bubbles:true});
      Object.defineProperty(end, 'changedTouches', {value:[{clientX:100,clientY:w.innerHeight-110}]});
      target.dispatchEvent(end);
    };
    for (const key of ['esphone','essms']) {
      w.__esmairoOpenTab(key); await tick(); await tick(); swipeUp();
      assert.ok(w.document.querySelector(key === 'esphone' ? '.cm-phone' : '.cm-sms'), key + ' remains open after swipe');
    }
    w.api.apps = async () => [{id:'com.example.game',name:'Game',icon:'https://example.test/icon.png'}];
    const legacyIcon = w.__testMedia.icon({type:'store',path:'com.example.game',name:'Game'},48);
    await tick(); await tick();
    assert.equal(legacyIcon.querySelector('img').getAttribute('src'),'https://example.test/icon.png');
    w.__esmairoOpenTab('tools');
    const pin = [...w.document.querySelectorAll('.tool-pin')].find(el => /Date Converter/i.test(el.getAttribute('aria-label')));
    assert.ok(pin, 'calendar has a shortcut action'); pin.click(); await tick();
    assert.equal(pinnedTool[0], 'calendar');
    w.__esmairoOpenTab('calendar');
    assert.ok(w.document.querySelector('.tool-add-shortcut'), 'shortcut is available inside the tool');
    w.document.querySelector('.tool-add-shortcut').click(); await tick();
    assert.equal(pinnedTool[0], 'calendar');
    w.__esmairoOpenTab('tools');
    pinUnsupported = true;
    const fallback = [...w.document.querySelectorAll('.tool-pin')].find(el => /Weather/i.test(el.getAttribute('aria-label')));
    assert.ok(fallback); fallback.click(); await tick();
    w.__esmairoGoHome();
    assert.ok(w.document.querySelector('[data-widget="tool:weather"]'), 'unsupported launcher falls back to Hub home');
    w.__esmairoOpenTab('settings');
    let main = w.document.querySelector('#app main');
    main.scrollTop = 180;
    w.document.querySelector('#app nav').scrollLeft = 70;
    branding({ en: 'Test', fa: 'تست', ar: 'اختبار' });
    main = w.document.querySelector('#app main');
    assert.equal(main.scrollTop, 180);
    assert.equal(w.document.querySelector('#app nav').scrollLeft, 70);
    const theme = [...main.querySelectorAll('select')].find(x => [...x.options].some(o => o.value === 'auto') && [...x.options].some(o => o.value === 'dark'));
    assert.ok(theme);
    theme.value = 'auto'; theme.dispatchEvent(new w.Event('change', { bubbles: true }));
    assert.equal(w.document.querySelector('#app main').scrollTop, 180, 'settings change retains scroll');
    for (const key of ['compass', 'qibla', 'pray']) {
      w.__esmairoOpenTab(key);
      assert.ok(w.document.querySelector('#app main').textContent.length > 20, key + ' opens');
      await tick(); await tick();
    }
    w.__esmairoOpenTab('essheet');
    assert.ok(w.document.documentElement.classList.contains('tool-workspace-full'), 'tools default to fullscreen');
    assert.ok(w.document.querySelector('[data-rc="99,25"]'), 'new sheet starts with 100 rows and 26 columns');
    w.document.querySelector('.tool-full-toggle').click();
    assert.ok(!w.document.documentElement.classList.contains('tool-workspace-full'));
    w.document.querySelector('.tool-full-toggle').click();
    assert.ok(w.document.documentElement.classList.contains('tool-workspace-full'));
    assert.equal(w.document.querySelector('.tool-full-toggle').getAttribute('aria-pressed'), 'true');
    w.__esmairoHandleBack();
    assert.ok(w.document.documentElement.classList.contains('tool-workspace-full'), 'other tools default to fullscreen');
    w.__esmairoOpenTab('essheet');
    assert.ok(w.document.documentElement.classList.contains('tool-workspace-full'), 'fullscreen preference is restored for the original tool');
    w.document.querySelector('.tool-full-toggle').click();
    assert.ok(!w.document.documentElement.classList.contains('tool-workspace-full'));
    const tabs = w.document.querySelectorAll('.off-rtab');
    assert.ok(tabs.length > 1);
    tabs[1].click();
    w.__esmairoHandleBack();
    assert.ok(w.document.querySelector('.off-rtab').classList.contains('on'), 'back restores previous ribbon');
    w.__esmairoHandleBack();
    assert.ok(w.document.querySelector('#app main').textContent.includes('Prayer'), 'back restores previous tool');
    w.__esmairoOpenTab('video');
    w.__testMedia.MP.video.native = true; w.__testMedia.render();
    const originalTimeout = w.setTimeout;
    w.setTimeout = (fn, ms, ...args) => originalTimeout(fn, ms === 2500 ? 20 : ms, ...args);
    w.__testMedia.toggleFsEl('vw');
    await new Promise(r => setTimeout(r, 40));
    assert.ok(w.document.querySelector('#vw').classList.contains('idle'), 'native fullscreen controls hide');
    w.__esmairoInlineVideoTouch();
    assert.ok(!w.document.querySelector('#vw').classList.contains('idle'), 'native surface tap reveals controls');
    await new Promise(r => setTimeout(r, 40));
    assert.ok(w.document.querySelector('#vw').classList.contains('idle'), 'controls hide again after a tap');
    w.__testMedia.toggleFsEl('vw');
    assert.ok(!w.document.querySelector('#vw').classList.contains('idle'), 'exiting fullscreen restores controls');
    w.__esmairoOpenTab('music');
    const player = w.document.querySelector('#ap');
    Object.defineProperty(w.document, 'fullscreenElement', {value: player, configurable:true});
    player.dispatchEvent(new w.Event('fullscreenchange'));
    await new Promise(r => setTimeout(r, 40));
    assert.ok(player.classList.contains('idle'), 'music fullscreen controls hide');
    player.dispatchEvent(new w.Event('touchstart', {bubbles:true}));
    assert.ok(!player.classList.contains('idle'), 'touch reveals music controls');
    Object.defineProperty(w.document, 'fullscreenElement', {value:null, configurable:true});
    player.dispatchEvent(new w.Event('fullscreenchange'));
    w.setTimeout = originalTimeout;
    w.__esmairoOpenTab('video');
    w.__testMedia.MP.video.native = true; w.__testMedia.render();
    w.__esmairoInlineVideoState({playing:true,time:1,duration:100});
    assert.match(w.document.querySelector('#video-play path').getAttribute('d'), /^M6 5h4/);
    w.__esmairoInlineVideoState({playing:false,time:1,duration:100});
    assert.match(w.document.querySelector('#video-play path').getAttribute('d'), /^M8 5v14/);
    w.__esmairoOpenTab('monitor');
    assert.equal(w.document.querySelector('#app main').scrollTop, 0);
    const audio = w.document.createElement('audio');
    Object.defineProperty(audio, 'duration', { value: 100, configurable: true });
    audio.currentTime = 25; w.__testMedia.MP.music.el = audio;
    w.__esmairoMusicAction('forward'); assert.equal(audio.currentTime, 35);
    w.__esmairoMusicAction('rewind'); assert.equal(audio.currentTime, 25);
    audio.currentTime = 4; w.__esmairoMusicAction('rewind'); assert.equal(audio.currentTime, 0);
    audio.currentTime = 95; w.__esmairoMusicAction('forward'); assert.equal(audio.currentTime, 100);
    w.__testMedia.MP.music.el = null;

    w.dispatchEvent(new w.Event('pagehide'));
    assert.ok(saved > 0, 'pending state should be written before backgrounding');
    await tick(); await tick();
  } finally { dom.window.close(); }
});

test('offline country/city picker and true-north Qibla dial use the selected coordinates', async () => {
  const x = setup();
  try {
    const data = JSON.parse(readFileSync(join(__dirname, '../renderer/cities-lite.json'), 'utf8'));
    x.w.fetch = async () => ({ ok: true, json: async () => data });
    let stopped = false;
    x.w.EsmairoAndroidHub.startCompass = () => true;
    x.w.EsmairoAndroidHub.stopCompass = () => { stopped = true; };
    x.w.eval(readFileSync(join(__dirname, '../renderer/tools.js'), 'utf8'));
    const ctx = { ...x.ctx, D: {}, save() {} };
    x.main.replaceChildren(x.w.ESMAIRO_TOOLS.renderTool('pray', ctx));
    await tick(); await tick();
    const cascade = x.main.querySelector('.pray-cascade');
    const country = cascade.querySelector('select');
    assert.ok([...country.options].some(o => o.value === 'IR'), 'Iran is available offline');
    country.value = 'IR'; country.dispatchEvent(new x.w.Event('change'));
    const search = cascade.querySelectorAll('input')[1]; input(x.w, search, 'تهران');
    const city = cascade.querySelectorAll('select')[1];
    assert.ok(city.options.length > 1, 'Persian city search finds Tehran');
    city.selectedIndex = 1; city.dispatchEvent(new x.w.Event('change'));
    assert.ok(ctx.D.pray.lat > 35 && ctx.D.pray.lat < 36);
    assert.ok(ctx.D.pray.lon > 51 && ctx.D.pray.lon < 52);
    x.main.replaceChildren(x.w.ESMAIRO_TOOLS.renderTool('qibla', ctx));
    const bearing = Number(x.main.textContent.match(/Qibla bearing:\s*(\d+)/)[1]);
    assert.ok(bearing >= 217 && bearing <= 220, `Tehran bearing: ${bearing}`);
    clickText(x.main, '🧭 Start compass');
    x.w.__esmairoCompass(180, 1);
    const angle = Number(x.main.querySelector('.pray-qneedle').style.transform.match(/rotate\(([-.\d]+)/)[1]);
    assert.ok(Math.abs(angle - (bearing - 180)) < 1);
    x.w.ESMAIRO_TOOLS.clearCleanup();
    assert.ok(stopped);
    await tick();
  } finally { x.close(); }
});


test('dialer searches contacts by name without hiding the keyboard', async () => {
  const { w, ctx, main, close } = setup();
  try {
    main.replaceChildren(w.ESMAIRO_COMMS.renderPhone(ctx));
    await tick(); await tick();
    clickText(main, 'Keypad');
    const search = main.querySelector('.cm-dial-search input'); search.focus();
    input(w, search, 'Person 234');
    assert.equal(w.document.activeElement, search);
    assert.match(main.querySelector('.cm-list').textContent, /Person 234/);
  } finally { close(); }
});

test('SIM filter applies inside a mixed-SIM conversation', async () => {
  const { w, ctx, main, messages, close } = setup();
  try {
    messages.splice(0, messages.length,
      {id:'a',threadId:'same',address:'123',body:'first SIM',date:2,type:1,sim:1},
      {id:'b',threadId:'same',address:'123',body:'second SIM',date:1,type:1,sim:2});
    main.replaceChildren(w.ESMAIRO_COMMS.renderSms(ctx));
    await tick(); await tick();
    clickText(main, 'SIM 1'); main.querySelector('.cm-list > .cm-msg').click();
    const text = main.querySelector('.cm-msg-list').textContent;
    assert.match(text, /first SIM/); assert.doesNotMatch(text, /second SIM/);
  } finally { close(); }
});

test('unknown SIM messages remain visible with a warning and are not attributed to a SIM', async () => {
  const { w, ctx, main, messages, close } = setup();
  try {
    messages.splice(0, messages.length,
      {id:'a',threadId:'a',address:'123',body:'unknown SIM message',date:2,type:1,sim:-1,slot:-1},
      {id:'b',threadId:'b',address:'456',body:'SIM 2 only',date:1,type:1,sim:2,slot:1});
    main.replaceChildren(w.ESMAIRO_COMMS.renderSms(ctx)); await tick(); await tick();
    clickText(main, 'SIM 1');
    assert.match(main.textContent, /unknown SIM message/); assert.match(main.textContent, /Unknown SIM/);
    assert.doesNotMatch(main.textContent, /SIM 2 only/);
  } finally { close(); }
});

test('SMS spam manager schedules only selected messages, manages sender rules and cancellation', async () => {
  const x = setup();
  try {
    let scheduled, rule, cancelled;
    x.w.confirm = () => true;
    x.w.api.smsSpamState = async () => ({isDefault:true, rules:{'number 0':60}, queue:[{id:99,address:'Other',due:Date.now()+60000}]});
    x.w.api.smsSpamSchedule = async (ids, minutes) => { scheduled = {ids, minutes}; return {ok:true}; };
    x.w.api.smsSpamRule = async (sender, minutes) => { rule = {sender, minutes}; return {ok:true}; };
    x.w.api.smsSpamCancel = async id => {cancelled = id; return {ok:true};};
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderSms(x.ctx));
    await tick(); await tick();
    x.main.querySelector('.cm-list > .cm-msg').click();
    x.main.querySelector('.cm-msg-list input[type=checkbox]').click();
    x.main.querySelector('.cm-spam-open').click(); await tick();
    const panel = () => x.main.querySelector('.cm-spam-panel');
    assert.ok(panel());
    const input = panel().querySelector('input[inputmode=numeric]'); input.value = '۱';
    clickText(panel(), 'Schedule selected'); await tick(); await tick();
    assert.deepEqual(Array.from(scheduled.ids), ['0']); assert.equal(scheduled.minutes, 1);
    panel().querySelector('input[inputmode=numeric]').value = '۳۰';
    panel().querySelector('.cm-spam-unit').value = '1440';
    clickText(panel(), 'Mark sender as spam'); await tick(); await tick();
    assert.equal(rule.sender, 'Number 0'); assert.equal(rule.minutes, 43200);
    clickText(panel(), 'Cancel'); await tick(); await tick(); assert.equal(cancelled, '99');
    assert.equal(x.main.querySelector('.cm-wrap')._handleBack(), true);
    assert.equal(panel(), null);
  } finally { x.close(); }
});

test('paused auto deletion shows a warning and permits cancellation without creating rules', async () => {
  const x = setup();
  try {
    let cancelled;
    x.w.api.smsSpamState = async () => ({isDefault:false, safetyPaused:true, rules:{old:60}, queue:[{id:99,address:'Old',due:Date.now()}]});
    x.w.api.smsSpamCancel = async id => { cancelled = id; return {ok:true}; };
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderSms(x.ctx));
    await tick(); await tick();
    x.main.querySelector('.cm-spam-shortcut').click(); await tick();
    const panel = x.main.querySelector('.cm-spam-panel');
    assert.match(panel.querySelector('[role=alert]').textContent, /paused for safety/);
    assert.ok(![...panel.querySelectorAll('button')].some(b => /Mark sender as spam|Schedule selected/.test(b.textContent)));
    clickText(panel, 'Cancel'); await tick();
    assert.equal(cancelled, '99');
  } finally { x.close(); }
});

test('phone and SMS shortcuts ask the Android launcher without changing default roles', async () => {
  const x = setup();
  const requested = [], toasts = [];
  x.w.api.pinCommsShortcut = async (tool, lang) => { requested.push([tool, lang]); return {ok:true}; };
  const ctx = {...x.ctx, toast: message => toasts.push(message)};
  try {
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderPhone(ctx)); await tick(); await tick();
    clickText(x.main, 'Backups');
    clickText(x.main, '＋Add to Home'); await tick();
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderSms(ctx)); await tick(); await tick();
    clickText(x.main, 'Backups');
    clickText(x.main, '＋Add to Home'); await tick();
    assert.deepEqual(requested, [['esphone','en'],['essms','en']]);
    assert.equal(toasts.length, 2);
    assert.ok(toasts.every(s => s.includes('Confirm in your launcher')));
    x.w.api.pinCommsShortcut = async () => ({ok:false,error:'unsupported'});
    x.main.querySelector('.cm-shortcut-btn').click(); await tick();
    assert.match(toasts.at(-1), /does not support/);
  } finally { x.close(); }
});

test('external call and SMS requests only prefill fields, never send automatically', async () => {
  const x = setup(); let calls = 0, sends = 0;
  x.w.api.placeCall = () => { calls++; };
  x.w.api.sendSmsDirect = async () => { sends++; return {ok:true}; };
  try {
    x.w.__esmairoCommsDraft = {tool:'esphone',number:'+989123456789',body:''};
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderPhone(x.ctx)); await tick(); await tick();
    assert.equal(x.main.querySelector('.cm-dial-in').value, '+989123456789');
    assert.equal(x.w.__esmairoCommsDraft, null); assert.equal(calls, 0);
    x.w.__esmairoCommsDraft = {tool:'essms',number:'09123456789',body:'A draft message'};
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderSms(x.ctx)); await tick(); await tick();
    assert.equal(x.main.querySelector('input[type=tel]').value, '09123456789');
    assert.equal(x.main.querySelector('textarea').value, 'A draft message');
    assert.equal(x.w.__esmairoCommsDraft, null); assert.equal(sends, 0);
  } finally { x.close(); }
});

test('default SMS role warns when MMS receiving is unavailable', async () => {
  const x=setup();
  try {
    const perms=x.w.api.phonePermStatus;
    x.w.api.phonePermStatus=async()=>({...await perms(),isDefaultSms:true});
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderSms(x.ctx)); await tick(); await tick();
    assert.match(x.main.querySelector('.cm-mms-warning').textContent, /does not yet receive MMS/);
  } finally { x.close(); }
});

test('phone exposes the recording settings entry on supported Android bridge', async () => {
  const x=setup(); let opened=0;
  x.w.api.openCallRecordingSettings=()=>{opened++;};
  try {
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderPhone(x.ctx)); await tick(); await tick();
    clickText(x.main, 'Call recording');
    assert.equal(opened,1);
  } finally { x.close(); }
});

test('call history filters and deletes only the chosen category', async () => {
  const x = setup(); let removed = null;
  try {
    let calls = [{id:'1',number:'111',type:1,date:1},{id:'2',number:'222',type:2,date:2},{id:'3',number:'333',type:3,date:3}];
    x.w.confirm = () => true;
    x.w.api.getCallLogs = async () => calls;
    x.w.api.requestCommsPerm = async () => ({contacts:true,callLog:true,callPhone:true,phoneState:true,writeCallLog:true});
    x.w.api.deleteCallLogs = async ids => { removed = Array.from(ids); calls = calls.filter(c => !removed.includes(c.id)); return {ok:true}; };
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderPhone(x.ctx)); await tick(); await tick();
    assert.equal(x.main.querySelectorAll('.cm-list .cm-card').length,3);
    clickText(x.main,'Missed'); assert.equal(x.main.querySelectorAll('.cm-list .cm-card').length,1);
    clickText(x.main,'Delete shown'); await tick(); await tick();
    assert.deepEqual(removed,['3']); assert.equal(calls.length,2);
    clickText(x.main,'All'); assert.equal(x.main.querySelectorAll('.cm-list .cm-card').length,2);
  } finally { x.close(); }
});

test('communication navigation is clear and management remains reachable', async () => {
  const x = setup();
  try {
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderPhone(x.ctx)); await tick(); await tick();
    let nav = x.main.querySelector('.cm-primary-tabs');
    assert.deepEqual([...nav.querySelectorAll('.cm-tab')].map(b => b.textContent.trim()), ['Recents (0)', 'Keypad', 'Contacts (250)', 'Backups']);
    assert.equal(nav.querySelector('[aria-pressed="true"]').textContent.trim(), 'Recents (0)');
    clickText(x.main, 'Contacts (250)');
    assert.ok(x.main.querySelector('.cm-actions-menu summary'));
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderSms(x.ctx)); await tick(); await tick();
    nav = x.main.querySelector('.cm-primary-tabs');
    assert.equal(nav.querySelector('[aria-pressed="true"]').textContent.trim(), 'Chats (150)');
    assert.ok(x.main.querySelector('.cm-compose-new'));
    assert.ok(x.main.querySelector('.cm-actions-menu summary'));
  } finally { x.close(); }
});

test('call history resolves current contact name and thumbnail without guessing ambiguous matches', async () => {
  const x = setup();
  try {
    x.w.api.getContacts = async () => [
      {id:'12', name:'Maryam', number:'09121234567', hasPhoto:true},
      {id:'14', name:'Other', number:'09135555555', hasPhoto:false},
      {id:'15', name:'Different', number:'00135555555', hasPhoto:true}
    ];
    x.w.api.getCallLogs = async () => [
      {id:'7', number:'+989121234567', name:'', type:1, date:1},
      {id:'8', number:'+99135555555', name:'', type:3, date:2}
    ];
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderPhone(x.ctx)); await tick(); await tick();
    const rows = x.main.querySelectorAll('.cm-list .cm-card');
    assert.equal(rows[0].querySelector('.cm-info b').textContent,'Maryam');
    assert.match(rows[0].querySelector('img').getAttribute('src'), /__esmairo_contact_photo\?id=12$/);
    assert.equal(rows[1].querySelector('.cm-info b').textContent,'+99135555555');
    assert.equal(rows[1].querySelector('img'),null);
    input(x.w, x.main.querySelector('input[type=search]'), 'Maryam');
    assert.equal(x.main.querySelectorAll('.cm-list .cm-card').length,1);
  } finally { x.close(); }
});

test('incoming SMS refreshes an open conversation without losing the draft or focus', async () => {
  const x = setup();
  try {
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderSms(x.ctx)); await tick(); await tick();
    x.main.querySelector('.cm-list > .cm-msg').click();
    const draft = x.main.querySelector('.cm-composer input');
    input(x.w, draft, 'Writing a reply'); draft.focus();
    x.messages.unshift({id:'new',threadId:'0',address:'Number 0',body:'Live arrival',date:Date.now()+1,type:1});
    x.w.__esmairoCommsChanged('sms'); x.w.__esmairoCommsChanged('sms');
    await new Promise(resolve => setTimeout(resolve, 180)); await tick();
    assert.match(x.main.querySelector('.cm-msg-list').textContent, /Live arrival/);
    assert.equal(x.main.querySelector('.cm-composer input'), draft);
    assert.equal(draft.value, 'Writing a reply'); assert.equal(x.w.document.activeElement, draft);
  } finally { x.close(); }
});

test('fortune has working symbolic readings and religious disclaimer', () => {
  const x = setup();
  try {
    x.w.eval(readFileSync(join(__dirname, '../renderer/tools.js'), 'utf8'));
    x.w.eval(readFileSync(join(__dirname, '../renderer/data/hafez.js'), 'utf8'));
    const ctx = {...x.ctx, lang:'fa'};
    assert.ok(x.w.ESMAIRO_TOOLS.META.some(m => m[0] === 'fortune'));
    x.main.replaceChildren(x.w.ESMAIRO_TOOLS.renderTool('fortune', ctx));
    assert.match(x.main.textContent, /نمادین/);
    assert.doesNotMatch(x.main.textContent, /سرگرمی/);
    clickText(x.main, 'گشودن فال حافظ');
    assert.ok(x.main.querySelector('.fortune-verse')); assert.match(x.main.textContent, /برداشت/);
    assert.doesNotMatch(x.main.querySelector('.fortune-room').textContent, /null|undefined/);
    const seen = new Set([x.main.querySelector('.fortune-verse').textContent]);
    for(let i=0;i<15;i++){clickText(x.main,'دوباره'); clickText(x.main,'گشودن فال حافظ'); const v=x.main.querySelector('.fortune-verse').textContent; assert.ok(!seen.has(v), 'poem should not repeat before exhausting the collection'); seen.add(v);}

    clickText(x.main, 'تاروت'); x.main.querySelector('.fortune-card').click();
    assert.ok(x.main.querySelector('.fortune-result h3'));
    clickText(x.main, 'استخاره نمادین');
    assert.match(x.main.textContent, /نه استخاره شرعی/); clickText(x.main, 'نیت و تأمل');
    assert.ok(x.main.querySelector('.fortune-result p'));
  } finally { x.close(); }
});

test('fortune guides follow the selected mode and accurately describe symbolic results in all languages', () => {
  const x = setup();
  try {
    x.w.eval(readFileSync(join(__dirname, '../renderer/tools.js'), 'utf8'));
    x.w.eval(readFileSync(join(__dirname, '../renderer/data/hafez.js'), 'utf8'));
    const cases = [
      {lang:'fa', tabs:['فال روز','حافظ','تاروت','قهوه','استخاره نمادین'], expected:[/همان روز ثابت/,/غزل کامل/,/از پیش به کارت خاصی اختصاص ندارند/,/از دوربین استفاده نمی‌کند/,/استخاره شرعی انجام نمی‌دهد/], cup:/انتخاب فنجان/},
      {lang:'en', tabs:['Daily fortune','Hafez','Tarot','Coffee','Intention'], expected:[/local calendar day/,/complete poem/,/not preassigned/,/does not use the camera/,/does not perform religious istikhara/], cup:/Choose cup/},
      {lang:'ar', tabs:['فأل اليوم','حافظ','تاروت','القهوة','نية رمزية'], expected:[/اليوم المحلي/,/القصيدة كاملة/,/ليست بطاقات محددة/,/لا يستخدم التطبيق الكاميرا/,/لا يجري التطبيق استخارة شرعية/], cup:/اختر الفنجان/}
    ];
    for (const c of cases) {
      x.main.replaceChildren(x.w.ESMAIRO_TOOLS.renderTool('fortune',{...x.ctx,lang:c.lang}));
      for (let i=0;i<c.tabs.length;i++) {
        clickText(x.main,c.tabs[i]);
        const guide=x.main.querySelector('.fortune-guide');
        assert.ok(guide); assert.match(guide.textContent,c.expected[i]);
        assert.equal(x.main.querySelector('.fortune-room').dataset.mode, ['daily','hafez','tarot','coffee','intention'][i]);
        assert.ok(guide.querySelectorAll('ol li').length >= 3);
        assert.equal(x.main.querySelector('.fortune-tab.on').getAttribute('aria-pressed'),'true');
        assert.ok(!x.main.querySelector('.fortune-result'), 'changing mode does not draw a result');
        if (i===3) assert.match(x.main.querySelector('.fortune-card').getAttribute('aria-label'),c.cup);
      }
      x.main.querySelector('.fortune-draw').click();
      assert.ok(x.main.querySelector('.fortune-result'));
      assert.equal(x.main.querySelector('.fortune-guide').getAttribute('data-mode'),'intention');
    }
  } finally { x.close(); }
});

test('both SIMs are visible and the selected subscription is used for SMS', async () => {
  const x = setup(); let sent;
  try {
    x.w.api.sendSmsDirect = async (number, body, sub) => { sent = {number,body,sub}; return {ok:true}; };
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderSms(x.ctx)); await tick(); await tick();
    clickText(x.main, '＋ New SMS');
    input(x.w, x.main.querySelector('input[type=tel]'), '09121234567');
    input(x.w, x.main.querySelector('textarea'), 'Hello');
    assert.equal(x.main.querySelectorAll('.cm-sms-sim-select button').length, 2);
    clickText(x.main, 'SIM 2');
    assert.equal(x.main.querySelector('textarea').value, 'Hello');
    clickText(x.main, '➤ Send'); await tick();
    assert.equal(sent.sub, 2);
    x.main.querySelector('.cm-list > .cm-msg').click();
    assert.deepEqual([...x.main.querySelectorAll('.cm-sms-sim-select button')].map(b=>b.textContent), ['SIM 1','SIM 2']);
    assert.equal(x.main.querySelector('.cm-sms-sim-select button[aria-pressed=true]').textContent, 'SIM 2');
  } finally { x.close(); }
});

test('calls from contacts and SMS ask for a SIM instead of silently using SIM 1', async () => {
  const x=setup(); const calls=[];
  x.w.api.placeCall=(n,s)=>calls.push([n,s]);
  try {
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderPhone(x.ctx)); await tick(); await tick();
    clickText(x.main,'Contacts (250)'); x.main.querySelector('.cm-card .call').click();
    assert.equal(calls.length,0); assert.equal(x.main.querySelectorAll('.cm-choice-sim').length,2);
    x.main.querySelectorAll('.cm-choice-sim')[1].click(); assert.equal(calls[0][1],2);
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderSms(x.ctx)); await tick(); await tick();
    x.main.querySelector('.cm-list > .cm-msg').click(); x.main.querySelector('.cm-thread-wrap .call').click();
    assert.equal(x.main.querySelectorAll('.cm-choice-sim').length,2);
    x.main.querySelectorAll('.cm-choice-sim')[1].click(); assert.equal(calls[1][1],2);
  } finally { x.close(); }
});

test('management shows both SIM backup options even when one has no identified records', async () => {
  const x = setup(); let saved = [], messages = [];
  const ctx = {...x.ctx, toast: msg => messages.push(msg)};
  try {
    x.w.api.saveTextFile = async (name, content) => { saved.push(JSON.parse(content)); return {ok:true}; };
    x.w.api.getCallLogs = async () => [
      {id:'a',number:'111',sim:1,slot:0,type:1,date:1},
      {id:'b',number:'222',sim:-1,slot:1,type:1,date:2},
      {id:'c',number:'333',sim:-1,slot:-1,type:1,date:3}
    ];
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderPhone(ctx)); await tick(); await tick();
    let options = x.main.querySelectorAll('.cm-actions-menu .cm-sim-backup');
    assert.equal(options.length,2); assert.match(options[0].textContent,/SIM 1/); assert.match(options[1].textContent,/SIM 2/);
    options[1].click(); await tick(); assert.deepEqual(saved[0].items.map(i=>i.id), ['b']);
    x.messages.splice(0,x.messages.length,
      {id:'a',threadId:'a',address:'111',body:'one',sim:1,slot:0,date:1,type:1},
      {id:'b',threadId:'b',address:'222',body:'two',sim:-1,slot:1,date:2,type:1},
      {id:'c',threadId:'c',address:'333',body:'unknown',sim:-1,slot:-1,date:3,type:1});
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderSms(ctx)); await tick(); await tick();
    options = x.main.querySelectorAll('.cm-actions-menu .cm-sim-backup');
    assert.equal(options.length,2); options[1].click(); await tick();
    assert.deepEqual(saved[1].messages.map(i=>i.id), ['b']);
    x.messages.splice(1,1); await x.w.__esmairoCommsChanged('sms'); await new Promise(r=>setTimeout(r,180));
    options = x.main.querySelectorAll('.cm-actions-menu .cm-sim-backup');
    assert.equal(options.length,2); options[1].click(); await tick();
    assert.equal(saved.length,2); assert.match(messages.at(-1), /No identified messages/);
  } finally { x.close(); }
});

test('Quran opens with 114 chapters, Persian translation and sourced commentary', () => {
  const x=setup();
  try {
    x.w.eval(readFileSync(join(__dirname,'../renderer/tools.js'),'utf8'));
    x.w.eval(readFileSync(join(__dirname,'../renderer/data/quran.js'),'utf8'));
    x.main.replaceChildren(x.w.ESMAIRO_TOOLS.renderTool('quran',{...x.ctx,lang:'fa'}));
    assert.equal(x.main.querySelectorAll('.sacred-controls select option').length,114);
    assert.equal(x.main.querySelectorAll('.quran-verse').length,7);
    assert.match(x.main.querySelector('.quran-arabic').textContent,/بِسْمِ/);
    assert.match(x.main.querySelector('.quran-translation').textContent,/به نام/);
    assert.match(x.main.querySelector('.quran-tafsir p').textContent,/قرائت قرآن/);
    assert.doesNotMatch(x.main.querySelector('.quran-room').textContent,/null|undefined/);
    x.main.querySelector('.quran-bookmark').click();
    assert.equal(x.main.querySelector('.quran-bookmark').getAttribute('aria-pressed'),'true');
    clickText(x.main,'سوره بعد');
    assert.equal(x.main.querySelectorAll('.quran-verse').length,286);
    assert.match(x.main.querySelector('.quran-basmala').textContent,/بِسْمِ/);
    assert.doesNotMatch(x.main.querySelector('.quran-arabic').textContent,/بِسْمِ/);
    const search=x.main.querySelector('.quran-search'); input(x.w,search,'286');
    assert.equal(x.main.querySelectorAll('.quran-verse').length,1);
    assert.equal(x.main.querySelector('.quran-number').textContent,'2:286');
  } finally {x.close();}
});

test('prayers tool opens Kumayl and Nudba separately as Arabic text', () => {
  const x=setup();
  try {
    x.w.eval(readFileSync(join(__dirname,'../renderer/tools.js'),'utf8'));
    x.w.eval(readFileSync(join(__dirname,'../renderer/data/prayers.js'),'utf8'));
    x.main.replaceChildren(x.w.ESMAIRO_TOOLS.renderTool('supplications',{...x.ctx,lang:'fa'}));
    assert.equal(x.main.querySelectorAll('.prayer-choice').length,5);
    const open=title=>[...x.main.querySelectorAll('.prayer-choice')].find(e=>e.textContent.includes(title)).click();
    open('دعای کمیل'); assert.match(x.main.querySelector('.prayer-body').textContent,/اللَّهُمَّ/);
    clickText(x.main,'بازگشت به دعاها ←'); open('دعای ندبه');
    assert.match(x.main.querySelector('.prayer-body').textContent,/الْحَمْدُ/);
    assert.match(x.main.querySelector('.sacred-source').textContent,/ترجمه فارسی/);
    assert.doesNotMatch(x.main.querySelector('.prayers-room').textContent,/null|undefined/);
  } finally {x.close();}
});

test('offline reader loads bundled Quran script through a local file URL', async () => {
  const { pathToFileURL } = require('node:url');
  const dom = new JSDOM('<!doctype html><html><head></head><body><main></main></body></html>', {url:pathToFileURL(join(__dirname,'../renderer/index.html')).href,runScripts:'dangerously',resources:'usable'});
  const w=dom.window;
  try {
    const h=(tag,attrs={},...children)=>{const e=w.document.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(k==='class')e.className=v;else if(k.startsWith('on')&&typeof v==='function')e.addEventListener(k.slice(2),v);else if(v!=null&&v!==false)e.setAttribute(k,v===true?'':v);}for(const v of children.flat())if(v!=null&&v!==false)e.append(v.nodeType?v:w.document.createTextNode(v));return e;};
    w.eval(readFileSync(join(__dirname,'../renderer/tools.js'),'utf8'));
    const main=w.document.querySelector('main');
    main.append(w.ESMAIRO_TOOLS.renderTool('quran',{h,lang:'fa',toast(){}}));
    await new Promise((resolve,reject)=>{
      const observer=new w.MutationObserver(()=>{if(main.querySelector('.quran-verse')){clearTimeout(timer);observer.disconnect();resolve();}});
      const timer=setTimeout(()=>{observer.disconnect();reject(new Error('bundled Quran did not load'));},10000);
      observer.observe(main,{subtree:true,childList:true});
    });
    assert.equal(main.querySelectorAll('.quran-verse').length,7);
  } finally {dom.window.close();}
});

test('salawat counter saves count and goal and confirms reset', () => {
  const x=setup();
  try {
    x.w.eval(readFileSync(join(__dirname,'../renderer/tools.js'),'utf8'));
    const ctx={...x.ctx,lang:'fa'};
    const render=()=>x.main.replaceChildren(x.w.ESMAIRO_TOOLS.renderTool('salavat',ctx));
    render(); x.main.querySelector('.salavat-tap').click(); x.main.querySelector('.salavat-tap').click();
    clickText(x.main,'33'); render();
    assert.equal(x.main.querySelector('.salavat-number').textContent,'2');
    assert.match(x.main.querySelector('.salavat-status').textContent,/33/);
    x.w.confirm=()=>false; clickText(x.main,'صفر کردن'); assert.equal(x.main.querySelector('.salavat-number').textContent,'2');
    x.w.confirm=()=>true; clickText(x.main,'صفر کردن'); render(); assert.equal(x.main.querySelector('.salavat-number').textContent,'0');
  } finally {x.close();}
});


test('communications menus keep separate appearance preferences and navigation', async () => {
  const x=setup();
  try {
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderPhone(x.ctx)); await tick(); await tick();
    const phone=x.main.querySelector('.cm-phone');
    assert.ok(phone.querySelector('.cm-drawer summary'));
    const color=phone.querySelector('input[type=color]'); color.value='#123456'; color.dispatchEvent(new x.w.Event('input',{bubbles:true}));
    phone.querySelector('[data-pack=soft]').click();
    assert.equal(phone.dataset.iconPack,'soft');
    assert.equal(phone.querySelector('[data-pack=soft]').getAttribute('aria-pressed'),'true');
    const icon=phone.querySelector('.cm-primary-tabs .cm-icon');
    assert.notEqual(icon.querySelector('.cm-pack-soft').innerHTML,icon.querySelector('.cm-pack-line').innerHTML, 'pack changes the drawing');
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderSms(x.ctx)); await tick(); await tick();
    const sms=x.main.querySelector('.cm-sms'); assert.ok(sms.querySelector('.cm-drawer'));
    assert.notEqual(sms.style.getPropertyValue('--cm-accent'),'#123456');
    assert.equal(sms.dataset.iconPack,'line'); sms.querySelector('[data-pack=bold]').click();
    assert.equal(sms.dataset.iconPack,'bold');
    assert.equal(sms.querySelectorAll('.cm-icon-packs [data-pack]').length,5);
    sms.querySelector('[data-pack=vivid]').click();
    assert.equal(sms.dataset.iconPack,'vivid');
    const smsIcon=sms.querySelector('.cm-primary-tabs .cm-icon');
    assert.notEqual(smsIcon.querySelector('.cm-pack-vivid').innerHTML,smsIcon.querySelector('.cm-pack-line').innerHTML);
    sms.querySelector('[data-pack=minimal]').click();
    assert.equal(sms.dataset.iconPack,'minimal');
    assert.equal(sms.querySelector('.cm-hero-mark'),null);
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderPhone(x.ctx)); await tick(); await tick();
    assert.equal(x.main.querySelector('.cm-phone').style.getPropertyValue('--cm-accent'),'#123456');
    assert.equal(x.main.querySelector('.cm-phone').dataset.iconPack,'soft');
  } finally {x.close();}
});

test('daily Hafez fortune persists for the local day', () => {
  const x=setup();
  try {
    x.w.eval(readFileSync(join(__dirname,'../renderer/tools.js'),'utf8'));
    x.w.eval(readFileSync(join(__dirname,'../renderer/data/hafez.js'),'utf8'));
    const render=()=>x.main.replaceChildren(x.w.ESMAIRO_TOOLS.renderTool('fortune',{...x.ctx,lang:'fa'}));
    render(); clickText(x.main,'فال روز'); clickText(x.main,'گشودن فال روز');
    const verse=x.main.querySelector('.fortune-verse').textContent;
    render(); clickText(x.main,'فال روز');
    assert.equal(x.main.querySelector('.fortune-verse').textContent,verse);
    assert.ok(!x.main.querySelector('.fortune-again'));
  } finally {x.close();}
});

test('stored MMS viewer shows text and opens only validated attachment ids', async () => {
  const x=setup(); let opened=[];
  x.w.api.getStoredMms=async()=>[{id:'7',date:1000,box:1,subject:'Test',parts:[{type:'text',text:'Hello MMS'},{type:'attachment',id:'42',mime:'image/jpeg'},{type:'attachment',id:'../3',mime:'image/jpeg'}]}];
  x.w.api.openStoredMmsPart=id=>opened.push(id);
  try {
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderSms(x.ctx)); await tick(); await tick();
    x.main.querySelector('.cm-mms-stored').click(); await tick(); await tick();
    assert.match(x.main.querySelector('.cm-mms-list').textContent,/Hello MMS/);
    assert.match(x.main.querySelector('.cm-mms-list').textContent,/New MMS reception and sending are not supported/);
    assert.equal(x.main.querySelectorAll('.cm-mms-card button').length,1);
    x.main.querySelector('.cm-mms-card button').click(); assert.deepEqual(opened,['42']);
  } finally {x.close();}
});

test('stored MMS viewer reports provider failure instead of an empty inbox', async () => {
  const x=setup(); x.w.api.getStoredMms=async()=>[{error:true}];
  try {
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderSms(x.ctx)); await tick(); await tick();
    x.main.querySelector('.cm-mms-stored').click(); await tick(); await tick();
    assert.match(x.main.querySelector('.cm-mms-list [role=alert]').textContent,/Could not read MMS/);
  } finally {x.close();}
});

test('MMS handoff asks another app to compose and reports absence', async () => {
  const x=setup(); let launches=0, toast='';
  x.w.api.getStoredMms=async()=>[];
  x.w.api.openExternalMmsComposer=async()=>{launches++;return false;};
  x.ctx.toast=message=>{toast=message;};
  try {
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderSms(x.ctx)); await tick(); await tick();
    x.main.querySelector('.cm-mms-stored').click(); await tick(); await tick();
    x.main.querySelector('.cm-mms-external').click(); await tick();
    assert.equal(launches,1); assert.match(toast,/No other compatible messaging app/);
  } finally {x.close();}
});

test('phone menu exposes call notification settings without setting default phone', async () => {
  const x=setup(); let opened=0;
  x.w.api.openIncomingCallSettings=()=>{opened++;};
  try {
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderPhone(x.ctx)); await tick(); await tick();
    clickText(x.main,'Call alerts and full screen'); assert.equal(opened,1);
  } finally {x.close();}
});

test('communications headers provide a consistent menu and retain primary navigation', async () => {
  const x=setup();
  try {
    for (const render of [x.w.ESMAIRO_COMMS.renderPhone, x.w.ESMAIRO_COMMS.renderSms]) {
      x.main.replaceChildren(render(x.ctx)); await tick(); await tick();
      const header=x.main.querySelector('.cm-hero');
      assert.ok(header.querySelector('.cm-topline .cm-drawer summary[aria-label]'));
      assert.ok(header.querySelector('.cm-topline .cm-hero-copy h2'));
      assert.ok(header.querySelectorAll('.cm-primary-tabs .cm-tab').length >= (render === x.w.ESMAIRO_COMMS.renderSms ? 2 : 3));
      header.querySelector('.cm-drawer summary').click();
      assert.equal(header.querySelector('.cm-drawer').open,true);
      assert.ok(header.querySelector('.cm-theme-settings'));
    }
  } finally {x.close();}
});

test('message recognition is contextual and copying is explicit', async () => {
  const x = setup(); const copied = [];
  try {
    x.messages.splice(0,x.messages.length,{id:'1',threadId:'1',address:'09121234567',body:'IBAN GB82 WEST 1234 5698 7654 32',date:1,type:1});
    x.w.api.clipWrite = async value => { copied.push(value); return true; };
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderSms(x.ctx)); await tick(); await tick();
    assert.doesNotMatch(x.main.textContent, /Smart Paste|تشخیص سریع/);
    assert.equal(x.main.querySelector('.cm-list .cm-chips'),null, 'inbox previews do not reveal actions');
    x.main.querySelector('.cm-list > .cm-msg').click();
    const details=x.main.querySelector('.cm-message-details');
    assert.ok(details); assert.equal(details.open,false); assert.deepEqual(copied,[]);
    details.querySelector('summary').click();
    assert.equal(details.open,true);
    clickText(details,'Copy IBAN'); await tick();
    assert.deepEqual(copied,['GB82WEST12345698765432']);
  } finally {x.close();}
});

test('draft recognition works without a separate detection screen', async () => {
  const x=setup();
  try {
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderSms(x.ctx)); await tick(); await tick();
    clickText(x.main,'＋ New SMS');
    input(x.w,x.main.querySelector('textarea'),'Card: 4111 1111 1111 1111');
    const details=x.main.querySelector('.cm-draft-details .cm-message-details');
    assert.ok(details); assert.equal(details.open,false);
    assert.match(details.textContent,/4111-1111-1111-1111/);
  } finally {x.close();}
});

test('call history saves unknown numbers and suppresses private or invalid numbers', async () => {
  const x = setup(), saved = [], opened = [];
  try {
    x.w.api.addContactNative = (...args) => saved.push(args);
    x.w.__esmairoOpenTab = tab => opened.push(tab);
    x.w.api.getCallLogs = async () => [
      {id:'a',number:'+98 912 555 1234',type:1,date:5,presentation:1},
      {id:'b',number:'09120000001',type:1,date:4,presentation:1},
      {id:'c',number:'123456789',type:1,date:3,presentation:2},
      {id:'d',number:'-2',type:1,date:2},
      {id:'e',number:'Private',type:1,date:1}
    ];
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderPhone(x.ctx)); await tick(); await tick();
    const rows = x.main.querySelectorAll('.cm-call-entry');
    assert.equal(rows.length,5);
    rows[0].querySelector('.cm-call-save').click();
    assert.deepEqual(saved,[['','+98 912 555 1234']]);
    assert.equal(rows[1].querySelector('.cm-call-save'),null);
    for (const row of [...rows].slice(2)) {
      assert.equal(row.querySelector('.cm-call-save'),null);
      assert.equal(row.querySelector('.cm-round-sm.call'),null);
      assert.match(row.textContent,/Private or unavailable/);
    }
    const sms = [...rows[0].querySelectorAll('button')].find(b => b.textContent.trim() === 'SMS');
    assert.ok(sms); sms.click();
    assert.deepEqual(opened,['essms']);
    assert.equal(x.w.__esmairoCommsDraft.number,'+98 912 555 1234');
  } finally { x.close(); }
});

test('SMS thread offers contact saving only for a usable unknown number', async () => {
  const x = setup(), saved = [];
  try {
    x.w.api.addContactNative = (...args) => saved.push(args);
    x.w.api.getSmsList = async () => [{id:'1',threadId:'1',address:'09135551234',body:'Hi',date:1,type:1}];
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderSms(x.ctx)); await tick(); await tick();
    x.main.querySelector('.cm-list > .cm-msg').click();
    x.main.querySelector('.cm-thread-save').click();
    assert.deepEqual(saved,[['','09135551234']]);
  } finally { x.close(); }
});

test('SMS loading errors are visible and retry preserves existing data', async () => {
  const x = setup();
  try {
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderSms(x.ctx));
    await tick(); await tick();
    assert.equal(x.main.querySelectorAll('.cm-list > .cm-msg').length, 100);
    x.w.api.getSmsList = async () => { throw new Error('provider unavailable'); };
    x.w.__esmairoCommsChanged('sms');
    await new Promise(resolve => setTimeout(resolve, 180));
    assert.match(x.main.querySelector('[role=alert]').textContent, /Could not load messages/);
    assert.equal(x.main.querySelectorAll('.cm-list > .cm-msg').length, 100);
    x.w.api.getSmsList = async () => x.messages;
    clickText(x.main, 'Retry');
    await tick(); await tick();
    assert.equal(x.main.querySelector('[role=alert]'), null);
    assert.equal(x.main.querySelectorAll('.cm-list > .cm-msg').length, 100);
  } finally { x.close(); }
});

test('Persian message sender names and counts are directionally isolated', async () => {
  const x = setup();
  try {
    x.ctx.lang = 'fa';
    x.messages[0].address = '+989121234567';
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderSms(x.ctx));
    await tick(); await tick();
    const title = x.main.querySelector('.cm-list .cm-info b');
    assert.equal(title.querySelector('bdi[dir=auto]').textContent, '+989121234567');
    assert.equal(title.querySelector('bdi[dir=ltr]').textContent, '(1)');
    x.main.querySelector('.cm-list > .cm-msg').click();
    assert.equal(x.main.querySelector('.cm-thread-peer').getAttribute('dir'), 'auto');
  } finally { x.close(); }
});

test('SMS contact names prefer exact matches and refuse ambiguous suffixes or sender IDs', async () => {
  const x = setup();
  try {
    x.messages.splice(0, x.messages.length,
      {id:'1',threadId:'1',address:'09121234567',body:'first',date:3,type:1},
      {id:'2',threadId:'2',address:'+449121234567',body:'second',date:2,type:1},
      {id:'3',threadId:'3',address:'BANK9121234567',body:'third',date:1,type:1});
    x.w.api.getContacts = async () => [
      {id:'a',name:'Alice',number:'09121234567'},
      {id:'b',name:'Bob',number:'+1989121234567'}
    ];
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderSms(x.ctx)); await tick(); await tick();
    const names = [...x.main.querySelectorAll('.cm-list .cm-info b')].map(e => e.textContent);
    assert.match(names[0], /Alice/);
    assert.match(names[1], /\+449121234567/);
    assert.match(names[2], /BANK9121234567/);
  } finally { x.close(); }
});

test('revoked SMS and contacts permissions clear cached private data from the view', async () => {
  const x = setup();
  try {
    x.messages.splice(0, x.messages.length, {id:'1',threadId:'1',address:'09123456789',body:'Sensitive message',date:1,type:1});
    let perms = {contacts:true,callLog:true,callPhone:true,phoneState:true,sms:true,sendSms:true};
    x.w.api.phonePermStatus = async () => perms;
    x.w.api.getContacts = async () => [{id:'a',name:'Private Name',number:'09123456789'}];
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderSms(x.ctx)); await tick(); await tick();
    assert.match(x.main.textContent, /Private Name/);
    perms = {...perms, contacts:false};
    x.w.__esmairoCommsChanged('sms'); await new Promise(r => setTimeout(r, 180));
    assert.doesNotMatch(x.main.textContent, /Private Name/);
    assert.match(x.main.textContent, /Sensitive message/);
    perms = {...perms, sms:false};
    x.w.__esmairoCommsChanged('sms'); await new Promise(r => setTimeout(r, 180));
    assert.doesNotMatch(x.main.textContent, /Sensitive message/);
  } finally { x.close(); }
});

test('SMS shows provider pending and failed states without claiming delivery', async () => {
  const x=setup();
  try {
    x.messages.splice(0,x.messages.length,
      {id:'1',threadId:'same',address:'09120000000',body:'waiting',date:1,type:4},
      {id:'2',threadId:'same',address:'09120000000',body:'failed',date:2,type:5});
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderSms(x.ctx)); await tick(); await tick();
    x.main.querySelector('.cm-list > .cm-msg').click();
    const entries=[...x.main.querySelectorAll('.cm-message-content .cm-msg')];
    assert.equal(entries.length,2);
    assert.match(entries[0].textContent,/Pending/);
    assert.match(entries[1].textContent,/Failed/);
    assert.ok(entries.every(e=>e.classList.contains('sent')));
  } finally {x.close();}
});

test('SMS permission request preserves draft and requires explicit retry', async () => {
  const x=setup(), notes=[]; x.ctx.toast=t=>notes.push(t);
  x.w.api.sendSmsDirect=async()=>({ok:false,error:'perm_requested'});
  try {
    x.main.replaceChildren(x.w.ESMAIRO_COMMS.renderSms(x.ctx)); await tick(); await tick();
    clickText(x.main,'＋ New SMS');
    input(x.w,x.main.querySelector('input[type=tel]'),'09123456789');
    input(x.w,x.main.querySelector('textarea'),'Do not send twice');
    clickText(x.main,'➤ Send');await tick();
    assert.equal(x.main.querySelector('textarea').value,'Do not send twice');
    assert.match(notes.at(-1),/press Send again/);
  } finally {x.close();}
});
