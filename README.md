<div align="center">
  <img src="docs/images/tibb-hero-banner.svg" alt="Tibb (طب): offline clinical triage, first aid and family health vault" width="100%" />
</div>

<br />

<div align="center">

# Tibb (طب)

**Offline clinical triage, first-aid guidance and a private family health vault, built for Pakistan.**

[![License: MIT](https://img.shields.io/badge/License-MIT-4A2B7A.svg)](LICENSE)
![Works offline](https://img.shields.io/badge/works-100%25_offline-2C194D)
![Platform](https://img.shields.io/badge/platform-PWA_%7C_Android-6D48C7)
![Languages](https://img.shields.io/badge/languages-EN_%7C_اردو_%7C_Roman_Urdu-8C71C7)

[**Download the Android APK**](https://github.com/Hamza-Ziaa/Tibb/releases/latest) · [Architecture](docs/ARCHITECTURE.md) · [Validation report](docs/VALIDATION_REPORT.md) · [Security](SECURITY.md)

</div>

> **Medical disclaimer.** Tibb is an educational screening and first-aid guidance aid. It does **not** diagnose, prescribe or replace a licensed clinician. In an emergency call **Rescue 1122** (or 115) or go to the nearest hospital.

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

---

## What Tibb does, in plain words

Tibb is a health helper that lives on your phone and **works without internet**. Think of it as a calm, knowledgeable relative who is always in your pocket.

**When something goes wrong (no signal needed)**
- **Tells you what to do right now.** Someone is choking, has chest pain, a snake bite, a seizure, bad bleeding or a burn? Tibb shows clear step-by-step first aid, with a **CPR beat you can follow** (sound and vibration) and timers for burns and bleeding.
- **Calls for help in one tap.** A big button dials **Rescue 1122**.
- **Finds the nearest hospitals.** It lists 172 hospitals in 100 districts, nearest first, and works without map data. Drop a pin or use GPS.
- **Checks symptoms.** Answer a few taps about fever, cough, stomach pain or a child's illness. Tibb says whether it is an emergency, a same-day doctor visit, or safe to manage at home, and gives safe home-care tips.

**For everyday health (a few minutes a day)**
- **Family profiles.** One profile per person: age, height, weight, allergies and conditions such as diabetes or blood pressure.
- **Health tracker.** Log blood pressure, sugar, temperature, pulse and breathing. Tibb tells you what is normal and when to **stay home or go to hospital**.
- **Daily check-in.** A quick "how are you today" about sleep, energy and pain, which also keeps your exercise gentle when you are tired or sore.
- **Diet plan.** A Desi or Western meal plan that respects your allergies, diabetes, blood pressure and vegetarian choice. **The suggestions change every day**, and you can shuffle any meal.
- **Exercise routine.** A guided routine with a timer, scaled to your age, health and how you feel that day.
- **Water and steps.** Simple daily goals with a tick-off tracker.
- **Reminders.** Medicine, exercise and check-up alarms. In the Android app they repeat every day, even when the app is closed and offline; in a web browser they ring while the app is open.
- **Private records.** Everything is **locked on your phone** with a PIN. Nothing is uploaded. You can export an encrypted backup or erase it all in one tap.

**For health workers.** BHU mode lets a clinic screen walk-in patients and create a **QR referral slip** that carries the patient's vitals and warning signs to the hospital doctor.

**Languages.** English, اردو (Urdu) and Roman Urdu, switchable any time.

**What it will never do.** It does not diagnose, prescribe medicine or give doses, replace a doctor, or send your data anywhere.

## A typical day with Tibb

| When | What you do | What Tibb does |
|---|---|---|
| Morning | Open the app, answer the 30-second check-in | Adjusts the exercise level, shows today's meal plan and your water and step goals |
| Day | Log BP or sugar, tick off meals and water | Tells you if a reading is fine, needs a doctor today, or is an emergency |
| Medicine times | Tap "taken" on the reminder | Repeats the reminder every day and tracks it |
| Evening | Do the guided exercise routine | Times each move and scales it to how you feel |
| Any moment, any signal | Something goes wrong | Shows the right first aid, calls 1122 in one tap, lists the nearest hospitals |

---

## Contents
[Why Tibb](#why-tibb) · [Features](#features) · [How it works](#how-it-works) · [Clinical safety](#clinical-safety) · [Validation](#validation) · [Quick start](#quick-start) · [Build the Android app](#build-the-android-app) · [Tech stack](#tech-stack) · [Documentation](#documentation) · [Limitations](#limitations) · [Team](#team) · [Contributing](#contributing) · [License](#license)

## Why Tibb

When someone chokes on a highway, collapses in a village without mobile data, or a parent's blood pressure spikes at 2 AM, cloud apps do not load and a generic chatbot only says "go to the ER". Basic Health Units (BHUs) and Lady Health Workers (LHWs) face the same connectivity gap.

Tibb puts calm, structured, doctor-style first response **on the device**. Every rule runs locally in milliseconds, so it behaves the same in Airplane Mode as it does online.

## Features

| Area | What you get |
|---|---|
| **Emergency-first triage** | 18 WHO IMCI / ETAT red-flag rules (chest pain, stroke FAST, choking, anaphylaxis, snakebite, poisoning, drowning, obstetric emergencies, post-operative sepsis and more) always run **before** any condition matching. |
| **Condition screening** | 70 curated primary-care and high-risk conditions, scored from 86 symptoms with age, sex, pregnancy, surgery and chronic-condition context. Wording is strictly non-diagnostic. |
| **Interactive first-aid pacers** | 110 BPM CPR pacer with audio and vibration, rescue breathing, choking (5 + 5), 20-minute burn cooling timer, seizure recovery, severe-bleeding pressure timer, sugar 15-15 rule and a cyclic-sighing breath pacer. |
| **Hospital locator** | 172 public and private facilities across 100 districts, ranked by exact Haversine distance from GPS or a draggable offline pin map (no map tiles), with one-tap Rescue 1122. |
| **Daily care** | Per-person profiles, BP and sugar thresholds ("stay home vs go to hospital"), tap-timer pulse and breathing, optional camera heart-rate *estimate*, lab reference checks, Desi / Western meal plans that **rotate automatically every day**, a guided exercise routine scaled to how you feel, and repeating medicine / exercise alarms. |
| **BHU mode** | Walk-in queue and an offline **QR referral slip** carrying vitals and red flags to the receiving doctor. |
| **Private by design** | Per-account AES-GCM-256 vault (PBKDF2, 600,000 iterations), encrypted `.tibb-backup` export, one-tap wipe. No accounts, no cloud, no analytics. |
| **Trilingual** | English, Urdu (Nastaliq, RTL) and Roman Urdu, switchable instantly. Latin fonts are self-hosted. |

## How it works

<div align="center">
  <img src="docs/images/tibb-architecture-diagram.svg" alt="Tibb architecture: UI, emergency red-flag gate, condition and safety engine, vault, emergency actions, hospital locator and referral, all on-device" width="100%" />
</div>

1. **Input** arrives from the symptom wizard, vitals or free text (English, Roman Urdu, Urdu).
2. The **emergency gate** evaluates red flags first. A match immediately shows Rescue 1122, the right first-aid protocol and the nearest hospitals.
3. Otherwise the **condition engine** scores matches, applies safety guards and returns a GREEN / AMBER / RED tier with safe home care or a clear "see a doctor" instruction.
4. Records are written to the **encrypted on-device vault**. Nothing is transmitted.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full design.

## Clinical safety

- **Emergency-first override**: red flags can never be out-ranked by a mild condition match.
- **DRAP stewardship guard**: 174 listed antibiotics, Pakistani brand names and restricted drugs are blocked from patient notes and never recommended. No dosages are given.
- **Pediatric guard**: honey advice is removed for infants under 12 months; children get IMCI-based breathing-rate and danger-sign thresholds.
- **Non-diagnostic language**: matches are "possible explanations to discuss with a clinician".
- **Honest scope**: sources are public WHO, AHA, NHS, CDC and UNICEF guidance. The rule base has **not** been individually reviewed by a licensed clinician.

## Validation

Reproducible, offline and dependency-free at runtime:

```bash
npm test                    # all automated suites
npm run validate:clinical   # 111-vignette benchmark, writes docs/VALIDATION_REPORT.md
npm run validate:data       # referential integrity, bilingual and safety checks on the data
```

| Evidence | Result |
|---|---|
| Automated test suites | 8 (triage rules, knowledge-base integrity, DRAP guard, vault crypto, server security, audit fixes, clinical vignettes, daily-use consistency) |
| Daily-use simulation | 14 consecutive days x 13 profile types x 7 goals (1,274 plans): no crashes, no allergen leaks, vegetarian plans stay meat- and egg-free, children and pregnant women never get calorie-cutting plans |
| Clinical vignettes (wizard and free text in English, Roman Urdu, Urdu) | 111 cases: 61 red-flag emergencies, 50 non-emergencies including hard negatives |
| Emergency sensitivity / non-emergency specificity | 100% / 100% on that set |
| DRAP blocklist enforcement | 174 of 174 terms blocked |
| Network calls made by the engine | 0 |
| Triage evaluation time (on-device, p95) | under 1 ms |

The vignettes are written by the team from WHO IMCI / ETAT, AHA and NHS teaching cases. This is a rule-engine behaviour test, **not** a clinical trial. See [docs/VALIDATION_REPORT.md](docs/VALIDATION_REPORT.md).

## Quick start

Requires **Node.js 22+**.

```bash
git clone https://github.com/Hamza-Ziaa/Tibb.git
cd Tibb
npm install
npm run dev        # http://localhost:3000
```

Production preview:

```bash
npm run build
NODE_ENV=production npm start
```

## Build the Android app

Three options, from easiest to most manual. Full guide: [docs/ANDROID_BUILD.md](docs/ANDROID_BUILD.md).

1. **GitHub Actions (no Android Studio needed):** open *Actions → Build Tibb APK → Run workflow*, or push a tag such as `v1.0.0` to publish `Tibb.apk` as a GitHub Release.
2. **Windows script:** `.\scripts\build-apk.ps1` (needs JDK 21 and the Android SDK).
3. **Manual:** `npm run build && npx cap add android && node scripts/prepare-android.mjs && npx cap sync android && cd android && ./gradlew assembleDebug`.

**Installing the APK:** download `Tibb.apk`, tap it, allow *Install unknown apps* when asked, and choose *Install anyway* if Play Protect warns (the APK is distributed outside the Play Store). Then switch on Airplane Mode to see it work fully offline.

## Tech stack

React 19 · TypeScript · Vite · Tailwind CSS v4 · Capacitor 8 (Android) · Dexie / IndexedDB · Web Crypto (AES-GCM, PBKDF2) · Web Audio · Zod · DOMPurify · pdf-lib · qrcode · Vitest · Express (local static host and `/api/health` only).

All runtime libraries are open source. Latin fonts (Fraunces, Plus Jakarta Sans, IBM Plex Mono) are self-hosted, so there are no CDN requests. Urdu text uses the device's Nastaliq font (Noto Nastaliq Urdu where installed).

**AI assistance disclosure:** AI coding assistants (Google Gemini / Antigravity and Anthropic Claude) were used for code generation, refactoring, test scaffolding and documentation review. The product has no AI model at runtime; all clinical logic is deterministic rules and data.

## Documentation

| Document | Purpose |
|---|---|
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Engine, data model, routing, storage and security design |
| [docs/PRODUCT_REQUIREMENTS.md](docs/PRODUCT_REQUIREMENTS.md) | Mission, audience, scope and non-goals |
| [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) | Colour, typography, layout, motion and accessibility rules |
| [docs/ANDROID_BUILD.md](docs/ANDROID_BUILD.md) | Building, installing and distributing the APK |
| [docs/PUBLISHING.md](docs/PUBLISHING.md) | Step-by-step: GitHub organisation, releases, web hosting, cleaning up old copies |
| [docs/DEPLOYMENT_AND_OPERATIONS.md](docs/DEPLOYMENT_AND_OPERATIONS.md) | Hosting, environment, backup and release process |
| [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) | Project layout, scripts and testing |
| [docs/VALIDATION_REPORT.md](docs/VALIDATION_REPORT.md) | Reproducible accuracy and performance results |
| [SECURITY.md](SECURITY.md) | Cryptography, privacy, clinical safety and vulnerability reporting |
| [CONTRIBUTING.md](CONTRIBUTING.md) | How to contribute and the non-negotiable engineering rules |

## Limitations

- A screening aid, not a diagnostic device. It cannot examine a patient.
- 70 conditions cover common and high-risk presentations; uncommon illnesses will return "see a doctor".
- Free-text matching is keyword-based and can miss unusual phrasing. The tap-through wizard is the primary path.
- Hospital coordinates and phone numbers were compiled from public sources and should be re-verified periodically.
- The camera heart-rate feature is a non-diagnostic estimate.
- Meal calories are approximate per listed meal, not a full-day budget; the exercise list itself stays steady while its intensity adapts to your daily check-in.
- Real-world accuracy would need a prospective study with clinicians, BHUs and LHWs.

## Team

<table>
  <tr>
    <td align="center" width="180">
      <a href="https://github.com/Hamza-Ziaa"><img src="https://github.com/Hamza-Ziaa.png?size=100" width="80" alt="Hamza-Ziaa" /></a><br />
      <a href="https://github.com/Hamza-Ziaa"><b>Hamza</b></a><br />
      <sub>@Hamza-Ziaa</sub><br />
      <sub><b>Team Lead</b></sub>
    </td>
    <td align="center" width="180">
      <a href="https://github.com/muhammedaliraza61-cmd"><img src="https://github.com/muhammedaliraza61-cmd.png?size=100" width="80" alt="muhammedaliraza61-cmd" /></a><br />
      <a href="https://github.com/muhammedaliraza61-cmd"><b>muhammedaliraza61-cmd</b></a><br />
      <sub>@muhammedaliraza61-cmd</sub><br />
      <sub><b>UI/UX Lead</b></sub>
    </td>
    <td align="center" width="180">
      <a href="https://github.com/nawazishali-cs"><img src="https://github.com/nawazishali-cs.png?size=100" width="80" alt="nawazishali-cs" /></a><br />
      <a href="https://github.com/nawazishali-cs"><b>nawazishali-cs</b></a><br />
      <sub>@nawazishali-cs</sub><br />
      <sub><b>UI/UX Co-Lead</b></sub>
    </td>
    <td align="center" width="180">
      <a href="https://github.com/naweekend"><img src="https://github.com/naweekend.png?size=100" width="80" alt="naweekend" /></a><br />
      <a href="https://github.com/naweekend"><b>naweekend</b></a><br />
      <sub>@naweekend</sub><br />
      <sub><b>Technical Lead</b></sub>
    </td>
  </tr>
</table>

## Contributing

Contributions are welcome, especially clinician review of the rule base, additional hospital data and regional-language packs. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first, particularly the clinical-safety rules.

## License

Released under the [MIT License](LICENSE).
