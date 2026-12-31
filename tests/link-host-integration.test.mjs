import {test} from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import http from 'node:http';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const {createLinkHost,createMagicPacket}=require('../link-host.js');
async function freePort(){const s=net.createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const p=s.address().port;await new Promise(r=>s.close(r));return p;}
test('Wake-on-LAN packet has the standard header and sixteen MAC repetitions',()=>{
  const b=createMagicPacket('01:23:45:67:89:ab');assert.equal(b.length,102);
  assert.equal(b.subarray(0,6).toString('hex'),'ffffffffffff');
  for(let i=0;i<16;i++)assert.equal(b.subarray(6+i*6,12+i*6).toString('hex'),'0123456789ab');
  assert.throws(()=>createMagicPacket('invalid'),/bad_mac/);
  const android=readFileSync(new URL('../android/hub/app/src/main/java/com/esmairo/hub/HubWebActivity.kt',import.meta.url),'utf8');
  assert.match(android,/Arrays\.fill\(pkt, 0, 6, 0xFF\.toByte\(\)\)/);
  assert.match(android,/for \(i in 0 until 16\) System\.arraycopy\(macBytes, 0, pkt, 6 \+ i \* 6, 6\)/);
});
test('Link sessions require pairing, are host-specific, revoke on PIN rotation and do not auto-read clipboard',async()=>{
  let clipboardReads=0,text='';
  const deps={desktopCapturer:{getSources:async()=>[]},screen:{getPrimaryDisplay:()=>({size:{width:1280,height:720},scaleFactor:1})},clipboard:{readText:()=>{clipboardReads++;return text;},writeText:value=>{text=value;}}};
  const a=createLinkHost(deps),b=createLinkHost(deps),p1=await freePort(),p2=await freePort();
  try {
    const s1=await a.start(p1),s2=await b.start(p2);assert.equal(s1.ok,true);assert.equal(s2.ok,true);
    const url=p=>`http://127.0.0.1:${p}`;
    const req=(p,path,token,method='GET',body)=>fetch(url(p)+path,{method,headers:{...(token?{Authorization:`Bearer ${token}`} : {}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
    assert.equal((await req(p1,'/api/info')).status,401);
    assert.equal((await req(p1,'/api/info','not-a-token')).status,401);
    assert.equal((await req(p1,'/api/pair',null,'POST',{pin:'not-a-pin'})).status,403);
    const paired=await (await req(p1,'/api/pair',null,'POST',{pin:s1.pin,name:'test'})).json();assert.ok(paired.token);
    const info=await (await req(p1,'/api/info',paired.token)).json();assert.equal(info.ok,true);assert.ok(!('clip' in info));assert.equal(clipboardReads,0);
    assert.equal((await req(p2,'/api/info',paired.token)).status,401);
    assert.equal((await req(p1,'/api/clip',paired.token,'POST',{text:'explicit'})).status,200);
    assert.equal(text,'explicit');assert.equal(clipboardReads,0);
    // Rotation while a request body is still arriving must revoke the request
    // before its clipboard side effect is executed.
    const body = JSON.stringify({text:'must-not-write'});
    const stalled = http.request({host:'127.0.0.1',port:p1,path:'/api/clip',method:'POST',headers:{Authorization:`Bearer ${paired.token}`,'Content-Type':'application/json','Content-Length':Buffer.byteLength(body)}});
    const reply = new Promise((resolve,reject)=>{stalled.on('response',r=>{r.resume();r.on('end',()=>resolve(r.statusCode));});stalled.on('error',reject);});
    stalled.flushHeaders();stalled.write(body.slice(0,1));
    await new Promise(r=>setTimeout(r,30));
    a.regenPin();stalled.end(body.slice(1));
    assert.equal(await reply,401);assert.equal(text,'explicit');
    assert.equal((await req(p1,'/api/info',paired.token)).status,401);
  } finally {await a.stop();await b.stop();}
});

test('wake request reports only accepted datagrams, not an assumed wake',async()=>{
  const make=(failed)=>{
    const packets=[];
    const udp={createSocket:()=>({once(){},bind(cb){queueMicrotask(cb)},setBroadcast(){},send(pkt,offset,len,port,host,cb){packets.push({pkt:Buffer.from(pkt),port,host});queueMicrotask(()=>cb(failed?new Error('network denied'):null));},close(){}})};
    return {host:createLinkHost({desktopCapturer:{},screen:{},clipboard:{},udp}),packets};
  };
  const good=make(false),bad=make(true);
  assert.equal((await good.host.wol('01:23:45:67:89:ab')).ok,true);
  assert.deepEqual(good.packets.map(x=>x.port),[9,7]);
  assert.equal(good.packets[0].pkt.subarray(0,6).toString('hex'),'ffffffffffff');
  const result=await bad.host.wol('01:23:45:67:89:ab');assert.equal(result.ok,false);assert.match(result.error,/network denied/);
  assert.equal((await bad.host.wol('bad')).ok,false);
});

test('parallel pairing attempts cannot bypass rate limit and pending pairing is revoked',async()=>{
  const host=createLinkHost({desktopCapturer:{},screen:{},clipboard:{}}),port=await freePort();
  try {
    await host.start(port);
    const post=body=>fetch(`http://127.0.0.1:${port}/api/pair`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    const statuses=await Promise.all(Array.from({length:12},()=>post({pin:'wrong'}).then(r=>r.status)));
    assert.equal(statuses.filter(s=>s===403).length,5);
    assert.equal(statuses.filter(s=>s===429).length,7);
  } finally {await host.stop();}
  const other=createLinkHost({desktopCapturer:{},screen:{},clipboard:{}}),p=await freePort();
  try {
    const state=await other.start(p), body=JSON.stringify({pin:state.pin});
    const req=http.request({host:'127.0.0.1',port:p,path:'/api/pair',method:'POST',headers:{'Content-Type':'application/json','Content-Length':Buffer.byteLength(body)}});
    const reply=new Promise((resolve,reject)=>{req.on('response',r=>{r.resume();r.on('end',()=>resolve(r.statusCode));});req.on('error',reject);});
    req.flushHeaders();req.write(body.slice(0,1));await new Promise(r=>setTimeout(r,30));
    other.regenPin();req.end(body.slice(1));assert.equal(await reply,401);
    assert.equal(other.status().clients.length,0);
  } finally {await other.stop();}
});

test('input commands cannot report success when injection helper is unavailable',async()=>{
  if(process.platform==='win32') return;
  let writes=0;
  const host=createLinkHost({desktopCapturer:{},screen:{},clipboard:{writeText:()=>writes++}}),port=await freePort();
  try {
    const state=await host.start(port);
    const post=(path,body,token)=>fetch(`http://127.0.0.1:${port}${path}`,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},body:JSON.stringify(body)}).then(r=>r.json());
    const {token}=await post('/api/pair',{pin:state.pin});
    assert.equal((await post('/api/input',{type:'combo',keys:['ctrl','v']},token)).ok,false);
    assert.equal((await post('/api/input',{type:'text',text:'private'},token)).ok,false);
    assert.equal(writes,0);
  } finally {await host.stop();}
});

test('relay requests are authorized by the paired host rather than a host-created loopback session',async()=>{
  const vm=await import('node:vm');
  const source=readFileSync(new URL('../renderer/link.js',import.meta.url),'utf8');
  let written='';
  const host=createLinkHost({desktopCapturer:{getSources:async()=>[]},screen:{},clipboard:{writeText:x=>{written=x},readText:()=>written}}),port=await freePort();
  try {
    const state=await host.start(port), responses=[];
    const sandbox={window:{},fetch,URL,Uint8Array,TextEncoder,TextDecoder,Blob,setTimeout,clearTimeout,btoa,atob,console};
    vm.runInNewContext(source.replace('window.ESMAIRO_LINK = { render, clearCleanup, relayClose };','window.__test = { relayMod, relayHostOnMessage };'),sandbox);
    const {relayMod,relayHostOnMessage}=sandbox.window.__test;
    relayMod.host={active:true,port};relayMod.ws={readyState:1,send:s=>responses.push(JSON.parse(s))};
    const send=async (path,method='GET',body,authorization)=>{
      await relayHostOnMessage({t:'req',id:'test',path,method,ct:'application/json',b64:body?btoa(JSON.stringify(body)):'',authorization});
      const res=responses.pop();return {status:res.status,body:JSON.parse(atob(res.b64))};
    };
    assert.equal((await send('/api/clip','POST',{text:'unauthorized'})).status,401);
    assert.equal(written,'');
    assert.equal((await send('/api/pair','POST',{pin:'wrong'})).status,403);
    const paired=await send('/api/pair','POST',{pin:state.pin});
    assert.equal(paired.status,200);const auth=`Bearer ${paired.body.token}`;
    assert.equal((await send('/api/clip','POST',{text:'authorized'},auth)).status,200);
    assert.equal(written,'authorized');
    assert.equal((await send('//example.com/api/clip','POST',{text:'bad'},auth)).status,502);
    assert.equal((await send('/api/power','GET',null,auth)).status,502);
    host.regenPin();
    assert.equal((await send('/api/clip','POST',{text:'revoked'},auth)).status,401);
    assert.equal(written,'authorized');
  } finally {await host.stop();}
});

test('session expires at one hour and explicit unpair revokes immediately',async()=>{
  let now=1_000_000;
  const host=createLinkHost({desktopCapturer:{},screen:{},clipboard:{},clock:()=>now}),port=await freePort();
  try {
    const state=await host.start(port),base=`http://127.0.0.1:${port}`;
    const pair=async()=>{const r=await fetch(base+'/api/pair',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pin:state.pin})});return (await r.json()).token;};
    const call=(path,token,method='GET')=>fetch(base+path,{method,headers:{Authorization:`Bearer ${token}`}});
    const token=await pair();assert.equal((await call('/api/info',token)).status,200);
    now+=60*60*1000-1;assert.equal((await call('/api/info',token)).status,200);
    now++;assert.equal((await call('/api/info',token)).status,401);assert.equal(host.status().clients.length,0);
    const second=await pair();assert.equal((await call('/api/unpair',second,'POST')).status,200);
    assert.equal((await call('/api/info',second)).status,401);
    const third=await pair();now--;assert.equal((await call('/api/info',third)).status,401);
  } finally {await host.stop();}
});

