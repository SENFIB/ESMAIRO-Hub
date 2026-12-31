#!/usr/bin/env bash
# Inspect downloaded release assets, not a locally rebuilt or split APK.
set -euo pipefail
root=${1:?APK directory required}
sdk=${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}
[[ -n "$sdk" ]] || { echo 'Android SDK not found'; exit 1; }
build_tools=$(find "$sdk/build-tools" -mindepth 1 -maxdepth 1 -type d -printf '%f\n' | sort -V | tail -n 1)
aapt="$sdk/build-tools/$build_tools/aapt"
apksigner="$sdk/build-tools/$build_tools/apksigner"
for label in latest previous older; do
  apk="$root/$label/esmairo-output.apk"
  echo "===== $label APK ====="
  test -s "$apk"
  wc -c < "$apk"
  sha256sum "$apk"
  unzip -tqq "$apk"
  metadata=$("$aapt" dump badging "$apk" | grep -E '^(package:|sdkVersion:|targetSdkVersion:|native-code:|application-label:|launchable-activity:)')
  echo "$metadata"
  echo "::notice title=$label APK metadata::${metadata//$'\n'/%0A}"
  signing=$("$apksigner" verify --verbose --print-certs "$apk")
  echo "$signing"
  echo "::notice title=$label APK signing::${signing//$'\n'/%0A}"
  echo "::notice title=$label APK integrity::ZIP integrity passed; bytes=$(wc -c < "$apk"); sha256=$(sha256sum "$apk" | cut -d' ' -f1)"
  "$apksigner" verify --print-certs "$apk" | grep 'certificate SHA-256 digest:' > "$root/$label.cert"
  python3 - "$apk" <<'PY'
import sys, zipfile
from collections import Counter
with zipfile.ZipFile(sys.argv[1]) as z:
    names=z.namelist()
    assert 'AndroidManifest.xml' in names and 'classes.dex' in names, 'APK missing manifest or primary dex'
    libs=Counter(x.split('/')[1] for x in names if x.startswith('lib/') and x.endswith('.so') and len(x.split('/')) == 3)
    print('Native libraries by ABI:', dict(sorted(libs.items())))
    print('::notice title=Native ABI libraries::' + str(dict(sorted(libs.items()))))
PY
done
echo '===== certificate comparison ====='
for label in previous older; do
  if cmp -s "$root/latest.cert" "$root/$label.cert"; then
    echo "::notice title=Signer comparison::latest vs $label: SAME signing certificate"
  else
    echo "::warning title=Signer comparison::latest vs $label: DIFFERENT signing certificate; in-place upgrade would fail without an authorized signing lineage"
  fi
done
