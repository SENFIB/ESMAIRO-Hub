import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import pngToIco from 'png-to-ico';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../');
const svg = await fs.readFile(path.join(root, 'public', 'admin-icon.svg'));
const png = await sharp(svg, { density: 384 }).resize(512, 512).png().toBuffer();
const build = path.join(here, '..', 'build');
await fs.mkdir(build, { recursive: true });
await fs.writeFile(path.join(build, 'admin-icon.ico'), await pngToIco(png));
await sharp(png).png().toFile(path.join(build, 'admin-icon.png'));
console.log('Generated ESMAIRO Party Admin Windows icon.');
