import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../renderer/link.js',import.meta.url),'utf8');
function relayHarness() {
  let socket;
  class WebSocketStub { constructor(){socket=this;} close(){this.closed=true;} }
  const sandbox={window:{},WebSocket:WebSocketStub,setTimeout,clearTimeout,console};
  vm.runInNewContext(source.replace('window.ESMAIRO_LINK = { render, clearCleanup, relayClose };','window.__test = { relayConnect, relayClose, relayMod };'),sandbox);
  return {test:sandbox.window.__test, socket:()=>socket};
}
test('relay connection rejects promptly on socket error or early close', async () => {
  for(const event of ['onerror','onclose']) {
    const h=relayHarness(), promise=h.test.relayConnect('wss://example.test','room',()=>{});
    h.socket()[event]();
    await assert.rejects(promise, /connection error|closed/);
    assert.equal(h.test.relayMod.status,'off');
  }
});
test('relay connection succeeds only on open and can be closed', async () => {
  const h=relayHarness(), promise=h.test.relayConnect('wss://example.test','room',()=>{});
  h.socket().onopen(); await promise;
  assert.equal(h.test.relayMod.status,'on');
  h.test.relayClose(); assert.equal(h.test.relayMod.status,'off');
});
test('remote power never falls back to the local machine on disconnect', async () => {
  const start=source.indexOf('    const doPower = async (action, remote) => {');
  const end=source.indexOf('\n\n    const powerCard',start);
  assert.ok(start>=0 && end>start);
  let localCalls=0, remoteCalls=0;
  const conn={active:false,token:'test'};
  const sandbox={conn,window:{confirm:()=>true},toast:()=>{},t:k=>k,api:{powerAct:async()=>{localCalls++;return {ok:true}}},linkFetch:async()=>{remoteCalls++;return {ok:true,json:async()=>({ok:true})}}};
  const act=vm.runInNewContext(source.slice(start,end)+'\ndoPower',sandbox);
  await act('shutdown',true);
  assert.equal(localCalls,0);assert.equal(remoteCalls,0);
  conn.active=true; sandbox.window.confirm=()=>{conn.active=false;return true};
  await act('shutdown',true);
  assert.equal(localCalls,0);assert.equal(remoteCalls,0);
  await act('sleep',false);assert.equal(localCalls,1);
});
test('host relay becomes active only after relayConnect closes any previous session', () => {
  const start=source.indexOf('const relayHostCard =');
  const end=source.indexOf('const paintHost =',start);
  const section=source.slice(start,end);
  assert.ok(section.indexOf('await relayConnect(url, room, relayHostOnMessage)') >= 0);
  assert.ok(section.indexOf('relayMod.host = { active: true') > section.indexOf('await relayConnect(url, room, relayHostOnMessage)'));
});
test('disconnect explicitly revokes the token and handles authorization expiry', () => {
  const ui=source.slice(source.indexOf('const doDisconnect = async'),source.indexOf('wrap.replaceChildren(',source.indexOf('const doDisconnect = async')));
  assert.match(ui,/linkFetch\('\/api\/unpair'/);
  assert.match(ui,/revocation was not confirmed/);
  assert.match(ui,/relayMod\.ws === relaySocket/);
  assert.match(source,/res\.status === 401 && generation === frameGeneration/);
  assert.match(source,/Session expired or revoked; pair again/);
});

test('remote fetch fails closed after disconnect and cannot target a local relative URL',async()=>{
  const start=source.indexOf('    const linkFetch = async (path, opts = {}) => {');
  const end=source.indexOf('\n\n    const postInput',start);
  assert.ok(start>=0 && end>start);
  let calls=0;
  const sandbox={conn:{active:false,token:'',net:'lan',baseUrl:''},fetch:async()=>{calls++;return{};},relayRequest:async()=>{calls++;return{};}};
  const linkFetch=vm.runInNewContext(source.slice(start,end)+'\nlinkFetch',sandbox);
  await assert.rejects(linkFetch('/api/power'),/No active paired destination/);assert.equal(calls,0);
  sandbox.conn={active:true,token:'t',net:'lan',baseUrl:''};
  await assert.rejects(linkFetch('/api/power'),/Invalid paired destination/);assert.equal(calls,0);
  sandbox.conn={active:true,token:'t',net:'lan',baseUrl:'http://192.0.2.4:48250'};
  await linkFetch('/api/info');assert.equal(calls,1);
});
