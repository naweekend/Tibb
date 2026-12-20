# Publishing guide

A step-by-step plan to publish Tibb under a GitHub organisation (recommended) or a personal account, host the web app, release the Android APK, and clean up old copies.

## 0. Decide the owner

| Option | Best when | Trade-off |
|---|---|---|
| **GitHub Organization** (recommended) | Several people maintain the project | One extra setup step; ownership is shared and survives anyone leaving |
| **Personal account** | One maintainer | Simplest; the others are collaborators |

A GitHub **fork** is a copy of someone else's repository. It is not shared ownership. For a team project, publish **one** repository and archive or delete the rest.

---

## 1. Publish under a GitHub organisation

### 1.1 Create the organisation (free)
1. Sign in to GitHub, click **+** (top right) → **New organization**.
2. Choose the **Free** plan, name it (for example `tibb-health`), set a contact email, and select **My personal account**.
3. Invite your teammates: *Organization → People → Invite member*. Make at least two people **Owners** so the project never depends on one account.
4. Everyone should enable two-factor authentication (*Settings → Password and authentication*). Optionally require it: *Organization settings → Authentication security*.
5. Optional: create teams (for example `maintainers`, `design`) under *Teams* and add people.

### 1.2 Create the repository
1. In the organisation: **New repository** → name `Tibb` → **Public** → **do not** add a README, .gitignore or license (the project already has them) → Create.
2. Copy the new repository URL, for example `https://github.com/tibb-health/Tibb.git`.

### 1.3 Push the code
From the folder with the final project files (the cleaned copy):

```powershell
cd path\to\Tibb
git status                      # should be clean, or commit your changes first
git remote -v                   # note the old URL
git remote rename origin old-origin
git remote add origin https://github.com/tibb-health/Tibb.git
git branch -M main
git push -u origin main
git push origin --tags          # if you have tags
```

If this folder is not a Git repository yet:

```powershell
git init
git add -A
git commit -m "Initial public release"
git branch -M main
git remote add origin https://github.com/tibb-health/Tibb.git
git push -u origin main
```

> To keep the existing commit history, push from your **existing clone** as above. A freshly unzipped folder has no history.

### 1.4 Update the links in the files
Replace the old owner in the README and docs with the new one:

```powershell
Get-ChildItem README.md, docs\*.md, CONTRIBUTING.md, SECURITY.md | ForEach-Object {
  (Get-Content $_ -Raw) -replace 'Hamza-Ziaa/Tibb','tibb-health/Tibb' | Set-Content $_
}
git add -A
git commit -m "Update repository links"
git push
```

### 1.5 Configure the repository
- **About** (gear icon on the repo home): add a description and topics such as `healthcare`, `offline-first`, `pwa`, `capacitor`, `react`, `first-aid`, `triage`, `urdu`, `pakistan`.
- **Settings → Collaboration:** team members already in the organisation can be given *Write* or *Maintain* access.
- **Settings → Rules → New branch ruleset** (or *Branches*): protect `main`, require a pull request and a passing check before merging.
- **Settings → Security:** enable **Private vulnerability reporting** (SECURITY.md points to it), Dependabot alerts and Dependabot security updates.
- **Settings → Actions → General:** allow GitHub Actions. Under *Workflow permissions* choose **Read and write permissions** (needed to attach the APK to a release).

### 1.6 First release (Android APK)
```powershell
git tag v1.0.0
git push origin v1.0.0
```
Open **Actions** and wait for *Build Tibb APK* to finish (about 10 minutes). The APK appears under **Releases → v1.0.0** as `Tibb.apk`. The permanent link is `https://github.com/tibb-health/Tibb/releases/latest`.

If the run fails, open the failed step, copy the red lines, and fix them before tagging again (`git tag -d v1.0.0`, `git push origin :refs/tags/v1.0.0`, then re-tag).

---

## 2. Publish under a personal account instead

