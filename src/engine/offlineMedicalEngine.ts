import categoriesBundle from '../data/medical/categories.json';
import conditionsPart1 from '../data/medical/conditions_part1.json';
import conditionsPart2 from '../data/medical/conditions_part2.json';
import conditionsPart3 from '../data/medical/conditions_part3_rare_specialty.json';
import emergencyRulesData from '../data/medical/emergency_rules.json';
import symptomsBundle from '../data/medical/symptoms.json';
import drapBlocklist from '../data/drap_blocklist.json';
import {
  EmergencyCategory,
  EmergencyFirstAidProtocol,
  EpisodeVitals,
  PatientProfile,
  TriageTier,
  detectEmergencyFromText,
  getEmergencyFirstAid,
  getFastBreathingThreshold,
  sanitizePlainText,
} from './triageEngine';

export interface KnowledgeBaseMeta {
  version: string;
  lastReviewedDate: string;
  mode: string;
  sources: string[];
  coverageDomains: string[];
  scopeAndLimitations_en: string[];
  scopeAndLimitations_ur: string[];
}

export interface MedicalCategory {
  id: string;
  label_en: string;
  label_ur: string;
  short_en: string;
  short_ur: string;
  icon: string;
}

export interface SymptomNode {
  id: string;
  categoryId: string;
  label_en: string;
  label_ur: string;
  isEmergencyTrigger: boolean;
}

export interface WarningSignOption {
  id: string;
  label_en: string;
  label_ur: string;
  categories: string[];
}

export interface AssociatedSymptomOption {
  id: string;
  label_en: string;
  label_ur: string;
  categories?: string[];
}

export interface FollowUpQuestionRule {
  id: string;
  categories: string[];
  requiresPregnant?: boolean;
  question_en: string;
  question_ur: string;
  warningIdIfYes: string;
  emergencyCategoryIfYes: EmergencyCategory;
}

export interface ContextualBranchOption {
  id: string;
  label_en: string;
  label_ur: string;
  locationLabel?: string;
  boostSymptomIds?: string[];
  boostConditionIds?: string[];
  triggerWarningId?: string;
  redFlagCategory?: EmergencyCategory;
  redFlagReason_en?: string;
  redFlagReason_ur?: string;
  isDanger?: boolean;
}

export interface ContextualBranch {
  id: string;
  categoryId: string;
  triggerSymptomIds: string[];
  selectionMode: 'SINGLE' | 'MULTI';
  question_en: string;
  question_ur: string;
  options: ContextualBranchOption[];
}

export interface EmergencyRuleRecord {
  id: string;
  emergencyCategory: EmergencyCategory;
  priority: number;
  triggerSymptomIds: string[];
  triggerWarningIds: string[];
  severeCategoryFallback?: string[];
  reason_en: string;
  reason_ur: string;
  sourceCitation: string;
}

export interface MedicalConditionRecord {
  id: string;
  name: string;
  name_ur: string;
  shortDescription: string;
  shortDescription_ur: string;
  category: string;
  commonSymptoms: string[];
  associatedSymptoms: string[];
  riskFactors: string[];
  possibleSeverity: 'MILD' | 'MODERATE' | 'HIGH' | 'EMERGENCY';
  emergencyWarningSigns: string[];
  appropriateFirstAid: EmergencyCategory | null;
  safeHomeCare: {
    applicable: boolean;
    steps_en: string[];
    steps_ur: string[];
    noteWhenNotApplicable_en?: string;
    noteWhenNotApplicable_ur?: string;
  };
  avoidList: string[];
  whenToConsultDoctor: string;
  whenUrgentCare: string;
  whenEmergencyServices: string;
  specialPrecautions: {
    children: string;
    olderAdults: string;
    pregnancy: string;
  };
  matchingRules: {
    symptomIds: string[];
    supportingAny?: string[];
    minMatchScore: number;
    excludeIfSevere?: boolean;
    requireSuddenOrSevere?: boolean;
    ageMaxMonths?: number;
    ageMinMonths?: number;
    requiresPregnancy?: boolean;
  };
  sources: Array<{ institution: string; referenceTitle: string; year: number }>;
  lastReviewedDate: string;
}

export type SeverityLevel = 'MILD' | 'MODERATE' | 'SEVERE';
export type DurationBand = 'MINUTES_HOURS' | 'ONE_TWO_DAYS' | 'THREE_SEVEN_DAYS' | 'OVER_TWO_WEEKS';
export type OnsetBand = 'GRADUAL' | 'SUDDEN';
export type FrequencyBand = 'FIRST_TIME' | 'OCCASIONAL' | 'CONSTANT';

export interface StructuredSymptomInput {
  patient: PatientProfile;
  categoryId: string;
  selectedSymptomIds: string[];
  severity?: SeverityLevel;
  durationBand?: DurationBand;
  onset?: OnsetBand;
  frequency?: FrequencyBand;
  locationNote?: string;
  selectedSubOptionIds?: string[];
  associatedSymptomIds?: string[];
  selectedWarningIds?: string[];
  followUpPositiveIds?: string[];
  vitals?: EpisodeVitals;
  userNote?: string;
}

