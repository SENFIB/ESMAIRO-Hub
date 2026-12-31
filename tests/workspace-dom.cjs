const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { JSDOM } = require('jsdom');
const tick = () => new Promise(r => setTimeout(r, 0));

test('dashboard opens a separate desktop file manager and preserves browser tabs', async () => {
  const dom = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', {url:'https://example.test/', runScripts:'outside-only', pretendToBeVisual:true});
  const w = dom.window;
  w.localStorage.setItem('eh_home_message_index', '3'); // Next message is the tarot greeting.
  w.localStorage.setItem('eh_tool_todos', JSON.stringify([{t:'Finish project',done:false}]));
  w.localStorage.setItem('eh_tool_notes', JSON.stringify([{title:'My real note',at:10}]));
  w.matchMedia = () => ({ matches:false, addListener(){}, removeListener(){} });
  let licenseChanged, monChanged;
  w.api = new Proxy({
    emailList:null,
    onLicenseChanged: fn => { licenseChanged = fn; },
    onMon: fn => { monChanged = fn; },
    boot: async () => ({ pop:[], license:{licensed:true}, appVersion:'2.17.0' }), load: async () => null,
    launcherGetMode: async () => ({mode:'app',isDefault:false,platform:'win32'}),
    dmList: async () => ({jobs:[],cfg:{},speedHist:[]}), monStatic:async()=>({}), monLive:async()=>null,
    fsDrives:async()=>[{p:'C:\\',t:100,f:50}], fsKnown:async()=>[['Documents','C:\\Documents']],
    fsList:async()=>({items:[{n:'test.txt',d:false,s:42},{n:'Photo.jpg',d:false,s:84},{n:'Folder',d:true,s:0}]}), pricingRefresh:async()=>null, json:async url=>url.includes('geocoding-api') ? {data:{results:[{name:'Test City',latitude:1,longitude:2,country:'Test'}]}} : {error:'offline'}
  }, {get(target,key){ if(key in target) return target[key]; return key.startsWith('on') ? ()=>{} : async()=>null; }});
  try {
    for (const file of ['fx.js','scenes.js','fx3d.js','tools.js','office.js','link.js','comms.js','app.js']) {
      let source = readFileSync(join(__dirname,'../renderer',file),'utf8');
      if(file==='app.js') source=source.replace(/\}\)\(\);\s*$/, 'window.__workspaceTest = { BR, EXPLORER, fsGo, openExplorer, D, TOOLS_ITEMS };\n})();');
      w.eval(source);
    }
    await tick(); await tick();
    assert.equal(w.document.querySelector('.home-library-link'),null);
    assert.ok(w.document.querySelector('.home-power'), 'desktop power menu remains available');
    const state = w.__workspaceTest.D;
    // Opening or cancelling the language picker must never change the language.
    const languageButton = () => w.document.querySelector('header .lang-pill:not(.mp-pill)');
    assert.equal(state.s.lang, 'fa', 'Persian is the default for new installations');
    assert.equal(w.document.querySelectorAll('.home-application').length, 4);
    assert.equal(w.document.querySelectorAll('.home-application svg').length, 4);
    w.document.querySelector('.home-application[data-app=essms]').click(); await tick();
    assert.ok(w.document.querySelector('.cm-sms'), 'Messages destination opens');
    w.__esmairoGoHome();
    languageButton().click(); w.document.querySelector('.language-choice[lang=en]').click(); await tick();
    assert.equal(state.s.lang, 'en');
    languageButton().click();
    assert.equal(state.s.lang, 'en');
    assert.equal(w.document.querySelectorAll('.language-choice').length, 3);
    assert.equal(w.document.querySelector('.language-choice[lang=en]').getAttribute('aria-pressed'), 'true');
    w.document.querySelector('.ov .ma button').click(); await tick();
    assert.equal(state.s.lang, 'en');
    languageButton().click();
    w.document.querySelector('.language-choice[lang=fa]').click(); await tick();
    assert.equal(state.s.lang, 'fa');
    assert.equal(w.document.documentElement.lang, 'fa');
    assert.equal(w.document.documentElement.dir, 'rtl');
    assert.match(languageButton().textContent, /فارسی/);
    const hero=w.document.querySelector('.launch-hero');
    assert.match(hero.textContent,/تاروت، ستاره/);
    assert.doesNotMatch(hero.textContent,/سرگرمی/);
    monChanged({overallT:45,cpu:32,gpu:{load:21},appRamBytes:1048576,ram:{used:50,total:100},batt:{pct:70}});
    assert.ok(!w.document.querySelector('#hero-vitals'));
    assert.doesNotMatch(hero.textContent,/CPU|GPU|RAM|🌡|🔋/);
    assert.match(w.document.querySelector('header #chips').textContent,/CPU/);
    languageButton().click();
    w.document.dispatchEvent(new w.KeyboardEvent('keydown', {key:'Escape', bubbles:true})); await tick();
    assert.equal(state.s.lang, 'fa');
    assert.equal(w.document.querySelector('.language-picker'), null);
    languageButton().click(); w.document.querySelector('.language-choice[lang=ar]').click(); await tick();
    assert.equal(state.s.lang, 'ar');
    languageButton().click(); w.document.querySelector('.language-choice[lang=en]').click(); await tick();
    assert.equal(state.s.lang, 'en');
    assert.equal(w.document.documentElement.dir, 'ltr');
    state.items.push({id:'test-game',name:'Test game',title:'Test game',type:'url',url:'https://example.test/game',widget:'web'});
    w.__esmairoGoHome();
    assert.equal(w.document.querySelectorAll('.library-columns').length, 0);
    w.document.querySelector('.game-shelf .home-shelf-pick').click();
    const pick = [...w.document.querySelectorAll('.shelf-picker-item')].find(x => x.textContent.includes('Test game'));
    assert.ok(pick); pick.click();
    w.document.querySelector('.ov .ma .pr').click(); await tick();
    assert.match(w.document.querySelector('.game-shelf').textContent, /Test game/);
    w.document.querySelector('.favorite-shelf .home-shelf-pick').click();
    [...w.document.querySelectorAll('.shelf-picker-item')].find(x => x.textContent.includes('Test game')).click();
    w.document.querySelector('.ov .ma .pr').click(); await tick();
    assert.match(w.document.querySelector('.favorite-shelf').textContent, /Test game/);
    w.__esmairoOpenTab('library');
    assert.ok(w.document.querySelector('.library-page .workspace-page-header h1'));
    assert.equal(w.document.querySelectorAll('.library-columns > .col').length, 3);
    assert.equal(w.document.querySelectorAll('.colbtn').length, 0);
    assert.ok(w.document.querySelector('.item-actions'));
    w.__esmairoGoHome();
    assert.equal(w.document.querySelectorAll('.dashboard-shortcut').length, 7);
    assert.equal([...w.document.querySelectorAll('.dashboard-shortcut')].filter(e=>/Player/.test(e.textContent)).length,1);
    assert.match(w.document.querySelector('#dashboard-clock').textContent, /\d/);
    assert.doesNotMatch(w.document.querySelector('.dashboard-stage').textContent, /Finish project|My real note/);
    assert.equal(w.document.querySelectorAll('.home-widgets').length, 1);
    assert.equal(w.document.querySelectorAll('.home-slots-above > .home-slot').length, 3);
    assert.equal(w.document.querySelectorAll('.home-slots-below > .home-slot').length, 3);
    assert.equal(w.document.querySelectorAll('.home-widget-grid .home-slot').length, 11);
    assert.ok(w.document.querySelector('[data-slot="0"] [data-widget="calendar"]'));
    assert.ok(w.document.querySelector('[data-slot="1"] [data-widget="search"]'));
    assert.ok(w.document.querySelector('[data-slot="2"] [data-widget="pray"]'));
    assert.ok(w.document.querySelector('[data-slot="3"] [data-widget="weather"]'));
    const homeSearch = w.document.querySelector('[data-slot="1"] .dashboard-search input');
    assert.ok(homeSearch, 'search is directly usable on the home screen');
    homeSearch.value = 'example.com';
    homeSearch.form.dispatchEvent(new w.Event('submit', {bubbles:true, cancelable:true}));
    assert.ok(w.__workspaceTest.BR.tabs.some(tab => tab.url === 'https://example.com'));
    w.__esmairoGoHome();
    w.document.querySelector('[data-slot="0"] .home-tile-main').click();
    for (const value of ['gregory','hijri','persian']) {
      const select = w.document.querySelector('.home-widget-dialog .mini-calendar select'); select.value = value;
      select.dispatchEvent(new w.Event('change', {bubbles:true}));
      assert.equal(w.document.querySelectorAll('.home-widget-dialog .mini-cal-grid span').length, 42);
    }
    w.document.querySelector('.home-widget-close').click();
    w.document.querySelector('.home-layout-toggle').click();
    w.document.querySelector('[data-slot="0"] .home-tile-main').click();
    const move = w.document.querySelector('.home-widget-dialog .home-slot-move'); move.value = '3'; move.dispatchEvent(new w.Event('change', {bubbles:true}));
    assert.ok(w.document.querySelector('[data-slot="3"] [data-widget="calendar"]'));
    // Search stays between two rows of three, with the saved widget positions intact.
    const grid = w.document.querySelector('.home-search-layout');
    assert.equal(grid.children[0].className, 'home-slot-row home-slots-above');
    assert.ok(grid.children[1].classList.contains('slot-search'));
    assert.equal(grid.children[2].className, 'home-slot-row home-slots-below');
    assert.equal(grid.children[0].children.length, 3);
    assert.equal(grid.children[2].children.length, 3);
    w.document.querySelector('[data-slot="4"] .home-empty-tile').click();
    const add = w.document.querySelector('.home-widget-dialog .home-slot-add'); add.value = 'notes'; add.dispatchEvent(new w.Event('change', {bubbles:true}));
    w.document.querySelector('.home-layout-toggle').click();
    w.document.querySelector('[data-slot="4"] .home-tile-main').click();
    assert.match(w.document.querySelector('.home-widget-dialog').textContent, /My real note/);
    w.document.querySelector('.home-widget-close').click();
    licenseChanged({licensed:false, keyMasked:'', maxFreeApps:5, maxFreeGroups:1});
    assert.equal(w.document.querySelectorAll('.home-slot.empty').length, 10);
    assert.equal(w.document.querySelectorAll('.home-slot .home-tile, .home-slot select').length, 0);
    assert.ok(w.document.querySelector('.slot-search .dashboard-search input'), 'search remains available without premium');
    assert.doesNotMatch(w.document.querySelector('.dashboard-stage').textContent, /My real note/);
    licenseChanged({licensed:true});
    assert.ok(w.document.querySelector('[data-slot="3"] [data-widget="calendar"]'), 'premium layout is restored after reactivation');
    w.__esmairoOpenTab('tools');
    assert.ok(w.document.querySelector('.tools-wrap .workspace-page-header h1'));
    assert.ok(w.document.querySelector('.tool-card-category'));
    assert.equal(w.document.querySelector('.tools-cats .chip.on').getAttribute('aria-pressed'), 'true');
    const toolSearch=w.document.querySelector('.tools-search');
    assert.ok(toolSearch.getAttribute('aria-label'));
    toolSearch.value='qibla'; toolSearch.dispatchEvent(new w.Event('input',{bubbles:true}));
    assert.equal(w.document.querySelectorAll('.tools-grid .tool-card').length,1);
    toolSearch.value=''; toolSearch.dispatchEvent(new w.Event('input',{bubbles:true}));
    w.__esmairoOpenTab('settings');
    assert.ok(w.document.querySelector('.set .workspace-page-header h1'));
    assert.ok(w.document.querySelector('.set .settings-section summary'));
    w.__esmairoOpenTab('tools');
    for (const key of ['compass','qibla','pray']) assert.equal(w.__workspaceTest.TOOLS_ITEMS.filter(x => x[0] === key).length, 1);
    let nativeFsCalls = 0; w.document.documentElement.requestFullscreen = () => { nativeFsCalls++; return Promise.resolve(); };
    w.__esmairoOpenTab('mail');
    assert.ok(w.document.querySelector('.mail-workspace'));
    assert.match(w.document.querySelector('.mail-heading').textContent, /not connected email accounts/);
    w.document.querySelector('.mail-providers button').click();
    w.document.querySelector('.ov input').value = 'Personal Gmail';
    w.document.querySelector('.ov .ma .pr').click(); await tick();
    assert.equal(state.mailAccounts.length, 1);
    assert.equal(state.mailAccounts[0].name, 'Personal Gmail');
    w.document.querySelector('.mail-providers button').click();
    w.document.querySelector('.ov input').value = 'Personal Gmail';
    w.document.querySelector('.ov .ma .pr').click(); await tick();
    assert.equal(state.mailAccounts.length, 1, 'duplicate shortcut is rejected');
    [...w.document.querySelectorAll('.mail-providers button')].at(-1).click();
    w.document.querySelector('.ov input').value = 'unsafe';
    w.document.querySelector('.ov .ma .pr').click(); await tick();
    w.document.querySelector('.ov input').value = 'https://user:password@example.com/';
    w.document.querySelector('.ov .ma .pr').click(); await tick();
    assert.equal(state.mailAccounts.length, 1, 'URLs with embedded credentials are rejected');
    assert.ok(w.document.documentElement.classList.contains('tool-workspace-full'), 'tools start fullscreen');
    w.document.querySelector('.tool-full-toggle').click();
    assert.equal(nativeFsCalls, 0, 'workspace fullscreen must not fullscreen the OS window');
    w.__esmairoOpenTab('weather');
    assert.ok(w.document.documentElement.classList.contains('tool-workspace-full'), 'other tools default to fullscreen');
    assert.ok(w.document.querySelector('.weather-workspace .workspace-page-header'));
    [...w.document.querySelectorAll('.wxask button')].find(b=>b.textContent.includes('Enter manually')).click();
    const citySearch = w.document.querySelector('.wxask input');
    assert.ok(citySearch.getAttribute('aria-label'));
    citySearch.value='Test'; citySearch.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
    await tick(); await tick();
    const city = w.document.querySelector('button.wx-result'); assert.match(city.textContent,/Test City/);
    city.click(); await tick();
    assert.equal(state.weather.loc.name,'Test City, Test');
    assert.ok(w.document.querySelector('.wx-toolbar select[aria-label]'));
    w.__esmairoOpenTab('downloads'); await tick();
    assert.ok(w.document.querySelector('.dm-wrap .workspace-page-header'));
    assert.ok(w.document.querySelector('.dm-toolbar input').getAttribute('aria-label'));
    assert.equal(w.document.querySelector('.dm-side-btn.on').getAttribute('aria-pressed'),'true');
    w.document.querySelectorAll('.dm-side-btn')[1].click();
    assert.equal(w.document.querySelectorAll('.dm-side-btn')[1].getAttribute('aria-pressed'),'true');
    w.__esmairoOpenTab('mail');
    assert.ok(!w.document.documentElement.classList.contains('tool-workspace-full'), 'individual preference follows its tool');
    w.__esmairoOpenTab('settings');
    const toggle = () => w.document.querySelector('.tool-default-toggle');
    assert.equal(toggle().getAttribute('aria-pressed'),'true');
    toggle().click();
    assert.equal(toggle().getAttribute('aria-pressed'),'false');
    w.__esmairoOpenTab('weather');
    assert.ok(!w.document.documentElement.classList.contains('tool-workspace-full'), 'global setting switches all tools off');
    w.__esmairoOpenTab('settings'); toggle().click();
    w.__esmairoOpenTab('mail');
    assert.ok(w.document.documentElement.classList.contains('tool-workspace-full'), 'global toggle clears individual overrides');
    w.__esmairoOpenTab('esphone');
    assert.ok(w.document.documentElement.classList.contains('tool-comms-active'));
    w.__esmairoOpenTab('essms');
    assert.ok(w.document.documentElement.classList.contains('tool-comms-active'));
    w.__esmairoOpenTab('mail');
    assert.ok(!w.document.documentElement.classList.contains('tool-comms-active'));
    w.__esmairoGoHome();
    w.__esmairoOpenTab('browser'); await tick();
    assert.ok(w.document.querySelector('#brurl').getAttribute('aria-label'));
    const originalTabs = w.__workspaceTest.BR.tabs.length;
    w.__workspaceTest.openExplorer(); await tick(); await tick();
    assert.ok(w.document.querySelector('#explorer-shell'));
    assert.ok(w.document.querySelector('.explorer-workspace .workspace-page-header'));
    assert.ok(w.document.querySelector('.explorer-shell .fsbar input').getAttribute('aria-label'));
    assert.ok(w.document.querySelector('.explorer-shell button.fsd'));
    assert.equal(w.__workspaceTest.BR.tabs.length, originalTabs);
    assert.match(w.document.querySelector('#explorer-shell').textContent, /C:/);
    await w.__workspaceTest.fsGo(w.__workspaceTest.EXPLORER, 'C:\\Documents');
    assert.match(w.document.querySelector('#explorer-shell').textContent, /test\.txt/);
    const filter = w.document.querySelector('.fs-search'); assert.ok(filter.getAttribute('aria-label'));
    filter.value='PHOTO'; filter.dispatchEvent(new w.Event('input',{bubbles:true}));
    assert.equal([...w.document.querySelectorAll('.fs-table-wrap tbody tr')].filter(r=>!r.hidden).length,1);
    assert.equal(w.document.querySelector('.fs-count').textContent,'1 / 3');
    filter.value='nonexistent'; filter.dispatchEvent(new w.Event('input',{bubbles:true}));
    assert.equal(w.document.querySelector('.fs-empty').hidden,false);
    filter.value=''; filter.dispatchEvent(new w.Event('input',{bubbles:true}));
    assert.equal(w.document.querySelector('.fs-empty').hidden,true);
    assert.equal([...w.document.querySelectorAll('.fs-table-wrap tbody tr')].filter(r=>!r.hidden).length,3);
    w.document.querySelector('.fs-table-wrap tbody tr button').click();
    assert.ok(w.document.querySelector('.cm, .pop, .menu, .ctx, .ctxmenu') || w.document.body.textContent.includes('Copy file / folder'));
    w.__esmairoOpenTab('browser'); await tick();
    assert.equal(w.__workspaceTest.BR.tabs.length, originalTabs);
  } finally { dom.window.close(); }
});

