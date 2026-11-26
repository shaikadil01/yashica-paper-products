import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {Header,Footer} from '../src/SiteShell.js';
const paths=['/products.html','/products/plain.html','/products/printed.html','/products/multicolour.html','/products/ripple.html','/capabilities.html','/quality.html','/portfolio.html','/facility.html','/resources.html','/contact.html','/privacy.html','/terms.html','/404.html'];
const read=path=>fs.readFileSync('public'+path,'utf8');
const css=fs.readFileSync('src/style.css','utf8').replace(/^@import ['"]\.\/forms\.css['"];\s*/,'')+'\n';
test('homepage and every public page use one shared header and footer',()=>{
 assert.match(fs.readFileSync('src/main.jsx','utf8'),/import \{Header,Footer\} from '\.\/SiteShell\.js'/);
 for(const path of paths){
  const html=read(path),product=path.startsWith('/products/')?path.split('/').pop().replace(/\.html$/,''):'';
  assert.ok(html.includes(renderToStaticMarkup(createElement(Header,{current:path,product}))),path+' header');
  assert.ok(html.includes(renderToStaticMarkup(createElement(Footer,{product}))),path+' footer');
  assert.equal((html.match(/class="site-nav"/g)||[]).length,1,path);
  assert.equal((html.match(/class="reference-footer"/g)||[]).length,1,path);
  assert.match(html,/href="\/site-shell\.css"/);
  assert.doesNotMatch(html,/<script\b|\sonclick=/i);
 }
});
test('static shell shares exact homepage CSS and content styles are scoped',()=>{
 assert.equal(read('/site-shell.css'),css);
 assert.ok(read('/b2b.css').includes('main.b2b-main'));
 assert.doesNotMatch(read('/b2b.css'),/(?:^|\})\s*(?:body|footer|nav)\s*\{/m);
});
test('all shared navigation targets are valid and the mobile menu needs no script',()=>{
 const header=renderToStaticMarkup(createElement(Header));
 const footer=renderToStaticMarkup(createElement(Footer));
 assert.match(header,/<details class="site-mobile-details">/);
 assert.match(header,/href="\/\?search=1"/);
 assert.match(header,/href="\/\?rfq=1"/);
 for(const [,href] of (header+footer).matchAll(/href="(\/[^"?]*)"/g)){
  if(href.startsWith('/#')){
   assert.ok(['/#home','/#about','/#customers','/#products','/#custom'].includes(href));
  }else if(href!=='/')assert.ok(fs.existsSync('public'+href),href);
 }
 assert.match(fs.readFileSync('src/main.jsx','utf8'),/get\('search'\)==='1'/);
 assert.match(read('/404.html'),/name="robots" content="noindex"/);
});
