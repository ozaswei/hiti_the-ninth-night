// Rebuild the offline, single-file preview from the repository.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const html = read('index.html')
  .replace(/<link rel="stylesheet" href="(src\/[^"]+\.css)">/g,
    (_, path) => '<style>' + read(path) + '</style>')
  .replace(/src="(assets\/[^"]+\.png)"/g,
    (_, path) => 'src="data:image/png;base64,' + readFileSync(new URL(path, root)).toString('base64') + '"')
  .replace(/<script src="(src\/[^"]+\.js)"><\/script>/g,
    (_, path) => '<script>' + read(path) + '</script>')
  .replaceAll('</script><script>', '\n');
if (/\b(?:href|src)="(?:src|assets)\//.test(html)) throw Error('Unpacked local reference');
mkdirSync(new URL('dist/', root), { recursive: true });
writeFileSync(new URL('dist/HITI-The-Ninth-Night.html', root), html);
console.log('Created dist/HITI-The-Ninth-Night.html');
