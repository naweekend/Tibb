# Architecture

Tibb is a client-side application. All clinical logic, data and storage live on the device; the only server code (`server.ts`) is an optional static host that exposes `GET /api/health`.

![Tibb architecture](images/tibb-architecture-diagram.svg)

## 1. Principles

1. **Offline and deterministic.** No external AI, telemetry or runtime network dependency. The same input always yields the same output.
2. **Emergency first.** Red-flag evaluation runs before, and can never be out-ranked by, condition matching.
3. **Safe by construction.** Guards (DRAP blocklist, infant honey rule, non-diagnostic wording) sit in the engine, not in the UI.
4. **Private by default.** Health data is encrypted on the device and never transmitted.

## 2. Technology

| Layer | Choice |
|---|---|
| UI | React 19, TypeScript, Tailwind CSS v4, Vite |
| Packaging | Installable PWA (vite-plugin-pwa) and Android app (Capacitor 8) |
| Local data | Dexie over IndexedDB, Web Crypto (AES-GCM, PBKDF2) |
| Validation and sanitising | Zod, DOMPurify |
| Output | pdf-lib (reports), qrcode (referral slips), Web Audio and SpeechSynthesis (pacers) |
| Tests | Vitest |
| Host | Express: static files and `GET /api/health` only |

## 3. Clinical engine

| Module | Responsibility |
|---|---|
| `src/engine/triageEngine.ts` | WHO IMCI / ETAT danger signs, age-banded breathing-rate and vital thresholds, free-text emergency detection, DRAP blocklist and pediatric guards, Haversine facility ranking, referral slip. |
| `src/engine/offlineMedicalEngine.ts` | Evaluates the 18 emergency rules, then scores conditions from selected symptoms with age, sex, pregnancy, surgery and chronic-condition context; matches free text (English, Roman Urdu, Urdu) to symptoms. |
| `src/engine/localAiBridge.ts` | Deterministic verifier and memory snapshot: checks generated text against clinical ground truth (non-diagnostic wording, no dosages). Despite its name it contains no model. |
| `src/engine/audioFeedback.ts` | Unlocked `AudioContext` for 110 BPM CPR ticks and chimes, vibration and TTS. |
| `src/data/remediesAndPlans.ts` | Goal-based nutrition and activity plans (WHO, DASH, Mediterranean, Harvard Healthy Eating Plate). |

### Evaluation flow

1. Normalise the patient profile (`normalizePersonProfile`) and the input.
2. Sanitise free text (DOMPurify, Unicode bidi-override stripping) and screen notes for blocked drug terms (DRAP).
3. Evaluate vitals against age-banded thresholds.
4. Evaluate **18 emergency rules**. If any fires, return **RED** with the matching first-aid protocol.
5. Otherwise score conditions (symptom hits, associated symptoms, risk factors, severity, category) and apply gating (age limits, pregnancy-only conditions, severity exclusion).
6. Apply output guards (infant honey removal, pediatric protocol only for children) and return tier, matches, home care or warning, and a referral slip.

### Triage tiers

| Tier | Meaning |
|---|---|
| RED | Emergency: call 1122 or go now; first-aid protocol shown |
| AMBER | Same-day clinical review |
| GREEN | Supportive home care with clear escalation signs |

## 4. Data

All knowledge is bundled JSON, about 514 KB raw and 138 KB compressed.

| File | Contents |
|---|---|
| `src/data/medical/categories.json` | Symptom categories and knowledge-base metadata |
| `src/data/medical/symptoms.json` | 86 symptoms, associated-symptom and warning-sign dimensions, 15 contextual branches |
| `src/data/medical/emergency_rules.json` | 18 emergency rules |
| `src/data/medical/conditions_part*.json` | 70 conditions with bilingual text, home care, escalation guidance, sources |
| `src/data/emergency_first_aid.json` | Red-tier first-aid protocols (English and Urdu) |
| `src/data/drap_blocklist.json` | Blocked antibiotics, brand names and restricted drug classes |
| `src/data/facilities.pk.json` | 172 hospitals in 100 districts |
| `src/data/pakistanLocations.ts` | Offline gazetteer for place search |

`npm run validate:data` checks referential integrity (every ID resolves), bilingual completeness, home-care parity between languages, coordinate bounds and the DRAP rule on recommended home-care text. Run it before every release.

## 5. Geography and routing

Facilities are ranked by the Haversine great-circle distance from GPS or a pin placed on the offline map. When no position is known the app asks for a district instead of guessing. No map tiles or network are required.

## 6. Storage and cryptography

`src/db/encryptedVault.ts` stores `PROFILE`, `EPISODE`, `LAB`, `ALARM`, `THREAD`, `REPORT` and `WELLNESS` records. Each record is encrypted with AES-GCM-256 using a per-account key derived with PBKDF2-HMAC-SHA256 (600,000 iterations). The account ID is bound into the Additional Authenticated Data so records cannot be replayed across accounts. See [SECURITY.md](../SECURITY.md).

## 7. Mobile shell

The Android app is the same web bundle in a Capacitor WebView.

- **Edge-to-edge layout:** the header, bottom navigation and full-screen dialogs pad themselves with `--sat`, `--sab`, `--sal` and `--sar` (safe-area insets, defined in `src/index.css`), so content never sits under the camera cut-out or the system navigation bar.
- **Back button:** tab changes push browser-history entries, so Android's back action steps back through the tabs and only exits from the first Home screen.
- **Notifications:** medicine and exercise alarms use Capacitor Local Notifications.

## 8. Daily-use behaviour

- **Menu of the day:** `dailyMenuSeed()` derives a seed from the local calendar date. The wellness view adds it to the user's own shuffle seed, so meals rotate every day with no stored state. A stored plan from an earlier day is rebuilt once when the app opens; water and step goals the user set are kept.
- **Plan safety:** allergen and vegetarian filters apply to every day's menu; weight-loss plans are never produced for children, teenagers or pregnant / lactating women.
- **Reminders:** each reminder uses a stable notification ID (`stableNotificationId`) derived from its alarm ID, so reminders never overwrite each other and can be cancelled. Wiping the account or deleting a person cancels the matching phone notifications.

## 9. Build and delivery

`vite build` produces `dist/`. GitHub Actions (`.github/workflows/build-apk.yml`) runs the tests, builds the web bundle, adds the Android platform, patches permissions (`scripts/prepare-android.mjs`) and assembles `Tibb.apk`. See [ANDROID_BUILD.md](ANDROID_BUILD.md).
