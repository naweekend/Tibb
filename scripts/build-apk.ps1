# Windows one-shot APK builder. Requires: Node 20+, JDK 21, Android Studio (for the Android SDK).
# Usage (PowerShell, from the project folder):   .\scripts\build-apk.ps1
$ErrorActionPreference = 'Stop'
Write-Host '1/6 Installing dependencies...'; npm install --no-audit --no-fund
Write-Host '2/6 Running tests...';           npm test
Write-Host '3/6 Building web app...';        npm run build
if (-not (Test-Path 'android')) { Write-Host '4/6 Adding Android platform...'; npx cap add android } else { Write-Host '4/6 android/ exists, skipping add.' }
Write-Host '5/6 Patching manifest + syncing...'; node scripts/prepare-android.mjs; npx cap sync android
Write-Host '6/6 Assembling debug APK...'
Push-Location android; .\gradlew.bat assembleDebug; Pop-Location
New-Item -ItemType Directory -Force -Path out | Out-Null
Copy-Item 'android\app\build\outputs\apk\debug\app-debug.apk' 'out\Tibb.apk' -Force
Write-Host ''; Write-Host 'DONE -> out\Tibb.apk' -ForegroundColor Green