export interface ConditionMatchItem {
  condition: MedicalConditionRecord;
  score: number;
  confidenceLabel: 'STRONG_MATCH' | 'POSSIBLE_MATCH';
  nonDiagnosticIntro_en: string;
  nonDiagnosticIntro_ur: string;
}

export interface StructuredGuidanceResult {
  tier: TriageTier;
  outcome: 'EMERGENCY_ALERT' | 'MATCHED_CONDITIONS' | 'UNDETERMINED';
  emergencyTriggered: boolean;
  emergencyCategory: EmergencyCategory | null;
  emergencyProtocol: EmergencyFirstAidProtocol | null;
  emergencyReasons_en: string[];
  emergencyReasons_ur: string[];
  conflictDetected: boolean;
  conflictExplanation_en?: string;
  conflictExplanation_ur?: string;
  matches: ConditionMatchItem[];
  undeterminedReason_en?: string;
  undeterminedReason_ur?: string;
  amberEscalationReasons_en: string[];
  amberEscalationReasons_ur: string[];
  nonDiagnosticDisclaimer_en: string;
  nonDiagnosticDisclaimer_ur: string;
  blockedUnsafeInputNotice?: string;
  engineUsed: 'OFFLINE_RULE_BASED_V2';
  evaluatedAtIso: string;
}

export const KNOWLEDGE_BASE_META: KnowledgeBaseMeta = categoriesBundle.knowledgeBaseMeta;
export const MEDICAL_CATEGORIES: MedicalCategory[] = categoriesBundle.categories;
export const SYMPTOM_DIMENSIONS = symptomsBundle.subOptionDimensions;
export const CONTEXTUAL_BRANCHES: ContextualBranch[] =
  (symptomsBundle as { contextualBranches?: ContextualBranch[] }).contextualBranches ?? [];
export const ALL_SYMPTOMS: SymptomNode[] = symptomsBundle.symptoms;
export const FOLLOW_UP_QUESTIONS: FollowUpQuestionRule[] = symptomsBundle.followUpQuestions as FollowUpQuestionRule[];
export const EMERGENCY_RULES: EmergencyRuleRecord[] = emergencyRulesData as EmergencyRuleRecord[];
export const ALL_CONDITIONS: MedicalConditionRecord[] = [
  ...(conditionsPart1 as MedicalConditionRecord[]),
  ...(conditionsPart2 as MedicalConditionRecord[]),
  ...(conditionsPart3 as MedicalConditionRecord[]),
];

/** Infant botulism guard: remove any honey home-care step (EN and UR kept index-aligned) for children under 12 months. */
function stripHoneyForInfants(cond: MedicalConditionRecord): MedicalConditionRecord {
  const care = cond.safeHomeCare;
  if (!care?.applicable) return cond;
  const keep = care.steps_en.map((en, i) => !/honey/i.test(en) && !/شہد/.test(care.steps_ur[i] ?? ''));
  if (keep.every(Boolean)) return cond;
  return {
    ...cond,
    safeHomeCare: {
      ...care,
      steps_en: care.steps_en.filter((_, i) => keep[i]),
      steps_ur: care.steps_ur.filter((_, i) => keep[i]),
    },
  };
}

export function getSymptomsForCategory(categoryId: string): SymptomNode[] {
  return ALL_SYMPTOMS.filter((s) => s.categoryId === categoryId);
}

export function getWarningsForCategory(categoryId: string): WarningSignOption[] {
  return (SYMPTOM_DIMENSIONS.warningSigns as WarningSignOption[]).filter((w) =>
    w.categories.includes(categoryId)
  );
}

export function getAssociatedSymptomsForCategory(categoryId: string): AssociatedSymptomOption[] {
  return (SYMPTOM_DIMENSIONS.associatedSymptoms as AssociatedSymptomOption[]).filter(
    (a) => !a.categories || a.categories.length === 0 || a.categories.includes(categoryId)
  );
}

export function getFollowUpsForContext(categoryId: string, isPregnant: boolean): FollowUpQuestionRule[] {
  return FOLLOW_UP_QUESTIONS.filter((q) => {
    if (q.requiresPregnant && !isPregnant) return false;
    return q.categories.includes(categoryId);
  });
}

export function getContextualBranches(
  categoryId: string,
  selectedSymptomIds: string[]
): ContextualBranch[] {
  return CONTEXTUAL_BRANCHES.filter((b) => {
    if (b.categoryId !== categoryId) return false;
    if (b.triggerSymptomIds.length === 0) return selectedSymptomIds.length > 0;
    return b.triggerSymptomIds.some((sid) => selectedSymptomIds.includes(sid));
  });
}

function containsUnsafeDrugRequest(text?: string): string | null {
  if (!text) return null;
  const lower = sanitizePlainText(text).toLowerCase();
  const terms = [
    ...drapBlocklist.antibiotics_generic,
    ...drapBlocklist.pakistan_brand_names,
    ...drapBlocklist.restricted_rx_classes,
  ];
  for (const term of terms) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`\\b${escaped}\\b`, 'i').test(lower)) {
      return term;
    }
  }
  return null;
}

/**
 * Step 1: Deterministic Emergency Detection (runs BEFORE any routine condition matching).
 */
