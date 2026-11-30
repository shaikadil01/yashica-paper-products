// All interpolated values are bound parameters through Neon's SQL tag.
// The separate yashica_admin_app role can read enquiries and update only status.
export function adminStore(sql) {
  return {
    async consume(key,max,seconds) {
      const rows=await sql`INSERT INTO public.admin_rate_limits(bucket_key,hits,reset_at) VALUES (${key},1,now()+${seconds}::int*interval '1 second') ON CONFLICT (bucket_key) DO UPDATE SET hits=CASE WHEN admin_rate_limits.reset_at<=now() THEN 1 ELSE LEAST(admin_rate_limits.hits+1,${max}::int+1) END, reset_at=CASE WHEN admin_rate_limits.reset_at<=now() THEN EXCLUDED.reset_at ELSE admin_rate_limits.reset_at END RETURNING hits`;
      return Number(rows[0]?.hits)<=max;
    },
    async login(sessionHash,epoch,step,origin) {
      // One transaction/statement: reject replay and create the session only if this TOTP step wins.
      const rows=await sql`WITH accepted AS (INSERT INTO public.admin_totp_state(credential_epoch,last_step) VALUES (${epoch},${step}) ON CONFLICT (credential_epoch) DO UPDATE SET last_step=EXCLUDED.last_step WHERE admin_totp_state.last_step<EXCLUDED.last_step RETURNING credential_epoch) INSERT INTO public.admin_sessions(token_hash,credential_epoch,principal,origin,expires_at) SELECT ${sessionHash},credential_epoch,'owner',${origin},now()+interval '60 minutes' FROM accepted RETURNING token_hash`;
      return rows.length===1;
    },
    async session(hash,epoch,origin) {
      const rows=await sql`SELECT principal, GREATEST(0,floor(extract(epoch FROM (expires_at-now()))*1000))::bigint AS remaining_ms FROM public.admin_sessions WHERE token_hash=${hash} AND credential_epoch=${epoch} AND origin=${origin} AND principal='owner' AND expires_at>now()`;
      return rows.length===1 && rows[0].principal==='owner' ? {remainingMs:Number(rows[0].remaining_ms)} : null;
    },
    async logout(hash,epoch,origin) {
      await sql`DELETE FROM public.admin_sessions WHERE token_hash=${hash} AND credential_epoch=${epoch} AND origin=${origin} AND principal='owner'`;
    },
    async list(status,search,page) {
      // Only the minimal summary columns are exposed here; requirements are fetched on demand.
      const rows=await sql`SELECT id,name,company,status,created_at FROM public.enquiries WHERE (${status}='' OR status=${status}) AND (${search}='' OR strpos(lower(name),lower(${search}))>0 OR strpos(lower(company),lower(${search}))>0 OR strpos(lower(email),lower(${search}))>0 OR strpos(id::text,lower(${search}))>0) ORDER BY created_at DESC,id DESC LIMIT 21 OFFSET ${page*20}`;
      return {items:rows.slice(0,20),hasMore:rows.length>20 && page<499};
    },
    async stats() {
      const rows=await sql`SELECT status,count(*)::int AS count FROM public.enquiries GROUP BY status`;
      const result={new:0,contacted:0,quoted:0,closed:0};
      for(const row of rows) if(Object.hasOwn(result,row.status))result[row.status]=Number(row.count);
      return result;
    },
    async detail(id) {
      const rows=await sql`SELECT id,name,email,company,message,status,created_at FROM public.enquiries WHERE id=${id}::uuid LIMIT 1`;
      return rows[0]??null;
    },
    async update(id,expected,status,hash,epoch,origin) {
      // Optimistic status check, active session recheck, and audit record in one atomic statement.
      const rows=await sql`WITH changed AS (UPDATE public.enquiries SET status=${status} WHERE id=${id}::uuid AND status=${expected} AND EXISTS (SELECT 1 FROM public.admin_sessions WHERE token_hash=${hash} AND credential_epoch=${epoch} AND origin=${origin} AND principal='owner' AND expires_at>now()) RETURNING id,status) INSERT INTO public.admin_events(event,record_id,previous_status,next_status) SELECT 'status_changed',id,${expected},status FROM changed RETURNING record_id`;
      return rows.length===1;
    }
  };
}
