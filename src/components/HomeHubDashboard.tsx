import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Bell,
  Building2,
  Check,
  ChevronDown,
  Clock,
  Droplets,
  Dumbbell,
  FileText,
  Footprints,
  Heart,
  Landmark,
  Leaf,
  MapPin,
  Minus,
  Moon,
  PhoneCall,
  Play,
  Plus,
  Scale,
  Sparkles,
  Stethoscope,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { computeBmiAssessment } from '../data/remediesAndPlans';
import { AppLocale } from '../data/trilingual';
import type { StoredEpisode, StoredLabRecord, StoredMedicineAlarm } from '../db/encryptedVault';
import { playClinicalChime, unlockOfflineAudio } from '../engine/audioFeedback';
import { sortFacilities } from '../engine/triageEngine';
import type {
  DailyDoctorCheckIn,
  DailyWellnessLog,
  ExtendedPatientProfile,
  SavedPersonReport,
} from '../types/clinical';
import {
  UnitSystem,
  computeDailyReadinessScore,
  computeSleepDurationHours,
  createStepDetectorState,
  formatTime12h,
  formatWeightDisplay,
  getLocalDateKey,
  kgToLbs,
  lbsToKg,
  processMotionSample,
  safePercent,
  sanitizeSleepHours,
  sleepHoursToQuality,
} from '../utils/healthMath';
import {
  BotanicalBookClay,
  CalmFlameClay,
  MoonPebbleClay,
  StackedStonesClay,
  SunPebbleClay,
} from './FacelessClayArt';
import { OfflineLocationPinMap } from './OfflineLocationPinMap';

interface HomeHubDashboardProps {
  locale: AppLocale;
  activePerson: ExtendedPatientProfile;
  allPeople: ExtendedPatientProfile[];
  wellness: DailyWellnessLog;
  alarms: StoredMedicineAlarm[];
  episodes: StoredEpisode[];
  labs: StoredLabRecord[];
  reports: SavedPersonReport[];
  onUpdateWellness: (next: DailyWellnessLog) => Promise<void>;
  onUpdatePersonWeight?: (weightKg: number) => Promise<void>;
  onEditActivePerson?: () => void;
  onAddPerson?: () => void;
  onMarkReminderDone: (alarm: StoredMedicineAlarm) => Promise<void>;
  onSwitchPerson: (personId: string) => void;
  onNavigate: (tab: 'HOME' | 'CHECKUP' | 'COACH' | 'VITALS' | 'ALARMS' | 'RECORDS' | 'BHU') => void;
  onTriggerSos: (placeIndex?: number) => void;
}

const SLEEP_PRESET_HOURS = [5, 6, 7, 8, 9] as const;
const SLEEP_QUALITY_LABELS: Array<{ score: 1 | 2 | 3 | 4 | 5; en: string; ur: string }> = [
  { score: 1, en: 'Poor', ur: 'ناقص' },
  { score: 2, en: 'Light', ur: 'کچی نیند' },
  { score: 3, en: 'Fair', ur: 'مناسب' },
  { score: 4, en: 'Good', ur: 'اچھی' },
  { score: 5, en: 'Deep', ur: 'گہری نیند' },
];

const DISCOMFORT_CHIPS: Array<{ id: string; en: string; ur: string }> = [
  { id: 'HOUSEWORK_BACK', en: 'Housework Back', ur: 'کمر درد' },
  { id: 'NECK_SHOULDER', en: 'Neck / Shoulders', ur: 'گردن / کندھے' },
  { id: 'COLD_KNEE', en: 'Cold Knee / Joint', ur: 'سردی میں جوڑ' },
  { id: 'WRIST_HAND', en: 'Wrist / Hand', ur: 'کلائی / ہاتھ' },
  { id: 'HEADACHE', en: 'Headache / Migraine', ur: 'سر درد' },
  { id: 'FATIGUE_DIZZY', en: 'Fatigue / Dizzy', ur: 'تھکاوٹ / چکر' },
  { id: 'STOMACH', en: 'Stomach / Acidity', ur: 'معدہ / تیزابیت' },
  { id: 'THROAT_COLD', en: 'Throat / Cold', ur: 'گلا / زکام' },
];

