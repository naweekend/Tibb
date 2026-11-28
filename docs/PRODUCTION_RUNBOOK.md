# Tibb — Production Operations, Security & Privacy Runbook

## 1. Environment Variables (Names Only — Zero Secrets in Code)

| Variable Name | Purpose | Required |
| :--- | :--- | :--- |
| `PORT` | Express server listen port (default `3000`) | Optional |
| `APP_URL` | Allowed HTTPS origin for CORS allowlist | Production |

## 2. Data Collection, Access, Retention & Deletion Policy

- **Private Health Data (Vault A — Local Only)**: Patient names, ages, conditions, episodes, lab OCR text, and medicine alarms are encrypted client-side using per-account `PBKDF2-HMAC-SHA256` (600,000 iterations) + `AES-GCM-256` with `accountId` bound into AAD. Neither servers nor other local accounts can decrypt another user's vault.
- **Anonymous Epidemiological Telemetry (Vault B — Optional Sync)**: Strips all names, CNICs, phone numbers, and exact dates, transmitting only `{ eventId, cohortHash, districtCode, mode, ageBracket, triageTier, symptomCategory, amrBlockTriggered, referralGenerated, timestampHour }`. Reporting enforces `k >= 10` cohort suppression.
- **Retention & Erasure**: Local records remain until user-initiated deletion. Users can export an encrypted `.tibb-backup` archive or permanently wipe all account records, vaults, and audit logs via **Android Kit -> Permanently Delete This Account & Data**.

## 3. API Contracts

- `GET /api/health`: Returns `{ status: "ok", service: "tibb-offline-clinical", mode: "OFFLINE_RULE_BASED", externalAiDependency: false, timestamp }`.
- All legacy cloud AI and telemetry endpoints (`/api/agent/*`, `/api/explain`, `/api/wellness/plan`, `/api/telemetry`) are intentionally removed and return `404`. Clinical triage, lab value interpretation, PDF reporting, and speech playback run 100% locally on-device.

## 4. Backup, Restore & Rollback Procedure

- **Backup & Restore Test**: Export `.tibb-backup` using a strong passphrase, delete vault items, and restore via **Android Kit -> Load .tibb-backup**. Recovery Time Objective (RTO): `< 30 seconds`; Recovery Point Objective (RPO): time since last backup export.
- **Deployment Rollback**: Keep previous signed `.apk` build and tagged `dist/` release in version control. If `/api/health` fails or error rate spikes, revert to previous release tag and re-run `npm run build && npm start`.

## 5. Incident Response & Monitoring Checklist

1. **Uptime & Error Alerts**: Poll `GET /api/health` every 60s from external uptime monitor alerting the on-call engineer.
2. **Audit Logs**: Security events (`ACCOUNT_CREATED`, `UNLOCK_FAILED`, `BACKUP_EXPORTED`, `BACKUP_RESTORED`) are stored locally without PINs, passwords, keys, or patient names.
3. **Zero External AI Dependencies**: Clinical triage, PPG heart-rate estimation, PDF reporting, and speech playback execute 100% deterministically offline without external model APIs or secret keys.
