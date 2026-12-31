import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createRequire} from 'node:module';
const require = createRequire(import.meta.url);
const {createEmailClient, authorization, PROVIDERS, REDIRECT} = require('../email-client.js');
const secure = {isEncryptionAvailable:()=>true, encryptString:s=>Buffer.from('encrypted:' + Buffer.from(s).toString('base64')), decryptString:b=>Buffer.from(b.toString().slice(10),'base64').toString()};
const res = (v, status=200) => ({ok:status === 200,status,json:async()=>v});

test('OAuth connects, verifies inbox, persists encrypted accounts and isolates provider data after restart', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'esmairo-mail-'));
  const seen=[];
  const request = async (url, opts) => {
    seen.push([url,opts]);
    if (url.includes('/token')) {
      const body=new URLSearchParams(opts.body), google=url.includes('googleapis');
      if (body.get('grant_type') === 'refresh_token') return res({access_token:google?'google-new':'ms-new',expires_in:3600});
      return res({access_token:google?'google-token':'ms-token',refresh_token:google?'google-refresh':'ms-refresh',expires_in:3600});
    }
    const bearer=opts.headers.Authorization;
    if (url.includes('googleapis.com/gmail/v1/users/me/profile')) { assert.equal(bearer,'Bearer google-token'); return res({emailAddress:'alice@example.com'}); }
    if (url.includes('graph.microsoft.com/v1.0/me?')) { assert.equal(bearer,'Bearer ms-token'); return res({mail:'bob@example.com'}); }
    if (url.includes('graph.microsoft.com/v1.0/me/mailFolders')) { assert.match(bearer,/^Bearer ms-/); return res({value:[{id:'ms1',subject:'For Bob',bodyPreview:'ms',isRead:false}]}); }
    if (url.includes('messages?labelIds')) { assert.match(bearer,/^Bearer google-/); return res({messages:[{id:'g1'}]}); }
    if (url.includes('/messages/g1?format=full')) return res({id:'g1',payload:{headers:[{name:'Subject',value:'For Alice'}],parts:[{mimeType:'text/plain',body:{data:Buffer.from('Private text').toString('base64url')}},{mimeType:'text/html',body:{data:Buffer.from('<script>bad</script>').toString('base64url')}}]}});
    if (url.includes('/messages/g1?')) return res({id:'g1',snippet:'google',labelIds:['UNREAD'],payload:{headers:[{name:'Subject',value:'For Alice'},{name:'From',value:'Example'}]}});
    throw new Error('unexpected endpoint');
  };
  const opts={directory:dir,safeStorage:secure,shell:{},request,authorize:async()=>({code:'code',verifier:'verifier'})};
  try {
    const client=createEmailClient(opts);
    const g=await client.connect('google','google-id','client-secret');
    const m=await client.connect('microsoft','ms-id');
    assert.equal(g.account.email,'alice@example.com'); assert.equal(g.messages[0].subject,'For Alice');
    assert.equal(m.account.email,'bob@example.com'); assert.equal(m.messages[0].subject,'For Bob');
    assert.doesNotMatch(JSON.stringify(client.list()),/token|secret|refresh/i);
    const disk=readFileSync(join(dir,'email-vault.dat'),'utf8'); assert.doesNotMatch(disk,/google-refresh|ms-token/);
    const restarted=createEmailClient(opts); assert.equal(restarted.list().length,2);
    assert.equal((await restarted.inbox(g.account.id))[0].accountId,g.account.id);
    const body=await restarted.message(g.account.id,'g1'); assert.equal(body.body,'Private text'); assert.doesNotMatch(body.body,/script/);
    assert.equal((await restarted.inbox(m.account.id))[0].subject,'For Bob');
    restarted.remove(g.account.id); assert.equal(createEmailClient(opts).list()[0].email,'bob@example.com');
    assert.ok(seen.some(([u,o])=>u.includes('/token') && new URLSearchParams(o.body).get('code_verifier') === 'verifier'));
  } finally {rmSync(dir,{recursive:true,force:true});}
});

