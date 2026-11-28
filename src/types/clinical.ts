import type {
  EmergencyCategory,
  EmergencyFirstAidProtocol,
  EpisodeVitals,
  HomeCareProtocol,
  PatientProfile,
  TriageTier,
} from '../engine/triageEngine';

export type RelationshipType = 'Self' | 'Mother' | 'Father' | 'Child' | 'Spouse' | 'Other';
export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-' | 'Unknown';
export type CuisinePreference = 'DESI' | 'WESTERN' | 'BOTH';

export interface FrequentPlace {
  id: string;
  label: string; // e.g., "Home", "Office", "Campus"
  district: string;
  areaOrLandmark: string;
  lat?: number;
  lng?: number;
}

export interface ExtendedPatientProfile extends PatientProfile {
  relationship: RelationshipType;
  bloodGroup: BloodGroup;
  heightCm?: number;
  weightKg?: number;
  baselineWeightKg?: number;
  preferredUnitSystem?: 'METRIC' | 'IMPERIAL';
  preferredGoal?: WellnessGoal;
  preferredGoals?: WellnessGoal[];
  cuisinePreference?: CuisinePreference;
  dietaryPreferences?: string[];
  recentSurgery?: boolean;
  surgeryNote?: string;
  surgeryCategory?: string;
  surgeryWeeksAgo?: string;
  isMenstruating?: boolean;
  currentMedications?: string;
  dailyMedClasses?: string[];
  priorLabNotes?: string;
  priorLabFlags?: string[];
  recurrentPainIds?: string[];
  frequentPlaces?: FrequentPlace[];
  onboardingCompleted?: boolean;
  dailyMedicinesNote: string;
  emergencyContact: string;
  createdAtIso: string;
}

export function normalizePersonProfile(
  raw: PatientProfile & Partial<ExtendedPatientProfile>,
  fallbackAccountId = 'acc_local_family_default'
): ExtendedPatientProfile {
  const baseGoal: WellnessGoal = raw.preferredGoal ?? 'BALANCED';
  const goalsList: WellnessGoal[] =
    Array.isArray(raw.preferredGoals) && raw.preferredGoals.length > 0
      ? raw.preferredGoals
      : [baseGoal];

  return {
    id: raw.id,
    accountId: raw.accountId || fallbackAccountId,
    name: raw.name || 'Family Member',
    ageMonths: typeof raw.ageMonths === 'number' ? raw.ageMonths : 300,
    sex: raw.sex ?? 'O',
    isPregnantOrLactating: Boolean(raw.isPregnantOrLactating),
    chronicConditions: Array.isArray(raw.chronicConditions) ? raw.chronicConditions : [],
    allergies: Array.isArray(raw.allergies) ? raw.allergies : [],
    workspace: raw.workspace ?? 'GHARANA',
    relationship: raw.relationship ?? 'Self',
    bloodGroup: raw.bloodGroup ?? 'Unknown',
    heightCm: typeof raw.heightCm === 'number' ? raw.heightCm : undefined,
    weightKg: typeof raw.weightKg === 'number' ? raw.weightKg : undefined,
    baselineWeightKg:
      typeof raw.baselineWeightKg === 'number'
        ? raw.baselineWeightKg
        : typeof raw.weightKg === 'number'
          ? raw.weightKg
          : undefined,
    preferredUnitSystem: raw.preferredUnitSystem === 'IMPERIAL' ? 'IMPERIAL' : 'METRIC',
    preferredGoal: baseGoal,
    preferredGoals: goalsList,
    cuisinePreference:
      raw.cuisinePreference === 'DESI' || raw.cuisinePreference === 'WESTERN' || raw.cuisinePreference === 'BOTH'
        ? raw.cuisinePreference
        : 'BOTH',
    dietaryPreferences: Array.isArray(raw.dietaryPreferences) ? raw.dietaryPreferences : [],
    recentSurgery: Boolean(raw.recentSurgery),
    surgeryNote: raw.surgeryNote ?? '',
    surgeryCategory: raw.surgeryCategory ?? '',
    surgeryWeeksAgo: raw.surgeryWeeksAgo ?? '',
    isMenstruating: Boolean(raw.isMenstruating),
    currentMedications: raw.currentMedications ?? raw.dailyMedicinesNote ?? '',
    dailyMedClasses: Array.isArray(raw.dailyMedClasses) ? raw.dailyMedClasses : [],
    priorLabNotes: raw.priorLabNotes ?? '',
    priorLabFlags: Array.isArray(raw.priorLabFlags) ? raw.priorLabFlags : [],
    recurrentPainIds: Array.isArray(raw.recurrentPainIds) ? raw.recurrentPainIds : [],
    frequentPlaces: Array.isArray(raw.frequentPlaces) ? raw.frequentPlaces : [],
    onboardingCompleted: Boolean(raw.onboardingCompleted ?? true),
    dailyMedicinesNote: raw.dailyMedicinesNote ?? '',
    emergencyContact: raw.emergencyContact ?? '',
    createdAtIso: raw.createdAtIso ?? new Date().toISOString(),
  };
}

export type StayHomeVerdict = 'STAY_HOME' | 'RECHECK_AND_CLINIC' | 'EMERGENCY_1122';

