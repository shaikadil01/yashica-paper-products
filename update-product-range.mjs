import fs from 'node:fs';

const changes = new Map();

const read = file =>
  changes.get(file) ?? fs.readFileSync(file, 'utf8');

function replace(file, old, next) {
  const text = read(file);

  if (!text.includes(old)) {
    throw new Error(
      'Expected code not found in ' + file
    );
  }

  changes.set(
    file,
    text.replace(old, () => next)
  );
}

function block(file, start, end, next) {
  const text = read(file);
  const a = text.indexOf(start);
  const b = text.indexOf(end, a);

  if (a < 0 || b < 0) {
    throw new Error(
      'Expected section not found in ' + file
    );
  }

  changes.set(
    file,
    text.slice(0, a) + next + text.slice(b)
  );
}

// ========================================
// 1. UPDATED PRODUCT CATALOGUE
// ========================================

const data = 'src/data.js';

if (read(data).includes('export const currentProducts')) {
  throw new Error('Product update already applied.');
}

changes.set(data, read(data) + `

const currentVariant = (ml, style = '', key = '') => ({
  id: key ? key + '-' + ml : String(ml),
  ml,
  label: ml + ' ml' + (style ? ' · ' + style : '')
});

const takeawaySizes = [
  110, 150, 200, 250, 300, 350
];

export const currentProducts = [
  {
    id: 'hot-cold',
    name: 'Hot & Cold Beverage Cups',
    category: 'Beverages',

    description:
      'Paper cups for hot and cold beverages, including long-profile cups.',

    sizeSummary:
      '80 · 90 · 110 · 150 · 200 · 250 · 300 ml',

    hint: 'Long cups: 70 · 90 · 110 ml',

    variants: [
      ...[70, 90, 110].map(
        ml => currentVariant(ml, 'Long', 'long')
      ),

      ...[80, 90, 110, 150, 200, 250, 300].map(
        ml => currentVariant(ml)
      )
    ]
  },

  {
    id: 'takeaway',
    name: 'Takeaway Cups',
    category: 'Takeaway',

    description:
      'Double wall paper cups and rippled paper cups.',

    sizeSummary:
      '110 · 150 · 200 · 250 · 300 · 350 ml',

    hint: 'Double wall · Rippled paper cups',

    variants: [
      ...takeawaySizes.map(
        ml => currentVariant(
          ml, 'Double wall', 'double-wall'
        )
      ),

      ...takeawaySizes.map(
        ml => currentVariant(
          ml, 'Rippled', 'ripple'
        )
      )
    ]
  },

  {
    id: 'ice-cream',
    name: 'Ice Cream Paper Cups',
    category: 'Ice cream',

    description:
      'Paper cups for serving ice cream.',

    sizeSummary: '50 · 100 · 150 · 200 ml',

    hint: '',

    variants: [50, 100, 150, 200].map(
      ml => currentVariant(ml)
    )
  }

].map(p => ({
  ...p,
  sizes: [
    ...new Set(
      p.variants.map(v => String(v.ml))
    )
  ]
}));
`);

// ========================================
// 2. HOMEPAGE PRODUCT SECTION
// ========================================

const main = 'src/main.jsx';

replace(
  main,
  "import {company,products} from './data.js';",
  "import {company,products,currentProducts} from './data.js';"
);

block(
  main,
  'function ProductRender(',
  'function Modal(',
  `function ProductRender({id}) {

  if (id === 'ice-cream') {
    return (
      <div
        className="product-render range-ice"
        role="img"
        aria-label="Illustrative ice cream cup icon"
      >
        <svg
          viewBox="0 0 120 100"
          width="90"
          height="75"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          aria-hidden="true"
        >
          <path d="M18 43h84L91 87H29Z"/>
          <ellipse cx="60" cy="43" rx="42" ry="8"/>
          <path d="M28 36c-4-16 9-25 22-20 7-15 29-12 33 3 13-1 21 9 16 17"/>
        </svg>

        <small>Illustrative icon</small>
      </div>
    );
  }

  const ripple = id === 'takeaway';

  return (
    <div
      role="img"
      aria-label={
        ripple
          ? 'Illustrative ripple cup render'
          : 'Illustrative beverage cup render'
      }
      className={
        'product-render render-' +
        (ripple ? 'ripple' : 'plain')
      }
    />
  );
}
`
);