test('power command reports process results rather than assuming a spawned command succeeded',async()=>{
  const {EventEmitter}=await import('node:events');
  let mode='ok', calls=[];
  const spawnProcess=(exe,args)=>{
    calls.push({exe,args});
    const child=new EventEmitter();child.unref=()=>{};
    queueMicrotask(()=> mode==='error' ? child.emit('error',new Error('blocked')) : child.emit('exit',mode==='ok'?0:5,null));
    return child;
  };
  const host=createLinkHost({desktopCapturer:{},screen:{},clipboard:{},spawnProcess}),port=await freePort();
  try {
    const state=await host.start(port), base=`http://127.0.0.1:${port}`;
    const pair=await fetch(base+'/api/pair',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pin:state.pin})}).then(r=>r.json());
    const invoke=()=>fetch(base+'/api/power',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${pair.token}`},body:JSON.stringify({action:'shutdown'})});
    const unauthorized=await fetch(base+'/api/power',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'shutdown'})});
    assert.equal(unauthorized.status,401);assert.equal(calls.length,0);
    mode='error';let response=await invoke();assert.equal(response.status,503);assert.equal((await response.json()).ok,false);
    mode='nonzero';response=await invoke();assert.equal(response.status,503);assert.equal((await response.json()).error,'exit_5');
    mode='ok';response=await invoke();assert.equal(response.status,200);assert.equal((await response.json()).accepted,true);
    assert.equal(calls[0].exe,'shutdown');
    assert.equal((await host.power('invalid')).ok,false);
  } finally {await host.stop();}
});
