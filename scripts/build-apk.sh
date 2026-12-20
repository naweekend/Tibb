#!/usr/bin/env bash
# macOS/Linux one-shot APK builder. Requires Node 20+, JDK 21 and the Android SDK (ANDROID_HOME set).
set -euo pipefail
npm install --no-audit --no-fund
npm test
npm run build
[ -d android ] || npx cap add android
node scripts/prepare-android.mjs
npx cap sync android
(cd android && chmod +x gradlew && ./gradlew assembleDebug)
mkdir -p out && cp android/app/build/outputs/apk/debug/app-debug.apk out/Tibb.apk
echo "DONE -> out/Tibb.apk"
