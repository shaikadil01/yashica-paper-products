import test from 'node:test';
import assert from 'node:assert/strict';
import {company,products,clients} from '../src/data.js';
import {cupCategories,cupOptions,capacities,getRotationRadiansPerSecond} from '../src/customizer.js';

const get = id => products.find(product => product.id === id);
const find = (category,id) => get(category).variants.find(variant => variant.id === id);

test('company name, contact, proprietor and profile date agree with PDF pages 1–2 and 4', () => {
  assert.equal(company.name,'Yashica Paper Products');
  assert.equal(company.established,'December 2010');
  assert.equal(company.profileAsOf,'1 September 2024');
  assert.equal(company.proprietor,'Malipeddi Raveendra Reddy');
  assert.equal(company.gstin,'29AHVPR3177R1ZW');
  assert.equal(company.email,'yashicapaperproducts@gmail.com');
  assert.equal(company.phone,'+919844023317');
  assert.equal(company.office,'+918867599367');
  assert.match(company.address,/560049/);
});

test('plain cups exactly match page 5–7 capacities and individual GSM', () => {
  assert.deepEqual(get('plain').variants.map(v=>v.id),
    ['75','90','110-short','110-long','150','200','250','300','400']);
  assert.equal(find('plain','75').gsm,'160–210 GSM');
  assert.equal(find('plain','110-short').gsm,'160–225 GSM');
  assert.equal(find('plain','110-long').gsm,'170–230 GSM');
  assert.equal(find('plain','200').gsm,'180–230 GSM');
  assert.equal(find('plain','400').gsm,'230–280 GSM');
  assert.equal(find('plain','110-short').shape,'Short');
  assert.equal(find('plain','110-long').shape,'Long');
});

test('branded capacities and GSM exactly match product photos pages 5–7', () => {
  assert.deepEqual(get('printed').variants.map(v=>v.id),
    ['75','90','110-short','110-long','150','210','250','300']);
  assert.equal(find('printed','75').gsm,'160–210 GSM');
  assert.equal(find('printed','110-long').gsm,'170–230 GSM');
  assert.equal(find('printed','210').gsm,'180–230 GSM');
  assert.equal(find('printed','200'),undefined);
  assert.equal(find('plain','210'),undefined);
});

test('multicolour is 250/300 and ripple is 110/150/210/250/300/330', () => {
  assert.deepEqual(get('multicolour').sizes,['250','300']);
  assert.deepEqual(get('ripple').sizes,['110','150','210','250','300','330']);
  for(const v of get('multicolour').variants) assert.equal(v.gsm,'180–230 GSM');
  for(const v of get('ripple').variants) assert.equal(v.gsm,'180–230 GSM inner + 170 GSM corrugated outer');
});

test('all studio categories and sizes come from the exact product catalogue', () => {
  assert.deepEqual(cupCategories.map(c=>c.id),products.map(p=>p.id));
  for(const product of products){
    assert.deepEqual(cupOptions[product.id],product.variants);
    assert.deepEqual(capacities[product.id],product.sizes);
  }
  assert.ok(!cupCategories.some(c=>c.id==='kraft'));
});

test('3D rotation control has a stable normal rate and bounded speed', () => {
  const base=2*Math.PI/12;
  assert.ok(Math.abs(getRotationRadiansPerSecond(1)-base)<1e-12);
  assert.ok(Math.abs(getRotationRadiansPerSecond(.5)-base/2)<1e-12);
  assert.ok(Math.abs(getRotationRadiansPerSecond(3)-base*3)<1e-12);
  assert.ok(Math.abs(getRotationRadiansPerSecond(-10)-base*.25)<1e-12);
  assert.ok(Math.abs(getRotationRadiansPerSecond(500)-base*3)<1e-12);
});

test('client name list is identified only as the 2024 list, not verified as live', () => {
  assert.ok(clients.includes('Coffee Day Global Limited'));
  assert.ok(clients.includes('Tata Electronics Systems Solutions Pvt Ltd'));
  assert.ok(clients.includes('Himalaya Wellness Company'));
});