export const HomeHubDashboard: React.FC<HomeHubDashboardProps> = ({
  locale,
  activePerson,
  allPeople,
  wellness,
  alarms,
  episodes,
  labs,
  reports,
  onUpdateWellness,
  onUpdatePersonWeight,
  onEditActivePerson,
  onAddPerson,
  onMarkReminderDone,
  onSwitchPerson,
  onNavigate,
  onTriggerSos,
}) => {
  const isUrdu = locale === 'ur';
  const todayKey = getLocalDateKey();

  const [focusTab, setFocusTab] = useState<'REMINDERS' | 'RECOMMENDED'>('REMINDERS');
  const [bellOpen, setBellOpen] = useState(false);
  const bellContainerRef = useRef<HTMLDivElement | null>(null);
  const [checkInModalOpen, setCheckInModalOpen] = useState(false);
  const [expandedPanel, setExpandedPanel] = useState<'HOSPITALS' | 'FAMILY' | null>(null);

  const [unitSystem, setUnitSystem] = useState<UnitSystem>(activePerson.preferredUnitSystem ?? 'METRIC');
  const [selectedPlaceIdx, setSelectedPlaceIdx] = useState(0);
  const [sectorFilter, setSectorFilter] = useState<'ALL' | 'PUBLIC' | 'PRIVATE'>('ALL');
  const [showPinPickerInHub, setShowPinPickerInHub] = useState(false);
  const [customPinPlace, setCustomPinPlace] = useState<{
    district: string;
    areaLabel: string;
    lat: number;
    lng: number;
  } | null>(null);
  const [checkInSaved, setCheckInSaved] = useState(false);

  useEffect(() => {
    setUnitSystem(activePerson.preferredUnitSystem ?? 'METRIC');
    setSelectedPlaceIdx(0);
    setCustomPinPlace(null);
    setShowPinPickerInHub(false);
    setCheckInSaved(false);
  }, [activePerson.id, activePerson.preferredUnitSystem]);

  useEffect(() => {
    if (!bellOpen && !checkInModalOpen) return;
    const handlePointerDown = (evt: MouseEvent) => {
      if (bellOpen && bellContainerRef.current && !bellContainerRef.current.contains(evt.target as Node)) {
        setBellOpen(false);
      }
    };
    const handleKeyDown = (evt: KeyboardEvent) => {
      if (evt.key === 'Escape') {
        setBellOpen(false);
        setCheckInModalOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [bellOpen, checkInModalOpen]);

  // Filtered motion pedometer
  const needsIosPermission =
    typeof window !== 'undefined' &&
    typeof DeviceMotionEvent !== 'undefined' &&
    typeof (DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> }).requestPermission ===
      'function';

  const [sensorActive, setSensorActive] = useState<boolean>(!needsIosPermission);
  const [sensorSensitivity, setSensorSensitivity] = useState<'NORMAL' | 'SENSITIVE'>('NORMAL');
  const [motionStateLabel, setMotionStateLabel] = useState<'STATIONARY' | 'WALKING'>('STATIONARY');
  const [liveBufferedSteps, setLiveBufferedSteps] = useState(0);

  const pendingStepDeltaRef = useRef(0);
  const flushTimerRef = useRef<number | null>(null);
  const stationaryTimerRef = useRef<number | null>(null);
  const stepDetectorRef = useRef(createStepDetectorState());
  const sensitivityRef = useRef<'NORMAL' | 'SENSITIVE'>(sensorSensitivity);
  const latestWellnessRef = useRef(wellness);
  const updateWellnessRef = useRef(onUpdateWellness);

  useEffect(() => {
    sensitivityRef.current = sensorSensitivity;
  }, [sensorSensitivity]);

  useEffect(() => {
    latestWellnessRef.current = wellness;
  }, [wellness]);

  useEffect(() => {
    updateWellnessRef.current = onUpdateWellness;
  }, [onUpdateWellness]);

  useEffect(() => {
    if (!sensorActive || typeof window === 'undefined' || !('DeviceMotionEvent' in window)) return;

    const flushSteps = () => {
      const delta = pendingStepDeltaRef.current;
      if (delta <= 0) return;
      pendingStepDeltaRef.current = 0;
      setLiveBufferedSteps(0);
      const curr = latestWellnessRef.current;
      void updateWellnessRef.current({
        ...curr,
        steps: curr.steps + delta,
        updatedAtIso: new Date().toISOString(),
      });
    };

    const onMotion = (e: DeviceMotionEvent) => {
      const acc = e.accelerationIncludingGravity;
      if (!acc) return;
      const now = Date.now();
      const { stepDetected } = processMotionSample(
        stepDetectorRef.current,
        acc.x ?? 0,
        acc.y ?? 0,
        acc.z ?? 0,
        now,
        sensitivityRef.current
      );

      if (stepDetected) {
        pendingStepDeltaRef.current += 1;
        setLiveBufferedSteps(pendingStepDeltaRef.current);
        setMotionStateLabel('WALKING');

        if (stationaryTimerRef.current) window.clearTimeout(stationaryTimerRef.current);
        stationaryTimerRef.current = window.setTimeout(() => setMotionStateLabel('STATIONARY'), 2600);

        if (flushTimerRef.current) window.clearTimeout(flushTimerRef.current);
        flushTimerRef.current = window.setTimeout(flushSteps, 1500);
      }
    };

    window.addEventListener('devicemotion', onMotion);
    return () => {
      window.removeEventListener('devicemotion', onMotion);
      if (flushTimerRef.current) window.clearTimeout(flushTimerRef.current);
      if (stationaryTimerRef.current) window.clearTimeout(stationaryTimerRef.current);
      flushSteps();
    };
  }, [sensorActive]);

  const handleEnableIosMotion = async () => {
    try {
      const fn = (DeviceMotionEvent as unknown as { requestPermission?: () => Promise<'granted' | 'denied'> })
        .requestPermission;
      if (fn) {
        const res = await fn();
        if (res === 'granted') setSensorActive(true);
      }
    } catch {
      // manual +500 fallback remains active
    }
  };

  // Safe sleep hours & Bedtime/Wake-time calculator
  const sanitizedWellnessSleep = sanitizeSleepHours(wellness.sleepHours);
  const [sleepDraft, setSleepDraft] = useState<string>(String(sanitizedWellnessSleep));
  const [showSleepEditor, setShowSleepEditor] = useState(false);
  const [bedTime24, setBedTime24] = useState<string>(wellness.dailyCheckIn?.bedTime24 ?? '23:30');
  const [wakeTime24, setWakeTime24] = useState<string>(wellness.dailyCheckIn?.wakeTime24 ?? '06:30');

  useEffect(() => {
    setSleepDraft(String(sanitizeSleepHours(wellness.sleepHours)));
  }, [wellness.sleepHours, activePerson.id]);

  const [checkInSleepHours, setCheckInSleepHours] = useState<number>(
    sanitizeSleepHours(wellness.dailyCheckIn?.sleepHours ?? sanitizedWellnessSleep)
  );
  const [sleepQuality, setSleepQuality] = useState<1 | 2 | 3 | 4 | 5>(
    wellness.dailyCheckIn?.sleepQuality ?? sleepHoursToQuality(sanitizedWellnessSleep)
  );

  const commitSleepHours = (nextHours: number) => {
    const clean = sanitizeSleepHours(nextHours);
    setSleepDraft(String(clean));
    setCheckInSleepHours(clean);
    void onUpdateWellness({
      ...wellness,
      sleepHours: clean,
      updatedAtIso: new Date().toISOString(),
    });
  };

  // Daily Doctor Check-In state
  const existingCheckIn = wellness.dailyCheckIn;
  const [feelingWeightChange, setFeelingWeightChange] = useState<'LOSING' | 'SAME' | 'GAINING'>(
    existingCheckIn?.weightFeeling ?? 'SAME'
  );

  const initialMetricWeight = existingCheckIn?.currentWeightKg ?? activePerson.weightKg;
  const [todayWeightInput, setTodayWeightInput] = useState<string>(
    initialMetricWeight
      ? String(unitSystem === 'IMPERIAL' ? kgToLbs(initialMetricWeight) : Math.round(initialMetricWeight * 10) / 10)
      : ''
  );

  useEffect(() => {
    const baseVal = wellness.dailyCheckIn?.currentWeightKg ?? activePerson.weightKg;
    if (baseVal) {
      setTodayWeightInput(
        String(unitSystem === 'IMPERIAL' ? kgToLbs(baseVal) : Math.round(baseVal * 10) / 10)
      );
    } else {
      setTodayWeightInput('');
    }
  }, [activePerson.id, activePerson.weightKg, unitSystem, wellness.dailyCheckIn?.currentWeightKg]);

  const [energyLevel, setEnergyLevel] = useState<'LOW' | 'STEADY' | 'STRONG'>(
    existingCheckIn?.energyLevel ?? 'STEADY'
  );
  const [painLevel, setPainLevel] = useState<'NONE' | 'MILD' | 'MODERATE' | 'SEVERE'>(
    existingCheckIn?.painLevel ?? 'NONE'
  );
  const [checkInMenstruating, setCheckInMenstruating] = useState<boolean>(
    existingCheckIn?.isMenstruating ?? Boolean(activePerson.isMenstruating)
  );
  const [postOpConcern, setPostOpConcern] = useState<boolean>(Boolean(existingCheckIn?.postOpConcern));
  const [discomfortIds, setDiscomfortIds] = useState<string[]>(existingCheckIn?.discomfortIds ?? []);
  const [newSymptomsNote, setNewSymptomsNote] = useState<string>(existingCheckIn?.symptomsNote ?? '');

  useEffect(() => {
    const ci = wellness.dailyCheckIn;
    const cleanSleep = sanitizeSleepHours(ci?.sleepHours ?? wellness.sleepHours);
    setFeelingWeightChange(ci?.weightFeeling ?? 'SAME');
    setEnergyLevel(ci?.energyLevel ?? 'STEADY');
    setPainLevel(ci?.painLevel ?? 'NONE');
    setCheckInMenstruating(ci?.isMenstruating ?? Boolean(activePerson.isMenstruating));
    setPostOpConcern(Boolean(ci?.postOpConcern));
    setDiscomfortIds(ci?.discomfortIds ?? []);
    setNewSymptomsNote(ci?.symptomsNote ?? '');
    setBedTime24(ci?.bedTime24 ?? '23:30');
    setWakeTime24(ci?.wakeTime24 ?? '06:30');
    setCheckInSleepHours(cleanSleep);
    setSleepQuality(ci?.sleepQuality ?? sleepHoursToQuality(cleanSleep));
  }, [activePerson.id, activePerson.isMenstruating, wellness.id]);

  // Offline Saved Places + Interactive Pin Coordinates
  const places = activePerson.frequentPlaces ?? [];
  const activePlace = places[selectedPlaceIdx] ?? places[0];

  const effectiveDistrict = customPinPlace?.district ?? activePlace?.district;
  const effectiveCoords = useMemo(() => {
    if (customPinPlace) return { lat: customPinPlace.lat, lng: customPinPlace.lng };
    if (activePlace && typeof activePlace.lat === 'number' && typeof activePlace.lng === 'number') {
      return { lat: activePlace.lat, lng: activePlace.lng };
    }
    return undefined;
  }, [customPinPlace, activePlace]);

  const offlineFacilities = useMemo(() => {
    if (!effectiveDistrict && !effectiveCoords) return [];
    return sortFacilities(
      'RED',
      activePerson.ageMonths <= 60,
      effectiveCoords,
      effectiveDistrict,
      sectorFilter
    ).facilities.slice(0, 3);
  }, [effectiveDistrict, effectiveCoords, activePerson.ageMonths, sectorFilter]);

  const personAlarms = alarms.filter((a) => a.patientId === activePerson.id && a.enabled);
  const dueReminders = personAlarms.filter((a) => !a.adherenceDates.includes(todayKey));

  const mealTargetCount = wellness.plan?.dietMeals.length ?? 4;
  const checkInDoneToday = existingCheckIn?.answeredDateKey === todayKey;
  const totalDisplaySteps = wellness.steps + liveBufferedSteps;
  const readiness = computeDailyReadinessScore({
    waterMl: wellness.waterMl,
    waterGoalMl: wellness.waterGoalMl,
    steps: totalDisplaySteps,
    stepGoal: wellness.stepGoal,
    sleepHours: sanitizedWellnessSleep,
    activeAlarmsCount: personAlarms.length,
    dueAlarmsCount: dueReminders.length,
    mealsCheckedCount: wellness.mealsChecked.length,
    mealsTotalCount: mealTargetCount,
    workoutDone: wellness.workoutDone,
    checkInDone: checkInDoneToday,
  });

  const bmiAssessment = useMemo(
    () => computeBmiAssessment(activePerson.weightKg, activePerson.heightCm, activePerson.ageMonths),
    [activePerson.weightKg, activePerson.heightCm, activePerson.ageMonths]
  );

  const baselineWeightKg = activePerson.baselineWeightKg ?? activePerson.weightKg;
  const parsedInputNum = todayWeightInput ? Number(todayWeightInput) : undefined;
  const liveWeightKg =
    parsedInputNum && Number.isFinite(parsedInputNum) && parsedInputNum > 0
      ? unitSystem === 'IMPERIAL'
        ? lbsToKg(parsedInputNum)
        : parsedInputNum
      : undefined;
  const weightDeltaKg =
    baselineWeightKg && liveWeightKg ? Math.round((liveWeightKg - baselineWeightKg) * 10) / 10 : null;
  const weightDeltaDisplay =
    weightDeltaKg === null
      ? null
      : unitSystem === 'IMPERIAL'
        ? `${weightDeltaKg > 0 ? `+${kgToLbs(weightDeltaKg)}` : weightDeltaKg < 0 ? `-${kgToLbs(Math.abs(weightDeltaKg))}` : '0'} lbs`
        : `${weightDeltaKg > 0 ? `+${weightDeltaKg}` : weightDeltaKg} kg`;

  const addWater = (deltaMl: number) => {
    void onUpdateWellness({
      ...wellness,
      waterMl: Math.max(0, wellness.waterMl + deltaMl),
      updatedAtIso: new Date().toISOString(),
    });
  };

  const addSteps = (delta: number) => {
    void onUpdateWellness({
      ...wellness,
      steps: Math.max(0, wellness.steps + delta),
      updatedAtIso: new Date().toISOString(),
    });
  };

  const handleApplyBedWakeTimes = () => {
    const computedHrs = computeSleepDurationHours(bedTime24, wakeTime24);
    commitSleepHours(computedHrs);
    setSleepQuality(sleepHoursToQuality(computedHrs));
    setShowSleepEditor(false);
  };

  const handleSaveDoctorCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    unlockOfflineAudio();
    playClinicalChime('tap');
    const measuredKg = liveWeightKg ? Math.max(1, Math.min(250, Math.round(liveWeightKg * 100) / 100)) : undefined;
    const computedDelta =
      baselineWeightKg && measuredKg ? Math.round((measuredKg - baselineWeightKg) * 10) / 10 : undefined;
    const finalSleep = sanitizeSleepHours(checkInSleepHours);
    const selectedChipLabels = DISCOMFORT_CHIPS.filter((c) => discomfortIds.includes(c.id)).map((c) => c.en);
    const mergedSymptomsNote = [
      ...selectedChipLabels,
      ...(newSymptomsNote.trim() ? [newSymptomsNote.trim()] : []),
    ]
      .filter((v, idx, arr) => arr.indexOf(v) === idx)
      .join(', ');

    const payload: DailyDoctorCheckIn = {
      answeredDateKey: todayKey,
      weightFeeling: feelingWeightChange,
      currentWeightKg: measuredKg,
      weightDeltaKg: computedDelta,
      sleepHours: finalSleep,
      bedTime24,
      wakeTime24,
      sleepQuality,
      energyLevel,
      painLevel,
      isMenstruating: activePerson.sex === 'F' ? checkInMenstruating : undefined,
      postOpConcern: activePerson.recentSurgery ? postOpConcern : undefined,
      discomfortIds: discomfortIds.length > 0 ? discomfortIds : undefined,
      symptomsNote: mergedSymptomsNote || undefined,
      answeredAtIso: new Date().toISOString(),
    };
    await onUpdateWellness({
      ...wellness,
      sleepHours: finalSleep,
      dailyCheckIn: payload,
      updatedAtIso: new Date().toISOString(),
    });
    if (measuredKg && onUpdatePersonWeight) {
      await onUpdatePersonWeight(measuredKg);
    }
    setCheckInSaved(true);
  };

  const latestEp = episodes.find((e) => e.patientId === activePerson.id);
  const latestLab = labs.find((l) => l.patientId === activePerson.id);
  const displayPulse = wellness.restingHr ?? latestEp?.heartRate ?? '--';
  const displaySugar = wellness.lastSugarMgDl ?? latestLab?.fastingGlucose ?? '--';

  const sleepWholeHrs = Math.floor(sanitizedWellnessSleep);
  const sleepMins = Math.round((sanitizedWellnessSleep - sleepWholeHrs) * 60);
  const sleepFormatted = `${sleepWholeHrs}h ${sleepMins > 0 ? `${sleepMins}m` : '00m'}`;

  const sleepGoalMet = sanitizedWellnessSleep >= 6;
  const totalGoals = mealTargetCount + 5;
  const completedGoals =
    Math.min(mealTargetCount, wellness.mealsChecked.length) +
    (wellness.workoutDone ? 1 : 0) +
    (wellness.waterMl >= wellness.waterGoalMl ? 1 : 0) +
    (totalDisplaySteps >= wellness.stepGoal ? 1 : 0) +
    (sleepGoalMet ? 1 : 0) +
    (checkInDoneToday ? 1 : 0);

  const ringRadius = 29;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const stepPct = readiness.stepsPct;
  const strokeDashoffset = ringCircumference - (stepPct / 100) * ringCircumference;

  const initials =
    activePerson.name
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('') || 'TB';

  const nextDue = dueReminders[0];

  return (
    <div dir={isUrdu ? 'rtl' : 'ltr'} className="max-w-6xl mx-auto relative z-10 space-y-3">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
        {/* LEFT COLUMN (Rich Plum Top Hero + Compact Bento Core) */}
        <div className="lg:col-span-7 space-y-3">
          {/* 1. Compact Deep Plum Top Welcome Hero Card (Instant Rich Identity + Member Switcher + Readiness + 3D Clay Pose) */}
          <section className="plum-hero-card rounded-3xl p-4 sm:p-5 space-y-3">
            {/* Top Member Row & Bell */}
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={onEditActivePerson}
                  aria-label="Edit active member profile"
                  className="w-10 h-10 rounded-full bg-white/15 border border-white/25 flex items-center justify-center font-display text-xs font-semibold text-white shrink-0 tactile-press"
                >
                  {initials}
                </button>
                <div className="min-w-0 leading-tight">
                  <p className={`text-[11px] text-[#D7C8F6] ${isUrdu ? 'font-urdu urdu-safe text-xs' : ''}`}>
                    {isUrdu ? 'خوش آمدید' : 'Welcome Back'}
                  </p>
                  <div className="flex flex-wrap items-baseline gap-2">
                    <h1 className="font-display text-base sm:text-lg font-semibold text-white truncate">
                      {activePerson.name}
                    </h1>
                    {bmiAssessment.bmi !== null && (
                      <span className="text-[11px] font-mono-tabular text-[#E3DCF4]/90">
                        BMI {bmiAssessment.bmi}
                        {activePerson.weightKg ? ` · ${formatWeightDisplay(activePerson.weightKg, unitSystem)}` : ''}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div ref={bellContainerRef} className="relative flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setBellOpen((b) => !b)}
                  aria-label={isUrdu ? 'الارم اور یاددہانیاں' : 'View due reminders'}
                  aria-expanded={bellOpen}
                  className="w-10 h-10 rounded-full bg-white/15 border border-white/20 hover:bg-white/25 flex items-center justify-center relative tactile-press text-white"
                >
                  <Bell className="h-4 w-4" />
                  {dueReminders.length > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D92D45] text-white font-mono-tabular text-[11px] font-semibold flex items-center justify-center">
                      {dueReminders.length}
                    </span>
                  )}
                </button>

                {bellOpen && (
                  <div className="absolute right-0 top-12 z-40 w-72 max-h-[70vh] overflow-y-auto overscroll-contain rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] p-4 shadow-2xl space-y-2.5 animate-dropdown-enter">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold">{isUrdu ? 'آج کی یاددہانیاں' : 'Today’s Reminders'}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setBellOpen(false);
                          onNavigate('ALARMS');
                        }}
                        className="text-xs font-medium text-[var(--accent)] hover:underline"
                      >
                        {isUrdu ? 'تمام دیکھیں' : 'Manage All'}
                      </button>
                    </div>
                    {dueReminders.length === 0 ? (
                      <p className="text-xs text-[var(--muted)]">
                        {personAlarms.length === 0
                          ? isUrdu
                            ? 'ابھی کوئی الارم سیٹ نہیں ہے۔'
                            : 'No medicine or checkup alarms set.'
                          : isUrdu
                            ? 'آج کے تمام الارم مکمل ہو چکے ہیں۔'
                            : 'All scheduled reminders cleared today.'}
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {dueReminders.slice(0, 6).map((rem) => (
                          <div
                            key={rem.id}
                            className="rounded-xl bg-[var(--surface-muted)] px-3 py-2 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-medium truncate">{rem.medicineLabel}</div>
                              <div className="text-xs font-mono-tabular text-[var(--muted)]">
                                {formatTime12h(rem.time24h)}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => void onMarkReminderDone(rem)}
                              className="min-h-[30px] px-3 rounded-full azure-pill-active text-xs font-semibold shrink-0"
                            >
                              {isUrdu ? 'مکمل' : 'Done'}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Smooth 1-Tap Family Switcher Pill Bar */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
              {allPeople.map((p) => {
                const selected = p.id === activePerson.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSwitchPerson(p.id)}
                    className={`min-h-[32px] px-3 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all tactile-press ${
                      selected
                        ? 'bg-white text-[#22143A] shadow-sm'
                        : 'bg-white/12 text-[#E3DCF4] hover:bg-white/22'
                    }`}
                  >
                    {p.name}
                  </button>
                );
              })}
              {onAddPerson && (
                <button
                  type="button"
                  onClick={onAddPerson}
                  className="min-h-[32px] px-3 rounded-full border border-white/25 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 tactile-press"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>{isUrdu ? 'نیا فرد' : 'Add Member'}</span>
                </button>
              )}
            </div>

            {/* Hero Today's Health Progress % (Clean Image-Free Focal Panel) */}
            <div className="space-y-3 pt-2.5 border-t border-white/15">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className={`text-[11px] font-semibold uppercase tracking-wider text-[#D7C8F6] ${isUrdu ? 'font-urdu urdu-safe text-xs tracking-normal' : ''}`}>
                    {isUrdu ? 'آج کی صحت کی پیش رفت' : "Today's Health Progress"}
                  </p>
                  <div className="flex flex-wrap items-baseline gap-2.5 mt-1">
                    <span className="font-metric text-4xl sm:text-5xl leading-none text-white">
                      {readiness.score}
                      <span className="text-lg text-[#D7C8F6] ml-0.5">%</span>
                    </span>
                    <span className="text-xs text-[#E3DCF4]">
                      {completedGoals}/{totalGoals} {isUrdu ? 'اہداف مکمل' : 'goals completed'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('CHECKUP')}
                    className="min-h-[38px] px-4 rounded-full bg-white text-[#22143A] text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm tactile-press"
                  >
                    <Stethoscope className="h-3.5 w-3.5" />
                    {isUrdu ? 'علامات چیک کریں' : 'Check Symptoms'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('COACH')}
                    className="min-h-[38px] px-3.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 tactile-press"
                  >
                    <Dumbbell className="h-3.5 w-3.5" />
                    {isUrdu ? 'غذا و ورزش' : 'Meals & Exercise'}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="h-2 rounded-full bg-white/15 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#D7C8F6] to-white transition-all duration-500"
                    style={{ width: `${Math.max(4, Math.min(100, readiness.score))}%` }}
                  />
                </div>
                <div className="grid grid-cols-4 gap-1.5 text-[11px] font-medium text-[#E3DCF4]/90">
                  <div className="truncate">{isUrdu ? 'قدم' : 'Steps'}: {stepPct}%</div>
                  <div className="truncate">{isUrdu ? 'پانی' : 'Water'}: {readiness.hydrationPct}%</div>
                  <div className="truncate">{isUrdu ? 'غذا' : 'Meals'}: {readiness.mealsPct}%</div>
                  <div className="truncate text-right">{isUrdu ? 'ورزش' : 'Workout'}: {readiness.workoutPct}%</div>
                </div>
              </div>
            </div>
          </section>

          {/* 2. SIMULTANEOUS SIDE-BY-SIDE COMPACT PAIR: Daily Steps (Left) + Hydration (Right) */}
          <div className="grid grid-cols-2 gap-3 items-stretch">
            {/* Compact Card A: Daily Steps */}
            <section className="glass-panel rounded-2xl p-3 sm:p-3.5 flex flex-col items-center justify-between text-center gap-2 h-full">
              <div className="w-full flex items-center justify-center gap-1.5">
                <Footprints className="h-3.5 w-3.5 text-[var(--accent)] shrink-0" />
                <span className="text-xs sm:text-sm font-semibold truncate">{isUrdu ? 'روزانہ قدم' : 'Daily Steps'}</span>
              </div>

              <div className="flex items-center justify-center gap-2.5">
                <div className="relative w-[54px] h-[54px] flex items-center justify-center shrink-0">
                  <svg className="w-[54px] h-[54px] -rotate-90" viewBox="0 0 72 72" aria-hidden="true">
                    <defs>
                      <linearGradient id="tibbStepArcGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#C5B3EB" />
                        <stop offset="100%" stopColor="#6F4DB8" />
                      </linearGradient>
                    </defs>
                    <circle
                      cx="36"
                      cy="36"
                      r={ringRadius}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="6"
                      className="text-[var(--surface-muted)]"
                    />
                    <circle
                      cx="36"
                      cy="36"
                      r={ringRadius}
                      fill="none"
                      stroke="url(#tibbStepArcGrad)"
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={strokeDashoffset}
                      className="transition-all duration-500"
                    />
                  </svg>
                  <span className="absolute font-metric text-xs text-[var(--ink)]">{stepPct}%</span>
                </div>

                <div className="text-left min-w-0">
                  <div className="font-metric text-sm sm:text-base text-[var(--ink)] leading-tight">
                    {totalDisplaySteps.toLocaleString()}
                  </div>
                  <div className="text-[11px] font-mono-tabular text-[var(--muted)]">
                    / {wellness.stepGoal >= 1000 ? `${(wellness.stepGoal / 1000).toFixed(1)}k` : wellness.stepGoal}
                  </div>
                </div>
              </div>

              <div className="w-full flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => addSteps(500)}
                  className="flex-1 min-h-[36px] rounded-full azure-pill-active text-xs font-semibold tactile-press"
                >
                  +500
                </button>
                <button
                  type="button"
                  onClick={() =>
                    sensorActive
                      ? setSensorSensitivity((s) => (s === 'NORMAL' ? 'SENSITIVE' : 'NORMAL'))
                      : void handleEnableIosMotion()
                  }
                  title={sensorActive ? 'Toggle motion mode' : 'Enable step sensor'}
                  className="min-h-[36px] px-2.5 rounded-full ui-btn-secondary text-[11px] font-medium truncate max-w-[78px]"
                >
                  {sensorActive
                    ? motionStateLabel === 'WALKING'
                      ? isUrdu ? 'چل رہے' : 'Walk'
                      : sensorSensitivity === 'NORMAL' ? 'Auto' : 'Pocket'
                    : isUrdu ? 'سینسر' : 'Sensor'}
                </button>
              </div>
            </section>

            {/* Compact Card B: Hydration */}
            <section className="glass-panel rounded-2xl p-3 sm:p-3.5 flex flex-col justify-between gap-2 h-full">
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold min-w-0">
                  <Droplets className="h-3.5 w-3.5 text-[var(--accent)] shrink-0" />
                  <span className="truncate">{isUrdu ? 'پانی کی مقدار' : 'Hydration'}</span>
                </div>
                <span className="font-metric text-xs text-[var(--accent)] shrink-0">
                  {safePercent(wellness.waterMl, wellness.waterGoalMl)}%
                </span>
              </div>

              <div className="space-y-1.5 my-auto">
                <div className="font-metric text-sm sm:text-base text-[var(--ink)] text-center">
                  {wellness.waterMl.toLocaleString()}{' '}
                  <span className="text-[11px] font-normal text-[var(--muted)]">
                    / {wellness.waterGoalMl.toLocaleString()} ml
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-[var(--surface-muted)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${safePercent(wellness.waterMl, wellness.waterGoalMl)}%`,
                      background: 'linear-gradient(90deg, #C5B3EB 0%, #6F4DB8 100%)',
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => addWater(250)}
                  className="min-h-[36px] rounded-full azure-pill-active text-xs font-semibold tactile-press"
                >
                  +250ml
                </button>
                <button
                  type="button"
                  onClick={() => addWater(500)}
                  className="min-h-[36px] rounded-full ui-btn-secondary text-xs font-medium tactile-press"
                >
                  +500ml
                </button>
              </div>
            </section>
          </div>

          {/* 3. CONVERSATIONAL DAILY CHECK-IN CARD DIRECTLY UNDER STEPS & HYDRATION */}
          <section className="thought-glow-card relative overflow-hidden rounded-2xl p-4 flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1">
              <p className={`text-sm sm:text-base font-semibold leading-snug ${isUrdu ? 'font-urdu urdu-safe text-base' : ''}`}>
                {isUrdu
                  ? 'آج طبیعت کیسی ہے؟ کوئی تکلیف یا کمزوری؟'
                  : 'How are you feeling today? Anything feeling off?'}
              </p>
              <p className={`text-xs opacity-85 truncate ${isUrdu ? 'font-urdu urdu-safe text-sm' : ''}`}>
                {checkInDoneToday
                  ? isUrdu
                    ? `آج کا اندراج: ${existingCheckIn.sleepHours} گھنٹے نیند · ${existingCheckIn.energyLevel ?? 'STEADY'}`
                    : `Logged today: ${existingCheckIn.sleepHours}h sleep · ${(existingCheckIn.energyLevel ?? 'STEADY').toLowerCase()} energy`
                  : isUrdu
                    ? 'نیند، وزن اور علامات صرف 15 سیکنڈ میں درج کریں'
                    : 'Log sleep, weight & body comfort in 15 seconds'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('CHECKUP')}
                aria-label="Open Symptom Triage"
                className="min-h-[38px] px-3.5 rounded-full border border-current/25 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/10 tactile-press hidden sm:inline-flex items-center gap-1"
              >
                <Stethoscope className="h-3.5 w-3.5" />
                {isUrdu ? 'معائنہ' : 'Triage'}
              </button>
              <button
                id="daily-checkin-trigger"
                type="button"
                onClick={() => setCheckInModalOpen(true)}
                className="min-h-[40px] px-4 rounded-full bg-[#2C194D] text-white dark:bg-white dark:text-[#22143A] text-xs font-semibold inline-flex items-center gap-1.5 tactile-press shrink-0"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {checkInDoneToday ? (isUrdu ? 'اپڈیٹ' : 'Update') : isUrdu ? 'چیک اِن' : 'Check In'}
              </button>
            </div>
          </section>

          {/* 4. COMPACT GOALS + DAILY WELLNESS ROW */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Daily Goals */}
            <section className="glass-panel rounded-2xl p-3.5 flex flex-col justify-between gap-2.5 h-full">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-sm font-semibold">
                  <Leaf className="h-4 w-4 text-[var(--accent)] shrink-0" aria-hidden="true" />
                  <span>{isUrdu ? 'صحت کے اہداف' : 'Daily Goals'}</span>
                </div>
                <span className="font-metric text-sm text-[var(--ink)]">
                  {completedGoals}/{totalGoals}
                </span>
              </div>

              <div className="w-full h-2 rounded-full bg-[var(--surface-muted)] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${safePercent(completedGoals, totalGoals)}%`,
                    background: 'linear-gradient(90deg, #C5B3EB 0%, #6F4DB8 100%)',
                  }}
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-[var(--muted)] truncate">
                  {isUrdu ? 'غذا، ورزش، نیند اور چیک اِن' : 'Meals, exercise, hydration & check-in'}
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('COACH')}
                  className="min-h-[34px] px-3.5 rounded-full azure-pill-active text-xs font-semibold shrink-0 tactile-press"
                >
                  {isUrdu ? 'کھولیں' : 'Open Goals'}
                </button>
              </div>
            </section>

            {/* Daily Wellness (Heart · Sugar · Sleep) */}
            <section className="glass-panel rounded-2xl p-3.5 flex flex-col justify-between gap-2 h-full">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold truncate">
                  {isUrdu ? 'روزانہ صحت' : 'Daily Wellness'}
                </span>
                <button
                  type="button"
                  onClick={() => setShowSleepEditor((s) => !s)}
                  aria-expanded={showSleepEditor}
                  className="min-h-[30px] px-2.5 rounded-full ui-btn-secondary text-xs font-medium inline-flex items-center gap-1 shrink-0"
                >
                  <Clock className="h-3 w-3 text-[var(--accent)]" />
                  {isUrdu ? 'نیند' : 'Sleep'}
                  <ChevronDown className={`h-3 w-3 transition-transform ${showSleepEditor ? 'rotate-180' : ''}`} />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-center">
                <button
                  type="button"
                  onClick={() => onNavigate('VITALS')}
                  className="flex flex-col items-center gap-0.5 py-1 rounded-xl hover:bg-[var(--surface-muted)]/60 transition-colors"
                >
                  <span className="text-[11px] text-[var(--muted)] flex items-center gap-1">
                    <Heart className="h-3 w-3 text-[var(--accent)]" /> {isUrdu ? 'دل' : 'Heart'}
                  </span>
                  <span className="font-metric text-sm text-[var(--ink)]">{displayPulse}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('VITALS')}
                  className="flex flex-col items-center gap-0.5 py-1 rounded-xl hover:bg-[var(--surface-muted)]/60 transition-colors"
                >
                  <span className="text-[11px] text-[var(--muted)] flex items-center gap-1">
                    <Droplets className="h-3 w-3 text-[var(--accent)]" /> {isUrdu ? 'شوگر' : 'Sugar'}
                  </span>
                  <span className="font-metric text-sm text-[var(--ink)]">{displaySugar}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowSleepEditor((s) => !s)}
                  className="flex flex-col items-center gap-0.5 py-1 rounded-xl hover:bg-[var(--surface-muted)]/60 transition-colors"
                >
                  <span className="text-[11px] text-[var(--muted)] flex items-center gap-1">
                    <Moon className="h-3 w-3 text-[var(--accent)]" /> {isUrdu ? 'نیند' : 'Sleep'}
                  </span>
                  <span className="font-metric text-sm text-[var(--ink)] whitespace-nowrap">{sleepFormatted}</span>
                </button>
              </div>

              {showSleepEditor && (
                <div className="pt-2 border-t border-[var(--border)] space-y-2 text-xs animate-dropdown-enter">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      aria-label="Decrease sleep 0.5h"
                      onClick={() => commitSleepHours(sanitizedWellnessSleep - 0.5)}
                      className="h-8 w-8 rounded-full ui-btn-secondary flex items-center justify-center"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <input
                      type="text"
                      inputMode="decimal"
                      aria-label="Sleep hours"
                      value={sleepDraft}
                      onChange={(e) => {
                        const raw = e.target.value;
                        if (/^\d{0,2}(\.\d?)?$/.test(raw)) setSleepDraft(raw);
                      }}
                      onBlur={() => {
                        const val = Number(sleepDraft);
                        if (sleepDraft === '' || !Number.isFinite(val)) {
                          setSleepDraft(String(sanitizedWellnessSleep));
                        } else {
                          commitSleepHours(val);
                        }
                      }}
                      className="w-12 text-center bg-transparent border-b border-[var(--border)] font-mono-tabular text-sm"
                    />
                    <button
                      type="button"
                      aria-label="Increase sleep 0.5h"
                      onClick={() => commitSleepHours(sanitizedWellnessSleep + 0.5)}
                      className="h-8 w-8 rounded-full ui-btn-secondary flex items-center justify-center"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <input
                      type="time"
                      aria-label="Bedtime"
                      value={bedTime24}
                      onChange={(e) => setBedTime24(e.target.value)}
                      className="flex-1 min-w-0 min-h-[34px] ui-input px-2 font-mono-tabular text-xs"
                    />
                    <input
                      type="time"
                      aria-label="Wake time"
                      value={wakeTime24}
                      onChange={(e) => setWakeTime24(e.target.value)}
                      className="flex-1 min-w-0 min-h-[34px] ui-input px-2 font-mono-tabular text-xs"
                    />
                    <button
                      type="button"
                      onClick={handleApplyBedWakeTimes}
                      className="min-h-[34px] px-3 rounded-full azure-pill-active text-xs font-semibold shrink-0"
                    >
                      {computeSleepDurationHours(bedTime24, wakeTime24)}h
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>

        {/* RIGHT COLUMN (Reminders / Recommended + Offline Hospitals + Family Accordions) */}
        <div className="lg:col-span-5 space-y-3">
          {/* Segmented Pill Switcher (Reminders | Recommended) */}
          <div
            role="tablist"
            aria-label={isUrdu ? 'روزانہ توجہ' : 'Daily focus switcher'}
            className="rounded-full border border-[var(--border)] bg-[var(--surface-muted)]/75 p-1 grid grid-cols-2 gap-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={focusTab === 'REMINDERS'}
              onClick={() => setFocusTab('REMINDERS')}
              className={`min-h-[38px] rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                focusTab === 'REMINDERS' ? 'azure-pill-active font-semibold' : 'text-[var(--muted)]'
              }`}
            >
              <Check className="h-3.5 w-3.5" />
              {isUrdu
                ? `یاددہانیاں (${dueReminders.length})`
                : `Reminders${dueReminders.length ? ` (${dueReminders.length})` : ''}`}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={focusTab === 'RECOMMENDED'}
              onClick={() => setFocusTab('RECOMMENDED')}
              className={`min-h-[38px] rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                focusTab === 'RECOMMENDED' ? 'azure-pill-active font-semibold' : 'text-[var(--muted)]'
              }`}
            >
              {isUrdu ? 'تجویز کردہ عمل' : 'Recommended'}
            </button>
          </div>

          {/* Featured Reminder / Guidance Banner */}
          <section className="featured-mist-card rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
            {focusTab === 'REMINDERS' ? (
              <>
                <div className="w-9 h-9 rounded-xl bg-[var(--surface)]/90 border border-[var(--border)] flex items-center justify-center text-[var(--accent)] shrink-0">
                  <Bell className="h-4 w-4" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="text-xs sm:text-sm font-semibold truncate">
                    {nextDue
                      ? nextDue.medicineLabel
                      : isUrdu
                        ? 'آج کے تمام الارم مکمل ہیں'
                        : 'All scheduled reminders clear today'}
                  </div>
                  <p className="text-[11px] text-[var(--muted)] truncate mt-0.5">
                    {nextDue
                      ? `${formatTime12h(nextDue.time24h)} · ${nextDue.kind ?? 'MEDICINE'}`
                      : personAlarms.length === 0
                        ? isUrdu
                          ? 'دوا، ورزش یا چیک اپ الارم لگائیں'
                          : 'Set medicine, exercise, or checkup alerts'
                        : `${personAlarms.length} active schedules completed`}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => (nextDue ? void onMarkReminderDone(nextDue) : onNavigate('ALARMS'))}
                  aria-label={nextDue ? 'Mark reminder complete' : 'Open Alarms'}
                  className="w-10 h-10 rounded-full ui-btn-secondary flex items-center justify-center shrink-0 tactile-press"
                >
                  {nextDue ? <Check className="h-4 w-4 text-[var(--accent)]" /> : <Play className="h-3.5 w-3.5 ml-0.5" />}
                </button>
              </>
            ) : (
              <>
                <div className="w-9 h-9 rounded-xl bg-[var(--surface-muted)]/90 border border-[var(--border)] flex items-center justify-center text-[var(--accent)] shrink-0">
                  <Stethoscope className="h-4 w-4" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="text-xs sm:text-sm font-semibold truncate">
                    {isUrdu ? 'آف لائن طبی معائنہ و پُرسکون سانس' : 'Guided Triage & Breath Focus'}
                  </div>
                  <p className="text-[11px] text-[var(--muted)] truncate mt-0.5">
                    {isUrdu
                      ? '2 منٹ · علامات کی جانچ اور دیسی تراکیب'
                      : '2 min · Symptom check & Desi remedies'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate('CHECKUP')}
                  aria-label="Open Symptom Triage"
                  className="w-10 h-10 rounded-full ui-btn-secondary flex items-center justify-center shrink-0 tactile-press"
                >
                  <Play className="h-3.5 w-3.5 ml-0.5" />
                </button>
              </>
            )}
          </section>

          {/* Offline Emergency Hospitals (Collapsed by default; includes Public/Private & Pin Map) */}
          <section className="espresso-card rounded-2xl p-4 space-y-3">
            <button
              type="button"
              onClick={() => setExpandedPanel((prev) => (prev === 'HOSPITALS' ? null : 'HOSPITALS'))}
              aria-expanded={expandedPanel === 'HOSPITALS'}
              className="w-full flex items-center justify-between gap-3 text-start min-h-[40px]"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#D7C8F6]">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  <span>{isUrdu ? 'آف لائن ہسپتال' : 'Nearest Offline Hospitals'}</span>
                </div>
                <p className="text-xs text-[#F5F2FB] truncate mt-0.5">
                  {offlineFacilities[0]
                    ? `${isUrdu ? offlineFacilities[0].name_ur : offlineFacilities[0].name_en}${typeof offlineFacilities[0].distanceKm === 'number' ? ` · ${offlineFacilities[0].distanceKm} km` : ''}`
                    : isUrdu
                      ? 'قریبی ہسپتال کے لیے مقام منتخب کریں'
                      : 'Pin Home or Work for zero-internet routing'}
                </p>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-[#D7C8F6] shrink-0 transition-transform ${
                  expandedPanel === 'HOSPITALS' ? 'rotate-180' : ''
                }`}
              />
            </button>

            {expandedPanel === 'HOSPITALS' && (
              <div className="pt-2.5 border-t border-white/15 space-y-2.5 animate-dropdown-enter">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {onEditActivePerson && (
                      <button
                        type="button"
                        onClick={onEditActivePerson}
                        className="text-xs font-medium text-[#D7C8F6] hover:underline"
                      >
                        {places.length > 0 ? (isUrdu ? 'مقامات میں ترمیم' : 'Edit Saved') : '+ Add Place'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowPinPickerInHub((v) => !v)}
                      className="min-h-[30px] px-2.5 rounded-full bg-white/12 text-white text-[11px] font-medium hover:bg-white/20"
                    >
                      {showPinPickerInHub ? (isUrdu ? 'نقشہ بند' : 'Hide Pin') : (isUrdu ? 'نقشہ پن' : 'Change Pin')}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      unlockOfflineAudio();
                      onTriggerSos(selectedPlaceIdx);
                    }}
                    className="min-h-[36px] px-3.5 rounded-full bg-[#D92D45] hover:bg-[#B82035] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <PhoneCall className="h-3.5 w-3.5" /> 1122
                  </button>
                </div>

                {/* Public vs Private toggle */}
                <div className="flex items-center gap-1 rounded-xl bg-white/10 p-1">
                  {(['ALL', 'PUBLIC', 'PRIVATE'] as const).map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setSectorFilter(sec)}
                      className={`flex-1 min-h-[30px] rounded-lg text-[11px] font-semibold transition-colors ${
                        sectorFilter === sec ? 'bg-white text-[#22143A]' : 'text-[#D7C8F6]'
                      }`}
                    >
                      {sec === 'ALL'
                        ? isUrdu ? 'سب' : 'All'
                        : sec === 'PUBLIC'
                          ? isUrdu ? 'سرکاری' : 'Public'
                          : isUrdu ? 'نجی' : 'Private'}
                    </button>
                  ))}
                </div>

                {showPinPickerInHub && (
                  <div className="rounded-2xl bg-[var(--surface)] text-[var(--ink)] p-3">
                    <OfflineLocationPinMap
                      lang={isUrdu ? 'ur' : 'en'}
                      selectedDistrict={effectiveDistrict ?? 'Islamabad'}
                      selectedCoords={effectiveCoords}
                      compact={true}
                      showHospitalPreview={false}
                      onSelectPlace={(payload) => setCustomPinPlace(payload)}
                    />
                  </div>
                )}

                {places.length === 0 && !customPinPlace ? (
                  <p className="text-xs text-[#E3DCF4]">
                    {isUrdu
                      ? 'اوپر "نقشہ پن" سے مقام لگائیں یا پروفائل میں گھر/دفتر شامل کریں۔'
                      : 'Tap "Change Pin" above or save Home/Work in your profile for instant offline hospitals.'}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {places.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {places.map((pl, idx) => (
                          <button
                            key={pl.id}
                            type="button"
                            onClick={() => {
                              setCustomPinPlace(null);
                              setSelectedPlaceIdx(idx);
                            }}
                            className={`min-h-[32px] px-3 rounded-full text-xs font-medium border transition-colors ${
                              idx === selectedPlaceIdx && !customPinPlace
                                ? 'bg-white text-[#22143A] border-transparent font-semibold'
                                : 'border-white/20 text-[#E3DCF4]'
                            }`}
                          >
                            {pl.label} ({pl.district})
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="space-y-2">
                      {offlineFacilities.map((fac) => (
                        <div
                          key={fac.id}
                          className="rounded-xl bg-white/10 border border-white/15 px-3 py-2.5 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#D7C8F6]">
                              {fac.sectorType === 'PRIVATE' ? (
                                <Building2 className="h-3 w-3 shrink-0" />
                              ) : (
                                <Landmark className="h-3 w-3 shrink-0" />
                              )}
                              <span>
                                {fac.sectorType === 'PRIVATE'
                                  ? isUrdu ? 'نجی' : 'Private'
                                  : isUrdu ? 'سرکاری' : 'Public'}
                              </span>
                            </div>
                            <div className="text-xs font-semibold text-white truncate">
                              {isUrdu ? fac.name_ur : fac.name_en}
                            </div>
                            <div className="text-xs text-[#D7C8F6] font-mono-tabular truncate">
                              {fac.district}
                              {typeof fac.distanceKm === 'number' ? ` · ${fac.distanceKm} km` : ''}
                            </div>
                          </div>
                          <a
                            href={`tel:${fac.phone}`}
                            className="min-h-[36px] px-3 rounded-full bg-white text-[#22143A] text-xs font-semibold inline-flex items-center gap-1 shrink-0"
                          >
                            <PhoneCall className="h-3.5 w-3.5" /> {isUrdu ? 'کال' : 'Call'}
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Family Health Pulse + Quick Links */}
          <section className="glass-panel rounded-2xl p-4 space-y-3">
            <button
              type="button"
              onClick={() => setExpandedPanel((prev) => (prev === 'FAMILY' ? null : 'FAMILY'))}
              aria-expanded={expandedPanel === 'FAMILY'}
              className="w-full flex items-center justify-between gap-3 text-start min-h-[40px]"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Users className="h-4 w-4 text-[var(--accent)] shrink-0" />
                  <span>{isUrdu ? 'خاندان کی صحت اور رپورٹس' : 'Family & Quick Links'}</span>
                </div>
                <p className="text-xs text-[var(--muted)] truncate mt-0.5">
                  {allPeople.length} {isUrdu ? 'افراد' : allPeople.length === 1 ? 'member' : 'members'} ·{' '}
                  {reports.filter((r) => r.personId === activePerson.id).length} {isUrdu ? 'رپورٹس' : 'saved reports'}
                </p>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-[var(--muted)] shrink-0 transition-transform ${
                  expandedPanel === 'FAMILY' ? 'rotate-180' : ''
                }`}
              />
            </button>

            {expandedPanel === 'FAMILY' && (
              <div className="pt-2.5 border-t border-[var(--border)] space-y-2.5 animate-dropdown-enter">
                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => onNavigate('BHU')}
                    className="text-xs font-semibold text-[var(--accent)] hover:underline"
                  >
                    {isUrdu ? 'دیہی ڈسپنسری / بی ایچ یو' : 'Open Dispensary / BHU'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2">
                  {allPeople.map((person) => {
                    const pEp = episodes.find((e) => e.patientId === person.id);
                    const pDue = alarms.filter(
                      (a) => a.patientId === person.id && a.enabled && !a.adherenceDates.includes(todayKey)
                    ).length;
                    const selected = person.id === activePerson.id;
                    return (
                      <button
                        key={person.id}
                        type="button"
                        onClick={() => onSwitchPerson(person.id)}
                        className={`rounded-xl px-3 py-2 text-left border transition-colors ${
                          selected
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                            : 'border-[var(--border)] bg-[var(--surface-muted)]/50 hover:border-[var(--accent)]/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold truncate">{person.name}</span>
                          <span className="text-xs text-[var(--muted)] shrink-0">{person.relationship}</span>
                        </div>
                        <div className="mt-0.5 text-xs text-[var(--muted)] flex items-center gap-1.5">
                          <span>{pEp ? pEp.triageTier : 'Clear'}</span>
                          {pDue > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[var(--accent)] font-semibold">{pDue} due</span>
                            </>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => onNavigate('COACH')}
                    className="min-h-[42px] px-3 rounded-full azure-pill-active text-xs font-semibold inline-flex items-center justify-center gap-1.5 tactile-press"
                  >
                    <Dumbbell className="h-3.5 w-3.5" />
                    {isUrdu ? 'غذا و ورزش' : 'Diet & Workout'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('RECORDS')}
                    className="min-h-[42px] px-3 rounded-full ui-btn-secondary text-xs font-medium inline-flex items-center justify-center gap-1.5 tactile-press"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    {isUrdu ? 'رپورٹس' : `Reports (${reports.filter((r) => r.personId === activePerson.id).length})`}
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* VISUAL CARE CATEGORIES STRIP — Cleanly Bounded & Centered 3D Matte Clay Cards */}
      <section className="glass-panel rounded-3xl p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className={`text-sm font-semibold text-[var(--ink)] ${isUrdu ? 'font-urdu urdu-safe text-base' : ''}`}>
            {isUrdu ? 'نگہداشت کے فوری راستے' : 'Care Pathways'}
          </h3>
          <span className="text-xs text-[var(--muted)] inline-flex items-center gap-1">
            <Activity className="h-3.5 w-3.5 text-[var(--accent)]" />
            {isUrdu ? '100% آف لائن' : '100% Offline'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {[
            {
              title: isUrdu ? 'توانائی اور وائٹلز' : 'Vitals & Energy',
              sub: isUrdu ? 'بی پی، شوگر، سانس' : 'BP, sugar & rate',
              Art: SunPebbleClay,
              tab: 'VITALS' as const,
            },
            {
              title: isUrdu ? 'نیند اور سکون' : 'Sleep & Rest',
              sub: isUrdu ? 'روزانہ چیک اِن' : 'Sleep & check-in',
              Art: MoonPebbleClay,
              action: () => setCheckInModalOpen(true),
            },
            {
              title: isUrdu ? 'علامات کی جانچ' : 'Symptom Triage',
              sub: isUrdu ? '13 طبی شعبے' : '13 pathways',
              Art: StackedStonesClay,
              tab: 'CHECKUP' as const,
            },
            {
              title: isUrdu ? 'ہنگامی ٹائمرز' : 'First-Aid Timers',
              sub: isUrdu ? 'سی پی آر و سانس' : 'CPR & burn',
              Art: CalmFlameClay,
              tab: 'CHECKUP' as const,
            },
            {
              title: isUrdu ? 'گھریلو علاج و غذا' : 'Home Remedies',
              sub: isUrdu ? 'دیسی و ویسٹرن پلان' : 'Diet & recipes',
              Art: BotanicalBookClay,
              tab: 'COACH' as const,
            },
          ].map((item) => {
            const Art = item.Art;
            return (
              <button
                key={item.title}
                type="button"
                onClick={() => (item.action ? item.action() : item.tab && onNavigate(item.tab))}
                className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)] p-3 flex flex-col items-center justify-between text-center gap-2 min-h-[164px] h-full tactile-press transition-colors"
              >
                <div className="w-full h-24 rounded-xl overflow-hidden shrink-0">
                  <Art className="w-full h-full" />
                </div>
                <div className="w-full px-0.5">
                  <div className="text-xs font-semibold text-[var(--ink)] truncate w-full">{item.title}</div>
                  <div className="text-[11px] text-[var(--muted)] truncate w-full mt-0.5">{item.sub}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* FOCUSED DAILY DOCTOR CHECK-IN MODAL */}
      {checkInModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#140C26]/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 pb-[var(--sab)] pt-[var(--sat)] sm:p-4">
          <form
            id="daily-checkin-form"
            onSubmit={handleSaveDoctorCheckIn}
            className="w-full sm:max-w-lg glass-panel rounded-t-[28px] sm:rounded-[28px] p-5 space-y-4 max-h-[90vh] overflow-y-auto animate-modal-enter"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-semibold flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[var(--accent)]" />
                  {isUrdu ? 'روزانہ ڈاکٹر چیک اِن' : 'Daily Doctor Check-In'}
                </h3>
                <p className="text-xs text-[var(--muted)]">
                  {isUrdu
                    ? 'وزن، نیند، درد اور علامات درج کریں۔'
                    : 'Track weight delta, sleep, pain & daily body signals.'}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close check-in"
                onClick={() => setCheckInModalOpen(false)}
                className="w-10 h-10 rounded-full border border-[var(--border)] flex items-center justify-center"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Weight Row */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold">
                  {isUrdu ? 'وزن میں تبدیلی کیسا محسوس ہو رہی ہے؟' : 'Weight trend & today’s reading'}
                </label>
                <div className="inline-flex rounded-full p-0.5 bg-[var(--surface-muted)] text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setUnitSystem('METRIC')}
                    className={`px-2.5 py-0.5 rounded-full ${unitSystem === 'METRIC' ? 'azure-pill-active' : 'text-[var(--muted)]'}`}
                  >
                    kg
                  </button>
                  <button
                    type="button"
                    onClick={() => setUnitSystem('IMPERIAL')}
                    className={`px-2.5 py-0.5 rounded-full ${unitSystem === 'IMPERIAL' ? 'azure-pill-active' : 'text-[var(--muted)]'}`}
                  >
                    lbs
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['LOSING', isUrdu ? 'کم ہو رہا' : 'Losing'],
                    ['SAME', isUrdu ? 'برابر' : 'Same'],
                    ['GAINING', isUrdu ? 'بڑھ رہا' : 'Gaining'],
                  ] as const
                ).map(([code, lbl]) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setFeelingWeightChange(code)}
                    className={`min-h-[42px] rounded-xl border text-xs font-medium ${
                      feelingWeightChange === code
                        ? 'azure-pill-active border-transparent font-semibold'
                        : 'ui-btn-secondary'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <Scale className="h-4 w-4 text-[var(--accent)] shrink-0" />
                <input
                  type="number"
                  min={unitSystem === 'IMPERIAL' ? 2 : 1}
                  max={unitSystem === 'IMPERIAL' ? 550 : 250}
                  step={0.1}
                  value={todayWeightInput}
                  onChange={(e) => setTodayWeightInput(e.target.value)}
                  placeholder={unitSystem === 'IMPERIAL' ? '150.0 lbs' : '68.0 kg'}
                  className="flex-1 min-h-[44px] ui-input px-3 font-mono-tabular text-sm"
                />
                {weightDeltaDisplay !== null && (
                  <span className="font-mono-tabular text-xs font-semibold text-[var(--accent)] shrink-0">
                    {weightDeltaDisplay}
                  </span>
                )}
              </div>
            </div>

            {/* Sleep Row */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold">
                {isUrdu ? 'گزشتہ رات نیند؟' : 'Last night’s sleep & quality'}
              </label>
              <div className="grid grid-cols-5 gap-1.5">
                {SLEEP_PRESET_HOURS.map((hrs) => {
                  const active = Math.abs(checkInSleepHours - hrs) < 0.35;
                  return (
                    <button
                      key={hrs}
                      type="button"
                      onClick={() => {
                        setCheckInSleepHours(hrs);
                        setSleepQuality(sleepHoursToQuality(hrs));
                      }}
                      className={`min-h-[42px] rounded-xl border font-mono-tabular text-xs font-semibold ${
                        active ? 'azure-pill-active border-transparent' : 'ui-btn-secondary'
                      }`}
                    >
                      {hrs === 9 ? '9h+' : `${hrs}h`}
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SLEEP_QUALITY_LABELS.map((q) => (
                  <button
                    key={q.score}
                    type="button"
                    onClick={() => setSleepQuality(q.score)}
                    className={`min-h-[34px] px-3 rounded-full border text-xs font-medium ${
                      sleepQuality === q.score
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'border-[var(--border)] text-[var(--muted)]'
                    }`}
                  >
                    {isUrdu ? q.ur : q.en}
                  </button>
                ))}
              </div>
            </div>

            {/* Energy & Pain Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">{isUrdu ? 'توانائی کی سطح' : 'Energy level'}</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      ['LOW', isUrdu ? 'کم' : 'Low'],
                      ['STEADY', isUrdu ? 'متوازن' : 'Steady'],
                      ['STRONG', isUrdu ? 'بہترین' : 'Strong'],
                    ] as const
                  ).map(([lvl, lbl]) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setEnergyLevel(lvl)}
                      className={`min-h-[40px] rounded-xl border text-xs font-medium ${
                        energyLevel === lvl
                          ? 'azure-pill-active border-transparent font-semibold'
                          : 'ui-btn-secondary'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">{isUrdu ? 'درد کی کیفیت' : 'Pain today'}</label>
                <div className="grid grid-cols-4 gap-1">
                  {(
                    [
                      ['NONE', isUrdu ? 'نہیں' : 'None'],
                      ['MILD', isUrdu ? 'ہلکا' : 'Mild'],
                      ['MODERATE', isUrdu ? 'درمیانہ' : 'Mod'],
                      ['SEVERE', isUrdu ? 'شدید' : 'Severe'],
                    ] as const
                  ).map(([code, lbl]) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setPainLevel(code)}
                      className={`min-h-[40px] rounded-xl border text-[11px] font-medium ${
                        painLevel === code
                          ? code === 'SEVERE'
                            ? 'bg-[#D92D45] text-white border-transparent font-semibold'
                            : 'azure-pill-active border-transparent font-semibold'
                          : 'ui-btn-secondary'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Contextual Physician Toggles (Period / Post-Op) */}
            {(activePerson.sex === 'F' || activePerson.recentSurgery) && (
              <div className="flex flex-wrap gap-2">
                {activePerson.sex === 'F' && (
                  <button
                    type="button"
                    onClick={() => setCheckInMenstruating((v) => !v)}
                    className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-medium ${
                      checkInMenstruating
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
                        : 'ui-btn-secondary'
                    }`}
                  >
                    {isUrdu ? 'ماہواری جاری ہے' : 'Currently on period'}
                  </button>
                )}
                {activePerson.recentSurgery && (
                  <button
                    type="button"
                    onClick={() => setPostOpConcern((v) => !v)}
                    className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-medium ${
                      postOpConcern
                        ? 'border-[#D92D45] bg-[#D92D45]/10 text-[#D92D45] font-semibold'
                        : 'ui-btn-secondary'
                    }`}
                  >
                    {isUrdu ? 'آپریشن زخم یا سوجن کی تکلیف' : 'Post-op wound discomfort'}
                  </button>
                )}
              </div>
            )}

            {/* 1-Tap Discomfort Chips (minimal free text) */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold">
                {isUrdu ? 'آج کوئی تکلیف یا درد؟ (ایک کلک منتخب کریں)' : 'Today’s Body Discomfort? (1-Tap Chips)'}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {DISCOMFORT_CHIPS.map((dc) => {
                  const active = discomfortIds.includes(dc.id);
                  return (
                    <button
                      key={dc.id}
                      type="button"
                      onClick={() =>
                        setDiscomfortIds((prev) =>
                          prev.includes(dc.id) ? prev.filter((x) => x !== dc.id) : [...prev, dc.id]
                        )
                      }
                      className={`min-h-[34px] px-3 rounded-full border text-xs font-medium inline-flex items-center gap-1 ${
                        active ? 'azure-pill-active border-transparent font-semibold' : 'ui-btn-secondary'
                      }`}
                    >
                      {active && <Check className="h-3 w-3" />}
                      {isUrdu ? dc.ur : dc.en}
                    </button>
                  );
                })}
              </div>
            </div>

            {checkInSaved && (
              <div className="rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent)]/35 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-medium text-[var(--accent)]">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 shrink-0" />
                  {isUrdu
                    ? 'چیک اِن محفوظ ہو گیا!'
                    : `Saved (${checkInSleepHours}h sleep · ${bmiAssessment.label_en}).`}
                </span>
                {(discomfortIds.length > 0 || newSymptomsNote.trim()) && (
                  <button
                    type="button"
                    onClick={() => {
                      setCheckInModalOpen(false);
                      onNavigate('CHECKUP');
                    }}
                    className="underline font-semibold shrink-0"
                  >
                    {isUrdu ? 'رہنمائی و ٹوٹکے دیکھیں' : 'View Safe Remedies'}
                  </button>
                )}
              </div>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                className="flex-1 min-h-[46px] rounded-full azure-pill-active text-xs sm:text-sm font-semibold tactile-press"
              >
                {isUrdu ? 'محفوظ کریں' : 'Save Daily Check-In'}
              </button>
              <button
                type="button"
                onClick={() => setCheckInModalOpen(false)}
                className="min-h-[46px] px-4 rounded-full ui-btn-secondary text-xs font-medium"
              >
                {isUrdu ? 'بند' : 'Done'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
