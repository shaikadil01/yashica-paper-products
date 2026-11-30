
import fs from 'node:fs';
import path from 'node:path';
import {securityHeaders,csp} from './security.mjs';

// Only explicitly approved public files may be published.
const root = 'dist';

const knownImages = new Set([
  'cafe-render.webp',
  'exterior.webp',
  'factory.webp',
  'hero-render.webp',
  'logo.webp',
  'production.webp',
  'products-render.webp',
  'reference-cafe.webp',
  'reference-cup.webp',
  'reference-hero.webp',
  'facility-exterior.webp',
  'facility-floor.webp',
  'facility-machine.webp',
  'facility-packing.webp',
  'sample-plain.webp',
  'sample-ripple.webp',
  'sample-colour.webp',
  'sample-brand.webp',
  'sample-coffee.webp',
  'official-logo.webp'
]);

const publicDocuments = new Set([
  '/index.html',
  '/404.html',
  '/privacy.html',
  '/terms.html',
  '/robots.txt',
  '/favicon.svg',
  '/.well-known/security.txt',
  '/b2b.css',
  '/site-shell.css',
  '/sitemap.xml',

  // Product pages
  '/products.html',
  '/products/plain.html',
  '/products/printed.html',
  '/products/ripple.html',
  '/products/multicolour.html',

  // Business pages
  '/capabilities.html',
  '/quality.html',
  '/portfolio.html',
  '/facility.html',
  '/resources.html',
  '/contact.html',
  '/resources/yashica-product-guide.pdf',

  // Certificates page
  '/certificates.html',
  '/admin-panel.js',
  '/admin-panel.css',

  // Dolphin certificate
  '/certificates/dolphin-food-grade.pdf',
  '/certificates/dolphin-food-grade.webp',

  // FSSAI certificate
  '/certificates/fssai.pdf',
  '/certificates/fssai.webp',

  // GST certificate
  '/certificates/gst.pdf',
  '/certificates/gst.webp',

  // Pollution Control Board certificate
  '/certificates/kspcb-cfe.pdf',
  '/certificates/kspcb-cfe.webp',

  // Reliance certificate
  '/certificates/reliance-food-grade.pdf',
  '/certificates/reliance-food-grade.webp',

  // TNPL FSC certificate
  '/certificates/tnpl-fsc.pdf',
  '/certificates/tnpl-fsc.webp',

  // TNPL ISO certificate
  '/certificates/tnpl-iso.pdf',
  '/certificates/tnpl-iso.webp',

  // Udyam certificate
  '/certificates/udyam.pdf',
  '/certificates/udyam.webp'
]);

const typeMap = Object.freeze({
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.pdf': 'application/pdf'
});

// Strict public asset allowlist
const isApproved = (key) =>
  publicDocuments.has(key) ||
  (
    key.startsWith('/images/') &&
    knownImages.has(key.slice('/images/'.length))
  ) ||
  /^\/assets\/(?:index|three\.module)-[a-zA-Z0-9_-]{6,}\.(?:js|css)$/.test(key);

// Scan files without following symbolic links
function walk(dir) {
  return fs.readdirSync(dir, {
    withFileTypes: true
  }).flatMap((entry) => {
    const full = path.join(dir, entry.name);

    if (entry.isSymbolicLink()) {
      throw new Error(
        `Unexpected symlink in output: ${full}`
      );
    }

    return entry.isDirectory()
      ? walk(full)
      : entry.isFile()
      ? [full]
      : [];
  });
}

// Ensure Vite build exists
if (!fs.existsSync(root + '/index.html')) {
  throw new Error('Build dist/ with Vite first.');
}

// Block sensitive files and private configurations
const forbidden =
  /(?:^|\/)(?:\.env(?:\..*)?|\.git|\.htaccess|\.npmrc|backup|backups|\.DS_Store)(?:\/|$)|\.(?:map|bak|old|pem|key|p12|pfx|sql|sqlite|db)$/i;

// Exclude generated server files and Netlify headers
const files = walk(root).filter(f => {
  const rel = path.relative(root, f);

  return rel !== '_headers' &&
    !rel.startsWith('server' + path.sep);
});

