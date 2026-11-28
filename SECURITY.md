# Tibb (طب) — Security, Cryptography & Clinical Safety Policy

## 1. Zero-Cloud, Zero-Leak Architecture
- **100% On-Device Execution:** All symptom triage, emergency red-flag evaluation, hospital Haversine routing, lab biomarker checks, and daily wellness tracking execute locally in the browser or Capacitor Android WebView.
- **Strict Content Security Policy (`server.ts`):**
  - `default-src 'self'`
  - `connect-src 'self' data: blob:` (blocks third-party telemetry, analytics, and external LLM/API calls)
  - `object-src 'none'`
  - `X-Content-Type-Options: nosniff` & `Referrer-Policy: no-referrer`
- **No External AI Keys:** No `GEMINI_API_KEY` or third-party AI SDKs exist anywhere in the runtime or bundle.

## 2. Local Vault Cryptography (`src/db/encryptedVault.ts`)
- **Key Derivation:** Per-account `PBKDF2-HMAC-SHA256` (`600,000` iterations) from the user's PIN/passphrase and random salt.
- **Record Encryption:** Every stored record (`PROFILE`, `EPISODE`, `LAB`, `ALARM`, `THREAD`, `REPORT`, `WELLNESS`) is encrypted with `AES-GCM-256`, binding `accountId` into Additional Authenticated Data (AAD) so records cannot be decrypted across accounts.
- **Backup & Erasure:**
  - Encrypted `.tibb-backup` export/restore protected by a user-supplied passphrase.
  - 1-click **Permanently Delete This Account & Data** wipes all IndexedDB vault tables and local audit logs.

## 3. Clinical Safety & Anti-Hallucination Guards
- **Emergency-First Override (`triageEngine.ts`, `offlineMedicalEngine.ts`):** `18` WHO IMCI/ETAT red-flag emergency categories always execute before any mild condition matching.
- **DRAP Antimicrobial Stewardship (`drap_blocklist.json`):** Automatically blocks prescription antibiotics, Pakistani brand names, and drug dosages.
- **Pediatric & Non-Diagnostic Guards:** Blocks honey recommendations for infants under 12 months and enforces strictly non-diagnostic screening wording (`verifyAgainstClinicalGroundTruth()`).
- **Input Sanitization & PII Scrubbing:** Uses `DOMPurify`, Unicode BiDi override stripping, and `containsPii()` regex detection for Pakistani CNICs, phone numbers, and emails.

## 4. Android Native Permissions (`android-native-kit/AndroidManifest.xml`)
- `allowBackup="false"` and `fullBackupContent="false"` prevent unencrypted Android cloud backups of health data.
- `usesCleartextTraffic="false"` enforces HTTPS scheme inside the local Capacitor WebView.
- `INTERNET` is declared solely for Capacitor's local `https://localhost` WebView bridge; all clinical features operate in **Airplane Mode**.
