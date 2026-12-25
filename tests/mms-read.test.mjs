import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const activity=readFileSync(new URL('../android/hub/app/src/main/java/com/esmairo/hub/HubWebActivity.kt',import.meta.url),'utf8');
const comms=readFileSync(new URL('../renderer/comms.js',import.meta.url),'utf8');
test('stored MMS reader is permission guarded, bounded and read-only',()=>{
  const body=activity.split('fun loadStoredMmsAsync(requestId: String)')[1].split('fun placeCall(number: String)')[0];
  assert.match(body,/READ_SMS/); assert.match(body,/result.length\(\) < 100/); assert.match(body,/parts.length\(\) < 20/);
  assert.doesNotMatch(body,/contentResolver\.(insert|update|delete)/);
  assert.match(body,/rawId\.toLongOrNull/); assert.match(body,/FLAG_GRANT_READ_URI_PERMISSION/);
  assert.match(comms,/New MMS reception and sending are not supported/);
  assert.match(comms,/this app does not yet receive MMS/i);
});
