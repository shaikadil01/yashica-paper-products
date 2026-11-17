import fs from 'node:fs';
import path from 'node:path';

// Separate the Sites Worker bundle from the Netlify publish directory.
// The Worker contains only public files, but its code has no reason to be
// publicly readable on a static host.
const source='dist', target='netlify-dist';
if (!fs.existsSync(source+'/_headers') || !fs.existsSync(source+'/index.html')) {
  throw new Error('Run scripts/package-worker.mjs before creating Netlify files.');
}
fs.rmSync(target,{recursive:true,force:true});
function copy(src, dst) {
  fs.mkdirSync(dst,{recursive:true});
  for (const entry of fs.readdirSync(src,{withFileTypes:true})) {
    const from=path.join(src,entry.name);
    const to=path.join(dst,entry.name);
    if (entry.isSymbolicLink()) throw new Error('Symlink in public build: '+from);
    if (entry.isDirectory()) {
      // Never publish the Worker; it is for Sites runtime only.
      if (src===source && entry.name==='server') continue;
      copy(from,to);
    } else if (entry.isFile()) fs.copyFileSync(from,to);
  }
}
copy(source,target);
if (fs.existsSync(target+'/server')) throw new Error('Netlify accidentally includes Worker code');
console.log('Created Netlify-only static output in netlify-dist/ without the Worker bundle.');
