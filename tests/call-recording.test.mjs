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

test('automatic recording checks exclusions before every automatic mode', () => {
  const policy=read(native+'CallRecordingPolicy.kt'), ui=read(native+'CallRecordingSettingsActivity.kt');
  assert.match(policy,/excluded\(c\)\.any \{ sameNumber\(it, number\) \}\) return false/);
  assert.match(ui,/CallRecordingPolicy\.addExcluded/);
  assert.match(ui,/CallRecordingPolicy\.removeExcluded/);
  assert.match(ui,/addNumberDialog\(true\)/);
});

test('in-call screen looks up contacts and supports hold and touch tones', () => {
  const activity=read(native+'InCallActivity.kt');
  assert.match(activity,/PhoneLookup\.CONTENT_FILTER_URI/);
  assert.match(activity,/PhoneLookup\.PHOTO_THUMBNAIL_URI/);
  assert.match(activity,/PRESENTATION_ALLOWED/);
  assert.match(activity,/CAPABILITY_HOLD/);
  assert.match(activity,/call\.unhold\(\)/);
  assert.match(activity,/playDtmfTone/);
  assert.match(activity,/stopDtmfTone/);
});

test('recording settings present explicit modes, exclusions and file controls with warnings', () => {
  const ui=read(native+'CallRecordingSettingsActivity.kt');
  assert.match(ui,/modes\.forEachIndexed/);
  assert.match(ui,/R\.string\.rec_disclaimer/);
  assert.match(ui,/R\.string\.rec_auto_limit/);
  assert.match(ui,/R\.string\.rec_excluded_desc/);
  assert.match(ui,/CallRecordingPolicy\.addNumber/);
  assert.match(ui,/CallRecordingPolicy\.removeNumber/);
  assert.match(ui,/CallRecordingPolicy\.addExcluded/);
  assert.match(ui,/CallRecordingPolicy\.removeExcluded/);
  assert.match(ui,/R\.string\.rec_play/);
  assert.match(ui,/R\.string\.rec_delete_confirm/);
});
