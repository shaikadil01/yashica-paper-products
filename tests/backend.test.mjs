import test from 'node:test';
import assert from 'node:assert/strict';
import {createEnquiryHandler, readLimitedJson} from '../netlify/functions/lib/enquiry-handler.mjs';
import fs from 'node:fs';
const base={name:'Demo Buyer',email:'buyer@example.com',company:'Cafe',message:'Please quote 300ml branded paper cups.',adult:true,consent:true,website:'',token:'challenge-token'};
const secretEnv={DATABASE_URL:'mock-database-url',RATE_LIMIT_SECRET:'mock-rate-hmac-secret',TURNSTILE_SECRET_KEY:'mock-turnstile-secret'};
const address='https://yashica.example/api/enquiry';
function fixture({env=secretEnv,allow=true,bot=true,insert=true}={}){
  const writes=[],queries=[];
  const sql=async(strings,...values)=>{
    const query=strings.join('?');queries.push({query,values});
    if(query.includes('INSERT INTO enquiry_rate_limits')) return allow?[{bucket_key:values[0]}]:[];
    if(query.includes('INSERT INTO enquiries')){if(!insert)throw Error('DB failed: INTERNAL CREDENTIALS');writes.push(values);return [{id:values[0]}]}
    throw new Error('Unexpected SQL');
  };
  const fetchFn=async(url,opts)=>{
    assert.equal(url,'https://challenges.cloudflare.com/turnstile/v0/siteverify');
    assert.equal(opts.body.get('secret'),'mock-turnstile-secret');
    return {ok:true,json:async()=>({success:bot,action:'enquiry',hostname:'yashica.example'})};
  };
  const handler=createEnquiryHandler({getEnv:()=>env,getSql:()=>sql,fetchFn});
  function request(data=base,{method='POST',origin='https://yashica.example',headers={}}={}){
    return new Request(address,{method,headers:{'Content-Type':'application/json',Origin:origin,'x-nf-client-connection-ip':'203.0.113.1',...headers},...(method==='POST'?{body:JSON.stringify(data)}:{})});
  }
  return {handler,request,writes,queries};
}

test('valid request passes two shared rate-limit checks, challenges bot, stores enquiry with no secret in response',async()=>{
  const f=fixture();const r=await f.handler(f.request());assert.equal(r.status,201);
  const output=await r.json();assert.equal(output.ok,true);assert.match(output.reference,/^[0-9a-f-]{36}$/);
  assert.equal(f.queries.length,3);assert.equal(f.writes.length,1);
  assert.equal(f.writes[0][1],base.name);assert.equal(f.writes[0][2],base.email);
  assert.ok(!JSON.stringify(output).includes('mock-'));
  assert.equal(r.headers.get('cache-control'),'no-store');assert.equal(r.headers.has('access-control-allow-origin'),false);
});

test('no GET endpoint for querying submitted personal information',async()=>{
  const f=fixture();const r=await f.handler(f.request(undefined,{method:'GET'}));assert.equal(r.status,405);
  assert.equal(f.queries.length,0);
});

test('same-origin and content-type checks reject cross-site posts and text',async()=>{
  const f=fixture();
  assert.equal((await f.handler(f.request(base,{origin:'https://evil.example'}))).status,403);
  assert.equal((await f.handler(f.request(base,{origin:''}))).status,403);
  assert.equal((await f.handler(f.request(base,{headers:{'Content-Type':'text/plain'}}))).status,415);
  assert.equal(f.queries.length,0);
});

test('strict server-side validation rejects underage, missing consent and large/control-containing input',async()=>{
  const f=fixture();
  for(const d of [{...base,adult:false},{...base,consent:false},{...base,name:'x'.repeat(81)},
    {...base,email:'attacker@example.com\r\nBcc:hi@evil.test'}, {...base,message:'A'.repeat(900)}]){
    const r=await f.handler(f.request(d));assert.equal(r.status,422);assert.equal((await r.json()).code,'VALIDATION');
  }
  assert.equal(f.queries.length,0);
});

test('filled honeypot does not reach Neon or bot verifier',async()=>{
  const f=fixture();const r=await f.handler(f.request({...base,website:'send me spam'}));assert.equal(r.status,202);assert.equal(f.queries.length,0);
});