test('failed verification, absent encryption and invalid providers do not register accounts', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'esmairo-mail-'));
  try {
    const opts={directory:dir,safeStorage:secure,shell:{},authorize:async()=>({code:'x',verifier:'v'}),request:async url=>url.includes('/token') ? res({access_token:'x',refresh_token:'y'}) : res({},500)};
    const c=createEmailClient(opts);
    await assert.rejects(c.connect('google','id'),/HTTP 500/); assert.deepEqual(c.list(),[]);
    await assert.rejects(c.connect('other','id'),/valid provider/);
    const locked=createEmailClient({...opts,safeStorage:{...secure,isEncryptionAvailable:()=>false}});
    assert.throws(()=>locked.list(),/storage is unavailable/);
  } finally {rmSync(dir,{recursive:true,force:true});}
});

test('loopback OAuth rejects wrong state before accepting the actual callback', async () => {
  let authUrl;
  const promise=authorization({openExternal:async url=>{authUrl=new URL(url);}}, PROVIDERS.microsoft, 'client-id');
  for (let i=0; !authUrl && i<50; i++) await new Promise(r=>setTimeout(r,10));
  assert.ok(authUrl);
  assert.equal(authUrl.searchParams.get('redirect_uri'),REDIRECT);
  const wrong=await fetch(REDIRECT+'?state=wrong&code=stolen'); assert.equal(wrong.status,400);
  const correct=await fetch(REDIRECT+'?state='+encodeURIComponent(authUrl.searchParams.get('state'))+'&code=valid'); assert.equal(correct.status,200);
  const got=await promise; assert.equal(got.code,'valid'); assert.ok(got.verifier.length>=43);
});

test('initial synchronization failure keeps an authenticated account for retry', async () => {
  const dir = mkdtempSync(join(tmpdir(),'esmairo-mail-'));
  let offline=true;
  try {
    const c=createEmailClient({directory:dir,safeStorage:secure,shell:{},authorize:async()=>({code:'x',verifier:'v'}),request:async url=>{
      if (url.includes('/token')) return res({access_token:'access',refresh_token:'refresh'});
      if (url.includes('/profile')) return res({emailAddress:'alice@example.com'});
      if (offline) return res({},500);
      return res({messages:[]});
    }});
    const result=await c.connect('google','id'); assert.match(result.syncError,/HTTP 500/);
    assert.equal(c.list().length,1); offline=false;
    assert.deepEqual(await c.inbox(result.account.id),[]);
  } finally {rmSync(dir,{recursive:true,force:true});}
});

test('expired credentials refresh without changing account identity or duplicating accounts', async () => {
  const dir=mkdtempSync(join(tmpdir(),'esmairo-mail-')); let refreshes=0;
  try {
    const c=createEmailClient({directory:dir,safeStorage:secure,shell:{},authorize:async()=>({code:'x',verifier:'v'}),request:async (url,opts)=>{
      if(url.includes('/token')) {
        const grant=new URLSearchParams(opts.body).get('grant_type');
        if(grant==='refresh_token') { refreshes++; return res({access_token:'fresh',expires_in:3600}); }
        return res({access_token:'initial',refresh_token:'refresh',expires_in:1});
      }
      if(url.includes('/profile')) return res({emailAddress:'alice@example.com'});
      if(url.includes('messages?')) return res({messages:[]});
      throw Error('unexpected');
    }});
    const first=await c.connect('google','id');
    await Promise.all([c.inbox(first.account.id),c.inbox(first.account.id)]);
    assert.equal(refreshes,1,'simultaneous refresh is shared');
    const second=await c.connect('google','id');
    assert.equal(first.account.id,second.account.id);
    assert.equal(c.list().length,1);
  } finally {rmSync(dir,{recursive:true,force:true});}
});

