import {isIP} from 'node:net';
import {digest,keyed,token,hashPattern,totpPattern,verifyPassword,validStep} from './admin-crypto.mjs';
import {adminPage} from './admin-page.mjs';
import {securityHeaders} from '../../../scripts/security.mjs';
const cookieName='__Host-yashica_admin';
const cookieRx=/^[A-Za-z0-9_-]{43}$/;
const states=new Set(['new','contacted','quoted','closed']);
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const headers={...securityHeaders,'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; form-action 'none'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",'Cache-Control':'private, no-store, max-age=0','Netlify-CDN-Cache-Control':'no-store','Pragma':'no-cache','X-Robots-Tag':'noindex, nofollow, noarchive','Referrer-Policy':'no-referrer','Vary':'Cookie'};
const reply=(status,data,extra={})=>new Response(JSON.stringify(data),{status,headers:{...headers,'Content-Type':'application/json; charset=utf-8',...extra}});
const error=(status,message,extra)=>reply(status,{ok:false,message},extra);
const cookie=(value,age)=>`${cookieName}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`;
function readCookie(request) {
  const parts=(request.headers.get('cookie')??'').split(';').map(x=>x.trim()).filter(x=>x.startsWith(cookieName+'='));
  if(parts.length!==1)return null; const value=parts[0].slice(cookieName.length+1);return cookieRx.test(value)?value:null;
}
function config(env) {
  if(env.ADMIN_ENABLED!=='true'||!env.ADMIN_DATABASE_URL||!hashPattern.test(env.ADMIN_PASSWORD_HASH??'')||!totpPattern.test(env.ADMIN_TOTP_SECRET??''))return null;
  if(env.ADMIN_DATABASE_URL===env.DATABASE_URL)return null;
  try {const dsn=new URL(env.ADMIN_DATABASE_URL);if(!['postgresql:','postgres:'].includes(dsn.protocol)||dsn.username!=='yashica_admin_app'||!dsn.password||!['require','verify-full'].includes(dsn.searchParams.get('sslmode')))return null;} catch{return null;}
  const origins=(env.ADMIN_ORIGINS??'').split(',').map(s=>s.trim()).filter(Boolean);
  if(!origins.length||origins.some(s=>{try{const u=new URL(s);return u.protocol!=='https:'||u.origin!==s||s.length>255||!!u.username||!!u.password;}catch{return true;}}))return null;
  // Rotating either credential automatically invalidates all previously issued sessions.
  return {origins,epoch:keyed(env.ADMIN_TOTP_SECRET,'epoch:'+env.ADMIN_PASSWORD_HASH),key:env.ADMIN_TOTP_SECRET,hash:env.ADMIN_PASSWORD_HASH,db:env.ADMIN_DATABASE_URL};
}
async function readJson(request) {
  if(!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(request.headers.get('content-type')??''))return null;
  const declared=request.headers.get('content-length');if(declared!==null&&(!/^\d+$/.test(declared)||Number(declared)>4096))return null;
  const reader=request.body?.getReader();if(!reader)return null;
  let size=0; const chunks=[];
  try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>4096){await reader.cancel();return null;}chunks.push(Buffer.from(value));}
    const obj=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)));return obj&&typeof obj==='object'&&!Array.isArray(obj)?obj:null;
  }catch{return null;}finally{reader.releaseLock();}
}
const exact=(obj,keys)=>Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));
const safeSearch=s=>typeof s==='string'&&s.length<=80&&!/[\u0000-\u001f\u007f]/.test(s);
const validId=s=>typeof s==='string'&&uuid.test(s);
const throttled=(seconds)=>error(429,'Too many requests. Try again later.',{'Retry-After':String(seconds)});
const signedOut=()=>error(401,'Your session is not valid. Sign in again.',{'Set-Cookie':cookie('',0)});
export function createAdminHandler({getEnv,getStore,checkPassword=verifyPassword,checkOtp=validStep,log=()=>{}}) {
  const event=(name)=>log({type:'admin_security_event',event:name,timestamp:new Date().toISOString()});
  return async function handle(request,context={}) {
    try {
      const url=new URL(request.url), page=url.pathname==='/admin'||url.pathname==='/admin/', api=url.pathname==='/api/admin';
      if(!page&&!api)return error(404,'Not found.');
      if(url.search)return error(400,'Unexpected query parameters.');
      const cfg=config(getEnv());
      if(!cfg||!cfg.origins.includes(url.origin))return error(503,'Admin access is not configured for this address.');
      if(page&&request.method!=='GET'||api&&request.method!=='POST')return error(405,'Method not allowed.',{Allow:page?'GET':'POST'});
      if(api&&request.headers.get('origin')!==url.origin)return error(403,'Request origin not allowed.');
      const raw=readCookie(request),hash=raw?digest(raw):null;
      const ip=typeof context.ip==='string'&&isIP(context.ip)?context.ip:'unknown';
      // Do not trust X-Forwarded-For or a client-supplied IP header.
      const ipKey=keyed(cfg.key,'ip:'+ip);
      if(page&&!hash)return new Response(adminPage(false),{headers:{...headers,'Content-Type':'text/html; charset=utf-8'}});
      const body=api?await readJson(request):null;
      if(api&&!body)return error(400,'Invalid request.');
      if(api&&body.action!=='login'&&!hash)return signedOut();
      const store=getStore(cfg.db);
      if(!await store.consume('api:'+ipKey,90,60)){event('rate_limited');return throttled(60);}
      if(page){
        const authenticated=await store.session(hash,cfg.epoch,url.origin);
        return new Response(adminPage(!!authenticated,authenticated?.remainingMs??0),{headers:{...headers,'Content-Type':'text/html; charset=utf-8',...(!authenticated?{'Set-Cookie':cookie('',0)}:{})}});
      }
      if(body.action==='login'){
        if(!exact(body,['action','password','otp'])||typeof body.password!=='string'||Buffer.byteLength(body.password)>256||!body.password.length||typeof body.otp!=='string'||!/^\d{6}$/.test(body.otp))return error(400,'Invalid credentials format.');
        // Shared per-IP and single-account limits are consumed before expensive password verification.
        if(!await store.consume('login-ip:'+ipKey,5,600)||!await store.consume('login-owner',12,600)){event('login_rate_limited');return throttled(600);}
        const correct=await checkPassword(body.password,cfg.hash),step=checkOtp(cfg.key,body.otp);
        if(!correct||step===null){event('login_failed');return error(401,'Invalid password or authenticator code.');}
        const fresh=token();
        if(!await store.login(digest(fresh),cfg.epoch,step,url.origin)){event('login_replay');return error(401,'Invalid password or authenticator code.');}
        if(hash)await store.logout(hash,cfg.epoch,url.origin);
        event('login_success');return reply(200,{ok:true},{'Set-Cookie':cookie(fresh,3600)});
      }
      if(!hash||!await store.session(hash,cfg.epoch,url.origin))return signedOut();
      if(!await store.consume('owner-api',120,60)||!await store.consume('session:'+hash,60,60)){event('rate_limited');return throttled(60);}
      switch(body.action){
        case 'logout':
          if(!exact(body,['action']))return error(400,'Invalid request.');
          await store.logout(hash,cfg.epoch,url.origin);event('logout');return reply(200,{ok:true},{'Set-Cookie':cookie('',0)});
        case 'list':
          if(!exact(body,['action','status','search','page'])||!(body.status===''||states.has(body.status))||!safeSearch(body.search)||!Number.isInteger(body.page)||body.page<0||body.page>499)return error(400,'Invalid filters.');
          return reply(200,{ok:true,...await store.list(body.status,body.search.trim(),body.page)});
        case 'stats':
          if(!exact(body,['action']))return error(400,'Invalid request.');
          return reply(200,{ok:true,counts:await store.stats()});
        case 'detail': {
          if(!exact(body,['action','id'])||!validId(body.id))return error(400,'Invalid reference.');
          const record=await store.detail(body.id);return record?reply(200,{ok:true,record}):error(404,'Enquiry not found.');
        }
        case 'update':
          if(!exact(body,['action','id','expected','status'])||!validId(body.id)||!states.has(body.expected)||!states.has(body.status)||body.status===body.expected)return error(400,'Invalid status change.');
          if(!await store.update(body.id,body.expected,body.status,hash,cfg.epoch,url.origin))return error(409,'The enquiry or session changed. Refresh and try again.');
          event('status_changed');return reply(200,{ok:true});
        default:return error(400,'Unknown action.');
      }
    }catch{event('service_error');return error(503,'Admin service temporarily unavailable.');}
  };
}
