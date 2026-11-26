import {neon} from '@neondatabase/serverless';
import {createEnquiryHandler} from './lib/enquiry-handler.mjs';
import {issueUpload} from './lib/rfq-attachments.mjs';

// This code runs only inside Netlify Functions, never in the browser bundle.
// Neon credentials must be configured as a Functions-scoped environment variable.
const handle = createEnquiryHandler({
  getEnv: () => process.env,
  getSql: (connectionString) => neon(connectionString),
  fetchFn: (...args) => fetch(...args)
});
export default async request => {
  const response=await handle(request);
  if(response.status>=400){
    const allowed=new Set(['ORIGIN','METHOD_NOT_ALLOWED','CONTENT_TYPE','BAD_REQUEST','VALIDATION','BOT_CHECK','RATE_LIMIT','CONFIG','SERVICE_UNAVAILABLE']);
    let event='REQUEST_FAILED';try{const data=await response.clone().json();if(allowed.has(data.code))event=data.code}catch{}
    const entry=JSON.stringify({type:'security_event',event,status:response.status,timestamp:new Date().toISOString()});
    if(response.status>=500)console.error(entry);else console.warn(entry);
  }
  if(response.status===201){
    const data=await response.clone().json();
    const uploadGrant=issueUpload(data.reference,new URL(request.url).origin,process.env);
    if(uploadGrant)return new Response(JSON.stringify({...data,uploadGrant}),{status:201,headers:response.headers});
  }
  return response;
};
// Platform-level abuse threshold *in addition* to atomic Neon per-IP/email buckets.
// Netlify's code-based rate limits are supported without paid Redis instances.
export const config = {
  path: '/api/enquiry',
  rateLimit: {windowLimit: 30, windowSize: 60, aggregateBy: ['ip']}
};
