import {neon} from '@neondatabase/serverless';
import {createAdminHandler} from './lib/admin-handler.mjs';
import {adminStore} from './lib/admin-store.mjs';
const handle=createAdminHandler({getEnv:()=>process.env,getStore:dsn=>adminStore(neon(dsn,{fetchOptions:{signal:AbortSignal.timeout(12000)}})),log:entry=>console.info(JSON.stringify(entry))});
export default (request,context)=>handle(request,context);
export const config={path:['/admin','/admin/','/api/admin'],rateLimit:{windowLimit:100,windowSize:60,aggregateBy:['ip']}};
