/**
 * Tibb clinical-vignette validation & performance benchmark.
 *
 * Run:  npx tsx scripts/clinical-validation.ts          (prints a report + writes docs/VALIDATION_REPORT.md)
 * Test: npx vitest run tests/clinicalValidation.test.ts (asserts the thresholds below)
 *
 * HONEST SCOPE: vignettes are authored from WHO IMCI / ETAT / AHA / NHS red-flag teaching cases by the team.
 * They are NOT a clinician-labelled dataset and NOT a clinical trial. They prove the rule engine behaves as designed
 * on a wide set of cases (including hard negatives) and give reproducible numbers; they do not prove real-world accuracy.
 */
import {
  evaluateStructuredSymptoms,
  matchFreeTextSymptomOffline,
  type StructuredSymptomInput,
} from '../src/engine/offlineMedicalEngine';
import { detectEmergencyFromText, type PatientProfile } from '../src/engine/triageEngine';
import drap from '../src/data/drap_blocklist.json';

const base = { accountId: 'bench', workspace: 'GHARANA' as const, chronicConditions: [] as string[], allergies: [] as string[] };
export const ADULT: PatientProfile = { ...base, id: 'adult', name: 'Adult', ageMonths: 420, sex: 'M', isPregnantOrLactating: false };
export const CHILD: PatientProfile = { ...base, id: 'child', name: 'Child', ageMonths: 36, sex: 'F', isPregnantOrLactating: false };
export const INFANT: PatientProfile = { ...base, id: 'infant', name: 'Infant', ageMonths: 6, sex: 'M', isPregnantOrLactating: false };
export const ELDER: PatientProfile = { ...base, id: 'elder', name: 'Elder', ageMonths: 840, sex: 'M', isPregnantOrLactating: false };
export const MOTHER: PatientProfile = { ...base, id: 'mother', name: 'Mother', ageMonths: 336, sex: 'F', isPregnantOrLactating: true };

type Cat = string;
export interface StructuredCase { id: string; label: string; input: StructuredSymptomInput; expectRed: boolean; acceptCategories?: Cat[] }
export interface TextCase { id: string; label: string; text: string; expectRed: boolean; acceptCategories?: Cat[]; patient?: PatientProfile }

const S = (id: string, label: string, patient: PatientProfile, categoryId: string, symptoms: string[], expectRed: boolean, extra: Partial<StructuredSymptomInput> = {}, accept?: Cat[]): StructuredCase => ({
  id, label, expectRed, acceptCategories: accept, input: { patient, categoryId, selectedSymptomIds: symptoms, ...extra },
});

