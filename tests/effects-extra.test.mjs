import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

test('new scenes append without changing existing effect indices', () => {
  const old = {count:1,meta:[{k:'previous'}],create: (_c, n) => n};
  const window = {SENFX:old}; let paints = 0;
  const context = new Proxy({}, {get: (obj,k) => obj[k] || (() => { if (k === 'fillRect') paints++; }), set: (obj,k,v) => {obj[k]=v; return true;}});
  const canvas = {clientWidth:400,clientHeight:200,isConnected:true,getContext:()=>context};
  vm.runInNewContext(readFileSync(new URL('../renderer/fx3d.js',import.meta.url),'utf8'), {window,document:{hidden:false},requestAnimationFrame:()=>1,cancelAnimationFrame:()=>{},setTimeout:()=>2,clearTimeout:()=>{},Math});
  assert.equal(window.SENFX.meta[0].k,'previous');
  assert.equal(window.SENFX.create(canvas,0,false),0);
  const list = window.SENFX.meta;
  assert.equal(list[list.length-2].k,'polar_orbits');
  assert.equal(list[list.length-1].k,'glass_waves');
  for (const index of [list.length-2,list.length-1]) {
    const stop = window.SENFX.create(canvas,index,false);
    assert.equal(typeof stop,'function'); stop();
  }
  assert.equal(paints,2);
});
