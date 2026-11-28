import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  ArrowLeft,
  ArrowRight,
  Bone,
  Brain,
  Check,
  ChevronDown,
  Eye,
  Flame,
  Gauge,
  Globe,
  HeartHandshake,
  HeartPulse,
  Leaf,
  Lock,
  Play,
  Plus,
  Send,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  Thermometer,
  Users,
  Volume2,
  Wind,
} from 'lucide-react';
import { AppLocale, I18N } from '../data/trilingual';
import { speakOfflineGuidance, unlockOfflineAudio } from '../engine/audioFeedback';
import {
  DurationBand,
  FrequencyBand,
  MEDICAL_CATEGORIES,
  OnsetBand,
  SYMPTOM_DIMENSIONS,
  SeverityLevel,
  StructuredGuidanceResult,
  StructuredSymptomInput,
  evaluateStructuredSymptoms,
  getAssociatedSymptomsForCategory,
  getContextualBranches,
  getFollowUpsForContext,
  getSymptomsForCategory,
  getWarningsForCategory,
  matchFreeTextSymptomOffline,
} from '../engine/offlineMedicalEngine';
import {
  BodyRegion,
  EmergencyCategory,
  EpisodeInput,
  EpisodeVitals,
  PatientProfile,
  TriageAnswers,
  TriageEvaluationResult,
  detectEmergencyFromText,
  evaluateCareEpisode,
} from '../engine/triageEngine';
import type { ExtendedPatientProfile } from '../types/clinical';
import { StackedStonesClay } from './FacelessClayArt';
import { VitalsEstimator } from './VitalsEstimator';

interface TriageWizardProps {
  accountId: string;
  workspace: 'GHARANA' | 'BHU';
  locale: AppLocale;
  profiles: Array<PatientProfile | ExtendedPatientProfile>;
  onSaveProfile: (profile: PatientProfile) => Promise<void>;
  onCompleteEpisode: (input: EpisodeInput, result: TriageEvaluationResult) => Promise<void>;
  onTriggerSos: () => void;
  onOpenRemedies?: () => void;
}

const DEFAULT_ANSWERS: TriageAnswers = {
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
};

const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string; strokeWidth?: number }>> = {
  Brain,
  HeartPulse,
  Wind,
  Thermometer,
  Activity,
  ShieldAlert,
  Sparkles,
  Eye,
  Bone,
  Gauge,
  Users,
  HeartHandshake,
  Stethoscope,
};

function mapCategoryToBodyRegion(categoryId: string): BodyRegion {
  switch (categoryId) {
    case 'HEAD_NEURO':
    case 'EYE_EAR':
      return 'HEAD_NECK';
    case 'CHEST_HEART':
    case 'BREATHING_AIRWAYS':
      return 'CHEST';
    case 'STOMACH_GI':
    case 'WOMEN_GYNE_PREGNANCY':
      return 'ABDOMEN';
    case 'BITES_INJURIES_POISON':
    case 'SKIN_ALLERGY':
    case 'MUSCULO_HEAT':
      return 'SKIN_LIMBS';
    case 'SURGICAL_POSTOP_WOUNDS':
    default:
      return 'GENERAL_FEVER';
  }
}

function mapStructuredToComplaint(
  categoryId: string,
  symptomIds: string[]
): TriageAnswers['primaryComplaint'] {
  if (symptomIds.includes('sym_burn_minor_thermal') || symptomIds.includes('sym_burn_severe_chemical_elec')) {
    return 'MINOR_BURN';
  }
  if (symptomIds.includes('sym_injury_minor_cut')) {
    return 'MINOR_WOUND';
  }
  if (symptomIds.includes('sym_heat_exhaustion') || symptomIds.includes('sym_heat_stroke')) {
    return 'HEAT_EXHAUSTION';
  }
  if (categoryId === 'BREATHING_AIRWAYS') return 'COUGH_COLD';
  if (categoryId === 'STOMACH_GI') return 'DIARRHEA';
  if (categoryId === 'CHRONIC_METABOLIC') return 'CHRONIC_FLARE';
  return 'FEVER';
}

function mapDurationBandToHours(band: DurationBand): number {
  const found = SYMPTOM_DIMENSIONS.durations.find((d) => d.id === band);
  return found?.hoursApprox ?? 24;
}