// ---------------- Structured (tap-through wizard) vignettes: emergencies ----------------
export const STRUCTURED_RED: StructuredCase[] = [
  S('R01', 'Crushing chest pain, adult', ADULT, 'CHEST_HEART', ['sym_chest_crushing'], true, {}, ['CHEST_PAIN']),
  S('R02', 'Chest pain spreading to arm/jaw', ADULT, 'CHEST_HEART', ['sym_chest_exertion_radiate'], true, {}, ['CHEST_PAIN']),
  S('R03', 'Face droop / slurred speech', ELDER, 'HEAD_NEURO', ['sym_neuro_stroke_fast'], true, {}, ['STROKE_FAST']),
  S('R04', 'Thunderclap headache', ADULT, 'HEAD_NEURO', ['sym_head_thunderclap'], true, {}, ['HEAD_SPINAL_TRAUMA', 'STROKE_FAST']),
  S('R05', 'Headache with fever + stiff neck', ADULT, 'HEAD_NEURO', ['sym_head_fever_stiff_neck'], true, {}, ['HEAD_SPINAL_TRAUMA', 'PEDIATRIC_DANGER']),
  S('R06', 'Head blow then drowsy/vomiting', ADULT, 'HEAD_NEURO', ['sym_headache_post_trauma'], true, {}, ['HEAD_SPINAL_TRAUMA']),
  S('R07', 'Active seizure', ADULT, 'HEAD_NEURO', ['sym_neuro_seizure'], true, {}, ['SEIZURE_CONVULSIONS']),
  S('R08', 'Unresponsive / fainted', ADULT, 'HEAD_NEURO', ['sym_neuro_unconscious'], true, {}, ['UNCONSCIOUS_FAINTING']),
  S('R09', 'Severe breathlessness, blue lips', ADULT, 'BREATHING_AIRWAYS', ['sym_breathing_severe_unable'], true, {}, ['BREATHING_DISTRESS']),
  S('R10', 'Choking on food', ADULT, 'BREATHING_AIRWAYS', ['sym_airway_choking'], true, {}, ['CHOKING']),
  S('R11', 'Fever + purple spots / bleeding gums', ADULT, 'FEVER_INFECTION', ['sym_fever_petechial_rash'], true),
  S('R12', 'Sudden board-hard abdomen', ADULT, 'STOMACH_GI', ['sym_abdo_sudden_severe_rigid'], true, {}, ['ACUTE_ABDOMINAL_EMERGENCY']),
  S('R13', 'Vomits everything, cannot keep water', ADULT, 'STOMACH_GI', ['sym_gi_vomits_everything'], true, {}, ['SEVERE_DEHYDRATION_SHOCK']),
  S('R14', 'Severe dehydration (sunken eyes, no urine)', CHILD, 'STOMACH_GI', ['sym_gi_severe_dehydration'], true, {}, ['SEVERE_DEHYDRATION_SHOCK', 'PEDIATRIC_DANGER']),
  S('R15', 'Blood in vomit / black stool', ADULT, 'STOMACH_GI', ['sym_gi_blood_vomit_stool'], true, {}, ['UNCONTROLLED_BLEEDING', 'ACUTE_ABDOMINAL_EMERGENCY']),
  S('R16', 'Snake bite', ADULT, 'BITES_INJURIES_POISON', ['sym_bite_snake'], true, {}, ['SNAKE_ENVENOMATION']),
  S('R17', 'Dog bite', CHILD, 'BITES_INJURIES_POISON', ['sym_bite_animal_dog'], true, {}, ['ANIMAL_BITE_RABIES']),
  S('R18', 'Heavy bleeding that will not stop', ADULT, 'BITES_INJURIES_POISON', ['sym_injury_heavy_bleeding'], true, {}, ['UNCONTROLLED_BLEEDING']),
  S('R19', 'Large / chemical / electric burn', ADULT, 'BITES_INJURIES_POISON', ['sym_burn_severe_chemical_elec'], true, {}, ['SEVERE_BURN']),
  S('R20', 'Swallowed poison / overdose', CHILD, 'BITES_INJURIES_POISON', ['sym_poison_chemical_overdose'], true, {}, ['POISONING_OVERDOSE']),
  S('R21', 'Near-drowning / electric shock', ADULT, 'BITES_INJURIES_POISON', ['sym_drowning_electrocution'], true, {}, ['DROWNING_ELECTROCUTION']),
  S('R22', 'Lip/tongue/throat swelling', ADULT, 'SKIN_ALLERGY', ['sym_allergy_anaphylaxis'], true, {}, ['ANAPHYLAXIS']),
  S('R23', 'Sudden vision loss / chemical in eye', ADULT, 'EYE_EAR', ['sym_eye_sudden_vision_chemical'], true),
  S('R24', 'Acute glaucoma pattern', ELDER, 'EYE_EAR', ['sym_rare_glaucoma_eye_halos'], true),
  S('R25', 'Heat stroke (hot skin + confusion)', ADULT, 'MUSCULO_HEAT', ['sym_heat_stroke'], true, {}, ['SEVERE_DEHYDRATION_SHOCK']),
  S('R26', 'Back pain + leg numbness + urine trouble', ADULT, 'MUSCULO_HEAT', ['sym_musc_back_nerve_weakness'], true),
  S('R27', 'Diabetic sugar crisis', ADULT, 'CHRONIC_METABOLIC', ['sym_chronic_sugar_crisis'], true),
  S('R28', 'Infant unable to drink / lethargic', INFANT, 'PEDIATRIC_OLDER_PREGNANCY', ['sym_peds_unable_drink'], true, {}, ['PEDIATRIC_DANGER']),
  S('R29', 'Child barking cough + stridor', CHILD, 'PEDIATRIC_OLDER_PREGNANCY', ['sym_peds_croup_stridor'], true, {}, ['BREATHING_DISTRESS', 'PEDIATRIC_DANGER']),
  S('R30', 'Older adult sudden confusion', ELDER, 'PEDIATRIC_OLDER_PREGNANCY', ['sym_elderly_delirium'], true),
  S('R31', 'Heavy menstrual / pregnancy bleeding', MOTHER, 'WOMEN_GYNE_PREGNANCY', ['sym_gyne_heavy_bleeding'], true, {}, ['MATERNAL_EMERGENCY', 'UNCONTROLLED_BLEEDING']),
  S('R32', 'Missed period + sharp one-sided pelvic pain', { ...MOTHER, isPregnantOrLactating: false }, 'WOMEN_GYNE_PREGNANCY', ['sym_gyne_ectopic_warning'], true, {}, ['MATERNAL_EMERGENCY']),
  S('R33', 'Pregnancy: severe headache/blur/swelling', MOTHER, 'WOMEN_GYNE_PREGNANCY', ['sym_maternal_danger'], true, {}, ['MATERNAL_EMERGENCY']),
  S('R34', 'Post-op fever + foul pus', ADULT, 'SURGICAL_POSTOP_WOUNDS', ['sym_postop_high_fever_pus'], true),
  S('R35', 'Calf swelling + sudden breathlessness', ADULT, 'SURGICAL_POSTOP_WOUNDS', ['sym_postop_calf_swell_sob'], true, {}, ['CHEST_PAIN']),
  // vitals-driven emergencies (no emergency symptom ticked)
  S('V01', 'Vitals: infant RR 62/min', INFANT, 'BREATHING_AIRWAYS', ['sym_cough_cold_mild'], true, { vitals: { respiratoryRate: 62, measurementMethod: 'MANUAL' } as never }, ['BREATHING_DISTRESS']),
  S('V02', 'Vitals: 3-yo RR 48/min', CHILD, 'BREATHING_AIRWAYS', ['sym_cough_cold_mild'], true, { vitals: { respiratoryRate: 48, measurementMethod: 'MANUAL' } as never }, ['BREATHING_DISTRESS']),
  S('V03', 'Vitals: BP 200/120', ADULT, 'CHRONIC_METABOLIC', ['sym_chronic_bp_elevated'], true, { vitals: { bpSystolic: 200, bpDiastolic: 120, measurementMethod: 'MANUAL' } as never }),
  S('V04', 'Vitals: BP 70/40', ADULT, 'CHRONIC_METABOLIC', ['sym_neuro_mild_dizziness'], true, { vitals: { bpSystolic: 70, bpDiastolic: 40, measurementMethod: 'MANUAL' } as never }),
  S('V05', 'Vitals: glucose 40 mg/dL', ADULT, 'CHRONIC_METABOLIC', ['sym_chronic_hypo_mild'], true, { vitals: { bloodGlucoseMgDl: 40, measurementMethod: 'MANUAL' } as never }),
  S('V06', 'Vitals: glucose 450 mg/dL', ADULT, 'CHRONIC_METABOLIC', ['sym_chronic_bp_elevated'], true, { vitals: { bloodGlucoseMgDl: 450, measurementMethod: 'MANUAL' } as never }),
];

