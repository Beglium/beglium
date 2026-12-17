// Adds a content hash to the asset links in every HTML page, e.g.
//   ../assets/app.js  ->  ../assets/app.js?v=3f2a9c1b
// Browsers may cache assets for hours; a new hash forces them to fetch the new
// version right after a deploy. Run before every deploy: `npm run stamp`.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('../public/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const assets = ['assets/app.js', 'assets/style.css', 'assets/register.js'];
const hashes = Object.fromEntries(
  assets.map(a => [a, createHash('sha256').update(readFileSync(join(root, a))).digest('hex').slice(0, 10)])
);

function htmlFiles(dir) {
  return readdirSync(dir).flatMap(name => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? htmlFiles(p) : name.endsWith('.html') ? [p] : [];
  });
}

for (const file of htmlFiles(root)) {
  let html = readFileSync(file, 'utf8');
  const before = html;
  for (const [asset, hash] of Object.entries(hashes)) {
    const name = asset.replace('assets/', '');
    const re = new RegExp(`(assets/${name.replace('.', '\\.')})(\\?v=[0-9a-f]+)?(")`, 'g');
    html = html.replace(re, `$1?v=${hash}$3`);
  }
  if (html !== before) {
    writeFileSync(file, html);
    console.log('stamped', file.slice(root.length));
  }
}
console.log(hashes);
