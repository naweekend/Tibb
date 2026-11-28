<div align="center">
  <img src="docs/images/tibb-hero-banner.svg" alt="Tibb (طب) — 100% Offline Clinical Triage & Daily Family Health Companion" width="100%" />
</div>

<br />

# Tibb (طب) — Offline Clinical Triage, First-Aid & Daily Health Companion

> **Capital Youth Expo · Hackathon (Innovation Sprint) · Competition Code: `04-HK` · Track 2: Healthcare**

- **Live Web PWA Demo:** `<!-- TODO: Paste your Netlify / Vercel / GitHub Pages URL here -->`
- **Android APK Download (`Tibb.apk`):** `<!-- TODO: Paste your GitHub Releases / Google Drive direct download URL here -->`
- **2-Minute Video Walkthrough:** `<!-- TODO: Paste your YouTube / Loom / Google Drive video URL here -->`

---

## Download Tibb Android App

<p align="center">
  <a href="https://shorturl.at/oI4J5">
    <img src="https://img.shields.io/badge/Download%20for-Android-3DDC84?style=for-the-badge&logo=android&logoColor=white" alt="Download for Android" />
  </a>
</p>

## Team Tibb Members

<table>
  <tr>
    <td align="center">
      <a href="https://github.com/Hamza-Ziaa">
        <img src="https://github.com/Hamza-Ziaa.png" width="110" alt="M. Hamza Zia" />
        <br />
        <b>M. Hamza Zia</b>
      </a>
      <br />
      <sub>Team Lead</sub>
    </td>
    <td align="center">
      <a href="https://github.com/muhammedaliraza61-cmd">
        <img src="https://github.com/muhammedaliraza61-cmd.png" width="110" alt="Muhammad Ali Raza" />
        <br />
        <b>Muhammad Ali Raza</b>
      </a>
      <br />
      <sub>UI/UX Lead</sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <a href="https://github.com/nawazishali-cs">
        <img src="https://github.com/nawazishali-cs.png" width="110" alt="Nawazish Ali" />
        <br />
        <b>Nawazish Ali</b>
      </a>
      <br />
      <sub>UI/UX Co-Lead</sub>
    </td>
    <td align="center">
      <a href="https://github.com/naweekend">
        <img src="https://github.com/naweekend.png" width="110" alt="Ch Muhammad Nabeel Sadiq" />
        <br />
        <b>Ch Muhammad Nabeel Sadiq</b>
      </a>
      <br />
      <sub>Technical Lead</sub>
    </td>
  </tr>
</table>

## 1. Problem Statement & Solution

Millions of households across rural and peri-urban Pakistan lack reliable mobile data during medical emergencies, while Basic Health Units (BHUs) and Lady Health Workers (LHWs) need fast, standardized screening without cloud latency or privacy leaks.

**Tibb (طب)** is a **100% offline, deterministic healthcare PWA & Android app** that runs in **Airplane Mode** with **zero external AI APIs or trackers**:
1. **Emergency-First Clinical Triage:** Evaluates **18 WHO IMCI / ETAT red-flag emergency rules** (cardiac chest pain, stroke FAST, choking, anaphylaxis, snakebite, poisoning, drowning, obstetric emergencies, post-op sepsis) before matching **70 common and high-risk conditions in Pakistan**.
2. **Interactive Offline First-Aid Pacers & Clay Animations:** Real-time **110 BPM CPR compression pacer** with Web Audio beat ticks, rescue-breathing cycle, burn 20-minute cool-water timer, choking 5x5 guide, and 2-minute cyclic sighing breath pacer with faceless 3D matte clay visual demonstrations.
3. **DRAP Antimicrobial Stewardship & Safety Guards:** Automatically blocks prescription antibiotics, Pakistani brand names, and drug dosages; blocks honey advice for infants under 12 months; enforces strictly non-diagnostic screening wording.
4. **Offline Pakistan Hospital Routing (`172` Facilities):** Haversine distance ranking and interactive offline pin-drop map across **172** public (`TERTIARY`, `DHQ_THQ`, `RHC_BHU`) and private/trust hospitals with emergency phone numbers and Rescue **1122** quick-call.
5. **Daily Health & BHU Referral Continuity:** Daily check-in, BP/sugar logging, tap-timer breathing/pulse, optional camera optical PPG heart-rate **estimate** (non-diagnostic), structured lab biomarker reference checks, Android medicine alarms (`LocalNotifications` channel), and offline BHU QR referral slips.
6. **AES-GCM-256 Encrypted Local Family Vault:** Per-account `PBKDF2-HMAC-SHA256` (`600,000` iterations) + `AES-GCM-256` IndexedDB storage (`Dexie`), `.tibb-backup` export/restore, and 1-click full data wipe.
7. **Trilingual Accessible UI:** Full **English**, **Urdu (`اردو` RTL)**, and **Roman Urdu** support with self-hosted local fonts and faceless matte clay illustrations.

---

## 2. System Architecture

<div align="center">
  <img src="docs/images/tibb-architecture-diagram.svg" alt="Tibb 100% Offline Deterministic Architecture" width="100%" />
