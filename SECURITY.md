# Security and clinical safety

## Reporting a vulnerability
Please **do not** open a public issue for security problems. Use GitHub's private vulnerability reporting (*Security → Report a vulnerability*) on this repository. Include steps to reproduce and the affected version. We aim to acknowledge reports within 7 days.

## 1. Zero-cloud architecture
- All triage, emergency evaluation, routing, lab checks and daily tracking run on the device (browser or Capacitor WebView).
- No external AI SDKs, API keys, analytics or telemetry.
- The optional Node host sets: `default-src 'self'`, `connect-src 'self' data: blob:`, `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'self'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, and HSTS in production. In production, inline and eval script execution is not allowed.
- Static hosting via Netlify adds `nosniff`, `Referrer-Policy` and a restrictive `Permissions-Policy` (`netlify.toml`).

## 2. Encrypted vault (`src/db/encryptedVault.ts`)
- **Key derivation:** per-account PBKDF2-HMAC-SHA256 with 600,000 iterations from the user's PIN or passphrase and a random salt.
- **Encryption:** every record (`PROFILE`, `EPISODE`, `LAB`, `ALARM`, `THREAD`, `REPORT`, `WELLNESS`) is encrypted with AES-GCM-256. The account ID is bound into the Additional Authenticated Data, so a record cannot be decrypted under another account.
- **Lockout:** repeated failed unlocks are rate-limited and logged locally.
- **Backup and erasure:** passphrase-protected `.tibb-backup` export and restore; one-tap permanent wipe of all vault tables and local audit logs.
- **Limits:** a weak PIN weakens protection; a lost passphrase cannot be recovered; a rooted or compromised device can read memory while the app is unlocked.

## 3. Clinical safety guards
- **Emergency-first:** 18 WHO IMCI / ETAT red-flag rules always run before condition matching.
- **DRAP stewardship:** antibiotics, Pakistani brand names and restricted drug classes (174 terms) are blocked from patient notes and never recommended. No dosages are produced.
- **Pediatric guards:** honey advice is removed for infants under 12 months; age-banded breathing-rate and danger-sign thresholds; the child danger-sign protocol is shown only to children.
- **Non-diagnostic wording:** enforced by `verifyAgainstClinicalGroundTruth()`.
- **Input handling:** DOMPurify sanitising and Unicode bidi-override stripping on free text; the symptom matcher was fuzz-tested with 5,000 random profiles and hostile text (200,000 characters, nested patterns, control characters) with no crashes and every run under 200 ms.

## 4. Android
- `allowBackup=false` and `usesCleartextTraffic=false`; applied by `scripts/prepare-android.mjs`.
- `INTERNET` is declared only because Capacitor loads the bundle from a local `https://localhost` origin. The app makes no outbound requests; all clinical features work in Airplane Mode.
- The camera is used only for the optional heart-rate estimate; frames are processed in memory and never leave the device.

## 5. Known limitations
- The rule base is compiled from public guidance and has not been individually reviewed by a licensed clinician.
- Hospital data may become outdated.
- Keyword-based free-text matching can miss unusual phrasing.
