# Tibb (طب) System Architecture

## 1. 100% Offline Deterministic Execution
- **Frontend:** React 19 + TypeScript + Tailwind CSS v4 compiled via Vite into a slim PWA & Android Capacitor 8 bundle.
- **Backend (`server.ts`):** Minimal local static/Vite dev host exposing only `GET /api/health` (`OFFLINE_RULE_BASED`, `externalAiDependency: false`) with strict CSP headers (`connect-src 'self'`).
- **Zero External APIs & Zero Bloat:** No external LLM SDKs, no remote font CDNs, and no heavy Tesseract/PDF OCR pipelines. `VitalsEstimator.tsx` includes manual BP/sugar logging, tap-timer pulse/breathing, and an optional on-device Camera Optical PPG heart-rate estimate (presented strictly as a non-diagnostic estimate).

## 2. Clinical Safety & Offline Rule Engine
1. `src/engine/triageEngine.ts`: Evaluates WHO IMCI / ETAT danger signs, age-bracketed breathing rates, BP/sugar thresholds, DRAP antimicrobial/prescription blocklists, and Haversine facility ranking.
2. `src/engine/offlineMedicalEngine.ts`: Runs instant (`<1 ms`) deterministic emergency rule evaluation (`src/data/medical/emergency_rules.json`) followed by multi-symptom combinatorial scoring across `conditions_part1.json`, `conditions_part2.json`, and `conditions_part3_rare_specialty.json`, factoring in `recentSurgery`, `isMenstruating`, `isPregnantOrLactating`, age, and chronic conditions.
3. `src/data/remediesAndPlans.ts`: Multi-goal nutrition and activity generator combining WHO, DASH, Mediterranean, and Harvard Healthy Eating Plate standards across Desi and Western/Continental cuisines.

## 3. Geography & Hospital Routing
- `src/data/facilities.pk.json`: Nationwide directory of Public (`TERTIARY`, `DHQ_THQ`, `RHC_BHU`) and Private/Trust hospitals across provinces, districts, and remote towns.
- `src/data/pakistanLocations.ts` + `src/components/OfflineLocationPinMap.tsx`: Offline gazetteer + interactive pointer-draggable pin map computing exact Haversine distances without network tiles.

## 4. Cryptography, Audio & Local Storage
- `src/db/encryptedVault.ts`: Dexie IndexedDB store encrypting every record (`PROFILE`, `EPISODE`, `LAB`, `ALARM`, `THREAD`, `REPORT`, `WELLNESS`) with per-account AES-GCM-256 keys derived via PBKDF2-HMAC-SHA256.
- `src/engine/audioFeedback.ts`: Pre-unlocked singleton `AudioContext` + `DynamicsCompressorNode` delivering instant loud chimes, 110 BPM CPR ticks, vibration feedback, and clear TTS guidance.
