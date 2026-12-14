'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const comments=require('../api/dpi-comments');
const admin=require('../api/dpi-admin');

function call(handler,request){
  const res={setHeader(){},status(code){this.code=code;return this;},json(value){return {code:this.code,value};}};
  return handler({headers:{host:'dpi.test',origin:'https://dpi.test'},...request},res);
}

test('motion defaults to full for desktop, preserves mobile auto and explicit preferences',()=>{
  const code=fs.readFileSync('assets/dpi-2d-art.js','utf8');
  function motion(desktop,preference,search=''){
    const document={currentScript:null,documentElement:{dataset:{}},createElement:()=>({}),head:{append(){}},querySelectorAll:()=>[]};
    const window={location:{search},matchMedia:()=>({matches:desktop})};
    vm.runInNewContext(code,{document,window,URL,URLSearchParams,localStorage:{getItem:()=>preference}});
    return document.documentElement.dataset.dpiMascotMotion;
  }
  assert.equal(motion(true,null),'full');
  assert.equal(motion(false,null),'auto');
  assert.equal(motion(true,'auto'),'auto');
  assert.equal(motion(true,'off'),'off');
  assert.equal(motion(false,'off','?movimentos=ativados'),'full');
});

test('private comments require proof and admin rejects unauthenticated and cross-origin mutations',async t=>{
  const settings={
    DPI_LIBRARY_GOOGLE_CLIENT_ID:'test',DPI_LIBRARY_GOOGLE_CLIENT_SECRET:'test',DPI_LIBRARY_GOOGLE_REFRESH_TOKEN:'test',
    DPI_LIBRARY_DRIVE_FOLDER_ID:'private_folder',DPI_LIBRARY_UPLOAD_SECRET:'u'.repeat(40),
    DPI_LIBRARY_TURNSTILE_SITE_KEY:'test',DPI_LIBRARY_TURNSTILE_SECRET:'test',DPI_ADMIN_TOKEN:'a'.repeat(40)
  };
  const previous={...process.env};
  Object.assign(process.env,settings);
  t.after(()=>{for(const key of Object.keys(settings)){if(previous[key]===undefined)delete process.env[key];else process.env[key]=previous[key];}});
  const calls=[];
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    calls.push({url,options});
    if(url.includes('siteverify'))return Response.json({success:true,hostname:'dpi.test',action:'dpi_comment'});
    if(url.includes('oauth2'))return Response.json({access_token:'test'});
    if(url.includes('uploadType=multipart'))return Response.json({id:'message',shared:false,parents:['private_folder']});
    if(url.includes('private_folder'))return Response.json({mimeType:'application/vnd.google-apps.folder',shared:false,trashed:false});
    throw Error('Unexpected upstream request');
  });
  const body={text:'Comentário de teste',stage:'Quiz',proof:'test',files:[
    {name:'teste.bin',data:'AAEC'},{name:'voz.webm',data:'AQID'}
  ]};
  assert.equal((await call(admin,{method:'POST',body:{action:'trash',id:'abc'}})).code,401);
  assert.equal((await call(admin,{method:'POST',headers:{host:'dpi.test',origin:'https://other.test',authorization:'Bearer '+settings.DPI_ADMIN_TOKEN}})).code,403);
  assert.equal((await call(comments,{method:'POST',body:{...body,proof:''}})).code,403);
  assert.equal((await call(comments,{method:'POST',body:{...body,files:Array(6).fill(body.files[0])}})).code,400);
  assert.equal(calls.length,0);
  const result=await call(comments,{method:'POST',body});
  assert.equal(result.code,201);
  assert.match(result.value.receipt,/^[a-f0-9-]{36}$/);
  assert.match(calls.at(-1).options.body,/"kind":"dpi-comment"/);
  assert.match(calls.at(-1).options.body,/"name":"voz.webm","size":3,"data":"AQID"/);
});