function bridgeStructuredToEpisodeResult(
  patient: PatientProfile,
  structuredInput: StructuredSymptomInput,
  structuredResult: StructuredGuidanceResult
): { episodeInput: EpisodeInput; evalResult: TriageEvaluationResult } {
  const answers: TriageAnswers = {
    ...DEFAULT_ANSWERS,
    primaryComplaint: mapStructuredToComplaint(structuredInput.categoryId, structuredInput.selectedSymptomIds),
    crushingChestPain:
      structuredInput.selectedSymptomIds.includes('sym_chest_crushing') ||
      structuredInput.selectedSymptomIds.includes('sym_chest_exertion_radiate'),
    strokeFastSigns: structuredInput.selectedSymptomIds.includes('sym_neuro_stroke_fast'),
    convulsions: structuredInput.selectedSymptomIds.includes('sym_neuro_seizure'),
    lethargicOrUnconscious:
      structuredInput.selectedSymptomIds.includes('sym_neuro_unconscious') ||
      structuredInput.selectedSymptomIds.includes('sym_peds_unable_drink'),
    unableToDrink:
      structuredInput.selectedSymptomIds.includes('sym_peds_unable_drink') ||
      Boolean(structuredInput.selectedWarningIds?.includes('warn_unable_to_drink')),
    vomitsEverything:
      structuredInput.selectedSymptomIds.includes('sym_gi_vomits_everything') ||
      Boolean(structuredInput.selectedWarningIds?.includes('warn_vomits_everything')),
    severeShortnessOfBreath: structuredInput.selectedSymptomIds.includes('sym_breathing_severe_unable'),
    chestIndrawingOrStridor:
      structuredInput.selectedSymptomIds.includes('sym_peds_croup_stridor') ||
      Boolean(structuredInput.selectedWarningIds?.includes('warn_chest_indrawing')),
    uncontrolledBleeding:
      structuredInput.selectedSymptomIds.includes('sym_injury_heavy_bleeding') ||
      structuredInput.selectedSymptomIds.includes('sym_gi_blood_vomit_stool'),
    stiffNeckOrPetechialRash:
      structuredInput.selectedSymptomIds.includes('sym_head_fever_stiff_neck') ||
      structuredInput.selectedSymptomIds.includes('sym_fever_petechial_rash'),
    pregnancyDangerSigns: structuredInput.selectedSymptomIds.includes('sym_maternal_danger'),
    persistentCoughOver14Days: structuredInput.selectedSymptomIds.includes('sym_cough_over_14d'),
    heatExhaustionSigns: structuredInput.selectedSymptomIds.includes('sym_heat_exhaustion'),
    burnOrDeepWound: structuredInput.selectedSymptomIds.includes('sym_burn_severe_chemical_elec'),
  };

  const ext = patient as Partial<ExtendedPatientProfile>;
  const savedPlace = ext.frequentPlaces?.[0];

  const episodeInput: EpisodeInput = {
    patient,
    bodyRegion: mapCategoryToBodyRegion(structuredInput.categoryId),
    durationHours: mapDurationBandToHours(structuredInput.durationBand ?? 'ONE_TWO_DAYS'),
    temperatureBand: structuredInput.selectedSymptomIds.some((id) => id.includes('fever'))
      ? structuredInput.severity === 'SEVERE'
        ? 'HIGH_FEVER'
        : 'MILD_FEVER'
      : 'NORMAL',
    hydrationStatus: answers.unableToDrink ? 'UNABLE_TO_DRINK' : 'NORMAL',
    vitals: structuredInput.vitals ?? { measurementMethod: 'NONE' },
    answers,
    district: savedPlace?.district,
    userCoords:
      savedPlace && typeof savedPlace.lat === 'number' && typeof savedPlace.lng === 'number'
        ? { lat: savedPlace.lat, lng: savedPlace.lng }
        : undefined,
    emergencyOverrideCategory: structuredResult.emergencyCategory ?? undefined,
  };

  const evalResult = evaluateCareEpisode(episodeInput);
  evalResult.tier = structuredResult.tier;
  evalResult.symptomCategory = structuredInput.categoryId;
  evalResult.structuredGuidance = structuredResult;

  if (structuredResult.tier === 'RED' && structuredResult.emergencyProtocol) {
    evalResult.emergencyFirstAid = structuredResult.emergencyProtocol;
    evalResult.matchedHomeCare = null;
    if (evalResult.redFlags.length === 0) {
      evalResult.redFlags = structuredResult.emergencyReasons_en.map((r, idx) => ({
        code: `RULE_${structuredResult.emergencyCategory ?? 'EMERGENCY'}_${idx}`,
        label_en: r,
        label_ur: structuredResult.emergencyReasons_ur[idx] ?? r,
        source: 'WHO_ETAT',
      }));
    }
  } else {
    if (
      structuredResult.outcome === 'UNDETERMINED' ||
      (structuredResult.matches.length > 0 && !structuredResult.matches[0].condition.safeHomeCare.applicable)
    ) {
      evalResult.matchedHomeCare = null;
    }
    if (structuredResult.amberEscalationReasons_en.length > 0) {
      evalResult.amberReasons = Array.from(
        new Set([...evalResult.amberReasons, ...structuredResult.amberEscalationReasons_en])
      );
    }
  }

  return { episodeInput, evalResult };
}

