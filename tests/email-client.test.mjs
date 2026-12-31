import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, rmSync} from 'node:fs';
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
