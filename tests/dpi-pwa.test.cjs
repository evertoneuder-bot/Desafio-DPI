const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname,'..');
const read = p => fs.readFileSync(path.join(root,p),'utf8');
test('manifest uses official origin scope, standalone and correctly sized PNGs',()=>{
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.equal(m.id,'/'); assert.equal(m.scope,'/'); assert.equal(m.display,'standalone'); assert.equal(m.start_url,'/dpi-home');
  for(const icon of m.icons){const b=fs.readFileSync(path.join(root,icon.src.slice(1))); const n=Number(icon.sizes.split('x')[0]); assert.equal(b.readUInt32BE(16),n);assert.equal(b.readUInt32BE(20),n);}
  assert.match(read('dpi-home.html'),/rel="manifest" href="\/manifest.webmanifest"/);
});
test('worker only handles same-origin GET navigation, always network, no cache storage',()=>{
  const listeners={};const calls=[];
  vm.runInNewContext(read('dpi-sw.js'),{self:{location:{origin:'https://test.example'},addEventListener:(n,fn)=>listeners[n]=fn},URL,fetch:(req,opts)=>{calls.push(opts);return Promise.resolve('network')}});
  const handle=(req)=>{let response;listeners.fetch({request:req,respondWith:r=>response=r});return response};
  assert.ok(handle({mode:'navigate',method:'GET',url:'https://test.example/dpi-home'}));assert.equal(calls[0].cache,'no-store');
  assert.equal(handle({mode:'cors',method:'POST',url:'https://test.example/api/dpi-player'}),undefined);
  assert.equal(handle({mode:'navigate',method:'GET',url:'https://other.example/'}),undefined);
  assert.equal(handle({mode:'cors',method:'GET',url:'https://test.example/assets/dpi-pwa.js'}),undefined);
});
test('release endpoint exposes only valid build fingerprint and prevents cache',()=>{
  const handler=require('../api/dpi-release.js'); const previous=process.env.VERCEL_GIT_COMMIT_SHA;
  const headers={},res={setHeader:(k,v)=>headers[k]=v,status(n){this.code=n;return this},json(data){return data}};
  try{process.env.VERCEL_GIT_COMMIT_SHA='a'.repeat(40);assert.deepEqual(handler({method:'GET'},res),{release:'a'.repeat(40)});assert.match(headers['Cache-Control'],/no-store/);process.env.VERCEL_GIT_COMMIT_SHA='invalid';assert.deepEqual(handler({method:'GET'},res),{release:null});handler({method:'POST'},res);assert.equal(res.code,405);}finally{if(previous===undefined)delete process.env.VERCEL_GIT_COMMIT_SHA;else process.env.VERCEL_GIT_COMMIT_SHA=previous}
});
test('install UI follows registration once, uses native prompt and hides after install',async()=>{
 const events={},nodes=new Map(),storage=new Map();let prompted=0,registered=0,opened='',copied='';
 class Node{
  constructor(tag){this.tag=tag;this.children=[];this.style={};this.dataset={};this.handlers={};this.textContent=''}
  append(...children){for(const n of children){n.parent=this;this.children.push(n);if(n.id)nodes.set(n.id,n)}}
  remove(){if(this.id)nodes.delete(this.id);if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this)}
  setAttribute(k,v){this[k]=v}
  addEventListener(n,fn){this.handlers[n]=fn}
  querySelector(s){const key=({'[data-dpi-pwa-install]':'dpiPwaInstall','[data-dpi-pwa-share]':'dpiPwaShare','[data-dpi-pwa-shortcut]':'dpiPwaShortcut'})[s];return key?this.children.find(n=>n.dataset[key]):null}
  querySelectorAll(s){return s==='button'?this.children.filter(n=>n.tag==='button'):[]}
 }
 const head=new Node('head'),body=new Node('body'),panel=new Node('div'),register=new Node('div'),edit=new Node('button');edit.textContent='EDITAR PERFIL';panel.append(edit);
 const doc={head,body,visibilityState:'visible',createElement:t=>new Node(t),getElementById:id=>id==='internal'?panel:nodes.get(id),querySelector:s=>s==='#internal .panel'?panel:s==='#register .modalbox'?register:null,addEventListener(){}};
 const window={matchMedia:()=>({matches:false}),addEventListener:(n,fn)=>events[n]=fn,isSecureContext:true,setInterval(){},alert(){throw Error('Unexpected alert')},confirm:()=>false,location:{origin:'https://test.example',href:'https://test.example/game?email=private',assign:url=>opened=url}};
 const navigator={userAgent:'Android',clipboard:{writeText:async url=>{copied=url}},serviceWorker:{register:async()=>{registered++}}};
 let release='a'.repeat(40);
 vm.runInNewContext(read('assets/dpi-pwa.js'),{window,document:doc,navigator,URL,MutationObserver:class{observe(){}},sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},fetch:async()=>({ok:true,json:async()=>({release})})});
 await new Promise(setImmediate);
 assert.equal(registered,1);assert.ok(panel.querySelector('[data-dpi-pwa-install]'));assert.ok(head.children.some(n=>n.rel==='manifest'));
 assert.ok(register.querySelector('[data-dpi-pwa-install]'));assert.ok(register.querySelector('[data-dpi-pwa-share]'));
 assert.equal(register.querySelector('[data-dpi-pwa-shortcut]'),undefined);
 await register.querySelector('[data-dpi-pwa-share]').handlers.click();
 const share=nodes.get('dpi-share-access');assert.ok(share);
 assert.ok(share.children[1].children.some(n=>n.textContent==='WhatsApp'&&decodeURIComponent(n.href).includes('https://desafio.elx-vet.com.br/')));
 assert.ok(share.children[1].children.some(n=>n.textContent==='E-mail'&&decodeURIComponent(n.href).includes('https://desafio.elx-vet.com.br/')));
 await share.children[1].children[0].handlers.click();assert.equal(copied,'https://desafio.elx-vet.com.br/');copied='';
 share.children[1].children[1].handlers.click();
 events['dpi:registration-saved']();assert.ok(nodes.get('dpi-install-offer'));
 const offer=nodes.get('dpi-install-offer');offer.children[1].children[1].handlers.click();assert.equal(nodes.has('dpi-install-offer'),false);
 events['dpi:registration-saved']();assert.equal(nodes.has('dpi-install-offer'),false);
 await panel.querySelector('[data-dpi-pwa-install]').handlers.click();
 const help=nodes.get('dpi-install-help'); assert.ok(help);
 assert.equal(opened,'');assert.equal(copied,'');
 assert.equal(help.children[1].children[0].hidden,true);
 assert.equal(help.children[1].children[1].textContent,'Continuar jogando');
 assert.match(help.children[0].textContent,/ainda não foi disponibilizada/);
 events.beforeinstallprompt({preventDefault(){},prompt:async()=>{prompted++},userChoice:Promise.resolve({outcome:'accepted'})});
 assert.equal(help.children[1].children[0].textContent,'Instalar na tela inicial');assert.equal(help.children[1].children[0].hidden,false);
 await help.children[1].children[0].handlers.click();assert.equal(prompted,1);
 events.appinstalled();assert.equal(panel.querySelector('[data-dpi-pwa-install]'),undefined);assert.equal(register.querySelector('[data-dpi-pwa-install]'),undefined);assert.ok(register.querySelector('[data-dpi-pwa-share]'));
 release='b'.repeat(40);await events.pageshow();assert.ok(nodes.get('dpi-update-offer'));
});
test('Windows shortcut and sharing exist before registration; only the public official URL is used',async()=>{
 const events={},nodes=new Map(),shared=[];
 class Node{
  constructor(tag){this.tag=tag;this.children=[];this.style={};this.dataset={};this.handlers={};this.textContent=''}
  append(...children){for(const n of children){n.parent=this;this.children.push(n);if(n.id)nodes.set(n.id,n)}}
  remove(){nodes.delete(this.id);if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this)}
  setAttribute(k,v){this[k]=v}addEventListener(n,fn){this.handlers[n]=fn}
  querySelector(s){const key=({'[data-dpi-pwa-install]':'dpiPwaInstall','[data-dpi-pwa-share]':'dpiPwaShare','[data-dpi-pwa-shortcut]':'dpiPwaShortcut'})[s];return key?this.children.find(n=>n.dataset[key]):null}
 }
 const head=new Node('head'),body=new Node('body'),register=new Node('div');
 const document={head,body,visibilityState:'visible',createElement:t=>new Node(t),getElementById:id=>nodes.get(id),querySelector:s=>s==='#register .modalbox'?register:null,addEventListener(){}};
 const window={matchMedia:()=>({matches:false}),addEventListener:(n,fn)=>events[n]=fn,isSecureContext:true,setInterval(){},location:{origin:'https://preview.example',href:'https://preview.example/game?email=private'}};
 const navigator={userAgent:'Mozilla Windows NT 10.0',platform:'Win32',share:async data=>shared.push(data)};
 vm.runInNewContext(read('assets/dpi-pwa.js'),{window,document,navigator,URL,fetch:async()=>({ok:false})});
 const shortcut=register.querySelector('[data-dpi-pwa-shortcut]');assert.ok(shortcut);assert.equal(shortcut.href,'/Desafio-DPI.url');assert.equal(shortcut.download,'Desafio-DPI.url');
 assert.equal(read('Desafio-DPI.url'),'[InternetShortcut]\nURL=https://desafio.elx-vet.com.br/\n');
 await register.querySelector('[data-dpi-pwa-share]').handlers.click();
 const share=nodes.get('dpi-share-access');const send=share.children[1].children.find(n=>n.textContent==='Enviar link');assert.ok(send);await send.handlers.click();
 assert.equal(shared.length,1);assert.equal(shared[0].url,'https://desafio.elx-vet.com.br/');
 assert.ok(share.children[1].children.every(n=>!String(n.href||'').includes('private')&&!String(n.href||'').includes('preview.example')));
 await share.children[1].children[0].handlers.click();assert.match(share.children[0].textContent,/Copie o endereço: https:\/\/desafio\.elx-vet\.com\.br\//);
 await register.querySelector('[data-dpi-pwa-install]').handlers.click();
 const help=nodes.get('dpi-install-help');assert.ok(help.children[1].children.some(n=>n.download==='Desafio-DPI.url'));
});