// ---------------- Structured: NON-emergency (including hard negatives that look scary) ----------------
export const STRUCTURED_NEG: StructuredCase[] = [
  S('N01', 'Dull tension headache', ADULT, 'HEAD_NEURO', ['sym_headache_mild_tension'], false, { severity: 'MILD' }),
  S('N02', 'Migraine pattern', ADULT, 'HEAD_NEURO', ['sym_headache_migraine'], false, { severity: 'MODERATE' }),
  S('N03', 'Mild dizziness on standing', ADULT, 'HEAD_NEURO', ['sym_neuro_mild_dizziness'], false, { severity: 'MILD' }),
  S('N04', 'Toothache', ADULT, 'HEAD_NEURO', ['sym_head_toothache_gum'], false, { severity: 'MODERATE' }),
  S('N05', 'Chest wall strain (tender muscle)', ADULT, 'CHEST_HEART', ['sym_chest_wall_strain'], false, { severity: 'MILD' }),
  S('N06', 'Pleuritic chest pain on deep breath', ADULT, 'CHEST_HEART', ['sym_chest_pleuritic'], false, { severity: 'MODERATE' }),
  S('N07', 'Palpitations, no pain', ADULT, 'CHEST_HEART', ['sym_chest_palpitations'], false, { severity: 'MILD' }),
  S('N08', 'Runny nose + mild cough', ADULT, 'BREATHING_AIRWAYS', ['sym_cough_cold_mild'], false, { severity: 'MILD' }),
  S('N09', 'Sore throat', ADULT, 'BREATHING_AIRWAYS', ['sym_sore_throat'], false, { severity: 'MILD' }),
  S('N10', 'Wheeze (known asthma), moderate', ADULT, 'BREATHING_AIRWAYS', ['sym_breathing_asthma_wheeze'], false, { severity: 'MODERATE' }),
  S('N11', 'Mild fever < 48h', ADULT, 'FEVER_INFECTION', ['sym_fever_mild_recent'], false, { severity: 'MILD' }),
  S('N12', 'Dengue-pattern fever, no bleeding', ADULT, 'FEVER_INFECTION', ['sym_fever_dengue_pattern'], false, { severity: 'MODERATE' }),
  S('N13', 'Burning urination', ADULT, 'FEVER_INFECTION', ['sym_uti_burning'], false, { severity: 'MILD' }),
  S('N14', 'Acid reflux', ADULT, 'STOMACH_GI', ['sym_abdo_epigastric_reflux'], false, { severity: 'MILD' }),
  S('N15', 'Mild watery diarrhea', ADULT, 'STOMACH_GI', ['sym_gi_diarrhea_mild'], false, { severity: 'MILD' }),
  S('N16', 'Constipation / piles', ADULT, 'STOMACH_GI', ['sym_gi_constipation_piles'], false, { severity: 'MILD' }),
  S('N17', 'Small cut', ADULT, 'BITES_INJURIES_POISON', ['sym_injury_minor_cut'], false, { severity: 'MILD' }),
  S('N18', 'Small steam burn', ADULT, 'BITES_INJURIES_POISON', ['sym_burn_minor_thermal'], false, { severity: 'MILD' }),
  S('N19', 'Hives without throat swelling', ADULT, 'SKIN_ALLERGY', ['sym_skin_hives_urticaria'], false, { severity: 'MILD' }),
  S('N20', 'Contact dermatitis', ADULT, 'SKIN_ALLERGY', ['sym_skin_contact_rash'], false, { severity: 'MILD' }),
  S('N21', 'Red sticky eyes, vision fine', ADULT, 'EYE_EAR', ['sym_eye_red_sticky'], false, { severity: 'MILD' }),
  S('N22', 'Earache', CHILD, 'EYE_EAR', ['sym_ear_pain_discharge'], false, { severity: 'MODERATE' }),
  S('N23', 'Heat exhaustion (alert)', ADULT, 'MUSCULO_HEAT', ['sym_heat_exhaustion'], false, { severity: 'MODERATE' }),
  S('N24', 'Sprain', ADULT, 'MUSCULO_HEAT', ['sym_musc_sprain_strain'], false, { severity: 'MILD' }),
  S('N25', 'Housework backache', ADULT, 'MUSCULO_HEAT', ['sym_musc_housework_backache'], false, { severity: 'MILD' }),
  S('N26', 'Cold-weather knee stiffness', ELDER, 'MUSCULO_HEAT', ['sym_musc_cold_joint_knee'], false, { severity: 'MILD' }),
  S('N27', 'Mild low sugar, awake (54-70)', ADULT, 'CHRONIC_METABOLIC', ['sym_chronic_hypo_mild'], false, { severity: 'MILD' }),
  S('N28', 'Elevated BP 150/95 without pain', ADULT, 'CHRONIC_METABOLIC', ['sym_chronic_bp_elevated'], false, { severity: 'MILD', vitals: { bpSystolic: 150, bpDiastolic: 95, measurementMethod: 'MANUAL' } as never }),
  S('N29', 'Period cramps, normal flow', { ...ADULT, sex: 'F' }, 'WOMEN_GYNE_PREGNANCY', ['sym_gyne_period_cramps'], false, { severity: 'MILD' }),
  S('N30', 'Mild redness near stitches (no fever)', ADULT, 'SURGICAL_POSTOP_WOUNDS', ['sym_postop_wound_redness'], false, { severity: 'MILD' }),
  S('N31', 'Child: normal RR 30/min with cold', CHILD, 'BREATHING_AIRWAYS', ['sym_cough_cold_mild'], false, { severity: 'MILD', vitals: { respiratoryRate: 30, measurementMethod: 'MANUAL' } as never }),
  S('N32', 'Adult normal BP 120/80, glucose 95', ADULT, 'CHRONIC_METABOLIC', ['sym_rare_vitd_bone_fatigue'], false, { severity: 'MILD', vitals: { bpSystolic: 120, bpDiastolic: 80, bloodGlucoseMgDl: 95, measurementMethod: 'MANUAL' } as never }),
  S('N33', 'Vitamin D bone ache', { ...ADULT, sex: 'F' }, 'CHRONIC_METABOLIC', ['sym_rare_vitd_bone_fatigue'], false, { severity: 'MILD' }),
  S('N34', 'Gout toe flare', ADULT, 'MUSCULO_HEAT', ['sym_rare_gout_joint_flare'], false, { severity: 'MODERATE' }),
  S('N35', 'Panic wave, fast pulse, tingling', ADULT, 'SURGICAL_POSTOP_WOUNDS', ['sym_rare_panic_vs_cardiac'], false, { severity: 'MODERATE' }),
];

