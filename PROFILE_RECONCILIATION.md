# Yashica Paper Products — source profile reconciliation

**Source:** `Yashica Company Profile 10092024(1).pdf`, nine pages. The company profile itself is dated **01.09.2024** (pages 4 and 9), even though the uploaded filename contains `10092024`. These are **2024 profile statements**, not verification of November 2026 business status.

## Company details used in the website

| Item | Wording/data from company profile | Source |
|---|---|---|
| Business name | YASHICA PAPER PRODUCTS | p. 1 |
| Type | Manufacturer of disposable paper cups | p. 1 |
| Established | December 2010 | p. 1 |
| Proprietor | MALIPEDDI RAVEENDRA REDDY | p. 2 |
| Email | yashicapaperproducts@gmail.com | p. 1 |
| Business mobile | +91 98440 23317 | p. 1 |
| Office phone | +91 88675 99367 | p. 1 |
| Registered GSTIN (in document) | 29AHVPR3177R1ZW | pp. 1–2 |
| Business location | Sy. No. 100/1, No. 3, Bidarahalli, near Samudaya Bhavana, Virgonagar Post, Bengaluru 560049 | p. 1 |
| Team | 21 people | p. 2 |
| Machinery | 10 fully automatic paper cup machines | p. 2 |
| Factory land | 3,200 sq. ft. | p. 2 |
| Godown area | 800 sq. ft. (not displayed as factory floor space) | p. 2 |

## Exact product sizes & paper GSM, from product photo pages 5–9

All listed products use **LDPE-coated paper**. The numbers below are source specifications, not live inventory confirmations.

| Category | Capacity | Paper GSM in source |
|---|---|---|
| Plain | 75 ml | 160–210 GSM |
| Plain | 90 ml | 160–210 GSM |
| Plain | 110 ml **Short** | 160–225 GSM |
| Plain | 110 ml **Long** | 170–230 GSM |
| Plain | 150 ml | 170–230 GSM |
| Plain | 200 ml | 180–230 GSM |
| Plain | 250 ml | 180–230 GSM |
| Plain | 300 ml | 180–230 GSM |
| Plain | 400 ml | 230–280 GSM |
| Branded / printed | 75 ml | 160–210 GSM |
| Branded / printed | 90 ml | 160–210 GSM |
| Branded / printed | 110 ml **Short** | 160–225 GSM |
| Branded / printed | 110 ml **Long** | 170–230 GSM |
| Branded / printed | 150 ml | 170–230 GSM |
| Branded / printed | 210 ml | 180–230 GSM |
| Branded / printed | 250 ml | 180–230 GSM |
| Branded / printed | 300 ml | 180–230 GSM |
| Multicolour | 250 ml | 180–230 GSM |
| Multicolour | 300 ml | 180–230 GSM |
| Ripple | 110 ml | **Outer:** corrugated paper 170 GSM; **Inner:** 180–230 GSM |
| Ripple | 150 ml | same construction |
| Ripple | 210 ml | same construction |
| Ripple | 250 ml | same construction |
| Ripple | 300 ml | same construction |
| Ripple | 330 ml | same construction |

**Specific discrepancies resolved carefully:**

1. The general product range on page 1 omits the later pictured **400 ml plain** and **330 ml ripple** cups; the detailed pages establish these variants. They are included.
2. Page 6 deliberately labels the larger plain cup **200 ml** and its branded counterpart **210 ml**. The site keeps them different, rather than silently normalizing both to 210 ml.
3. Page 1 gives a broad paper weight of **170–240 GSM**, but product pages 5–7 specify weights from **160 to 280 GSM**. The site uses the *per-product* GSM figures in its catalogue and customizer, not the generic summary.
4. The 110 ml plain and branded cups have different **short** and **long** profiles with distinct GSM ranges. The cup designer offers both profiles and changes its approximate silhouette in the illustrative 3D rendering.
5. "Kraft look" was previously offered as though it were a product category. The supplied profile does not list a kraft product. It was removed in favor of the four documented categories.

## Dates / claims **not** promoted as current

- The company profile lists an FSSAI certificate valid only through **16 August 2025** and an Importer-Exporter Code validity of **20 June 2025**. These dates have passed as of November 2026. The site does **not** claim those registrations are currently valid; ask the company for updated documentation before showing certification badges.
- The shops and establishment entry is dated valid until **31 December 2028** in this 2024 document. The site does not use this as evidence of present compliance.
- The source gives production capacity using the unusual numeric formatting `41,5000 cups per day × 25 days = 1,03,75000 per month`. Since the formatting is ambiguous, no daily/monthly production statistic was added.
- The PDF introduces virgin pulp / waste paper as potentially biodegradable, while the actual products are specified as **LDPE-coated paper**. The site does not claim the resulting cups are certified compostable or universally recyclable.
- Customer names in `src/data.js` reflect the **2024 profile**. No assertion is made that all of them remain current customers in 2026.
- The source includes the proprietor's personal residential address and personal details. These were **not** published because they are unnecessary for a public website.

## UI / UX and implementation changes

- Rebuilt the footer in the style of the user-supplied black reference screenshot: oversized white closing headline, rounded enquiry CTA, divider, four informational columns, low-contrast oversized `YASHICA PAPER PRODUCTS` watermark, and bottom legal / directions row.
- The footer uses **only names and phone numbers present in the source**. It does not fabricate extra departments, managers or phone numbers.
- Product cards list exact capacities. Details show a by-size GSM table, short / long 110 ml variants, and original product category distinctions.
- The studio uses four documented categories with only their valid capacities and GSM values; the 3D preview includes a **0.25×–3.00× rotation-speed slider** and Play/Pause, with bounded animation rate. The speed changes immediately without recreating the WebGL renderer.
- The enquiry builder remains an email draft only; the existing security architecture and deployment configuration are unchanged.

## Business verification before public launch

Ask Yashica to confirm current availability, GSM ranges, business phone/email, company address, proprietor approval for public display, current factory/team figures, any updated FSSAI or IEC documents, and whether any photograph is truly of the factory. **These facts cannot be proven current solely from a profile dated 2024.**
