import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const svg = await fs.readFile(path.join(root, 'public', 'hub-icon.svg'));
const master = await sharp(svg, { density: 384 }).resize(512, 512).png().toBuffer();
const res = path.join(here, '..', 'android', 'app', 'src', 'main', 'res');
for (const [density, size] of Object.entries({ mdpi:48, hdpi:72, xhdpi:96, xxhdpi:144, xxxhdpi:192 })) {
  const folder = path.join(res, `mipmap-${density}`);
  await fs.mkdir(folder, { recursive: true });
  const file = path.join(folder, 'ic_launcher.png');
  await sharp(master).resize(size, size).png().toFile(file);
  await fs.copyFile(file, path.join(folder, 'ic_launcher_round.png'));
  await sharp(master).resize(size, size).png().toFile(path.join(folder, 'ic_launcher_foreground.png'));
}
const values = path.join(res, 'values');
await fs.mkdir(values, { recursive: true });
await fs.writeFile(path.join(values, 'ic_launcher_background.xml'), `<?xml version="1.0" encoding="utf-8"?>
<resources><color name="ic_launcher_background">#b8902a</color></resources>
`);
console.log('Generated ESMAIRO Hub Android launcher icons.');
