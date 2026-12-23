import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../'+p, import.meta.url), 'utf8');
const native = 'android/hub/app/src/main/java/com/esmairo/hub/';

test('call recording is microphone-only, opt-in, visible and app-private', () => {
  const manifest=read('android/hub/app/src/main/AndroidManifest.xml');
  const svc=read(native+'CallRecordingService.kt'), activity=read(native+'InCallActivity.kt');
  assert.match(manifest,/android.permission.RECORD_AUDIO/);
  assert.match(manifest,/foregroundServiceType="microphone"/);
  assert.match(svc,/MediaRecorder.AudioSource.MIC/);
  assert.doesNotMatch(svc,/AudioSource\.(VOICE_CALL|VOICE_UPLINK|VOICE_DOWNLINK)/);
  assert.match(svc,/noBackupFilesDir/);
  assert.match(svc,/setOngoing\(true\)/);
  assert.match(svc,/addAction\(0, getString\(R.string.rec_stop\)/);
  assert.match(activity,/R.string.rec_call_warning/);
  assert.match(activity,/checkSelfPermission\(Manifest.permission.RECORD_AUDIO\)/);
  assert.match(activity,/Lifecycle.State.RESUMED/);
});

test('recording rules default to manual and fail closed on contact permission or lookup failure', () => {
  const policy=read(native+'CallRecordingPolicy.kt');
  assert.match(policy,/getString\("mode", MANUAL\)/);
  assert.match(policy,/READ_CONTACTS.*PERMISSION_GRANTED\) return null/);
  assert.match(policy,/UNKNOWN -> isUnknown\(c, number\) == true/);
  assert.match(policy,/UNKNOWN_SELECTED -> selected \|\| isUnknown\(c, number\) == true/);
  assert.match(policy,/left == right/);
  assert.match(read(native+'EsmairoInCallService.kt'),/stopService\(Intent\(this@EsmairoInCallService, CallRecordingService::class.java\)\)/);
});
