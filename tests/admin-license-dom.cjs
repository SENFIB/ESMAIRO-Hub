const { test } = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const { pathToFileURL } = require('node:url');
const path = require('node:path');

const dom = new JSDOM('<!doctype html><html><head><meta name="esmairo-api-base" content=""></head><body><div id="modal-root"></div><div id="toast-root"></div></body></html>', { url:'https://app.example/' });
global.window=dom.window; global.document=dom.window.document; global.localStorage=dom.window.localStorage; global.sessionStorage=dom.window.sessionStorage;
sessionStorage.setItem('esmairo_hub_admin_session', JSON.stringify({token:'test',csrfToken:'test'}));
let supported=true, sent=[];
global.fetch=async (url,opts={}) => {
  if (url === '/admin/settings') return new Response(JSON.stringify({ok:true,settings:{allowedPlans:['pro'],defaultPlan:'pro',defaultDurationMonths:3},meta:{licensePolicies:supported}}),{status:200});
  if (url === '/admin/keys' && opts.method === 'POST') { sent.push(JSON.parse(opts.body)); return new Response(JSON.stringify({ok:false,error:'test'}),{status:400}); }
  return new Response(JSON.stringify({ok:true,items:[],total:0}),{status:200});
};
const turn = () => new Promise(resolve=>setTimeout(resolve,15));
function btn(text){return [...document.querySelectorAll('.modal button')].find(x=>x.textContent.trim()===text);}

test('creation presents independent unlimited users and duration and submits a license', async () => {
  const lang=await import(pathToFileURL(path.join(__dirname,'../admin/js/i18n.js')).href); lang.setLang('fa');
  const {createLicensesView}=await import(pathToFileURL(path.join(__dirname,'../admin/js/views/licenses.js')).href);
  const view=createLicensesView({}); await view.openCreateModal();
  const unlimitedSeats=btn('کاربر / دستگاه نامحدود'); assert.ok(unlimitedSeats); unlimitedSeats.click();
  assert.equal(unlimitedSeats.getAttribute('aria-pressed'),'true');
  const unlimitedTime=btn('نامحدود'); assert.ok(unlimitedTime); unlimitedTime.click();
  document.querySelector('input[type=number][max="365"]').value='10';
  btn('ساخت لایسنس').click(); await turn();
  assert.equal(sent.length,1); assert.equal(sent[0].unlimited,true); assert.equal(sent[0].unlimitedDevices,true); assert.equal(sent[0].offlineDays,10); assert.equal('key' in sent[0],false);
  document.querySelector('.modal-head button').click();
});

test('old server visibly warns and refuses unsupported unlimited users instead of silently saving', async () => {
  supported=false; sent=[];
  const {createLicensesView}=await import(pathToFileURL(path.join(__dirname,'../admin/js/views/licenses.js')).href);
  await createLicensesView({}).openCreateModal();
  assert.match(document.querySelector('.alert-warn').textContent,/سرور لایسنس/);
  btn('کاربر / دستگاه نامحدود').click(); btn('ساخت لایسنس').click(); await turn();
  assert.equal(sent.length,0); assert.match(document.querySelector('.alert-danger').textContent,/سرور لایسنس/);
  document.querySelector('.modal-head button').click();
});