export function evaluateEmergencyRules(input: StructuredSymptomInput): {
  triggered: boolean;
  primaryCategory: EmergencyCategory | null;
  reasons_en: string[];
  reasons_ur: string[];
} {
  const knownSymptomIds = new Set(ALL_SYMPTOMS.map((s) => s.id));
  const mergedSymptomSet = new Set(
    (input.selectedSymptomIds ?? []).filter((id) => knownSymptomIds.has(id))
  );
  const selectedWarnings = new Set<string>(input.selectedWarningIds ?? []);

  const hits: Array<{ priority: number; category: EmergencyCategory; reason_en: string; reason_ur: string }> = [];

  // Merge selected contextual sub-options (boosted symptoms, warnings, or direct danger flags)
  const branchOptionById = new Map<string, ContextualBranchOption>();
  for (const br of CONTEXTUAL_BRANCHES) {
    for (const opt of br.options) {
      branchOptionById.set(opt.id, opt);
    }
  }
  for (const subId of input.selectedSubOptionIds ?? []) {
    const opt = branchOptionById.get(subId);
    if (!opt) continue;
    for (const bs of opt.boostSymptomIds ?? []) {
      if (knownSymptomIds.has(bs)) mergedSymptomSet.add(bs);
    }
    if (opt.triggerWarningId) selectedWarnings.add(opt.triggerWarningId);
    if (opt.redFlagCategory && opt.redFlagReason_en) {
      hits.push({
        priority: 96,
        category: opt.redFlagCategory,
        reason_en: opt.redFlagReason_en,
        reason_ur: opt.redFlagReason_ur ?? opt.redFlagReason_en,
      });
    }
  }

  const selectedSymptoms = Array.from(mergedSymptomSet);

  // Merge any positive follow-up questions directly into active warnings
  for (const fqId of input.followUpPositiveIds ?? []) {
    const rule = FOLLOW_UP_QUESTIONS.find((q) => q.id === fqId);
    if (rule) {
      selectedWarnings.add(rule.warningIdIfYes);
    }
  }

  for (const rule of EMERGENCY_RULES) {
    const symMatch = selectedSymptoms.some((sid) => rule.triggerSymptomIds.includes(sid));
    const warnMatch = Array.from(selectedWarnings).some((wid) => rule.triggerWarningIds.includes(wid));
    const suddenSevereCategoryMatch =
      Boolean(rule.severeCategoryFallback?.includes(input.categoryId)) &&
      input.severity === 'SEVERE' &&
      input.onset === 'SUDDEN';

    if (symMatch || warnMatch || suddenSevereCategoryMatch) {
      hits.push({
        priority: rule.priority,
        category: rule.emergencyCategory,
        reason_en: rule.reason_en,
        reason_ur: rule.reason_ur,
      });
    }
  }

  // Vitals emergency checks (WHO IMCI breathing rate, critical BP, critical glucose)
  const v = input.vitals;
  if (v) {
    const threshold = getFastBreathingThreshold(input.patient?.ageMonths ?? 360);
    if (typeof v.respiratoryRate === 'number' && v.respiratoryRate >= threshold) {
      hits.push({
        priority: 96,
        category: 'BREATHING_DISTRESS',
        reason_en: `Fast breathing (${v.respiratoryRate} breaths/min meets WHO danger threshold >= ${threshold}/min).`,
        reason_ur: `تیز سانس (${v.respiratoryRate} فی منٹ؛ خطرناک حد ${threshold} یا اس سے زیادہ)۔`,
      });
    }
    if (typeof v.bpSystolic === 'number' && (v.bpSystolic >= 180 || v.bpSystolic < 80)) {
      hits.push({
        priority: 95,
        category: v.bpSystolic >= 180 ? 'CHEST_PAIN' : 'SEVERE_DEHYDRATION_SHOCK',
        reason_en: `Critical blood pressure reading (${v.bpSystolic}/${v.bpDiastolic ?? '--'} mmHg) requires urgent hospital check.`,
        reason_ur: `بلڈ پریشر کی خطرناک سطح (${v.bpSystolic}/${v.bpDiastolic ?? '--'}) فوری ہسپتال توجہ مانگتی ہے۔`,
      });
    }
    if (typeof v.bloodGlucoseMgDl === 'number' && (v.bloodGlucoseMgDl < 54 || v.bloodGlucoseMgDl >= 400)) {
      hits.push({
        priority: 95,
        category: 'SEVERE_DEHYDRATION_SHOCK',
        reason_en: `Critical blood sugar reading (${v.bloodGlucoseMgDl} mg/dL) requires immediate stabilization.`,
        reason_ur: `شوگر کی خطرناک سطح (${v.bloodGlucoseMgDl} mg/dL) فوری ہنگامی توجہ کی متقاضی ہے۔`,
      });
    }
  }

  // Also run offline text emergency scan on optional user note
  if (input.userNote) {
    const textHit = detectEmergencyFromText(sanitizePlainText(input.userNote));
    if (textHit.isEmergency && textHit.category) {
      hits.push({
        priority: 92,
        category: textHit.category,
        reason_en: textHit.reason_en ?? 'Emergency danger keyword detected in notes.',
        reason_ur: textHit.reason_ur ?? 'نوٹ میں ہنگامی علامت کی نشاندہی ہوئی۔',
      });
    }
  }

  // Pregnancy + severe headache/abdomen safety override
  if (
    input.patient?.isPregnantOrLactating &&
    input.severity === 'SEVERE' &&
    (input.categoryId === 'HEAD_NEURO' ||
      input.categoryId === 'STOMACH_GI' ||
      input.categoryId === 'CHRONIC_METABOLIC' ||
      input.categoryId === 'WOMEN_GYNE_PREGNANCY')
  ) {
    hits.push({
      priority: 94,
      category: 'MATERNAL_EMERGENCY',
      reason_en: 'Severe head, stomach, pelvic, or BP symptom during pregnancy requires urgent obstetric care.',
      reason_ur: 'دورانِ حمل شدید سر درد، پیٹ درد یا بی پی فوری زچگی ایمرجنسی کی متقاضی ہے۔',
    });
  }

  // Recent surgery + fever/pus/calf swelling/chest pain safety override
  const patientFlags = input.patient as PatientProfile & { recentSurgery?: boolean; isMenstruating?: boolean };
  if (
    patientFlags?.recentSurgery &&
    (selectedSymptoms.some((id) => id.includes('fever') || id.includes('postop') || id.includes('chest')) ||
      (input.severity === 'SEVERE' && input.categoryId === 'SURGICAL_POSTOP_WOUNDS'))
  ) {
    hits.push({
      priority: 93,
      category: selectedSymptoms.some((id) => id.includes('calf') || id.includes('chest'))
        ? 'CHEST_PAIN'
        : 'SEVERE_DEHYDRATION_SHOCK',
      reason_en: 'Fever, wound worsening, or leg/chest signs after recent surgery warrant immediate hospital surgical/ER check.',
      reason_ur: 'حالیہ آپریشن کے بعد بخار، زخم خراب ہونا یا ٹانگ/سینے کی تکلیف فوری ہسپتال ایمرجنسی کی متقاضی ہے۔',
    });
  }

  if (hits.length === 0) {
    return { triggered: false, primaryCategory: null, reasons_en: [], reasons_ur: [] };
  }

  // The WHO IMCI "child danger sign" protocol speaks to a caregiver holding a child. For people aged 12+
  // show the general severe-dehydration / shock protocol instead of "keep the child warm / breastmilk".
  if ((input.patient?.ageMonths ?? 300) >= 144) {
    for (const h of hits) if (h.category === 'PEDIATRIC_DANGER') h.category = 'SEVERE_DEHYDRATION_SHOCK';
  }

  hits.sort((a, b) => b.priority - a.priority);
  const uniqueReasonsEn = Array.from(new Set(hits.map((h) => h.reason_en)));
  const uniqueReasonsUr = Array.from(new Set(hits.map((h) => h.reason_ur)));

  return {
    triggered: true,
    primaryCategory: hits[0].category,
    reasons_en: uniqueReasonsEn,
    reasons_ur: uniqueReasonsUr,
  };
}

