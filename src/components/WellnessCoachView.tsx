import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  BookOpen,
  Check,
  ChevronDown,
  Clock,
  Droplets,
  Dumbbell,
  Footprints,
  Leaf,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Scale,
  Shuffle,
  SlidersHorizontal,
  Utensils,
} from 'lucide-react';
import {
  VERIFIED_HOME_REMEDIES,
  type WorkoutComfortLevel,
  buildPersonalizedPlanOffline,
  computeBmiAssessment,
  computeWorkoutSafetyCeiling,
  describePlanAdaptations,
  generatePersonalizedPlan,
  dailyMenuSeed,
  scaleExerciseByComfort,
} from '../data/remediesAndPlans';
import { AppLocale } from '../data/trilingual';
import { playClinicalChime, unlockOfflineAudio } from '../engine/audioFeedback';
import type {
  CuisinePreference,
  DailyWellnessLog,
  DietMealSlot,
  ExtendedPatientProfile,
  HomeRemedyItem,
  WellnessGoal,
} from '../types/clinical';
import { UnitSystem, formatWeightDisplay, getLocalDateKey, kgToLbs } from '../utils/healthMath';
import { ExerciseClayMotion, MealClayVisual, resolveExerciseDemoMode } from './FacelessClayArt';

interface WellnessCoachViewProps {
  locale: AppLocale;
  person: ExtendedPatientProfile;
  wellness: DailyWellnessLog;
  onUpdateWellness: (next: DailyWellnessLog) => Promise<void>;
  onUpdatePersonGoal?: (
    goal: WellnessGoal,
    allGoals?: WellnessGoal[],
    cuisine?: CuisinePreference
  ) => Promise<void>;
}

const GOALS: Array<{ id: WellnessGoal; en: string; ur: string }> = [
  { id: 'BALANCED', en: 'Balanced Health', ur: 'متوازن صحت' },
  { id: 'WEIGHT_LOSS', en: 'Weight Loss', ur: 'وزن میں کمی' },
  { id: 'MUSCLE_GAIN', en: 'Muscle Gain', ur: 'پٹھوں میں اضافہ' },
  { id: 'DIABETES_CONTROL', en: 'Sugar Control', ur: 'شوگر کنٹرول' },
  { id: 'BP_FRIENDLY', en: 'BP Friendly', ur: 'بلڈ پریشر' },
  { id: 'ENERGY_STRENGTH', en: 'Energy & Stamina', ur: 'توانائی' },
  { id: 'SENIOR_MOBILITY', en: 'Senior Mobility', ur: 'بزرگوں کی حرکت' },
];