test('Android video keeps its decoder while navigating and persists playback position', async () => {
  const dom = new JSDOM('<!doctype html><html class="is-android"><body><div id="app"></div></body></html>', {url:'https://example.test/', runScripts:'outside-only', pretendToBeVisual:true});
  const w = dom.window, calls = []; let incoming = null;
  w.EsmairoAndroidHub = {};
  w.matchMedia = () => ({matches:false, addListener(){}, removeListener(){}});
  w.api = new Proxy({
    boot:async()=>({pop:[],license:{licensed:true}}), load:async()=>null,
    launcherGetMode:async()=>({mode:'app',isDefault:false,platform:'android'}),
    dmList:async()=>({jobs:[],cfg:{},speedHist:[]}), monStatic:async()=>({}), monLive:async()=>null,
    pricingRefresh:async()=>null, json:async()=>({error:'offline'}),
    inlineVideoPlay:url=>calls.push(['open',url]), inlineVideoStop:()=>calls.push(['stop']),
    inlineVideoCommand:(cmd,v)=>calls.push([cmd,v]), inlineVideoPosition:()=>{}, inlineVideoFullscreen:()=>{},
    takeCommsIntent:async()=>{const result=incoming;incoming=null;return result;},
    placeCall:()=>calls.push(['placeCall']), sendSmsDirect:()=>calls.push(['sendSms']), openDownloads:()=>calls.push(['openDownloads']),
    inlineCommand:name=>calls.push(['browserCommand',name]), inlineNavigate:(url,id)=>calls.push(['browserNavigate',url,id]), inlinePosition:(...args)=>calls.push(['browserPosition',...args]), inlineClose:id=>calls.push(['browserClose',id]), pick:type=>{calls.push(['pick',type]); return Promise.resolve(null);},
    phonePermStatus:async()=>({contacts:false,callLog:false,callPhone:false,phoneState:false,sms:false,sendSms:false}), getSims:async()=>[]
  }, {get(target,key){if(key in target)return target[key];return String(key).startsWith('on')?()=>{}:async()=>null;}});
  try {
    for (const file of ['fx.js','scenes.js','fx3d.js','tools.js','office.js','link.js','comms.js','app.js']) {
      let source=readFileSync(join(__dirname,'../renderer',file),'utf8');
      if(file==='app.js') source=source.replace(/\}\)\(\);\s*$/, 'window.__videoTest = { D, MP, playIdx, posKey, migrateMediaPositions, activeMediaKey, BR, newTab, navTo, selectTab, closeTab };\n})();');
      w.eval(source);
    }
    await tick(); await tick();
    const {D,MP,playIdx,posKey,migrateMediaPositions,activeMediaKey,BR,newTab,navTo,selectTab,closeTab}=w.__videoTest;
    w.HTMLMediaElement.prototype.play = function() { return Promise.resolve(); };
    w.HTMLMediaElement.prototype.pause = function() {};
    w.HTMLMediaElement.prototype.load = function() {};
    // Each Android browser tab keeps its own native WebView identity.
    w.__esmairoOpenTab('browser');
    navTo('https://one.example/');
    const first = BR.tabs[BR.cur[BR.ap]];
    newTab({}); navTo('https://two.example/');
    const second = BR.tabs[BR.cur[BR.ap]];
    assert.notEqual(first.id, second.id);
    assert.ok(calls.some(c=>c[0]==='browserNavigate' && c[1]==='https://one.example/' && c[2]===first.id));
    assert.ok(calls.some(c=>c[0]==='browserNavigate' && c[1]==='https://two.example/' && c[2]===second.id));
    w.__esmairoInlineUrl(first.id,'https://one.example/updated');
    assert.equal(first.url,'https://one.example/updated');
    assert.equal(second.url,'https://two.example/');
    selectTab(BR.tabs.indexOf(first));
    const positions=calls.filter(c=>c[0]==='browserPosition');
    assert.equal(positions.at(-1)[7],first.id);
    closeTab(BR.tabs.indexOf(first));
    assert.ok(calls.some(c=>c[0]==='browserClose' && c[1]===first.id));
    assert.ok(!calls.some(c=>c[0]==='browserClose' && c[1]===second.id));
    D.media.video.list.push('/movie.mp4');
    w.__esmairoOpenTab('video'); playIdx('video',0);
    assert.equal(calls.filter(c=>c[0]==='open').length,1);
    assert.ok(w.document.querySelector('.media-toolbar-heading'));
    assert.ok(w.document.querySelector('.pl-search').getAttribute('aria-label'));
    assert.equal(w.document.querySelector('.media-more'),null, 'player controls are directly visible');
    const clear = w.document.querySelector('.player-clear');
    assert.ok(clear); clear.click();
    assert.equal(D.media.video.list.length,1, 'playlist remains until deletion is confirmed');
    w.document.querySelector('.ov .ma button').click(); await tick();
    assert.equal(D.media.video.list.length,1, 'cancelling keeps playlist');
    w.__esmairoInlineVideoState({time:120,duration:600,playing:true});
    w.__esmairoInlineVideoState({time:122,duration:600,playing:false});
    assert.equal(Object.values(D.media.pos)[0].t,122);
    const pausesBeforeNavigation = calls.filter(c=>c[0]==='pause').length;
    w.__esmairoOpenTab('home');
    assert.equal(calls.filter(c=>c[0]==='pause').length, pausesBeforeNavigation, 'navigation does not pause native video');
    assert.equal(MP.video.native,true);
    assert.equal(calls.filter(c=>c[0]==='stop').length,0);
    w.__esmairoOpenTab('video');
    assert.equal(calls.filter(c=>c[0]==='open').length,1);
    await tick(); const row=w.document.querySelector('#pl-list-unified .unified-media-play'); assert.ok(row); row.click();
    assert.equal(calls.filter(c=>c[0]==='open').length,1);
    assert.equal(calls.at(-1)[0],'play');
    playIdx('video',0);
    assert.ok(w.document.querySelector('#n-video .mnotice'));
    w.document.querySelector('#n-video .mnotice .pr').click();
    assert.ok(calls.some(c=>c[0]==='seek' && c[1]===122));
    assert.equal(calls.at(-1)[0],'play');
    // Music and video have independent lists and never advance into the other type.
    D.media.music.list.push('/song.mp3', '/song2.mp3'); w.__esmairoOpenTab('video'); await tick();
    assert.ok(w.document.querySelector('#pl-list-unified').textContent.includes('movie.mp4'));
    assert.ok(!w.document.querySelector('#pl-list-unified').textContent.includes('song.mp3'));
    const switchTo = name => w.document.querySelectorAll('.media-kind-switch button')[name === 'Music' ? 0 : 1].click();
    switchTo('Music'); await tick();
    assert.ok(w.document.querySelector('#ap'));
    assert.ok(!w.document.querySelector('#pl-list-unified').textContent.includes('movie.mp4'));
    w.document.querySelector('#pl-list-unified .unified-media-play').click(); await tick();
    assert.equal(D.media.music.i,0);
    MP.music.el.dispatchEvent(new w.Event('ended')); await tick();
    assert.equal(D.media.music.i,1, 'music advances to next song');
    const opens = calls.filter(c=>c[0]==='open').length;
    MP.music.el.dispatchEvent(new w.Event('ended')); await tick();
    assert.equal(calls.filter(c=>c[0]==='open').length,opens, 'last song does not launch video');
    assert.ok(w.document.querySelector('#ap'));
    MP.music.rep='all'; MP.music.el.dispatchEvent(new w.Event('ended')); await tick();
    assert.equal(D.media.music.i,0, 'music repeat wraps within music');
    // Stop resets only the selected internal track and preserves the independent video decoder.
    const videoOpenCount = calls.filter(c=>c[0]==='open').length;
    const stop = w.document.querySelector('#music-stop');
    assert.equal(stop.getAttribute('aria-label'), 'توقف');
    const selected = D.media.music.i;
    const sameTrack = D.media.music.list[selected];
    const migrated = migrateMediaPositions({[sameTrack]: {t:120,d:300}});
    assert.equal(migrated[posKey('music', sameTrack)].t,120);
    assert.equal(migrated[posKey('video', sameTrack)].t,120);
    D.media.pos[posKey('music', sameTrack)] = {t:120,d:300};
    D.media.pos[posKey('video', sameTrack)] = {t:99,d:300};
    stop.click();
    assert.equal(MP.music.el, null);
    assert.equal(D.media.music.i, selected);
    assert.equal(D.media.pos[posKey('music', sameTrack)], undefined);
    assert.equal(D.media.pos[posKey('video', sameTrack)].t,99, 'stopping music preserves the video resume position');
    assert.equal(calls.filter(c=>c[0]==='open').length, videoOpenCount);
    assert.equal(w.document.querySelector('#music-seek').value, '0');
    w.document.querySelector('#music-play').click();
    assert.ok(MP.music.el, 'play after stop recreates the selected track');
    assert.equal(MP.music.el.currentTime, 0);
    MP.music.shuf=true;
    const savedRandom = w.Math.random; w.Math.random = () => 0.99;
    MP.music.el.dispatchEvent(new w.Event('ended')); await tick();
    w.Math.random = savedRandom; MP.music.shuf=false; MP.music.rep='';
    assert.equal(D.media.music.i,1, 'shuffle remains within music');
    switchTo('Video'); await tick();
    assert.ok(w.document.querySelector('#vw'));
    Object.defineProperty(MP.music.el, 'paused', {value:false, configurable:true});
    assert.equal(activeMediaKey(), 'video', 'focused video transport does not target concurrently playing music');
    delete MP.music.el.paused;
    assert.ok(w.document.querySelector('#pl-list-unified').textContent.includes('movie.mp4'));
    assert.ok(!w.document.querySelector('#pl-list-unified').textContent.includes('song.mp3'));
    MP.video.rep='all'; w.__esmairoInlineVideoEnded(); await tick();
    assert.equal(D.media.music.i,1, 'video repeat does not select music');
    D.media.music.list.push('/Media/Albums/A/one.mp3','/Media/Albums/B/two.mp3');
    switchTo('Music'); await tick();
    assert.ok(w.document.querySelector('.unified-folder'), 'music playlist has folder groups');
    assert.ok(w.document.querySelector('#pl-list-unified').textContent.includes('one.mp3'));
    w.document.querySelector('.player-collapse-all').click();
    assert.ok(!w.document.querySelector('#pl-list-unified').textContent.includes('one.mp3'), 'collapse all hides folder contents');
    assert.ok([...w.document.querySelectorAll('.unified-folder')].every(b=>b.getAttribute('aria-expanded')==='false'));
    w.document.querySelector('.player-expand-all').click();
    assert.ok(w.document.querySelector('#pl-list-unified').textContent.includes('one.mp3'), 'expand all restores contents');
    assert.ok(w.document.querySelector('#pl-list-unified').textContent.includes('two.mp3'));
    const videoCount = D.media.video.list.length;
    w.document.querySelector('.player-clear').click();
    [...w.document.querySelectorAll('.ov .ma button')].at(-1).click(); await tick();
    assert.equal(D.media.music.list.length,0, 'clearing music empties only music');
    assert.equal(D.media.video.list.length,videoCount, 'clearing music preserves video');
    incoming={tool:'esphone',number:'+123456789',body:''};
    await w.__esmairoConsumeCommsIntent(); await tick();
    assert.equal(w.document.querySelector('.cm-dial-in').value, '+123456789');
    incoming={tool:'essms',number:'123456789',body:'draft'};
    await w.__esmairoConsumeCommsIntent(); await tick();
    assert.equal(w.document.querySelector('.cm-sms input[type=tel]').value, '123456789');
    assert.equal(w.document.querySelector('.cm-sms textarea').value, 'draft');
    assert.ok(!calls.some(c=>c[0]==='placeCall' || c[0]==='sendSms'));
    w.__esmairoOpenTab('downloads');
    assert.ok(calls.some(c=>c[0]==='openDownloads'), 'Android continues to open its native download manager');
    w.__esmairoOpenTab('browser');
    const browserButtons=w.document.querySelectorAll('.br-navgrp button');
    browserButtons[0].click(); browserButtons[1].click(); browserButtons[2].click();
    assert.deepEqual(calls.filter(c=>c[0]==='browserCommand').map(c=>c[1]), ['back','forward','reload']);
    w.__esmairoOpenTab('explorer');
    assert.ok(w.document.querySelector('.explorer-mobile-workspace'));
    assert.ok(!calls.some(c=>c[0]==='pick'));
    w.document.querySelector('.explorer-open-picker').click();
    assert.ok(calls.some(c=>c[0]==='pick' && c[1]==='folder'));

  } finally { dom.window.close(); }
});

