import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const manifest = path.join(here, '..', 'android', 'app', 'src', 'main', 'AndroidManifest.xml');
let xml = await fs.readFile(manifest, 'utf8');
if (/android:usesCleartextTraffic\s*=/.test(xml)) {
  xml = xml.replace(/android:usesCleartextTraffic="[^"]*"/, 'android:usesCleartextTraffic="false"');
} else {
  xml = xml.replace('<application', '<application\n        android:usesCleartextTraffic="false"');
}
await fs.writeFile(manifest, xml);
console.log('Disabled cleartext HTTP in the Party Admin Android manifest.');
