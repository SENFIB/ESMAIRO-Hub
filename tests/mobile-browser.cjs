const { chromium: pw } = require('playwright-core');
const path = require('node:path');
(async () => {
 const browser = await pw.launch({args: ['--no-sandbox'], executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', headless: true});
 const page = await browser.newPage({viewport:{width:360,height:780},isMobile:true,hasTouch:true});
 await page.setContent('<!doctype html><html class="is-android"><body><main></main></body></html>');
 await page.evaluate(() => {
   window.errors=[]; addEventListener('error',e=>errors.push(e.message));
   window.EsmairoAndroidHub={};
   const contacts=Array.from({length:250},(_,i)=>({id:String(i),name:'Person '+i,number:'0912'+String(i).padStart(7,'0')}));
   window.api={phonePermStatus:async()=>({contacts:true,callLog:true,callPhone:true,phoneState:true,sms:true,sendSms:true}),getSims:async()=>[],getContacts:async()=>contacts,getCallLogs:async()=>[],getSmsList:async()=>Array.from({length:150},(_,i)=>({id:String(i),threadId:String(i),address:'Number '+i,body:'message '+i,date:Date.now()-i,type:1})), placeCall(){}};
   window.h=(tag,a={},...kids)=>{const e=document.createElement(tag);for(const [k,v] of Object.entries(a)){ if(k==='class')e.className=v;else if(k.startsWith('on')&&typeof v==='function')e.addEventListener(k.slice(2),v);else if(v!==false&&v!=null)e.setAttribute(k,v===true?'':v)}for(const k of kids.flat())if(k!=null&&k!==false)e.append(k.nodeType?k:document.createTextNode(k));return e};
 });
 await page.addStyleTag({path:path.join(__dirname, '../renderer/comms.css')});
 await page.addScriptTag({path:path.join(__dirname, '../renderer/comms.js')});
 await page.evaluate(()=>document.querySelector('main').replaceChildren(ESMAIRO_COMMS.renderPhone({h,toast:()=>{},lang:'en'})));
 await page.getByRole('button',{name:'Contacts (250)'}).waitFor();
 await page.getByRole('button',{name:'Contacts (250)'}).click();
 if(await page.locator('.cm-list .cm-card').count()!==100)throw Error('contact pagination');
 await page.getByRole('button',{name:'Show more (100/250)'}).click();
 if(await page.locator('.cm-list .cm-card').count()!==200)throw Error('more contacts');
 const search=page.locator('input[type=search]'); await search.focus(); await search.fill('Person 23');
 if(!(await search.evaluate(e=>e===document.activeElement)))throw Error('lost focus');
 if(await page.locator('.cm-list .cm-card').count()!==11)throw Error('contact filter');
 await search.pressSequentially('4');
 if(await page.locator('.cm-list .cm-card').count()!==1)throw Error('continued typing');
 await page.evaluate(()=>document.querySelector('main').replaceChildren(ESMAIRO_COMMS.renderSms({h,toast:()=>{},lang:'en'})));
 await page.getByRole('button',{name:'Chats (150)'}).waitFor();
 if(await page.locator('.cm-list > .cm-msg').count()!==100)throw Error('sms pagination');
 await page.getByRole('button',{name:'Show more (100/150)'}).click();
 if(await page.locator('.cm-list > .cm-msg').count()!==150)throw Error('more messages');
 const s=page.locator('input[type=search]');await s.focus();await s.fill('message 14');
 if(!(await s.evaluate(e=>e===document.activeElement)))throw Error('sms lost focus');
 if(await page.locator('.cm-list > .cm-msg').count()!==11)throw Error('sms filter');
 // Use actual browser layout rather than jsdom's zero-size scroll metrics.
 for (const count of [10,40,100,500]) {
   await page.evaluate(count => {
     window.threadMessages=Array.from({length:count},(_,i)=>({id:String(i),threadId:'thread-'+count,address:'09120000000',body:'message '+i,date:i+1,type:1}));
     window.api.getSmsList=async()=>window.threadMessages.slice();
     document.querySelector('main').replaceChildren(ESMAIRO_COMMS.renderSms({h,toast:()=>{},lang:'en'}));
   },count);
   await page.locator('.cm-list > .cm-msg').first().waitFor();
   await page.locator('.cm-list > .cm-msg').first().click();
   const list=page.locator('.cm-msg-list');
   await page.waitForFunction(() => { const e=document.querySelector('.cm-msg-list');return e && e.scrollHeight-e.clientHeight-e.scrollTop<3; });
   if(await list.locator('.cm-message-content > .cm-msg').count()!==count)throw Error('thread count '+count);
   if(count===40) {
     await list.evaluate(e=>{e.dispatchEvent(new WheelEvent('wheel',{deltaY:-500}));e.scrollTop=0;e.dispatchEvent(new Event('scroll'));});
     await page.waitForTimeout(80);
     if(await page.locator('.cm-jump-latest').isHidden())throw Error('latest button hidden when reading older');
     await page.evaluate(()=>{threadMessages.push({id:'new',threadId:'thread-40',address:'09120000000',body:'new arrival',date:1000,type:1});window.__esmairoCommsChanged('sms');});
     await page.waitForFunction(()=>document.querySelector('.cm-msg-list')?.textContent.includes('new arrival'));
     if(await list.evaluate(e=>e.scrollTop)>5)throw Error('new message pulled reader away from older messages');
     await page.locator('.cm-thread-wrap .cm-bar button').first().click();
     await page.locator('.cm-list > .cm-msg').first().click();
     await page.waitForTimeout(100);
     if(await list.evaluate(e=>e.scrollTop)>5)throw Error('reading position not restored');
     await page.locator('.cm-jump-latest').click();
     await page.waitForFunction(()=>{const e=document.querySelector('.cm-msg-list');return e.scrollHeight-e.clientHeight-e.scrollTop<3;});
     await page.evaluate(()=>{threadMessages.push({id:'new2',threadId:'thread-40',address:'09120000000',body:'latest arrival',date:1001,type:1});window.__esmairoCommsChanged('sms');});
     await page.waitForFunction(()=>document.querySelector('.cm-msg-list')?.textContent.includes('latest arrival'));
     await page.waitForFunction(()=>{const e=document.querySelector('.cm-msg-list');return e.scrollHeight-e.clientHeight-e.scrollTop<3;});
     await list.evaluate(e=>{const d=document.createElement('div');d.style.height='300px';e.querySelector('.cm-message-content').append(d);});
     await page.waitForFunction(()=>{const e=document.querySelector('.cm-msg-list');return e.scrollHeight-e.clientHeight-e.scrollTop<3;});
   }
 }
 const errors=await page.evaluate(()=>window.errors);if(errors.length)throw Error(errors.join('\n'));
 console.log('Phone contacts/SMS real-browser touch smoke: passed');
 // Exercise the real shell, layout and navigation with a mocked Android bridge.
 const shell = await browser.newPage({viewport:{width:320,height:720},isMobile:true,hasTouch:true});
 await shell.setContent('<!doctype html><html class="is-android"><head><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"></head><body><div id="wp-bg"></div><div id="wp-dim"></div><div id="wp-vig"></div><div id="app"></div></body></html>');
 await shell.evaluate(() => {
   window.shellErrors=[]; addEventListener('error', e=>shellErrors.push(e.message));
   window.EsmairoAndroidHub={};
   const base={
     onBrandingChanged: fn => { window.brandingCallback=fn; },
     onLicenseChanged: fn => { window.licenseCallback=fn; },
     boot:async()=>({pop:[],license:{licensed:true},appVersion:'2.17.0'}), load:async()=>null,
     launcherGetMode:async()=>({mode:'app',isDefault:false,platform:'android'}),
     dmList:async()=>({jobs:[],cfg:{},speedHist:[]}), monStatic:async()=>({}),monLive:async()=>null,
     pricingRefresh:async()=>null,json:async()=>({error:'offline'}),
     inlineCommand:name=>{(window.browserCommands ||= []).push(name);}, inlinePosition:(...args)=>{window.browserPosition=args;},
     pick:async type=>{window.picked=type; return null;},
     phonePermStatus:async()=>({contacts:true,callLog:true,callPhone:true,phoneState:true,sms:true,sendSms:true}),
     getSims:async()=>[],getContacts:async()=>[],getCallLogs:async()=>[],getSmsList:async()=>[]
   };
   window.api=new Proxy(base,{get(o,k){if(k in o)return o[k];return String(k).startsWith('on')?()=>{}:async()=>null;}});
 });
 for (const file of ['style.css','office.css','link.css','comms.css']) await shell.addStyleTag({path:path.join(__dirname,'../renderer',file)});
 for (const file of ['fx.js','scenes.js','fx3d.js','tools.js','office.js','link.js','comms.js','app.js']) await shell.addScriptTag({path:path.join(__dirname,'../renderer',file)});
 await shell.locator('#app main').waitFor();
 const langButton = shell.locator('header .lang-pill:not(.mp-pill)');
 if (await shell.evaluate(()=>document.documentElement.lang) !== 'fa') throw Error('Persian should be the default');
 if (await shell.locator('.home-application').count() !== 4) throw Error('workspace application rail missing');
 await langButton.click(); await shell.locator('.language-choice[lang=en]').click();
 await langButton.click();
 if (await shell.evaluate(()=>document.documentElement.lang) !== 'en') throw Error('language changed on opening');
 if (await shell.locator('.language-choice').count() !== 3) throw Error('language choices missing');
 await shell.locator('.language-choice[lang=fa]').click();
 if (await shell.evaluate(()=>document.documentElement.lang) !== 'fa') throw Error('Persian was not selected');
 await langButton.click();
 await shell.locator('.ov .ma button').click();
 if (await shell.evaluate(()=>document.documentElement.lang) !== 'fa') throw Error('language changed on cancel');
 await langButton.click(); await shell.locator('.language-choice[lang=en]').click();
 if (await shell.evaluate(()=>document.documentElement.lang) !== 'en') throw Error('English was not selected');
 await shell.locator('.home-layout-toggle').click();
 for (const width of [320,360,430]) {
   await shell.setViewportSize({width,height:720});
   const layout = await shell.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,touch:getComputedStyle(document.querySelector('nav .nav-item')).touchAction}));
   if (layout.scroll > layout.width + 1) throw Error('shell overflows at '+width+'px');
   if (layout.touch !== 'pan-x') throw Error('navigation does not allow horizontal touch scrolling');
   const overview = await shell.evaluate(() => {
     const stage = document.querySelector('.dashboard-stage'), widgets = stage && stage.querySelector('.home-widgets');
     if (!stage || !widgets || !widgets.querySelector('[data-widget=calendar]')) return null;
     const a=stage.getBoundingClientRect(), b=widgets.getBoundingClientRect();
     return {left:a.left, right:a.right, widgetLeft:b.left, widgetRight:b.right};
   });
   if (!overview || overview.widgetLeft < overview.left - 1 || overview.widgetRight > overview.right + 1) throw Error('overview widgets overflow at '+width+'px: '+JSON.stringify(overview));
   const grid = await shell.evaluate(() => {
     const rect = el => { const r=el.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}; };
     return {above:[...document.querySelectorAll('.home-slots-above .home-slot')].map(rect),search:rect(document.querySelector('.slot-search')),below:[...document.querySelectorAll('.home-slots-below .home-slot')].map(rect)};
   });
   const {above,search,below}=grid;
   if (above.length!==3 || below.length!==3 || above.some(r=>r.width<1 || r.height<1 || r.bottom>search.top+1) || below.some(r=>r.width<1 || r.height<1 || r.top<search.bottom-1) || search.left < -1 || search.right > width+1) throw Error('three visible boxes above and below search required at '+width+'px: '+JSON.stringify(grid));

 }
 await shell.locator('.home-layout-toggle').click();
 await shell.evaluate(() => window.licenseCallback({licensed:false, keyMasked:'', maxFreeApps:5, maxFreeGroups:1}));
 if (await shell.locator('.home-slot.empty').count() !== 10 || await shell.locator('.home-slot .home-panel, .home-slot select').count() !== 0) throw Error('free dashboard slots must be empty');
 await shell.evaluate(() => window.licenseCallback({licensed:true}));
 if (await shell.locator('[data-slot="1"] [data-widget=search]').count() !== 1 || await shell.locator('[data-slot="0"] [data-widget=calendar]').count() !== 1) throw Error('premium default order');
 if (await shell.locator('[data-slot="1"] .dashboard-search input').count() !== 1) throw Error('search must be directly usable');
 await shell.locator('[data-slot="1"] .dashboard-search input').fill('browser test');
 if (await shell.locator('.home-widget-dialog').count()) throw Error('search opened a dialog');
 // Search is fixed in the center; other slots can be edited around it.
 await shell.locator('.home-layout-toggle').click();
 if (await shell.locator('[data-slot="1"] .dashboard-search input').count() !== 1) throw Error('search missing while editing');
 await shell.locator('.home-layout-toggle').click();
 await shell.evaluate(()=>window.__esmairoOpenTab('library'));
 if (await shell.locator('.library-columns > .col').count() !== 1) throw Error('Android library must have one column');
 for (const width of [320,360,430]) {
   await shell.setViewportSize({width,height:720});
   const layout = await shell.evaluate(() => ({width:document.documentElement.clientWidth, scroll:document.documentElement.scrollWidth}));
   if (layout.scroll > layout.width + 1) throw Error('library overflows at '+width+'px');
 }
 await shell.evaluate(()=>window.__esmairoOpenTab('tools'));
 for (const width of [320,360,430]) for (const direction of ['rtl','ltr']) for (const theme of ['light','dark']) {
   await shell.setViewportSize({width,height:720});
   const layout = await shell.evaluate(({direction,theme})=>{
     document.documentElement.dir=direction;document.documentElement.dataset.t=theme;
     const root=document.querySelector('.tools-wrap');
     return {overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
       header:!!root.querySelector('.workspace-page-header h1'),cards:root.querySelectorAll('.tool-card').length,
       descriptions:root.querySelectorAll('.tool-card-category').length};
   },{direction,theme});
   if(layout.overflow>1 || !layout.header || !layout.cards || layout.cards!==layout.descriptions) throw Error('tools layout '+width+' '+direction+' '+theme+': '+JSON.stringify(layout));
 }
 await shell.evaluate(()=>{document.documentElement.dir='ltr';window.__esmairoGoHome();});
 await shell.evaluate(()=>window.__esmairoOpenTab('browser'));
 await shell.locator('.brw.pro').waitFor();
 for (const width of [320,360,430,768]) {
   await shell.setViewportSize({width,height:720});
   const overflowing = await shell.evaluate(() => [...document.querySelectorAll('.brw.pro,.brbar.pro,.br-omni,.br-actgrp,.brtabs.pro,.br-profs')].map(e => ({name:e.className,client:e.clientWidth,scroll:e.scrollWidth})).filter(x => x.scroll > x.client + 2));
   if (overflowing.length) throw Error('browser control overflow at '+width+': '+JSON.stringify(overflowing));
 }
 await shell.setViewportSize({width:320,height:720});
 if (await shell.locator('.br-start-mobile .br-start-hero').count()!==1) throw Error('browser start page missing');
 for (const label of ['Back','Forward','Reload']) await shell.getByRole('button',{name:label,exact:true}).first().click();
 if (JSON.stringify(await shell.evaluate(()=>window.browserCommands)) !== JSON.stringify(['back','forward','reload'])) throw Error('browser controls not connected');
 await shell.evaluate(()=>window.__esmairoOpenTab('explorer'));
 if (await shell.locator('.explorer-mobile-workspace').count()!==1) throw Error('mobile file workspace missing');
 for (const width of [320,360,430]) {
   await shell.setViewportSize({width,height:720});
   const view=await shell.evaluate(()=>({overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth, width:document.querySelector('.explorer-mobile').getBoundingClientRect().width}));
   if (view.overflow>1 || view.width>width) throw Error('file workspace overflow: '+JSON.stringify(view));
 }
 await shell.locator('.explorer-open-picker').click();
 if (await shell.evaluate(()=>window.picked) !== 'folder') throw Error('file picker not invoked');
 await shell.setViewportSize({width:320,height:720});
 await shell.evaluate(()=>window.__esmairoOpenTab('settings'));
 await shell.locator('#app main .set').waitFor();
 // Test the actual computed Android surfaces, including photo wallpaper mode.
 for (const theme of ['light','dark','light']) {
   await shell.evaluate(theme => {
     const select = [...document.querySelectorAll('main select')].find(x => [...x.options].some(o => o.value === 'system') && [...x.options].some(o => o.value === 'light'));
     if (!select) throw Error('theme selector missing');
     select.value = theme; select.dispatchEvent(new Event('change', {bubbles:true}));
     document.documentElement.classList.add('has-photo-wp');
   }, theme);
   const colors = await shell.evaluate(() => {
     const rgb = el => (getComputedStyle(el).backgroundColor.match(/[\d.]+/g) || []).slice(0,3).map(Number);
     return {theme:document.documentElement.dataset.t, card:rgb(document.querySelector('main .card')), header:rgb(document.querySelector('header'))};
   });
   if (colors.theme !== theme) throw Error('theme was not applied: '+JSON.stringify(colors));
   for (const key of ['card','header']) {
     const average = colors[key].reduce((a,b)=>a+b,0)/3;
     if (theme === 'light' ? average < 190 : average > 100) throw Error('incorrect '+theme+' '+key+' surface: '+JSON.stringify(colors));
   }
 }
 await shell.evaluate(() => document.documentElement.classList.remove('has-photo-wp'));
 const before = await shell.evaluate(()=>{const m=document.querySelector('#app main');m.scrollTop=180;return m.scrollTop});
 if (before < 1) throw Error('settings not scrollable on phone');
 await shell.evaluate(()=>window.brandingCallback({en:'Test',fa:'تست',ar:'اختبار'}));
 const after = await shell.evaluate(()=>document.querySelector('#app main').scrollTop);
 if (after !== before) throw Error('settings scroll position lost on refresh');
 await shell.evaluate(()=>window.__esmairoOpenTab('video'));
 await shell.locator('.media-workspace .ctl').waitFor();
 // Check the actual rendered foreground, backgrounds and geometry, not just one CSS value.
 for (const platform of ['android','desktop']) for (const theme of ['light','dark']) for (const width of [320,360,430,780]) {
   await shell.setViewportSize({width,height:720});
   const check = await shell.evaluate(({platform,theme}) => {
     document.documentElement.classList.toggle('is-android', platform === 'android');
     document.documentElement.dataset.t = theme;
     const ctl = document.querySelector('.media-controls'), box = ctl.getBoundingClientRect();
     const buttons = [...ctl.querySelectorAll('button')].filter(e => e.getBoundingClientRect().width);
     const rgb = color => (color.match(/[\d.]+/g)||[]).slice(0,3).map(Number);
     const lum = color => {const c=rgb(color).map(v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*c[0]+.7152*c[1]+.0722*c[2];};
     const contrast = (a,b) => {let x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
     const bounds = buttons.map(e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,contrast:contrast(s.color,s.backgroundColor),title:e.title};});
     const overlap = bounds.some((a,i)=>bounds.slice(i+1).some(b=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1 && Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1));
     return {bounds,overlap,clipped:bounds.some(r=>r.left<box.left-1||r.right>box.right+1||r.top<box.top-1||r.bottom>box.bottom+1), bar:getComputedStyle(ctl).backgroundColor,seek:document.querySelector('#video-seek').getBoundingClientRect().width};
   },{platform,theme});
   if (check.overlap || check.clipped || check.seek < 100 || check.bounds.some(b=>b.contrast < 3)) throw Error('media controls invalid '+platform+' '+theme+' '+width+': '+JSON.stringify(check));
 }
 await shell.evaluate(() => {document.documentElement.classList.add('is-android');document.documentElement.dataset.t='light';});
 await shell.setViewportSize({width:320,height:720});
 await shell.locator('#video-autonext').click();
 if (await shell.locator('#video-autonext').evaluate(e=>e.classList.contains('on'))) throw Error('auto next did not toggle off');
 await shell.locator('#video-autonext').click();
 if (!await shell.locator('#video-autonext').evaluate(e=>e.classList.contains('on'))) throw Error('auto next did not toggle on');
 // Native VLC's fullscreen uses a class rather than the browser Fullscreen API.
 await shell.evaluate(()=>document.documentElement.classList.add('native-video-fullscreen'));
 const nativeBar = await shell.locator('#vw .media-controls').evaluate(e=>getComputedStyle(e).backgroundColor);
 if (nativeBar !== 'rgb(17, 29, 43)') throw Error('native fullscreen control surface differs: '+nativeBar);
 await shell.evaluate(()=>document.documentElement.classList.remove('native-video-fullscreen'));
 if (await shell.locator('.tool-full-toggle').getAttribute('aria-pressed') !== 'true') throw Error('tools should default to fullscreen');
 const fullBounds = await shell.evaluate(() => { const el=document.querySelector('#app main'), r=el.getBoundingClientRect(); return {left:r.left,top:r.top,width:r.width,height:r.height, vw:innerWidth,vh:innerHeight,background:getComputedStyle(el).backgroundColor}; });
 if (fullBounds.background !== 'rgba(0, 0, 0, 0)') throw Error('fullscreen tool must show selected wallpaper: '+JSON.stringify(fullBounds));
 if (Math.abs(fullBounds.left)>1 || Math.abs(fullBounds.top)>1 || Math.abs(fullBounds.width-fullBounds.vw)>1 || Math.abs(fullBounds.height-fullBounds.vh)>2) throw Error('tool workspace does not fill screen: '+JSON.stringify(fullBounds));
 const shellHidden=await shell.evaluate(()=>['header','nav','#mob-vitals'].map(s=>getComputedStyle(document.querySelector('#app '+s)).visibility));
 if(shellHidden.some(v=>v!=='hidden')) throw Error('shell visible behind fullscreen: '+shellHidden);
 await shell.locator('.tool-full-toggle').click();
 const shellRestored=await shell.evaluate(()=>['header','nav'].map(s=>getComputedStyle(document.querySelector('#app '+s)).visibility));
 if(shellRestored.some(v=>v!=='visible')) throw Error('shell did not return after fullscreen: '+shellRestored);
 await shell.evaluate(()=>window.__esmairoOpenTab('esphone'));
 await shell.locator('.cm-phone .cm-tab').filter({hasText:'Keypad'}).click();
 await shell.locator('.cm-dial-shell').waitFor();
 const phoneBg = await shell.locator('#app main').evaluate(el=>getComputedStyle(el).backgroundColor);
 if (phoneBg === 'rgba(0, 0, 0, 0)') throw Error('phone workspace must not inherit wallpaper');
 for (const width of [320,360,430]) {
   await shell.setViewportSize({width,height:720});
   const phone = await shell.evaluate(() => ({overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth, keys:document.querySelectorAll('.cm-dial-grid .cm-key').length, hero:!!document.querySelector('.cm-phone .cm-hero-mark')}));
   if (phone.overflow > 1 || phone.keys !== 12 || phone.hero) throw Error('dialer layout: '+JSON.stringify(phone));
 }
 await shell.evaluate(()=>window.__esmairoOpenTab('essms'));
 await shell.locator('.cm-wrap').waitFor();
 for (const theme of ['light','dark']) {
   const sms = await shell.evaluate(theme => {document.documentElement.dataset.t=theme; const root=document.querySelector('.cm-sms');return {overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth, hero:!!root.querySelector('.cm-hero-mark'), tabs:root.querySelectorAll('.cm-tab').length};},theme);
   if (sms.overflow > 1 || sms.hero || sms.tabs < 2) throw Error('messaging layout: '+JSON.stringify(sms));
   if (await shell.locator('.cm-sms').innerText().then(t => /Smart Paste|تشخیص سریع/.test(t))) throw Error('old detection screen is still exposed');
 }
 await shell.evaluate(()=>window.__esmairoOpenTab('fortune'));
 for (const width of [320,360,430]) {
   await shell.setViewportSize({width,height:720});
   const guide=await shell.locator('.fortune-guide').evaluate(el=>({width:el.getBoundingClientRect().width,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,steps:el.querySelectorAll('li').length}));
   if (guide.width>width || guide.overflow>1 || guide.steps<3) throw Error('fortune guide layout: '+JSON.stringify(guide));
 }
 const bgOf=sel=>shell.locator(sel).evaluate(el=>getComputedStyle(el,'::before').backgroundImage);
 if (!(await bgOf('.fortune-room')).includes('fortune-hafez.jpg')) throw Error('Hafez background missing');
 await shell.getByRole('button',{name:'Coffee',exact:true}).click();
 if (!(await bgOf('.fortune-room')).includes('fortune-coffee.jpg')) throw Error('coffee background missing');
 await shell.getByRole('button',{name:'Tarot',exact:true}).click();
 if (!(await bgOf('.fortune-room')).includes('fortune-tarot.jpg')) throw Error('tarot background missing');
 if (!await shell.locator('.fortune-guide').innerText().then(t=>t.includes('not preassigned'))) throw Error('tarot guide did not change');
 await shell.locator('.fortune-card').first().click();
 if (await shell.locator('.fortune-result').count() !== 1 || await shell.locator('.fortune-guide[data-mode=tarot]').count() !== 1) throw Error('guide lost after tarot draw');
 await shell.getByRole('button',{name:'Intention',exact:true}).click();
 if (!await shell.locator('.fortune-guide').innerText().then(t=>t.includes('does not perform religious istikhara'))) throw Error('symbolic intention disclaimer missing');
 if (!(await bgOf('.fortune-room')).includes('fortune-intention.jpg')) throw Error('intention background missing');
 await shell.addScriptTag({path:path.join(__dirname,'../renderer/data/quran.js')});
 await shell.addScriptTag({path:path.join(__dirname,'../renderer/data/prayers.js')});
 await shell.evaluate(()=>window.__esmairoOpenTab('quran'));
 if (!(await bgOf('.quran-room')).includes('quran-background.jpg')) throw Error('Quran background missing');
 await shell.evaluate(()=>window.__esmairoOpenTab('supplications'));
 if (!(await bgOf('.prayers-room')).includes('prayers-background.jpg')) throw Error('prayers background missing');
 const shellErrors=await shell.evaluate(()=>window.shellErrors);if(shellErrors.length)throw Error(shellErrors.join(' '));
 console.log('Android shell responsive navigation smoke: passed');
 const desktop=await browser.newPage({viewport:{width:1100,height:760}});
 await desktop.setContent('<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="app"></div></body></html>');
 await desktop.evaluate(()=>{
   const impl={boot:async()=>({pop:[],license:{licensed:true}}),load:async()=>null,launcherGetMode:async()=>({mode:'app',isDefault:false,platform:'win32'}),dmList:async()=>({jobs:[],cfg:{},speedHist:[]}),monStatic:async()=>({}),monLive:async()=>null,pricingRefresh:async()=>null,json:async()=>({error:'offline'}),fsDrives:async()=>[{p:'C:\\',t:100,f:50}],fsKnown:async()=>[['Documents','C:\\Documents']],fsList:async()=>({items:[{n:'report.pdf',d:false,s:42},{n:'Photos',d:true,s:0}]})};
   window.api=new Proxy(impl,{get(o,k){if(k in o)return o[k];return String(k).startsWith('on')?()=>{}:async()=>null;}});
 });
 for (const file of ['style.css','office.css','link.css','comms.css']) await desktop.addStyleTag({path:path.join(__dirname,'../renderer',file)});
 for (const file of ['fx.js','scenes.js','fx3d.js','tools.js','office.js','link.js','comms.js','app.js']) await desktop.addScriptTag({path:path.join(__dirname,'../renderer',file)});
 if (await desktop.locator('#hero-vitals').count()) throw Error('duplicate system information in greeting');
 if (await desktop.locator('.launch-hero').innerText().then(t=>/صرفاً سرگرمی/.test(t))) throw Error('greeting has unwanted entertainment suffix');
 await desktop.evaluate(()=>window.__esmairoOpenTab('explorer'));
 await desktop.locator('.explorer-side-item').filter({hasText:'Documents'}).click();
 await desktop.locator('.fs-search').waitFor();
 await desktop.locator('.fs-search').fill('report');
 if (await desktop.locator('tbody tr:visible').count()!==1 || !await desktop.locator('.fs-count').innerText().then(t=>t.includes('۱ / ۲') || t.includes('1 / 2'))) throw Error('desktop file filter');
 for (const theme of ['dark','light']) {
   const view=await desktop.evaluate(theme=>{document.documentElement.dataset.t=theme;const el=document.querySelector('#explorer-shell');return {overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,width:el.getBoundingClientRect().width};},theme);
   if(view.overflow>1 || view.width>1100) throw Error('desktop explorer layout: '+JSON.stringify(view));
 }
 await desktop.evaluate(()=>window.__esmairoOpenTab('browser'));
 if (await desktop.locator('.br-start-hero').count()!==1) throw Error('desktop browser start page missing');
 await desktop.close();
 await browser.close();
})().catch(e=>{console.error('::error::' + String(e.stack || e).replace(/%/g, '%25').replace(/\n/g, '%0A').replace(/\r/g, '%0D'));process.exit(1)});
