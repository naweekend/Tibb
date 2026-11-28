# Tibb (طب) Engineering Guidelines (Agents.md)

## Non-Negotiable Rules
1. **Zero External AI or Cloud Leaks:** Never add external LLM SDKs, API key fields, third-party analytics trackers, or external font/CSS requests.
2. **Medical Safety First:** Red-flag danger sign rules in `emergency_rules.json` and `triageEngine.ts` must always execute before condition matching. Never suggest prescription antibiotics, brand names, or drug dosages (DRAP guard must remain active). Never recommend honey to infants under 12 months.
3. **Non-Diagnostic Language:** Present matched conditions strictly as possible explanations for discussion with a clinician.
4. **Concise Scannable UI & Faceless Clay Art:** Keep copy brief and plain-English/Urdu. Use faceless matte clay SVGs only (no eyes/mouths on figures) and zero emojis.
5. **Verified Math & Backward Compatibility:** Keep canonical kg/cm storage in `ExtendedPatientProfile`, preserve backward compatibility via `normalizePersonProfile()`, and keep all existing and newly added `vitest` suites green.
