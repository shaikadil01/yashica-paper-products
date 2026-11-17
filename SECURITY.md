# Yashica security implementation and outstanding live settings

## Implemented in source

- **Server-only Neon connectivity**: queries use `@neondatabase/serverless` via Netlify Functions. The connection string comes exclusively from server-side `DATABASE_URL`. It is never placed in browser source, Vite environment variables, Netlify static output, or log messages.
- **Parameterized SQL**: tagged templates bind inputs in the database driver; no user-provided SQL fragments. Database schema adds field-length, consent and data-type constraints.
- **Validation on both sides**: max 6 KB JSON body, strict allowed keys, exact types and lengths, email control-character rejection, required adult self-declaration and explicit privacy consent. No payment details or uploads are collected.
- **Form abuse protections**: Cloudflare Turnstile challenge is *verified on the server*, action and hostname bound to the actual request. Honeypot field; platform-level edge limit; atomic shared Neon rate limits (5/IP per 30min, 3/email per hour); HMAC of IP/email bucket keys. The client IP source is Netlify's platform-set `x-nf-client-connection-ip` header, never the first untrusted `X-Forwarded-For`. When this trusted header is absent, the limiter uses a conservative shared `unknown` bucket; verify platform behavior.
- **Same-origin checks**: exact HTTP Origin validation, optional production `SITE_ORIGINS` allowlist, JSON-only POST, no wildcard CORS, no credentials sent. Form responses never expose database errors, credentials, full personal data, or internal paths. Failure produces a clear error; no false “sent” confirmation.
- **No public data access**: endpoint does not implement GET/DELETE/PUT or public admin access. Owner uses private Neon SQL Editor for enquiries, corrections and deletion; public app cannot list stored data.
- **Existing static hardening**: source/assets allowlist in Sites Worker, separate Netlify `netlify-dist` output, strict CSP (explicit exception for Cloudflare widget), headers (`nosniff`, anti-frame, HSTS, referrer/permissions policies), real custom 404, explicit lockfile and protected `.env` files. Internal worker is not published to Netlify.
- **No credentials in Git**: `.env*` and private audit reports are excluded. Lockfile includes a pinned Neon driver.
- **Privacy and terms**: reflect the fact that the new online form stores submitted data in Neon and uses Cloudflare Turnstile. Optional email draft is not stored automatically.

## Not applicable to this website

No user account/sign-in, authentication token, payment provider, webhook, AI system, mobile app, file upload, or private user data read APIs exist. Relevant checks from these areas should be marked **NOT APPLICABLE**, not “fixed.”

## Still needs owner / live verification

1. Create the Neon database and tables with `database/schema.sql`; use a restricted DB role for the function. **Verify the actual INSERT from the live Netlify site**.
2. Add Netlify environment variables and Cloudflare allowed hostnames (including any custom domain). Use distinct preview/live settings where possible. Re-deploy after setting secrets.
3. Review business privacy terms, decide on retention and a deletion process, and monitor the security contact inbox. Confirm whether age self-declaration is appropriate (it is not proof of age).
4. Enable MFA on Neon, Netlify, Cloudflare and GitHub; check backup/restore, spending alerts, error alerts and uptime monitoring.
5. Verify published static CSP, cookies, 404 behavior, missing files and form responses on desktop and mobile. Test failures/non-delivery carefully; no live destructive/load tests.
6. Run `npm ci`, `npm run build`, `npm test`, `npm audit --audit-level=high` in a networked environment. Review deployed function bundle and installed version audit. Git history and prior key exposure are not verifiable from a ZIP.

**No code audit establishes 100% security.** This is a code-focused pass; hosting settings, live policy and external services need to be verified on the deployed website.
