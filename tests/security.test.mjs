import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {validateEnquiry,createEmail} from '../src/enquiry.js';import {capacities,cleanLabel} from '../src/customizer.js';import worker from '../dist/server/index.js';
const valid={name:'Test Customer',email:'test@example.com',company:'Example Co',message:'Please quote 250 ml cups for an office.',adult:true,consent:true};
test('18+ self-declaration and consent required',()=>{for(const adult of [false,undefined,'true',1]){assert.ok(validateEnquiry({...valid,adult}).adult);assert.throws(()=>createEmail({...valid,adult}))}assert.ok(validateEnquiry({...valid,consent:false}).consent);assert.deepEqual(validateEnquiry(valid),{})});
test('bounded fields and email header protection',()=>{for(const change of [{name:'A'.repeat(81)},{email:'test@example.com\r\nBcc:other@example.com'},{company:'x'.repeat(101)},{message:'x'.repeat(801)}])assert.notDeepEqual(validateEnquiry({...valid,...change}),{});const link=createEmail({...valid,message:'<script>alert(1)</script>&bcc=other@example.com'}).url;assert.equal(new URL(link).searchParams.get('bcc'),null);assert.equal(new URL(link).pathname,'yashicapaperproducts@gmail.com')});
test('no public submissions, source files, or fake 404s',async()=>{for(const p of ['/missing','/.env','/src/main.jsx','/api/enquiries','/admin','/404.html'])assert.equal((await worker.fetch(new Request('https://example.test'+p))).status,404);for(const method of ['POST','DELETE','PUT'])assert.equal((await worker.fetch(new Request('https://example.test/',{method}))).status,405);assert.equal(await(await worker.fetch(new Request('https://example.test/',{method:'HEAD'}))).text(),'')});
test('CSP and asset allowlist work',async()=>{const r=await worker.fetch(new Request('https://example.test/'));assert.equal(r.status,200);assert.match(r.headers.get('Content-Security-Policy'),/script-src 'self'/);assert.match(r.headers.get('Content-Security-Policy'),/frame-ancestors 'none'/);assert.equal(r.headers.get('X-Content-Type-Options'),'nosniff');const html=await r.text();for(const [,url]of html.matchAll(/(?:src|href)="(\/[^"#]+)"/g)){assert.equal((await worker.fetch(new Request('https://example.test'+url))).status,200,url)}});
test('customizer bounds untrusted labels and offers valid capacity ranges',()=>{assert.equal(cleanLabel('x'.repeat(100)).length,36);assert.equal(cleanLabel('Hi\nThere\u0000'),'HiThere');assert.ok(capacities.ripple.includes('330'));assert.ok(!capacities.ripple.includes('400'));assert.ok(capacities.smooth.includes('400'));assert.equal(cleanLabel('<script>'),'<script>')});
test('no dangerous HTML injection or browser credential storage',()=>{const src=fs.readdirSync('src').filter(f=>/\.(jsx|js)$/.test(f)).map(f=>fs.readFileSync('src/'+f,'utf8')).join('');assert.ok(!/dangerouslySetInnerHTML|innerHTML|localStorage|sessionStorage|eval\(/.test(src))});
import {dropFrame} from '../src/scroll.js';
import {products} from '../src/data.js';
test('scroll cup reaches both endpoints and reverses deterministically',()=>{const a={x:600,y:400,height:300},b={x:500,y:900,height:200};assert.deepEqual(dropFrame(0,a,b),{...a,tilt:0});assert.deepEqual(dropFrame(1,a,b),{...b,tilt:0});const mid=dropFrame(.5,a,b);assert.equal(mid.y,650);assert.ok(mid.tilt<0);assert.deepEqual(dropFrame(.5,a,b),mid);assert.deepEqual(dropFrame(2,a,b),{...b,tilt:0})});
test('profile product categories include multicolour capacities',()=>{assert.deepEqual(products.map(p=>p.id).sort(),['multicolour','plain','printed','ripple']);assert.deepEqual(products.find(p=>p.id==='multicolour').sizes,['250','300']);assert.ok(products.find(p=>p.id==='plain').sizes.includes('400'))});

test('all public information pages are reachable and private build paths are not', async()=>{
  for (const p of ['/privacy.html','/terms.html','/robots.txt','/.well-known/security.txt']) {
    const response=await worker.fetch(new Request('https://example.test'+p));
    assert.equal(response.status,200,p);
    assert.ok((await response.text()).length>20,p);
  }
  for (const p of ['/server/index.js','/_headers','/.git/config','/package-lock.json',
    '/index.html.map','/assets/../server/index.js','/%2eenv','/images/not-approved.webp']) {
    const response=await worker.fetch(new Request('https://example.test'+p));
    assert.equal(response.status,404,p);
    assert.equal(response.headers.get('X-Robots-Tag'),'noindex');
  }
});
test('production headers and caching are set on the actual page response', async()=>{
  const root=await worker.fetch(new Request('https://example.test/'));
  for(const h of ['Content-Security-Policy','X-Content-Type-Options','X-Frame-Options',
    'Referrer-Policy','Permissions-Policy','Cross-Origin-Opener-Policy',
    'Cross-Origin-Resource-Policy','Strict-Transport-Security']){
    assert.ok(root.headers.has(h),h);
  }
  assert.match(root.headers.get('Cache-Control'),/no-cache/);
  assert.ok(!root.headers.get('Access-Control-Allow-Origin'));
  assert.match(root.headers.get('Content-Security-Policy'),/frame-ancestors 'none'/);
  const asset=Object.keys((await import('../src/data.js')).company).length; // imports never fetch network
  assert.ok(asset>0);
  const hashed=fs.readdirSync('dist/assets').find(x=>/\.js$/.test(x));
  const js=await worker.fetch(new Request('https://example.test/assets/'+hashed));
  assert.match(js.headers.get('Cache-Control'),/immutable/);
  assert.equal(js.headers.get('X-Content-Type-Options'),'nosniff');
  const other=await worker.fetch(new Request('https://example.test/missing'));
  assert.equal(other.status,404);
  assert.equal(other.headers.get('Cache-Control'),'no-store');
});
test('Netlify output does not publish the hosting Worker',()=>{
  assert.ok(fs.existsSync('netlify-dist/_headers'));
  assert.ok(fs.existsSync('netlify-dist/index.html'));
  assert.ok(fs.existsSync('dist/server/index.js'));
  assert.ok(!fs.existsSync('netlify-dist/server'));
  assert.ok(fs.existsSync('netlify-dist/.well-known/security.txt'));
});
