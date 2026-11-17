// Optional owner-run smoke check; credentials never belong in the browser.
import {neon} from '@neondatabase/serverless';
const connectionString=process.env.DATABASE_URL;
if (!connectionString || !/^postgres(?:ql)?:\/\//i.test(connectionString)) {
  console.error('DATABASE_URL is missing. Set it privately in your shell or Netlify.');
  process.exitCode=1;
} else {
  try {
    const sql=neon(connectionString);
    const rows=await sql`SELECT to_regclass('public.enquiries')::text AS enquiries, to_regclass('public.enquiry_rate_limits')::text AS limits`;
    if (rows.length!==1 || !rows[0].enquiries || !rows[0].limits) throw new Error('Missing tables');
    console.log('Neon connection verified. Required enquiry and rate-limit tables exist.');
  } catch {
    console.error('Neon check failed. Confirm the pooled URL, database role, SSL and schema.sql.');
    process.exitCode=1;
  }
}