</div>

```mermaid
flowchart LR
    U["User Device (PWA / Android APK)"] --> E{"18 Emergency Rules (WHO IMCI / ETAT)"}
    E -- "Red Flag Detected" --> SOS["1122 SOS + Live CPR / First-Aid Pacer"]
    E -- "No Red Flag" --> C["70-Condition Offline Scoring + Age/Pregnancy/Post-Op Context"]
    C --> G["DRAP Antibiotic & Non-Diagnostic Verifier"]
    G --> H["172-Facility Offline Haversine Pin Map + BHU QR"]
    U <--> V[("AES-GCM-256 Encrypted Local Vault (Dexie)")]
```

### Documentation Index
- [Architecture.md](Architecture.md) — Offline deterministic engine, routing, and storage design
- [SECURITY.md](SECURITY.md) — Vault cryptography, CSP headers, DRAP & pediatric safety guards
- [Design_System.md](Design_System.md) — 60-30-10 lavender/plum palette, typography, and 10 motion rules
- [PRD.md](PRD.md) — Product requirements & clinical scope
- [docs/PRODUCTION_RUNBOOK.md](docs/PRODUCTION_RUNBOOK.md) — Operations, backup/restore & health endpoint

---

## 3. App Screenshots

> *Add 2–4 screenshots from your phone or browser (`Landing`, `Emergency 1122 / CPR Pacer`, `Daily Health Hub`, `Urdu Mode`) into `docs/screenshots/` before final pitch if desired:*

| Home & Daily Check-In | Emergency Triage & CPR Pacer | Offline Hospital Pin Map |
| :---: | :---: | :---: |
| *Ready for `docs/screenshots/home.png`* | *Ready for `docs/screenshots/cpr.png`* | *Ready for `docs/screenshots/map.png`* |

---

## 4. Clinical Sources & Medical Disclaimer

- **Clinical Guidelines Referenced:**
  - World Health Organization (WHO) **IMCI** (Integrated Management of Childhood Illness) & **ETAT** (Emergency Triage Assessment and Treatment)
  - **DRAP** (Drug Regulatory Authority of Pakistan) antimicrobial stewardship principles
  - **DASH**, **Mediterranean**, and **Harvard Healthy Eating Plate** nutrition standards
- **Important Medical Disclaimer:** Tibb is an educational **clinical screening and first-aid guidance aid**, **not** a medical diagnosis or replacement for a licensed physician. Camera optical PPG heart-rate readings are **non-diagnostic estimates** and must not be used for clinical decisions. Always call **1122 / 115** or visit the nearest hospital in an emergency.
- **Android `INTERNET` Permission Note:** `AndroidManifest.xml` includes the standard Capacitor `INTERNET` permission for local WebView asset loading (`https://localhost`), while **all clinical features work 100% offline in Airplane Mode** (enforced by `connect-src 'self'` CSP in `server.ts`).

---

## 5. Open-Source Libraries & AI Tools Disclosure

Per Hackathon Rulebook requirements, all open-source libraries, component kits, and AI coding assistants used in this project are disclosed below:

### Open-Source Libraries & Frameworks
- **Core UI & Build:** `react`, `react-dom`, `vite`, `@vitejs/plugin-react`, `typescript`, `tailwindcss`, `@tailwindcss/vite`, `autoprefixer`
- **PWA & Mobile Native:** `vite-plugin-pwa`, `@capacitor/core`, `@capacitor/android`, `@capacitor/cli`, `@capacitor/local-notifications`
- **Local Encrypted Storage & Validation:** `dexie`, `fake-indexeddb`, `zod`, `dompurify`
- **Utilities, Icons & Self-Hosted Fonts:** `lucide-react`, `qrcode`, `pdf-lib`, `@fontsource/fraunces`, `@fontsource/plus-jakarta-sans`, `@fontsource/ibm-plex-mono`, `@fontsource/outfit`
- **Local Dev Host & Testing:** `express`, `dotenv`, `tsx`, `vitest`

### AI Coding Assistants
- AI coding assistants (Google Gemini / Antigravity) were used for code generation, refactoring, test scaffolding, and documentation review. All clinical rules, safety guards, and system integration were verified and assembled during the official competition window (Nov 16 – Nov 28, 2026).

---

## 6. Run Locally, Test & Build APK

### Prerequisites
- Node.js 20+ and npm

### Setup, Test & Build
```bash
npm install
npm test
npm run lint
npm run build
```

### Build Android APK (Capacitor)
```bash
npm install @capacitor/android
npm install -D @capacitor/cli
npm run build
npx cap add android
npx cap sync android
cd android && ./gradlew assembleDebug
```
The debug APK is generated at `android/app/build/outputs/apk/debug/app-debug.apk`.

### Judge Android APK Install Note
- Android 8.0+: Download `Tibb.apk` -> tap to install -> allow **"Install unknown apps"** when prompted. Google Play Protect may show a standard unverified-publisher notice because the APK is distributed directly outside the Play Store; tap **Install anyway**. Once installed, turn on **Airplane Mode** to test 100% offline operation.