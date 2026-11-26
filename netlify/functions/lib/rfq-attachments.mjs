import {createHmac,createHash,timingSafeEqual} from 'node:crypto';
const max=2*1024*1024;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const sha=v=>createHash('sha256').update(v).digest('hex');
const hmac=(key,value,encoding)=>createHmac('sha256',key).update(value).digest(encoding);
const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex'};
const reply=(status,code,message)=>new Response(JSON.stringify({ok:status<300,code,message}),{status,headers});
export function uploadReady(e){
  if(e.RFQ_UPLOAD_ENABLED!=='true'||!e.RFQ_UPLOAD_SECRET||e.RFQ_UPLOAD_SECRET.length<32||!e.RFQ_SCAN_TOKEN||!e.RFQ_SCAN_URL||!e.RFQ_R2_ACCESS_KEY||!e.RFQ_R2_SECRET_KEY||!e.DATABASE_URL)return false;
  if(!/^[0-9a-f]{32}$/i.test(e.RFQ_R2_ACCOUNT_ID||'')||!/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(e.RFQ_R2_BUCKET||''))return false;
  try{const u=new URL(e.RFQ_SCAN_URL);return u.protocol==='https:'&&!u.username&&!u.password&&!u.hash}catch{return false}
}
export function issueUpload(reference,origin,env,now=Date.now()){
  if(!uploadReady(env)||!uuid.test(reference))return null;
  const payload=Buffer.from(JSON.stringify({reference,origin,expires:now+5*60*1000})).toString('base64url');
  return payload+'.'+hmac(env.RFQ_UPLOAD_SECRET,payload,'base64url');
}
export function verifyUpload(token,origin,env,now=Date.now()){
  if(typeof token!=='string'||token.length>1024)return null;
  const parts=token.split('.');if(parts.length!==2||!parts.every(p=>/^[A-Za-z0-9_-]+$/.test(p)))return null;
  const expected=hmac(env.RFQ_UPLOAD_SECRET,parts[0]);const actual=Buffer.from(parts[1],'base64url');
  if(expected.length!==actual.length||!timingSafeEqual(expected,actual))return null;
  try{const v=JSON.parse(Buffer.from(parts[0],'base64url').toString('utf8'));return uuid.test(v.reference)&&v.origin===origin&&Number.isSafeInteger(v.expires)&&v.expires>=now&&v.expires<=now+300000?v:null}catch{return null}
}
export function validSignature(bytes,mime){
  if(bytes.length<12)return false;
  if(mime==='image/png')return bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&bytes.subarray(12,16).toString()==='IHDR';
  if(mime==='image/jpeg')return bytes[0]===255&&bytes[1]===216&&bytes[2]===255&&bytes.at(-2)===255&&bytes.at(-1)===217;
  if(mime==='application/pdf')return /^%PDF-[12]\.[0-9]/.test(bytes.subarray(0,8).toString())&&/%%EOF\s*$/.test(bytes.subarray(-1024).toString());
  return false;
}
async function limitedBody(request){
  const length=Number(request.headers.get('content-length'));if(length>max||!request.body)throw new Error('size');
  const reader=request.body.getReader(),parts=[];let size=0;
  try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>max){await reader.cancel();throw new Error('size')}parts.push(Buffer.from(value));}}finally{reader.releaseLock()}
  return Buffer.concat(parts,size);
}
// Only accepts the known fixed private object key, never a user-supplied path or URL.
export function signedPut(env,reference,bytes,mime,now=new Date()){
  const host=env.RFQ_R2_ACCOUNT_ID+'.r2.cloudflarestorage.com',path='/'+env.RFQ_R2_BUCKET+'/rfq/'+reference;
  const stamp=now.toISOString().replace(/[:-]|\.\d{3}/g,''),date=stamp.slice(0,8),scope=date+'/auto/s3/aws4_request',digest=sha(bytes);
  const values={'content-type':mime,host,'if-none-match':'*','x-amz-content-sha256':digest,'x-amz-date':stamp};
  const keys=Object.keys(values).sort(),signed=keys.join(';');
  const canonical=['PUT',path,'',keys.map(k=>k+':'+values[k]+'\n').join(''),signed,digest].join('\n');
  const signing=hmac(hmac(hmac(hmac('AWS4'+env.RFQ_R2_SECRET_KEY,date),'auto'),'s3'),'aws4_request');
  const signature=hmac(signing,['AWS4-HMAC-SHA256',stamp,scope,sha(canonical)].join('\n'),'hex');
  return {url:'https://'+host+path,headers:{...values,Authorization:`AWS4-HMAC-SHA256 Credential=${env.RFQ_R2_ACCESS_KEY}/${scope}, SignedHeaders=${signed}, Signature=${signature}`}};
}
export function createAttachmentHandler({getEnv,getSql,fetchFn=fetch,now=Date.now}){
  return async request=>{
    if(request.method!=='POST')return reply(405,'METHOD','Only POST is supported.');
    const env=getEnv(),url=new URL(request.url),origin=request.headers.get('origin');
    const origins=(env.SITE_ORIGINS||'').split(',').map(s=>s.trim()).filter(Boolean);
    if(!origin||origin!==url.origin||!origins.includes(origin))return reply(403,'ORIGIN','This origin is not allowed.');
    if(!uploadReady(env))return reply(503,'CONFIG','Online attachment service is unavailable.');
    const grant=verifyUpload((request.headers.get('authorization')||'').replace(/^Bearer /,''),origin,env,now());
    if(!grant)return reply(403,'GRANT','Attachment authorization expired or invalid.');
    const mime=request.headers.get('content-type')||'';
    if(!['application/pdf','image/png','image/jpeg'].includes(mime))return reply(415,'TYPE','Only PDF, PNG and JPG are supported.');
    let bytes;try{bytes=await limitedBody(request)}catch{return reply(413,'SIZE','Attachment exceeds the 2 MB limit.');}
    if(!validSignature(bytes,mime))return reply(422,'FILE','Invalid attachment format.');
    try{
      // The existing restricted Neon role already has access to this rate-limit table.
      const sql=getSql(env.DATABASE_URL),bucket='rfq:'+hmac(env.RFQ_UPLOAD_SECRET,grant.reference,'hex');
      const rows=await sql`INSERT INTO enquiry_rate_limits (bucket_key,hits,reset_at) VALUES (${bucket},1,now()+interval '10 minutes') ON CONFLICT (bucket_key) DO UPDATE SET hits=CASE WHEN enquiry_rate_limits.reset_at<=now() THEN 1 ELSE enquiry_rate_limits.hits+1 END,reset_at=CASE WHEN enquiry_rate_limits.reset_at<=now() THEN now()+interval '10 minutes' ELSE enquiry_rate_limits.reset_at END WHERE enquiry_rate_limits.reset_at<=now() OR enquiry_rate_limits.hits<2 RETURNING bucket_key`;
      if(rows.length!==1)return reply(429,'LIMIT','Attachment attempt limit reached.');
      // Trusted scanner must inspect the exact bytes, including PDF active content, and fail closed.
      const digest=sha(bytes);
      const scan=await fetchFn(env.RFQ_SCAN_URL,{method:'POST',headers:{Authorization:'Bearer '+env.RFQ_SCAN_TOKEN,'Content-Type':mime,'X-Content-SHA256':digest},body:bytes,redirect:'error',signal:AbortSignal.timeout(12000)});
      if(!scan.ok)return reply(503,'SCAN','Attachment scan unavailable.');
      const verdict=await scan.json();
      if(verdict?.clean!==true||verdict?.sha256!==digest)return reply(422,'SCAN','Attachment was not cleared by the security scanner.');
      const put=signedPut(env,grant.reference,bytes,mime,new Date(now()));
      const stored=await fetchFn(put.url,{method:'PUT',headers:put.headers,body:bytes,redirect:'error',signal:AbortSignal.timeout(12000)});
      if(stored.status===412)return reply(409,'EXISTS','An attachment already exists for this reference. Contact our team to confirm.');
      if(!stored.ok)return reply(503,'STORE','Attachment could not be confirmed.');
      return reply(201,'SAVED','Attachment received.');
    }catch{return reply(503,'UNAVAILABLE','Attachment could not be confirmed. Please contact our team with the enquiry reference.');}
  };
}
