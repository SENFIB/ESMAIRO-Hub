#!/usr/bin/env bash
set -euo pipefail

# Generates a permanent RSA-2048 Android release keystore OUTSIDE Git
# and uploads the 4 signing secrets to GitHub Actions (requires `gh auth login`).

OUT="${1:-$HOME/esmairo-release.jks}"
ALIAS="${ANDROID_KEY_ALIAS:-esmairo-hub}"

if [ -f "$OUT" ]; then
  echo "Keystore already exists at: $OUT (reusing it!)"
else
  read -r -s -p "Enter NEW keystore password (min 6 chars, SAVE IT SAFELY!): " STORE_PASS
  echo ""
  read -r -s -p "Confirm password: " STORE_PASS2
  echo ""
  [ "$STORE_PASS" = "$STORE_PASS2" ] || { echo "Passwords do not match!"; exit 1; }
  [ "${#STORE_PASS}" -ge 6 ] || { echo "Password must be at least 6 characters."; exit 1; }
  keytool -genkeypair -v \
    -keystore "$OUT" \
    -storetype JKS \
    -alias "$ALIAS" \
    -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass "$STORE_PASS" -keypass "$STORE_PASS" \
    -dname "CN=ESMAIRO Hub,O=ESMAIRO,C=IR"
  echo "Created keystore: $OUT"
  B64="$(base64 < "$OUT" | tr -d '\n')"
  gh secret set ANDROID_KEYSTORE_BASE64 --body "$B64"
  gh secret set ANDROID_KEYSTORE_PASSWORD --body "$STORE_PASS"
  gh secret set ANDROID_KEY_ALIAS --body "$ALIAS"
  gh secret set ANDROID_KEY_PASSWORD --body "$STORE_PASS"
  echo "Done! All 4 GitHub Actions secrets are set."
  echo "IMPORTANT: Back up $OUT and your password securely outside the repo!"
fi
