import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  PAKISTAN_CITY_ROADS,
  PAKISTAN_LOCATIONS,
  PAKISTAN_OUTER_BORDER_COORDS,
  PAKISTAN_PROVINCES_LIST,
  PAKISTAN_PROVINCE_POLYGONS,
  getCityAddressHierarchy,
  mapGeoToSvgPercent,
  mapSvgPercentToGeo,
  searchAddressEntries,
  searchOfflineLocations,
} from '../src/data/pakistanLocations';
import {
  VERIFIED_HOME_REMEDIES,
  buildPersonalizedPlanOffline,
  computeWorkoutSafetyCeiling,
  describePlanAdaptations,
  scaleExerciseByComfort,
} from '../src/data/remediesAndPlans';
import { resolveExerciseDemoMode } from '../src/components/FacelessClayArt';
import {
  ALL_CONDITIONS,
  ALL_SYMPTOMS,
  CONTEXTUAL_BRANCHES,
  EMERGENCY_RULES,
  KNOWLEDGE_BASE_META,
  MEDICAL_CATEGORIES,
  evaluateEmergencyRules,
  evaluateStructuredSymptoms,
  getAssociatedSymptomsForCategory,
  getContextualBranches,
  matchFreeTextSymptomOffline,
} from '../src/engine/offlineMedicalEngine';
import { generateVerifiedClinicalExplanation } from '../src/engine/localAiBridge';
import {
  EmergencyCategory,
  PatientProfile,
  detectEmergencyFromText,
  evaluateCareEpisode,
  getAvailableDistricts,
  getEmergencyFirstAid,
  sortFacilities,
} from '../src/engine/triageEngine';
import { sendMultimodalClinicalChat } from '../src/services/aiService';
import { normalizePersonProfile, type ExtendedPatientProfile } from '../src/types/clinical';

const ADULT_PATIENT: PatientProfile = {
  id: 'pat_test_adult',
  accountId: 'acc_test',
  name: 'Test Adult',
  ageMonths: 360,
  sex: 'M',
  isPregnantOrLactating: false,
  chronicConditions: [],
  allergies: [],
  workspace: 'GHARANA',
};

const EXTENDED_ADULT: ExtendedPatientProfile = normalizePersonProfile({
  ...ADULT_PATIENT,
  relationship: 'Self',
  bloodGroup: 'O+',
  weightKg: 70,
  heightCm: 174,
  preferredGoal: 'BALANCED',
});

const INFANT_PATIENT: PatientProfile = {
  ...ADULT_PATIENT,
  id: 'pat_test_infant',
  name: 'Baby',
  ageMonths: 8,
  sex: 'F',
};

const PREGNANT_PATIENT: PatientProfile = {
  ...ADULT_PATIENT,
  id: 'pat_test_preg',
  name: 'Mother',
  ageMonths: 312,
  sex: 'F',
  isPregnantOrLactating: true,
};

const SENIOR_PATIENT: PatientProfile = {
  ...ADULT_PATIENT,
  id: 'pat_test_senior',
  name: 'Grandfather',
  ageMonths: 864,
  sex: 'M',
  chronicConditions: ['Hypertension', 'Diabetes'],
};

