import fs from 'node:fs';
import path from 'node:path';
import {securityHeaders,csp} from './security.mjs';

// Vite's public/ directory is copied verbatim. Never turn "everything in dist"
// into publicly served files: a stray .txt/.html/.svg may contain private data.
const root = 'dist';
const knownImages = new Set([
  'cafe-render.webp','exterior.webp','factory.webp','hero-render.webp',
  'logo.webp','production.webp','products-render.webp',
  'reference-cafe.webp','reference-cup.webp','reference-hero.webp'
]);
const publicDocuments = new Set([
  '/index.html','/404.html','/privacy.html','/terms.html','/robots.txt',
  '/favicon.svg','/.well-known/security.txt'
]);
const typeMap = Object.freeze({
  '.html':'text/html; charset=utf-8',
  '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8',
  '.webp':'image/webp',
  '.svg':'image/svg+xml',
  '.txt':'text/plain; charset=utf-8'
});
const isApproved = (key) =>
  publicDocuments.has(key) ||
  (key.startsWith('/images/') && knownImages.has(key.slice('/images/'.length))) ||
  /^\/assets\/(?:index|three\.module)-[a-zA-Z0-9_-]{6,}\.(?:js|css)$/.test(key);

function walk(dir) {
  return fs.readdirSync(dir, {withFileTypes:true}).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    // Do not follow symlinks or silently publish a link outside the output dir.
    if (entry.isSymbolicLink()) throw new Error(`Unexpected symlink in output: ${full}`);
    return entry.isDirectory() ? walk(full) : entry.isFile() ? [full] : [];
  });
}

if (!fs.existsSync(root+'/index.html')) throw new Error('Build dist/ with Vite first.');
const forbidden = /(?:^|\/)(?:\.env(?:\..*)?|\.git|\.htaccess|\.npmrc|backup|backups|\.DS_Store)(?:\/|$)|\.(?:map|bak|old|pem|key|p12|pfx|sql|sqlite|db)$/i;
// The preceding generated Worker and Netlify header file are not public assets.
// Validate every proposed public file before touching the existing Worker.
const files = walk(root).filter(f => {
  const rel = path.relative(root,f);
  return rel !== '_headers' && !rel.startsWith('server'+path.sep);
});
const unexpected = files.map(f => '/'+path.relative(root,f).split(path.sep).join('/'))
  .filter(key => !isApproved(key) || forbidden.test(key) || !typeMap[path.extname(key)]);
if (unexpected.length) {
  throw new Error('Refusing to package unexpected public files: '+unexpected.join(', '));
}
for (const key of ['/index.html','/favicon.svg','/404.html','/privacy.html','/terms.html','/robots.txt','/.well-known/security.txt']) {
  if (!files.some(f => '/'+path.relative(root,f).split(path.sep).join('/') === key)) {
    throw new Error('Missing expected public file '+key);
  }
}

// The 404 page is still a real 404 even though it is embedded in the bundle.
let html = fs.readFileSync(root+'/index.html', 'utf8');
html = html.replace(/<meta\s+http-equiv="Content-Security-Policy"\s+content="[^"]*"\s*\/?\s*>/gi, '');
const metaCsp = csp.replace(/; frame-ancestors 'none'/g,''); // frame-ancestors is HTTP-header-only.
html = html.replace('<head>', '<head><meta http-equiv="Content-Security-Policy" content="'+metaCsp.replaceAll('"','&quot;')+'">');
fs.writeFileSync(root+'/index.html', html);

const assets = Object.create(null);
for (const file of files) {
  const key = '/'+path.relative(root, file).split(path.sep).join('/');
  if (!isApproved(key)) throw new Error('Refused unexpected build file: '+key);
  assets[key] = [fs.readFileSync(file).toString('base64'), typeMap[path.extname(key)]];
}
const publicPaths = Object.keys(assets);
// Precomputed exact-key allowlist, not a filesystem server and never a SPA
// fallback for unknown paths. All response bodies are public static assets.
const worker = `const assets=${JSON.stringify(assets)};
const security=${JSON.stringify(securityHeaders)};
export default {
  async fetch(request) {
    if (request.method!=='GET' && request.method!=='HEAD') {
      return new Response(null,{status:405,headers:{...security,Allow:'GET, HEAD','Cache-Control':'no-store'}});
    }
    let key;
    try {
      const url=new URL(request.url);
      key=url.pathname==='/'?'/index.html':url.pathname;
    } catch {
      return new Response(null,{status:400,headers:{...security,'Cache-Control':'no-store'}});
    }
    const found=Object.hasOwn(assets,key) && key!=='/404.html';
    const [data,type]=found?assets[key]:assets['/404.html'];
    const immutable=found && key.startsWith('/assets/');
    const headers={
      ...security,
      'Content-Type':type,
      'Cache-Control':found?(immutable?'public, max-age=31536000, immutable':'no-cache, max-age=0'):'no-store',
      ...(found?{}:{'X-Robots-Tag':'noindex'})
    };
    return new Response(request.method==='HEAD'?null:Uint8Array.from(atob(data),c=>c.charCodeAt(0)),
      {status:found?200:404,headers});
  }
};
`;
fs.mkdirSync(root+'/server', {recursive:true});
fs.writeFileSync(root+'/server/index.js', worker);
fs.writeFileSync(root+'/_headers', '/*\n'+Object.entries(securityHeaders).map(([k,v])=>'  '+k+': '+v).join('\n')+'\n');
// _headers is intentionally not a Worker-served asset. Netlify applies it
// to static files; the Worker applies the same policy directly.
console.log(`Packaged ${publicPaths.length} explicitly approved public files, Worker, headers and real 404.`);