replace(
  main,
  "()=>products.find(p=>p.id===new URLSearchParams(window.location.search).get('product'))||null",

  "()=>[...currentProducts,...products].find(p=>p.id===new URLSearchParams(window.location.search).get('product'))||null"
);

// Update website product search

replace(
  main,

  "const matches=products.filter(p=>(p.name+' '+p.sizes.join(' ')+' '+p.variants.map(v=>v.label).join(' ')+' '+p.material)",

  "const matches=currentProducts.filter(p=>(p.name+' '+p.description+' '+p.sizes.join(' ')+' '+p.variants.map(v=>v.label).join(' '))"
);

// Replace Our Cup Range

block(
  main,

  '<section className="range-section" id="products">',

  '<Customizer onRequest={request}/>',

  `<section className="range-section" id="products">

    <div className="range-layout wrap">

      <div className="range-copy" data-scroll>

        <h2>
          Our<br/>
          <em>Cup Range</em>
        </h2>

        <p>
          Paper cups for beverages,
          takeaway service and ice cream.
        </p>

        <span className="short-rule"/>

      </div>

      <div className="product-grid">

        {currentProducts.map(p => (

          <button
            type="button"
            data-scroll
            className="product-card"
            id={'cup-' + p.id}
            key={p.id}
            onClick={() => setSelected(p)}
          >

            <ProductRender id={p.id}/>

            <h3>{p.name}</h3>

            <p className="product-sizes">
              {p.sizeSummary}
            </p>

            <small className="product-profile-hint">
              {p.hint}
            </small>

            <span className="product-detail-link">
              View all sizes
              <ArrowUpRight size={12}/>
            </span>

          </button>

        ))}

      </div>

    </div>

    <p className="range-note">
      3 product categories · Illustrative visuals ·
      Confirm availability and specifications on enquiry.
    </p>

  </section>`
);

// ========================================
// 3. PRODUCT DETAILS POPUP
// ========================================

block(
  main,
  '{selected&&<Modal',
  '{search&&<Modal',

  `{selected && (

    <Modal
      title={selected.name}
      onClose={() => setSelected(null)}
    >

      <div className="product-detail">

        <ProductRender id={selected.id}/>

        <div>

          <p>{selected.description}</p>

          <h3>Available capacities</h3>

          <div className="size-chips">

            {selected.variants.map(v => (
              <span key={v.id}>
                {v.label}
              </span>
            ))}

          </div>

          <p className="fineprint">
            Confirm GSM, materials, printing options
            and availability when ordering.
          </p>

          <button
            className="button navy"
            onClick={() => request(selected)}
          >
            Request a quote
            <ArrowUpRight size={18}/>
          </button>

        </div>

      </div>

    </Modal>

  )}
`
);

replace(
  main,

  'Our range includes plain, branded / printed, multicolour and ripple paper cups, with customised printing available on enquiry.',

  'Our range includes hot and cold beverage cups, takeaway cups and ice cream paper cups.'
);

// ========================================
// 4. QUOTATION FORM INTEGRATION
// ========================================

const enquiry = 'src/Enquiry.jsx';

replace(
  enquiry,

  "import {company,products} from './data.js';",

  "import {company,products,currentProducts} from './data.js';\nconst quoteProducts = [...currentProducts,...products];"
);

replace(
  enquiry,

  'const chosen=products.find(p=>p.id===category);',

  'const chosen=quoteProducts.find(p=>p.id===category);'
);

replace(
  enquiry,

  'setCategory(products.find(p=>p.name===requested.name)',

  'setCategory(quoteProducts.find(p=>p.name===requested.name)'
);

replace(
  enquiry,

  '{products.map(p=><option value={p.id} key={p.id}>{p.name}</option>)}',

  `<optgroup label="Current product range">

    {currentProducts.map(p => (
      <option value={p.id} key={p.id}>
        {p.name}
      </option>
    ))}

  </optgroup>

  <optgroup label="2024 reference styles (confirm availability)">

    {products.map(p => (
      <option value={p.id} key={p.id}>
        {p.name}
      </option>
    ))}

  </optgroup>`
);