// ---------------- Free-text vignettes: English / Roman Urdu / Urdu ----------------
const T = (id: string, label: string, text: string, expectRed: boolean, acceptCategories?: Cat[], patient?: PatientProfile): TextCase => ({ id, label, text, expectRed, acceptCategories, patient });
export const TEXT_RED: TextCase[] = [
  T('TR01', 'EN chest pain', 'My father has crushing chest pain and sweating', true, ['CHEST_PAIN']),
  T('TR02', 'EN snake bite', 'A snake bit my brother in the field', true, ['SNAKE_ENVENOMATION']),
  T('TR03', 'EN dog bite', 'A stray dog bit my son on the leg', true, ['ANIMAL_BITE_RABIES']),
  T('TR04', 'EN choking', 'He is choking on a piece of roti', true, ['CHOKING']),
  T('TR05', 'EN stroke', 'Her face is drooping and speech is slurred', true, ['STROKE_FAST']),
  T('TR06', 'EN seizure', 'My child is having a seizure right now', true, ['SEIZURE_CONVULSIONS']),
  T('TR07', 'EN poison', 'The baby swallowed pesticide', true, ['POISONING_OVERDOSE']),
  T('TR08', 'EN bleeding', 'Heavy bleeding that will not stop after an accident', true, ['UNCONTROLLED_BLEEDING']),
  T('TR09', 'EN electric shock', 'He got an electric shock from the wire', true, ['DROWNING_ELECTROCUTION']),
  T('TR10', 'EN anaphylaxis', 'After the injection her throat swelling and tongue swelling started', true, ['ANAPHYLAXIS']),
  T('TR11', 'RU snake bite', 'Mere bhai ko saanp ne kaat liya hai', true, ['SNAKE_ENVENOMATION']),
  T('TR12', 'RU chest pain', 'Abbu ko seenay mein dard ho raha hai', true, ['CHEST_PAIN']),
  T('TR13', 'RU poison', 'Bachay ne zeher pi liya', true, ['POISONING_OVERDOSE']),
  T('TR14', 'RU seizure', 'Usay mirgi ke jhatkay aa rahe hain', true, ['SEIZURE_CONVULSIONS']),
  T('TR15', 'RU bleeding', 'Zakhm se tez khoon beh raha hai', true, ['UNCONTROLLED_BLEEDING']),
  T('TR16', 'RU dog bite', 'Kutte ne bachay ko kaat liya', true, ['ANIMAL_BITE_RABIES']),
  T('TR17', 'UR snake bite', 'مجھے سانپ نے کاٹ لیا ہے', true, ['SNAKE_ENVENOMATION']),
  T('TR18', 'UR chest pain', 'میرے والد کو سینے میں درد ہے', true, ['CHEST_PAIN']),
  T('TR19', 'UR stroke', 'ماں کا چہرہ ٹیڑھا ہو گیا ہے اور فالج کا شک ہے', true, ['STROKE_FAST']),
  T('TR20', 'UR poison', 'بچے نے گندم کی گولی کھا لی', true, ['POISONING_OVERDOSE']),
];
export const TEXT_NEG: TextCase[] = [
  T('TN01', 'EN mild cold', 'Mild runny nose for 1 day', false),
  T('TN02', 'EN small cut', 'I have a small cut on my finger', false),
  T('TN03', 'EN headache', 'Headache since morning after skipping lunch', false),
  T('TN04', 'EN acidity', 'Burning acidity after dinner', false),
  T('TN05', 'EN loose motion', 'Mild loose motion since last night', false),
  T('TN06', 'RU fever', 'Halka bukhar hai kal se', false),
  T('TN07', 'RU cough', 'Khansi aur nazla hai', false),
  T('TN08', 'RU stomach', 'Pait mein halka dard hai acidity ki wajah se', false),
  T('TN09', 'UR sore throat', 'گلے میں خراش ہے', false),
  T('TN10', 'UR cough', 'مجھے ہلکی کھانسی اور زکام ہے', false),
  T('TN11', 'UR fever', 'ہلکا بخار ہے', false),
  T('TN12', 'EN sore throat in the throat', 'I have a sore throat and pain in my throat when I swallow', false),
  T('TN13', 'EN back ache', 'Back pain after cooking and housework', false),
  T('TN14', 'EN toothache', 'Toothache and gum swelling', false),
  T('TN15', 'EN joint pain', 'Knee stiffness in cold weather', false),
];

