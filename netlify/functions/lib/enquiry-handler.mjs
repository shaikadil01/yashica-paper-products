import {createHmac, randomUUID} from 'node:crypto';
import {isIP} from 'node:net';
import {validateEnquiry} from '../../../src/enquiry.js';

const MAX_BODY_BYTES = 6000;
const TEXT = {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex'};
const allowedFields = new Set(['name','email','company','message','adult','consent','token','website']);
const json = (status, value, extra={}) => new Response(JSON.stringify(value), {status,headers:{...TEXT,...extra}});
const error = (status, code, message) => json(status,{ok:false,code,message});
const hmac = (secret, value) => createHmac('sha256',secret).update(value).digest('hex');

export async function readLimitedJson(request, max=MAX_BODY_BYTES) {
  const declared = Number(request.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > max) throw Object.assign(new Error('Too large'),{status:413});
  if (!request.body) throw Object.assign(new Error('Missing body'),{status:400});
  const reader = request.body.getReader();
  const parts=[];let size=0;
  try {
    for(;;) {
      const {value,done}=await reader.read();
      if (done) break;
      size+=value.byteLength;
      if(size>max) throw Object.assign(new Error('Too large'),{status:413});
      parts.push(value);
    }
  } finally {reader.releaseLock()}
  const bytes=new Uint8Array(size);let i=0;
  for(const part of parts){bytes.set(part,i);i+=part.byteLength}
  let data;
  try {data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))}
  catch {throw Object.assign(new Error('Invalid JSON'),{status:400})}
  if(!data || Array.isArray(data) || typeof data!=='object' || Object.keys(data).some(k=>!allowedFields.has(k)) ||
      (data.website !== undefined && (typeof data.website !== 'string' || data.website.length>150)))
    throw Object.assign(new Error('Invalid fields'),{status:400});
  return data;
}

function safeClientIp(request) {
  // Netlify's platform-derived connecting IP; never parse X-Forwarded-For.
  const ip=request.headers.get('x-nf-client-connection-ip');
  return ip && isIP(ip) ? ip : 'unknown';
}

async function verifyTurnstile(token, secret, hostname, request, fetchFn, signal) {
  if(typeof token!=='string' || !token || token.length>2048) return false;
  const body = new URLSearchParams({secret,response:token});
  const ip=safeClientIp(request);
  if(ip!=='unknown') body.set('remoteip',ip);
  const response=await fetchFn('https://challenges.cloudflare.com/turnstile/v0/siteverify',{
    method:'POST',body,signal,headers:{'Content-Type':'application/x-www-form-urlencoded'}
  });
  if(!response.ok) return false;
  const result=await response.json();
  // Cloudflare's public test keys return example.com and no action. Permit them
  // ONLY for local loopback, with their documented TEST secret, never on a live host.
  const loopback = hostname==='localhost' || hostname==='127.0.0.1';
  const demoSecret = '1x0000000000000000000000000000000AA'; // Cloudflare PUBLIC test credential
  if(loopback && secret===demoSecret)
    return result?.success===true && result?.hostname==='example.com';
  return result?.success===true && result?.action==='enquiry' &&
    typeof result?.hostname==='string' && result.hostname.toLowerCase()===hostname.toLowerCase();
}

async function consumeLimit(sql, key, limit, minutes) {
  // Shared DB-backed atomic rate limit; not an in-memory Map.
  // The HMAC key prevents the DB from storing raw IP addresses.
  const rows=await sql`
    INSERT INTO enquiry_rate_limits (bucket_key,hits,reset_at)
    VALUES (${key}, 1, now() + ${minutes} * interval '1 minute')
    ON CONFLICT (bucket_key) DO UPDATE SET
      hits = CASE WHEN enquiry_rate_limits.reset_at <= now() THEN 1 ELSE enquiry_rate_limits.hits + 1 END,
      reset_at = CASE WHEN enquiry_rate_limits.reset_at <= now() THEN now() + ${minutes} * interval '1 minute' ELSE enquiry_rate_limits.reset_at END
    WHERE enquiry_rate_limits.reset_at <= now() OR enquiry_rate_limits.hits < ${limit}
    RETURNING bucket_key
  `;
  return rows.length===1;
}

