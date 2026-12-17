# Generates a permanent RSA-2048 Android release keystore OUTSIDE Git
# and uploads the 4 signing secrets to GitHub Actions (requires `gh auth login` and JDK `keytool`).
param(
  [string]$OutPath = "$env:USERPROFILE\esmairo-release.jks",
  [string]$Alias = "esmairo-hub"
)
$ErrorActionPreference = "Stop"

if (-not (Test-Path $OutPath)) {
  $p1 = Read-Host "Enter NEW keystore password (min 6 chars, SAVE IT SAFELY!)" -AsSecureString
  $p2 = Read-Host "Confirm password" -AsSecureString
  $pass = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($p1))
  $pass2 = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($p2))
  if ($pass -ne $pass2) { throw "Passwords do not match." }
  if ($pass.Length -lt 6) { throw "Password must be at least 6 characters." }
  keytool -genkeypair -v -keystore $OutPath -storetype JKS -alias $Alias -keyalg RSA -keysize 2048 -validity 10000 -storepass $pass -keypass $pass -dname "CN=ESMAIRO Hub,O=ESMAIRO,C=IR"
  $b64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes($OutPath))
  gh secret set ANDROID_KEYSTORE_BASE64 --body $b64
  gh secret set ANDROID_KEYSTORE_PASSWORD --body $pass
  gh secret set ANDROID_KEY_ALIAS --body $Alias
  gh secret set ANDROID_KEY_PASSWORD --body $pass
  Write-Host "Done! All 4 GitHub Actions secrets are set." -ForegroundColor Green
  Write-Host "IMPORTANT: Back up $OutPath and your password securely outside the repo!" -ForegroundColor Yellow
} else {
  Write-Host "Keystore already exists at: $OutPath" -ForegroundColor Cyan
}