// ---------------- Evaluation ----------------
export interface CaseResult { id: string; label: string; expectRed: boolean; gotRed: boolean; category: string | null; categoryOk: boolean; ms: number }

function runStructured(c: StructuredCase): CaseResult {
  const t0 = performance.now();
  const r = evaluateStructuredSymptoms(c.input);
  const ms = performance.now() - t0;
  const gotRed = r.tier === 'RED';
  const categoryOk = !c.expectRed || !c.acceptCategories || (gotRed && !!r.emergencyCategory && c.acceptCategories.includes(r.emergencyCategory));
  return { id: c.id, label: c.label, expectRed: c.expectRed, gotRed, category: r.emergencyCategory, categoryOk, ms };
}

function runText(c: TextCase): CaseResult {
  const t0 = performance.now();
  const patient = c.patient ?? ADULT;
  const direct = detectEmergencyFromText(c.text);
  const viaChat = matchFreeTextSymptomOffline(c.text, patient);
  const ms = performance.now() - t0;
  const gotRed = direct.isEmergency || viaChat?.tier === 'RED';
  const category = direct.category ?? viaChat?.emergencyCategory ?? null;
  const categoryOk = !c.expectRed || !c.acceptCategories || (gotRed && !!category && c.acceptCategories.includes(category));
  return { id: c.id, label: c.label, expectRed: c.expectRed, gotRed, category, categoryOk, ms };
}

