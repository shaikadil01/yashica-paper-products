import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// A .jsx component and a similarly named .js utility coexist here.
// Extensionless imports such as './Customizer' can pick './customizer.js'
// rather than './Customizer.jsx' on Windows, breaking Vite production builds.
// Keep local import paths explicit and case-correct on every platform.
const root = path.resolve('src');
const files = fs.readdirSync(root).filter(name => /\.(?:js|jsx)$/.test(name));

test('every relative frontend import has an explicit, case-correct path', () => {
  for (const file of files) {
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    const matcher = /\b(?:from\s*|import\s*)['"](\.[^'"]+)['"]/g;
    for (const match of source.matchAll(matcher)) {
      const relative = match[1];
      assert.match(relative, /\.(?:js|jsx|css)$/, `${file}: missing extension in ${relative}`);
      const target = path.resolve(root, relative);
      assert.ok(fs.existsSync(target), `${file}: missing local import ${relative}`);
      const actualName = fs.readdirSync(path.dirname(target)).find(name => name === path.basename(target));
      assert.ok(actualName, `${file}: import casing differs from disk: ${relative}`);
    }
  }
});

test('main app imports the JSX components, not same-named utilities', () => {
  const main = fs.readFileSync(path.join(root,'main.jsx'),'utf8');
  for (const name of ['Hero','Customizer','Enquiry','ScrollEffects']) {
    assert.match(main, new RegExp(`import\\s+${name}\\s+from\\s+['"]\\./${name}\\.jsx['"]`));
    assert.match(fs.readFileSync(path.join(root,`${name}.jsx`),'utf8'), /export\s+default\s/);
  }
});
