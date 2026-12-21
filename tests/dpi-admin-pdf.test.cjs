'use strict';
const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
test('PDF buttons target private Drive links and never carry ADM credentials',()=>{
 const clicks=[], elements=new Map();
 class Node {constructor(){this.children=[];} append(...children){this.children.push(...children);} click(){clicks.push({href:this.href,target:this.target,rel:this.rel});} remove(){} replaceChildren(){this.children=[];}}
 const document={body:new Node(),getElementById:id=>{if(!elements.has(id))elements.set(id,new Node());return elements.get(id);},querySelector:()=>new Node(),createElement:()=>new Node()};
 const context=vm.createContext({document,fetch:async()=>({ok:true,json:async()=>({files:[{id:'private_id',name:'Material.pdf',appProperties:{review:'pending'}},{id:'archive',name:'Material.zip',appProperties:{review:'pending'}},{id:'comment',name:'Comentário',appProperties:{kind:'dpi-comment'}}],cursor:''})})});
 vm.runInContext(fs.readFileSync('assets/dpi-admin.js','utf8'),context);
 return vm.runInContext('load(0)',context).then(async()=>{
 const rows=elements.get('items').children;
 assert.deepEqual(rows[0].children.map(b=>b.textContent),['Visualizar PDF','Baixar PDF','Aceitar','Recusar','Mover para a lixeira']);
 assert.deepEqual(rows[1].children.map(b=>b.textContent),['Baixar ZIP','Aceitar','Recusar','Mover para a lixeira']);
 assert.deepEqual(rows[2].children.map(b=>b.textContent),['Abrir comentário','Baixar comentário','Mover para a lixeira']);
 await rows[0].children[0].onclick();await rows[0].children[1].onclick();
 assert.deepEqual(clicks,[{href:'https://drive.google.com/file/d/private_id/view',target:'_blank',rel:'noopener noreferrer'},{href:'https://drive.google.com/uc?export=download&id=private_id',target:'_blank',rel:'noopener noreferrer'}]);
 assert.throws(()=>vm.runInContext("openPrivatePdf('https://evil.test')",context),/Arquivo inválido/);
 });
});

test('received comment opens, downloads a complete private JSON and moves to trash only after confirmation',async()=>{
 const elements=new Map(), requests=[], downloads=[], blobs=new Map();
 let confirmed=false, nextUrl=0;
 class Node {
  constructor(){this.children=[];}
  append(...children){for(const child of children){if(child instanceof Node)child.parent=this;this.children.push(child);}}
  replaceChildren(...children){this.children=[];this.append(...children);}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(child=>child!==this);}
  click(){downloads.push({name:this.download,blob:blobs.get(this.href),href:this.href});}
 }
 const document={body:new Node(),getElementById:id=>{if(!elements.has(id))elements.set(id,new Node());return elements.get(id);},querySelector:()=>new Node(),createElement:()=>new Node()};
 const file={id:'comment_id',name:'comentario-test.json',appProperties:{kind:'dpi-comment',review:'pending',receipt:'example'}};
 const data={stage:'Questão 1',text:'Teste fictício',files:[{name:'anexo.txt',data:'eA==',size:1}],receipt:'example'};
 const context=vm.createContext({document,Blob,URL:{createObjectURL(blob){const url='blob:test-'+(++nextUrl);blobs.set(url,blob);return url;},revokeObjectURL(url){blobs.delete(url);}},setTimeout:fn=>fn(),confirm:()=>confirmed,fetch:async(url,opts)=>{
  requests.push({url,opts});
  let body=url==='/api/dpi-player'?{}:url.includes('?id=')?data:opts?.method==='POST'?{trashed:true}:{files:[file],cursor:''};
  return {ok:true,json:async()=>body};
 }});
 vm.runInContext(fs.readFileSync('assets/dpi-admin.js','utf8'),context);
 vm.runInContext("key='administrative-test-key'",context);
 await vm.runInContext('load(0)',context);
 const row=elements.get('items').children[0],details=elements.get('details');
 await row.children[0].onclick();
 assert.equal(details.children[0].textContent,'Questão 1');
 assert.equal(details.children[1].textContent,data.text);
 assert.equal(details.children[2].textContent,'Baixar anexo.txt');
 await row.children[1].onclick();
 assert.equal(downloads.length,1);
 assert.equal(downloads[0].name,'comentario-test.json');
 assert.match(downloads[0].href,/^blob:test-/);
 assert.equal(downloads[0].blob.type,'application/json');
 assert.deepEqual(JSON.parse(await downloads[0].blob.text()),data);
 assert.ok(requests.filter(r=>r.url.includes('?id=')).every(r=>r.opts.headers.Authorization==='Bearer administrative-test-key'&&r.opts.credentials==='same-origin'));
 await row.children[2].onclick();
 assert.equal(requests.filter(r=>r.opts?.method==='POST').length,0);
 assert.equal(elements.get('items').children.length,1);
 confirmed=true;
 await row.children[2].onclick();
 const writes=requests.filter(r=>r.opts?.method==='POST');
 assert.equal(writes.length,1);
 assert.deepEqual(JSON.parse(writes[0].opts.body),{id:'comment_id',action:'trash'});
 assert.equal(elements.get('items').children.length,0);
 assert.equal(details.children.length,0);
 assert.equal(elements.get('status').textContent,'Comentário movido para a lixeira.');
});
