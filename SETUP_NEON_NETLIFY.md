# Yashica backend — Neon Postgres + Netlify Functions

This is a working **source implementation**, not yet connected to your personal Neon account or deployed to your Netlify site. It adds a public **POST `/api/enquiry`** endpoint. The frontend submits enquiries through this endpoint and stores them in Neon PostgreSQL. No external accounts are needed for customers. There is **no public admin list endpoint** and **no automatic email notifications yet**. Review enquiries inside Neon's SQL Editor (below).

The UI still supports a separate optional **email draft** (which does not submit to Neon). The design, customer section, product sizes, footer, hero cup-drop and customizer are unchanged.

## 1. Create the database

1. Sign in to Neon, create a project (use a region convenient for the business) and a database, for example `yashica`.
2. Open **SQL Editor**, select the correct database/branch, then paste and run **`database/schema.sql`**. It creates `enquiries` and the shared rate-limit table `enquiry_rate_limits`.
3. In **Connection Details**, choose the **pooled** connection string (host usually contains `-pooler`). Save it directly in Netlify secrets. **Do not paste your real database URL into chat, GitHub, screenshots, or a public `.env`**.
4. Strongly recommended: create a separate app database role `yashica_app` in Neon instead of using the project owner. In SQL Editor, using the owner connection, grant the minimum privileges to the role after creating it:

```sql
GRANT USAGE ON SCHEMA public TO yashica_app;
GRANT INSERT (id,name,email,company,message,adult,consent,source) ON public.enquiries TO yashica_app;
GRANT SELECT (id) ON public.enquiries TO yashica_app;
GRANT SELECT, INSERT, UPDATE ON public.enquiry_rate_limits TO yashica_app;
```

Use the **new restricted role's** pooled connection string in Netlify. Keep an owner connection only for administration and migrations. If you use another role name, adjust the grants. Do not create a default password in a committed SQL file.

## 2. Create Cloudflare Turnstile keys

1. In Cloudflare, create a free **Turnstile widget** for your site's real hostname (for example `your-site.netlify.app` and any verified custom domain). Use `enquiry` as the widget's action.
2. Copy the **public site key** (safe to expose in a built frontend) and the **private secret** (must remain server-side).
3. Use different widgets for testing/preview and production where possible. Cloudflare requires server-side verification; this backend does it, checking `success`, `action=enquiry` and the exact request hostname. A site key alone is not sufficient protection. For **local loopback development only**, the backend also supports Cloudflare’s published dummy site/secret pair (`1x00000000000000000000AA` / `1x0000000000000000000000000000000AA`); these are never accepted when deployed on a non-loopback hostname. Never configure test credentials on production.

## 3. Add the Netlify environment variables

In Netlify, open your site's **Project configuration → Environment variables**. Add:

| Variable | Where used | What goes there |
|---|---|---|
| `DATABASE_URL` | **Functions** | Neon pooled connection string for the *restricted app role*. |
| `TURNSTILE_SECRET_KEY` | **Functions** | Private Turnstile secret. Never use `VITE_` prefix. |
| `RATE_LIMIT_SECRET` | **Functions** | Random secret for HMAC hashing of rate-limit identifiers. |
| `VITE_TURNSTILE_SITE_KEY` | **Builds** | Public Turnstile site key. This one is not a secret. |
| `SITE_ORIGINS` | Functions (optional) | Comma-separated exact allowed origins, e.g. `https://yashica.netlify.app,https://yashicapapercups.com`. Leave unset for same-origin checks only. |

Generate a new rate-limit key **on your own computer** with PowerShell (Node 22):

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Copy the output *directly* into Netlify's environment variable settings. Never share it. Ensure runtime secrets have Functions scope and the Vite public key has Builds scope. **Do not put credentials in `netlify.toml`**. Publish a new deploy after changing environment variables. For preview domains, configure the corresponding hostname on Cloudflare and include the exact preview origin if using `SITE_ORIGINS`.

## 4. Deploy the full project to Netlify

From the extracted `Yashica_Website` folder, where `package.json` is located:

```powershell
npm ci
npm run build
npm test
npm audit --audit-level=high
```

A successful build produces `netlify-dist/` for static assets. Netlify uses `netlify.toml` and automatically bundles code from `netlify/functions/` as a serverless backend. **Do not deploy `netlify-dist/` with manual drag-and-drop expecting functions**: deploy from GitHub or via `netlify deploy --build --prod` so that the backend Functions are included.

GitHub-connected deployment: commit and push the entire project (except ignored `.env`, build outputs and `node_modules`). In Netlify, set build command to `npm run build`, publish directory to `netlify-dist`, functions directory to `netlify/functions`. `netlify.toml` already sets all three. No separate Express server or VPS is required. Netlify compiles the function during deployment.

**Local backend testing:** ordinary `npm run dev` launches only Vite, *not* a running Netlify Function. Install the Netlify CLI, link the site, and use:

```powershell
npm install -g netlify-cli
netlify login
netlify link
netlify dev
```

The Netlify CLI should load your site's environment variables in a local dev session. Keep the local URL on loopback; do not expose your machine to the internet. Alternatively test after deploying a private preview environment. Without the Turnstile public site key, the website deliberately disables online submissions and keeps email-draft mode available.

## 5. Test the production form carefully

1. Open your actual Netlify URL, click **Enquire Now**, fill the form with *test* contact details, tick both declarations, complete Turnstile and submit once.
2. Confirm it says **Enquiry received successfully** and provides a reference UUID. If it says "could not be saved", **do not assume an entry exists**.
3. In Neon's SQL Editor, run this **read-only** check:

```sql
SELECT id, name, company, email, status, created_at
FROM public.enquiries
ORDER BY created_at DESC
LIMIT 20;
```

4. Check that the test entry is present. Confirm missing consent is rejected and excessive requests receive 429. Avoid load testing real production or real customers.
5. After testing, remove your own test entries manually if appropriate, using a privileged owner role. Do not use public request endpoints to delete data.

A `GET /api/enquiry` must return HTTP **405**. Visitors cannot list enquiries. Secrets never ship to the browser. `SITE_ORIGINS` (if set) and same-origin requests are exact checked. The database implements **5 requests per client IP per 30 minutes** and **3 verified enquiries per email per hour** using shared, atomic PostgreSQL updates. Client IP identifiers are HMAC-hashed rather than saved as plaintext. Netlify's trusted `x-nf-client-connection-ip` header is used; if it isn't available, requests share a conservative `unknown` bucket. Confirm this header behaves as expected in your Netlify environment.

## 6. Maintenance and limits

- Neon's **SQL Editor** acts as the enquiry inbox for now. No password-protected admin dashboard, email notification, file upload, payments, or order-management API is included. Add these only after separate design and authorization work.
- The API never returns private data or raw database errors. Monitor Netlify Function errors and Neon dashboard metrics. Add billing alerts, MFA and backups (and test restores).
- `enquiry_rate_limits` needs periodic clean-up. `database/schema.sql` contains an **optional** SQL cleanup command for buckets older than two days; schedule it under a trusted owner role. Do not grant blanket deletion access to the public function role.
- **Choose a retention period** with the company for stored enquiries and implement a documented deletion process. The provided privacy notice flags that this policy is not yet finalized.
- The website does not email a notification when a new enquiry arrives. Until you add a transactional email provider and notifications, check Neon manually.
- Never log raw form text, full database URLs or Turnstile secrets. If any secret is leaked, rotate it at the provider and redeploy.
- Security tests exercise the handler with mocks. They are **not** proof that your live Neon/Netlify/Cloudflare settings work. Test the full deployed workflow before accepting real requests.
