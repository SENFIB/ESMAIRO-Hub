import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import pngToIco from 'png-to-ico';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const source = path.join(root, 'public', 'admin-icon.svg');
const svg = await fs.readFile(source);
const master = await sharp(svg, { density: 384 }).resize(512, 512).png().toBuffer();

const desktopBuild = path.join(root, 'apps', 'admin-desktop', 'build');
await fs.mkdir(desktopBuild, { recursive: true });
await fs.writeFile(path.join(desktopBuild, 'admin-icon.ico'), await pngToIco(master));
await sharp(master).png().toFile(path.join(desktopBuild, 'admin-icon.png'));

const res = path.join(root, 'apps', 'admin-mobile', 'android', 'app', 'src', 'main', 'res');
const densities = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
for (const [density, size] of Object.entries(densities)) {
  const folder = path.join(res, `mipmap-${density}`);
  await fs.mkdir(folder, { recursive: true });
  const output = path.join(folder, 'ic_launcher.png');
  const round = path.join(folder, 'ic_launcher_round.png');
  await sharp(master).resize(size, size).png().toFile(output);
  await fs.copyFile(output, round);
  await sharp(master).resize(size, size).png().toFile(path.join(folder, 'ic_launcher_foreground.png'));
}
const values = path.join(res, 'values');
await fs.mkdir(values, { recursive: true });
await fs.writeFile(path.join(values, 'ic_launcher_background.xml'), `<?xml version="1.0" encoding="utf-8"?>
<resources><color name="ic_launcher_background">#b8902a</color></resources>
`);
console.log('Generated ESMAIRO Party Admin Windows and Android icons.');
