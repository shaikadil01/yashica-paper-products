import {neon} from '@neondatabase/serverless';
import {createEnquiryHandler} from './lib/enquiry-handler.mjs';

// This code runs only inside Netlify Functions, never in the browser bundle.
// Neon credentials must be configured as a Functions-scoped environment variable.
const handle = createEnquiryHandler({
  getEnv: () => process.env,
  getSql: (connectionString) => neon(connectionString),
  fetchFn: (...args) => fetch(...args)
});
const securityEvents = new Set([
  'ORIGIN',
  'METHOD_NOT_ALLOWED',
  'CONTENT_TYPE',
  'BAD_REQUEST',
  'VALIDATION',
  'BOT_CHECK',
  'RATE_LIMIT',
  'CONFIG',
  'SERVICE_UNAVAILABLE'
]);

export default async function (request) {
  const response = await handle(request);

  if (response.status >= 400) {
    let event = 'REQUEST_FAILED';

    try {
      const body = await response.clone().json();

      if (securityEvents.has(body.code)) {
        event = body.code;
      }
    } catch {
      // Never log raw response content.
    }

    const entry = JSON.stringify({
      type: 'security_event',
      event,
      status: response.status,
      timestamp: new Date().toISOString()
    });

    if (response.status >= 500) {
      console.error(entry);
    } else {
      console.warn(entry);
    }
  }

  return response;
}// Platform-level abuse threshold *in addition* to atomic Neon per-IP/email buckets.
// Netlify's code-based rate limits are supported without paid Redis instances.
export const config = {
  path: '/api/enquiry',
  rateLimit: {windowLimit: 30, windowSize: 60, aggregateBy: ['ip']}
};