test('provider send APIs use the selected account and preserve Unicode without header injection', async () => {
  const dir=mkdtempSync(join(tmpdir(),'esmairo-send-')); const sent=[];
  try {
    const c=createEmailClient({directory:dir,safeStorage:secure,shell:{},authorize:async()=>({code:'x',verifier:'v'}),request:async(url,opts)=>{
      if (url.includes('/token')) return res({access_token:url.includes('google')?'g-token':'m-token',refresh_token:'refresh',expires_in:3600});
      if (url.includes('/profile')) return res({emailAddress:'g@example.com'});
      if (url.includes('/v1.0/me?')) return res({mail:'m@example.com'});
      if (url.includes('messages?labelIds')) return res({messages:[]});
      if (url.includes('/mailFolders/')) return res({value:[]});
      if (url.endsWith('/messages/send') || url.endsWith('/sendMail')) { sent.push({url,opts}); return {ok:true,status:url.endsWith('/sendMail')?202:200,json:async()=>({id:'sent-id'})}; }
      throw Error('unexpected endpoint');
    }});
    const g=(await c.connect('google','gid')).account, m=(await c.connect('microsoft','mid')).account;
    const subject='سلام '.repeat(20), body='متن فارسی\nHello';
    assert.deepEqual(await c.send(g.id,{to:'recipient@example.com',subject,body}),{accepted:true});
    assert.deepEqual(await c.send(m.id,{to:'recipient@example.com',subject,body}),{accepted:true});
    assert.equal(sent[0].opts.headers.Authorization,'Bearer g-token');
    const raw=Buffer.from(JSON.parse(sent[0].opts.body).raw,'base64url').toString();
    assert.match(raw,/^To: recipient@example\.com\r\n/);
    const words=[...raw.matchAll(/=\?UTF-8\?B\?([^?]+)\?=/g)].map(x=>Buffer.from(x[1],'base64').toString()).join('');
    assert.equal(words,subject); assert.equal(Buffer.from(raw.split('\r\n\r\n')[1].replace(/\r\n/g,''),'base64').toString(),body);
    const graph=JSON.parse(sent[1].opts.body); assert.equal(sent[1].opts.headers.Authorization,'Bearer m-token');
    assert.equal(graph.message.body.content,body); assert.equal(graph.message.subject,subject); assert.equal(graph.message.toRecipients[0].emailAddress.address,'recipient@example.com');
    await assert.rejects(c.send(g.id,{to:'x@example.com\r\nBcc: evil@example.com',subject:'x',body:'x'}),/recipient/);
    await assert.rejects(c.send(g.id,{to:'x@example.com',subject:'x\r\nBcc: evil',body:'x'}),/subject/);
    assert.equal(sent.length,2);
  } finally { rmSync(dir,{recursive:true,force:true}); }
});

test('send errors never report success and uncertain results warn against blind retry', async () => {
  const dir=mkdtempSync(join(tmpdir(),'esmairo-send-failure-')); let mode='denied';
  try {
    const c=createEmailClient({directory:dir,safeStorage:secure,shell:{},authorize:async()=>({code:'x',verifier:'v'}),request:async(url)=>{
      if (url.includes('/token')) return res({access_token:'a',refresh_token:'r',expires_in:3600});
      if (url.includes('/profile')) return res({emailAddress:'a@example.com'});
      if (url.includes('messages?')) return res({messages:[]});
      if (url.endsWith('/send')) { if(mode==='network') throw Error('offline'); return {ok:false,status:mode==='denied'?403:503}; }
      throw Error('unexpected endpoint');
    }});
    const a=(await c.connect('google','id')).account, d={to:'r@example.com',subject:'x',body:'hi'};
    await assert.rejects(c.send(a.id,d),/Reconnect/); mode='network';
    await assert.rejects(c.send(a.id,d),/unknown.*Check Sent/); mode='server';
    await assert.rejects(c.send(a.id,d),/unknown.*Check Sent/);
  } finally { rmSync(dir,{recursive:true,force:true}); }
});

