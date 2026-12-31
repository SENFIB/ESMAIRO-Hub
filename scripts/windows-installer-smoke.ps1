param(
  [Parameter(Mandatory=$true)][string]$Installer,
  [Parameter(Mandatory=$true)][string]$InstallDir
)
$ErrorActionPreference = 'Stop'
$installerPath = (Resolve-Path -LiteralPath $Installer).Path
if (Test-Path -LiteralPath $InstallDir) { throw 'Refusing to test over an existing installation' }
function Run-Bounded([string]$exe, [string[]]$arguments, [int]$seconds) {
  $process = Start-Process -FilePath $exe -ArgumentList $arguments -PassThru
  if (-not $process.WaitForExit($seconds * 1000)) {
    Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue
    throw "Process timed out after $seconds seconds: $exe"
  }
  $process.Refresh()
  if ($process.ExitCode -ne 0) { throw "Process failed ($($process.ExitCode)): $exe" }
}
# /S is NSIS silent mode; /D must be the final argument. Do not use /NCRC.
Run-Bounded $installerPath @('/S', "/D=$InstallDir") 180
Write-Host '::notice title=Installer smoke::Silent installer process succeeded'
$app = Join-Path $InstallDir 'ESMAIRO Hub.exe'
$uninstaller = Join-Path $InstallDir 'Uninstall ESMAIRO Hub.exe'
if (-not (Test-Path -LiteralPath $app) -or -not (Test-Path -LiteralPath $uninstaller)) {
  throw 'Installer exited successfully but application or uninstaller is absent'
}
$process = Start-Process -FilePath $app -WorkingDirectory $InstallDir -PassThru
try {
  Start-Sleep -Seconds 15
  $process.Refresh()
  if ($process.HasExited) { throw "Application exited during launch ($($process.ExitCode))" }
  Write-Host "::notice title=Installer smoke::Application process alive after 15 seconds: $($process.Id)"
} finally {
  # Electron has child processes; close only processes running from the test directory.
  Get-CimInstance Win32_Process | Where-Object { $_.ExecutablePath -and $_.ExecutablePath.StartsWith($InstallDir, [System.StringComparison]::OrdinalIgnoreCase) } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
}
Run-Bounded $uninstaller @('/S') 180
# NSIS can copy the uninstaller to a temporary executable and return before
# that child finishes. Wait for the observable outcome, not just the parent.
$deadline = [DateTime]::UtcNow.AddSeconds(90)
while ((Test-Path -LiteralPath $app) -and [DateTime]::UtcNow -lt $deadline) { Start-Sleep -Seconds 2 }
if (Test-Path -LiteralPath $app) { throw 'Application executable remains 90 seconds after uninstall' }
Write-Host '::notice title=Installer smoke::Silent install, process launch and uninstall passed on this runner.'
