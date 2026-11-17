import {neon} from '@neondatabase/serverless';
import {createEnquiryHandler} from './lib/enquiry-handler.mjs';

// This code runs only inside Netlify Functions, never in the browser bundle.
// Neon credentials must be configured as a Functions-scoped environment variable.
const handle = createEnquiryHandler({
  getEnv: () => process.env,
  getSql: (connectionString) => neon(connectionString),
  fetchFn: (...args) => fetch(...args)
});
export default (request) => handle(request);
// Platform-level abuse threshold *in addition* to atomic Neon per-IP/email buckets.
// Netlify's code-based rate limits are supported without paid Redis instances.
export const config = {
  path: '/api/enquiry',
  rateLimit: {windowLimit: 30, windowSize: 60, aggregateBy: ['ip']}
};
