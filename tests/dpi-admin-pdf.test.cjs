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
 assert.deepEqual(rows[2].children.map(b=>b.textContent),['Abrir comentário']);
 await rows[0].children[0].onclick();await rows[0].children[1].onclick();
 assert.deepEqual(clicks,[{href:'https://drive.google.com/file/d/private_id/view',target:'_blank',rel:'noopener noreferrer'},{href:'https://drive.google.com/uc?export=download&id=private_id',target:'_blank',rel:'noopener noreferrer'}]);
 assert.throws(()=>vm.runInContext("openPrivatePdf('https://evil.test')",context),/Arquivo inválido/);
 });
});
