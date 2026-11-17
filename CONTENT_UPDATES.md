# Yashica website — November 2026 visual and content refinements

## Design

- Restored the original deep teal / evergreen / cream / lime palette instead of the black footer and saturated all-green studio.
- Footer's oversized `YASHICA / PAPER PRODUCTS` background wordmark is now a centre-aligned block in normal document flow (no absolute left offset). The rest of the four-column footer and contact links remain.
- Cup customizer remains functional but has smaller colour swatches, concise information, a compact speed slider and one Play/Pause button. It retains the Generate Sample enquiry workflow.
- Added a full **About Us** section with the real exterior photograph from the supplied portfolio. Added navigation links in both desktop and mobile menus.
- Added a clean **Our Customers** grid of ten clients named in the supplied September 2024 company profile.

## Customers from the supplied 2024 company profile

The company profile (pages 3–4) lists:

1. ABB India Limited
2. Coffee Day Global Limited
3. Tata Electronics Systems Solutions Pvt Ltd
4. Mercedes-Benz
5. Truevalue Marketing Pvt. Ltd.
6. Infinite Computer Solutions (India) Pvt Ltd
7. Tirumala Tirupati Devasthanams (TTD)
8. Club Cabana Recreations Pvt. Ltd.
9. Jindal Naturecure Institute and Aluminum Ltd. (wording in original profile is ambiguous; confirm exact legal entity)
10. Himalaya Wellness Company

The supplied cups/factory/logo PDF also shows printed sample cups bearing Coffee Day and Himalaya branding, among many other example cup prints. **It does not establish that every pictured brand is a current customer.** Only the ten profile-listed organisations are shown in the customer grid.

**Logo-use note:** Brand tiles contain custom typography and simple logo-style marks for a tidy layout. They are **not official logo asset files**. Replace them with customer-approved, authentic logo SVG/PNG files if the site must display exact official corporate logos. Confirm permission to display client names/logos and confirm whether these are current customers before publication; the 2024 profile does not establish present-day contractual relationships.

## Facts left unchanged

- Established: December 2010.
- Proprietor: Malipeddi Raveendra Reddy (2024 profile).
- Factory details: 10 fully automatic machines, 21 employees and 3,200 sq ft factory area in 2024 profile; not stated as independently current.
- Cup sizes and GSM remain exactly as in the existing profile-checked catalogue. The 200 ml plain / 210 ml branded distinction is intentional.
- FSSAI and importer-exporter validity dates in the 2024 profile expired in 2025; do not market them as current without newer documentation.
- Customizer preview is illustrative, not a guaranteed physical sample.

## Functional and security scope

All existing enquiry, cup-drop hero, product modal, customizer rotation, legal pages, Netlify security headers and static security scripts have been preserved. A production `npm ci && npm run build && npm test` is still required before deploying, and the final live site should be visually checked on desktop and mobile.
