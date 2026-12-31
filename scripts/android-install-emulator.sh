#!/usr/bin/env bash
# Emulator only: test the exact published assets. Never touches a user's device.
set -u -o pipefail
root=${1:?APK directory required}
pkg=com.esmairo.hub
adb wait-for-device
printf 'Emulator SDK: '; adb shell getprop ro.build.version.sdk
printf 'Emulator ABIs: '; adb shell getprop ro.product.cpu.abilist
echo '===== install previous APK ====='
adb install "$root/previous/esmairo-output.apk" 2>&1 | tee /tmp/esmairo-previous-install.log
previous=${PIPESTATUS[0]}
upgrade=1
if [[ $previous == 0 ]]; then
  echo '===== upgrade previous to latest without uninstall ====='
  adb install -r "$root/latest/esmairo-output.apk" 2>&1 | tee /tmp/esmairo-upgrade-install.log
  upgrade=${PIPESTATUS[0]}
  adb shell dumpsys package "$pkg" | grep -E 'versionCode=|versionName=' | head -n 4 || true
fi
echo '===== clean install of latest APK on emulator ====='
adb uninstall "$pkg" >/dev/null 2>&1 || true
adb install "$root/latest/esmairo-output.apk" 2>&1 | tee /tmp/esmairo-clean-install.log
clean=${PIPESTATUS[0]}
if [[ $clean == 0 ]]; then adb shell dumpsys package "$pkg" | grep -E 'versionCode=|versionName=' | head -n 4 || true; fi
printf 'previous=%s upgrade=%s clean=%s\n' "$previous" "$upgrade" "$clean"
for part in previous upgrade clean; do
  f="/tmp/esmairo-$part-install.log"
  if [[ -f $f ]]; then value=$(cat "$f"); echo "::notice title=Emulator $part install::${value//$'\n'/%0A}"; fi
done
echo "::notice title=Emulator status::previous=$previous upgrade=$upgrade clean=$clean"
[[ $previous == 0 && $upgrade == 0 && $clean == 0 ]]
