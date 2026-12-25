import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const sms = read('../android/hub/app/src/main/java/com/esmairo/hub/SmsNotification.kt');
const deliver = read('../android/hub/app/src/main/java/com/esmairo/hub/SmsDeliverReceiver.kt');
const manifest = read('../android/hub/app/src/main/AndroidManifest.xml');

test('SMS notifications use a monochrome icon and isolated per-message actions', () => {
  assert.match(sms, /setSmallIcon\(R\.drawable\.ic_notification_sms\)/);
  assert.match(sms, /RemoteInput\.Builder/);
  assert.match(sms, /FLAG_MUTABLE/);
  assert.match(sms, /ACTION_READ/);
  assert.match(sms, /ACTION_DELETE/);
  assert.match(sms, /ContentUris\.withAppendedId\(Telephony\.Sms\.CONTENT_URI, id\)/);
  assert.match(sms, /Telephony\.Sms\.getDefaultSmsPackage/);
  assert.match(sms, /result != Activity\.RESULT_OK/);
  assert.match(deliver, /SmsNotification\.post\(context, id, addr, text\)/);
  assert.match(manifest, /android:name="\.SmsNotificationActionReceiver" android:exported="false"/);
});
