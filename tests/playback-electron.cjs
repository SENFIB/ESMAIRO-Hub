// Real Electron browser webview and media decoder. Application APIs are stubbed.
const { _electron } = require('playwright-core');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const sampleRate=8000, seconds=45, data=Buffer.alloc(sampleRate*seconds*2), wav=Buffer.alloc(44);
for(let i=0;i<sampleRate*seconds;i++) data.writeInt16LE(Math.round(3000*Math.sin(i*2*Math.PI*440/sampleRate)),i*2);
wav.write('RIFF'); wav.writeUInt32LE(36+data.length,4); wav.write('WAVEfmt ',8); wav.writeUInt32LE(16,16); wav.writeUInt16LE(1,20); wav.writeUInt16LE(1,22); wav.writeUInt32LE(sampleRate,24); wav.writeUInt32LE(sampleRate*2,28); wav.writeUInt16LE(2,32); wav.writeUInt16LE(16,34); wav.write('data',36); wav.writeUInt32LE(data.length,40);
const audio=Buffer.concat([wav,data]);
const server=http.createServer((req,res)=>{
 if(req.url.startsWith('/tone.wav')) {res.writeHead(200,{'Content-Type':'audio/wav','Content-Length':audio.length,'Cache-Control':'no-store'});return res.end(audio);}
 if(req.url==='/guest') return res.end('<!doctype html><audio id="browserAudio" src="/tone.wav?guest" loop></audio>');
 res.end('<!doctype html><html><body><div id="app"></div></body></html>');
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url=`http://127.0.0.1:${server.address().port}/`;
 const electron=await _electron.launch({executablePath:require('electron'),args:[join(__dirname,'electron-media-host.cjs')],env:{...process.env,ESMAIRO_TEST_URL:url}});
 try {
  const page=await electron.firstWindow(); await page.waitForLoadState('domcontentloaded');
  await page.evaluate(()=>{
   window.api=new Proxy({boot:async()=>({pop:[],license:{licensed:true}}),load:async()=>null,launcherGetMode:async()=>({mode:'app',isDefault:false,platform:'win32'}),dmList:async()=>({jobs:[],cfg:{},speedHist:[]}),monStatic:async()=>({}),monLive:async()=>null,pricingRefresh:async()=>null,json:async()=>({error:'offline'})},{get(t,k){if(k in t)return t[k];return String(k).startsWith('on')?()=>{}:async()=>null;}});
  });
  for(const file of ['fx.js','scenes.js','fx3d.js','tools.js','office.js','link.js','comms.js','app.js']){
   let source=readFileSync(join(__dirname,'../renderer',file),'utf8');
   if(file==='app.js') source=source.replace(/\}\)\(\);\s*$/, 'window.__playbackTest = { D, MP, BR, newTab };\n})();');
   await page.addScriptTag({content:source});
  }
  await page.waitForFunction(()=>window.__playbackTest);
  await page.evaluate(()=>{__esmairoOpenTab('browser'); __playbackTest.newTab({url:location.origin+'/guest'});});
  await page.waitForFunction(()=>__playbackTest.BR.tabs.some(x=>x.wv && x.ready));
  const guestExec = script => page.evaluate(code => {
    const c=__playbackTest.BR.tabs.find(x=>x.url.endsWith('/guest'));
    if (!c || !c.wv) throw Error('Browser webview missing');
    return c.wv.executeJavaScript(code);
  }, script);
  await guestExec("document.querySelector('#browserAudio').play()");
  await page.waitForTimeout(1200);
  const start=await guestExec("document.querySelector('#browserAudio').currentTime");
  assert.ok(start>0.3,'browser webview audio must advance');
  await page.evaluate(()=>{const {D}=__playbackTest;D.s.fx=-1;D.media.music.list.push(location.origin+'/tone.wav?internal');__esmairoOpenTab('music');});
  await page.locator('#music-play').click();
  await page.waitForFunction(()=>window.__playbackTest.MP.music.el?.currentTime>0.4);
  await page.locator('#music-play').click();
  const paused=await page.evaluate(()=>({paused:__playbackTest.MP.music.el.paused,time:__playbackTest.MP.music.el.currentTime}));
  assert.equal(paused.paused,true); await page.waitForTimeout(500);
  assert.ok(Math.abs((await page.evaluate(()=>__playbackTest.MP.music.el.currentTime))-paused.time)<0.15,'pause preserves position');
  await page.locator('#music-play').click();
  await page.waitForFunction(t=>__playbackTest.MP.music.el.currentTime>t+0.2,paused.time);
  await page.locator('#music-stop').click();
  const stopped=await page.evaluate(()=>({el:__playbackTest.MP.music.el,index:__playbackTest.D.media.music.i,seek:document.querySelector('#music-seek').value}));
  assert.equal(stopped.el,null);assert.equal(stopped.index,0);assert.equal(Number(stopped.seek),0);
  await page.locator('#music-play').click();
  await page.waitForFunction(()=>__playbackTest.MP.music.el && !__playbackTest.MP.music.el.paused);
  assert.ok(await page.evaluate(()=>__playbackTest.MP.music.el.currentTime)<1,'play after stop starts at beginning');
  await page.evaluate(()=>__esmairoOpenTab('browser'));
  await page.evaluate(()=>__esmairoOpenTab('music'));
  const after=await guestExec("({time:document.querySelector('#browserAudio').currentTime,paused:document.querySelector('#browserAudio').paused})");
  assert.equal(after.paused,false);assert.ok(after.time>start+0.5,'browser guest audio remains playing');
  console.log('PASS: real Electron webview audio and internal player play/pause/resume/stop/restart');
 } finally {await electron.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
