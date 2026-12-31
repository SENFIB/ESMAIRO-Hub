import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import {createRequire} from 'node:module';
const require = createRequire(import.meta.url);
const createManager = require('../dm.js');

// Exercise actual HTTP download, final rename, duplicate filenames and a legacy resume.
test('downloads use the selected folder directly; started legacy jobs resume in place', async () => {
  const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(),'esmairo-download-'));
  const desktop = path.join(dir,'Desktop'), explicit = path.join(dir,'Other'), legacy = path.join(desktop,'Compressed');
  await fs.promises.mkdir(legacy,{recursive:true}); await fs.promises.mkdir(explicit);
  const content = Buffer.from('download test contents');
  const server = http.createServer((req,res) => {
    const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
    if (m) {
      const a=+m[1], b=m[2] ? Math.min(+m[2],content.length-1) : content.length-1;
      res.writeHead(206,{'content-range':`bytes ${a}-${b}/${content.length}`,'content-length':b-a+1,'accept-ranges':'bytes'}); res.end(content.subarray(a,b+1));
    } else { res.writeHead(200,{'content-length':content.length}); res.end(content); }
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url = `http://127.0.0.1:${server.address().port}/archive.zip`;
  const part = path.join(legacy,'old.zip.sen'), halfway=8;
  const partial=Buffer.alloc(content.length); content.copy(partial,0,0,halfway); await fs.promises.writeFile(part,partial);
  const job = {id:'legacy',url,name:'old.zip',nameSet:true,dir:legacy,dirSet:false,part,cat:'Compressed',conn:1,size:content.length,got:halfway,resumable:true,probed:true,status:'paused',segs:[{a:0,b:content.length-1,p:halfway,done:false,r:0}]};
  await fs.promises.writeFile(path.join(dir,'downloads.json'),JSON.stringify({cfg:{dir:desktop,clip:false,conn:1,sched:{on:false}},jobs:[job]}));
  const handlers={};
  const manager=createManager({app:{getPath:k=>k==='userData'?dir:desktop},ipcMain:{handle:(name,fn)=>handlers[name]=fn},shell:{},clipboard:{},getWin:()=>null,log:()=>{},UA:'test'});
  const waitFor = async ids => {
    const deadline=Date.now()+5000;
    while (Date.now()<deadline) {
      const jobs=handlers['dm:list']().jobs.filter(x=>ids.includes(x.id));
      const failed=jobs.find(x=>x.status==='error'); if(failed) throw Error(failed.error);
      if (jobs.length===ids.length && jobs.every(x=>x.status==='completed')) return jobs;
      await new Promise(r=>setTimeout(r,20));
    }
    throw Error('download did not complete');
  };
  try {
    handlers['dm:act'](null,'resume','legacy');
    await waitFor(['legacy']);
    assert.deepEqual(await fs.promises.readFile(path.join(legacy,'old.zip')),content);
    const ids=manager.add([{url,name:'archive.zip'},{url,name:'explicit.zip',dir:explicit}],true);
    const done=await waitFor(ids);
    assert.equal(done.find(j=>j.name==='archive.zip').cat,'Compressed');
    assert.deepEqual(await fs.promises.readFile(path.join(desktop,'archive.zip')),content);
    assert.deepEqual(await fs.promises.readFile(path.join(explicit,'explicit.zip')),content);
    assert.equal(fs.existsSync(path.join(legacy,'archive.zip')),false);
    const [duplicate]=manager.add([{url,name:'archive.zip'}],false);
    await waitFor([duplicate]);
    assert.deepEqual(await fs.promises.readFile(path.join(desktop,'archive (1).zip')),content);
    assert.deepEqual(await fs.promises.readFile(path.join(desktop,'archive.zip')),content);
  } finally {
    await new Promise(resolve=>server.close(resolve));
    // Debounced state writes and ticker complete before cleanup.
    await new Promise(resolve=>setTimeout(resolve,1100));
    await fs.promises.rm(dir,{recursive:true,force:true});
  }
});