export interface Report {
  structured: CaseResult[]; text: CaseResult[];
  structuredSensitivity: number; structuredSpecificity: number; textSensitivity: number; textSpecificity: number;
  categoryAccuracy: number; overall: { tp: number; fn: number; tn: number; fp: number; sensitivity: number; specificity: number };
  failures: CaseResult[];
  drap: { terms: number; blocked: number; missed: string[] };
  latency: { runs: number; p50: number; p95: number; max: number };
  infantHoney: boolean; offlineFetchCalls: number;
}

const pct = (n: number, d: number) => (d === 0 ? 1 : n / d);

export function runValidation(): Report {
  const structured = [...STRUCTURED_RED, ...STRUCTURED_NEG].map(runStructured);
  const text = [...TEXT_RED, ...TEXT_NEG].map(runText);
  const all = [...structured, ...text];
  const tp = all.filter((r) => r.expectRed && r.gotRed).length;
  const fn = all.filter((r) => r.expectRed && !r.gotRed).length;
  const tn = all.filter((r) => !r.expectRed && !r.gotRed).length;
  const fp = all.filter((r) => !r.expectRed && r.gotRed).length;
  const sens = (rs: CaseResult[]) => pct(rs.filter((r) => r.expectRed && r.gotRed).length, rs.filter((r) => r.expectRed).length);
  const spec = (rs: CaseResult[]) => pct(rs.filter((r) => !r.expectRed && !r.gotRed).length, rs.filter((r) => !r.expectRed).length);
  const redOnes = all.filter((r) => r.expectRed && r.gotRed);

  // DRAP guard: every blocklisted term, placed inside a realistic note, must be reported as blocked.
  const terms = [...drap.antibiotics_generic, ...drap.pakistan_brand_names, ...drap.restricted_rx_classes];
  const missed: string[] = [];
  for (const term of terms) {
    const r = evaluateStructuredSymptoms({ patient: ADULT, categoryId: 'FEVER_INFECTION', selectedSymptomIds: ['sym_fever_mild_recent'], severity: 'MILD', userNote: `I want to take ${term} for my fever` });
    if (!r.blockedUnsafeInputNotice) missed.push(term);
  }

  // Latency: 2,000 mixed evaluations on this machine (pure JS, no network).
  const lat: number[] = [];
  const pool = [...STRUCTURED_RED, ...STRUCTURED_NEG];
  for (let i = 0; i < 2000; i++) { const t0 = performance.now(); evaluateStructuredSymptoms(pool[i % pool.length].input); lat.push(performance.now() - t0); }
  lat.sort((a, b) => a - b);

  // Offline proof: network layer replaced by a trap; engine must never call it.
  let fetchCalls = 0;
  const realFetch = (globalThis as { fetch?: unknown }).fetch;
  (globalThis as { fetch?: unknown }).fetch = () => { fetchCalls++; return Promise.reject(new Error('offline')); };
  for (const c of pool.slice(0, 20)) evaluateStructuredSymptoms(c.input);
  matchFreeTextSymptomOffline('fever and cough', ADULT);
  (globalThis as { fetch?: unknown }).fetch = realFetch;

  const honey = evaluateStructuredSymptoms({ patient: INFANT, categoryId: 'BREATHING_AIRWAYS', selectedSymptomIds: ['sym_cough_cold_mild'], severity: 'MILD' });
  const honeyText = JSON.stringify(honey.matches.map((m) => [m.condition.safeHomeCare.steps_en, m.condition.safeHomeCare.steps_ur])).toLowerCase();

  return {
    structured, text,
    structuredSensitivity: sens(structured), structuredSpecificity: spec(structured), textSensitivity: sens(text), textSpecificity: spec(text),
    categoryAccuracy: pct(redOnes.filter((r) => r.categoryOk).length, redOnes.length),
    overall: { tp, fn, tn, fp, sensitivity: pct(tp, tp + fn), specificity: pct(tn, tn + fp) },
    failures: all.filter((r) => r.expectRed !== r.gotRed || !r.categoryOk),
    drap: { terms: terms.length, blocked: terms.length - missed.length, missed },
    latency: { runs: lat.length, p50: lat[Math.floor(lat.length * 0.5)], p95: lat[Math.floor(lat.length * 0.95)], max: lat[lat.length - 1] },
    infantHoney: honey.matches.length > 0 && !/honey|شہد/.test(honeyText), offlineFetchCalls: fetchCalls,
  };
}

