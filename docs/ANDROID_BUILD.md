# Building and distributing the Android app

Tibb ships as a Capacitor 8 Android app (`pk.tibb.clinical`) wrapping the same bundle as the PWA.

## Option A: GitHub Actions (recommended, no local setup)

The workflow `.github/workflows/build-apk.yml` installs dependencies, runs the tests, builds the web app, adds the Android platform, patches permissions and assembles `Tibb.apk`.

1. Push the repository to GitHub.
2. **Run manually:** *Actions → Build Tibb APK → Run workflow*. Download `Tibb-apk` from the run's artifacts.
3. **Publish a release:** push a version tag. The workflow attaches `Tibb.apk` to a GitHub Release.

```bash
git tag v1.0.0
git push origin v1.0.0
```

The permanent download link is `https://github.com/<owner>/<repo>/releases/latest`.

## Option B: Windows (PowerShell)

Requirements: Node.js 22+, JDK 21, Android Studio (for the Android SDK).

```powershell
.\scripts\build-apk.ps1      # produces out\Tibb.apk
```

## Option C: manual

```bash
npm install
npm run build
npx cap add android              # first time only
node scripts/prepare-android.mjs # permissions, backup off, RTL on
npx cap sync android
cd android && ./gradlew assembleDebug   # Windows: gradlew.bat assembleDebug
```

Output: `android/app/build/outputs/apk/debug/app-debug.apk`. Rename it to `Tibb.apk`.

## What `prepare-android.mjs` changes

Adds `CAMERA`, `RECORD_AUDIO`, `VIBRATE`, `POST_NOTIFICATIONS`, `SCHEDULE_EXACT_ALARM`, `FLASHLIGHT` and optional camera features; sets `allowBackup=false`, `supportsRtl=true` and `usesCleartextTraffic=false`. It is idempotent and safe to re-run. `INTERNET` is declared because Capacitor serves the bundle from a local `https://localhost` origin; the app makes no outbound requests.

## Installing

1. Download `Tibb.apk` on the phone.
2. Tap it and allow **Install unknown apps** for your browser or file manager when prompted.
3. If Google Play Protect warns about an unverified developer, choose **Install anyway**. This is expected for APKs distributed outside the Play Store.
4. Turn on Airplane Mode to confirm it works fully offline.

## Debug versus release builds

The workflow builds a **debug-signed** APK, which installs on any device. A Play Store release needs a signed release bundle:

1. Create a keystore: `keytool -genkey -v -keystore tibb.keystore -alias tibb -keyalg RSA -keysize 2048 -validity 10000`.
2. Keep the keystore and passwords out of Git (store them as GitHub Actions secrets).
3. Build with `./gradlew bundleRelease` and sign it.

## Screen edges and navigation

The app is edge-to-edge on modern Android. Header, bottom navigation and dialogs pad themselves with safe-area variables, so they clear the camera cut-out and the system navigation bar. If you see content under the status bar or navigation bar on a specific device, open an issue with the device model and Android version.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `JAVA_HOME is not set` | Install JDK 21 and set `JAVA_HOME` |
| `SDK location not found` | Install Android Studio and set `ANDROID_HOME`, or add `sdk.dir` to `android/local.properties` |
| `Could not resolve @capacitor/android` | Run `npm install` (it is listed in `package.json`) |
| Notifications do not fire | Allow notifications and exact alarms in Android settings |
| Build passes but the app is blank | Run `npm run build` before `npx cap sync android` |