test('request size, unknown JSON keys and invalid JSON are rejected before database',async()=>{
  const f=fixture();const r=await f.handler(f.request({...base,foo:'bar'}));assert.equal(r.status,400);
  const tooBig=f.request({...base,message:'x'.repeat(7000)});assert.equal((await f.handler(tooBig)).status,413);
  const broken=new Request(address,{method:'POST',headers:{Origin:'https://yashica.example','Content-Type':'application/json'},body:'{invalid'});
  assert.equal((await f.handler(broken)).status,400);assert.equal(f.queries.length,0);
  const typed=new Request(address,{method:'POST',headers:{'Content-Type':'application/json'},body:'[1,2]'});
  await assert.rejects(()=>readLimitedJson(typed));
});

test('unconfigured secret fails closed, no database write',async()=>{
  const f=fixture({env:{DATABASE_URL:'configured'}});const r=await f.handler(f.request());
  assert.equal(r.status,503);assert.equal(f.queries.length,0);
});

test('rate limits are DB-backed and return Retry-After with no personal data',async()=>{
  const f=fixture({allow:false});const r=await f.handler(f.request());assert.equal(r.status,429);
  assert.equal(r.headers.get('retry-after'),'1800');assert.equal(f.writes.length,0);
  assert.equal(f.queries.length,1);
  assert.match(f.queries[0].values[0],/^ip:[a-f0-9]{64}$/);
  assert.ok(!f.queries[0].values[0].includes('203.0.113.1'));
});

test('failed bot challenge is blocked before INSERT',async()=>{
  const f=fixture({bot:false});const r=await f.handler(f.request());
  assert.equal(r.status,400);assert.equal((await r.json()).code,'BOT_CHECK');assert.equal(f.writes.length,0);assert.equal(f.queries.length,1);
});

test('database errors are hidden from client and no false success is returned',async()=>{
  const f=fixture({insert:false});const r=await f.handler(f.request());
  assert.equal(r.status,503);const body=await r.text();assert.ok(!body.includes('INTERNAL CREDENTIALS'));
});

test('Netlify function path, source isolation, privacy, CSP and pinned driver defined',()=>{
  const fn=fs.readFileSync('netlify/functions/enquiry.mjs','utf8');assert.match(fn,/path: '\/api\/enquiry'/);
  const csp=fs.readFileSync('scripts/security.mjs','utf8');assert.match(csp,/script-src.*challenges.cloudflare.com/);
  assert.match(csp,/frame-src https:\/\/challenges.cloudflare.com/);
  assert.match(fs.readFileSync('public/privacy.html','utf8'),/PostgreSQL database provided by Neon/);
  assert.match(fs.readFileSync('package-lock.json','utf8'),/serverless-1.1.0.tgz/);
  const secretContent=fs.readFileSync('src/Enquiry.jsx','utf8');assert.ok(!secretContent.includes('TURNSTILE_SECRET_KEY'));
});

test('Cloudflare public test credentials are accepted only for localhost, never a public hostname',async()=>{
  const demo='1x0000000000000000000000000000000AA';
  const sql=async(strings,...values)=>strings.join('?').includes('INSERT INTO enquiries')?[{id:values[0]}]:[{bucket_key:values[0]}];
  const handler=createEnquiryHandler({getEnv:()=>({...secretEnv,TURNSTILE_SECRET_KEY:demo}),getSql:()=>sql,
    fetchFn:async()=>({ok:true,json:async()=>({success:true,hostname:'example.com'})})});
  function req(host){return new Request(`http://${host}/api/enquiry`,{method:'POST',headers:{Origin:`http://${host}`,'Content-Type':'application/json'},body:JSON.stringify(base)});}
  assert.equal((await handler(req('localhost:8888'))).status,201);
  assert.equal((await handler(new Request('https://yashica.example/api/enquiry',{method:'POST',headers:{Origin:'https://yashica.example','Content-Type':'application/json'},body:JSON.stringify(base)}))).status,400);
});


test('backend route applies additional Netlify edge rate limits before Neon',()=>{
  const source=fs.readFileSync('netlify/functions/enquiry.mjs','utf8');
  assert.match(source,/rateLimit:\s*\{windowLimit:\s*30, windowSize:\s*60, aggregateBy:\s*\['ip'\]\}/);
  assert.doesNotMatch(source,/VITE_DATABASE_URL|VITE_TURNSTILE_SECRET_KEY/);
});

test('ambiguous honeypot types and unexpected payload fields are rejected',async()=>{
  const f=fixture();
  for (const data of [{...base,website:{value:'x'}},{...base,website:'x'.repeat(151)},{...base,isAdmin:true}]) {
    assert.equal((await f.handler(f.request(data))).status,400);
  }
  assert.equal(f.queries.length,0);
});