export function createEnquiryHandler({getEnv, getSql, fetchFn=fetch}={}) {
  if(typeof getEnv!=='function' || typeof getSql!=='function') throw new TypeError('Missing backend dependencies');
  return async function handle(request) {
    if(request.method!=='POST') return error(405,'METHOD_NOT_ALLOWED','Only POST is supported.');
    let url, origin;
    try {url=new URL(request.url);origin=request.headers.get('origin')}
    catch {return error(400,'BAD_REQUEST','Invalid request.')}
    const env=getEnv();
    const origins=(env.SITE_ORIGINS||'').split(',').map(x=>x.trim()).filter(Boolean);
    const allowedOrigins=origins.length?origins:[url.origin];
    // Only allow exact same-origin browser submissions; no permissive CORS.
    if(!origin || origin!==url.origin || !allowedOrigins.includes(origin))
      return error(403,'ORIGIN','This origin is not allowed.');
    if((request.headers.get('content-type')||'').split(';')[0].trim().toLowerCase()!=='application/json')
      return error(415,'CONTENT_TYPE','Send JSON.');
    let data;
    try{data=await readLimitedJson(request)}
    catch(e){return error(e.status===413?413:400,'BAD_REQUEST',e.status===413?'Request is too large.':'Invalid request data.');}
    // A filled honeypot is quietly dropped and never enters the database.
    if(typeof data.website==='string' && data.website.trim()) return json(202,{ok:true,message:'Request received.'});
    const issues=validateEnquiry(data);
    if(Object.keys(issues).length) return json(422,{ok:false,code:'VALIDATION',errors:issues,message:'Please correct the highlighted fields.'});
    if(!env.DATABASE_URL || !env.RATE_LIMIT_SECRET || !env.TURNSTILE_SECRET_KEY)
      return error(503,'CONFIG','Enquiries are temporarily unavailable. Please email us instead.');
    let sql;
    try {sql=getSql(env.DATABASE_URL)}
    catch {return error(503,'CONFIG','Enquiries are temporarily unavailable. Please email us instead.');}
    try{
      const ipBucket=hmac(env.RATE_LIMIT_SECRET,'ip:'+safeClientIp(request));
      if(!await consumeLimit(sql,'ip:'+ipBucket,5,30))
        return json(429,{ok:false,code:'RATE_LIMIT',message:'Too many requests. Please try again later.'},{'Retry-After':'1800'});
      const hostname = url.hostname;
      const valid=await verifyTurnstile(data.token,env.TURNSTILE_SECRET_KEY,hostname,request,fetchFn,AbortSignal.timeout(7000));
      if(!valid) return error(400,'BOT_CHECK','Verification expired or failed. Please try again.');
      // Spend the email bucket only after bot verification to prevent malicious
      // invalid tokens from exhausting another customer's email quota.
      const emailBucket=hmac(env.RATE_LIMIT_SECRET,'email:'+data.email.trim().toLowerCase());
      if(!await consumeLimit(sql,'email:'+emailBucket,3,60))
        return json(429,{ok:false,code:'RATE_LIMIT',message:'Too many requests. Please try again later.'},{'Retry-After':'3600'});
      const id=randomUUID();
      const rows=await sql`
        INSERT INTO enquiries (id,name,email,company,message,adult,consent,source)
        VALUES (${id},${data.name.trim()},${data.email.trim().toLowerCase()},${data.company.trim()},${data.message.trim()},true,true,'website')
        RETURNING id
      `;
      if(rows.length!==1) throw new Error('Insert failed');
      return json(201,{ok:true,reference:id,message:'Your enquiry has been received. We will contact you soon.'});
    }catch{
      // Never send SQL errors, credentials, request bodies or personal data to clients/logs.
      return error(503,'SERVICE_UNAVAILABLE','Unable to save the enquiry right now. Please try again or email us.');
    }
  }
}
