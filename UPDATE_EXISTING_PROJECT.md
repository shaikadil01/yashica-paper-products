# Latest update: shared site layout

See `SHARED_LAYOUT_UPDATE.md` first for the current ZIP. The earlier B2B patch instructions below are historical and that patch does not include this layout correction.

# Update the existing Yashica Paper Products project

This is the existing V1 (package version 1.0.0) with the requested B2B features integrated. It is not a second website. The original database schema, package lock, Netlify deployment configuration and /api/enquiry handler are unchanged. The original ZIP is the base: the subsequent local privacy and logging changes reported by the developer were not supplied. Do not overwrite their approved retention wording or other local security updates.

## Previous B2B patch (historical; not included in this layout update)
1. Back up the working project and confirm `git status` is clean. Commit any approved outstanding changes first. Run `git switch -c yashica-client-update` in the existing Git checkout.
2. Download the separate `Yashica_Existing_Project_Update.patch` file. Run `git apply --3way --index "C:\path\to\Yashica_Existing_Project_Update.patch"` (replace with the actual path). This uses the original Git blob IDs when available. If there are conflicts, STOP: resolve by keeping both the approved current changes and the new features. In particular preserve approved retention wording in `src/main.jsx` and `public/privacy.html`, and existing security logging in `netlify/functions/enquiry.mjs`. If the patch cannot be applied, use the manual copy method below. Never force or discard current changes to resolve a conflict.
3. Review `git diff --cached` and `git status`. Ensure there are no conflict markers and no credentials.
4. Run `npm ci`, `npm run build`, `npm test`, `npm audit`. Preview using `npm run dev` (frontend only) and test the backend in your existing appropriate staging setup with separate test data. Do not enable attachments until configured and tested.
5. After reviewing business content, privacy wording, tests and preview, commit the changes and merge into your existing main branch. Push main to the existing origin. Netlify continuous deployment rebuilds the same site. No new GitHub repository, Netlify project, Neon project, schema migration or Turnstile widget is needed for the text RFQ.

## Alternative: full source ZIP copy
Extract the full ZIP separately. Compare and copy the contents into the existing project folder; do not replace the folder itself, .git, .env or other local configuration. The ZIP intentionally excludes node_modules, compiled output, credentials and raw private documents. Review and merge `src/main.jsx`, `public/privacy.html`, `public/terms.html` and `netlify/functions/enquiry.mjs` carefully, as your local version may differ. Check all other existing modified files as well. Use the same build/test/audit and Git workflow above. For the shared-layout update, follow SHARED_LAYOUT_UPDATE.md and merge approved local edits before copying files.

## Existing variables (keep the same values)
- VITE_TURNSTILE_SITE_KEY, TURNSTILE_SECRET_KEY, DATABASE_URL, RATE_LIMIT_SECRET, SITE_ORIGINS.
- Optional online upload feature stays disabled when flags are absent or false. New storage and scanning settings are only needed to enable online attachments; email attachments are the fallback. See B2B_HANDOFF.md for requirements and limitations.
- The privacy notice in this archive still needs your actual approved retention wording. Do not treat the older draft as final or infer the approved retention period. Confirm client content and current certificate status before publishing.

## Verification limitations
The full source is provided, not a compiled bundle. Source/backend tests can be run separately; fresh Vite build and complete output-dependent tests must be run on your machine. Existing deployment and manual checks were not independently verified. New features require a renewed security review. No live infrastructure was modified.
