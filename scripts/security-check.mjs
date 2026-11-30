import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {securityHeaders} from './security.mjs';

const dir = 'dist';
const checked = ['src','public','scripts','netlify'];
const forbiddenNames = /(^|\/)(\.env(\..*)?|\.git|\.npmrc|\.htaccess|AGENTS\.md|.*\.(?:bak|old|map|pem|p12|pfx|sql|sqlite|db))$/i;
const unsafeClientApis = /\bdangerouslySetInnerHTML\b|\binnerHTML\s*=|\beval\s*\(|\b(?:localStorage|sessionStorage)\b/;
const obviousSecret = /(?:postgres(?:ql)?:\/\/|mongodb(?:\+srv)?:\/\/|sk_(?:live|test)_[A-Za-z0-9]{10,}|sk-proj-[A-Za-z0-9]{10,}|-----BEGIN (?:RSA |EC )?PRIVATE KEY-----)/i;
let verified = 0;
function walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const ent of fs.readdirSync(dir,{withFileTypes:true})) {
    const file=path.join(dir,ent.name), key=file.split(path.sep).join('/');
    assert.ok(!forbiddenNames.test(key),`Unexpected sensitive file path: ${key}`);
    assert.ok(!ent.isSymbolicLink(),`Symlink in public code: ${key}`);
    if (ent.isDirectory()) walk(file);
    else if (ent.isFile() && /\.(?:jsx?|mjs|html|json|css|txt)$/.test(file)) {
      const value=fs.readFileSync(file,'utf8');
      // Scripts legitimately mention dangerous patterns as tests - apply only to UI code.
      if (key.startsWith('src/') || key==='public/admin-panel.js') assert.ok(!unsafeClientApis.test(value),`Unsafe client API: ${key}`);
      assert.ok(!obviousSecret.test(value),`Possible hard-coded secret: ${key}`);
      verified++;
    }
  }
}
for (const d of checked) walk(d);
const headers=fs.readFileSync(`${dir}/_headers`,'utf8');
for (const [name,value] of Object.entries(securityHeaders)) assert.ok(headers.includes(`  ${name}: ${value}`),`Missing ${name} in static headers`);
for (const file of [`${dir}/server/index.js`, `${dir}/index.html`, `${dir}/404.html`, `${dir}/privacy.html`, `${dir}/terms.html`, `${dir}/.well-known/security.txt`]) assert.ok(fs.existsSync(file),`Missing build artifact ${file}`);
const output=fs.readdirSync(dir,{recursive:true});
for (const filename of output) assert.ok(!forbiddenNames.test(filename),`Unexpected output filename ${filename}`);
const pjson=JSON.parse(fs.readFileSync('package.json','utf8'));
const lock=JSON.parse(fs.readFileSync('package-lock.json','utf8'));
assert.equal(pjson.devDependencies.vite, '^7.3.8', 'Minimum Vite version must include the November 2026 patch');
assert.equal(lock.packages['node_modules/vite'].version, '7.3.8', 'Locked Vite must be patched');
assert.ok(!/0\.0\.0\.0|--host\s+0\.0\.0\.0/.test(pjson.scripts.dev),'Dev server must remain loopback-only');
assert.ok(!fs.existsSync('netlify-dist/server'),'Netlify must not expose the Sites Worker');
assert.ok(fs.existsSync('netlify-dist/_headers'),'Netlify headers must be included');
assert.ok(!fs.existsSync('netlify-dist/netlify'),'Backend source must not be inside public assets');
assert.ok(!fs.existsSync('netlify-dist/database'),'Schema must not be inside public assets');
assert.ok(fs.existsSync('netlify/functions/enquiry.mjs'),'Neon function entrypoint must exist');
assert.ok(fs.existsSync('database/schema.sql'),'Database schema must exist');
console.log(`Static security checks passed (${verified} source/config files and output headers).`);
