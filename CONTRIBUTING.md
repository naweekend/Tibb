# Contributing to Tibb

Thank you for helping improve offline healthcare tools. Clinician review, data corrections, translations and UI/UX feedback are especially valuable.

## Getting started
1. Fork the repository and create a branch: `git checkout -b feature/short-description`.
2. Follow [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) to run the app.
3. Make focused changes with tests.
4. Before opening a pull request:
   ```bash
   npm test
   npm run validate:data
   npm run validate:clinical
   ```
5. Open a pull request describing **what changed and why**. For medical content, cite the source (WHO, AHA, NHS, CDC, UNICEF, national guidance).

## Engineering rules (non-negotiable)

1. **No cloud or external AI.** Never add LLM SDKs, API keys, analytics, trackers or CDN requests.
2. **Safety first.** Emergency rules in `emergency_rules.json` and `triageEngine.ts` must always run before condition matching. Never suggest prescription antibiotics, brand names or drug dosages (the DRAP guard stays on). Never recommend honey to infants under 12 months.
3. **Non-diagnostic language.** Present matches as possible explanations to discuss with a clinician.
4. **Bilingual by default.** Every user-facing string and every medical record needs English and Urdu (and Roman Urdu where the UI uses it). Home-care step lists must be equal in length across languages.
5. **Concise, accessible UI.** Short plain-language copy, touch targets of at least 40 px, visible focus, labelled icon buttons, safe-area padding for anything fixed to a screen edge, no emojis in UI chrome, faceless clay illustrations only.
6. **Verified maths and compatibility.** Keep canonical kg/cm storage, preserve compatibility through `normalizePersonProfile()`, and keep all suites green.

## Medical content changes
- Add or update the condition in `src/data/medical/` with sources and a review date.
- Add at least one vignette to `scripts/clinical-validation.ts` (an emergency and a hard negative where relevant).
- Do not weaken a red-flag rule to reduce false alarms without clinical justification: over-triage is safer than under-triage.

## Reporting issues
Use GitHub Issues for bugs and ideas. For device layout problems include the phone model, Android version and a screenshot. For security issues see [SECURITY.md](SECURITY.md).

## Code of conduct
Be respectful and constructive. This project touches health and safety; accuracy and humility matter more than speed.
