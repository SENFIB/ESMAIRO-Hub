import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const root='android/hub/app/src/main/';
test('incoming calls use silent high-importance full-screen notifications with protected actions',()=>{
  const n=read(root+'java/com/esmairo/hub/CallNotification.kt'), m=read(root+'AndroidManifest.xml');
  assert.match(m,/android.permission.USE_FULL_SCREEN_INTENT/);
  assert.match(m,/CallNotificationReceiver" android:exported="false/);
  assert.match(m,/android:showWhenLocked="true"/);
  assert.match(n,/IMPORTANCE_HIGH/);assert.match(n,/setSound\(null, null\)/);
  assert.match(n,/setFullScreenIntent\(open, true\)/);assert.match(n,/CallStyle\.forIncomingCall/);
  assert.match(n,/FLAG_IMMUTABLE/);assert.match(n,/esmairo-call:\$token\/\$code/);
  assert.match(n,/call\.state != Call\.STATE_RINGING/);assert.match(n,/callToken/);
});
test('call alerts fire on transition to ringing and settings do not set a default dialer',()=>{
  const s=read(root+'java/com/esmairo/hub/EsmairoInCallService.kt');
  const a=read(root+'java/com/esmairo/hub/InCallActivity.kt');
  const h=read(root+'java/com/esmairo/hub/HubWebActivity.kt');
  assert.match(s,/state == Call.STATE_RINGING && alertedCall !== call/);
  assert.match(s,/CallNotification\.cancel/);assert.match(a,/setShowWhenLocked\(true\)/);assert.match(a,/setTurnScreenOn\(true\)/);
  const settings=h.split('fun openIncomingCallSettings()')[1].split('fun placeCall(number: String)')[0];
  assert.match(settings,/canUseFullScreenIntent/);assert.doesNotMatch(settings,/setDefaultDialer/);
});
test('in-call layout remains scrollable on short screens with accessible call controls',()=>{
  const a=read(root+'java/com/esmairo/hub/InCallActivity.kt');
  assert.match(a,/screenHeightDp in 1\.\.680/);assert.match(a,/android\.widget\.ScrollView/);
  assert.match(a,/isFillViewport = true/);assert.match(a,/root\.addView\(actRow\)/);
  assert.match(a,/currentCall\?\.answer\(VideoProfile\.STATE_AUDIO_ONLY\)/);
  assert.match(a,/c\.reject\(false, null\)/);
});
