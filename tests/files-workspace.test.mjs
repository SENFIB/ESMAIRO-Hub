import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
const source = fs.readFileSync(new URL('../main.js',import.meta.url),'utf8');
const handlers = {};
const ipcMain = {handle:(name,fn)=>{handlers[name]=fn;}};
const start = source.indexOf("ipcMain.handle('fs:list'");
const end = source.indexOf("ipcMain.handle('fs:drives'",start);
vm.runInNewContext(source.slice(start,end),{ipcMain,fs,path,shell:{trashItem: async p => fs.promises.rm(p,{recursive:true})},Promise});
test('file manager safely lists, creates, copies and renames without overwriting',async()=>{
  const dir=await fs.promises.mkdtemp(path.join(os.tmpdir(),'esmairo-files-'));
  try {
    await fs.promises.writeFile(path.join(dir,'a.txt'),'first');
    assert.ok((await handlers['fs:list'](null,dir)).items.some(x=>x.n==='a.txt'));
    assert.equal((await handlers['fs:action'](null,'mkdir',dir,'folder')).ok,true);
    assert.equal((await handlers['fs:action'](null,'copy',path.join(dir,'a.txt'),path.join(dir,'folder'))).ok,true);
    assert.ok((await handlers['fs:action'](null,'copy',path.join(dir,'a.txt'),path.join(dir,'folder'))).error);
    await fs.promises.writeFile(path.join(dir,'b.txt'),'second');
    assert.ok((await handlers['fs:action'](null,'rename',path.join(dir,'a.txt'),'b.txt')).error);
    assert.equal(await fs.promises.readFile(path.join(dir,'b.txt'),'utf8'),'second');
    assert.ok((await handlers['fs:action'](null,'mkdir',dir,'../bad')).error);
    assert.ok((await handlers['fs:action'](null,'trash',path.parse(dir).root)).error);
    assert.equal((await handlers['fs:action'](null,'rename',path.join(dir,'a.txt'),'c.txt')).ok,true);
  } finally { await fs.promises.rm(dir,{recursive:true,force:true}); }
});