// ========================================
// 5. RESPONSIVE PRODUCT SECTION CSS
// ========================================

changes.set(
  'src/style.css',

  read('src/style.css') + `

/* Current product range only */

.range-section .product-grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.range-section .product-card h3 {
  max-width: 230px;
}

.range-ice {
  background: #eee9dc;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #245b24;
  gap: 4px;
}

.range-ice small {
  font-size: 10px;
}

.search-results .range-ice svg {
  width: 32px;
  height: 30px;
}

.search-results .range-ice small {
  display: none;
}

@media (max-width: 760px) {

  .range-section .product-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

}

@media (max-width: 480px) {

  .range-section .product-grid {
    grid-template-columns: 1fr;
  }

  .range-section .product-card .product-render {
    height: 180px;
  }

}

`
);

// ========================================
// 6. ABOUT, CUSTOMIZER AND FOOTER
// ========================================

replace(
  'src/About.jsx',

  'Our range covers plain, custom-printed, multicolour and ripple cups for cafés, offices, events, distributors and bulk buyers.',

  'Our range covers hot and cold beverage cups, takeaway cups and ice cream paper cups.'
);

replace(
  'src/Customizer.jsx',

  'Pick a style, choose a size and preview your cup.',

  'Preview artwork using the 2024 reference cup styles. Confirm current sizes with our team.'
);

replace(
  'src/SiteShell.js',

  'Plain, branded, multicolour and ripple cups, with custom printing on enquiry.',

  'Hot and cold beverage cups, takeaway cups and ice cream paper cups.'
);

replace(
  'src/SiteShell.js',

  "footerLink('/products/'+p.id+'.html',p.name)",

  "footerLink('/products/'+p.id+'.html',p.name+' (2024 reference)')"
);

// ========================================
// 7. B2B PRODUCT CATALOGUE
// ========================================

const gen = 'scripts/generate-b2b.mjs';

replace(
  gen,

  "import {company,products,clients} from '../src/data.js';",

  "import {company,products,clients,currentProducts} from '../src/data.js';"
);

block(
  gen,

  "page('/products.html'",

  'for(const p of products)',

  "page('/products.html','Paper cup products in Bengaluru','Hot and cold beverage, takeaway and ice cream paper cups.','Product catalogue','The right cup for your requirement.','Explore our current three product categories.',`<div class=\"grid three\">${currentProducts.map(p=>card(p.name,`<p>${esc(p.description)}</p><p class=\"spec\">${esc(p.sizeSummary)}</p><p>${esc(p.hint)}</p>${quote(p.id)}`)).join('')}</div><section><h2>2024 technical references</h2><p>Archived specifications may differ from the current product range. Confirm current specifications on enquiry.</p><div class=\"grid two\">${products.map(p=>card(p.name,link('/products/'+p.id+'.html','View 2024 reference →','textlink'))).join('')}</div></section>`);\n\n"
);

replace(
  gen,

  "p.name+' manufacturer in Bengaluru',p.description,'Product specifications',p.name,p.description",

  "p.name+' — 2024 technical reference',p.description,'2024 technical reference',p.name,'Historical September 2024 specifications; confirm current availability before ordering.'"
);

replace(
  gen,

  'Product range includes plain, branded / printed, multicolour and ripple paper cups.',

  'Current product range includes hot and cold beverage cups, takeaway cups and ice cream paper cups.'
);

replace(
  gen,

  'Plain, printed, multicolour and ripple variants are shown with sizes on the product pages, while custom printing is handled on enquiry.',

  'Current sizes are shown on the product catalogue; 2024 specifications are retained separately as historical references.'
);

replace(
  gen,

  'A compact product and capability guide based on the supplied company profile.',

  'A historical product and capability guide based on the September 2024 company profile. Confirm current sizes and specifications on enquiry.'
);

// ========================================
// 8. SAVE ALL VERIFIED CHANGES
// ========================================

for (const [file, text] of changes) {
  fs.writeFileSync(file, text);
  console.log('Updated:', file);
}

console.log(
  'Successfully updated ' + changes.size + ' files.'
);

console.log(
  'Original hero, images, admin and backend untouched.'
);