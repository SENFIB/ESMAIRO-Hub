import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = path => readFileSync(new URL(path, import.meta.url),'utf8');
const root = '../android/hub/app/src/main/';
test('four Android launcher aliases have distinct adaptive icons and route to Hub', () => {
 const manifest=read(root+'AndroidManifest.xml'); const activity=read(root+'java/com/esmairo/hub/HubWebActivity.kt');
 const routes=[['Messages','essms'],['Phone','esphone'],['Browser','browser'],['Downloads','downloads']];
 const icons=[];
 for (const [name,target] of routes) {
   assert.match(manifest,new RegExp(`android:name="\\.${name}Launcher" android:targetActivity="\\.HubWebActivity"`));
   assert.ok(activity.includes(`"$packageName.${name}Launcher" -> "${target}"`));
   const nameLower=name.toLowerCase();
   assert.match(read(root+`res/mipmap-anydpi-v26/ic_module_${nameLower}.xml`), /<adaptive-icon/);
   const vector=read(root+`res/drawable/ic_module_${nameLower}_foreground.xml`);
   assert.match(vector, /<vector/); icons.push(vector);
 }
 assert.equal(new Set(icons).size,4);
 assert.match(activity,/val aliasTab = moduleAliasTab\(intent\)/);
});
test('launcher aliases do not declare nonexistent or unconfirmed roles', () => {
 const manifest=read(root+'AndroidManifest.xml');
 assert.doesNotMatch(manifest,/ROLE_DOWNLOAD|DEFAULT_DOWNLOAD/);
 assert.match(read(root+'java/com/esmairo/hub/HubWebActivity.kt'),/createRequestRoleIntent\(RoleManager\.ROLE_SMS\)/);
 assert.match(read(root+'java/com/esmairo/hub/HubWebActivity.kt'),/createRequestRoleIntent\(RoleManager\.ROLE_DIALER\)/);
});
