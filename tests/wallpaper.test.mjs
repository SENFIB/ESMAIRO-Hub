import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function setup() {
  const elements = { 'wp-bg': {style:{}}, 'wp-dim': {style:{}} };
  const document = { hidden:false, documentElement:{dataset:{},classList:{add(){},remove(){}}}, getElementById:id=>elements[id] };
  const context = { window:{}, document, Math, Date, Number, String, Array, Object, Set, Promise, setTimeout, clearTimeout, setInterval, clearInterval };
  vm.runInNewContext(readFileSync(new URL('../renderer/wallpaper.js', import.meta.url), 'utf8'), context);
  return context.window.ESMAIRO_WP;
}
function cfg(cat) { return {s:{lang:'en'},look:{wpCfg:{mode:'auto',cats:[cat],custom:[],quality:'fhd',orient:'portrait',dim:48,intervalVal:1,intervalUnit:'day'}}}; }

test('sports and cars can select a landscape Openverse result on a portrait phone', async () => {
  for (const category of ['cars', 'sports']) {
    const wp = setup(), D = cfg(category), requests = [];
    const api = { json: async url => { requests.push(url); return {data: url.includes('openverse') ? {results:[{url:'https://example.org/photo.jpg',width:1920,height:1080}]} : {}}; },
      cacheWallpaper: async url => url.includes('example.org') ? {ok:true,url:'https://appassets.androidplatform.net/cache.jpg',w:1080,h:1920} : {ok:false} };
    const result = await wp.refreshNow({D, api, isAndroid:true, save(){}, render(){}, toast(){}}, {ui:true});
    assert.equal(result,true); assert.match(D.look.wpCfg.imgUrl,/cache\.jpg/);
    assert.match(decodeURIComponent(requests.find(x=>x.includes('openverse'))),category === 'cars' ? /q=car/ : /q=sport/);
  }
});
test('a failed refresh preserves the old image', async () => {
  const wp=setup(), D=cfg('cars'); D.look.wpCfg.imgUrl='https://example.org/old.jpg';
  const api={json:async()=>({error:'offline'}), cacheWallpaper:async()=>({ok:false})};
  assert.equal(await wp.refreshNow({D,api,isAndroid:true,save(){}},{ui:false}),false);
  assert.equal(D.look.wpCfg.imgUrl,'https://example.org/old.jpg');
});
test('phone prefers portrait images when both orientations are available', async () => {
  const wp = setup(), D = cfg('cars'), urls = [];
  const api = { json: async url => ({ data: url.includes('openverse') ? { results: [
    { url: 'https://example.org/landscape.jpg', width: 1920, height: 1080 },
    { url: 'https://example.org/portrait.jpg', width: 1080, height: 1920 }
  ] } : {} }), cacheWallpaper: async url => { urls.push(url); return { ok:true, url:'https://appassets.androidplatform.net/cache.jpg', w:1080, h:1920 }; } };
  assert.equal(await wp.refreshNow({D, api, isAndroid:true, save(){}, render(){}, toast(){}}, {ui:true}), true);
  assert.match(urls[0], /portrait/);
});
