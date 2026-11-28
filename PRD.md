# Tibb (طب) Product Requirements Document (PRD)

## 1. Mission & Core Purpose
Tibb is a 100% offline, privacy-first health triage, first-aid, daily doctor check-in, and personalized wellness companion built for households and Basic Health Units (BHUs). Every clinical rule, emergency alert, lab reference check, and hospital lookup runs locally inside the browser or Android device with zero external AI APIs or internet dependency.

## 2. Target Audience
- Everyday households managing adults, children, pregnant mothers, and seniors.
- Rural and peri-urban families needing fast Rescue 1122 / hospital lookup without mobile data.
- Basic Health Unit (BHU) and Lady Health Worker (LHW) triage desks tracking walk-in referrals via offline QR slips.

## 3. Core Features
1. **Doctor-Grade Family Intake & Profile Context:**
   - Bidirectional metric and imperial unit support (`kg`/`lbs`, `cm`/`ft-in`).
   - Medical context flags used automatically during symptom evaluation: age, sex, pregnancy/lactation, menstruation status, recent surgery/post-op recovery, chronic conditions, allergies, daily medicines, and prior lab history.
   - Frequent saved locations (Home, Work, Village) via city search, interactive offline pin-drop map, or GPS.
2. **100% Offline Rule-Based Medical Engine:**
   - Instant safety override for 18 emergency red-flag categories (cardiac chest pain, stroke FAST, choking, anaphylaxis, snakebite, poisoning, drowning, obstetric emergencies, post-op sepsis, etc.).
   - Combinatorial multi-symptom evaluation across everyday, pediatric, maternal, gynecological, surgical, infectious (dengue, typhoid, malaria, TB), hematologic, and rare specialty conditions.
   - Strict non-diagnostic wording, verified safe home remedies, explicit "when no safe home remedy exists" warnings, and DRAP antimicrobial stewardship blocking antibiotics/prescription dosages.
3. **Interactive Visual First-Aid Pacers & Audio:**
   - Animated 110 BPM CPR Chest Compression pacer with crisp audio beat ticks.
   - Drowning / Rescue Breathing visual cycle pacer and Choking (5 Back Blows + 5 Abdominal/Chest Thrusts) guide.
   - Burn 20-minute cool water timer, Seizure 5-minute watch, Severe Bleeding pressure timer, Sugar 15-15 hypo rule, and 2-minute Grounding/Cyclic Sighing breath pacer.
4. **Offline Public & Private Hospital Locator + Pin-Drop Map:**
   - Nationwide Pakistan hospital directory covering public (PIMS, Mayo, JPMC, Civil, LRH, BMC, DHQs, THQs, BHUs) and private/trust hospitals (Shifa, Aga Khan, Shaukat Khanum, Indus, Rehman Medical, CMH, Doctors Hospital, Ziauddin) across major cities and remote valleys/districts.
   - Interactive offline pin-drop cursor map with Haversine distance ranking and All / Public / Private filtering.
5. **Scientific Multi-Goal Nutrition & Activity Coach:**
   - Multi-select health goals (Weight Loss, Muscle Gain, Sugar Control, BP Control, Energy, Senior Mobility, Balanced) paired with Desi, Western/Continental, or Mixed meal options calibrated to WHO, DASH, Mediterranean, and Harvard Healthy Eating Plate standards.
   - Auto step counter, water tracker, midnight-safe sleep logger, structured lab value analyzer, and local medicine/exercise alarms.
6. **Zero-Tracker Local Encrypted Vault:**
   - PBKDF2 + AES-GCM-256 per-account encryption stored only on-device with encrypted backup export/restore and 1-click full data wipe.