export const TriageWizard: React.FC<TriageWizardProps> = ({
  accountId,
  workspace,
  locale,
  profiles,
  onSaveProfile,
  onCompleteEpisode,
  onTriggerSos,
  onOpenRemedies,
}) => {
  const s = I18N[locale];
  const isUrdu = locale === 'ur';

  const [mode, setMode] = useState<'STRUCTURED' | 'QUICK'>('STRUCTURED');
  const [selectedProfileId, setSelectedProfileId] = useState<string>(profiles[0]?.id ?? '');
  useEffect(() => {
    if (profiles[0]?.id && !profiles.some((p) => p.id === selectedProfileId)) {
      setSelectedProfileId(profiles[0].id);
    }
  }, [profiles, selectedProfileId]);

  const [quickText, setQuickText] = useState('');
  const [quickFeedback, setQuickFeedback] = useState<{
    en: string;
    ur: string;
    suggestedCategoryId?: string;
  } | null>(null);
  const [quickPresetsOpen, setQuickPresetsOpen] = useState(true);

  // Structured Progressive Selector state
  const [stage, setStage] = useState<'CATEGORY' | 'SYMPTOMS_CONTEXT' | 'FOLLOW_UPS_VITALS'>('CATEGORY');
  const [creatingProfile, setCreatingProfile] = useState(profiles.length === 0);
  const [newName, setNewName] = useState('');
  const [ageUnit, setAgeUnit] = useState<'YEARS' | 'MONTHS'>('YEARS');
  const [ageValue, setAgeValue] = useState('28');
  const [newSex, setNewSex] = useState<'M' | 'F' | 'O'>('F');
  const [isPregnant, setIsPregnant] = useState(false);
  const [chronicList, setChronicList] = useState<string[]>([]);

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('FEVER_INFECTION');
  const [selectedSymptomIds, setSelectedSymptomIds] = useState<string[]>([]);
  const [severity, setSeverity] = useState<SeverityLevel>('MODERATE');
  const [durationBand, setDurationBand] = useState<DurationBand>('ONE_TWO_DAYS');
  const [onset, setOnset] = useState<OnsetBand>('GRADUAL');
  const [frequency, setFrequency] = useState<FrequencyBand>('FIRST_TIME');
  const [locationNote, setLocationNote] = useState<string>('');
  const [selectedSubOptionIds, setSelectedSubOptionIds] = useState<string[]>([]);
  const [associatedIds, setAssociatedIds] = useState<string[]>([]);
  const [warningIds, setWarningIds] = useState<string[]>([]);
  const [followUpPositiveIds, setFollowUpPositiveIds] = useState<string[]>([]);
  const [userNote, setUserNote] = useState<string>('');
  const [vitals, setVitals] = useState<EpisodeVitals>({ measurementMethod: 'NONE' });
  const [showVitalsBox, setShowVitalsBox] = useState(false);
  const [showOptionalNote, setShowOptionalNote] = useState(false);

  const fallbackProfile: ExtendedPatientProfile = (profiles.find((p) => p.id === selectedProfileId) ??
    profiles[0] ?? {
      id: `pat_quick_${accountId.slice(0, 6)}`,
      accountId,
      name: workspace === 'BHU' ? 'Walk-In Patient' : 'Self / Family',
      ageMonths: 336,
      sex: 'O',
      isPregnantOrLactating: false,
      chronicConditions: [],
      allergies: [],
      workspace,
      relationship: 'Self',
      bloodGroup: 'Unknown',
      dailyMedicinesNote: '',
      emergencyContact: '',
      createdAtIso: new Date().toISOString(),
    }) as ExtendedPatientProfile;

  const activeProfile = (profiles.find((p) => p.id === selectedProfileId) ??
    profiles[0] ??
    fallbackProfile) as ExtendedPatientProfile;

  const categorySymptoms = getSymptomsForCategory(selectedCategoryId);
  const categoryWarnings = getWarningsForCategory(selectedCategoryId);
  const categoryAssociated = getAssociatedSymptomsForCategory(selectedCategoryId);
  const categoryLocations =
    (SYMPTOM_DIMENSIONS.locationsByCategory as Record<string, string[]>)[selectedCategoryId] ?? [];
  const followUpRules = getFollowUpsForContext(
    selectedCategoryId,
    Boolean(activeProfile?.sex === 'F' && activeProfile?.isPregnantOrLactating)
  );
  const contextualBranches = getContextualBranches(selectedCategoryId, selectedSymptomIds);

  const finishEmergencyImmediately = async (category: EmergencyCategory, noteText?: string) => {
    unlockOfflineAudio();
    const emergencyInput: StructuredSymptomInput = {
      patient: activeProfile,
      categoryId: selectedCategoryId,
      selectedSymptomIds,
      severity: 'SEVERE',
      onset: 'SUDDEN',
      vitals,
      userNote: noteText,
    };
    const syntheticStructured: StructuredGuidanceResult = {
      ...evaluateStructuredSymptoms(emergencyInput),
      tier: 'RED',
      outcome: 'EMERGENCY_ALERT',
      emergencyTriggered: true,
      emergencyCategory: category,
    };
    const savedPlace = activeProfile.frequentPlaces?.[0];
    const episodeInput: EpisodeInput = {
      patient: activeProfile,
      bodyRegion:
        category === 'CHEST_PAIN' || category === 'BREATHING_DISTRESS' ? 'CHEST' : 'GENERAL_FEVER',
      durationHours: 1,
      temperatureBand: 'NORMAL',
      hydrationStatus: 'NORMAL',
      vitals,
      district: savedPlace?.district,
      userCoords:
        savedPlace && typeof savedPlace.lat === 'number' && typeof savedPlace.lng === 'number'
          ? { lat: savedPlace.lat, lng: savedPlace.lng }
          : undefined,
      answers: {
        ...DEFAULT_ANSWERS,
        crushingChestPain: category === 'CHEST_PAIN',
        strokeFastSigns: category === 'STROKE_FAST',
        severeShortnessOfBreath: category === 'BREATHING_DISTRESS',
        convulsions: category === 'SEIZURE_CONVULSIONS',
        uncontrolledBleeding: category === 'UNCONTROLLED_BLEEDING',
        lethargicOrUnconscious: category === 'UNCONSCIOUS_FAINTING',
        pregnancyDangerSigns: category === 'MATERNAL_EMERGENCY',
        burnOrDeepWound: category === 'SEVERE_BURN',
      },
      emergencyOverrideCategory: category,
    };
    const evalResult = evaluateCareEpisode(episodeInput);
    evalResult.structuredGuidance = syntheticStructured;
    await onCompleteEpisode(episodeInput, evalResult);
  };

  const handleQuickSubmit = async (rawText: string) => {
    unlockOfflineAudio();
    const clean = rawText.trim();
    if (!clean) return;
    setQuickFeedback(null);

    const emergencyHit = detectEmergencyFromText(clean);
    if (emergencyHit.isEmergency && emergencyHit.category) {
      await finishEmergencyImmediately(emergencyHit.category, clean);
      return;
    }

    const matched = matchFreeTextSymptomOffline(clean, activeProfile);
    if (matched) {
      const catId = matched.matches[0]?.condition.category ?? 'FEVER_INFECTION';
      const inferredSymptoms =
        matched.matches[0]?.condition.matchingRules.symptomIds.slice(0, 1) ?? [];
      const { episodeInput, evalResult } = bridgeStructuredToEpisodeResult(
        activeProfile,
        {
          patient: activeProfile,
          categoryId: catId,
          selectedSymptomIds: inferredSymptoms,
          severity: 'MODERATE',
          durationBand: 'ONE_TWO_DAYS',
          vitals,
          userNote: clean,
        },
        matched
      );
      await onCompleteEpisode(episodeInput, evalResult);
      return;
    }

    setQuickFeedback({
      en: 'Pick a symptom category below so our offline clinical rules can guide you accurately without guessing.',
      ur: 'واضح مطابقت کے لیے نیچے سے متعلقہ شعبہ منتخب کر کے محفوظ رہنمائی حاصل کریں۔',
    });
  };

  const handleCreateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAge = Math.max(0, Number(ageValue) || 0);
    const ageMonths =
      ageUnit === 'YEARS' ? Math.min(1440, numericAge * 12) : Math.min(1440, numericAge);
    const created: PatientProfile = {
      id: `pat_${crypto.randomUUID().slice(0, 10)}`,
      accountId,
      name: newName.trim() || (workspace === 'BHU' ? 'Walk-In Patient' : 'Family Member'),
      ageMonths,
      sex: newSex,
      isPregnantOrLactating: newSex === 'F' && isPregnant,
      chronicConditions: chronicList,
      allergies: [],
      workspace,
    };
    await onSaveProfile(created);
    setSelectedProfileId(created.id);
    setCreatingProfile(false);
    setNewName('');
  };

  const toggleItem = (list: string[], setter: React.Dispatch<React.SetStateAction<string[]>>, id: string) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const runStructuredEvaluation = async (overrideFollowUpIds?: string[]) => {
    unlockOfflineAudio();
    const structuredInput: StructuredSymptomInput = {
      patient: activeProfile,
      categoryId: selectedCategoryId,
      selectedSymptomIds,
      severity,
      durationBand,
      onset,
      frequency,
      locationNote: locationNote || undefined,
      selectedSubOptionIds,
      associatedSymptomIds: associatedIds,
      selectedWarningIds: warningIds,
      followUpPositiveIds: overrideFollowUpIds ?? followUpPositiveIds,
      vitals,
      userNote: userNote.trim() || undefined,
    };

    const structuredResult = evaluateStructuredSymptoms(structuredInput);
    const { episodeInput, evalResult } = bridgeStructuredToEpisodeResult(
      activeProfile,
      structuredInput,
      structuredResult
    );
    await onCompleteEpisode(episodeInput, evalResult);
  };

  const selectCategoryAndContinue = (categoryId: string) => {
    setSelectedCategoryId(categoryId);
    setSelectedSymptomIds([]);
    setSelectedSubOptionIds([]);
    setLocationNote('');
    setWarningIds([]);
    setFollowUpPositiveIds([]);
    setStage('SYMPTOMS_CONTEXT');
  };

  const quickEmergencyStrip: Array<{
    label_en: string;
    label_ur: string;
    category: EmergencyCategory;
  }> = [
    { label_en: 'Chest Pain', label_ur: 'سینے میں درد', category: 'CHEST_PAIN' },
    { label_en: 'Drowning / Shock', label_ur: 'ڈوبنا / کرنٹ', category: 'DROWNING_ELECTROCUTION' },
    { label_en: 'Choking', label_ur: 'گلے میں پھنسنا', category: 'CHOKING' },
    { label_en: 'Snake Bite', label_ur: 'سانپ کا کاٹنا', category: 'SNAKE_ENVENOMATION' },
    { label_en: 'Heavy Bleed', label_ur: 'شدید خون', category: 'UNCONTROLLED_BLEEDING' },
    { label_en: 'Stroke FAST', label_ur: 'فالج علامات', category: 'STROKE_FAST' },
  ];

  const quickCheckinTiles = [
    {
      id: 'CHEST',
      label_en: 'Chest / Breath',
      label_ur: 'سینہ / سانس',
      prompt: 'Chest pain or trouble breathing right now',
      icon: HeartPulse,
    },
    {
      id: 'FEVER',
      label_en: 'Fever / Dengue',
      label_ur: 'بخار / ڈینگی',
      prompt: 'High fever and severe joint pain since 2 days',
      icon: Thermometer,
    },
    {
      id: 'HOUSEWORK_BACK',
      label_en: 'Back / Shoulder Strain',
      label_ur: 'کمر / کندھے کا کھنچاؤ',
      prompt: 'Lower back pain from housework lifting bending or stiff neck shoulder',
      icon: Bone,
    },
    {
      id: 'COLD_KNEE',
      label_en: 'Cold Knee / Joint',
      label_ur: 'سردی میں جوڑوں کا درد',
      prompt: 'Cold weather knee pain stiff joints aching bones and vitamin D fatigue',
      icon: Sparkles,
    },
    {
      id: 'SCIATICA_GOUT',
      label_en: 'Sciatica / Uric Acid',
      label_ur: 'ٹانگ درد / یورک ایسڈ',
      prompt: 'Sciatica leg pain or sudden swollen painful big toe gout uric acid',
      icon: Flame,
    },
    {
      id: 'POSTOP',
      label_en: 'Post-Op Wound',
      label_ur: 'سرجری / ٹانکے',
      prompt: 'Fever and red swollen surgery wound stitches',
      icon: Stethoscope,
    },
    {
      id: 'STOMACH',
      label_en: 'Stomach / Vomit',
      label_ur: 'معدہ / قے',
      prompt: 'Diarrhea and mild stomach cramps',
      icon: Activity,
    },
    {
      id: 'WOMEN',
      label_en: 'Period / Pregnancy',
      label_ur: 'ماہواری / حمل',
      prompt: 'Severe period cramps or pregnancy danger',
      icon: HeartHandshake,
    },
    {
      id: 'STRUCTURED',
      label_en: 'All 13 Areas',
      label_ur: 'تمام 13 شعبے',
      prompt: '__STRUCTURED__',
      icon: Sparkles,
    },
  ];

  void onTriggerSos;

  return (
    <div dir={isUrdu ? 'rtl' : 'ltr'} className="space-y-4 relative z-10">
      {/* Mode Switcher + Secondary Action Links */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-full bg-[var(--surface-muted)] border border-[var(--border)]">
          <button
            type="button"
            onClick={() => setMode('STRUCTURED')}
            className={`min-h-[40px] px-4 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
              mode === 'STRUCTURED' ? 'azure-pill-active font-semibold' : 'text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            {s.structuredCheckupBtn}
          </button>
          <button
            type="button"
            onClick={() => setMode('QUICK')}
            className={`min-h-[40px] px-4 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
              mode === 'QUICK' ? 'azure-pill-active font-semibold' : 'text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            {s.agentModeBtn}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[var(--accent)] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--accent-soft)] border border-[var(--accent)]/20">
            <Lock className="h-3.5 w-3.5" />
            {isUrdu ? '100% آف لائن طبی رہنمائی' : '100% Offline Rules'}
          </span>
          {onOpenRemedies && (
            <button
              type="button"
              onClick={onOpenRemedies}
              className="min-h-[40px] px-3.5 rounded-full ui-btn-secondary text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Leaf className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>{isUrdu ? 'گھریلو علاج' : 'Remedies'}</span>
            </button>
          )}
        </div>
      </div>

      {/* MODE 1: STRUCTURED SYMPTOM SELECTOR */}
      {mode === 'STRUCTURED' && (
        <div className="space-y-4">
          {/* Instant 1-Tap Emergency Strip */}
          <div className="rounded-2xl border border-[#D92D45]/30 bg-[#D92D45]/5 p-3.5 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#D92D45]">
              <AlertOctagon className="h-4 w-4 shrink-0" />
              <span>
                {isUrdu
                  ? 'فوری ہنگامی صورتِ حال (1 کلک):'
                  : 'Urgent emergency right now? Tap for instant first aid & timers:'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {quickEmergencyStrip.map((em) => (
                <button
                  key={em.category}
                  type="button"
                  onClick={() => finishEmergencyImmediately(em.category)}
                  className="min-h-[36px] px-3 rounded-full bg-white dark:bg-[#231424] border border-[#D92D45]/35 text-[#D92D45] text-xs font-semibold hover:bg-[#D92D45] hover:text-white transition-colors whitespace-nowrap tactile-press"
                >
                  {isUrdu ? em.label_ur : em.label_en}
                </button>
              ))}
            </div>
          </div>

          {stage === 'CATEGORY' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Patient Profile Column */}
              <div className="lg:col-span-4 glass-panel rounded-3xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-semibold">
                    {isUrdu ? '1. مریض منتخب کریں' : '1. Patient Profile'}
                  </h2>
                  {profiles.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setCreatingProfile((v) => !v)}
                      className="min-h-[36px] inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] whitespace-nowrap"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {creatingProfile ? (isUrdu ? 'محفوظ پروفائل' : 'Saved') : isUrdu ? 'نیا مریض' : 'Add'}
                    </button>
                  )}
                </div>

                {creatingProfile ? (
                  <form onSubmit={handleCreateProfile} className="space-y-3">
                    <input
                      type="text"
                      required
                      maxLength={60}
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder={workspace === 'BHU' ? 'Patient token / ID' : 'e.g. Ammi, Zain'}
                      className="w-full min-h-[44px] ui-input px-3.5 text-sm"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        min={0}
                        max={120}
                        required
                        value={ageValue}
                        onChange={(e) => setAgeValue(e.target.value)}
                        className="w-full min-h-[44px] ui-input px-3 font-mono-tabular text-sm"
                        aria-label="Age"
                      />
                      <select
                        value={ageUnit}
                        onChange={(e) => setAgeUnit(e.target.value as 'YEARS' | 'MONTHS')}
                        className="w-full min-h-[44px] ui-input px-2.5 text-xs"
                      >
                        <option value="YEARS">{isUrdu ? 'سال' : 'Years'}</option>
                        <option value="MONTHS">{isUrdu ? 'ماہ' : 'Months'}</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {(['F', 'M', 'O'] as const).map((sexOpt) => (
                        <button
                          key={sexOpt}
                          type="button"
                          onClick={() => setNewSex(sexOpt)}
                          className={`min-h-[40px] rounded-xl border text-xs font-medium ${
                            newSex === sexOpt ? 'azure-pill-active border-transparent' : 'ui-btn-secondary'
                          }`}
                        >
                          {sexOpt === 'F' ? (isUrdu ? 'خاتون' : 'Female') : sexOpt === 'M' ? (isUrdu ? 'مرد' : 'Male') : 'Other'}
                        </button>
                      ))}
                    </div>
                    {newSex === 'F' && (
                      <label className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isPregnant}
                          onChange={(e) => setIsPregnant(e.target.checked)}
                          className="rounded accent-[#4A2B7A]"
                        />
                        {isUrdu ? 'حاملہ یا زچگی کے 6 ہفتے' : 'Pregnant or recently gave birth'}
                      </label>
                    )}
                    <div className="flex flex-wrap gap-1.5">
                      {['Diabetes', 'Hypertension', 'Asthma', 'Heart Disease'].map((cond) => (
                        <button
                          key={cond}
                          type="button"
                          onClick={() => toggleItem(chronicList, setChronicList, cond)}
                          className={`min-h-[34px] px-2.5 rounded-full border text-xs ${
                            chronicList.includes(cond)
                              ? 'azure-pill-active border-transparent'
                              : 'ui-btn-secondary'
                          }`}
                        >
                          {cond}
                        </button>
                      ))}
                    </div>
                    <button
                      type="submit"
                      className="w-full min-h-[44px] rounded-full azure-pill-active text-xs font-semibold"
                    >
                      {isUrdu ? 'پروفائل محفوظ کریں' : 'Save Patient Profile'}
                    </button>
                  </form>
                ) : (
                  <div className="space-y-2">
                    {profiles.map((p) => {
                      const extP = p as Partial<ExtendedPatientProfile>;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setSelectedProfileId(p.id)}
                          className={`w-full min-h-[54px] flex items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition-colors ${
                            activeProfile.id === p.id
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                              : 'ui-btn-secondary'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-semibold truncate">{p.name}</div>
                            <div className="text-xs text-[var(--muted)]">
                              {p.ageMonths < 24 ? `${p.ageMonths}m` : `${Math.floor(p.ageMonths / 12)}y`} · {p.sex}
                              {p.isPregnantOrLactating ? ' · Pregnant' : ''}
                              {extP.isMenstruating ? ' · On Period' : ''}
                              {extP.recentSurgery ? ' · Post-Op' : ''}
                            </div>
                          </div>
                          {activeProfile.id === p.id && <Check className="h-4 w-4 text-[var(--accent)] shrink-0" />}
                        </button>
                      );
                    })}

                    {/* Doctor Context Summary */}
                    {(activeProfile.recentSurgery ||
                      activeProfile.isMenstruating ||
                      activeProfile.isPregnantOrLactating ||
                      activeProfile.currentMedications) && (
                      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-xs space-y-1 text-[var(--muted)]">
                        <div className="font-semibold text-[var(--accent)]">
                          {isUrdu ? 'ڈاکٹر پروفائل نوٹ' : 'Clinical Context Active'}
                        </div>
                        {activeProfile.recentSurgery && (
                          <div>Post-Op: {activeProfile.surgeryNote || 'Recent surgery'}</div>
                        )}
                        {activeProfile.isMenstruating && <div>Menstruating: period-safe rules active</div>}
                        {activeProfile.currentMedications && (
                          <div className="truncate">Meds: {activeProfile.currentMedications}</div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* 13 Category Grid Column */}
              <div className="lg:col-span-8 glass-panel rounded-3xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-semibold">
                      {isUrdu ? '2. علامت کا شعبہ منتخب کریں' : '2. Choose Care Area'}
                    </h2>
                    <p className="text-xs text-[var(--muted)]">
                      {isUrdu
                        ? 'متعلقہ زمرہ منتخب کریں تاکہ مخصوص سوالات اور گھریلو/طبی رہنمائی کھلے۔'
                        : 'Pick the closest health area for targeted questions, remedies, and first aid.'}
                    </p>
                  </div>
                  <span className="text-xs font-mono-tabular font-semibold text-[var(--accent)]">1 / 3</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
                  {MEDICAL_CATEGORIES.map((cat, idx) => {
                    const IconComp = CATEGORY_ICONS[cat.icon] ?? Activity;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => selectCategoryAndContinue(cat.id)}
                        style={{ animationDelay: `${Math.min(idx, 10) * 35}ms` }}
                        className="stagger-item rounded-2xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]/50 p-3.5 text-left transition-all flex items-start gap-3 tactile-press"
                      >
                        <div className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0 mt-0.5">
                          <IconComp className="h-4 w-4" strokeWidth={1.9} />
                        </div>
                        <div className="min-w-0">
                          <div className={`text-sm font-semibold leading-snug ${isUrdu ? 'font-urdu text-base' : ''}`}>
                            {isUrdu ? cat.label_ur : cat.label_en}
                          </div>
                          <div className={`text-xs text-[var(--muted)] mt-0.5 line-clamp-2 ${isUrdu ? 'font-urdu' : ''}`}>
                            {isUrdu ? cat.short_ur : cat.short_en}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {stage === 'SYMPTOMS_CONTEXT' && (
            <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3.5">
                <button
                  type="button"
                  onClick={() => setStage('CATEGORY')}
                  className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)]"
                >
                  <ArrowLeft className="h-4 w-4" /> {isUrdu ? 'زمرے تبدیل کریں' : 'All Areas'}
                </button>
                <div className="text-center">
                  <span className="text-xs font-semibold text-[var(--accent)]">
                    {isUrdu
                      ? MEDICAL_CATEGORIES.find((c) => c.id === selectedCategoryId)?.label_ur
                      : MEDICAL_CATEGORIES.find((c) => c.id === selectedCategoryId)?.label_en}
                  </span>
                </div>
                <span className="text-xs font-mono-tabular font-semibold text-[var(--muted)]">2 / 3</span>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold">
                  {isUrdu ? 'مخصوص علامات منتخب کریں:' : 'Select Symptoms (one or more):'}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {categorySymptoms.map((sym) => {
                    const selected = selectedSymptomIds.includes(sym.id);
                    return (
                      <button
                        key={sym.id}
                        type="button"
                        onClick={() => toggleItem(selectedSymptomIds, setSelectedSymptomIds, sym.id)}
                        className={`min-h-[52px] rounded-2xl border p-3.5 text-left transition-all flex items-start justify-between gap-2.5 ${
                          selected
                            ? sym.isEmergencyTrigger
                              ? 'border-[#D92D45] bg-[#D92D45]/10 text-[var(--ink)]'
                              : 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--ink)]'
                            : 'ui-btn-secondary'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className={`text-sm font-medium ${isUrdu ? 'font-urdu text-base' : ''}`}>
                            {isUrdu ? sym.label_ur : sym.label_en}
                          </div>
                          {sym.isEmergencyTrigger && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#D92D45]">
                              <AlertOctagon className="h-3.5 w-3.5" />
                              {isUrdu ? 'فوری خطرے کی علامت' : 'Urgent danger sign'}
                            </span>
                          )}
                        </div>
                        <span
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                            selected
                              ? sym.isEmergencyTrigger
                                ? 'bg-[#D92D45] border-[#D92D45] text-white'
                                : 'bg-[var(--accent)] border-[var(--accent)] text-white'
                              : 'border-[var(--border)]'
                          }`}
                        >
                          {selected && <Check className="h-3.5 w-3.5" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {selectedSymptomIds.length > 0 && (
                <div className="space-y-4 border-t border-[var(--border)] pt-4">
                  {/* Dynamic Context-Aware Sub-Questions Triggered by Selected Symptoms */}
                  {contextualBranches.length > 0 && (
                    <div className="rounded-2xl border border-[var(--accent)]/30 bg-[var(--accent-soft)]/50 p-4 space-y-3.5">
                      <div className="text-xs font-semibold text-[var(--accent)]">
                        {isUrdu
                          ? 'منتخب علامت کے مطابق مخصوص سوالات:'
                          : 'Targeted Follow-Ups for Your Selection:'}
                      </div>
                      {contextualBranches.map((br) => (
                        <div key={br.id} className="space-y-2">
                          <label className={`block text-xs font-semibold text-[var(--ink)] ${isUrdu ? 'font-urdu text-sm' : ''}`}>
                            {isUrdu ? br.question_ur : br.question_en}
                          </label>
                          <div className="flex flex-wrap gap-2">
                            {br.options.map((opt) => {
                              const active = selectedSubOptionIds.includes(opt.id);
                              const handleSelectSubOption = () => {
                                if (br.selectionMode === 'SINGLE') {
                                  const siblingIds = br.options.map((o) => o.id);
                                  const cleaned = selectedSubOptionIds.filter((x) => !siblingIds.includes(x));
                                  setSelectedSubOptionIds(active ? cleaned : [...cleaned, opt.id]);
                                  if (opt.locationLabel) {
                                    setLocationNote(active ? '' : opt.locationLabel);
                                  }
                                } else {
                                  toggleItem(selectedSubOptionIds, setSelectedSubOptionIds, opt.id);
                                }
                              };
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={handleSelectSubOption}
                                  className={`min-h-[38px] px-3.5 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 transition-all ${
                                    active
                                      ? opt.isDanger
                                        ? 'bg-[#D92D45] border-[#D92D45] text-white font-semibold'
                                        : 'azure-pill-active border-transparent font-semibold'
                                      : opt.isDanger
                                        ? 'bg-[var(--surface)] border-[#D92D45]/40 text-[#D92D45]'
                                        : 'ui-btn-secondary'
                                  }`}
                                >
                                  {opt.isDanger && <AlertOctagon className="h-3.5 w-3.5 shrink-0" />}
                                  {isUrdu ? opt.label_ur : opt.label_en}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {(selectedSymptomIds.some((id) => categorySymptoms.find((s2) => s2.id === id)?.isEmergencyTrigger) ||
                    contextualBranches.some((b) =>
                      b.options.some((o) => o.isDanger && selectedSubOptionIds.includes(o.id))
                    )) && (
                    <div className="rounded-2xl border border-[#D92D45]/40 bg-[#D92D45]/10 p-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs font-semibold text-[#D92D45]">
                        {isUrdu
                          ? 'فوری خطرے کی علامت منتخب ہے — ابھی ابتدائی امداد اور لائیو ٹائمر دیکھیں۔'
                          : 'Urgent warning selected. View emergency first aid and live pacers now:'}
                      </div>
                      <button
                        type="button"
                        onClick={() => runStructuredEvaluation([])}
                        className="min-h-[40px] px-4 rounded-full bg-[#D92D45] text-white text-xs font-semibold whitespace-nowrap tactile-press"
                      >
                        {isUrdu ? 'فوری ہنگامی امداد دیکھیں' : 'View Emergency First Aid Now'}
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-[var(--muted)]">
                        {isUrdu ? 'تکلیف کی شدت' : 'Severity'}
                      </label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {SYMPTOM_DIMENSIONS.severities.map((sev) => (
                          <button
                            key={sev.id}
                            type="button"
                            onClick={() => setSeverity(sev.id as SeverityLevel)}
                            className={`min-h-[42px] rounded-xl border px-2 text-xs font-medium ${
                              severity === sev.id ? 'azure-pill-active border-transparent' : 'ui-btn-secondary'
                            }`}
                          >
                            {isUrdu ? sev.label_ur.split(' ')[0] : sev.id.charAt(0) + sev.id.slice(1).toLowerCase()}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-[var(--muted)]">
                        {isUrdu ? 'تکلیف کب سے ہے؟' : 'Duration'}
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                        {SYMPTOM_DIMENSIONS.durations.map((dur) => (
                          <button
                            key={dur.id}
                            type="button"
                            onClick={() => setDurationBand(dur.id as DurationBand)}
                            className={`min-h-[42px] rounded-xl border px-2 text-xs font-medium ${
                              durationBand === dur.id ? 'azure-pill-active border-transparent' : 'ui-btn-secondary'
                            }`}
                          >
                            {isUrdu ? dur.label_ur : dur.label_en}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-[var(--muted)]">
                        {isUrdu ? 'کیسے شروع ہوا؟' : 'Onset'}
                      </label>
                      <div className="grid grid-cols-2 gap-1.5">
                        {SYMPTOM_DIMENSIONS.onsets.map((on) => (
                          <button
                            key={on.id}
                            type="button"
                            onClick={() => setOnset(on.id as OnsetBand)}
                            className={`min-h-[42px] rounded-xl border px-2.5 text-xs font-medium ${
                              onset === on.id ? 'azure-pill-active border-transparent' : 'ui-btn-secondary'
                            }`}
                          >
                            {isUrdu ? on.label_ur : on.label_en}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-[var(--muted)]">
                        {isUrdu ? 'نوعیت' : 'Pattern'}
                      </label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {SYMPTOM_DIMENSIONS.frequencies.map((fr) => (
                          <button
                            key={fr.id}
                            type="button"
                            onClick={() => setFrequency(fr.id as FrequencyBand)}
                            className={`min-h-[42px] rounded-xl border px-2 text-xs font-medium ${
                              frequency === fr.id ? 'azure-pill-active border-transparent' : 'ui-btn-secondary'
                            }`}
                          >
                            {isUrdu ? fr.label_ur : fr.label_en}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {categoryLocations.length > 0 && (
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-[var(--muted)]">
                        {isUrdu ? 'تکلیف کی جگہ (اختیاری)' : 'Affected Body Area (optional)'}
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {categoryLocations.map((loc) => (
                          <button
                            key={loc}
                            type="button"
                            onClick={() => setLocationNote(locationNote === loc ? '' : loc)}
                            className={`min-h-[38px] px-3.5 rounded-full border text-xs font-medium ${
                              locationNote === loc ? 'azure-pill-active border-transparent' : 'ui-btn-secondary'
                            }`}
                          >
                            {loc}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {categoryAssociated.length > 0 && (
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-[var(--muted)]">
                        {isUrdu ? 'ساتھ موجود علامات (اختیاری)' : 'Related Associated Symptoms (optional)'}
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {categoryAssociated.map((assoc) => {
                          const active = associatedIds.includes(assoc.id);
                          return (
                            <button
                              key={assoc.id}
                              type="button"
                              onClick={() => toggleItem(associatedIds, setAssociatedIds, assoc.id)}
                              className={`min-h-[38px] px-3 rounded-full border text-xs font-medium ${
                                active ? 'azure-pill-active border-transparent' : 'ui-btn-secondary'
                              }`}
                            >
                              {isUrdu ? assoc.label_ur : assoc.label_en}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {categoryWarnings.length > 0 && (
                    <div className="rounded-2xl border border-[#D92D45]/30 bg-[#D92D45]/5 p-3.5 space-y-2">
                      <p className="text-xs font-semibold text-[#D92D45]">
                        {isUrdu
                          ? 'کیا ان میں سے کوئی خطرناک علامت موجود ہے؟'
                          : 'Are ANY of these warning signs also present?'}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {categoryWarnings.map((w) => {
                          const active = warningIds.includes(w.id);
                          return (
                            <button
                              key={w.id}
                              type="button"
                              onClick={() => toggleItem(warningIds, setWarningIds, w.id)}
                              className={`min-h-[38px] px-3 rounded-full border text-xs font-medium ${
                                active
                                  ? 'bg-[#D92D45] border-[#D92D45] text-white'
                                  : 'bg-[var(--surface)] border-[#D92D45]/30 text-[var(--ink)]'
                              }`}
                            >
                              {isUrdu ? w.label_ur : w.label_en}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border)]">
                <span className="text-xs text-[var(--muted)]">
                  {selectedSymptomIds.length === 0
                    ? isUrdu
                      ? 'آگے بڑھنے کے لیے علامت منتخب کریں۔'
                      : 'Select at least 1 symptom above.'
                    : `${selectedSymptomIds.length} ${isUrdu ? 'علامت منتخب' : 'selected'}`}
                </span>
                <button
                  type="button"
                  onClick={() => setStage('FOLLOW_UPS_VITALS')}
                  className="min-h-[46px] px-6 rounded-full azure-pill-active text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap tactile-press"
                >
                  {isUrdu ? 'اگلا: حفاظتی سوالات' : 'Continue to Safety Check'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {stage === 'FOLLOW_UPS_VITALS' && (
            <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] pb-3.5">
                <button
                  type="button"
                  onClick={() => setStage('SYMPTOMS_CONTEXT')}
                  className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)]"
                >
                  <ArrowLeft className="h-4 w-4" /> {isUrdu ? 'واپس علامات' : 'Back to Symptoms'}
                </button>
                <span className="text-xs font-mono-tabular font-semibold text-[var(--muted)]">3 / 3</span>
              </div>

              {followUpRules.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-display text-base font-semibold">
                    {isUrdu ? 'ضروری حفاظتی سوالات' : 'Safety Check Questions'}
                  </h3>
                  <div className="space-y-2.5">
                    {followUpRules.map((fq) => {
                      const isYes = followUpPositiveIds.includes(fq.id);
                      return (
                        <div
                          key={fq.id}
                          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <p className={`text-sm font-medium ${isUrdu ? 'font-urdu text-base' : ''}`}>
                              {isUrdu ? fq.question_ur : fq.question_en}
                            </p>
                            {!isUrdu && (
                              <p className="font-urdu urdu-safe text-sm text-[var(--accent)]" dir="rtl">
                                {fq.question_ur}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                setFollowUpPositiveIds((prev) => prev.filter((id) => id !== fq.id))
                              }
                              className={`min-h-[40px] px-4 rounded-full border text-xs font-medium whitespace-nowrap ${
                                !isYes ? 'azure-pill-active border-transparent' : 'ui-btn-secondary'
                              }`}
                            >
                              {s.no}
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const updated = Array.from(new Set([...followUpPositiveIds, fq.id]));
                                setFollowUpPositiveIds(updated);
                                await runStructuredEvaluation(updated);
                              }}
                              className={`min-h-[40px] px-4 rounded-full border text-xs font-semibold whitespace-nowrap ${
                                isYes
                                  ? 'bg-[#D92D45] border-[#D92D45] text-white'
                                  : 'ui-btn-secondary text-[#D92D45] border-[#D92D45]/35'
                              }`}
                            >
                              {s.yes}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/35 p-3">
                <button
                  type="button"
                  onClick={() => setShowOptionalNote((v) => !v)}
                  aria-expanded={showOptionalNote}
                  className="w-full flex items-center justify-between gap-2 text-xs font-semibold text-[var(--muted)]"
                >
                  <span>{isUrdu ? 'اضافی مختصر نوٹ شامل کریں (اختیاری)' : 'Add brief context note (optional)'}</span>
                  <ChevronDown className={`h-4 w-4 transition-transform ${showOptionalNote ? 'rotate-180' : ''}`} />
                </button>
                {showOptionalNote && (
                  <input
                    type="text"
                    maxLength={240}
                    value={userNote}
                    onChange={(e) => setUserNote(e.target.value)}
                    placeholder={
                      isUrdu
                        ? 'مثلاً کوئی خاص الرجی یا کیفیت...'
                        : 'Optional note (antibiotic requests are safely blocked)...'
                    }
                    className="w-full min-h-[42px] ui-input px-3.5 text-sm mt-2.5"
                  />
                )}
              </div>

              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/50 p-3.5">
                <button
                  type="button"
                  onClick={() => setShowVitalsBox((o) => !o)}
                  aria-expanded={showVitalsBox}
                  className="w-full flex items-center justify-between gap-2 text-xs font-semibold min-h-[36px]"
                >
                  <span>
                    {isUrdu
                      ? 'بلڈ پریشر، شوگر یا سانس کی رفتار شامل کریں (اختیاری)'
                      : 'Add Optional BP, Sugar, or Breathing Rate'}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-[var(--muted)] transition-transform ${
                      showVitalsBox ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {showVitalsBox && (
                  <div className="pt-4">
                    <VitalsEstimator
                      ageMonths={activeProfile.ageMonths}
                      locale={locale}
                      initialVitals={vitals}
                      onApplyVitals={(v) => setVitals(v)}
                    />
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => runStructuredEvaluation()}
                className="w-full min-h-[48px] rounded-full azure-pill-active text-sm font-semibold inline-flex items-center justify-center gap-2 tactile-press"
              >
                {isUrdu ? 'آف لائن طبی رہنمائی دیکھیں' : 'Get Offline Guidance'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* MODE 2: QUICK OFFLINE SYMPTOM FINDER */}
      {mode === 'QUICK' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-6 glass-panel rounded-3xl p-5 sm:p-6 flex flex-col justify-between space-y-5">
            <div className="flex flex-col sm:flex-row items-center gap-5">
              <div className="shrink-0">
                <StackedStonesClay className="w-28 h-24" />
              </div>
              <div className="space-y-1.5 text-center sm:text-start">
                <p className="text-xs font-semibold text-[var(--accent)]">{s.oneQuestionLabel}</p>
                <h1
                  className={`font-display text-2xl sm:text-3xl font-semibold tracking-tight leading-tight ${
                    isUrdu ? 'font-urdu urdu-safe text-2xl' : ''
                  }`}
                >
                  {s.heroHeadline}
                </h1>
                <p
                  className={`text-sm text-[var(--muted)] leading-relaxed ${
                    isUrdu ? 'font-urdu urdu-safe text-base' : ''
                  }`}
                >
                  {s.heroSubline}
                </p>
              </div>
            </div>

            <div className="space-y-3 border-t border-[var(--border)] pt-4">
              <label
                htmlFor="tibb-quick-input"
                className={`block text-xs font-semibold ${isUrdu ? 'font-urdu urdu-safe text-sm' : ''}`}
              >
                {s.agentPromptTitle}
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  id="tibb-quick-input"
                  type="text"
                  maxLength={500}
                  value={quickText}
                  onChange={(e) => setQuickText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && quickText.trim()) {
                      e.preventDefault();
                      void handleQuickSubmit(quickText);
                    }
                  }}
                  placeholder={s.agentPromptPlaceholder}
                  className="flex-1 min-h-[46px] ui-input px-4 text-sm"
                />
                <button
                  type="button"
                  disabled={!quickText.trim()}
                  onClick={() => handleQuickSubmit(quickText)}
                  className="min-h-[46px] px-5 rounded-full azure-pill-active disabled:opacity-40 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap tactile-press"
                >
                  <Send className="h-3.5 w-3.5" /> {s.agentSendBtn}
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 glass-panel rounded-3xl p-5 sm:p-6 flex flex-col justify-between space-y-5">
            {quickFeedback ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                  <span className="text-xs font-semibold text-[var(--accent)]">
                    {isUrdu ? 'وضاحت درکار ہے' : 'Pick Area Below'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuickFeedback(null)}
                    className="text-xs text-[var(--muted)] hover:underline"
                  >
                    {s.resetConversationBtn}
                  </button>
                </div>
                <p className="text-sm leading-relaxed">
                  {isUrdu ? quickFeedback.ur : quickFeedback.en}
                </p>
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-3.5 flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 text-xs text-[var(--muted)]">
                    <Globe className="h-3.5 w-3.5 text-[var(--accent)]" />
                    {s.urduAudio}
                  </span>
                  <button
                    type="button"
                    aria-label="Play Urdu Audio"
                    onClick={() => {
                      unlockOfflineAudio();
                      speakOfflineGuidance(quickFeedback.ur, 'ur-PK');
                    }}
                    className="w-10 h-10 rounded-full azure-pill-active flex items-center justify-center shrink-0 tactile-press"
                  >
                    <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setMode('STRUCTURED')}
                  className="w-full min-h-[46px] rounded-full azure-pill-active text-sm font-semibold tactile-press"
                >
                  {s.structuredCheckupBtn}
                </button>
              </div>
            ) : (
              <div className="space-y-4 flex-1 flex flex-col justify-between">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className={`font-display text-lg sm:text-xl font-semibold ${isUrdu ? 'font-urdu urdu-safe text-xl' : ''}`}>
                      {isUrdu ? 'فوری آف لائن علامت تلاش' : 'Quick Offline Symptom Finder'}
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        unlockOfflineAudio();
                        speakOfflineGuidance(s.heroSubline, isUrdu ? 'ur-PK' : 'en-US');
                      }}
                      className="min-h-[40px] px-3.5 rounded-full ui-btn-secondary text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Volume2 className="h-3.5 w-3.5 text-[var(--accent)]" /> {s.urduAudio}
                    </button>
                  </div>
                  <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
                    {isUrdu
                      ? 'بغیر انٹرنیٹ علامات کی فوری جانچ کریں یا تفصیلی 13 شعبوں میں سے منتخب کریں۔'
                      : 'Check urgent danger signs and everyday conditions offline, or browse all 13 clinical categories.'}
                  </p>
                </div>

                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-3.5">
                  <button
                    type="button"
                    onClick={() => setQuickPresetsOpen((o) => !o)}
                    aria-expanded={quickPresetsOpen}
                    className="w-full flex items-center justify-between gap-2 text-xs font-semibold text-[var(--ink)]"
                  >
                    <span>{isUrdu ? 'عام علامات سے فوری آغاز' : s.agentQuickChipsLabel}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-[var(--muted)] transition-transform ${
                        quickPresetsOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {quickPresetsOpen && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-3 mt-3 border-t border-[var(--border)]">
                      {quickCheckinTiles.map((tile) => {
                        const Icon = tile.icon;
                        return (
                          <button
                            key={tile.id}
                            type="button"
                            onClick={() => {
                              if (tile.prompt === '__STRUCTURED__') {
                                setMode('STRUCTURED');
                              } else {
                                void handleQuickSubmit(tile.prompt);
                              }
                            }}
                            className="min-h-[72px] rounded-xl p-3 flex flex-col items-center justify-center gap-1.5 text-center ui-btn-secondary tactile-press"
                          >
                            <Icon className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.75} />
                            <span className={`text-xs font-medium leading-tight ${isUrdu ? 'font-urdu urdu-safe text-sm' : ''}`}>
                              {isUrdu ? tile.label_ur : tile.label_en}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-center gap-1.5 text-xs text-[var(--muted)]">
                  <Lock className="h-3.5 w-3.5" />
                  <span>{isUrdu ? 'تمام جوابات فون پر محفوظ ہیں' : 'All guidance runs locally — zero internet needed'}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
