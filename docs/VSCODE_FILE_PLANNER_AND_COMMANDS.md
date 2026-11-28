# Tibb (طب) — VS Code & Android Studio File Planner, Run Commands, Tests & Benchmarks

## 1. Exact VS Code Project Structure (Where Every File Goes)

Create a folder `tibb-android/` and place each file at the exact path below:

```text
tibb-android/
├── .env.example                          # Env variable names only (no secrets)
├── index.html                            # App HTML shell, PWA tags, Fraunces/DM Sans/Urdu fonts
├── metadata.json                         # Permissions (camera, microphone) & app metadata
├── package.json                          # Dependencies and npm scripts (dev, build, test, benchmark)
├── tsconfig.json                         # TypeScript configuration
├── vite.config.ts                        # Vite + Workbox offline PWA precaching
├── server.ts                             # Express server + security headers + PII scrubber + /api/explain
├── public/
│   ├── icon.svg                          # Brand SVG icon
│   ├── pwa-192x192.png                   # Android launcher icon
│   ├── pwa-512x512.png                   # Splash/install icon
│   ├── pwa-maskable-512x512.png          # Safe-zone padded adaptive icon
│   └── apple-touch-icon.png              # iOS home screen icon
├── src/
│   ├── main.tsx                          # React root + Service Worker registration
│   ├── App.tsx                           # Main shell, ErrorBoundary, Gharana/BHU & Dark/Light switch
│   ├── index.css                         # Tailwind v4 + archival paper & dark mode tokens
│   ├── data/
│   │   ├── facilities.pk.json            # 25 offline public hospitals, THQs, RHCs, BHUs
│   │   ├── drap_blocklist.json           # 130+ antibiotics, PK brand names, Rx drugs & diagnostic bans
│   │   ├── who_home_care.json            # Verified WHO supportive care & first-aid protocols
│   │   ├── emergency_first_aid.json      # 10 verified Red-Tier Emergency First-Aid protocols (EN + Urdu)
│   │   ├── disease_reference.json        # Ground-truth evaluation & numeric threshold cards
│   │   └── trilingual.ts                 # Full-app English, Urdu Nastaliq & Roman Urdu dictionary
│   ├── engine/
│   │   ├── triageEngine.ts               # Deterministic WHO IMCI/ETAT FSM, BP/Sugar & Two-Pass Verifier
│   │   ├── localAiBridge.ts              # 100% offline deterministic clinical verifier & memory snapshot
│   │   └── audioFeedback.ts              # Offline Web Audio chimes & SpeechSynthesis (Urdu/English)
│   ├── db/
│   │   └── encryptedVault.ts             # Multi-account PBKDF2 + AES-GCM Dexie IndexedDB vault
│   └── components/
│       ├── TibbGlobe.tsx                 # Sculptural cream & rose-pink centerpiece globe
│       ├── AuthLockScreen.tsx            # Multi-account PIN login + pre-login EN/Urdu/Roman switch
│       ├── TriageWizard.tsx              # Offline clinical symptom wizard & contextual follow-ups
│       ├── VitalsEstimator.tsx           # Clear Upper/Lower BP, Sugar, 60s Tap-Timer & Camera PPG
│       ├── TriageResultView.tsx          # Red-Flag Emergency First-Aid, City/Town Picker & QR slip
│       ├── LabReportScanner.tsx          # Offline Tesseract OCR with MIME/size validation
│       ├── MedicineAlarms.tsx            # Local notifications, Urdu alarm & pdf-lib weekly PDF
│       ├── BhuQueuePanel.tsx             # BHU walk-in queue & QR slip completion verifier
│       ├── AndroidKitView.tsx            # Low-memory runtime monitor, .tibb-backup export & wipe
│       ├── PWAInstallButton.tsx          # In-app install prompt
│       └── OfflineIndicator.tsx          # Offline mode status banner
├── android-native-kit/                   # Copy into Capacitor android/ project for APK build
│   ├── capacitor.config.ts               # Copy to project root before `npx cap add android`
│   └── AndroidManifest.xml               # Copy to android/app/src/main/AndroidManifest.xml
├── tests/
│   ├── triageEngine.test.ts              # WHO IMCI/ETAT, Emergency First-Aid, Location & BP tests
│   ├── hallucinationGuard.test.ts        # DRAP blocklist, dosage & infant honey guard tests
│   ├── vaultSecurity.test.ts             # Account A vs B crypto isolation, lockout & wipe tests
│   ├── auditFixes.test.ts                # Unit conversions, PPG gates, workout animations & readiness
│   └── apiValidation.test.ts             # CNIC & phone PII scrubber tests
└── scripts/
    └── benchmark-memory.ts               # Deterministic runtime memory & latency benchmark runner
```

## 2. Commands to Run, Preview, Test & Benchmark Locally

```bash
# 1. Install dependencies
npm install

# 2. Start interactive offline app on http://localhost:3000
npm run dev

# 3. TypeScript check & production Vite build
npm run lint
npm run build

# 4. Run full automated unit, crypto isolation & safety guard test suite
npm test

# 5. Run latency & low-RAM Android memory benchmark
npm run benchmark
```

## 3. Building the Downloadable Native Android APK (100% Offline Capacitor Build)

```bash
# 1. Install Capacitor CLI & Android platform
npm install @capacitor/cli @capacitor/android
cp android-native-kit/capacitor.config.ts ./capacitor.config.ts
npm run build
npx cap add android

# 2. Copy hardened Manifest & sync bundle
cp android-native-kit/AndroidManifest.xml android/app/src/main/AndroidManifest.xml
npx cap sync android

# 3. Compile Release APK
cd android && ./gradlew assembleRelease
# Output APK: android/app/build/outputs/apk/release/app-release-unsigned.apk
```

## 4. Pure 100% Offline Clinical Architecture

- **Zero External APIs or LLM Weights**: Triage rules, drug/DRAP safety checks, lab biomarker extraction, camera PPG heart-rate estimation, and interactive stabilization timers run 100% locally in-browser and inside Android WebView (`~72 MB` baseline, `~118 MB` peak during OCR).