test('desktop email account switcher displays the correct account inbox', async () => {
  const dom = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', {url:'https://example.test/', runScripts:'outside-only', pretendToBeVisual:true});
  const w=dom.window;
  w.matchMedia = () => ({matches:false,addListener(){},removeListener(){}});
  const accounts=[{id:'g',email:'alice@example.com',provider:'google'},{id:'m',email:'bob@example.com',provider:'microsoft'}];
  w.api = new Proxy({
    boot:async()=>({pop:[],license:{licensed:true}}), load:async()=>null,
    launcherGetMode:async()=>({mode:'app',isDefault:false,platform:'win32'}),
    dmList:async()=>({jobs:[],cfg:{},speedHist:[]}), monStatic:async()=>({}), monLive:async()=>null,
    pricingRefresh:async()=>null, json:async()=>({error:'offline'}),
    emailList:async()=>({ok:true,data:accounts}),
    emailInbox:async id=>({ok:true,data:[{id,accountId:id,subject:id==='g'?'Alice subject':'Bob subject',from:'Sender',date:'2026-01-01',preview:'Preview',unread:true}]}),
    emailMessage:async(id,messageId)=>({ok:true,data:{id:messageId,accountId:id,subject:'Alice subject',body:'<script>not HTML</script>',from:'Sender'}}),
  }, {get(target,key){if(key in target)return target[key];return String(key).startsWith('on')?()=>{}:async()=>null;}});
  try {
    for(const file of ['fx.js','scenes.js','fx3d.js','tools.js','office.js','link.js','comms.js','app.js']) w.eval(readFileSync(join(__dirname,'../renderer',file),'utf8'));
    await tick(); await tick(); w.__esmairoOpenTab('mail'); await tick(); await tick(); await tick();
    assert.equal(w.document.documentElement.dir,'rtl');
    assert.match(w.document.querySelector('.mail-inbox').textContent,/Alice subject/);
    assert.match(w.document.querySelector('.mail-inbox').textContent,/Bob subject/);
    const select=[...w.document.querySelectorAll('.mail-switcher-panel button')].find(b=>b.textContent.includes('alice@example.com'));
    assert.ok(select); select.click(); await tick(); await tick();
    assert.match(w.document.querySelector('.mail-inbox').textContent,/Alice subject/);
    assert.doesNotMatch(w.document.querySelector('.mail-inbox').textContent,/Bob subject/);
    assert.match(w.document.querySelector('.mail-inbox').textContent,/alice@example.com/);
    assert.equal(w.document.querySelector('.mail-switcher-panel button[aria-pressed=true]').textContent.includes('alice@example.com'),true);
    w.document.querySelector('.mail-message').click(); await tick(); await tick();
    assert.match(w.document.querySelector('.mail-reader pre').textContent, /<script>not HTML<\/script>/);
    assert.equal(w.document.querySelector('.mail-reader script'),null);
    w.document.querySelector('.mail-reader button').click(); assert.ok(w.document.querySelector('.mail-inbox'));
  } finally {w.close();}
});
