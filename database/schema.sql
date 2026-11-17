-- Run once in the Neon SQL Editor as the database owner. Never commit a DB password.
-- No public SELECT/UPDATE/DELETE API is exposed by this project.
CREATE TABLE IF NOT EXISTS public.enquiries (
  id uuid PRIMARY KEY,
  name varchar(80) NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 80),
  email varchar(160) NOT NULL CHECK (email LIKE '%@%'),
  company varchar(100) NOT NULL DEFAULT '',
  message varchar(800) NOT NULL CHECK (char_length(trim(message)) BETWEEN 10 AND 800),
  adult boolean NOT NULL CHECK (adult IS TRUE),
  consent boolean NOT NULL CHECK (consent IS TRUE),
  source varchar(20) NOT NULL DEFAULT 'website' CHECK (source = 'website'),
  status varchar(20) NOT NULL DEFAULT 'new' CHECK (status IN ('new','contacted','quoted','closed')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS enquiries_created_idx ON public.enquiries (created_at DESC);
CREATE TABLE IF NOT EXISTS public.enquiry_rate_limits (
  bucket_key varchar(80) PRIMARY KEY,
  hits integer NOT NULL CHECK (hits >= 0),
  reset_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS enquiry_limits_expiry_idx ON public.enquiry_rate_limits (reset_at);
-- Optional maintenance (run regularly under a privileged role):
-- DELETE FROM public.enquiry_rate_limits WHERE reset_at < now() - interval '2 days';
-- Retention period for personal enquiries must be agreed with the business before deleting them.
