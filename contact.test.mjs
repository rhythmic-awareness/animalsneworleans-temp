import test from 'node:test';
import assert from 'node:assert/strict';
import { createContactHandler } from './api/contact.js';
const fixture={name:'Test Visitor',email:'visitor@example.com',message:'Mock only — no live email.',website:''};
function req(data=fixture,{method='POST',origin='https://www.animalsneworleans.com',type='application/json',ip='192.0.2.1'}={}){
 const h={'content-type':type,'x-vercel-forwarded-for':ip}; if(origin)h.origin=origin;
 return new Request('https://www.animalsneworleans.com/api/contact/',{method,headers:h,...(method==='POST'?{body:JSON.stringify(data)}:{})});
}
function setup({providerStatus=201,providerData={messageId:'mock-id'},env={BREVO_API_KEY:'mock-only-not-a-real-credential'},throwProvider=false}={}){
 let calls=[];
 const handler=createContactHandler({getEnv:()=>env,fetcher:async (url,init)=>{
   calls.push({url,payload:JSON.parse(init.body)});
   if(throwProvider)throw new Error('mock failure');
   return Response.json(providerData,{status:providerStatus});
 },now:()=>172800000});
 return {handler,calls};
}
test('a valid submission uses fixed verified sender/recipient, visitor reply-to and exact subject',async()=>{
 const {handler,calls}=setup(); const r=await handler(req({...fixture,to:'attacker@example.com',sender:'attacker@example.com'}));
 assert.equal(r.status,200);assert.deepEqual(await r.json(),{ok:true,message:'Message sent — thank you.'});
 assert.equal(calls.length,1); const {url,payload}=calls[0];
 assert.equal(url,'https://api.brevo.com/v3/smtp/email');assert.deepEqual(payload.sender,{name:'ANIMALS New Orleans',email:'contact@animalsneworleans.com'});
 assert.deepEqual(payload.to,[{email:'contact@animalsneworleans.com'}]);assert.deepEqual(payload.replyTo,{name:'Test Visitor',email:'visitor@example.com'});
 assert.equal(payload.subject,'New message from ANIMALS website — Test Visitor');assert.ok(payload.textContent.includes(fixture.message));assert.ok(!('htmlContent'in payload));
});
test('method, origin, content type and malformed or invalid fields are blocked without a provider call',async()=>{
 for(const [request,status] of [[req(fixture,{method:'GET'}),405],[req(fixture,{origin:'https://example.com'}),403],[req(fixture,{type:'text/plain'}),415],[req({...fixture,email:'invalid'}),400],[req({...fixture,name:'test\nBCC'}),400],[req({...fixture,message:'x'.repeat(5001)}),400],[req({...fixture,message:'x'.repeat(30000)}),413],[req({...fixture,website:'bot'}),400]]){
 const {handler,calls}=setup();const r=await handler(request);assert.equal(r.status,status);assert.equal(calls.length,0);assert.equal((await r.json()).ok,false);
 }
});
test('provider failure, missing key, missing ID and exception never report success',async()=>{
 for(const [options,status] of [[{providerStatus:401},502],[{providerStatus:429},502],[{providerData:{}},502],[{throwProvider:true},502],[{env:{}},503]]){
  const {handler,calls}=setup(options);const r=await handler(req());const json=await r.json();assert.equal(r.status,status);assert.equal(json.ok,false);assert.match(json.error,/contact@animalsneworleans\.com/);if(status===503)assert.equal(calls.length,0);
 }
});
test('client rate limiting stops sixth request within window',async()=>{
 const {handler,calls}=setup();for(let i=0;i<5;i++)assert.equal((await handler(req())).status,200);
 const r=await handler(req());assert.equal(r.status,429);assert.equal(calls.length,5);
 assert.equal((await handler(req(fixture,{ip:'192.0.2.2'}))).status,200);
});
