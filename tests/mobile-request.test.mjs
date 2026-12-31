import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = p => readFileSync(new URL('../'+p, import.meta.url), 'utf8');
test('Persian prayer names and accessible settings shortcuts are present', () => {
  const tools = read('renderer/tools.js'), app = read('renderer/app.js');
  assert.match(tools, /fa: \{ fajr: 'صبح', sunrise: 'طلوع خورشید'/);
  assert.doesNotMatch(app, /!\['compass', 'qibla', 'pray'\]\.includes\(k\)/);
  assert.match(app, /\['pray', 'compass', 'qibla'\]\.map/);
});
test('Android browser exposes image actions without giving pages a bridge', () => {
  const actions = read('android/hub/app/src/main/java/com/esmairo/hub/BrowserImageActions.kt');
  assert.match(actions, /IMAGE_TYPE/); assert.match(actions, /DownloadManagerActivity/);
  assert.match(read('android/hub/app/src/main/java/com/esmairo/hub/HubWebActivity.kt'), /BrowserImageActions\.install/);
});
test('media session seeks with supported playback seek function', () => {
  const app = read('renderer/app.js');
  assert.match(app, /setActionHandler\('seekbackward'/); assert.match(app, /setActionHandler\('seekforward'/);
  assert.match(app, /seekTrue\(k, e\.seekTime\)/);
});
test('Android media notification exposes 10-second seek actions to Android 13 and earlier', () => {
  const native = read('android/hub/app/src/main/java/com/esmairo/hub/MusicNotification.kt');
  const app = read('renderer/app.js');
  assert.match(native, /onCustomAction/);
  assert.match(native, /CustomAction\.Builder\(BACK_10, backLabel, R\.drawable\.ic_replay_10\)/);
  assert.match(native, /CustomAction\.Builder\(FORWARD_10, forwardLabel, R\.drawable\.ic_forward_10\)/);
  assert.match(native, /BACK_10 -> send\("rewind"\)/);
  assert.match(native, /FORWARD_10 -> send\("forward"\)/);
  assert.match(app, /action === 'forward'\) seekTrue\('music', trueCur\('music'\) \+ 10\)/);
  assert.match(app, /action === 'rewind'\) seekTrue\('music', trueCur\('music'\) - 10\)/);
});

test('hardware keys are not globally stolen from other media sessions', () => {
  const main = read('main.js');
  assert.doesNotMatch(main, /globalShortcut\.register\(['"]Media(?:NextTrack|PreviousTrack|PlayPause)/);
  assert.match(read('renderer/app.js'), /if \(activeToolKey\(\) === 'browser'\) return;/);
});
test('Android Link invalidates existing tokens on PIN rotation and server stop', () => {
  const native = read('android/hub/app/src/main/java/com/esmairo/hub/HubWebActivity.kt');
  assert.match(native, /private val linkPairLock = Any\(\)/);
  assert.match(native, /fun linkRegenPin\(\): String \{\s*synchronized\(linkPairLock\) \{\s*linkPin = generateLinkPin\(\)\s*linkTokens\.clear\(\)/);
  assert.match(native, /if \(!linkRunning \|\| pinTry != linkPin\) null else/);
  assert.match(native, /synchronized\(linkPairLock\) \{ linkRunning = false; linkTokens\.clear\(\) \}/);
});

test('Android pairing rate-limit check and failure update share the same IP lock', () => {
  const s = readFileSync(new URL('../android/hub/app/src/main/java/com/esmairo/hub/HubWebActivity.kt', import.meta.url), 'utf8');
  const start=s.indexOf('if (path == "/api/pair" && method == "POST")');
  const end=s.indexOf('val authHdr',start);
  const block=s.slice(start,end);
  assert.match(block,/linkFailMap\.computeIfAbsent\(ip\)/);
  assert.match(block,/val tok = synchronized\(fails\) \{[\s\S]*fails\.size >= 5[\s\S]*synchronized\(linkPairLock\)[\s\S]*fails\.add\(now\)/);
});

test('Android Link sessions have absolute expiry and authenticated unpair', () => {
  const s=read('android/hub/app/src/main/java/com/esmairo/hub/HubWebActivity.kt');
  assert.match(s,/private fun linkSessionValid\(token: String\)/);
  assert.match(s,/age < 0L \|\| age >= 60L \* 60L \* 1000L/);
  assert.match(s,/if \(tok\.isEmpty\(\) \|\| !linkSessionValid\(tok\)\)/);
  assert.match(s,/"\/api\/unpair" -> \{[\s\S]*method != "POST"[\s\S]*linkTokens\.remove\(tok\)/);
});

test('Android clipboard requests acknowledge completed UI work and recheck authorization', () => {
  const s=read('android/hub/app/src/main/java/com/esmairo/hub/HubWebActivity.kt');
  const start=s.indexOf('"/api/clip" -> {'), end=s.indexOf('"/api/power" -> {',start);
  const clip=s.slice(start,end);
  assert.match(clip,/synchronized\(linkPairLock\)/);
  assert.match(clip,/!abandoned\.get\(\) && linkSessionValid\(tok\)/);
  assert.match(clip,/latch\.await\(1200, TimeUnit\.MILLISECONDS\)/);
  assert.match(clip,/!completed \|\| !applied -> sendJson\(503/);
  assert.match(clip,/!linkSessionValid\(tok\) -> sendJson\(401/);
  assert.doesNotMatch(s,/"Copied: \$txt"/);
});
