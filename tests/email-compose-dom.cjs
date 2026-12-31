const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {JSDOM} = require('jsdom');
const tick = () => new Promise(r=>setTimeout(r,0));
test('desktop composer sends only after explicit confirmation and retains draft after failure', async () => {
  const dom=new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>',{url:'https://example.test/',runScripts:'outside-only',pretendToBeVisual:true});
  const w=dom.window; let calls=[], fail=true;
  w.matchMedia=()=>({matches:false,addListener(){},removeListener(){}});
  w.api=new Proxy({
    boot:async()=>({pop:[],license:{licensed:true},appVersion:'3.0.8'}),load:async()=>null,
    launcherGetMode:async()=>({mode:'app',platform:'win32'}),dmList:async()=>({jobs:[],cfg:{},speedHist:[]}),monStatic:async()=>({}),monLive:async()=>null,pricingRefresh:async()=>null,json:async()=>({error:'offline'}),
    emailList:async()=>({ok:true,data:[{id:'a',email:'a@example.com',provider:'google'}]}),
    emailInbox:async()=>({ok:true,data:[]}),
    emailDraftGet:async()=>({ok:true,data:{to:'',subject:'',body:''}}), emailDraftSave:async()=>({ok:true,data:true}), emailFilesList:async()=>({ok:true,data:[]}),
    emailSend:async(id,draft)=>{calls.push([id,JSON.parse(JSON.stringify(draft))]);return fail?{ok:false,error:'Denied'}:{ok:true,data:{accepted:true}};}
  },{get(t,k){if(k in t)return t[k];return k.startsWith('on')?()=>{}:async()=>null;}});
  try {
    for(const file of ['fx.js','scenes.js','fx3d.js','tools.js','office.js','link.js','comms.js','app.js']) {
      let src=readFileSync(join(__dirname,'../renderer',file),'utf8');
      if(file==='app.js') src=src.replace(/\}\)\(\);\s*$/, 'window.__mailTest={MAIL,paintMail};\n})();');
      w.eval(src);
    }
    await tick(); await tick(); w.__esmairoOpenTab('mail'); await tick(); await tick(); await tick();
    w.__mailTest.MAIL.selected='a'; w.__mailTest.paintMail();
    const button=[...w.document.querySelectorAll('.mail-client button')].find(b=>b.textContent.includes('نوشتن پیام'));
    assert.ok(button); button.click(); await tick(); await tick();
    const form=w.document.querySelector('.mail-compose'); assert.ok(form);
    const recipient=form.querySelector('input[type=email]'), subject=form.querySelector('input[type=text]'), body=form.querySelector('textarea');
    for(const [el,value] of [[recipient,'to@example.com'],[subject,'سلام'],[body,'متن آزمایشی']]) {el.value=value; el.dispatchEvent(new w.Event('input',{bubbles:true}));}
    form.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
    assert.equal(calls.length,0); assert.ok(w.document.querySelector('.ov .ma'));
    w.document.querySelector('.ov .ma .pr').click(); await tick(); await tick();
    assert.equal(calls.length,1); assert.equal(calls[0][0],'a'); assert.equal(calls[0][1].body,'متن آزمایشی');
    assert.match(w.document.querySelector('.mail-error').textContent,/Denied/);
    assert.equal(w.document.querySelector('.mail-compose textarea').value,'متن آزمایشی');
    fail=false;
    w.document.querySelector('.mail-compose').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
    w.document.querySelector('.ov .ma .pr').click(); await tick(); await tick();
    assert.equal(calls.length,2); assert.equal(w.document.querySelector('.mail-compose'),null);
    assert.match(w.document.querySelector('.mail-status').textContent,/تحویل به گیرنده تأیید نشده/);
  } finally {w.close();}
});
