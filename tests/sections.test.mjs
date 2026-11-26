import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {clients} from '../src/data.js';
const read = (file) => readFileSync(new URL('../'+file,import.meta.url),'utf8');

test('visible About Us and Customers sections exist with anchor navigation',()=>{
  const main=read('src/main.jsx');
  assert.match(main,/import About from '\.\/About\.jsx'/);
  assert.match(main,/import Customers from '\.\/Customers\.jsx'/);
  assert.match(main,/<About\/>/);
  assert.match(main,/<Customers\/>/);
  assert.match(read('src/SiteShell.js'),/\/#about/);
  assert.match(read('src/SiteShell.js'),/\/#customers/);
  assert.match(read('src/About.jsx'),/id="about"/);
  assert.match(read('src/Customers.jsx'),/id="customers"/);
});

test('the full 2024 customer list is rendered without false live-status claims',()=>{
  const customers=read('src/Customers.jsx');
  assert.equal(clients.length,10);
  assert.match(customers,/clients\.map/);
  assert.match(customers,/not a confirmation of present-day contracts/);
  assert.match(customers,/Marks are illustrative wordmarks/);
});

test('footer wordmark is genuinely centred, palette restored, compact studio retained',()=>{
  const css=read('src/style.css');
  assert.match(css,/\.footer-wordmark\s*\{[^}]*width:100%;[^}]*align-items:center;justify-content:center;[^}]*text-align:center;/);
  assert.match(css,/\.reference-footer\s*\{background:radial-gradient\(ellipse at 20% 100%,#36603d,#092e20 70%\)/);
  assert.match(css,/\.design-studio\s*\{[^}]*#0b303c/);
  const customizer=read('src/Customizer.jsx');
  assert.match(customizer,/3D Cup Rotation Speed/);
  assert.match(customizer,/rotationSpeed/);
  assert.match(customizer,/Generate Sample/);
});
