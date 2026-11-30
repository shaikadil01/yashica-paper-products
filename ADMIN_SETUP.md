# Yashica Paper Products — private quotation workspace

This is an additive update to the exact RAR you supplied. The public React site, hero/cup images, certificates, existing enquiry API, Netlify project and existing Neon table are retained. The admin dashboard lives at `/admin` on Netlify; the static Vite development server cannot execute its server-side function. It remains disabled until configured. No default user/password, public signup, email password reset, export, customer deletion, payment, or attachment-download endpoints are added. One authorized owner manages all Yashica enquiries. The existing database's statuses are preserved: New → Contacted → Quoted → Closed (changes can also be corrected). Dates display in IST. No fake/sample records appear in production.

## 1. Preserve your existing project

Back up the working folder, including its hidden `.git` directory and any local environment configuration. Extract this ZIP into the EXISTING project directory and merge/replace files. Do not delete `.git` or `.env`. This ZIP intentionally excludes Git history, dependencies, credentials and built output. It includes source only. `AUDIT.md` is local-only and ignored by Git.

Run `npm ci`, `npm run build`, `npm test`, and `npm audit`. The development environment could not download native dependencies, so the supplied previous production bundle plus newly generated public pages was used as a fixture for local regression/packaging tests. Run a fresh Vite build on your own PC before deployment. The fresh build needs Node 22+ compatible with the locked Vite version; Netlify's existing Node 22 config is retained.

## 2. Neon: additive migration and least-privilege runtime role

Use the same existing Neon project/database. First use a separate staging branch and test data, and check that backup/restore works. Do not use the database owner's connection string for the admin function. Do not repurpose `DATABASE_URL`, which belongs to the existing enquiry function.

Connect to the existing database as its owner through PostgreSQL `psql` (use the host, database and owner user from Neon Connect, with TLS and the interactive password prompt). For example, in PowerShell:

```powershell
$env:PGSSLMODE = 'require'
psql -h YOUR_NEON_HOST -U YOUR_EXISTING_OWNER_ROLE -d neondb -W
```

Use the real database name if different. In psql, create a new independent role (SQL-created roles avoid the potentially elevated memberships that console-created roles can have):

```sql
CREATE ROLE yashica_admin_app LOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
```

Then in psql use `\password yashica_admin_app` to set a strong random password from your password manager without putting it into SQL history. This is a separate DATABASE password, not the dashboard password. If the role already exists, stop and inspect it; don't silently reuse an elevated role. Neon may restrict certain role attributes; the migration guard checks the resulting role and fails if it is privileged. Do not bypass the guard.

Run the entire `database/admin-migration.sql` in the Neon SQL Editor as owner on the intended branch. It is transactional and additive: four tables, two indexes, restricted grants, and checks against overprivileged access. It assumes the existing public runtime role is `yashica_app` as documented in your original setup; if your actual role has a different name, adapt only the role references after verifying the current grants. No customer records are rewritten. The admin role can read selected enquiry columns and update only the status, not create/delete enquiries or edit names/messages. The public role cannot read admin tables or customer email/message. Validate these permissions in staging using both real runtime roles; the migration has not been executed against your database here.

Construct a pooled Neon connection string for the new role in the same database, using the host from your existing Neon Connect dialog and the new database password (URL-encode special characters). Keep `sslmode=require` or `verify-full`. The username must be exactly `yashica_admin_app`. Never paste the connection string into chat or Git.

## 3. Generate dashboard credentials privately

Run from your project root, in a private terminal:

```powershell
node scripts/setup-admin.mjs
```

The script generates a random 32-character dashboard password, a salted scrypt hash, and a 160-bit TOTP authenticator setup key. Save the password and TOTP recovery key securely in a password manager; don't share screenshots or terminal output. The raw password is used only at login; it never goes into Netlify. Add the TOTP setup key manually to Google Authenticator, Microsoft Authenticator, or another compatible app: time-based, SHA-1, six digits, 30 seconds. Name it `Yashica Admin`. The generated key is also a server secret. Keep the second factor separate from the password where possible.

## 4. Netlify Functions-only variables

Keep all the old environment variables as they are. Add these five variables in the existing Netlify project under environment variables, scoped to Functions and the intended deploy context. Do not prefix them with `VITE_` or commit their values.