export const WellnessCoachView: React.FC<WellnessCoachViewProps> = ({
  locale,
  person,
  wellness,
  onUpdateWellness,
  onUpdatePersonGoal,
}) => {
  const isUrdu = locale === 'ur';

  const bmiAssessment = useMemo(
    () => computeBmiAssessment(person.weightKg, person.heightCm, person.ageMonths),
    [person.weightKg, person.heightCm, person.ageMonths]
  );

  const deriveDefaultGoals = (): WellnessGoal[] => {
    if (wellness.plan?.goals && wellness.plan.goals.length > 0) return wellness.plan.goals;
    if (person.preferredGoals && person.preferredGoals.length > 0) return person.preferredGoals;
    if (wellness.plan?.goal) return [wellness.plan.goal];
    if (person.preferredGoal) return [person.preferredGoal];
    if (person.chronicConditions.some((c) => c.includes('DIABETES'))) return ['DIABETES_CONTROL'];
    if (person.chronicConditions.includes('HYPERTENSION')) return ['BP_FRIENDLY'];
    if (person.ageMonths >= 60 * 12) return ['SENIOR_MOBILITY'];
    return [bmiAssessment.recommendedGoal];
  };

  const [unitSystem, setUnitSystem] = useState<UnitSystem>(person.preferredUnitSystem ?? 'METRIC');
  const [subTab, setSubTab] = useState<'DIET' | 'WORKOUT' | 'REMEDIES'>('DIET');
  const [editPlanOpen, setEditPlanOpen] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<'BMI' | 'SAFEGUARDS' | null>(null);
  const [selectedGoals, setSelectedGoals] = useState<WellnessGoal[]>(deriveDefaultGoals);
  const [cuisinePreference, setCuisinePreference] = useState<CuisinePreference>(
    wellness.plan?.cuisinePreference ?? person.cuisinePreference ?? 'BOTH'
  );
  const [generating, setGenerating] = useState(false);
  const [menuVariationSeed, setMenuVariationSeed] = useState(0);
  // The menu rotates automatically each local day (offline, deterministic); Shuffle adds to it.
  const dayRotation = dailyMenuSeed();
  const [showAllMeals, setShowAllMeals] = useState(false);
  const [focusedMealIdx, setFocusedMealIdx] = useState(0);
  const [activeExerciseIdx, setActiveExerciseIdx] = useState(0);

  const safetyCeiling = useMemo(
    () =>
      computeWorkoutSafetyCeiling(
        person,
        wellness.dailyCheckIn?.energyLevel,
        wellness.dailyCheckIn?.painLevel
      ),
    [person, wellness.dailyCheckIn?.energyLevel, wellness.dailyCheckIn?.painLevel]
  );

  const [comfortLevel, setComfortLevel] = useState<WorkoutComfortLevel>(safetyCeiling.recommended);

  useEffect(() => {
    setComfortLevel((prev) => {
      const rank: Record<WorkoutComfortLevel, number> = { LIGHT: 0, COMFORTABLE: 1, STRONG: 2 };
      if (rank[prev] > rank[safetyCeiling.maxAllowed]) return safetyCeiling.maxAllowed;
      return prev;
    });
  }, [safetyCeiling.maxAllowed]);

  useEffect(() => {
    setComfortLevel(safetyCeiling.recommended);
  }, [person.id]);

  // Sequential Guided Workout Player scaled dynamically to user's selected strength & health ceiling
  const getScaledExercise = (ex?: (typeof activePlan.workoutRoutine)[number]) =>
    ex
      ? scaleExerciseByComfort(ex, comfortLevel)
      : {
          durationSec: 45,
          scaledDurationOrReps: '45s',
          intensityBadge_en: 'Balanced',
          intensityBadge_ur: 'متوازن',
        };

  const [timerSec, setTimerSec] = useState<number>(45);
  const [timerRunning, setTimerRunning] = useState(false);

  // Home Remedies filter
  const [remedyCat, setRemedyCat] = useState<'ALL' | HomeRemedyItem['category']>('ALL');

  const fallbackWithAlts = useMemo(
    () => buildPersonalizedPlanOffline(person, selectedGoals, menuVariationSeed + dayRotation, cuisinePreference),
    [person, selectedGoals, menuVariationSeed, dayRotation, cuisinePreference]
  );

  const adaptationBadges = useMemo(() => describePlanAdaptations(person), [person]);

  // Daily freshness: a stored plan generated on an earlier calendar day is rebuilt with today's menu.
  // Water and step goals the user set are left untouched. Rebuilding stamps today's date, so this runs once per day.
  const storedPlanStamp = wellness.plan?.generatedAtIso;
  useEffect(() => {
    if (!wellness.plan || !storedPlanStamp) return;
    const stamped = new Date(storedPlanStamp);
    if (Number.isNaN(stamped.getTime()) || getLocalDateKey(stamped) === getLocalDateKey()) return;
    const refreshed = buildPersonalizedPlanOffline(
      person,
      wellness.plan.goals && wellness.plan.goals.length > 0 ? wellness.plan.goals : selectedGoals,
      menuVariationSeed + dayRotation,
      wellness.plan.cuisinePreference ?? cuisinePreference
    );
    void onUpdateWellness({ ...wellness, plan: refreshed, updatedAtIso: new Date().toISOString() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storedPlanStamp, person.id]);

  const activePlan = useMemo(() => {
    if (!wellness.plan) return fallbackWithAlts;

    // Ensure cached plan stays faithful to current profile allergies, goals, and cuisine
    const allergyTokens = (person.allergies ?? []).map((a) => a.trim().toLowerCase()).filter(Boolean);
    const hasAllergenConflict =
      allergyTokens.length > 0 &&
      wellness.plan.dietMeals.some((slot) => {
        const mealTxt = `${slot.title_en} ${slot.portions_en}`.toLowerCase();
        return allergyTokens.some((tok) => mealTxt.includes(tok));
      });
    const goalKeyNow = [...selectedGoals].sort().join(',');
    const cachedGoalKey = [...(wellness.plan.goals ?? [wellness.plan.goal])].sort().join(',');
    if (
      hasAllergenConflict ||
      goalKeyNow !== cachedGoalKey ||
      (wellness.plan.cuisinePreference ?? 'BOTH') !== cuisinePreference
    ) {
      return fallbackWithAlts;
    }

    const enrichedMeals: DietMealSlot[] = wellness.plan.dietMeals.map((slot) => {
      if (slot.alternatives && slot.alternatives.length > 1) return slot;
      const match = fallbackWithAlts.dietMeals.find((m) => m.slot === slot.slot);
      const currentOpt = {
        title_en: slot.title_en,
        title_ur: slot.title_ur,
        portions_en: slot.portions_en,
        portions_ur: slot.portions_ur,
        caloriesApprox: slot.caloriesApprox,
      };
      const mergedAlts = [
        currentOpt,
        ...(match?.alternatives ?? []).filter((a) => a.title_en !== currentOpt.title_en),
      ];
      return {
        ...slot,
        selectedOptionIndex: slot.selectedOptionIndex ?? 0,
        alternatives: mergedAlts,
      };
    });
    return { ...wellness.plan, dietMeals: enrichedMeals };
  }, [wellness.plan, fallbackWithAlts, person.allergies, selectedGoals, cuisinePreference]);

  // Keep focused meal & workout timer synced whenever person or comfort level changes
  useEffect(() => {
    const firstOpen = activePlan.dietMeals.findIndex((m) => !wellness.mealsChecked.includes(m.slot));
    setFocusedMealIdx(firstOpen === -1 ? 0 : firstOpen);
    setActiveExerciseIdx(0);
    setTimerRunning(false);
    setTimerSec(getScaledExercise(activePlan.workoutRoutine[0]).durationSec);
  }, [person.id]);

  useEffect(() => {
    const current = activePlan.workoutRoutine[Math.min(activeExerciseIdx, Math.max(0, activePlan.workoutRoutine.length - 1))];
    if (!timerRunning) {
      setTimerSec(getScaledExercise(current).durationSec);
    }
  }, [comfortLevel]);

  // Sequential countdown tick -> plays chime & auto-advances until workout goal completes
  useEffect(() => {
    if (!timerRunning) return;
    const routine = activePlan.workoutRoutine;
    if (routine.length === 0) {
      setTimerRunning(false);
      return;
    }
    const id = window.setInterval(() => {
      setTimerSec((prev) => {
        if (prev > 1) return prev - 1;
        // Exercise step completed
        playClinicalChime('alarm');
        if (activeExerciseIdx + 1 < routine.length) {
          const nextIdx = activeExerciseIdx + 1;
          setActiveExerciseIdx(nextIdx);
          return getScaledExercise(routine[nextIdx]).durationSec;
        }
        // Final exercise done -> auto-complete workout goal
        setTimerRunning(false);
        if (!wellness.workoutDone) {
          void onUpdateWellness({
            ...wellness,
            workoutDone: true,
            updatedAtIso: new Date().toISOString(),
          });
        }
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, activeExerciseIdx, activePlan.workoutRoutine, comfortLevel, wellness, onUpdateWellness]);

  const handleToggleGoal = async (goal: WellnessGoal) => {
    const nextList: WellnessGoal[] = selectedGoals.includes(goal)
      ? selectedGoals.length > 1
        ? selectedGoals.filter((g) => g !== goal)
        : selectedGoals
      : [...selectedGoals, goal];
    setSelectedGoals(nextList);
    if (onUpdatePersonGoal) {
      await onUpdatePersonGoal(nextList[0], nextList, cuisinePreference);
    }
  };

  const handleSelectCuisine = async (nextCuisine: CuisinePreference) => {
    setCuisinePreference(nextCuisine);
    const updatedPlan = buildPersonalizedPlanOffline(
      person,
      selectedGoals,
      menuVariationSeed + dayRotation,
      nextCuisine
    );
    await onUpdateWellness({
      ...wellness,
      waterGoalMl: updatedPlan.dailyWaterGoalMl,
      stepGoal: updatedPlan.dailyStepsGoal,
      plan: updatedPlan,
      updatedAtIso: new Date().toISOString(),
    });
    if (onUpdatePersonGoal) {
      await onUpdatePersonGoal(selectedGoals[0], selectedGoals, nextCuisine);
    }
  };

  const handleGeneratePlan = async (nextSeed = menuVariationSeed) => {
    setGenerating(true);
    try {
      const nextPlan = await generatePersonalizedPlan(
        person,
        selectedGoals,
        nextSeed + dayRotation,
        cuisinePreference
      );
      await onUpdateWellness({
        ...wellness,
        waterGoalMl: nextPlan.dailyWaterGoalMl,
        stepGoal: nextPlan.dailyStepsGoal,
        plan: nextPlan,
        updatedAtIso: new Date().toISOString(),
      });
      if (onUpdatePersonGoal) {
        await onUpdatePersonGoal(selectedGoals[0], selectedGoals, cuisinePreference);
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleSwapMealOption = async (slotName: DietMealSlot['slot']) => {
    const updatedMeals = activePlan.dietMeals.map((meal) => {
      if (meal.slot !== slotName || !meal.alternatives || meal.alternatives.length < 2) return meal;
      const nextIdx = ((meal.selectedOptionIndex ?? 0) + 1) % meal.alternatives.length;
      const nextOpt = meal.alternatives[nextIdx];
      return {
        ...meal,
        ...nextOpt,
        selectedOptionIndex: nextIdx,
      };
    });
    await onUpdateWellness({
      ...wellness,
      plan: {
        ...activePlan,
        dietMeals: updatedMeals,
      },
      updatedAtIso: new Date().toISOString(),
    });
  };

  const handleShuffleAllMeals = async () => {
    const nextSeed = menuVariationSeed + 1;
    setMenuVariationSeed(nextSeed);
    const rotated = buildPersonalizedPlanOffline(
      person,
      selectedGoals,
      nextSeed + dayRotation,
      cuisinePreference
    );
    await onUpdateWellness({
      ...wellness,
      waterGoalMl: rotated.dailyWaterGoalMl,
      stepGoal: rotated.dailyStepsGoal,
      plan: rotated,
      updatedAtIso: new Date().toISOString(),
    });
  };

  const toggleMealDone = async (slot: string) => {
    const exists = wellness.mealsChecked.includes(slot);
    const nextMeals = exists
      ? wellness.mealsChecked.filter((s) => s !== slot)
      : [...wellness.mealsChecked, slot];
    await onUpdateWellness({
      ...wellness,
      mealsChecked: nextMeals,
      updatedAtIso: new Date().toISOString(),
    });
    if (!exists) {
      const nextOpen = activePlan.dietMeals.findIndex((m) => !nextMeals.includes(m.slot));
      if (nextOpen !== -1) {
        setFocusedMealIdx(nextOpen);
      }
    }
  };

  const toggleWorkoutDone = async () => {
    await onUpdateWellness({
      ...wellness,
      workoutDone: !wellness.workoutDone,
      updatedAtIso: new Date().toISOString(),
    });
  };

  const filteredRemedies = VERIFIED_HOME_REMEDIES.filter((r) =>
    remedyCat === 'ALL' ? true : r.category === remedyCat
  );

  const fmtTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const deltaFromStartKg =
    person.baselineWeightKg && person.weightKg
      ? Math.round((person.weightKg - person.baselineWeightKg) * 10) / 10
      : null;
  const deltaDisplay =
    deltaFromStartKg === null
      ? null
      : unitSystem === 'IMPERIAL'
        ? `${deltaFromStartKg > 0 ? `+${kgToLbs(deltaFromStartKg)}` : `-${kgToLbs(Math.abs(deltaFromStartKg))}`} lbs`
        : `${deltaFromStartKg > 0 ? `+${deltaFromStartKg}` : deltaFromStartKg} kg`;

  return (
    <div dir={isUrdu ? 'rtl' : 'ltr'} className="space-y-5 relative z-10">
      {/* Header + Sub-Tabs + Multi-Goal + Cuisine Picker */}
      <section className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
          <div>
            <h1 className={`font-display text-xl sm:text-2xl font-semibold ${isUrdu ? 'font-urdu urdu-safe' : ''}`}>
              {isUrdu
                ? `${person.name} — غذا، ورزش اور گھریلو علاج`
                : `Diet, Fitness & Remedies — ${person.name}`}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--muted)] mt-1">
              {isUrdu
                ? 'دیسی و انٹرنیشنل کھانے، محفوظ ورزش اور مستند گھریلو ٹوٹکے۔'
                : 'Desi & Western meal swaps, guided movement, and proven remedies tailored to you.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-full bg-[var(--surface-muted)]">
            {(
              [
                ['DIET', isUrdu ? 'غذا پلان' : 'Diet Plan', Utensils],
                ['WORKOUT', isUrdu ? 'ورزش و قدم' : 'Workout', Dumbbell],
                ['REMEDIES', isUrdu ? 'گھریلو علاج' : 'Remedies', Leaf],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSubTab(id)}
                className={`min-h-[40px] px-3.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-all ${
                  subTab === id
                    ? 'azure-pill-active font-semibold'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {label}
              </button>
            ))}
          </div>
        </div>

        {/* Compact Plan Bar + Collapsible Editor Toggle */}
        {subTab !== 'REMEDIES' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-[11px] font-semibold text-[var(--muted)]">
                  {isUrdu ? 'موجودہ پلان:' : 'Plan:'}
                </span>
                {selectedGoals.map((gId) => {
                  const found = GOALS.find((x) => x.id === gId);
                  return (
                    <span
                      key={gId}
                      className="px-2.5 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] font-semibold"
                    >
                      {found ? (isUrdu ? found.ur : found.en) : gId}
                    </span>
                  );
                })}
                <span className="px-2.5 py-1 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--muted)] font-medium">
                  {cuisinePreference === 'DESI'
                    ? isUrdu ? 'صرف دیسی' : 'Desi'
                    : cuisinePreference === 'WESTERN'
                      ? isUrdu ? 'مغربی' : 'Western'
                      : isUrdu ? 'دیسی + مغربی' : 'Desi + Western'}
                </span>
              </div>

              <button
                type="button"
                aria-expanded={editPlanOpen}
                onClick={() => setEditPlanOpen((o) => !o)}
                className="min-h-[38px] px-4 rounded-full ui-btn-secondary text-xs font-semibold inline-flex items-center gap-1.5 tactile-press"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--accent)]" />
                {editPlanOpen
                  ? isUrdu ? 'مینو ایڈیٹر بند کریں' : 'Hide Meal Plan Editor'
                  : isUrdu ? 'مینو پلان تبدیل کریں' : 'Edit Meal Plan'}
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${editPlanOpen ? 'rotate-180' : ''}`} />
              </button>
            </div>

            {editPlanOpen && (
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-4 space-y-3 animate-dropdown-enter">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--muted)]">
                    {isUrdu ? 'صحت کے اہداف (ایک یا زیادہ چنیں):' : 'Active Health Goals (select 1 or more):'}
                  </span>
                  <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[var(--surface)] border border-[var(--border)]">
                    {(
                      [
                        ['BOTH', isUrdu ? 'دونوں' : 'Desi + Western'],
                        ['DESI', isUrdu ? 'صرف دیسی' : 'Desi'],
                        ['WESTERN', isUrdu ? 'مغربی' : 'Western'],
                      ] as const
                    ).map(([cId, cLbl]) => (
                      <button
                        key={cId}
                        type="button"
                        onClick={() => void handleSelectCuisine(cId)}
                        className={`min-h-[34px] px-3 rounded-full text-xs font-medium transition-colors ${
                          cuisinePreference === cId ? 'azure-pill-active font-semibold' : 'text-[var(--muted)]'
                        }`}
                      >
                        {cLbl}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {GOALS.map((g) => {
                    const active = selectedGoals.includes(g.id);
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => void handleToggleGoal(g.id)}
                        className={`min-h-[38px] px-3.5 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                          active ? 'azure-pill-active border-transparent font-semibold' : 'ui-btn-secondary'
                        }`}
                      >
                        {active && <Check className="h-3.5 w-3.5" />}
                        {isUrdu ? g.ur : g.en}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                  {subTab === 'DIET' && (
                    <button
                      type="button"
                      onClick={handleShuffleAllMeals}
                      className="min-h-[40px] px-4 rounded-full ui-btn-secondary text-xs font-medium inline-flex items-center gap-1.5 tactile-press"
                    >
                      <Shuffle className="h-3.5 w-3.5 text-[var(--accent)]" />
                      {isUrdu ? 'نیا مینو' : 'Rotate Menu'}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={generating}
                    onClick={async () => {
                      await handleGeneratePlan(menuVariationSeed);
                      setEditPlanOpen(false);
                    }}
                    className="min-h-[40px] px-5 rounded-full azure-pill-active text-xs font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 whitespace-nowrap tactile-press"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${generating ? 'animate-spin' : ''}`} />
                    {generating
                      ? isUrdu
                        ? 'پلان تیار ہو رہا ہے...'
                        : 'Updating...'
                      : isUrdu
                        ? 'پلان اپڈیٹ کریں'
                        : 'Apply & Update Plan'}
                  </button>
                </div>
              </div>
            )}

            {/* Tailored Clinical Profile Adaptations Strip */}
            {(adaptationBadges.length > 0 || bmiAssessment.bmi !== null) && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-[11px] font-semibold text-[var(--muted)] mr-1">
                  {isUrdu ? 'آپ کی معلومات کے مطابق:' : 'Tailored to you:'}
                </span>
                {bmiAssessment.bmi !== null && (
                  <span className="px-2.5 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] font-medium">
                    BMI {bmiAssessment.bmi} · {isUrdu ? bmiAssessment.label_ur : bmiAssessment.label_en}
                  </span>
                )}
                {adaptationBadges.map((b) => (
                  <span
                    key={b.en}
                    className="px-2.5 py-1 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--ink)] font-medium"
                  >
                    {isUrdu ? b.ur : b.en}
                  </span>
                ))}
              </div>
            )}

            {/* Research-Backed Citation Strip */}
            {(activePlan.evidenceSummary_en || activePlan.evidenceSummary_ur) && (
              <div className="flex items-start gap-2 rounded-xl bg-[var(--surface-muted)]/70 border border-[var(--border)] px-3 py-2 text-[11px] text-[var(--muted)]">
                <BookOpen className="h-3.5 w-3.5 text-[var(--accent)] shrink-0 mt-0.5" />
                <span className={isUrdu ? 'font-urdu urdu-safe text-xs' : ''}>
                  {isUrdu
                    ? activePlan.evidenceSummary_ur ?? activePlan.evidenceSummary_en
                    : activePlan.evidenceSummary_en}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Collapsed-by-default Royal Plum BMI Accordion */}
        <div className="espresso-card rounded-2xl p-4">
          <button
            type="button"
            onClick={() => setOpenAccordion((prev) => (prev === 'BMI' ? null : 'BMI'))}
            aria-expanded={openAccordion === 'BMI'}
            className="w-full flex items-center justify-between gap-3 text-start min-h-[32px]"
          >
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              <span className="font-semibold text-[#D7C8F6] inline-flex items-center gap-1.5">
                <Scale className="h-3.5 w-3.5" />
                {isUrdu ? 'جسمانی وزن کا تناسب' : 'Body-Mass Ratio'}
              </span>
              {bmiAssessment.bmi !== null && (
                <span className="font-mono-tabular font-semibold text-white">
                  BMI {bmiAssessment.bmi} · {isUrdu ? bmiAssessment.label_ur : bmiAssessment.label_en}
                </span>
              )}
              <span className="font-mono-tabular text-[#E3DCF4]">
                {activePlan.dailyWaterGoalMl} ml · {activePlan.dailyStepsGoal.toLocaleString()} steps/day
              </span>
            </div>
            <ChevronDown
              className={`h-4 w-4 text-[#D7C8F6] shrink-0 transition-transform ${
                openAccordion === 'BMI' ? 'rotate-180' : ''
              }`}
            />
          </button>

          {openAccordion === 'BMI' && (
            <div className="pt-3 mt-3 border-t border-white/15 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-3 text-xs font-mono-tabular text-[#E3DCF4]">
                  {bmiAssessment.idealMinKg !== null && bmiAssessment.idealMaxKg !== null && (
                    <span>
                      Ideal: {formatWeightDisplay(bmiAssessment.idealMinKg, unitSystem)}–
                      {formatWeightDisplay(bmiAssessment.idealMaxKg, unitSystem)}
                    </span>
                  )}
                  {deltaDisplay && deltaFromStartKg !== 0 && (
                    <span className="text-[#D7C8F6]">({deltaDisplay} since start)</span>
                  )}
                </div>
                <p className={`text-xs text-white/90 leading-relaxed ${isUrdu ? 'font-urdu urdu-safe text-sm' : ''}`}>
                  {isUrdu ? bmiAssessment.advice_ur : bmiAssessment.advice_en}
                </p>
              </div>
              <div className="inline-flex rounded-full p-0.5 bg-white/10 text-xs shrink-0 self-start">
                <button
                  type="button"
                  onClick={() => setUnitSystem('METRIC')}
                  className={`px-3 py-1 rounded-full ${unitSystem === 'METRIC' ? 'bg-white text-[#2C194D] font-semibold' : 'text-[#E3DCF4]'}`}
                >
                  kg/cm
                </button>
                <button
                  type="button"
                  onClick={() => setUnitSystem('IMPERIAL')}
                  className={`px-3 py-1 rounded-full ${unitSystem === 'IMPERIAL' ? 'bg-white text-[#2C194D] font-semibold' : 'text-[#E3DCF4]'}`}
                >
                  lbs/ft
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* DIET TAB — Sequential One-Meal-at-a-Time Focus Stepper */}
      {subTab === 'DIET' && (() => {
        const meals = activePlan.dietMeals;
        const safeIdx = Math.min(focusedMealIdx, Math.max(0, meals.length - 1));
        const activeMeal = meals[safeIdx];
        const allMealsCompleted = meals.every((m) => wellness.mealsChecked.includes(m.slot));
        const activeMealChecked = activeMeal ? wellness.mealsChecked.includes(activeMeal.slot) : false;

        return (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-8 space-y-4">
              {/* Step Progress Bar + View Toggle */}
              <div className="glass-panel rounded-2xl p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2 px-1">
                  <span className="text-xs font-semibold text-[var(--muted)]">
                    {isUrdu
                      ? `آج کے کھانے (${wellness.mealsChecked.length}/${meals.length} مکمل)`
                      : `Daily Meal Sequence (${wellness.mealsChecked.length}/${meals.length} done)`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowAllMeals((v) => !v)}
                    className="text-xs font-semibold text-[var(--accent)] hover:underline"
                  >
                    {showAllMeals
                      ? isUrdu ? 'ایک وقت کا کھانا دکھائیں' : 'One-meal focus'
                      : isUrdu ? 'تمام 4 کھانے دیکھیں' : 'View all 4 meals'}
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {meals.map((m, idx) => {
                    const done = wellness.mealsChecked.includes(m.slot);
                    const selected = !showAllMeals && idx === safeIdx;
                    return (
                      <button
                        key={m.slot}
                        type="button"
                        onClick={() => {
                          setShowAllMeals(false);
                          setFocusedMealIdx(idx);
                        }}
                        className={`min-h-[42px] px-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 transition-all ${
                          selected
                            ? 'azure-pill-active border-transparent font-semibold'
                            : done
                              ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
                              : 'ui-btn-secondary'
                        }`}
                      >
                        <span
                          className={`w-4 h-4 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${
                            done
                              ? 'bg-[#2C194D] text-white dark:bg-white dark:text-[#22143A]'
                              : 'border border-current/40'
                          }`}
                        >
                          {done ? <Check className="h-2.5 w-2.5" /> : idx + 1}
                        </span>
                        <span className="truncate">{m.slot}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Single Centered Current Meal Focus Card OR Full List */}
              {!showAllMeals ? (
                allMealsCompleted && activeMealChecked ? (
                  <div className="glass-panel rounded-3xl p-6 sm:p-8 text-center space-y-4">
                    <div className="w-12 h-12 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center mx-auto">
                      <Check className="h-6 w-6" />
                    </div>
                    <div className="space-y-1.5">
                      <h3 className={`font-display text-xl sm:text-2xl font-semibold ${isUrdu ? 'font-urdu urdu-safe' : ''}`}>
                        {isUrdu ? 'آج کے تمام 4 کھانے مکمل ہو گئے!' : 'All 4 Meals Completed Today'}
                      </h3>
                      <p className="text-xs sm:text-sm text-[var(--muted)] max-w-md mx-auto">
                        {isUrdu
                          ? 'شاباش! کل کے لیے نیا پلان تیار ہے یا اوپر کسی بھی کھانے پر کلک کر کے تبدیلی دیکھیں۔'
                          : 'Great consistency today. Tap any meal step above to review/untick or switch below to review all 4 slots.'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => setShowAllMeals(true)}
                        className="min-h-[42px] px-5 rounded-full ui-btn-secondary text-xs font-semibold"
                      >
                        {isUrdu ? 'تمام کھانے دیکھیں' : 'Review All 4 Meals'}
                      </button>
                    </div>
                  </div>
                ) : activeMeal ? (
                  <div className="glass-panel rounded-3xl p-6 sm:p-7 flex flex-col items-center text-center space-y-4 min-h-[270px] justify-between">
                    <div className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-soft)] px-3.5 py-1 text-xs font-semibold text-[var(--accent)]">
                      <span>
                        {isUrdu ? `مرحلہ ${safeIdx + 1}/${meals.length}` : `Meal ${safeIdx + 1} of ${meals.length}`}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="uppercase tracking-wider">{activeMeal.slot}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">~{activeMeal.caloriesApprox} kcal</span>
                    </div>

                    <MealClayVisual slot={activeMeal.slot} className="w-24 h-24 mx-auto" />

                    <div className="space-y-2 max-w-lg mx-auto">
                      <h3 className={`font-display text-xl sm:text-2xl font-semibold leading-snug ${isUrdu ? 'font-urdu urdu-safe text-2xl' : ''}`}>
                        {isUrdu ? activeMeal.title_ur : activeMeal.title_en}
                      </h3>
                      <p className={`text-xs sm:text-sm text-[var(--muted)] leading-relaxed ${isUrdu ? 'font-urdu urdu-safe text-base' : ''}`}>
                        {isUrdu ? activeMeal.portions_ur : activeMeal.portions_en}
                      </p>
                    </div>

                    <div className="w-full max-w-md flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 pt-1">
                      {(activeMeal.alternatives?.length ?? 1) > 1 && (
                        <button
                          type="button"
                          onClick={() => handleSwapMealOption(activeMeal.slot)}
                          className="min-h-[44px] px-4 rounded-full ui-btn-secondary text-xs font-medium inline-flex items-center justify-center gap-1.5 tactile-press"
                        >
                          <ArrowLeftRight className="h-3.5 w-3.5 text-[var(--accent)]" />
                          {isUrdu
                            ? `متبادل (${(activeMeal.selectedOptionIndex ?? 0) + 1}/${activeMeal.alternatives?.length ?? 1})`
                            : `Swap Option (${(activeMeal.selectedOptionIndex ?? 0) + 1}/${activeMeal.alternatives?.length ?? 1})`}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleMealDone(activeMeal.slot)}
                        className={`flex-1 min-h-[44px] px-6 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 border tactile-press ${
                          activeMealChecked ? 'azure-pill-active border-transparent' : 'azure-pill-active border-transparent'
                        }`}
                      >
                        <Check className="h-4 w-4" />
                        {activeMealChecked
                          ? isUrdu ? 'کھا لیا گیا (واپس لیں)' : 'Completed · Tap to Undo'
                          : isUrdu ? 'کھا لیا گیا — اگلا کھانا' : 'Mark Eaten & Next'}
                      </button>
                    </div>
                  </div>
                ) : null
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {meals.map((meal) => {
                    const checked = wellness.mealsChecked.includes(meal.slot);
                    const totalOpts = meal.alternatives?.length ?? 1;
                    const currentIdx = (meal.selectedOptionIndex ?? 0) + 1;
                    return (
                      <div
                        key={meal.slot}
                        className={`glass-panel rounded-3xl p-5 flex flex-col justify-between space-y-4 transition-all text-center ${
                          checked ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]/30' : ''
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-center gap-2 text-xs text-[var(--muted)]">
                            <span className="font-semibold uppercase tracking-wider text-[var(--accent)]">
                              {meal.slot}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-tabular">~{meal.caloriesApprox} kcal</span>
                          </div>
                          <h3 className={`font-display text-lg font-semibold ${isUrdu ? 'font-urdu urdu-safe' : ''}`}>
                            {isUrdu ? meal.title_ur : meal.title_en}
                          </h3>
                          <p className={`text-xs text-[var(--muted)] ${isUrdu ? 'font-urdu urdu-safe text-sm' : ''}`}>
                            {isUrdu ? meal.portions_ur : meal.portions_en}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {totalOpts > 1 && (
                            <button
                              type="button"
                              onClick={() => handleSwapMealOption(meal.slot)}
                              className="min-h-[42px] px-3.5 rounded-full ui-btn-secondary text-xs font-medium inline-flex items-center gap-1.5"
                            >
                              <ArrowLeftRight className="h-3.5 w-3.5 text-[var(--accent)]" />
                              {isUrdu ? `تبدیل (${currentIdx}/${totalOpts})` : `Swap (${currentIdx}/${totalOpts})`}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => toggleMealDone(meal.slot)}
                            className={`flex-1 min-h-[42px] px-4 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 border ${
                              checked ? 'azure-pill-active border-transparent' : 'ui-btn-secondary'
                            }`}
                          >
                            <Check className="h-3.5 w-3.5" />
                            {checked ? (isUrdu ? 'کھا لیا گیا' : 'Completed') : isUrdu ? 'مکمل نشان لگائیں' : 'Mark Eaten'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

          <div className="lg:col-span-4 space-y-4">
            <div className="glass-panel rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold flex items-center gap-2">
                  <Droplets className="h-4 w-4 text-[var(--accent)]" />
                  {isUrdu ? 'روزانہ پانی کا ہدف' : 'Daily Water Goal'}
                </span>
                <span className="font-mono-tabular text-xs font-semibold">
                  {wellness.waterMl} / {activePlan.dailyWaterGoalMl} ml
                </span>
              </div>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateWellness({
                      ...wellness,
                      waterMl: wellness.waterMl + 250,
                      updatedAtIso: new Date().toISOString(),
                    })
                  }
                  className="flex-1 min-h-[44px] rounded-full azure-pill-active text-xs font-semibold tactile-press"
                >
                  +250 ml
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateWellness({
                      ...wellness,
                      waterMl: Math.max(0, wellness.waterMl - 250),
                      updatedAtIso: new Date().toISOString(),
                    })
                  }
                  className="min-h-[44px] px-4 rounded-full ui-btn-secondary text-xs font-medium"
                >
                  -250
                </button>
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-5">
              <button
                type="button"
                onClick={() => setOpenAccordion((prev) => (prev === 'SAFEGUARDS' ? null : 'SAFEGUARDS'))}
                aria-expanded={openAccordion === 'SAFEGUARDS'}
                className="w-full flex items-center justify-between gap-2 text-start min-h-[32px]"
              >
                <span className="text-sm font-semibold flex items-center gap-2 text-[#D97706] dark:text-amber-300">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  {isUrdu
                    ? `احتیاطی غذائی ہدایات (${activePlan.avoidNotes_ur.length})`
                    : `Clinical Safeguards (${activePlan.avoidNotes_en.length})`}
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-[var(--muted)] shrink-0 transition-transform ${
                    openAccordion === 'SAFEGUARDS' ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openAccordion === 'SAFEGUARDS' && (
                <ul className="mt-3 pt-3 border-t border-[var(--border)] space-y-2 text-xs text-[var(--muted)]">
                  {(isUrdu ? activePlan.avoidNotes_ur : activePlan.avoidNotes_en).map((n) => (
                    <li key={n} className={isUrdu ? 'font-urdu urdu-safe text-sm' : ''}>
                      • {n}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
        );
      })()}

      {/* WORKOUT TAB */}
      {subTab === 'WORKOUT' && (
        <div className="space-y-4">
          {(person.recentSurgery || person.isMenstruating) && (
            <div className="rounded-2xl border border-[var(--accent)]/35 bg-[var(--accent-soft)] p-4 text-xs font-medium text-[var(--ink)] flex flex-wrap items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-[var(--accent)] shrink-0" />
              <span>
                {person.recentSurgery
                  ? isUrdu
                    ? 'حالیہ آپریشن فعال ہے: صرف ڈاکٹر کی اجازت سے کمرے میں ہلکی چہل قدمی کریں، بھاری وزن ہرگز نہ اٹھائیں۔'
                    : `Post-Op Safety Mode: ${person.surgeryNote || 'Recent surgery active'} — gentle movement only, no heavy lifting or straining stitches.`
                  : isUrdu
                    ? 'ماہواری کے دوران ہلکی چہل قدمی، کمر کی اسٹریچ اور نیم گرم پانی مفید ہیں۔'
                    : 'Period-Comfort Mode: Gentle mobility, warm compresses, and iron-rich meals recommended.'}
              </span>
            </div>
          )}

          {/* Health-Calibrated Strength & Comfort Selector */}
          <div className="glass-panel rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className={`text-sm font-bold text-[var(--ink)] ${isUrdu ? 'font-urdu urdu-safe text-base' : ''}`}>
                  {isUrdu ? 'آج آپ کتنی شدت کی ورزش کرنا چاہتے ہیں؟' : 'How strong do you feel for today’s workout?'}
                </h3>
                <p className="text-[11px] text-[var(--muted)]">
                  {safetyCeiling.capReason_en
                    ? isUrdu
                      ? safetyCeiling.capReason_ur
                      : safetyCeiling.capReason_en
                    : isUrdu
                      ? 'آپ کی عمر، وزن اور صحت کے مطابق ٹائمر اور سیٹس خودکار سیٹ ہوں گے۔'
                      : 'Timers & reps adjust automatically to your profile safety ceiling and comfort choice.'}
                </p>
              </div>
              <span className="text-[11px] font-semibold text-[var(--accent)] whitespace-nowrap shrink-0">
                {isUrdu
                  ? `کل الگ ورزشیں: ${activePlan.workoutRoutine.length}`
                  : `${activePlan.workoutRoutine.length} Individual Exercises`}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'LIGHT', en: 'Feel Light', subEn: 'Shorter & gentle', ur: 'ہلکی ورزش', subUr: 'آرام دہ رفتار', rank: 0 },
                  { id: 'COMFORTABLE', en: 'Comfortable', subEn: 'Balanced pace', ur: 'متوازن', subUr: 'درمیانی رفتار', rank: 1 },
                  { id: 'STRONG', en: 'More Heavy', subEn: 'Longer & stronger', ur: 'تگڑی ورزش', subUr: 'زیادہ وقت و سیٹس', rank: 2 },
                ] as const
              ).map((opt) => {
                const maxRank = safetyCeiling.maxAllowed === 'LIGHT' ? 0 : safetyCeiling.maxAllowed === 'COMFORTABLE' ? 1 : 2;
                const lockedOut = opt.rank > maxRank;
                const active = comfortLevel === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={lockedOut}
                    onClick={() => {
                      setTimerRunning(false);
                      setComfortLevel(opt.id);
                      const cur = activePlan.workoutRoutine[Math.min(activeExerciseIdx, Math.max(0, activePlan.workoutRoutine.length - 1))];
                      if (cur) setTimerSec(scaleExerciseByComfort(cur, opt.id).durationSec);
                    }}
                    className={`min-h-[52px] px-3 py-2 rounded-2xl border text-center transition-all flex flex-col items-center justify-center ${
                      lockedOut
                        ? 'opacity-45 cursor-not-allowed bg-[var(--surface-muted)] border-[var(--border)] text-[var(--muted)]'
                        : active
                          ? 'azure-pill-active border-transparent tactile-press'
                          : 'ui-btn-secondary tactile-press'
                    }`}
                  >
                    <span className={`text-xs font-bold leading-tight ${isUrdu ? 'font-urdu text-sm' : ''}`}>
                      {isUrdu ? opt.ur : opt.en}
                    </span>
                    <span className={`text-[11px] leading-tight mt-0.5 ${active ? 'text-white/85 dark:text-[#22143A]/80' : 'text-[var(--muted)]'}`}>
                      {lockedOut ? (isUrdu ? 'صحت حفاظت' : 'Safety capped') : isUrdu ? opt.subUr : opt.subEn}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-3">
              {activePlan.workoutRoutine.map((ex, i) => {
                const isSelected = i === Math.min(activeExerciseIdx, activePlan.workoutRoutine.length - 1);
                const isCompletedStep = wellness.workoutDone || i < activeExerciseIdx;
                const scaled = getScaledExercise(ex);
                return (
                  <button
                    key={`${ex.name_en}_${i}`}
                    type="button"
                    onClick={() => {
                      setTimerRunning(false);
                      setActiveExerciseIdx(i);
                      setTimerSec(scaled.durationSec);
                    }}
                    className={`w-full text-start glass-panel rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4 transition-all ${
                      isSelected ? 'ring-2 ring-[var(--accent)] border-transparent' : ''
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 text-xs text-[var(--accent)] font-semibold">
                        <span>
                          0{i + 1} · {isUrdu ? scaled.intensityBadge_ur : scaled.intensityBadge_en} · {scaled.scaledDurationOrReps} · {scaled.durationSec}s
                        </span>
                        {isCompletedStep && <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-300" />}
                      </div>
                      <h3 className={`font-display text-base sm:text-lg font-semibold ${isUrdu ? 'font-urdu urdu-safe' : ''}`}>
                        {isUrdu ? ex.name_ur : ex.name_en}
                      </h3>
                      <p className="text-xs text-[var(--muted)]">{ex.tip_en}</p>
                    </div>
                    <ExerciseClayMotion
                      exerciseName={ex.name_en}
                      isActive={isSelected && timerRunning}
                      className="w-16 h-16 shrink-0"
                    />
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-5 space-y-4">
              {(() => {
                const safeExIdx = Math.min(activeExerciseIdx, Math.max(0, activePlan.workoutRoutine.length - 1));
                const currentEx = activePlan.workoutRoutine[safeExIdx];
                const nextEx = activePlan.workoutRoutine[safeExIdx + 1];
                const currentScaled = getScaledExercise(currentEx);
                return (
                  <div className="glass-panel rounded-2xl p-5 space-y-4 text-center">
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--accent)]">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-4 w-4" />
                        {isUrdu ? 'بصری ورزش ویڈیو و ٹائمر' : 'Guided Side-Video Player'}
                      </span>
                      <span className="font-mono-tabular px-2.5 py-0.5 rounded-full bg-[var(--accent-soft)]">
                        {safeExIdx + 1}/{activePlan.workoutRoutine.length}
                      </span>
                    </div>

                    <ExerciseClayMotion
                      exerciseName={currentEx?.name_en ?? 'Walk'}
                      isActive={timerRunning}
                      showCuePill={true}
                      locale={isUrdu ? 'ur' : 'en'}
                      className="w-60 h-48 mx-auto"
                    />

                    <div className="space-y-1.5 px-2 text-start">
                      <div className={`text-sm font-semibold text-center text-[var(--ink)] truncate ${isUrdu ? 'font-urdu urdu-safe text-base' : ''}`}>
                        {currentEx ? (isUrdu ? currentEx.name_ur : currentEx.name_en) : ''}
                      </div>
                      <div className="text-[11px] text-center font-semibold text-[var(--accent)]">
                        {currentScaled.scaledDurationOrReps} ({isUrdu ? currentScaled.intensityBadge_ur : currentScaled.intensityBadge_en})
                      </div>
                      {currentEx && (() => {
                        const demo = resolveExerciseDemoMode(currentEx.name_en);
                        const steps = isUrdu ? demo.steps_ur : demo.steps_en;
                        return (
                          <ol className="rounded-xl bg-[var(--surface-muted)]/75 border border-[var(--border)] px-3 py-2 space-y-1 text-[11px] text-[var(--muted)]">
                            {steps.map((stepTxt, stepI) => (
                              <li key={stepI} className={`flex items-start gap-1.5 ${isUrdu ? 'font-urdu urdu-safe text-xs' : ''}`}>
                                <span className="font-mono-tabular font-bold text-[var(--accent)] shrink-0">
                                  {stepI + 1}.
                                </span>
                                <span>{stepTxt}</span>
                              </li>
                            ))}
                          </ol>
                        );
                      })()}
                      {nextEx && (
                        <div className="text-[11px] text-center text-[var(--muted)] truncate">
                          {isUrdu ? `اگلی ورزش: ${nextEx.name_ur}` : `Next up: ${nextEx.name_en}`}
                        </div>
                      )}
                    </div>

                    <div className="font-metric text-4xl sm:text-5xl text-[var(--ink)]">{fmtTimer(timerSec)}</div>

                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          unlockOfflineAudio();
                          if (timerSec === 0) {
                            setActiveExerciseIdx(0);
                            setTimerSec(getScaledExercise(activePlan.workoutRoutine[0]).durationSec);
                          }
                          setTimerRunning((r) => !r);
                        }}
                        className="min-h-[44px] px-5 rounded-full azure-pill-active text-xs font-semibold inline-flex items-center gap-1.5 tactile-press"
                      >
                        {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                        {timerRunning
                          ? isUrdu ? 'روکیں' : 'Pause'
                          : safeExIdx > 0 || timerSec < currentScaled.durationSec
                            ? isUrdu ? 'جاری رکھیں' : 'Resume'
                            : isUrdu ? 'ورزش شروع کریں' : 'Start Workout'}
                      </button>

                      {nextEx && (
                        <button
                          type="button"
                          onClick={() => {
                            const nextIdx = safeExIdx + 1;
                            setActiveExerciseIdx(nextIdx);
                            setTimerSec(getScaledExercise(activePlan.workoutRoutine[nextIdx]).durationSec);
                          }}
                          className="min-h-[44px] px-4 rounded-full ui-btn-secondary text-xs font-semibold"
                        >
                          {isUrdu ? 'اگلی' : 'Next →'}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setTimerRunning(false);
                          setActiveExerciseIdx(0);
                          setTimerSec(getScaledExercise(activePlan.workoutRoutine[0]).durationSec);
                        }}
                        className="min-h-[44px] px-3.5 rounded-full ui-btn-secondary text-xs font-medium inline-flex items-center gap-1"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={toggleWorkoutDone}
                      className={`w-full min-h-[44px] rounded-full text-xs font-semibold border inline-flex items-center justify-center gap-2 ${
                        wellness.workoutDone
                          ? 'bg-[#2C194D] text-white border-transparent'
                          : 'ui-btn-secondary'
                      }`}
                    >
                      <Check className="h-4 w-4" />
                      {wellness.workoutDone
                        ? isUrdu
                          ? 'آج کی ورزش مکمل ہو گئی!'
                          : 'Workout Completed Today'
                        : isUrdu
                          ? 'آج کی ورزش مکمل کریں'
                          : 'Mark Workout Complete'}
                    </button>
                  </div>
                );
              })()}

              <div className="glass-panel rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between text-sm font-semibold">
                  <span className="flex items-center gap-2">
                    <Footprints className="h-4 w-4 text-[var(--accent)]" />
                    {isUrdu ? 'آج کے قدم' : 'Steps Logged Today'}
                  </span>
                  <span className="font-mono-tabular">
                    {wellness.steps.toLocaleString()} / {activePlan.dailyStepsGoal.toLocaleString()}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[500, 1000, 2500].map((inc) => (
                    <button
                      key={inc}
                      type="button"
                      onClick={() =>
                        onUpdateWellness({
                          ...wellness,
                          steps: wellness.steps + inc,
                          updatedAtIso: new Date().toISOString(),
                        })
                      }
                      className="min-h-[44px] rounded-full ui-btn-secondary text-xs font-semibold tactile-press"
                    >
                      +{inc}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VERIFIED HOME REMEDIES TAB */}
      {subTab === 'REMEDIES' && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['ALL', isUrdu ? `تمام علاج (${VERIFIED_HOME_REMEDIES.length})` : `All (${VERIFIED_HOME_REMEDIES.length})`],
                ['FEVER_THROAT', isUrdu ? 'بخار، کھانسی و گلا' : 'Fever & Throat'],
                ['STOMACH_HYDRATION', isUrdu ? 'معدہ، قبض و او آر ایس' : 'Stomach & ORS'],
                ['HEAT_SKIN', isUrdu ? 'گرمی، جلنا و زخم' : 'Heat & Skin'],
                ['PAIN_RECOVERY', isUrdu ? 'درد، جوڑ اور کمر' : 'Pain, Joints & Back'],
                ['STRESS_SLEEP', isUrdu ? 'نیند و سکون' : 'Sleep & Calm'],
                ['WOMEN_MATERNAL', isUrdu ? 'خواتین اور زچگی' : 'Women & Maternal'],
              ] as const
            ).map(([cat, lbl]) => (
              <button
                key={cat}
                type="button"
                onClick={() => setRemedyCat(cat)}
                className={`min-h-[40px] px-4 rounded-full text-xs font-medium border transition-colors ${
                  remedyCat === cat ? 'azure-pill-active border-transparent font-semibold' : 'ui-btn-secondary'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredRemedies.map((rem) => (
              <article key={rem.id} className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3">
                <h3 className={`font-display text-lg sm:text-xl font-semibold ${isUrdu ? 'font-urdu urdu-safe text-2xl' : ''}`}>
                  {isUrdu ? rem.title_ur : rem.title_en}
                </h3>
                <p className={`text-xs font-semibold text-[var(--accent)] ${isUrdu ? 'font-urdu urdu-safe text-sm' : ''}`}>
                  {isUrdu ? rem.ingredients_ur : rem.ingredients_en}
                </p>
                <ol className="space-y-1.5 text-xs list-decimal list-inside text-[var(--ink)]">
                  {(isUrdu ? rem.steps_ur : rem.steps_en).map((step) => (
                    <li key={step} className={isUrdu ? 'font-urdu urdu-safe text-sm' : ''}>
                      {step}
                    </li>
                  ))}
                </ol>
                <div className="rounded-2xl bg-amber-500/10 border border-amber-500/25 p-3.5 text-xs text-[var(--ink)]">
                  <span className={isUrdu ? 'font-urdu urdu-safe text-sm' : ''}>
                    {isUrdu ? rem.caution_ur : rem.caution_en}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
