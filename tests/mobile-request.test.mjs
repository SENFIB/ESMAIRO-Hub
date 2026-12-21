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
  assert.match(app, /seekTrue\(ak, e\.seekTime\)/);
});