/**
 * Step 2: Deterministic, rule-based structured symptom evaluation & condition matching.
 * Never makes external API calls. Always non-diagnostic. Handles missing, unknown, and conflicting inputs cleanly.
 */
export function evaluateStructuredSymptoms(rawInput: StructuredSymptomInput): StructuredGuidanceResult {
  const evaluatedAtIso = new Date().toISOString();
  const cleanNote = rawInput.userNote ? sanitizePlainText(rawInput.userNote) : '';
  const blockedTerm = containsUnsafeDrugRequest(cleanNote);

  const ageMonths =
    typeof rawInput.patient?.ageMonths === 'number' && Number.isFinite(rawInput.patient.ageMonths)
      ? Math.max(0, Math.min(1440, rawInput.patient.ageMonths))
      : 300;
  const isPregnant = Boolean(rawInput.patient?.isPregnantOrLactating);
  const chronicLower = (rawInput.patient?.chronicConditions ?? []).map((c) => c.toLowerCase());

  const knownSymptomMap = new Map(ALL_SYMPTOMS.map((s) => [s.id, s]));
  const rawValidSymptomIds = Array.from(
    new Set((rawInput.selectedSymptomIds ?? []).filter((id) => knownSymptomMap.has(id)))
  );
  const boostedSymptomSet = new Set(rawValidSymptomIds);
  const boostedConditionMap = new Map<string, number>();

  for (const br of CONTEXTUAL_BRANCHES) {
    for (const opt of br.options) {
      if ((rawInput.selectedSubOptionIds ?? []).includes(opt.id)) {
        for (const bs of opt.boostSymptomIds ?? []) {
          if (knownSymptomMap.has(bs)) boostedSymptomSet.add(bs);
        }
        for (const cid of opt.boostConditionIds ?? []) {
          boostedConditionMap.set(cid, (boostedConditionMap.get(cid) ?? 0) + 45);
        }
      }
    }
  }
  const validSymptomIds = Array.from(boostedSymptomSet);

  // Detect conflicting symptom severity (e.g., user picked both a mild symptom AND a severe/emergency symptom)
  const hasMildSymptom = validSymptomIds.some((id) => !knownSymptomMap.get(id)?.isEmergencyTrigger);
  const hasEmergencySymptom = validSymptomIds.some((id) => Boolean(knownSymptomMap.get(id)?.isEmergencyTrigger));

  // Step 1: Emergency checks ALWAYS execute first
  const emergencyCheck = evaluateEmergencyRules({
    ...rawInput,
    selectedSymptomIds: validSymptomIds,
    userNote: cleanNote,
  });

  const nonDiagnosticDisclaimer_en =
    'These symptoms may be associated with the possible explanations listed below. Other conditions may cause similar symptoms. This offline rule-based guide is NOT a confirmed medical diagnosis or prescription.';
  const nonDiagnosticDisclaimer_ur =
    'یہ علامات درج ذیل ممکنہ وجوہات سے منسلک ہو سکتی ہیں۔ دیگر بیماریاں بھی ملتی جلتی علامات پیدا کر سکتی ہیں۔ یہ آف لائن رہنمائی حتمی طبی تشخیص یا دوا کا نسخہ نہیں ہے۔';

  // Build scored condition matches deterministically
  const scored: ConditionMatchItem[] = [];
  const associatedSet = new Set(rawInput.associatedSymptomIds ?? []);

  for (const cond of ALL_CONDITIONS) {
    const rules = cond.matchingRules;
    if (typeof rules.ageMaxMonths === 'number' && ageMonths > rules.ageMaxMonths) continue;
    if (typeof rules.ageMinMonths === 'number' && ageMonths < rules.ageMinMonths) continue;
    if (rules.requiresPregnancy && !isPregnant) continue;
    if (rules.excludeIfSevere && (rawInput.severity === 'SEVERE' || emergencyCheck.triggered)) {
      continue;
    }
    if (rules.requireSuddenOrSevere && rawInput.severity !== 'SEVERE' && rawInput.onset !== 'SUDDEN') {
      continue;
    }

    let score = boostedConditionMap.get(cond.id) ?? 0;
    const primaryHits = validSymptomIds.filter((sid) => rules.symptomIds.includes(sid));
    if (primaryHits.length === 0 && score === 0) continue;

    score += primaryHits.length * 50;

    if (rules.supportingAny) {
      for (const supId of rules.supportingAny) {
        if (associatedSet.has(supId) || (rawInput.selectedWarningIds ?? []).includes(supId)) {
          score += 15;
        }
      }
    }

    if (cond.category === rawInput.categoryId) score += 10;
    const pExt = rawInput.patient as PatientProfile & { recentSurgery?: boolean; isMenstruating?: boolean };
    if (
      pExt?.recentSurgery &&
      cond.riskFactors.some((rf) => /surgery|immobility/i.test(rf))
    ) {
      score += 20;
    }
    if (
      pExt?.isMenstruating &&
      cond.riskFactors.some((rf) => /menstruat|heavy periods/i.test(rf))
    ) {
      score += 18;
    }
    if (
      isPregnant &&
      cond.riskFactors.some((rf) => /pregnan|postpartum|missed period/i.test(rf))
    ) {
      score += 18;
    }
    if (
      cond.riskFactors.some((rf) =>
        chronicLower.some((c) => rf.toLowerCase().includes(c) || c.includes(rf.toLowerCase()))
      )
    ) {
      score += 8;
    }

    if (score >= rules.minMatchScore) {
      scored.push({
        condition: cond,
        score,
        confidenceLabel: score >= 65 ? 'STRONG_MATCH' : 'POSSIBLE_MATCH',
        nonDiagnosticIntro_en: `One possible explanation is ${cond.name}. Other conditions may cause similar symptoms.`,
        nonDiagnosticIntro_ur: `ان علامات کی ایک ممکنہ وجہ "${cond.name_ur}" ہو سکتی ہے؛ دیگر بیماریاں بھی ملتی جلتی علامات پیدا کر سکتی ہیں۔`,
      });
    }
  }

  scored.sort((a, b) => {
    const severityWeight = { EMERGENCY: 4, HIGH: 3, MODERATE: 2, MILD: 1 };
    const sDiff = severityWeight[b.condition.possibleSeverity] - severityWeight[a.condition.possibleSeverity];
    if (emergencyCheck.triggered && sDiff !== 0) return sDiff;
    return b.score - a.score;
  });

  const topMatches = scored.slice(0, 3).map((m) => (ageMonths < 12 ? { ...m, condition: stripHoneyForInfants(m.condition) } : m));
  const conflictDetected = emergencyCheck.triggered && hasMildSymptom && (hasEmergencySymptom || (rawInput.selectedWarningIds?.length ?? 0) > 0);

  if (emergencyCheck.triggered && emergencyCheck.primaryCategory) {
    return {
      tier: 'RED',
      outcome: 'EMERGENCY_ALERT',
      emergencyTriggered: true,
      emergencyCategory: emergencyCheck.primaryCategory,
      emergencyProtocol: getEmergencyFirstAid(emergencyCheck.primaryCategory),
      emergencyReasons_en: emergencyCheck.reasons_en,
      emergencyReasons_ur: emergencyCheck.reasons_ur,
      conflictDetected,
      conflictExplanation_en: conflictDetected
        ? 'Conflicting mild and high-risk danger signs were selected. For patient safety, urgent emergency first aid overrides any mild home remedies.'
        : undefined,
      conflictExplanation_ur: conflictDetected
        ? 'معمولی علامات کے ساتھ خطرناک علامت بھی منتخب کی گئی ہے؛ مریض کی حفاظت کے لیے فوری ہنگامی امداد کو ترجیح دی گئی ہے۔'
        : undefined,
      matches: topMatches,
      amberEscalationReasons_en: [],
      amberEscalationReasons_ur: [],
      nonDiagnosticDisclaimer_en,
      nonDiagnosticDisclaimer_ur,
      blockedUnsafeInputNotice: blockedTerm
        ? `Unsafe medication/antibiotic term "${blockedTerm}" ignored under DRAP & WHO Antimicrobial Stewardship rules.`
        : undefined,
      engineUsed: 'OFFLINE_RULE_BASED_V2',
      evaluatedAtIso,
    };
  }

  // Handle missing, empty, or unknown symptom inputs explicitly without guessing or throwing
  if (validSymptomIds.length === 0 || topMatches.length === 0) {
    return {
      tier: rawInput.severity === 'SEVERE' || rawInput.durationBand === 'THREE_SEVEN_DAYS' || rawInput.durationBand === 'OVER_TWO_WEEKS' ? 'AMBER' : 'GREEN',
      outcome: 'UNDETERMINED',
      emergencyTriggered: false,
      emergencyCategory: null,
      emergencyProtocol: null,
      emergencyReasons_en: [],
      emergencyReasons_ur: [],
      conflictDetected: false,
      matches: [],
      undeterminedReason_en:
        'Insufficient or unclassifiable symptom pattern matched in our offline medical ruleset. Rather than guessing, we recommend speaking with a licensed doctor or visiting a BHU/clinic if discomfort continues.',
      undeterminedReason_ur:
        'منتخب کردہ علامات ہمارے آف لائن طبی اصولوں میں واضح طور پر کسی ایک کیفیت سے مطابقت نہیں رکھتیں۔ اندازہ لگانے کے بجائے مستند ڈاکٹر یا مرکزِ صحت سے معائنہ کروانا بہتر ہے۔',
      amberEscalationReasons_en:
        rawInput.severity === 'SEVERE'
          ? ['Severe intensity reported without clear benign match — schedule same-day physician assessment.']
          : [],
      amberEscalationReasons_ur:
        rawInput.severity === 'SEVERE' ? ['شدید تکلیف کی وجہ سے آج ہی ڈاکٹر سے معائنہ کروائیں۔'] : [],
      nonDiagnosticDisclaimer_en,
      nonDiagnosticDisclaimer_ur,
      blockedUnsafeInputNotice: blockedTerm
        ? `Medication/antibiotic request "${blockedTerm}" safely blocked under DRAP stewardship rules.`
        : undefined,
      engineUsed: 'OFFLINE_RULE_BASED_V2',
      evaluatedAtIso,
    };
  }

  // Non-emergency AMBER escalation checks
  const amberEn: string[] = [];
  const amberUr: string[] = [];

  if (rawInput.durationBand === 'THREE_SEVEN_DAYS' || rawInput.durationBand === 'OVER_TWO_WEEKS') {
    amberEn.push('Symptoms lasting 3+ days should be evaluated in person by a clinician.');
    amberUr.push('3 دن یا اس سے زائد رہنے والی تکلیف پر ڈاکٹر سے معائنہ ضروری ہے۔');
  }
  if (rawInput.severity === 'SEVERE') {
    amberEn.push('Severe symptom intensity warrants prompt same-day clinical assessment.');
    amberUr.push('تکلیف کی شدت زیادہ ہونے کی وجہ سے آج ہی ڈاکٹر کو دکھائیں۔');
  }
  if (ageMonths < 2 && validSymptomIds.some((id) => id.includes('fever') || id.includes('cough'))) {
    amberEn.push('Infants under 2 months with fever or cough require urgent same-day pediatric evaluation.');
    amberUr.push('2 ماہ سے کم عمر بچے میں بخار یا کھانسی پر فوری بچوں کے ڈاکٹر کو دکھائیں۔');
  }
  if (topMatches.some((m) => m.condition.possibleSeverity === 'HIGH' || m.condition.possibleSeverity === 'EMERGENCY')) {
    amberEn.push('At least one matched condition requires clinic examination or lab testing rather than home observation alone.');
    amberUr.push('ممکنہ کیفیت کے لیے صرف گھریلو دیکھ بھال کافی نہیں — کلینک معائنہ یا لیب ٹیسٹ ضروری ہے۔');
  }
  if (chronicLower.length > 0 && rawInput.severity !== 'MILD') {
    amberEn.push('Existing chronic health history increases complication risk — keep your physician updated.');
    amberUr.push('پہلے سے موجود دائمی بیماری کی وجہ سے ڈاکٹر سے رابطہ رکھیں۔');
  }

  const tier: TriageTier = amberEn.length > 0 ? 'AMBER' : 'GREEN';

  return {
    tier,
    outcome: 'MATCHED_CONDITIONS',
    emergencyTriggered: false,
    emergencyCategory: null,
    emergencyProtocol: null,
    emergencyReasons_en: [],
    emergencyReasons_ur: [],
    conflictDetected: false,
    matches: topMatches,
    amberEscalationReasons_en: amberEn,
    amberEscalationReasons_ur: amberUr,
    nonDiagnosticDisclaimer_en,
    nonDiagnosticDisclaimer_ur,
    blockedUnsafeInputNotice: blockedTerm
      ? `Medication/antibiotic request "${blockedTerm}" safely blocked under DRAP stewardship rules.`
      : undefined,
    engineUsed: 'OFFLINE_RULE_BASED_V2',
    evaluatedAtIso,
  };
}