test('local drafts survive restart, stay account-scoped and are removed with the account', async () => {
  const dir=mkdtempSync(join(tmpdir(),'esmairo-drafts-'));
  try {
    const opts={directory:dir,safeStorage:secure,shell:{},authorize:async()=>({code:'x',verifier:'v'}),request:async(url)=>{
      if (url.includes('/token')) return res({access_token:'token',refresh_token:'refresh',expires_in:3600});
      if (url.includes('/profile')) return res({emailAddress:'a@example.com'});
      if (url.includes('/v1.0/me?')) return res({mail:'b@example.com'});
      if (url.includes('/mailFolders/')) return res({value:[]});
      if (url.includes('messages?')) return res({messages:[]});
      throw Error('unexpected');
    }};
    const c=createEmailClient(opts), a=(await c.connect('google','id')).account, b=(await c.connect('microsoft','id')).account;
    c.saveDraft(a.id,{to:'person@example.com',subject:'private subject',body:'متن محرمانه'});
    c.saveDraft(b.id,{to:'',subject:'second',body:'other'});
    const restarted=createEmailClient(opts);
    assert.equal(restarted.draft(a.id).body,'متن محرمانه'); assert.equal(restarted.draft(b.id).subject,'second');
    assert.doesNotMatch(readFileSync(join(dir,'email-vault.dat'),'utf8'),/private subject|محرمانه/);
    await restarted.connect('google','id'); assert.equal(restarted.draft(a.id).subject,'private subject');
    assert.throws(()=>restarted.saveDraft(a.id,{to:'',subject:'x',body:'x'.repeat(100001)}),/Invalid/);
    restarted.remove(a.id); assert.throws(()=>restarted.draft(a.id),/not found/); assert.equal(restarted.draft(b.id).body,'other');
  } finally {rmSync(dir,{recursive:true,force:true});}
});

test('outgoing attachment format reaches each provider with correct account and bytes', async () => {
  const dir=mkdtempSync(join(tmpdir(),'esmairo-attachment-send-')); const sent=[];
  try {
    const opts={directory:dir,safeStorage:secure,shell:{},authorize:async()=>({code:'x',verifier:'v'}),request:async(url,options)=>{
      if(url.includes('/token')) return res({access_token:url.includes('google')?'g':'m',refresh_token:'r',expires_in:3600});
      if(url.includes('/profile')) return res({emailAddress:'a@example.com'});
      if(url.includes('/v1.0/me?')) return res({mail:'b@example.com'});
      if(url.includes('/mailFolders/')) return res({value:[]});
      if(url.includes('messages?')) return res({messages:[]});
      if(url.endsWith('/send')||url.endsWith('/sendMail')) {sent.push({url,options}); return {ok:true,status:url.endsWith('/sendMail')?202:200,json:async()=>({id:'sent'})};}
      throw Error('unexpected');
    }};
    const c=createEmailClient(opts), g=(await c.connect('google','id')).account, m=(await c.connect('microsoft','id')).account;
    const bytes=Buffer.from('sample content'), draft={to:'x@example.com',subject:'سلام',body:'body'};
    await c.send(g.id,draft,[{name:'فایل.txt',bytes}]); await c.send(m.id,draft,[{name:'فایل.txt',bytes}]);
    const raw=Buffer.from(JSON.parse(sent[0].options.body).raw,'base64url').toString();
    assert.match(raw,/multipart\/mixed/); assert.match(raw,/filename\*=UTF-8''%D9%81/); assert.ok(raw.includes(bytes.toString('base64')));
    const graph=JSON.parse(sent[1].options.body).message.attachments[0];
    assert.equal(graph['@odata.type'],'#microsoft.graph.fileAttachment'); assert.equal(graph.name,'فایل.txt'); assert.deepEqual(Buffer.from(graph.contentBytes,'base64'),bytes);
    assert.equal(sent[0].options.headers.Authorization,'Bearer g'); assert.equal(sent[1].options.headers.Authorization,'Bearer m');
    await assert.rejects(c.send(g.id,draft,[{name:'bad\r\nheader',bytes}]),/Invalid attachment/);
    await assert.rejects(c.send(g.id,draft,[{name:'too-large',bytes:Buffer.alloc(2*1024*1024+1)}]),/2 MiB/);
    assert.equal(sent.length,2);
  } finally {rmSync(dir,{recursive:true,force:true});}
});