export interface StayHomeGuidance {
  verdict: StayHomeVerdict;
  title_en: string;
  title_ur: string;
  explanation_en: string;
  explanation_ur: string;
  actionSteps_en: string[];
  actionSteps_ur: string[];
  disclaimer_en: string;
  disclaimer_ur: string;
}

export interface ChatMessage {
  id: string;
  threadId: string;
  personId: string;
  role: 'user' | 'agent' | 'system';
  text: string;
  text_ur?: string;
  timestampIso: string;
  triageTier?: TriageTier;
  emergencyCategory?: EmergencyCategory | null;
  firstAid?: EmergencyFirstAidProtocol | null;
  stayHomeGuidance?: StayHomeGuidance | null;
  matchedHomeCare?: HomeCareProtocol | null;
  suggestCalmPacer?: boolean;
  suggestFarHospitalMode?: boolean;
  quickReplies?: Array<{ label_en: string; label_ur: string }>;
  engineUsed?: string;
  amrBlocked?: boolean;
}

export interface ChatThread {
  id: string;
  personId: string;
  title: string;
  createdAtIso: string;
  updatedAtIso: string;
  latestTier: TriageTier;
  messages: ChatMessage[];
}

export type SavedReportKind =
  | 'LAB_PANEL'
  | 'PRESCRIPTION'
  | 'MEAL_LOG'
  | 'VITALS_LOG'
  | 'EXERCISE_LOG'
  | 'REFERRAL_SLIP'
  | 'MEAL_PHOTO'
  | 'REPORT_PHOTO';

export interface SavedPersonReport {
  id: string;
  personId: string;
  kind: SavedReportKind;
  title: string;
  notes: string;
  vitalsSnapshot?: EpisodeVitals & { temperatureF?: number };
  referralToken?: string;
  triageTier?: TriageTier;
  createdAtIso: string;
}

export type WellnessGoal =
  | 'BALANCED'
  | 'WEIGHT_LOSS'
  | 'MUSCLE_GAIN'
  | 'DIABETES_CONTROL'
  | 'BP_FRIENDLY'
  | 'ENERGY_STRENGTH'
  | 'SENIOR_MOBILITY';

export interface MealOptionItem {
  cuisine?: 'DESI' | 'WESTERN';
  title_en: string;
  title_ur: string;
  portions_en: string;
  portions_ur: string;
  caloriesApprox: number;
}

export interface DietMealSlot {
  slot: 'Breakfast' | 'Mid-Day Snack' | 'Lunch' | 'Dinner';
  title_en: string;
  title_ur: string;
  portions_en: string;
  portions_ur: string;
  caloriesApprox: number;
  selectedOptionIndex?: number;
  alternatives?: MealOptionItem[];
}

export interface WorkoutExerciseSlot {
  name_en: string;
  name_ur: string;
  durationOrReps: string;
  intensity: 'Gentle' | 'Moderate' | 'Brisk';
  tip_en: string;
}

export interface PersonalizedWellnessPlan {
  id: string;
  personId: string;
  goal: WellnessGoal;
  goals?: WellnessGoal[];
  cuisinePreference?: CuisinePreference;
  generatedAtIso: string;
  dailyWaterGoalMl: number;
  dailyStepsGoal: number;
  dietMeals: DietMealSlot[];
  workoutRoutine: WorkoutExerciseSlot[];
  avoidNotes_en: string[];
  avoidNotes_ur: string[];
  evidenceSummary_en?: string;
  evidenceSummary_ur?: string;
  engineUsed: string;
}

export interface DailyDoctorCheckIn {
  answeredDateKey: string;
  currentWeightKg?: number;
  weightFeeling?: 'LOSING' | 'SAME' | 'GAINING';
  weightDeltaKg?: number;
  sleepHours?: number;
  bedTime24?: string;
  wakeTime24?: string;
  sleepQuality?: 1 | 2 | 3 | 4 | 5;
  energyLevel?: 'LOW' | 'STEADY' | 'STRONG';
  isMenstruating?: boolean;
  postOpConcern?: boolean;
  painLevel?: 'NONE' | 'MILD' | 'MODERATE' | 'SEVERE';
  discomfortIds?: string[];
  symptomsNote?: string;
  answeredAtIso: string;
}

export interface DailyWellnessLog {
  id: string; // format: well_<personId>_<YYYY-MM-DD>
  personId: string;
  dateKey: string;
  steps: number;
  stepGoal: number;
  waterMl: number;
  waterGoalMl: number;
  sleepHours: number;
  restingHr?: number;
  hrvMs?: number;
  lastSugarMgDl?: number;
  lastBpSystolic?: number;
  lastBpDiastolic?: number;
  mealsChecked: string[];
  workoutDone: boolean;
  dailyCheckIn?: DailyDoctorCheckIn;
  plan?: PersonalizedWellnessPlan;
  updatedAtIso: string;
}

export interface HomeRemedyItem {
  id: string;
  category:
    | 'FEVER_THROAT'
    | 'STOMACH_HYDRATION'
    | 'STRESS_SLEEP'
    | 'HEAT_SKIN'
    | 'PAIN_RECOVERY'
    | 'WOMEN_MATERNAL';
  title_en: string;
  title_ur: string;
  ingredients_en: string;
  ingredients_ur: string;
  steps_en: string[];
  steps_ur: string[];
  caution_en: string;
  caution_ur: string;
}