1. Create a new repository on your account (or keep your existing one), **Public**.
2. Push the code as in section 1.3, using your account URL.
3. Add teammates under *Settings → Collaborators → Add people*.
4. Continue with sections 1.4 to 1.6.

---

## 3. Where to host the app

| Target | How | Cost | Notes |
|---|---|---|---|
| **Android APK** | GitHub Releases (section 1.6) | Free | Main distribution. Users allow *Install unknown apps* once. |
| **Web app (PWA)** | **Netlify**: *Add new site → Import from Git → pick the repo*. `netlify.toml` already sets the build (`npm run build`) and output (`dist`). | Free tier | Gives an `https://<name>.netlify.app` link. Users can *Add to Home screen*. |
| Web app alternatives | Cloudflare Pages or Vercel (build `npm run build`, output `dist`) | Free tier | Same result. |
| **Google Play** | Developer account (one-time fee), a **signed** release bundle (`.aab`), store listing, privacy policy and the health-app declarations | One-time fee | Needs extra review for health apps. Do this after clinician review; see `docs/ANDROID_BUILD.md` for signing. |

Why not GitHub Pages? It serves the site from `/<repo>/`, which needs a base-path change in `vite.config.ts` and service-worker paths. Netlify avoids that.

After deploying, add the live URL to the README (top links) and the repository's *About* website field.

---

## 4. Cleaning up old copies safely

Do these **after** the new repository is pushed, the Release works, and teammates have switched.

### 4.1 Check nothing is lost
In every old local clone:
```powershell
git status                       # no uncommitted changes
git log origin/main..HEAD        # no unpushed commits (empty output = good)
git branch -a                    # note any branches you still need
```
If anything appears, push it to the new repository first.

### 4.2 Point teammates to the new repo
```powershell
git remote set-url origin https://github.com/tibb-health/Tibb.git
git fetch origin
git status
```

### 4.3 Delete old local folders
Confirm the folder is the old one, then:
```powershell
Remove-Item -Recurse -Force "C:\path\to\old-Tibb-folder"
```
Also remove old unzipped project folders and downloaded `.zip` files you no longer need.

### 4.4 Delete or archive the old GitHub repositories
- **Your fork (`Hamza-Ziaa/Tibb`):** *Settings → General → Danger Zone → Delete this repository*, then type the name. Deleting a fork never affects the original.
- **Someone else's repository (for example `naweekend/Tibb`):** only its owner can change it. Safer than deleting: *Settings → Archive this repository*, and edit its README to say "Moved to https://github.com/tibb-health/Tibb".
- Delete only after the new organisation repository is public, has the Release, and every teammate can push to it.

---

## 5. Pre-publish checklist

- [ ] No secrets in the repository: `.env`, keystores (`*.keystore`, `*.jks`), API keys. (`.gitignore` already excludes `.env*` and `android/`.)
- [ ] `npm test`, `npm run validate:data` and `npm run validate:clinical` all pass.
- [ ] README links point to the new owner and repository name.
- [ ] `LICENSE` copyright holders are correct and every contributor agrees to the license.
- [ ] `SECURITY.md` reporting is enabled (private vulnerability reporting).
- [ ] A Release with `Tibb.apk` exists and was installed and tested on a real phone in Airplane Mode.
- [ ] The web app is deployed and its link is in the README.
- [ ] Screenshots are added (`docs/screenshots/`) and shown in the README.
- [ ] The medical disclaimer is visible in the README and inside the app.
- [ ] A clinician has been invited to review the rule base (see `CONTRIBUTING.md`), or the README states that it has not been reviewed.

## 6. After publishing

1. Pin the repository on your profile and share the Release link.
2. Turn on **Discussions** for questions and feedback.
3. Create labelled issues for the roadmap items in `docs/PRODUCT_REQUIREMENTS.md`.
4. Keep hospital data current (`docs/DEPLOYMENT_AND_OPERATIONS.md`, section 5).