const KEYWORD_TO_CONDITION_PATTERNS: Array<{ regex: RegExp; symptomId: string; categoryId: string }> = [
  { regex: /(migraine|one side.*head|throbbing.*head|آدھے سر)/i, symptomId: 'sym_headache_migraine', categoryId: 'HEAD_NEURO' },
  { regex: /(headache|sar dard|سر درد)/i, symptomId: 'sym_headache_mild_tension', categoryId: 'HEAD_NEURO' },
  { regex: /(dizz|vertigo|chakar|چکر)/i, symptomId: 'sym_neuro_mild_dizziness', categoryId: 'HEAD_NEURO' },
  { regex: /(wheez|asthma|dama|دمہ|سانس میں سیٹی)/i, symptomId: 'sym_breathing_asthma_wheeze', categoryId: 'BREATHING_AIRWAYS' },
  { regex: /(cough.*14|two weeks cough|چودہ دن)/i, symptomId: 'sym_cough_over_14d', categoryId: 'BREATHING_AIRWAYS' },
  { regex: /(cough|cold|runny nose|flu|khansi|nazla|zukam|کھانسی|نزلہ|زکام)/i, symptomId: 'sym_cough_cold_mild', categoryId: 'BREATHING_AIRWAYS' },
  { regex: /(sore throat|gala kharab|گلے میں خراش)/i, symptomId: 'sym_sore_throat', categoryId: 'BREATHING_AIRWAYS' },
  { regex: /(dengue|typhoid|malaria|joint pain.*fever|ڈینگی|ٹائیفائیڈ|ملیریا)/i, symptomId: 'sym_fever_dengue_pattern', categoryId: 'FEVER_INFECTION' },
  { regex: /(fever|bukhar|بخار|chills|سردی لگ)/i, symptomId: 'sym_fever_mild_recent', categoryId: 'FEVER_INFECTION' },
  { regex: /(urine burn|burning urination|uti|peshab.*jalan|پیشاب میں جلن)/i, symptomId: 'sym_uti_burning', categoryId: 'FEVER_INFECTION' },
  { regex: /(acidity|heartburn|acid|reflux|maiday|تیزابیت|معدے میں جلن)/i, symptomId: 'sym_abdo_epigastric_reflux', categoryId: 'STOMACH_GI' },
  { regex: /(diarrhea|loose motion|watery stool|dast|اسہال|دست)/i, symptomId: 'sym_gi_diarrhea_mild', categoryId: 'STOMACH_GI' },
  { regex: /(minor burn|chota jalna|معمولی جلنا)/i, symptomId: 'sym_burn_minor_thermal', categoryId: 'BITES_INJURIES_POISON' },
  { regex: /(cut|scrape|scratch|zakham|زخم|خراش)/i, symptomId: 'sym_injury_minor_cut', categoryId: 'BITES_INJURIES_POISON' },
  { regex: /(fracture|broken bone|can't walk|ہڈی ٹوٹ)/i, symptomId: 'sym_injury_suspected_fracture', categoryId: 'BITES_INJURIES_POISON' },
  { regex: /(hives|rash|itch|allergy|khujli|خارش|الرجی)/i, symptomId: 'sym_skin_hives_urticaria', categoryId: 'SKIN_ALLERGY' },
  { regex: /(red eye|pink eye|conjunctiv|آنکھ لال|آشوب چشم)/i, symptomId: 'sym_eye_red_sticky', categoryId: 'EYE_EAR' },
  { regex: /(earache|ear pain|kaan.*dard|کان میں درد)/i, symptomId: 'sym_ear_pain_discharge', categoryId: 'EYE_EAR' },
  { regex: /(housework.*back|kitchen.*back|standing.*back|on[- ]?and[- ]?off back|کمر بار بار)/i, symptomId: 'sym_musc_housework_backache', categoryId: 'MUSCULO_HEAT' },
  { regex: /(neck.*stiff|shoulder.*knot|shoulder.*pain|gardan.*dard|کندھے|گردن)/i, symptomId: 'sym_musc_neck_shoulder_tension', categoryId: 'MUSCULO_HEAT' },
  { regex: /(wrist|carpal|thumb.*ache|hand tingl|کلائی|انگوٹھے)/i, symptomId: 'sym_musc_wrist_carpal', categoryId: 'MUSCULO_HEAT' },
  { regex: /(cold.*knee|cold.*joint|winter.*joint|knee stiff|arthritis|سردی.*گھٹن|جوڑوں کا درد)/i, symptomId: 'sym_musc_cold_joint_knee', categoryId: 'MUSCULO_HEAT' },
  { regex: /(sciatica|leg shoot|radiat.*leg|عرق النساء)/i, symptomId: 'sym_musc_sciatica_leg_pain', categoryId: 'MUSCULO_HEAT' },
  { regex: /(uric acid|gout|big toe.*swell|یورک ایسڈ|انگوٹھے.*سوجن)/i, symptomId: 'sym_rare_gout_joint_flare', categoryId: 'MUSCULO_HEAT' },
  { regex: /(vitamin d|vit d|bone ache|shin ache|وٹامن ڈی|ہڈیوں میں درد)/i, symptomId: 'sym_rare_vitd_bone_fatigue', categoryId: 'CHRONIC_METABOLIC' },
  { regex: /(sprain|back pain|kamar dard|موچ|کمر درد)/i, symptomId: 'sym_musc_sprain_strain', categoryId: 'MUSCULO_HEAT' },
  { regex: /(heat exhaust|loo lag|گرمی|لو لگ)/i, symptomId: 'sym_heat_exhaustion', categoryId: 'MUSCULO_HEAT' },
  { regex: /(period cramp|menstrual cramp|mahwari.*dard|ماہواری.*درد)/i, symptomId: 'sym_gyne_period_cramps', categoryId: 'WOMEN_GYNE_PREGNANCY' },
  { regex: /(heavy period|soaking pad|heavy bleeding.*period|تیز ماہواری)/i, symptomId: 'sym_gyne_heavy_bleeding', categoryId: 'WOMEN_GYNE_PREGNANCY' },
  { regex: /(ectopic|missed period.*pain|one[- ]sided pelvis)/i, symptomId: 'sym_gyne_ectopic_warning', categoryId: 'WOMEN_GYNE_PREGNANCY' },
  { regex: /(surgery|stitch|stitches|post[- ]?op|operation.*pus|ٹانکے|آپریشن.*پیپ)/i, symptomId: 'sym_postop_wound_redness', categoryId: 'SURGICAL_POSTOP_WOUNDS' },
  { regex: /(calf swell|dvt|blood clot|leg swell.*red|پنڈلی.*سوجن)/i, symptomId: 'sym_postop_calf_swell_sob', categoryId: 'SURGICAL_POSTOP_WOUNDS' },
  { regex: /(jaundice|yellow eye|hepatitis|yarqan|یرقان|آنکھیں پیلی)/i, symptomId: 'sym_rare_jaundice_yellow', categoryId: 'FEVER_INFECTION' },
  { regex: /(kidney stone|flank pain|gurday ki pathri|گردے.*پتھری)/i, symptomId: 'sym_rare_kidney_stone', categoryId: 'STOMACH_GI' },
  { regex: /(gallbladder|gallstone|pitta|پتے کی پتھری)/i, symptomId: 'sym_rare_gallbladder_pain', categoryId: 'STOMACH_GI' },
  { regex: /(anemia|pale|low hb|hemoglobin|خون کی کمی)/i, symptomId: 'sym_rare_severe_anemia', categoryId: 'CHRONIC_METABOLIC' },
  { regex: /(thyroid|tremor|neck swell|تھائیرائیڈ)/i, symptomId: 'sym_rare_thyroid_endocrine', categoryId: 'CHRONIC_METABOLIC' },
  { regex: /(glaucoma|rainbow halo|eye ache.*nausea)/i, symptomId: 'sym_rare_glaucoma_eye_halos', categoryId: 'EYE_EAR' },
  { regex: /(panic attack|racing heart.*scared|پینک)/i, symptomId: 'sym_rare_panic_vs_cardiac', categoryId: 'SURGICAL_POSTOP_WOUNDS' },
  { regex: /(toothache|tooth pain|gum swell|dental|dant|دانت|مسوڑھ)/i, symptomId: 'sym_head_toothache_gum', categoryId: 'HEAD_NEURO' },
  { regex: /(constipat|hard stool|hemorrhoid|piles|fissure|qabz|bawaseer|قبض|بواسیر)/i, symptomId: 'sym_gi_constipation_piles', categoryId: 'STOMACH_GI' },
];

/**
 * 100% offline text symptom matcher used by Quick Symptom Chat & Helper.
 */
export function matchFreeTextSymptomOffline(
  rawText: string,
  patient: PatientProfile
): StructuredGuidanceResult | null {
  const clean = sanitizePlainText(rawText);
  if (!clean) return null;

  const matchedIds: string[] = [];
  let inferredCategory = 'FEVER_INFECTION';
  for (const pat of KEYWORD_TO_CONDITION_PATTERNS) {
    if (pat.regex.test(clean)) {
      matchedIds.push(pat.symptomId);
      inferredCategory = pat.categoryId;
    }
  }

  if (matchedIds.length === 0) {
    const emergencyCheck = detectEmergencyFromText(clean);
    if (!emergencyCheck.isEmergency) return null;
  }

  return evaluateStructuredSymptoms({
    patient,
    categoryId: inferredCategory,
    selectedSymptomIds: matchedIds,
    severity: /(severe|intense|unbearable|shadeed|شدید)/i.test(clean) ? 'SEVERE' : 'MODERATE',
    durationBand: /(3 day|4 day|week|days|دن سے)/i.test(clean) ? 'THREE_SEVEN_DAYS' : 'ONE_TWO_DAYS',
    userNote: clean,
  });
}
