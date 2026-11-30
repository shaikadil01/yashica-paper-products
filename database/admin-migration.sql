-- Additive migration. Run in Neon SQL Editor as database owner, AFTER creating
-- a separate login role named yashica_admin_app (not the owner / public app role).
-- Existing enquiry data and grants are preserved. No destructive operations.
BEGIN;
-- Fail instead of granting private data to a privileged or inherited role.
DO $guard$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='yashica_admin_app' AND rolcanlogin AND NOT rolsuper AND NOT rolcreaterole AND NOT rolcreatedb AND NOT rolbypassrls AND NOT rolinherit) THEN
    RAISE EXCEPTION 'Create an independent NOINHERIT least-privilege yashica_admin_app login first';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_auth_members m JOIN pg_roles r ON m.member=r.oid WHERE r.rolname='yashica_admin_app') THEN
    RAISE EXCEPTION 'Admin app role must not be a member of another database role';
  END IF;
END $guard$;

CREATE TABLE IF NOT EXISTS public.admin_sessions (
  token_hash text PRIMARY KEY CHECK (token_hash ~ '^[a-f0-9]{64}$'),
  credential_epoch text NOT NULL CHECK (credential_epoch ~ '^[a-f0-9]{64}$'),
  principal text NOT NULL CHECK (principal='owner'),
  origin text NOT NULL CHECK (length(origin)<=255),
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS admin_sessions_expiry_idx ON public.admin_sessions(expires_at);
CREATE TABLE IF NOT EXISTS public.admin_totp_state (
  credential_epoch text PRIMARY KEY CHECK (credential_epoch ~ '^[a-f0-9]{64}$'),
  last_step bigint NOT NULL CHECK(last_step>=0)
);
CREATE TABLE IF NOT EXISTS public.admin_rate_limits (
  bucket_key text PRIMARY KEY CHECK(length(bucket_key)<=100),
  hits integer NOT NULL CHECK(hits>=0),
  reset_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS admin_limits_expiry_idx ON public.admin_rate_limits(reset_at);
CREATE TABLE IF NOT EXISTS public.admin_events (
  event_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  event text NOT NULL CHECK(event='status_changed'),
  record_id uuid NOT NULL,
  previous_status text NOT NULL CHECK(previous_status IN ('new','contacted','quoted','closed')),
  next_status text NOT NULL CHECK(next_status IN ('new','contacted','quoted','closed')),
  occurred_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.admin_sessions,public.admin_totp_state,public.admin_rate_limits,public.admin_events FROM PUBLIC;
REVOKE ALL ON public.admin_sessions,public.admin_totp_state,public.admin_rate_limits,public.admin_events FROM yashica_app;
-- Ensure the admin role has no broad table grants. It must be a new independent login role.
GRANT USAGE ON SCHEMA public TO yashica_admin_app;
REVOKE ALL ON public.enquiries,public.admin_sessions,public.admin_totp_state,public.admin_rate_limits,public.admin_events FROM yashica_admin_app;
GRANT SELECT (id,name,email,company,message,status,created_at), UPDATE (status) ON public.enquiries TO yashica_admin_app;
GRANT SELECT, INSERT, DELETE ON public.admin_sessions TO yashica_admin_app;
GRANT SELECT, INSERT, UPDATE ON public.admin_totp_state,public.admin_rate_limits TO yashica_admin_app;
GRANT INSERT (event,record_id,previous_status,next_status), SELECT (record_id) ON public.admin_events TO yashica_admin_app;
-- The runtime role must not be able to delete enquiries, insert records, or edit customer data.
DO $guard$
BEGIN
  IF has_table_privilege('yashica_admin_app','public.enquiries','DELETE') OR has_table_privilege('yashica_admin_app','public.enquiries','INSERT') OR has_table_privilege('yashica_admin_app','public.enquiries','UPDATE') OR has_column_privilege('yashica_admin_app','public.enquiries','message','UPDATE') OR has_column_privilege('yashica_app','public.enquiries','email','SELECT') OR has_column_privilege('yashica_app','public.enquiries','message','SELECT') THEN
    RAISE EXCEPTION 'Unexpected broad enquiry privileges; inspect existing grants before proceeding';
  END IF;
END $guard$;
COMMIT;
-- Owner-only maintenance: schedule with an approved policy. Do not grant these cleanup rights to the public app.
-- DELETE FROM public.admin_sessions WHERE expires_at < now();
-- DELETE FROM public.admin_rate_limits WHERE reset_at < now() - interval '2 days';
-- Retain the current credential_epoch in admin_totp_state to prevent OTP replay.
-- Admin events: retention/deletion policy must be agreed with the business.
