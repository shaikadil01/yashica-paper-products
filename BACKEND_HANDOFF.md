# Backend handoff — Yashica Paper Products

## Exact connectivity (not a placeholder)

React calls `POST /api/enquiry` (`src/Enquiry.jsx`, `fetch('/api/enquiry', ...)`).

Netlify serves that request using `netlify/functions/enquiry.mjs`:

```js
import {neon} from '@neondatabase/serverless';
// ...
getSql: (connectionString) => neon(connectionString),
```

`netlify/functions/lib/enquiry-handler.mjs` then runs parameterized PostgreSQL `INSERT INTO enquiries (...) VALUES (...) RETURNING id` after validating every field, checking shared rate limits in PostgreSQL, and verifying Cloudflare Turnstile. Only a UUID receipt returns to the browser; stored customer records have no public read API.

## Security features in this repository

- Environment-only database connection (no embedded DB credentials), scope to Netlify Functions.
- No raw untrusted SQL, no public admin or list/read route, no leaked SQL errors.
- JSON body limit (6 KB), field allowlist and length/type checks, 18+ and privacy-consent check.
- Cloudflare Turnstile validated on server (hostname/action), hidden honeypot.
- Shared SQL rate limits with HMAC identifiers, plus Netlify's platform rate limit.
- Same-origin POST checks and no wildcard CORS.
- Existing security headers, secure static asset allowlist, no source directories in `netlify-dist`, custom 404 and privacy/terms pages.
- No file uploads, login, payment, AI or SMS features to expose.

## Tests run during handoff

- **37 logic/security tests passed**, using mocked Neon queries and a mock Turnstile verifier plus the uploaded pre-existing compiled static assets for Worker/static packaging tests.
- All 13 UI JS/JSX modules parsed successfully with Babel's parser.
- **A fresh `npm ci` and complete Vite production build were not possible in this environment** because registry.npmjs.org could not resolve. Rebuild using a networked machine. The source-only ZIP deliberately excludes the pre-existing compiled assets to avoid shipping a stale frontend build.
- Live database access and DNS/Netlify/Turnstile configuration were not provided; **no live connection or deployment has been verified**. Configure these in Netlify, then submit a sample enquiry and confirm the Neon row.

## Your next steps

1. Open `SETUP_NEON_NETLIFY.md` and run `database/schema.sql` in the correct Neon project.
2. Set Netlify Functions secrets `DATABASE_URL`, `TURNSTILE_SECRET_KEY`, `RATE_LIMIT_SECRET`, plus Builds public `VITE_TURNSTILE_SITE_KEY`.
3. Deploy the **repository**, rather than manually uploading the static `netlify-dist` folder. Netlify bundles function source separately.
4. Run the production form with test values and confirm the row in Neon SQL Editor.

**Do not publish the site with a claim that it was penetration-tested or that the live database is connected before completing that live test.**
