import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const source = path.join(root, 'renderer');
const target = path.join(here, '..', 'www');
await fs.rm(target, { recursive: true, force: true });
await fs.mkdir(target, { recursive: true });
for (const entry of await fs.readdir(source, { withFileTypes: true })) {
  if (entry.isFile()) await fs.copyFile(path.join(source, entry.name), path.join(target, entry.name));
}
let html = await fs.readFile(path.join(target, 'index.html'), 'utf8');
html = html.replace('<script src="fx.js"></script>', '<script src="mobile-api.js"></script><script src="fx.js"></script>');
await fs.writeFile(path.join(target, 'index.html'), html);
await fs.copyFile(path.join(here, '..', 'mobile-api.js'), path.join(target, 'mobile-api.js'));
console.log('Prepared ESMAIRO Hub mobile renderer bundle.');