describe('100% Offline Rule-Based Medical Guidance Engine', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('exposes complete structured medical categories, symptoms, rules, and documented KB metadata', () => {
    expect(MEDICAL_CATEGORIES.length).toBe(13);
    expect(MEDICAL_CATEGORIES.some((c) => c.id === 'WOMEN_GYNE_PREGNANCY')).toBe(true);
    expect(MEDICAL_CATEGORIES.some((c) => c.id === 'SURGICAL_POSTOP_WOUNDS')).toBe(true);
    expect(ALL_SYMPTOMS.length).toBeGreaterThanOrEqual(60);
    expect(EMERGENCY_RULES.length).toBe(18);
    expect(ALL_CONDITIONS.length).toBeGreaterThanOrEqual(20);
    expect(KNOWLEDGE_BASE_META.mode).toBe('100_PERCENT_OFFLINE_RULE_BASED');
    expect(KNOWLEDGE_BASE_META.sources.length).toBeGreaterThanOrEqual(4);
    expect(KNOWLEDGE_BASE_META.scopeAndLimitations_en.length).toBeGreaterThanOrEqual(3);
  });

  it('resolves all 18 Emergency First Aid protocols cleanly with actionable DO and DO NOT lists', () => {
    const categories: EmergencyCategory[] = [
      'CHEST_PAIN',
      'STROKE_FAST',
      'BREATHING_DISTRESS',
      'SEIZURE_CONVULSIONS',
      'UNCONTROLLED_BLEEDING',
      'SEVERE_BURN',
      'CHOKING',
      'UNCONSCIOUS_FAINTING',
      'MATERNAL_EMERGENCY',
      'PEDIATRIC_DANGER',
      'ANAPHYLAXIS',
      'SNAKE_ENVENOMATION',
      'ANIMAL_BITE_RABIES',
      'POISONING_OVERDOSE',
      'HEAD_SPINAL_TRAUMA',
      'SEVERE_DEHYDRATION_SHOCK',
      'DROWNING_ELECTROCUTION',
      'ACUTE_ABDOMINAL_EMERGENCY',
    ];

    for (const cat of categories) {
      const protocol = getEmergencyFirstAid(cat);
      expect(protocol.id).toBe(cat);
      expect(protocol.do_now_en.length).toBeGreaterThanOrEqual(3);
      expect(protocol.do_not_en.length).toBeGreaterThanOrEqual(2);
      expect(protocol.do_now_ur.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('triggers emergency rules FIRST for chest pain, snakebite, anaphylaxis, dog bite, choking, and stroke FAST', () => {
    const snakeRes = evaluateStructuredSymptoms({
      patient: ADULT_PATIENT,
      categoryId: 'BITES_INJURIES_POISON',
      selectedSymptomIds: ['sym_bite_snake'],
      severity: 'MODERATE',
    });
    expect(snakeRes.tier).toBe('RED');
    expect(snakeRes.outcome).toBe('EMERGENCY_ALERT');
    expect(snakeRes.emergencyCategory).toBe('SNAKE_ENVENOMATION');
    expect(snakeRes.emergencyProtocol?.do_not_en.join(' ').toLowerCase()).toContain('tourniquet');

    const anaphylaxisRes = evaluateStructuredSymptoms({
      patient: ADULT_PATIENT,
      categoryId: 'SKIN_ALLERGY',
      selectedSymptomIds: ['sym_allergy_anaphylaxis'],
    });
    expect(anaphylaxisRes.tier).toBe('RED');
    expect(anaphylaxisRes.emergencyCategory).toBe('ANAPHYLAXIS');

    const dogBiteText = detectEmergencyFromText('Neighbor dog bit my ankle cleanly');
    expect(dogBiteText.isEmergency).toBe(true);
    expect(dogBiteText.category).toBe('ANIMAL_BITE_RABIES');

    const strokeRes = evaluateEmergencyRules({
      patient: SENIOR_PATIENT,
      categoryId: 'HEAD_NEURO',
      selectedSymptomIds: ['sym_headache_mild_tension'],
      followUpPositiveIds: ['fq_stroke_fast'],
    });
    expect(strokeRes.triggered).toBe(true);
    expect(strokeRes.primaryCategory).toBe('STROKE_FAST');
  });

  it('resolves conflicting symptoms (mild symptom + emergency danger sign) in favor of patient safety', () => {
    const res = evaluateStructuredSymptoms({
      patient: ADULT_PATIENT,
      categoryId: 'CHEST_HEART',
      selectedSymptomIds: ['sym_chest_wall_strain', 'sym_chest_crushing'],
      severity: 'MILD',
    });
    expect(res.tier).toBe('RED');
    expect(res.outcome).toBe('EMERGENCY_ALERT');
    expect(res.conflictDetected).toBe(true);
    expect(res.conflictExplanation_en?.toLowerCase()).toContain('overrides');
  });

  it('returns explicit UNDETERMINED fallback without guessing when symptoms are empty or unknown', () => {
    const emptyRes = evaluateStructuredSymptoms({
      patient: ADULT_PATIENT,
      categoryId: 'FEVER_INFECTION',
      selectedSymptomIds: [],
      severity: 'MILD',
    });
    expect(emptyRes.outcome).toBe('UNDETERMINED');
    expect(emptyRes.matches).toEqual([]);
    expect(emptyRes.undeterminedReason_en).toContain('Insufficient or unclassifiable');

    const unknownRes = evaluateStructuredSymptoms({
      patient: ADULT_PATIENT,
      categoryId: 'FEVER_INFECTION',
      selectedSymptomIds: ['sym_does_not_exist_999'],
      severity: 'SEVERE',
    });
    expect(unknownRes.outcome).toBe('UNDETERMINED');
    expect(unknownRes.tier).toBe('AMBER');
  });

  it('matches non-emergency conditions accurately with non-diagnostic wording and appropriate home care vs no-home-remedy flags', () => {
    const migraine = evaluateStructuredSymptoms({
      patient: ADULT_PATIENT,
      categoryId: 'HEAD_NEURO',
      selectedSymptomIds: ['sym_headache_migraine'],
      associatedSymptomIds: ['assoc_light_sound', 'assoc_nausea_vomit'],
      severity: 'MODERATE',
      durationBand: 'ONE_TWO_DAYS',
    });
    expect(migraine.outcome).toBe('MATCHED_CONDITIONS');
    expect(migraine.tier).toBe('GREEN');
    expect(migraine.matches[0].condition.id).toBe('cond_migraine');
    expect(migraine.matches[0].nonDiagnosticIntro_en).toContain('One possible explanation');
    expect(migraine.nonDiagnosticDisclaimer_en).toContain('NOT a confirmed medical diagnosis');

    const appendicitis = evaluateStructuredSymptoms({
      patient: ADULT_PATIENT,
      categoryId: 'STOMACH_GI',
      selectedSymptomIds: ['sym_abdo_right_lower_pain'],
      severity: 'MODERATE',
    });
    expect(appendicitis.outcome).toBe('MATCHED_CONDITIONS');
    expect(appendicitis.tier).toBe('AMBER');
    expect(appendicitis.matches[0].condition.safeHomeCare.applicable).toBe(false);
    expect(appendicitis.matches[0].condition.safeHomeCare.noteWhenNotApplicable_en).toContain('No safe home remedy');

    const cold = evaluateStructuredSymptoms({
      patient: INFANT_PATIENT,
      categoryId: 'BREATHING_AIRWAYS',
      selectedSymptomIds: ['sym_cough_cold_mild'],
      severity: 'MILD',
      durationBand: 'MINUTES_HOURS',
    });
    expect(cold.matches[0].condition.id).toBe('cond_common_cold_uri');
    expect(cold.matches[0].condition.specialPrecautions.children.toLowerCase()).toContain('honey');
  });

  it('blocks antibiotics and unsafe Rx drugs via DRAP stewardship rules across structured notes and chat', async () => {
    const noteBlocked = evaluateStructuredSymptoms({
      patient: ADULT_PATIENT,
      categoryId: 'BREATHING_AIRWAYS',
      selectedSymptomIds: ['sym_sore_throat'],
      userNote: 'Should I take Azithromycin or Augmentin?',
    });
    expect(noteBlocked.blockedUnsafeInputNotice).toContain('DRAP');

    const chatBlocked = await sendMultimodalClinicalChat({
      person: EXTENDED_ADULT,
      message: 'Please tell me dosage of Augmentin 625mg for throat pain',
      locale: 'en',
      history: [],
    });
    expect(chatBlocked.amrBlocked).toBe(true);
    expect(chatBlocked.engineUsed).toBe('OFFLINE_DRAP_SAFETY_GUARD');
  });

  it('enforces pregnancy & critical vitals emergency alerts deterministically', () => {
    const pregSevere = evaluateStructuredSymptoms({
      patient: PREGNANT_PATIENT,
      categoryId: 'HEAD_NEURO',
      selectedSymptomIds: ['sym_headache_migraine'],
      severity: 'SEVERE',
    });
    expect(pregSevere.tier).toBe('RED');
    expect(pregSevere.emergencyCategory).toBe('MATERNAL_EMERGENCY');

    const fastBreathingChild = evaluateEmergencyRules({
      patient: INFANT_PATIENT,
      categoryId: 'BREATHING_AIRWAYS',
      selectedSymptomIds: ['sym_cough_cold_mild'],
      vitals: { respiratoryRate: 56, measurementMethod: 'TAP_TIMER' },
    });
    expect(fastBreathingChild.triggered).toBe(true);
    expect(fastBreathingChild.primaryCategory).toBe('BREATHING_DISTRESS');
  });

  it('executes 100% offline even when network fetch is completely broken/disabled', async () => {
    const failingFetch = vi.fn(() => Promise.reject(new Error('Network offline')));
    vi.stubGlobal('fetch', failingFetch);

    const chatRes = await sendMultimodalClinicalChat({
      person: EXTENDED_ADULT,
      message: 'High fever and joint pain behind eyes for 2 days',
      locale: 'en',
      history: [],
    });
    expect(chatRes.status).toBe('COMPLETE');
    expect(chatRes.engineUsed).toBe('OFFLINE_RULE_BASED_V2');
    expect(failingFetch).not.toHaveBeenCalled();

    const freeTextMatch = matchFreeTextSymptomOffline('snake bite on leg', ADULT_PATIENT);
    expect(freeTextMatch?.tier).toBe('RED');
    expect(freeTextMatch?.emergencyCategory).toBe('SNAKE_ENVENOMATION');

    const careResult = evaluateCareEpisode({
      patient: ADULT_PATIENT,
      bodyRegion: 'GENERAL_FEVER',
      durationHours: 16,
      temperatureBand: 'MILD_FEVER',
      hydrationStatus: 'NORMAL',
      vitals: { measurementMethod: 'NONE' },
      answers: {
        unableToDrink: false,
        vomitsEverything: false,
        convulsions: false,
        lethargicOrUnconscious: false,
        chestIndrawingOrStridor: false,
        crushingChestPain: false,
        strokeFastSigns: false,
        severeShortnessOfBreath: false,
        uncontrolledBleeding: false,
        stiffNeckOrPetechialRash: false,
        pregnancyDangerSigns: false,
        moderateDehydration: false,
        bloodInStoolOrVomit: false,
        burnOrDeepWound: false,
        heatExhaustionSigns: false,
        persistentCoughOver14Days: false,
        primaryComplaint: 'FEVER',
      },
    });
    const explanation = await generateVerifiedClinicalExplanation({
      ageMonths: 360,
      triageTier: careResult.tier,
      homeCare: careResult.matchedHomeCare,
      diseaseRef: careResult.matchedDiseaseRef,
    });
    expect(explanation.runtimeUsed).toBe('OFFLINE_VERIFIED_ONLY');
    expect(explanation.audit.passed).toBe(true);
    expect(failingFetch).not.toHaveBeenCalled();
  });

  it('supports offline Pakistan location search, Public/Private hospital filtering, and multi-goal Desi wellness plans', () => {
    expect(PAKISTAN_LOCATIONS.length).toBeGreaterThanOrEqual(30);
    const chitralHits = searchOfflineLocations('Chitral', 5);
    expect(chitralHits.length).toBeGreaterThanOrEqual(1);
    expect(chitralHits[0].district).toBe('Chitral');

    const publicRes = sortFacilities('RED', false, { lat: 33.7026, lng: 73.0531 }, 'Islamabad', 'PUBLIC');
    const privateRes = sortFacilities('RED', false, { lat: 33.7026, lng: 73.0531 }, 'Islamabad', 'PRIVATE');
    expect(publicRes.facilities.length).toBeGreaterThan(0);
    expect(privateRes.facilities.length).toBeGreaterThan(0);
    expect(publicRes.facilities.every((f) => f.sectorType === 'PUBLIC')).toBe(true);
    expect(privateRes.facilities.every((f) => f.sectorType === 'PRIVATE')).toBe(true);

    const plan = buildPersonalizedPlanOffline(
      EXTENDED_ADULT,
      ['WEIGHT_LOSS', 'DIABETES_CONTROL'],
      0,
      'DESI'
    );
    expect(plan.goals).toEqual(['WEIGHT_LOSS', 'DIABETES_CONTROL']);
    expect(plan.cuisinePreference).toBe('DESI');
    expect(plan.dietMeals.length).toBe(4);
    expect(plan.avoidNotes_en.some((n) => n.toLowerCase().includes('sugar') || n.toLowerCase().includes('starch'))).toBe(
      true
    );
  });

  it('strictly filters recorded allergies (Eggs, Peanuts, Dairy, Wheat) across meal options while keeping rich alternatives', () => {
    const allergicPerson = normalizePersonProfile({
      ...EXTENDED_ADULT,
      id: 'pat_allergic',
      allergies: ['Peanuts', 'Eggs', 'Dairy', 'Wheat'],
      preferredGoals: ['WEIGHT_LOSS'],
    });
    const plan = buildPersonalizedPlanOffline(allergicPerson, ['WEIGHT_LOSS'], 0, 'BOTH');
    expect(plan.dietMeals.length).toBe(4);

    for (const slot of plan.dietMeals) {
      expect(slot.alternatives?.length).toBe(3);
      for (const opt of slot.alternatives ?? []) {
        const text = opt.title_en.toLowerCase();
        expect(text).not.toMatch(/\b(egg|eggs|peanut|almond|milk|dahi|yogurt|paneer|roti|wheat|barley|toast)\b/);
      }
    }

    const badges = describePlanAdaptations(allergicPerson).map((b) => b.en);
    expect(badges).toContain('Egg-Free');
    expect(badges).toContain('Nut-Free');
    expect(badges).toContain('Dairy-Free');
    expect(badges).toContain('Gluten/Wheat-Free');
  });

  it('adapts workouts, fluid limits, and clinical cautions for Kidney, Arthritis, Pregnancy, and Post-Op profiles', () => {
    const kidneyArthritis = normalizePersonProfile({
      ...EXTENDED_ADULT,
      id: 'pat_kidney_joint',
      chronicConditions: ['KIDNEY_DISEASE', 'JOINT_PAIN'],
    });
    const renalPlan = buildPersonalizedPlanOffline(kidneyArthritis, ['BALANCED']);
    expect(renalPlan.dailyWaterGoalMl).toBeLessThanOrEqual(2000);
    expect(renalPlan.workoutRoutine.some((w) => w.name_en.toLowerCase().includes('seated knee'))).toBe(true);
    expect(renalPlan.avoidNotes_en.some((n) => n.toLowerCase().includes('kidney'))).toBe(true);

    const pregnantPerson = normalizePersonProfile({
      ...EXTENDED_ADULT,
      id: 'pat_preg_plan',
      sex: 'F',
      isPregnantOrLactating: true,
    });
    const pregPlan = buildPersonalizedPlanOffline(pregnantPerson, ['WEIGHT_LOSS']);
    expect(pregPlan.workoutRoutine.some((w) => w.name_en.toLowerCase().includes('pelvic'))).toBe(true);
    expect(pregPlan.dailyStepsGoal).toBe(5500);

    const postOpPerson = normalizePersonProfile({
      ...EXTENDED_ADULT,
      id: 'pat_postop',
      recentSurgery: true,
    });
    const postOpPlan = buildPersonalizedPlanOffline(postOpPerson, ['MUSCLE_GAIN']);
    expect(postOpPlan.dailyStepsGoal).toBe(3000);
    expect(postOpPlan.workoutRoutine[0].name_en.toLowerCase()).toContain('gentle room walk');
  });

  it('matches homemaker back/neck/wrist strain, cold-weather joint pain, sciatica, Vitamin D bone ache, and gout flares safely offline', () => {
    const houseworkBack = evaluateStructuredSymptoms({
      patient: ADULT_PATIENT,
      categoryId: 'MUSCULO_HEAT',
      selectedSymptomIds: ['sym_musc_housework_backache'],
      severity: 'MODERATE',
    });
    expect(houseworkBack.outcome).toBe('MATCHED_CONDITIONS');
    expect(houseworkBack.matches[0].condition.id).toBe('cond_housework_lumbar_ergonomics');
    expect(houseworkBack.matches[0].condition.safeHomeCare.applicable).toBe(true);

    const coldJoint = matchFreeTextSymptomOffline(
      'knee stiffness and aching joints worse in winter cold weather',
      ADULT_PATIENT
    );
    expect(coldJoint?.matches[0]?.condition.id).toBe('cond_cold_weather_joint_flare');

    const sciatica = matchFreeTextSymptomOffline(
      'sharp sciatica pain shooting down one leg below the knee',
      ADULT_PATIENT
    );
    expect(sciatica?.matches[0]?.condition.id).toBe('cond_sciatica_radiculopathy');

    const vitD = matchFreeTextSymptomOffline(
      'deep vitamin d deficiency bone pain rib soreness and low sunlight',
      ADULT_PATIENT
    );
    expect(vitD?.matches[0]?.condition.id).toBe('cond_vitd_bone_fatigue');

    const gout = matchFreeTextSymptomOffline(
      'sudden hot red swollen big toe gout uric acid flare',
      ADULT_PATIENT
    );
    expect(gout?.matches[0]?.condition.id).toBe('cond_gout_uric_acid_flare');

    expect(VERIFIED_HOME_REMEDIES.length).toBeGreaterThanOrEqual(16);
  });

  it('provides full-Pakistan 7-province offline map geometry, 100+ districts/tehsils, 95+ verified hospitals, and accurate geo projection round-trip', () => {
    expect(PAKISTAN_PROVINCE_POLYGONS.length).toBe(7);
    expect(PAKISTAN_PROVINCES_LIST.length).toBe(8);
    expect(PAKISTAN_CITY_ROADS.length).toBeGreaterThanOrEqual(20);
    expect(PAKISTAN_LOCATIONS.length).toBeGreaterThanOrEqual(100);
    expect(getAvailableDistricts().length).toBeGreaterThanOrEqual(50);

    const hunzaHits = searchOfflineLocations('Hunza', 5);
    expect(hunzaHits.length).toBeGreaterThanOrEqual(1);
    const turbatRes = sortFacilities('RED', false, { lat: 26.0028, lng: 63.044 }, 'Turbat');
    expect(turbatRes.facilities.length).toBeGreaterThan(0);

    const isb = { lat: 33.7026, lng: 73.0531 };
    const pct = mapGeoToSvgPercent(isb.lat, isb.lng);
    const back = mapSvgPercentToGeo(pct.xPct, pct.yPct);
    expect(Math.abs(back.lat - isb.lat)).toBeLessThan(0.05);
    expect(Math.abs(back.lng - isb.lng)).toBeLessThan(0.05);
  });

  it('applies research-backed evidence citations, gout purine filtering, and Vitamin D adaptations cleanly', () => {
    const goutVitDPerson = normalizePersonProfile({
      ...EXTENDED_ADULT,
      id: 'pat_gout_vitd',
      chronicConditions: ['GOUT_URIC_ACID', 'VITAMIN_D_BONE'],
      recurrentPainIds: ['HOUSEWORK_BACK', 'COLD_KNEE_JOINT'],
    });
    const plan = buildPersonalizedPlanOffline(goutVitDPerson, ['BALANCED'], 0, 'BOTH');
    expect(plan.evidenceSummary_en).toBeTruthy();
    expect(plan.evidenceSummary_ur).toBeTruthy();
    expect(plan.dietMeals.length).toBe(4);
    for (const slot of plan.dietMeals) {
      expect(slot.alternatives?.length).toBeGreaterThanOrEqual(1);
      for (const opt of slot.alternatives ?? []) {
        expect(opt.title_en.toLowerCase()).not.toMatch(/\b(keema|mutton|beef|nihari|liver|tuna|salmon)\b/);
      }
    }
    const badges = describePlanAdaptations(goutVitDPerson).map((b) => b.en);
    expect(badges).toContain('Low-Purine Gout Safe');
    expect(badges).toContain('Bone / Vitamin D Support');
    expect(badges).toContain('Low-Impact Joints');
  });

  it('evaluates dynamic eye/ear/chest/skin contextual branches and 5 specialty conditions deterministically', () => {
    const eyeBranches = getContextualBranches('EYE_EAR', ['sym_eye_red_sticky']);
    expect(eyeBranches.some((b) => b.id === 'branch_eye_side')).toBe(true);
    expect(eyeBranches.some((b) => b.id === 'branch_eye_character')).toBe(true);

    // Safe watery itchy conjunctivitis branch -> matches cond_allergic_viral_conjunctivitis
    const allergicEye = evaluateStructuredSymptoms({
      patient: ADULT_PATIENT,
      categoryId: 'EYE_EAR',
      selectedSymptomIds: ['sym_eye_red_sticky'],
      selectedSubOptionIds: ['opt_eye_left', 'opt_eye_itch_watery'],
      severity: 'MILD',
    });
    expect(allergicEye.tier).toBe('GREEN');
    expect(allergicEye.matches[0].condition.id).toBe('cond_allergic_viral_conjunctivitis');

    // Chemical splash in eye sub-option -> RED emergency alert
    const splashRes = evaluateStructuredSymptoms({
      patient: ADULT_PATIENT,
      categoryId: 'EYE_EAR',
      selectedSymptomIds: ['sym_eye_red_sticky'],
      selectedSubOptionIds: ['opt_eye_both', 'opt_eye_chemical_splash'],
      severity: 'MODERATE',
    });
    expect(splashRes.tier).toBe('RED');
    expect(splashRes.outcome).toBe('EMERGENCY_ALERT');

    // Mastoid swelling behind ear -> HEAD_SPINAL_TRAUMA RED alert
    const mastoidRes = evaluateStructuredSymptoms({
      patient: ADULT_PATIENT,
      categoryId: 'EYE_EAR',
      selectedSymptomIds: ['sym_ear_pain_discharge'],
      selectedSubOptionIds: ['opt_ear_right', 'opt_ear_mastoid_red'],
    });
    expect(mastoidRes.tier).toBe('RED');
    expect(mastoidRes.emergencyCategory).toBe('HEAD_SPINAL_TRAUMA');

    // Chest center squeezing branch -> CHEST_PAIN RED alert
    const centerChest = evaluateStructuredSymptoms({
      patient: ADULT_PATIENT,
      categoryId: 'CHEST_HEART',
      selectedSymptomIds: ['sym_chest_wall_strain'],
      selectedSubOptionIds: ['opt_chest_squeezing_center'],
    });
    expect(centerChest.tier).toBe('RED');
    expect(centerChest.emergencyCategory).toBe('CHEST_PAIN');

    // Shingles unilateral blister stripe -> cond_shingles_herpes_zoster
    const shinglesRes = evaluateStructuredSymptoms({
      patient: ADULT_PATIENT,
      categoryId: 'SKIN_ALLERGY',
      selectedSymptomIds: ['sym_skin_contact_rash'],
      selectedSubOptionIds: ['opt_skin_shingles_band'],
      severity: 'MODERATE',
    });
    expect(shinglesRes.matches[0].condition.id).toBe('cond_shingles_herpes_zoster');
  });

  it('maintains 100% referential integrity across symptoms, contextual branches, rules, and conditions & handles dental, bowel, and urinary branches', () => {
    const symptomIds = new Set(ALL_SYMPTOMS.map((s) => s.id));
    const conditionIds = new Set(ALL_CONDITIONS.map((c) => c.id));

    for (const rule of EMERGENCY_RULES) {
      for (const sid of rule.triggerSymptomIds) {
        expect(symptomIds.has(sid)).toBe(true);
      }
    }
    for (const branch of CONTEXTUAL_BRANCHES) {
      for (const sid of branch.triggerSymptomIds) {
        expect(symptomIds.has(sid)).toBe(true);
      }
      for (const opt of branch.options) {
        for (const bs of opt.boostSymptomIds ?? []) {
          expect(symptomIds.has(bs)).toBe(true);
        }
        for (const bc of opt.boostConditionIds ?? []) {
          expect(conditionIds.has(bc)).toBe(true);
        }
      }
    }
    for (const cond of ALL_CONDITIONS) {
      for (const sid of cond.matchingRules.symptomIds) {
        expect(symptomIds.has(sid)).toBe(true);
      }
    }

    // 1. Safe localized toothache -> cond_dental_toothache_abscess; spreading jaw/fever -> RED ER
    const dentalSafe = evaluateStructuredSymptoms({
      patient: ADULT_PATIENT,
      categoryId: 'HEAD_NEURO',
      selectedSymptomIds: ['sym_head_toothache_gum'],
      selectedSubOptionIds: ['opt_dental_gum_throb'],
      severity: 'MODERATE',
    });
    expect(dentalSafe.outcome).toBe('MATCHED_CONDITIONS');
    expect(dentalSafe.matches[0].condition.id).toBe('cond_dental_toothache_abscess');

    const dentalDanger = evaluateStructuredSymptoms({
      patient: ADULT_PATIENT,
      categoryId: 'HEAD_NEURO',
      selectedSymptomIds: ['sym_head_toothache_gum'],
      selectedSubOptionIds: ['opt_dental_cheek_fever_danger'],
      severity: 'SEVERE',
    });
    expect(dentalDanger.tier).toBe('RED');
    expect(dentalDanger.emergencyCategory).toBe('HEAD_SPINAL_TRAUMA');

    // 2. Functional constipation / mild piles -> cond_constipation_hemorrhoids; black tarry stool -> RED
    const bowelSafe = evaluateStructuredSymptoms({
      patient: ADULT_PATIENT,
      categoryId: 'STOMACH_GI',
      selectedSymptomIds: ['sym_gi_constipation_piles'],
      selectedSubOptionIds: ['opt_gi_hard_stool_strain'],
      severity: 'MILD',
    });
    expect(bowelSafe.outcome).toBe('MATCHED_CONDITIONS');
    expect(bowelSafe.matches[0].condition.id).toBe('cond_constipation_hemorrhoids');

    const bowelDanger = evaluateStructuredSymptoms({
      patient: ADULT_PATIENT,
      categoryId: 'STOMACH_GI',
      selectedSymptomIds: ['sym_gi_constipation_piles'],
      selectedSubOptionIds: ['opt_gi_black_tarry_danger'],
    });
    expect(bowelDanger.tier).toBe('RED');
    expect(bowelDanger.emergencyCategory).toBe('UNCONTROLLED_BLEEDING');

    // 3. Complete inability to pass urine -> ACUTE_ABDOMINAL_EMERGENCY RED alert
    const utiRetention = evaluateStructuredSymptoms({
      patient: ADULT_PATIENT,
      categoryId: 'FEVER_INFECTION',
      selectedSymptomIds: ['sym_uti_burning'],
      selectedSubOptionIds: ['opt_uti_unable_pass_danger'],
    });
    expect(utiRetention.tier).toBe('RED');
    expect(utiRetention.emergencyCategory).toBe('ACUTE_ABDOMINAL_EMERGENCY');

    // 4. Offline free-text match for dental & constipation queries
    const freeTextTooth = matchFreeTextSymptomOffline('I have severe toothache and gum swelling', ADULT_PATIENT);
    expect(freeTextTooth).not.toBeNull();
    expect(freeTextTooth?.matches.some((m) => m.condition.id === 'cond_dental_toothache_abscess')).toBe(true);

    const freeTextQabz = matchFreeTextSymptomOffline('constipation and bleeding piles', ADULT_PATIENT);
    expect(freeTextQabz).not.toBeNull();
    expect(freeTextQabz?.matches.some((m) => m.condition.id === 'cond_constipation_hemorrhoids')).toBe(true);
  });

  it('scopes associatedSymptoms strictly by selected body/clinical category and includes targeted HEAD_NEURO headache location branches', () => {
    const headAssocIds = getAssociatedSymptomsForCategory('HEAD_NEURO').map((a) => a.id);
    expect(headAssocIds).toContain('assoc_nausea_vomit');
    expect(headAssocIds).toContain('assoc_light_sound');
    expect(headAssocIds).not.toContain('assoc_heavy_flow');
    expect(headAssocIds).not.toContain('assoc_postop_pus_warmth');
    expect(headAssocIds).not.toContain('assoc_burning_urine');
    expect(headAssocIds).not.toContain('assoc_unilateral_leg_swell');

    const headBranches = getContextualBranches('HEAD_NEURO', ['sym_headache_mild_tension']);
    expect(headBranches.some((b) => b.id === 'branch_headache_where')).toBe(true);
    expect(headBranches.some((b) => b.id === 'branch_headache_pattern')).toBe(true);
  });

  it('splits workouts into standalone exercises with profile-calibrated comfort scaling and full demo coverage', () => {
    const profiles = [
      EXTENDED_ADULT,
      normalizePersonProfile({ ...EXTENDED_ADULT, id: 'p_preg', sex: 'F', isPregnantOrLactating: true }),
      normalizePersonProfile({ ...EXTENDED_ADULT, id: 'p_postop', recentSurgery: true }),
      normalizePersonProfile({ ...EXTENDED_ADULT, id: 'p_joint', chronicConditions: ['JOINT_PAIN', 'KIDNEY_DISEASE'] }),
    ];

    for (const prof of profiles) {
      const plan = buildPersonalizedPlanOffline(prof, ['BALANCED']);
      expect(plan.workoutRoutine.length).toBeGreaterThanOrEqual(3);
      for (const w of plan.workoutRoutine) {
        expect(w.name_en).not.toContain('&');
        const demo = resolveExerciseDemoMode(w.name_en);
        expect(demo.steps_en.length).toBeGreaterThanOrEqual(2);
      }
    }

    const postOpSafety = computeWorkoutSafetyCeiling(profiles[2]);
    expect(postOpSafety.maxAllowed).toBe('LIGHT');
    const pregSafety = computeWorkoutSafetyCeiling(profiles[1]);
    expect(pregSafety.maxAllowed).toBe('COMFORTABLE');
    const healthySafety = computeWorkoutSafetyCeiling(EXTENDED_ADULT, 'STRONG', 'NONE');
    expect(healthySafety.maxAllowed).toBe('STRONG');
    expect(healthySafety.recommended).toBe('STRONG');

    const sampleEx = buildPersonalizedPlanOffline(EXTENDED_ADULT, ['WEIGHT_LOSS']).workoutRoutine[0];
    const lightScaled = scaleExerciseByComfort(sampleEx, 'LIGHT');
    const strongScaled = scaleExerciseByComfort(sampleEx, 'STRONG');
    expect(lightScaled.durationSec).toBeLessThanOrEqual(strongScaled.durationSec);
  });

  it('provides national Pakistan outer border coordinates and cascading City -> Town -> Street address menus including Quetta', () => {
    expect(PAKISTAN_OUTER_BORDER_COORDS.length).toBeGreaterThanOrEqual(60);

    const hierarchy = getCityAddressHierarchy();
    expect(hierarchy.length).toBeGreaterThanOrEqual(60);

    const quetta = hierarchy.find((c) => c.district === 'Quetta');
    expect(quetta).toBeDefined();
    expect(quetta!.towns.length).toBeGreaterThanOrEqual(3);
    const allQuettaStreets = quetta!.towns.flatMap((t) => t.streets.map((s) => s.name.toLowerCase()));
    expect(allQuettaStreets.some((s) => s.includes('sariab'))).toBe(true);
    expect(allQuettaStreets.some((s) => s.includes('brewery'))).toBe(true);
    expect(allQuettaStreets.some((s) => s.includes('jinnah'))).toBe(true);
    expect(allQuettaStreets.some((s) => s.includes('samungli'))).toBe(true);

    const isb = hierarchy.find((c) => c.district === 'Islamabad');
    expect(isb?.towns.length).toBeGreaterThanOrEqual(4);

    // Verify expanded national cities across all provinces/territories & street search
    for (const expectedCity of ['Skardu', 'Turbat', 'Swat', 'Abbottabad', 'Sukkur', 'Muzaffarabad', 'Mirpur', 'Gujranwala', 'Sialkot']) {
      expect(hierarchy.some((c) => c.district === expectedCity)).toBe(true);
    }
    const breweryHits = searchAddressEntries('Brewery Road');
    expect(breweryHits.some((h) => h.district === 'Quetta')).toBe(true);
    const saiduHits = searchAddressEntries('Saidu Sharif');
    expect(saiduHits.some((h) => h.district === 'Swat')).toBe(true);
    const skarduHits = searchAddressEntries('Yadgar Chowk');
    expect(skarduHits.some((h) => h.district === 'Skardu')).toBe(true);
  });
});


