# Deployment and operations

Tibb has no backend services. Deployment means publishing static files and, optionally, the Android APK.

## 1. Hosting the web app (PWA)

### Netlify (one click)
`netlify.toml` is included: build command `npm run build`, publish directory `dist`, single-page-app redirect and security headers. Import the repository in Netlify and deploy.

### Any static host
```bash
npm install
npm run build        # outputs dist/
```
Upload `dist/` to GitHub Pages, Cloudflare Pages, Vercel or an object store. Serve over HTTPS (required for the service worker, camera and geolocation).

### Local Node host
```bash
npm run build
NODE_ENV=production npm start      # serves dist/ and GET /api/health on $PORT (default 3000)
```

| Variable | Purpose | Required |
|---|---|---|
| `PORT` | Listen port (default `3000`) | No |
| `APP_URL` | Extra allowed origin for CORS | Production, if cross-origin |
| `NODE_ENV` | `production` enables strict CSP and HSTS | Production |

No secrets or API keys are needed anywhere.

## 2. API surface

`GET /api/health` returns `{ "status": "ok", "service": "tibb-offline-clinical", "mode": "OFFLINE_RULE_BASED", "externalAiDependency": false, "timestamp": "..." }`. It is rate-limited. No other API exists; clinical triage runs entirely in the browser.

## 3. Release process

1. `npm test` and `npm run validate:data` and `npm run validate:clinical` all pass.
2. Update the version in `package.json`; commit.
3. Tag and push: `git tag vX.Y.Z && git push origin vX.Y.Z`.
4. GitHub Actions builds `Tibb.apk` and attaches it to the Release.
5. Install the APK on a real device, switch on Airplane Mode, and check: emergency flow, CPR pacer audio, medicine alarm, camera permission, Urdu layout, bottom navigation clear of the system bar.

**Rollback:** redeploy the previous tag (web) and point users to the previous Release (APK).

## 4. Data handling

- **Stored data:** profiles, episodes, labs, alarms and reports are encrypted on the device (AES-GCM-256, PBKDF2 600,000 iterations). They are never transmitted.
- **Backup:** *Android Kit → Export* creates an encrypted `.tibb-backup`; *Load .tibb-backup* restores it. Recovery depends on the passphrase; there is no recovery without it.
- **Deletion:** *Permanently Delete This Account & Data* wipes all vault tables and local audit logs, and cancels every scheduled reminder on the phone.
- **Retention:** records stay until the user deletes them.
- **Audit log (local only):** `ACCOUNT_CREATED`, `UNLOCK_FAILED`, `BACKUP_EXPORTED`, `BACKUP_RESTORED`. It never contains PINs, keys or patient names.

## 5. Data upkeep

Hospital coordinates and phone numbers should be re-verified at least yearly, and whenever a facility is reported wrong. Edit `src/data/facilities.pk.json` and `src/data/pakistanLocations.ts`, then run `npm run validate:data`.

## 6. Monitoring

Because there is no server-side data, monitoring is limited to uptime of the static host and `GET /api/health` if the Node host is used. There is no telemetry by design.
