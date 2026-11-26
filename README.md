# Yashica Paper Products — React + secure enquiry backend

**This ZIP contains the actual full-stack source** from the website you uploaded, with a deployed-compatible **Netlify Function** and a **Neon PostgreSQL query**. This is an in-place update of the existing Yashica repository (package version 1.0.0). The animated homepage and customizer remain; B2B pages, RFQ fields, facility photos and a product guide are added. The existing email-draft feature remains as an alternative.

### Live enquiry flow

Visitor fills the enquiry form → React POSTs to `/api/enquiry` → Netlify function validates → IP & email database-backed rate limits → Cloudflare Turnstile server verification → **parameterized INSERT into Neon** → success receipt returned. `src/Enquiry.jsx` calls `fetch('/api/enquiry')`; `netlify/functions/enquiry.mjs` imports the actual Neon driver; `netlify/functions/lib/enquiry-handler.mjs` performs validation and saves the row. `database/schema.sql` contains the two required tables.

There is **no public GET/list/read endpoint**, admin login, AI API or payment feature. Optional private file uploads are disabled unless separately configured and tested. The business reviews enquiries in the Neon SQL Editor (not a public dashboard). No automatic email notification is sent on submission.

**Existing deployment: no database migration or new Netlify project is required.** Keep your current database, Git checkout, environment variables and Netlify settings. Read [`UPDATE_EXISTING_PROJECT.md`](UPDATE_EXISTING_PROJECT.md) first; the original setup guide applies to first-time installations only. Never send or commit credentials.

### Setup & commands (Windows PowerShell)

From the extracted `Yashica_Website` folder:

```powershell
npm ci
npm run build
npm test
npm audit --audit-level=high
```

Use **`netlify dev`** (not just `npm run dev`) to test backend requests on localhost. Netlify hosting must deploy the repository source (Git integration or Netlify CLI build), **not only the `netlify-dist` folder**, because that folder intentionally excludes backend code.

Required Netlify variables: `DATABASE_URL` (Functions secret), `TURNSTILE_SECRET_KEY` (Functions secret), `RATE_LIMIT_SECRET` (Functions secret), `VITE_TURNSTILE_SITE_KEY` (Builds public value). Optional `SITE_ORIGINS` lists production origins exactly. After setting values, redeploy. See setup guide for steps.

`npm run db:check` checks the live Neon connection and expected tables **only when the `DATABASE_URL` environment variable is provided locally**; otherwise it fails safely and prints no secrets. You can alternatively confirm connectivity by submitting one **test** enquiry through the deployed site and checking its row in Neon.

### Files of interest

- `src/Enquiry.jsx`: connected form, Turnstile widget, status messages, optional email draft.
- `netlify/functions/enquiry.mjs`: server-only Netlify endpoint and Neon driver connection.
- `netlify/functions/lib/enquiry-handler.mjs`: validated, limited, bot-checked SQL writes.
- `database/schema.sql`: table creation and database-enforced constraints.
- `scripts/check-neon.mjs`: private owner-run connectivity smoke test.
- `netlify.toml`: static build, Node 22, backend functions deployment.
- `scripts/security.mjs`: security headers/CSP.
- `tests/backend.test.mjs`: backend security cases (mocked Neon + bot verification).

### Important security distinction

The backend code is included and has automated logic tests; this **does not mean your live Neon database is connected**. Production functionality needs the schema, runtime secrets, Turnstile allowed hostnames, and an actual Netlify deployment. Never claim production is verified without a successful live enquiry and a matching Neon database row. Read `SECURITY.md` for limitations, and verify privacy notices and retention with the business.
