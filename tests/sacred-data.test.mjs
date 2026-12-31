import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const data = (file, key) => {
  const window = {};
  vm.runInNewContext(readFileSync(new URL('../renderer/data/'+file+'.js',import.meta.url),'utf8'), {window});
  return window[key];
};
test('bundled Quran has all chapters, verses, matching translations and commentary', () => {
  const q = data('quran','ESMAIRO_QURAN');
  assert.equal(q.chapters.length, 114);
  let total = 0;
  for (let n=1; n<=114; n++) {
    const ar=q.arabic[n], tr=q.persian[n], taf=q.tafsir[n];
    assert.equal(ar.length,q.chapters[n-1].total_verses);
    assert.equal(tr.length,ar.length); assert.equal(taf.length,ar.length);
    for (let i=0;i<ar.length;i++) {
      assert.equal(ar[i].chapter,n); assert.equal(ar[i].verse,i+1);
      assert.equal(tr[i].chapter,n); assert.equal(tr[i].verse,i+1);
      assert.equal(taf[i].surah,n); assert.equal(taf[i].ayah,i+1);
      assert.ok(ar[i].text && tr[i].text && taf[i].text);
    }
    total += ar.length;
  }
  assert.equal(total,6236);
});
test('bundled Hafez and supplication collections contain distinct, nonempty entries', () => {
  const hafez=data('hafez','ESMAIRO_HAFEZ'), prayers=data('prayers','ESMAIRO_PRAYERS');
  assert.equal(hafez.length,495); assert.equal(new Set(hafez.map(x=>x.id)).size,495);
  assert.ok(hafez.every(x=>x.poem.length>=2 && x.interpretation));
  assert.equal(prayers.length,5);
  for (const p of prayers) assert.ok(p.title && p.paragraphs.length && p.paragraphs.every(x=>x.trim()));
  assert.ok(prayers.some(p=>p.title.includes('کمیل')) && prayers.some(p=>p.title.includes('ندبه')));
});
