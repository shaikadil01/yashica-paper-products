import {neon} from '@neondatabase/serverless';
import {createAttachmentHandler} from './lib/rfq-attachments.mjs';
const handle=createAttachmentHandler({getEnv:()=>process.env,getSql:url=>neon(url)});
export default async request=>{const response=await handle(request);if(response.status>=400)console.warn(JSON.stringify({type:'rfq_attachment_event',status:response.status}));return response;};
export const config={path:'/api/rfq-attachment',rateLimit:{windowLimit:10,windowSize:60,aggregateBy:['ip']}};
