const test=require('node:test');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {makeProvider}=require('../server/dpi-neon-auth');
const base='https://auth.example/neondb/auth';
const origin='https://preview.example';
const email='private@example.invalid';
const fingerprint=(s)=>createHash('sha256').update(s).digest('hex').slice(0,12);
test('OTP rejection logs only allowlisted code and normalized endpoint/origin fingerprints',async(t)=>{
 const warnings=[];t.mock.method(console,'warn',(...args)=>warnings.push(args.join(' ')));
 const provider=makeProvider(async(url,opts)=>{
  assert.equal(url,base+'/email-otp/send-verification-otp');
  assert.equal(opts.headers.Origin,origin);
  return {ok:false,status:403,json:async()=>({code:'INVALID_ORIGIN',message:'private@example.invalid'})};
 },{NEON_AUTH_BASE_URL:base+'/'});
 assert.equal(await provider.send(email,origin),false);
 assert.equal(warnings.length,1);
 assert.match(warnings[0],/HTTP 403 code=INVALID_ORIGIN/);
 assert.ok(warnings[0].includes('endpoint='+fingerprint(base)));
 assert.ok(warnings[0].includes('origin='+fingerprint(origin)));
 for(const privateValue of [base,origin,email])assert.ok(!warnings[0].includes(privateValue));
});
test('unknown or malformed error is redacted and still fails closed',async(t)=>{
 const warnings=[];t.mock.method(console,'warn',(...args)=>warnings.push(args.join(' ')));
 for(const json of [async()=>({code:'SENSITIVE_TOKEN',message:'private@example.invalid'}),async()=>{throw Error('private value');}]){
  const provider=makeProvider(async()=>({ok:false,status:403,json}),{NEON_AUTH_BASE_URL:base});
  assert.equal(await provider.send(email,origin),false);
 }
 assert.equal(warnings.length,2);
 assert.ok(warnings.every(x=>x.includes('code=UNCLASSIFIED')&&!x.includes('SENSITIVE_TOKEN')&&!x.includes(email)));
});
test('successful send and verified identity remain unchanged',async(t)=>{
 const warnings=[];t.mock.method(console,'warn',(...args)=>warnings.push(args.join(' ')));
 const provider=makeProvider(async(url,opts)=>({ok:true,json:async()=>url.endsWith('/sign-in/email-otp')?{user:{id:'test-id',email,emailVerified:true}}:{ok:true}}),{NEON_AUTH_BASE_URL:base});
 assert.equal(await provider.send(email,origin),true);
 assert.deepEqual(await provider.verify(email,'123456',origin),{id:'test-id',email});
 assert.deepEqual(warnings,[]);
});
