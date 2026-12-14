import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const project = path.join(here, '..', 'android');
const javaRoot = path.join(project, 'app', 'src', 'main', 'java', 'com', 'esmairo', 'hub');
const sourceRoot = path.join(root, 'apps', 'hub-mobile', 'native', 'android', 'app', 'src', 'main', 'java', 'com', 'esmairo', 'hub');
await fs.mkdir(javaRoot, { recursive: true });
for (const name of ['HubNativePlugin.java', 'MainActivity.java']) {
  await fs.copyFile(path.join(sourceRoot, name), path.join(javaRoot, name));
}
const manifest = path.join(project, 'app', 'src', 'main', 'AndroidManifest.xml');
let xml = await fs.readFile(manifest, 'utf8');
if (!xml.includes('<queries>')) {
  xml = xml.replace(/(<manifest[^>]*>)/, `$1\n    <queries>\n        <intent>\n            <action android:name="android.intent.action.MAIN" />\n            <category android:name="android.intent.category.LAUNCHER" />\n        </intent>\n    </queries>`);
}
const mediaPermissions = [
  '<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />',
  '<uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />',
  '<uses-permission android:name="android.permission.READ_MEDIA_VIDEO" />',
  '<uses-permission android:name="android.permission.READ_MEDIA_VISUAL_USER_SELECTED" />'
];
for (const permission of mediaPermissions) {
  const name = permission.match(/android:name="([^"]+)"/)[1];
  if (!xml.includes(name)) xml = xml.replace('</manifest>', `    ${permission}\n</manifest>`);
}
await fs.writeFile(manifest, xml);
console.log('Installed ESMAIRO Hub Android app, folder-picker, gallery, and secure-license bridges.');
