const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { JSDOM } = require('jsdom');
const tick = () => new Promise(r => setTimeout(r, 0));

test('dashboard opens a separate desktop file manager and preserves browser tabs', async () => {
  const dom = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', {url:'https://example.test/', runScripts:'outside-only', pretendToBeVisual:true});
  const w = dom.window;
  w.localStorage.setItem('eh_tool_todos', JSON.stringify([{t:'Finish project',done:false}]));
  w.localStorage.setItem('eh_tool_notes', JSON.stringify([{title:'My real note',at:10}]));
  w.matchMedia = () => ({ matches:false, addListener(){}, removeListener(){} });
  w.api = new Proxy({
    boot: async () => ({ pop:[], license:{licensed:true}, appVersion:'2.17.0' }), load: async () => null,
    launcherGetMode: async () => ({mode:'app',isDefault:false,platform:'win32'}),
    dmList: async () => ({jobs:[],cfg:{},speedHist:[]}), monStatic:async()=>({}), monLive:async()=>null,
    fsDrives:async()=>[{p:'C:\\',t:100,f:50}], fsKnown:async()=>[['Documents','C:\\Documents']],
    fsList:async()=>({items:[{n:'test.txt',d:false,s:42}]}), pricingRefresh:async()=>null, json:async()=>({error:'offline'})
  }, {get(target,key){ if(key in target) return target[key]; return key.startsWith('on') ? ()=>{} : async()=>null; }});
  try {
    for (const file of ['fx.js','scenes.js','fx3d.js','tools.js','office.js','link.js','comms.js','app.js']) {
      let source = readFileSync(join(__dirname,'../renderer',file),'utf8');
      if(file==='app.js') source=source.replace(/\}\)\(\);\s*$/, 'window.__workspaceTest = { BR, EXPLORER, fsGo, openExplorer };\n})();');
      w.eval(source);
    }
    await tick(); await tick();
    assert.equal(w.document.querySelectorAll('.dashboard-shortcut').length, 8);
    assert.match(w.document.querySelector('#dashboard-clock').textContent, /\d/);
    assert.match(w.document.querySelector('.dashboard-stage').textContent, /Finish project/);
    assert.match(w.document.querySelector('.dashboard-stage').textContent, /My real note/);
    assert.equal(w.document.querySelectorAll('.home-widgets').length, 1);
    assert.ok(w.document.querySelector('.dashboard-stage .home-widgets .mini-calendar'), 'calendar belongs in the search and notes overview');
    const cal = w.document.querySelector('.mini-calendar select');
    for (const value of ['gregory','hijri','persian']) {
      const select = w.document.querySelector('.mini-calendar select'); select.value = value;
      select.dispatchEvent(new w.Event('change', {bubbles:true}));
      assert.equal(w.document.querySelectorAll('.mini-cal-grid span').length, 42);
    }
    const addPray = [...w.document.querySelectorAll('.home-widget-tools button')].find(b => /Prayer times/.test(b.textContent));
    assert.ok(addPray); addPray.click();
    assert.equal(w.document.querySelectorAll('.home-panel').length, 2);
    assert.equal(w.document.querySelectorAll('.dashboard-stage .home-panel').length, 2);
    w.__esmairoOpenTab('mail');
    assert.ok(w.document.querySelector('.mail-workspace'));
    w.__esmairoGoHome();
    w.__esmairoOpenTab('browser'); await tick();
    const originalTabs = w.__workspaceTest.BR.tabs.length;
    w.__workspaceTest.openExplorer(); await tick(); await tick();
    assert.ok(w.document.querySelector('#explorer-shell'));
    assert.equal(w.__workspaceTest.BR.tabs.length, originalTabs);
    assert.match(w.document.querySelector('#explorer-shell').textContent, /C:/);
    await w.__workspaceTest.fsGo(w.__workspaceTest.EXPLORER, 'C:\\Documents');
    assert.match(w.document.querySelector('#explorer-shell').textContent, /test\.txt/);
    w.__esmairoOpenTab('browser'); await tick();
    assert.equal(w.__workspaceTest.BR.tabs.length, originalTabs);
  } finally { dom.window.close(); }
});