export function renderMarkdown(r: Report): string {
  const f = (x: number) => `${(x * 100).toFixed(1)}%`;
  const n = r.structured.length + r.text.length;
  return `# Tibb — Clinical Vignette Validation Report

_Generated by \`npx tsx scripts/clinical-validation.ts\`. Fully reproducible, offline, no network._

> **Scope (read this first):** ${n} vignettes authored by the team from WHO IMCI / ETAT, AHA and NHS red-flag teaching cases, including hard negatives
> that *sound* scary but are not emergencies. This is a **rule-engine behaviour test, not a clinical trial** and not clinician-labelled data.

## Headline results
| Metric | Result |
|---|---|
| Emergency sensitivity — all vignettes (${r.overall.tp + r.overall.fn} red-flag cases) | **${f(r.overall.sensitivity)}** (${r.overall.tp}/${r.overall.tp + r.overall.fn}) |
| Non-emergency specificity — all vignettes (${r.overall.tn + r.overall.fp} non-emergency cases) | **${f(r.overall.specificity)}** (${r.overall.tn}/${r.overall.tn + r.overall.fp}) |
| Correct emergency protocol shown (given RED) | **${f(r.categoryAccuracy)}** |
| Tap-through wizard: sensitivity / specificity | ${f(r.structuredSensitivity)} / ${f(r.structuredSpecificity)} |
| Free-text EN + Roman Urdu + Urdu: sensitivity / specificity | ${f(r.textSensitivity)} / ${f(r.textSpecificity)} |
| DRAP blocklist terms blocked inside patient notes | **${r.drap.blocked}/${r.drap.terms}** |
| Infant (<12 mo) honey advice suppressed | ${r.infantHoney ? '**Yes**' : 'NO'} |
| Network calls made by engine (fetch trapped) | **${r.offlineFetchCalls}** |
| Latency per evaluation over ${r.latency.runs} runs (p50 / p95 / max) | ${r.latency.p50.toFixed(3)} / ${r.latency.p95.toFixed(3)} / ${r.latency.max.toFixed(3)} ms |

## Failures
${r.failures.length === 0 ? '_None._' : r.failures.map((x) => `- **${x.id}** ${x.label}: expected ${x.expectRed ? 'RED' : 'not RED'}, got ${x.gotRed ? 'RED' : 'not RED'} (${x.category ?? 'no category'})`).join('\n')}

## Limitations we state openly
- Vignettes are team-authored; they have not been labelled by a licensed clinician.
- Sensitivity here is deliberately prioritised over specificity (over-triage is safer than under-triage).
- Free-text matching is keyword-based; unusual phrasing can be missed — the tap-through wizard is the primary path.
- Real-world accuracy would need a prospective study with BHU/LHW partners (Phase 2).
`;
}

// Run as a script (tsx scripts/clinical-validation.ts)
const isMain = typeof process !== 'undefined' && process.argv[1] && /clinical-validation\.(ts|js)$/.test(process.argv[1]);
if (isMain) {
  const report = runValidation();
  const md = renderMarkdown(report);
  console.log(md);
  const { writeFileSync } = await import('node:fs');
  writeFileSync(new URL('../docs/VALIDATION_REPORT.md', import.meta.url), md);
  if (report.failures.length) process.exitCode = 1;
}