test('message actions use provider APIs, account tokens, safe folders and reject failures', async () => {
  const dir=mkdtempSync(join(tmpdir(),'esmairo-mail-actions-')); const calls=[]; let denied=false;
  try {
    const opts={directory:dir,safeStorage:secure,shell:{},authorize:async()=>({code:'x',verifier:'v'}),request:async(url,o)=>{
      if(url.includes('/token')) return res({access_token:url.includes('google')?'g':'m',refresh_token:'r',expires_in:3600});
      if(url.includes('/profile')) return res({emailAddress:'a@example.com'});
      if(url.includes('/v1.0/me?')) return res({mail:'b@example.com'});
      if(url.includes('/mailFolders/')) return res({value:[]});
      if(url.includes('messages?')) return res({messages:[]});
      if(o.method==='POST'||o.method==='PATCH') { calls.push([url,o]); return {ok:!denied,status:denied?403:200}; }
      throw Error('unexpected');
    }};
    const c=createEmailClient(opts), g=(await c.connect('google','id')).account, m=(await c.connect('microsoft','id')).account;
    for(const action of ['read','unread','star','unstar','archive','trash','spam']) {
      assert.deepEqual(await c.updateMessage(g.id,'message/one',action),{updated:true});
      assert.deepEqual(await c.updateMessage(m.id,'message/two',action),{updated:true});
    }
    assert.ok(calls.every(([url])=>url.includes('message%2F')));
    assert.deepEqual(JSON.parse(calls[0][1].body),{addLabelIds:[],removeLabelIds:['UNREAD']});
    assert.deepEqual(JSON.parse(calls[1][1].body),{isRead:true});
    assert.deepEqual(JSON.parse(calls[5][1].body),{flag:{flagStatus:'flagged'}});
    assert.deepEqual(JSON.parse(calls[9][1].body),{destinationId:'archive'});
    assert.match(calls[10][0],/\/trash$/); assert.deepEqual(JSON.parse(calls[13][1].body),{destinationId:'junkemail'});
    assert.equal(calls[0][1].headers.Authorization,'Bearer g'); assert.equal(calls[1][1].headers.Authorization,'Bearer m');
    await assert.rejects(c.updateMessage(g.id,'x','permanent-delete'),/Invalid message action/);
    denied=true; await assert.rejects(c.updateMessage(g.id,'x','read'),/Reconnect/);
  } finally {rmSync(dir,{recursive:true,force:true});}
});


test('legacy Microsoft grants refresh without requesting new unconsented permissions', async () => {
  const dir=mkdtempSync(join(tmpdir(),'esmairo-legacy-scope-')); let params;
  try {
    const old=[{id:'legacy',provider:'microsoft',email:'user@example.com',clientId:'id',refreshToken:'r',accessToken:'expired',expiresAt:0}];
    writeFileSync(join(dir,'email-vault.dat'),secure.encryptString(JSON.stringify(old)));
    const c=createEmailClient({directory:dir,safeStorage:secure,shell:{},request:async(url,opts)=>{
      if(url.includes('/token')) {params=new URLSearchParams(opts.body); return res({access_token:'fresh',expires_in:3600});}
      if(url.includes('/mailFolders/')) return res({value:[]});
      throw Error('unexpected');
    }});
    assert.deepEqual(await c.inbox('legacy'),[]); assert.equal(params.has('scope'),false);
  } finally {rmSync(dir,{recursive:true,force:true});}
});
