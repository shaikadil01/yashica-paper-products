/*
 * Source of truth: Yashica Paper Products company profile, signed 01.09.2024.
 * Product tables: PDF pages 5–9. The 200 ml PLAIN / 210 ml BRANDED
 * distinction is intentional; the source explicitly labels them differently.
 * The broad 170–240 GSM range on page 1 is superseded here by the
 * individual product specifications on pages 5–9 (160–280 GSM in total).
 * All figures are historical profile information, not live availability.
 */
export const company = {
  name: 'Yashica Paper Products',
  established: 'December 2010',
  profileAsOf: '1 September 2024',
  proprietor: 'Malipeddi Raveendra Reddy',
  gstin: '29AHVPR3177R1ZW',
  email: 'yashicapaperproducts@gmail.com',
  phone: '+919844023317',
  office: '+918867599367',
  address: 'Sy. No. 100/1, No. 3, Bidarahalli, Near Samudaya Bhavana, Virgonagar Post, Bengaluru, Karnataka 560049, India',
  map: 'https://www.google.com/maps/search/?api=1&query=Yashica%20Paper%20Products%20Bidarahalli%20Bangalore%20560049'
};

const makeVariant = (ml, gsm, shape = '') => ({
  id: shape ? `${ml}-${shape.toLowerCase()}` : String(ml),
  ml,
  shape,
  label: `${ml} ml${shape ? ` · ${shape}` : ''}`,
  gsm
});

const plainVariants = [
  makeVariant(75, '160–210 GSM'),
  makeVariant(90, '160–210 GSM'),
  makeVariant(110, '160–225 GSM', 'Short'),
  makeVariant(110, '170–230 GSM', 'Long'),
  makeVariant(150, '170–230 GSM'),
  makeVariant(200, '180–230 GSM'),
  makeVariant(250, '180–230 GSM'),
  makeVariant(300, '180–230 GSM'),
  makeVariant(400, '230–280 GSM')
];
const printedVariants = [
  makeVariant(75, '160–210 GSM'),
  makeVariant(90, '160–210 GSM'),
  makeVariant(110, '160–225 GSM', 'Short'),
  makeVariant(110, '170–230 GSM', 'Long'),
  makeVariant(150, '170–230 GSM'),
  makeVariant(210, '180–230 GSM'),
  makeVariant(250, '180–230 GSM'),
  makeVariant(300, '180–230 GSM')
];
const rippleVariants = [110, 150, 210, 250, 300, 330].map(ml => makeVariant(ml, '180–230 GSM inner + 170 GSM corrugated outer'));
const multicolourVariants = [250, 300].map(ml => makeVariant(ml, '180–230 GSM'));

const catalogue = [
  {
    id: 'plain', name: 'Plain paper cups', category: 'Plain', tag: 'Made for everyday',
    variants: plainVariants,
    description: 'Unprinted paper cups for hot and cold beverages. The 110 ml cup comes in separate short and long profiles.',
    material: 'LDPE-coated paper. The GSM range varies by capacity.'
  },
  {
    id: 'printed', name: 'Branded / printed cups', category: 'Branded', tag: 'Your name, on the cup',
    variants: printedVariants,
    description: 'Branded paper cups with customised printing on enquiry. The 110 ml cup comes in short and long profiles.',
    material: 'LDPE-coated paper. Print artwork, quantities and availability are confirmed on enquiry.'
  },
  {
    id: 'ripple', name: 'Ripple paper cups', category: 'Ripple', tag: 'A distinctive textured feel',
    variants: rippleVariants,
    description: 'Textured paper cups with a corrugated outer paper layer, as specified in the September 2024 profile.',
    material: 'LDPE-coated inner paper 180–230 GSM, with a 170 GSM corrugated paper outer layer.'
  },
  {
    id: 'multicolour', name: 'Multicolour paper cups', category: 'Multicolour', tag: 'Colour in every serving',
    variants: multicolourVariants,
    description: 'Multicolour paper cups, listed in the company profile in 250 ml and 300 ml capacities.',
    material: 'LDPE-coated paper, 180–230 GSM. Artwork and print options require confirmation.'
  }
];

export const products = catalogue.map(product => ({
  ...product,
  sizes: [...new Set(product.variants.map(variant => String(variant.ml)))],
  sizeSummary: [...new Set(product.variants.map(variant => String(variant.ml)))].join(' · ') + ' ml'
}));

// Customer names below reflect the 2024 profile, NOT a verified current client list.
export const clients = [
  'ABB India Limited',
  'Coffee Day Global Limited',
  'Tata Electronics Systems Solutions Pvt Ltd',
  'Mercedes-Benz',
  'Truevalue Marketing Pvt. Ltd.',
  'Infinite Computer Solutions (India) Pvt Ltd',
  'Tirumala Tirupati Devasthanams (TTD)',
  'Club Cabana Recreations Pvt. Ltd.',
  'Jindal Naturecure Institute and Aluminum Ltd.',
  'Himalaya Wellness Company'
];

export const questions = [
  ['What paper cup sizes are offered?', 'The September 2024 profile lists plain cups in 75, 90, 110 short, 110 long, 150, 200, 250, 300 and 400 ml; branded cups in 75, 90, 110 short, 110 long, 150, 210, 250 and 300 ml; multicolour in 250 and 300 ml; and ripple in 110, 150, 210, 250, 300 and 330 ml. Confirm current availability when enquiring.'],
  ['Can you print a logo?', 'The company profile offers customised cup printing. Share your logo, required cup size, quantity and delivery location.'],
  ['What are the material specifications?', 'The product pages specify LDPE-coated paper with size-specific GSM ranges. Ripple cups have a 170 GSM corrugated outer paper and an 180–230 GSM inner layer.'],
  ['Are these cups biodegradable?', 'The profile includes general environmental language, but the detailed product pages specify LDPE coating. Compostability and recyclability are not certified by the supplied profile.'],
];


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
