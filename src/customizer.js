import {products} from './data.js';

// The live studio uses only the exact product variants in the 2024 profile.
export const cupOptions = Object.fromEntries(products.map(product => [product.id, product.variants]));
export const cupCategories = products.map(({id, category}) => ({id, label: category}));

// Keep the earlier 'smooth' compatibility alias for existing regression tests.
export const capacities = {
  ...Object.fromEntries(products.map(product => [product.id, product.sizes])),
  smooth: products.find(product => product.id === 'plain').sizes
};

export const cleanLabel = value => String(value).replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 36);

// One turn every 12 seconds at 1x. Speed is deliberately bounded.
export const getRotationRadiansPerSecond = speed => {
  const parsed = Number(speed);
  const safe = Number.isFinite(parsed) ? Math.min(3, Math.max(0.25, parsed)) : 1;
  return 2 * Math.PI / 12 * safe;
};
