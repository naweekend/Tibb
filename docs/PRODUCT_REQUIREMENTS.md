# Product Requirements

## 1. Mission

Give every household, and every community health worker, a calm and structured first response to illness and injury that works with **no internet**, keeps health data **private**, and is available in the user's own language.

## 2. Audience

- Households managing adults, children, pregnant women and older relatives.
- Rural and peri-urban families who need a hospital or Rescue 1122 quickly without mobile data.
- Basic Health Unit (BHU) staff and Lady Health Workers (LHWs) who screen walk-ins and refer patients.

## 3. Requirements

### 3.1 Safety and triage
- Evaluate 18 emergency red-flag categories before any other logic.
- Screen common and high-risk conditions using age, sex, pregnancy, surgery and chronic-condition context.
- Use strictly non-diagnostic wording, verified supportive home care, and explicit "no safe home remedy" warnings where applicable.
- Block antibiotics, brand names and dosages (DRAP stewardship). Never recommend honey to infants under 12 months.

### 3.2 First aid
- CPR pacer at 110 BPM with audio and vibration; rescue breathing; choking (5 back blows and 5 thrusts); 20-minute burn cooling; seizure recovery; severe-bleeding pressure timer; sugar 15-15 rule; cyclic-sighing breath pacer.

### 3.3 Hospital locator
- Offline directory of public (tertiary, DHQ/THQ, RHC/BHU) and private or trust hospitals.
- Distance ranking from GPS or a manually placed pin; All / Public / Private filters; one-tap Rescue 1122.

### 3.4 Daily care
- Per-person profiles with metric and imperial units.
- BP, sugar and temperature logging with "stay home vs go to hospital" thresholds; tap-timer pulse and breathing; optional camera heart-rate estimate (non-diagnostic).
- Lab reference checks, goal-based nutrition and activity plans (Desi, Western, mixed), water, steps and sleep tracking, medicine and exercise alarms.

### 3.5 BHU mode
- Walk-in queue and an offline QR referral slip carrying vitals and red flags.

### 3.6 Privacy
- Per-account AES-GCM-256 encrypted vault, encrypted backup export and restore, one-tap permanent wipe.
- No analytics, no third-party requests, no external AI.

### 3.7 Language and accessibility
- English, Urdu (RTL) and Roman Urdu throughout, including emergency protocols.
- Mobile-first layout that respects device safe areas; touch targets of at least 40 px; light and dark themes; respects reduced-motion settings.

## 4. Non-goals

- Diagnosis, prescribing or dosing.
- Replacing a clinician or emergency services.
- Cloud sync, accounts or telemetry (outbreak analytics are a possible future, privacy-preserving extension only).

## 5. Success measures

| Measure | Target | Where measured |
|---|---|---|
| Red-flag sensitivity on the validation set | 100% | `npm run validate:clinical` |
| False emergency rate on hard negatives | under 5% | `npm run validate:clinical` |
| Blocked drug terms in patient notes | 100% | `npm run validate:clinical` |
| Engine network calls | 0 | `npm run validate:clinical` |
| Triage evaluation time | under 1 ms (p95) | `npm run validate:clinical` |

## 6. Roadmap

1. Clinician review of the rule base and a prospective pilot with BHUs and LHWs.
2. Regional language packs: Punjabi, Sindhi, Pashto, Balochi.
3. Bundled Urdu Nastaliq font for consistent rendering on every device.
4. Larger, regularly verified hospital directory with confirmed phone numbers.
5. Optional anonymised district outbreak analytics with k-anonymity (k at least 10), opt-in only.
