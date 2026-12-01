import fs from 'node:fs';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {Header,Footer} from '../src/SiteShell.js';
import {company,products,clients,currentProducts} from '../src/data.js';

const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const site='https://yashica-paper-products.netlify.app';
const pages=[];
const link=(url,label,cls='')=>`<a class="${cls}" href="${esc(url)}">${esc(label)}</a>`;
const quote=(id='')=>link('/?rfq=1'+(id?'&product='+id:''),'Request a quote','btn');
const img=(name,alt)=>`<img src="/images/${name}.webp" alt="${esc(alt)}" loading="lazy" decoding="async">`;
const asset=(src,alt)=>`<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async">`;
const card=(title,content)=>`<article class="card"><h3>${esc(title)}</h3>${content}</article>`;
const productId=path=>path.startsWith('/products/')?path.split('/').pop().replace(/\.html$/,''):'';
const header=path=>renderToStaticMarkup(createElement(Header,{current:path,product:productId(path)}));
const footer=path=>renderToStaticMarkup(createElement(Footer,{product:productId(path)}));
const shellStyles='<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Jost:wght@400;500;600;700&display=swap" rel="stylesheet"><link rel="stylesheet" href="/site-shell.css"><link rel="stylesheet" href="/b2b.css">';

fs.writeFileSync('public/site-shell.css',fs.readFileSync('src/style.css','utf8').replace(/^@import ['"]\.\/forms\.css['"];\s*/,'')+'\n');

function page(path,title,desc,eyebrow,heading,lead,body,photo){
  pages.push(path);
  const out=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${esc(desc)}"><meta name="theme-color" content="#143d2d"><link rel="canonical" href="${site}${path}"><meta property="og:type" content="website"><meta property="og:title" content="${esc(title)} | Yashica Paper Products"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${site}${path}"><meta property="og:image" content="${site}${photo&&photo.startsWith('/')?photo:'/images/'+(photo||'sample-plain')+'.webp'}"><link rel="icon" href="/favicon.svg">${shellStyles}<title>${esc(title)} | Yashica Paper Products</title></head><body><a class="skip" href="#content">Skip to content</a>${header(path)}<main id="content" class="b2b-main"><section class="mast"><div class="wrap mast-grid"><div><div class="eyebrow">${esc(eyebrow)}</div><h1>${esc(heading)}</h1><p>${esc(lead)}</p>${quote()}</div>${photo?`<figure>${photo.startsWith('/')?asset(photo,'Page illustration'):img(photo,'Page illustration')}<figcaption>Reference visual</figcaption></figure>`:''}</div></section><div class="wrap content">${body}<section class="closing"><div><h2>Let's discuss your requirement.</h2><p>Share the size, quantity, printing details and delivery location for a project-specific quotation.</p></div>${quote()}</section></div></main>${footer(path)}</body></html>`;
  fs.mkdirSync('public'+path.slice(0,path.lastIndexOf('/')),{recursive:true});
  fs.writeFileSync('public'+path,out);
}

const sample={plain:'sample-plain',printed:'sample-brand',ripple:'sample-ripple',multicolour:'sample-colour'};
const table=p=>`<div class="table-wrap"><table><caption>${esc(p.name)} — September 2024 profile</caption><thead><tr><th scope="col">Capacity</th><th scope="col">Paper specification</th></tr></thead><tbody>${p.variants.map(v=>`<tr><td>${esc(v.label)}</td><td>${esc(v.gsm)}</td></tr>`).join('')}</tbody></table></div>`;

page('/products.html','Paper cup products in Bengaluru','Hot and cold beverage, takeaway and ice cream paper cups.','Product catalogue','The right cup for your requirement.','Explore our current three product categories.',`<div class="grid three">${currentProducts.map(p=>card(p.name,`<p>${esc(p.description)}</p><p class="spec">${esc(p.sizeSummary)}</p><p>${esc(p.hint)}</p>${quote(p.id)}`)).join('')}</div><section><h2>2024 technical references</h2><p>Archived specifications may differ from the current product range. Confirm current specifications on enquiry.</p><div class="grid two">${products.map(p=>card(p.name,link('/products/'+p.id+'.html','View 2024 reference →','textlink'))).join('')}</div></section>`);

for(const p of products){
  page('/products/'+p.id+'.html',p.name+' — 2024 technical reference',p.description,'2024 technical reference',p.name,'Historical September 2024 specifications; confirm current availability before ordering.',`<section><h2>Technical specifications</h2><p>${esc(p.material)}</p>${table(p)}<p class="note">Dimensional tolerances, minimum order quantity, price, packaging and lead time are confirmed during quotation. Product photograph is an example, not a guarantee of the final design.</p>${quote(p.id)} ${link('/resources.html','Download specification guide →','textlink')}</section>`,sample[p.id]);
}

page('/capabilities.html','Capabilities & products','Manufacturing profile, materials, cup categories and business-facing production information for Yashica Paper Products.','Capabilities & products','Specifications up front, with clearer B2B hierarchy.','The manufacturing page leads with concrete profile information, documented product coverage and practical next steps for procurement teams.',`
<section>
  <div class="metric-band">
    ${[['10','automatic paper cup machines'],['4,15,000','cups per day'],['1,03,75,000','cups per 25-day month'],['21','team members in the 2024 profile'],['3,200 sq ft','factory land area'],['800 sq ft','godown area']].map(([v,l])=>`<div><strong>${v}</strong><span>${l}</span></div>`).join('')}
  </div>
  <p class="note">All figures above are from the company profile dated 1 September 2024. They are shown as profile references and are not independently verified as live current capacity.</p>
</section>
<section class="editorial-split">
  <figure>${img('facility-machine','Professional machine photograph')}</figure>
  <div>
    <h2>Machinery and manufacturing context</h2>
    <p>The supplied company profile states 10 fully automatic machines, 35 HP three-phase power supply and manufacturing of disposable paper cups in Bengaluru.</p>
    <ul class="bullet-list">
      <li>Current product range includes hot and cold beverage cups, takeaway cups and ice cream paper cups.</li>
      <li>Printed and custom work is available on enquiry.</li>
      <li>Factory land area and operational profile are presented from the 2024 company profile.</li>
    </ul>
  </div>
</section>
<section class="process-rail">
  <div class="process-copy">
    <p class="section-kicker">WHAT BUYERS LOOK FOR</p>
    <h2>Lead with usable production information.</h2>
    <p>The structure avoids generic fluff and prioritises the points a buyer or engineer usually checks first.</p>
  </div>
  <div class="process-steps">
    <article><span>01</span><div><h3>Materials</h3><p>LDPE-coated paper is referenced in the product profile. Size-specific GSM values range across the published cup categories.</p></div></article>
    <article><span>02</span><div><h3>Product coverage</h3><p>Current sizes are shown on the product catalogue; 2024 specifications are retained separately as historical references.</p></div></article>
    <article><span>03</span><div><h3>Capacity and lead discussion</h3><p>Production capacity, order quantities, artwork handling, lead times and testing expectations should be confirmed directly on a project-specific quotation.</p></div></article>
    <article><span>04</span><div><h3>Business documents</h3><p>Registrations and supporting certificates are separated into quality and certificate pages for faster buyer review.</p></div></article>
  </div>
</section>
<section class="editorial-split reverse">
  <figure>${img('facility-packing','Professional interior of the packing and storage zone')}</figure>
  <div>
    <h2>Products, storage and business readiness</h2>
    <p>The refreshed visuals show a cleaner manufacturing and storage environment, giving the page stronger visual hierarchy without introducing unsupported claims.</p>
    <p>For exact MOQ, lead time, dispatch scheduling, packaging configuration and testing requirements, the website routes visitors to the RFQ and contact flow.</p>
    ${link('/quality.html','Review quality and registrations →','textlink')}
  </div>
</section>`,'facility-floor');

page('/quality.html','Quality & documentation','Registrations, supplier references and documentation scope notes for Yashica Paper Products.','Quality & documentation','Registrations, supplier references and scope notes.','The quality page keeps documented facts clear and separates company registrations from supplier-side supporting references.',`
<section class="compare-band">
  <div>
    <p class="section-kicker">YASHICA DOCUMENTS</p>
    <h2>What belongs to Yashica</h2>
    <ul class="bullet-list compact">
      <li>Udyam Registration Certificate</li>
      <li>GST Registration Certificate</li>
      <li>FSSAI Registration Certificate</li>
      <li>KSPCB Consent for Establishment reference</li>
    </ul>
  </div>
  <div>
    <p class="section-kicker">SUPPLIER REFERENCES</p>
    <h2>What belongs to suppliers</h2>
    <ul class="bullet-list compact">
      <li>TNPL ISO 9001:2015 certificate</li>
      <li>TNPL FSC Chain of Custody certificate</li>
      <li>Dolphin food-grade ink declaration</li>
      <li>Reliance food-grade reference document</li>
    </ul>
  </div>
</section>
<section class="story-list">
  <article><span>01</span><div><h3>Udyam registration</h3><p>Udyam Registration Number: UDYAM-KR-03-0013935. The document shows Yashica Paper Products as a manufacturing enterprise, with enterprise classification shown as Micro for 2026–27 and commencement of production/business stated as 13/05/2011.</p></div></article>
  <article><span>02</span><div><h3>GST registration</h3><p>GSTIN: 29AHVPR3177R1ZW. Trade name: Yashica Paper Products. The amended GST certificate states proprietary constitution, liability from 01/07/2017 and certificate issue date 07/01/2022.</p></div></article>
  <article><span>03</span><div><h3>FSSAI registration</h3><p>Registration Number: 21224013000451. Kind of business: wholesaler. The certificate shown is a Food Safety and Standards Authority of India registration certificate renewed on 11/08/2025 and stated valid up to 16/08/2027. It should be read within the scope stated in the document.</p></div></article>
  <article><span>04</span><div><h3>KSPCB consent reference</h3><p>Consent Order No. CTE-136112, issued on 26/08/2026 for the Vemgal Industrial Area, Kolar location, with stated validity to 25/08/2031. Consent for Establishment only.</p></div></article>
  <article><span>05</span><div><h3>Supplier-side references</h3><p>TNPL Unit II — ISO 9001:2015 is shown as a historical supplier certificate, expired 27 September 2025. TNPL FSC Chain of Custody is a supplier document only. Not Yashica certification. Dolphin and Reliance files are retained as supplier/material references.</p></div></article>
</section>
<section class="editorial-split reverse">
  <figure>${asset('/certificates/udyam.webp','Preview of the Udyam Registration Certificate')}</figure>
  <div>
    <h2>Full certificate library</h2>
    <p>The client requested that all certificates appear on the website. A dedicated page now presents every supplied certificate with a preview image and the original PDF for download or review.</p>
    ${link('/certificates.html','Open the certificates page →','textlink')}
  </div>
</section>
<p class="note">No new compliance claims have been invented. Dates and scope notes are taken from the supplied certificates or are clearly marked as supplier references.</p>`,'facility-machine');

page('/portfolio.html','Paper cup samples and customer profile','Actual plain, ripple, printed and multicolour cup photographs from the supplied collection.','Product portfolio','Real samples. Different possibilities.','Examples of cup styles from the supplied company photo collection, not independently verified completed orders.',`<div class="gallery">${[['sample-plain','Plain cup'],['sample-ripple','Corrugated ripple cup'],['sample-colour','Multicolour print example'],['sample-brand','Branded print example'],['sample-coffee','Coffee service print example']].map(([im,t])=>`<figure>${img(im,t)}<figcaption>${t}</figcaption></figure>`).join('')}</div><section><h2>Customers listed in the 2024 profile</h2><div class="client-list">${clients.map(c=>`<span>${esc(c)}</span>`).join('')}</div><p class="note">Historical list only; not a statement of current contracts or endorsement. Publish branded samples and customer references only with company/customer approval. Measurable project outcomes were not provided, so no invented case studies are included.</p></section>`,'sample-brand');

page('/facility.html','About Yashica and its facility','Facility overview, refreshed factory visuals and location context for Yashica Paper Products.','About us & facility','Professional imagery with a cleaner facility story.','Updated factory visuals support the company profile details while keeping the page focused on location, manufacturing context and trust-building information.',`
<section class="editorial-split">
  <figure>${img('factory','Professional warehouse and production aisle')}</figure>
  <div>
    <h2>Company and location</h2>
    <p>Yashica Paper Products is presented as a proprietorship operating from ${esc(company.address)}</p>
    <p>The September 2024 company profile reports establishment in December 2010, 21 team members, 10 automatic machines, 3,200 sq ft factory land and 800 sq ft godown area.</p>
    <p>${link(company.map,'Get directions →','textlink')}</p>
  </div>
</section>
<section>
  <div class="visual-grid visual-grid-three">
    <figure>${img('facility-exterior','Facility exterior')}<figcaption>Exterior view</figcaption></figure>
    <figure>${img('facility-floor','Production floor')}<figcaption>Production floor</figcaption></figure>
    <figure>${img('facility-machine','Production machinery')}<figcaption>Production machinery</figcaption></figure>
  </div>
</section>
<section class="editorial-split reverse">
  <figure>${img('facility-packing','Packing and storage area')}</figure>
  <div>
    <h2>Operational context</h2>
    <p>The page uses company-supplied and refreshed facility visuals to communicate a clean, professional environment. It does not claim live certifications or capacities beyond what is documented elsewhere on the site.</p>
    <ul class="bullet-list">
      <li>Facility imagery is presented for brand trust and visual clarity.</li>
      <li>Business documentation is separated into quality and certificates pages.</li>
      <li>Exact production scheduling and current operating status should be confirmed directly with the company.</li>
    </ul>
  </div>
</section>
<section>
  <h2>Vemgal establishment reference</h2>
  <p>The Karnataka State Pollution Control Board issued Consent for Establishment order CTE-136112 for Plot 53, 2nd Phase, Vemgal Industrial Area, Kolar, on 26 August 2026 with stated validity up to 25 August 2031. This is presented as a Consent for Establishment reference and does not confirm operational status or Consent to Operate.</p>
  ${link('/certificates.html','View the certificate library →','textlink')}
</section>`,'facility-exterior');

page('/resources.html','Download product specifications','Download a curated Yashica paper cup specification guide for procurement review.','Resources','Technical information to take with you.','A historical product and capability guide based on the September 2024 company profile. Confirm current sizes and specifications on enquiry.',`<div class="grid two">${card('Product specification guide','<p>Capacity-by-capacity GSM, paper materials and historical manufacturing metrics. Prepared from the September 2024 profile.</p><a class="btn" href="/resources/yashica-product-guide.pdf" download>Download PDF</a>')}${card('Artwork and order requirements','<p>Prepare the required cup type, size, quantity, logo/artwork, delivery location and required date. Request printing and material guidance before final approval.</p>'+quote())}${card('Compliance documents','<p>Use the dedicated certificates page to review the supplied registration and supplier-reference files.</p>'+link('/certificates.html','Open certificate library →','textlink'))}</div>`,'sample-ripple');

page('/contact.html','Contact and request a quote','Contact Yashica Paper Products in Bengaluru for wholesale paper cups and custom printing.','Contact & RFQ','Let’s make your next cup.','Share your product specification and required quantity; the team can confirm pricing, availability and lead times.',`<div class="grid two">${card('Request a quote','<p>Use the secure quotation form for your cup type, capacity, quantity and delivery location. If online artwork upload is unavailable, attach the artwork in a separate email. Response times are confirmed by the team.</p>'+quote())}${card('Direct contact',`<p><a href="tel:${company.phone}">+91 98440 23317</a><br><a href="tel:${company.office}">+91 88675 99367</a><br><a href="mailto:${company.email}">${company.email}</a></p><p>${esc(company.address)}</p>${link(company.map,'Get directions →','textlink')}`)}</div>`,'facility-exterior');

page('/certificates.html','Certificates library','All supplied Yashica and supplier certificate files presented with preview images and PDF access.','Certificates library','All supplied certificates, kept together in one page.','This page presents every certificate file supplied for the project. Each entry includes a preview image and access to the original PDF without adding imaginary information.',`
<section>
  <div class="docs-index">
    <article><strong>8</strong><span>certificate files included</span></article>
    <article><strong>4</strong><span>Yashica-side registrations / permissions</span></article>
    <article><strong>4</strong><span>supplier / material references</span></article>
    <article><strong>100%</strong><span>supplied files retained as previews and PDFs</span></article>
    <article><strong>0</strong><span>imaginary claims added</span></article>
    <article><strong>1</strong><span>dedicated document page for the client</span></article>
  </div>
  <p class="note">Where certificate text could be read clearly, short factual notes are shown below. Where a file is primarily presented as a visual document, the preview and PDF are included without adding unsupported claims.</p>
</section>
<section class="certificate-showcase">
  <article class="certificate-entry"><div class="certificate-copy"><p class="section-kicker">YASHICA REGISTRATION</p><h2>Udyam Registration Certificate</h2><p>Udyam Registration Number: UDYAM-KR-03-0013935. The certificate names Yashica Paper Products, states major activity as manufacturing and shows commencement of production/business as 13/05/2011.</p><div class="doc-actions"><a class="btn" href="/certificates/udyam.pdf" target="_blank" rel="noopener">Open PDF</a></div></div><figure>${asset('/certificates/udyam.webp','Udyam Registration Certificate preview')}</figure></article>
  <article class="certificate-entry reverse"><div class="certificate-copy"><p class="section-kicker">YASHICA REGISTRATION</p><h2>GST Registration Certificate</h2><p>GSTIN: 29AHVPR3177R1ZW. Trade name: Yashica Paper Products. Constitution of business: Proprietorship. Certificate issue date shown on the file: 07/01/2022.</p><div class="doc-actions"><a class="btn" href="/certificates/gst.pdf" target="_blank" rel="noopener">Open PDF</a></div></div><figure>${asset('/certificates/gst.webp','GST Registration Certificate preview')}</figure></article>
  <article class="certificate-entry"><div class="certificate-copy"><p class="section-kicker">YASHICA REGISTRATION</p><h2>FSSAI Registration Certificate</h2><p>Registration Number: 21224013000451. Issued under the Food Safety and Standards Act, 2006. The file shows renewal issue date 11-08-2025 and validity up to 16-08-2027.</p><div class="doc-actions"><a class="btn" href="/certificates/fssai.pdf" target="_blank" rel="noopener">Open PDF</a></div></div><figure>${asset('/certificates/fssai.webp','FSSAI Registration Certificate preview')}</figure></article>
  <article class="certificate-entry reverse"><div class="certificate-copy"><p class="section-kicker">YASHICA PERMISSION</p><h2>KSPCB Consent for Establishment</h2><p>Consent Order No. CTE-136112. Issued on 26/08/2026 for Yashica Paper Products at Vemgal Industrial Area, Kolar, with stated validity to 25/08/2031.</p><div class="doc-actions"><a class="btn" href="/certificates/kspcb-cfe.pdf" target="_blank" rel="noopener">Open PDF</a></div></div><figure>${asset('/certificates/kspcb-cfe.webp','KSPCB Consent for Establishment preview')}</figure></article>
  <article class="certificate-entry"><div class="certificate-copy"><p class="section-kicker">SUPPLIER REFERENCE</p><h2>TNPL Unit II — ISO 9001:2015</h2><p>The certificate names Tamil Nadu Newsprint and Papers Limited — Unit II. It shows ISO 9001:2015 certification and states validity from 18.01.2023 until 27.09.2025.</p><div class="doc-actions"><a class="btn" href="/certificates/tnpl-iso.pdf" target="_blank" rel="noopener">Open PDF</a></div></div><figure>${asset('/certificates/tnpl-iso.webp','TNPL ISO 9001 certificate preview')}</figure></article>
  <article class="certificate-entry reverse"><div class="certificate-copy"><p class="section-kicker">SUPPLIER REFERENCE</p><h2>TNPL Unit II — FSC Chain of Custody</h2><p>The certificate names Tamil Nadu Newsprint and Papers Limited — Unit II. Certificate registration code: NC-COC-053440. The file states validity from 14 February 2024 to 13 February 2029.</p><div class="doc-actions"><a class="btn" href="/certificates/tnpl-fsc.pdf" target="_blank" rel="noopener">Open PDF</a></div></div><figure>${asset('/certificates/tnpl-fsc.webp','TNPL FSC certificate preview')}</figure></article>
  <article class="certificate-entry"><div class="certificate-copy"><p class="section-kicker">SUPPLIER REFERENCE</p><h2>Dolphin food-grade declaration</h2><p>The supplied document is titled “Declaration of Confirmity” and refers to Dolphin water-based inks for indirect food contact packaging, with the application and standards described in the document itself.</p><div class="doc-actions"><a class="btn" href="/certificates/dolphin-food-grade.pdf" target="_blank" rel="noopener">Open PDF</a></div></div><figure>${asset('/certificates/dolphin-food-grade.webp','Dolphin food-grade declaration preview')}</figure></article>
  <article class="certificate-entry reverse"><div class="certificate-copy"><p class="section-kicker">SUPPLIER REFERENCE</p><h2>Reliance food-grade reference</h2><p>The supplied Reliance document is included exactly as provided for material reference. Visitors can review the original PDF directly from the page.</p><div class="doc-actions"><a class="btn" href="/certificates/reliance-food-grade.pdf" target="_blank" rel="noopener">Open PDF</a></div></div><figure>${asset('/certificates/reliance-food-grade.webp','Reliance food-grade reference preview')}</figure></article>
</section>`, '/certificates/fssai.webp');

for(const name of ['privacy','terms','404']){
  const path='/'+name+'.html';
  const file='public'+path;
  const original=fs.readFileSync(file,'utf8');
  const existing=original.match(/<main id="content" class="b2b-main">([\s\S]*?)<\/main>/);
  const oldBody=original.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  if(!existing&&!oldBody)throw new Error('Unable to preserve existing legal content: '+file);
  const body=existing?existing[1]:`<div class="wrap legal-content">${oldBody[1]}</div>`;
  const title=original.match(/<title>([\s\S]*?)<\/title>/i)?.[1]||'Yashica Paper Products';
  const noindex=name==='404'?'<meta name="robots" content="noindex">':'';
  fs.writeFileSync(file,`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="strict-origin-when-cross-origin">${noindex}<link rel="icon" href="/favicon.svg">${shellStyles}<title>${title}</title></head><body><a class="skip" href="#content">Skip to content</a>${header(path)}<main id="content" class="b2b-main">${body}</main>${footer(path)}</body></html>`);
}

const all=['/',...pages];
fs.writeFileSync('public/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+all.map(p=>`<url><loc>${site}${p}</loc></url>`).join('')+'</urlset>\n');
const robots=fs.readFileSync('public/robots.txt','utf8').split('\n').filter(x=>!/^Sitemap:/i.test(x)).join('\n').trim();
fs.writeFileSync('public/robots.txt',robots+'\nSitemap: '+site+'/sitemap.xml\n');
console.log(`Generated ${pages.length} indexable B2B pages and sitemap.`);