| Variable | Value |
|---|---|
| `ADMIN_ENABLED` | `false` initially; `true` only after migration and credential setup |
| `ADMIN_DATABASE_URL` | New restricted-role Neon connection string |
| `ADMIN_ORIGINS` | Exact HTTPS origin(s), comma separated, no trailing slash; e.g. `https://yashica-paper-products.netlify.app` if still your actual domain. Add your exact custom HTTPS domain if needed. Do not use `*`. |
| `ADMIN_PASSWORD_HASH` | Generated `scrypt$...` value, copied literally |
| `ADMIN_TOTP_SECRET` | Generated 32-character Base32 key |

Use separate staging credentials/database/origin. The endpoint refuses HTTP, unconfigured domains, default/invalid credential shapes and the existing public DSN. If you see 503, review scope, branch, role, connection string, exact host and activation flag; do not relax authentication. The Netlify Functions route is `/admin` (including `/admin/`) and `/api/admin`. The static Worker does not provide admin access by design. Enable the dashboard after staging tests, redeploy, and use `https://YOUR-ACTUAL-DOMAIN/admin`.

## 5. Verify in staging first

- Visit `/admin` without a session: only the login screen appears. `/api/admin` must reject unauthenticated or cross-origin requests. `/admin` has `no-store`, `noindex`, strict CSP and anti-framing headers. Check actual response headers in your browser's Network panel; deployment configuration can differ.
- Log in with the generated password and current six-digit code. Open an existing TEST enquiry. Search/filter, paginate, and update status. Confirm the exact row changed in Neon and `admin_events` has a status change with the old/new status, reference and timestamp (no customer contact data). Check the original public enquiry form still works with its own role and Turnstile.
- Try a wrong password and wrong code, reuse the same authenticator code, and check that login attempts are throttled. Wait for the next code after a successful login. Only test on staging. The shared account rate limit can temporarily lock out the sole owner; wait for the window to reset rather than disabling security.
- Sign out and check that the old session no longer works. Sessions have an absolute 60-minute expiry, no browser credential storage, and a host-only Secure/HttpOnly/SameSite=Strict cookie. Rotate either credential and redeploy to invalidate existing sessions after propagation. Verify the UI clears data at expiry and when navigating away. Test on a phone and desktop.
- Check the new role cannot delete enquiries, insert enquiries or change message/name, and the public runtime role cannot read customer contact data or admin sessions. No live production customer records should be used for test writes.
- Inspect Netlify logs and alerts. Login events, rate limits and status changes are structured without secrets or customer details. Restrict dashboard and infrastructure access, enable MFA on GitHub, Neon and Netlify, configure budget and uptime alerts.

## 6. Commit only approved source changes

```powershell
npm run build
npm test
npm audit
git status
git add .
git --no-pager diff --cached --stat
# Check the full staged filenames and content. Never stage real .env or credentials.
git commit -m "Add secure quotation administration dashboard"
git push origin main
```

The existing Netlify deploy pipeline should use the same repo. Never use a force push. Confirm the existing eight public certificates have client approval for personal information before publishing or republishing them.

## 7. Ongoing operations and recovery

No database connection strings or password material are included in the ZIP. To rotate the admin password/TOTP, generate a new set, update Functions secrets, redeploy, and confirm old sessions are rejected. In case of a leak, disable `ADMIN_ENABLED`, rotate the affected credential and any exposed DB role password, redeploy, inspect logs and billing, and notify affected people if needed. An owner can immediately revoke sessions in Neon with `DELETE FROM public.admin_sessions;` when authorized; this deletes sessions, not enquiries. Do not run this on live unless intentionally revoking access.

Schedule owner-only deletion of expired sessions and rate buckets using the commented maintenance SQL in the migration; agree retention of enquiries/audit records with the client. Handle verified customer deletion requests through an authorized owner, including related R2 artwork and connected email/tools if enabled. The dashboard deliberately has no destructive customer-delete action or attachment-download endpoint. Do not treat client-side hiding or robots directives as access controls. Use a managed identity provider if multiple staff accounts, recovery workflows or organization-wide access policies become necessary. Keep the audit report out of Git and public folders; remove it once issues are resolved.

See `AUDIT.md` for the supplied PDF's 67 automated/code items and 18 human items, including what is not yet verified. This is not a professional penetration test.