// Reject unexpected or forbidden public files
const unexpected = files
  .map(f =>
    '/' + path.relative(root, f)
      .split(path.sep)
      .join('/')
  )
  .filter(key =>
    !isApproved(key) ||
    forbidden.test(key) ||
    !typeMap[path.extname(key)]
  );

if (unexpected.length) {
  throw new Error(
    'Refusing to package unexpected public files: ' +
    unexpected.join(', ')
  );
}

// Verify required public files
for (const key of [
  '/index.html',
  '/favicon.svg',
  '/404.html',
  '/privacy.html',
  '/terms.html',
  '/robots.txt',
  '/.well-known/security.txt'
]) {
  if (!files.some(f =>
    '/' + path.relative(root, f)
      .split(path.sep)
      .join('/') === key
  )) {
    throw new Error(
      'Missing expected public file ' + key
    );
  }
}

// Apply Content Security Policy
let html = fs.readFileSync(
  root + '/index.html',
  'utf8'
);

html = html.replace(
  /<meta\s+http-equiv="Content-Security-Policy"\s+content="[^"]*"\s*\/?\s*>/gi,
  ''
);

// frame-ancestors is supported through HTTP headers only
const metaCsp = csp.replace(
  /; frame-ancestors 'none'/g,
  ''
);

html = html.replace(
  '<head>',
  '<head><meta http-equiv="Content-Security-Policy" content="' +
  metaCsp.replaceAll('"', '&quot;') +
  '">'
);

fs.writeFileSync(root + '/index.html', html);

// Package explicitly approved public assets
const assets = Object.create(null);

for (const file of files) {
  const key =
    '/' + path.relative(root, file)
      .split(path.sep)
      .join('/');

  if (!isApproved(key)) {
    throw new Error(
      'Refused unexpected build file: ' + key
    );
  }

  assets[key] = [
    fs.readFileSync(file).toString('base64'),
    typeMap[path.extname(key)]
  ];
}

const publicPaths = Object.keys(assets);

// Generate secure static Worker
const worker = `const assets=${JSON.stringify(assets)};
const security=${JSON.stringify(securityHeaders)};

export default {
  async fetch(request) {

    // Only GET and HEAD requests are allowed
    if (
      request.method !== 'GET' &&
      request.method !== 'HEAD'
    ) {
      return new Response(null, {
        status: 405,
        headers: {
          ...security,
          Allow: 'GET, HEAD',
          'Cache-Control': 'no-store'
        }
      });
    }

    let key;

    try {
      const url = new URL(request.url);

      key = url.pathname === '/'
        ? '/index.html'
        : url.pathname;

    } catch {
      return new Response(null, {
        status: 400,
        headers: {
          ...security,
          'Cache-Control': 'no-store'
        }
      });
    }

    // Never expose unknown filesystem paths
    const found =
      Object.hasOwn(assets, key) &&
      key !== '/404.html';

    const [data, type] = found
      ? assets[key]
      : assets['/404.html'];

    const immutable =
      found && key.startsWith('/assets/');

    const headers = {
      ...security,
      'Content-Type': type,

      'Cache-Control': found
        ? (
            immutable
              ? 'public, max-age=31536000, immutable'
              : 'no-cache, max-age=0'
          )
        : 'no-store',

      ...(found ? {} : {
        'X-Robots-Tag': 'noindex'
      })
    };

    return new Response(
      request.method === 'HEAD'
        ? null
        : Uint8Array.from(
            atob(data),
            c => c.charCodeAt(0)
          ),
      {
        status: found ? 200 : 404,
        headers
      }
    );
  }
};
`;

// Write generated Worker
fs.mkdirSync(root + '/server', {
  recursive: true
});

fs.writeFileSync(
  root + '/server/index.js',
  worker
);

// Generate Netlify security headers
fs.writeFileSync(
  root + '/_headers',
  '/*\n' +
  Object.entries(securityHeaders)
    .map(([k, v]) => '  ' + k + ': ' + v)
    .join('\n') +
  '\n'
);

console.log(
  'Packaged ' +
  publicPaths.length +
  ' explicitly approved public files, Worker, headers and real 404.'
);
