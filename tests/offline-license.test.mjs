import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const main = readFileSync(new URL('../main.js', import.meta.url), 'utf8');
const source = main.slice(main.indexOf('const LIC_TAMPER_MS'), main.indexOf('function refreshLocalLicenseState()')) + '\nlicenseGrace';
let uptime=10000;
const grace = vm.runInNewContext(source,{os:{uptime:()=>uptime}, Number, Math, Date});
const day=86400000, now=Date.parse('2026-06-01T12:00:00Z');
test('unlimited duration still requires a successful online check by the configured deadline',()=>{
 const lic={expires:null,offlineDays:10,lastOnlineCheck:now,maxSeen:now,lastUptime:10000*1000};
 assert.equal(grace(lic,now+9*day).licensed,true);
 assert.equal(grace(lic,now+10*day).licensed,false);
 assert.equal(grace(lic,now+10*day).hardLock,false);
});
test('detects backwards clock while running and large rollback after reboot',()=>{
 const lic={expires:null,offlineDays:10,lastOnlineCheck:now,maxSeen:now,lastUptime:10000*1000};
 uptime=10000+3600;
 assert.equal(grace(lic,now+1000).licensed,false);
 uptime=20;
 assert.equal(grace(lic,now-3600000).licensed,false);
 uptime=10000;
});
test('expired limited license loses premium without locking free features',()=>{
 const g=grace({expires:'2026-05-31T00:00:00Z',lastOnlineCheck:now, maxSeen:now},now);
 assert.equal(g.licensed,false);assert.equal(g.hardLock,false);
});
