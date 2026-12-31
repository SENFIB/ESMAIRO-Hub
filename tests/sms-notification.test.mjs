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
  assert.match(sms, /DefaultSmsRole\.isHeld/);
  assert.match(read('../android/hub/app/src/main/java/com/esmairo/hub/DefaultSmsRole.kt'), /isRoleHeld\(RoleManager\.ROLE_SMS\)/);
  assert.match(sms, /result != Activity\.RESULT_OK/);
  assert.match(deliver, /SmsNotification\.post\(context, id, addr, text\)/);
  assert.match(manifest, /android:name="\.SmsNotificationActionReceiver" android:exported="false"/);
});

test('SMS role checks and shortcut exit use the same source and preserve nested back navigation', () => {
  const role = read('../android/hub/app/src/main/java/com/esmairo/hub/DefaultSmsRole.kt');
  const spam = read('../android/hub/app/src/main/java/com/esmairo/hub/SmsSpamScheduler.kt');
  const native = read('../android/hub/app/src/main/java/com/esmairo/hub/HubWebActivity.kt');
  const app = read('../renderer/app.js');
  assert.match(role, /isRoleHeld\(RoleManager\.ROLE_SMS\)/);
  assert.match(role, /Telephony\.Sms\.getDefaultSmsPackage/);
  assert.match(spam, /DefaultSmsRole\.isHeld\(c\)/);
  assert.match(native, /isDefaultSmsApp\(\): Boolean = DefaultSmsRole\.isHeld\(this\)/);
  assert.match(native, /clean == "shortcut_exit"/);
  assert.match(app, /inner\._handleBack\(\).*return 'handled';[\s\S]*__esmairoShortcutRoot === tab/);
});

test('unsupported incoming MMS alerts without exposing its carrier payload', () => {
  const receiver = read('../android/hub/app/src/main/java/com/esmairo/hub/MmsDeliverReceiver.kt');
  assert.match(receiver, /WAP_PUSH_DELIVER/);
  assert.match(receiver, /ACTION_MANAGE_DEFAULT_APPS_SETTINGS/);
  assert.match(receiver, /mms_alert_body/);
  assert.doesNotMatch(receiver, /getByteArrayExtra|Log\./);
  assert.match(read('../renderer/comms.js'), /cm-mms-warning/);
});

test('tool shortcuts and contact photos are constrained to local validated data', () => {
  const native = read('../android/hub/app/src/main/java/com/esmairo/hub/HubWebActivity.kt');
  const app = read('../renderer/app.js');
  assert.match(native, /fun pinToolShortcut\(tool: String, label: String\)/);
  assert.match(native, /isRequestPinShortcutSupported/);
  assert.match(native, /__esmairo_contact_photo/);
  assert.match(native, /READ_CONTACTS[\s\S]*openContactPhotoInputStream/);
  assert.match(app, /pinToolShortcut\(key, t\(key === 'video' \|\| key === 'music' \? 'player' : key\)\)/);
  assert.match(app, /__esmairoShortcutRoot === tab && TOOL_KEYS\.has\(tab\)/);
});

test('automatic SMS deletion fails closed while safeguards are incomplete', () => {
  const s = read('../android/hub/app/src/main/java/com/esmairo/hub/SmsSpamScheduler.kt');
  assert.match(s, /private const val SAFETY_PAUSED = true/);
  assert.match(s, /a\.cancel\(p\)[\s\S]*if \(SAFETY_PAUSED\) return/);
  assert.match(s, /fun schedule\([\s\S]*?if \(SAFETY_PAUSED\) return/);
  assert.match(s, /fun incoming\([\s\S]*?if \(SAFETY_PAUSED\) return/);
  assert.match(s, /fun execute\([\s\S]*?if \(SAFETY_PAUSED\) \{ arm\(c\); return \}/);
  assert.match(s, /SAFETY_PAUSED && minutes != 0L/);
});

test('notification identities use the complete SMS ID and multipart callbacks are idempotent', () => {
  assert.match(sms, /notificationTag\(id: Long\) = "sms:\$id"/);
  assert.match(sms, /cancel\(notificationTag\(id\), 0\)/);
  assert.match(sms, /notify\(notificationTag\(id\), 0/);
  assert.match(sms, /part !in 0 until total/);
  assert.match(sms, /completed\.optInt\(i, -1\) == part\) return/);
  assert.match(sms, /total - completed\.length\(\)/);
});

test('outgoing SMS waits for idempotent per-part modem callbacks rather than claiming immediate send', () => {
  const outgoing = read('../android/hub/app/src/main/java/com/esmairo/hub/SmsOutgoing.kt');
  const native = read('../android/hub/app/src/main/java/com/esmairo/hub/HubWebActivity.kt');
  const headless = read('../android/hub/app/src/main/java/com/esmairo/hub/HeadlessSmsSendService.kt');
  const ui = read('../renderer/comms.js');
  assert.match(manifest, /android:name="\.SmsOutgoingReceiver" android:exported="false"/);
  assert.match(outgoing, /MESSAGE_TYPE_OUTBOX/);
  assert.match(outgoing, /sendMultipartTextMessage\(address, null, parts, callbacks, null\)/);
  assert.match(outgoing, /done\.optInt\(i, -1\) == part\) return/);
  assert.match(outgoing, /result != Activity\.RESULT_OK/);
  assert.match(outgoing, /MESSAGE_TYPE_FAILED/);
  assert.match(native, /SmsOutgoing\.enqueue\(this, sm, clean, body, subId\)/);
  assert.doesNotMatch(native, /pendingSmsTo|pendingSmsBody/);
  assert.match(headless, /uri\?\.scheme in listOf\("sms", "smsto"\)/);
  assert.match(ui, /SMS queued; waiting for the mobile network/);
  assert.doesNotMatch(ui, /smsAll\.unshift\(\{ id: 'tmp_'/);
});
