#!/usr/bin/env bash
# Emulator only: test the exact published assets. Never touches a user's device.
set -u -o pipefail
root=${1:?APK directory required}
pkg=com.esmairo.hub
adb wait-for-device
printf 'Emulator SDK: '; adb shell getprop ro.build.version.sdk
printf 'Emulator ABIs: '; adb shell getprop ro.product.cpu.abilist
check_launcher_entries() {
  echo '===== launcher activities for Hub ====='
  local entries
  entries=$(adb shell cmd package query-activities --brief -a android.intent.action.MAIN -c android.intent.category.LAUNCHER "$pkg" | tr -d '\r') || return 1
  printf '%s\n' "$entries"
  [[ $(printf '%s\n' "$entries" | grep -c "$pkg/") == 1 ]] || return 1
  printf '%s\n' "$entries" | grep -q "$pkg/.*HubWebActivity" || return 1
  ! printf '%s\n' "$entries" | grep -Eq 'MessagesLauncher|PhoneLauncher|BrowserLauncher|DownloadsLauncher'
}
launcher_upgrade=1
launcher_clean=1
echo '===== install previous APK ====='
adb install "$root/previous/esmairo-output.apk" 2>&1 | tee /tmp/esmairo-previous-install.log
previous=${PIPESTATUS[0]}
upgrade=1
if [[ $previous == 0 ]]; then
  echo '===== upgrade previous to latest without uninstall ====='
  adb install -r "$root/latest/esmairo-output.apk" 2>&1 | tee /tmp/esmairo-upgrade-install.log
  upgrade=${PIPESTATUS[0]}
  adb shell dumpsys package "$pkg" | grep -E 'versionCode=|versionName=' | head -n 4 || true
  if [[ $upgrade == 0 ]] && check_launcher_entries; then launcher_upgrade=0; fi
fi
echo '===== clean install of latest APK on emulator ====='
adb uninstall "$pkg" >/dev/null 2>&1 || true
adb install "$root/latest/esmairo-output.apk" 2>&1 | tee /tmp/esmairo-clean-install.log
clean=${PIPESTATUS[0]}
if [[ $clean == 0 ]]; then
  adb shell dumpsys package "$pkg" | grep -E 'versionCode=|versionName=' | head -n 4 || true
  if check_launcher_entries; then launcher_clean=0; fi
fi
launch=1
if [[ $clean == 0 ]]; then
  echo '===== launch latest APK on emulator ====='
  adb logcat -c
  launch_output=$(adb shell am start -W -n "$pkg/.HubWebActivity" 2>&1 | tr -d '\r')
  echo "$launch_output"
  sleep 8
  pid=$(adb shell pidof "$pkg" | tr -d '\r')
  if [[ "$launch_output" == *"Status: ok"* && -n "$pid" ]]; then launch=0; fi
  echo "::notice title=Emulator launch::status=$launch pid=$pid"
fi
printf 'previous=%s upgrade=%s clean=%s\n' "$previous" "$upgrade" "$clean"
for part in previous upgrade clean; do
  f="/tmp/esmairo-$part-install.log"
  if [[ -f $f ]]; then value=$(cat "$f"); echo "::notice title=Emulator $part install::${value//$'\n'/%0A}"; fi
done
echo "::notice title=Emulator status::previous=$previous upgrade=$upgrade clean=$clean"
printf 'launcher_upgrade=%s launcher_clean=%s\n' "$launcher_upgrade" "$launcher_clean"
[[ $previous == 0 && $upgrade == 0 && $clean == 0 && $launcher_upgrade == 0 && $launcher_clean == 0 && $launch == 0 ]]
