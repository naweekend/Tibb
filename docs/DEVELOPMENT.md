# Development guide

## Requirements
Node.js 22+ and npm. For Android builds also JDK 21 and the Android SDK (see [ANDROID_BUILD.md](ANDROID_BUILD.md)).

## Setup
```bash
git clone https://github.com/Hamza-Ziaa/Tibb.git
cd Tibb
npm install
cp .env.example .env     # optional; only PORT and APP_URL exist
npm run dev              # http://localhost:3000
```

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Dev server (Vite middleware inside Express) |
| `npm run build` | Production build into `dist/` |
| `npm start` | Serve `dist/` (set `NODE_ENV=production`) |
| `npm test` | All Vitest suites |
| `npm run lint` | Type-check with `tsc --noEmit` |
| `npm run validate:data` | Data integrity, bilingual and DRAP checks |
| `npm run validate:clinical` | 111-vignette benchmark; writes `docs/VALIDATION_REPORT.md` |
| `npm run fuzz` | Robustness fuzz: random profiles, extreme vitals, hostile text |
| `npm run benchmark` | Memory and runtime benchmark |
| `npm run android:prepare` | Patch the generated Android manifest |

## Project layout

```text
.
├── .github/workflows/build-apk.yml   CI: tests, web build, APK, release
├── android-native-kit/               Reference Android manifest and Capacitor config
├── docs/                             Architecture, design, build, ops, validation
├── public/                           Icons, PWA assets, robots.txt, sitemap
├── scripts/                          validate-data, clinical-validation, build-apk, prepare-android
├── server.ts                         Static host + GET /api/health + security headers
├── src/
│   ├── App.tsx                       Shell, navigation, workspace (Home / BHU)
│   ├── components/                   Wizard, results, pacers, vitals, alarms, vault, BHU
│   ├── data/                         Medical JSON, facilities, gazetteer, translations
│   ├── db/encryptedVault.ts          Encrypted IndexedDB store
│   ├── engine/                       Triage, offline medical engine, audio, verifier
│   ├── types/ utils/                 Models, unit conversion, vitals maths
│   └── index.css                     Tokens, safe-area variables, base styles
└── tests/                            Vitest suites
```

## Testing

| Suite | Covers |
|---|---|
| `triageEngine.test.ts` | WHO IMCI / ETAT rules, thresholds, facility lookup, referral slips |
| `offlineMedicalEngine.test.ts` | Emergency override, condition scoring, free-text matching, offline guarantee |
| `hallucinationGuard.test.ts` | DRAP blocklist, dosage and infant-honey guards |
| `vaultSecurity.test.ts` | Account isolation, lockout, wipe |
| `apiValidation.test.ts` | PII helpers, security headers, `/api/health` |
| `auditFixes.test.ts` | Unit conversions, PPG gates, animations, readiness |
| `clinicalValidation.test.ts` | 111 vignettes, DRAP enforcement, latency, zero network calls |
| `dailyUse.test.ts` | 14-day diet and exercise plan simulation, allergen and vegetarian safety, child and pregnancy rules, menu-of-the-day rotation, reminder notification IDs |

When you change medical data, add or update a vignette in `scripts/clinical-validation.ts` and run `npm run validate:data`.

## Conventions
- TypeScript strict; no `any` in engine code.
- Engine functions are pure and synchronous where possible.
- Every user-facing string exists in English, Urdu and Roman Urdu.
- Use the safe-area variables (`--sat`, `--sab`, `--sal`, `--sar`) for anything fixed to a screen edge.
