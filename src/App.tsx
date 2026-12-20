import React, { Component, ErrorInfo, ReactNode, Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Bell,
  BellRing,
  Check,
  Cpu,
  Dumbbell,
  FileImage,
  Home,
  Lock,
  Moon,
  PhoneCall,
  ShieldCheck,
  SlidersHorizontal,
  Stethoscope,
  Sun,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { AuthLockScreen } from './components/AuthLockScreen';
import { BhuQueuePanel } from './components/BhuQueuePanel';
import { HomeHubDashboard } from './components/HomeHubDashboard';
import { LabReportScanner } from './components/LabReportScanner';
import { LandingPage } from './components/LandingPage';
import { LegalComplianceModal } from './components/LegalComplianceModal';
import { MedicineAlarms } from './components/MedicineAlarms';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OfflineLocationPinMap } from './components/OfflineLocationPinMap';
import { PersonOnboardingModal } from './components/PersonOnboardingModal';
import { PersonRecordsVault } from './components/PersonRecordsVault';
import { PWAInstallButton } from './components/PWAInstallButton';
import { DashboardSkeleton, ScreenSkeleton } from './components/SkeletonLoaders';
import { TriageResultView } from './components/TriageResultView';
import { TriageWizard } from './components/TriageWizard';
import { VitalsEstimator } from './components/VitalsEstimator';
import { WellnessCoachView } from './components/WellnessCoachView';
import { buildPersonalizedPlanOffline, computeBmiAssessment } from './data/remediesAndPlans';
import { AppLocale, I18N } from './data/trilingual';
import {
  StoredEpisode,
  StoredLabRecord,
  StoredMedicineAlarm,
  UnlockedVaultSession,
  deletePersonAndVaultData,
  encryptPayloadForSession,
  ensureQuickLocalSession,
  listDecryptedForSession,
  tibbDb,
} from './db/encryptedVault';
import { playClinicalChime, unlockOfflineAudio } from './engine/audioFeedback';
import {
  EpisodeInput,
  EpisodeVitals,
  PatientProfile,
  TriageEvaluationResult,
  evaluateCareEpisode,
} from './engine/triageEngine';
import {
  CuisinePreference,
  DailyWellnessLog,
  ExtendedPatientProfile,
  FrequentPlace,
  SavedPersonReport,
  WellnessGoal,
  normalizePersonProfile,
} from './types/clinical';
import { formatTime12h, getLocalDateKey } from './utils/healthMath';
import { cancelAlarmNotifications, cancelAllTibbNotifications } from './utils/reminderNotifications';

const AndroidKitView = lazy(() => import('./components/AndroidKitView').then((m) => ({ default: m.AndroidKitView })));

type ActiveTab = 'HOME' | 'CHECKUP' | 'COACH' | 'VITALS' | 'ALARMS' | 'RECORDS' | 'BHU' | 'KIT';

class AppErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; message: string }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(err: Error) {
    return { hasError: true, message: err.message };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Captured locally without exposing PII
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh bg-[var(--bg)] text-[var(--ink)] flex items-center justify-center px-6 pt-[calc(1.5rem+var(--sat))] pb-[calc(1.5rem+var(--sab))]">
          <div className="max-w-md glass-panel rounded-3xl p-8 space-y-4">
            <h1 className="font-display text-xl font-semibold">Recoverable Interface Error</h1>
            <p className="text-sm text-[var(--muted)]">
              Your encrypted vault remains safe. Reload to resume cleanly.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] px-5 rounded-full azure-pill-active text-xs font-semibold"
            >
              Reload Tibb
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [session, setSession] = useState<UnlockedVaultSession | null>(null);
  const [booting, setBooting] = useState(true);
  const [showAuthScreen, setShowAuthScreen] = useState(false);
  const [enteredWorkspace, setEnteredWorkspace] = useState(false);

  // Light-first soft lavender aesthetic (#F7F5FC) with optional Plum Dark mode
  const [darkMode, setDarkMode] = useState(false);
  const [locale, setLocale] = useState<AppLocale>('en');
  const [workspace, setWorkspace] = useState<'GHARANA' | 'BHU'>('GHARANA');
  const [activeTab, setActiveTab] = useState<ActiveTab>('HOME');
  // Android back button / browser back: step back through the tabs the user visited instead of
  // closing the app. At the first Home entry the OS back action exits as normal.
  const tabFromPopRef = useRef(false);
  useEffect(() => {
    window.history.replaceState({ tibbTab: 'HOME' }, '');
    const onPop = (event: PopStateEvent) => {
      const tab = (event.state as { tibbTab?: ActiveTab } | null)?.tibbTab ?? 'HOME';
      tabFromPopRef.current = true;
      setActiveTab(tab);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  useEffect(() => {
    if (tabFromPopRef.current) {
      tabFromPopRef.current = false;
      return;
    }
    const current = (window.history.state as { tibbTab?: ActiveTab } | null)?.tibbTab;
    if (current !== activeTab) window.history.pushState({ tibbTab: activeTab }, '');
  }, [activeTab]);
  const [alarmsSubMode, setAlarmsSubMode] = useState<'REMINDERS' | 'LABS'>('REMINDERS');
  const [controlsOpen, setControlsOpen] = useState(false);
  const [confirmWipeInMenu, setConfirmWipeInMenu] = useState(false);
  const [sosSheetOpen, setSosSheetOpen] = useState(false);
  const [sosMapOpen, setSosMapOpen] = useState(false);
  const [sosOverridePlace, setSosOverridePlace] = useState<{
    district: string;
    areaLabel: string;
    lat: number;
    lng: number;
  } | null>(null);
  const [legalOpen, setLegalOpen] = useState(false);
  const [telemetryConsent, setTelemetryConsent] = useState<boolean>(() => {
    try {
      return localStorage.getItem('tibb_telemetry_consent') === 'granted';
    } catch {
      return false;
    }
  });
  const [vaultErrorNotice, setVaultErrorNotice] = useState('');

  const [profiles, setProfiles] = useState<ExtendedPatientProfile[]>([]);
  const [activePersonId, setActivePersonId] = useState<string>('');
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [editingPerson, setEditingPerson] = useState<ExtendedPatientProfile | null>(null);

  const [reports, setReports] = useState<SavedPersonReport[]>([]);
  const [episodes, setEpisodes] = useState<StoredEpisode[]>([]);
  const [labs, setLabs] = useState<StoredLabRecord[]>([]);
  const [alarms, setAlarms] = useState<StoredMedicineAlarm[]>([]);
  const [wellnessLogs, setWellnessLogs] = useState<DailyWellnessLog[]>([]);

  const [completedTriage, setCompletedTriage] = useState<{
    input: EpisodeInput;
    result: TriageEvaluationResult;
    episodeId: string;
  } | null>(null);
  const [activeReminderAlert, setActiveReminderAlert] = useState<{
    alarm: StoredMedicineAlarm;
    matchedTime24h: string;
  } | null>(null);
  const firedReminderKeysRef = useRef<Set<string>>(new Set());

  const todayKey = getLocalDateKey();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const handleToggleTelemetryConsent = (granted: boolean) => {
    setTelemetryConsent(granted);
    try {
      localStorage.setItem('tibb_telemetry_consent', granted ? 'granted' : 'denied');
    } catch {
      // ignore storage errors
    }
  };

  const handleWipeAllVaultData = async () => {
    await cancelAllTibbNotifications();
    await tibbDb.transaction(
      'rw',
      tibbDb.accounts,
      tibbDb.vaultItems,
      tibbDb.telemetryOutbox,
      tibbDb.auditLogs,
      async () => {
        await tibbDb.vaultItems.clear();
        await tibbDb.auditLogs.clear();
        await tibbDb.telemetryOutbox.clear();
        await tibbDb.accounts.clear();
      }
    );
    setSession(null);
    setProfiles([]);
    setReports([]);
    setEpisodes([]);
    setLabs([]);
    setAlarms([]);
    setWellnessLogs([]);
    setCompletedTriage(null);
    setShowAuthScreen(true);
    setEnteredWorkspace(false);
    setConfirmWipeInMenu(false);
    setControlsOpen(false);
  };

  const handleDeletePerson = async (personId: string) => {
    if (!session) return;
    for (const alarm of alarms.filter((a) => a.patientId === personId)) await cancelAlarmNotifications(alarm);
    await deletePersonAndVaultData(session, personId);
    const remaining = profiles.filter((p) => p.id !== personId);
    setProfiles(remaining);
    setReports((prev) => prev.filter((r) => r.personId !== personId));
    setEpisodes((prev) => prev.filter((e) => e.patientId !== personId));
    setLabs((prev) => prev.filter((l) => l.patientId !== personId));
    setAlarms((prev) => prev.filter((a) => a.patientId !== personId));
    setWellnessLogs((prev) => prev.filter((w) => w.personId !== personId));
    setCompletedTriage(null);
    if (remaining.length > 0) {
      setActivePersonId(remaining[0].id);
    } else {
      setActivePersonId('');
      setEditingPerson(null);
      setOnboardingOpen(true);
    }
  };

  // Foreground alarm scheduler
  useEffect(() => {
    if (!session || alarms.length === 0) return;
    const checkDueAlarms = () => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const localDateKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      for (const alm of alarms) {
        if (!alm.enabled) continue;
        const times = [alm.time24h];
        if (alm.frequency === 'TWICE_DAILY' && alm.secondTime24h) times.push(alm.secondTime24h);
        if (!times.includes(hhmm)) continue;

        const fireKey = `${localDateKey}_${alm.id}_${hhmm}`;
        if (firedReminderKeysRef.current.has(fireKey)) continue;
        firedReminderKeysRef.current.add(fireKey);

        playClinicalChime('alarm');
        setActiveReminderAlert({ alarm: alm, matchedTime24h: hhmm });
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          try {
            new Notification(`Tibb Reminder · ${alm.patientName}`, {
              body: `${alm.medicineLabel} (${formatTime12h(hhmm)})`,
            });
          } catch {
            // ignore notification errors inside restricted iframes
          }
        }
        break;
      }
    };
    checkDueAlarms();
    const timer = window.setInterval(checkDueAlarms, 20000);
    return () => window.clearInterval(timer);
  }, [session, alarms]);

  // Immediate non-blocking local launch
  useEffect(() => {
    let mounted = true;
    ensureQuickLocalSession('GHARANA')
      .then((res) => {
        if (!mounted) return;
        if (res.requiresPinUnlock || !res.session) {
          setShowAuthScreen(true);
        } else {
          setSession(res.session);
          setShowAuthScreen(false);
        }
      })
      .catch(() => {
        if (mounted) setShowAuthScreen(true);
      })
      .finally(() => {
        if (mounted) setBooting(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Load decrypted encrypted vault items when session activates
  useEffect(() => {
    if (!session) return;
    setWorkspace(session.role);
    Promise.all([
      listDecryptedForSession<PatientProfile>(session, 'PROFILE'),
      listDecryptedForSession<SavedPersonReport>(session, 'REPORT'),
      listDecryptedForSession<StoredEpisode>(session, 'EPISODE'),
      listDecryptedForSession<StoredLabRecord>(session, 'LAB'),
      listDecryptedForSession<StoredMedicineAlarm>(session, 'ALARM'),
      listDecryptedForSession<DailyWellnessLog>(session, 'WELLNESS'),
    ]).then(([p, rp, e, l, a, wl]) => {
      const normalized = p.map((item) => normalizePersonProfile(item, session.accountId));
      setProfiles(normalized);
      if (normalized.length > 0) {
        setActivePersonId((curr) => (normalized.some((n) => n.id === curr) ? curr : normalized[0].id));
        setOnboardingOpen(false);
      }
      setReports(rp.sort((x, y) => y.createdAtIso.localeCompare(x.createdAtIso)));
      setEpisodes(e.sort((x, y) => y.createdAtIso.localeCompare(x.createdAtIso)));
      setLabs(l.sort((x, y) => y.scannedAtIso.localeCompare(x.scannedAtIso)));
      setAlarms(a);
      setWellnessLogs(wl);
    });
  }, [session]);

  const activePerson = useMemo<ExtendedPatientProfile | null>(() => {
    if (!profiles.length) return null;
    return profiles.find((p) => p.id === activePersonId) ?? profiles[0];
  }, [profiles, activePersonId]);

  const activeWellness = useMemo<DailyWellnessLog>(() => {
    const pid = activePerson?.id ?? 'default';
    const existing = wellnessLogs.find((w) => w.personId === pid && w.dateKey === todayKey);
    if (existing) return existing;
    const latestWithPlan = wellnessLogs
      .filter((w) => w.personId === pid && w.plan)
      .sort((a, b) => b.dateKey.localeCompare(a.dateKey))[0];
    const bmiTargets = activePerson
      ? computeBmiAssessment(activePerson.weightKg, activePerson.heightCm, activePerson.ageMonths)
      : null;
    return {
      id: `well_${pid}_${todayKey}`,
      personId: pid,
      dateKey: todayKey,
      steps: 0,
      stepGoal: latestWithPlan?.stepGoal ?? bmiTargets?.recommendedSteps ?? 6500,
      waterMl: 0,
      waterGoalMl: latestWithPlan?.waterGoalMl ?? bmiTargets?.recommendedWaterMl ?? 2400,
      sleepHours: 7,
      mealsChecked: [],
      workoutDone: false,
      plan: latestWithPlan?.plan,
      updatedAtIso: new Date().toISOString(),
    };
  }, [wellnessLogs, activePerson, todayKey]);

  const handleUpdateWellness = async (next: DailyWellnessLog) => {
    if (!session) return;
    const prevSnapshot = wellnessLogs;
    setWellnessLogs((prev) => [next, ...prev.filter((w) => w.id !== next.id)]);
    try {
      await encryptPayloadForSession(session, next.id, 'WELLNESS', next);
      setVaultErrorNotice('');
    } catch {
      setWellnessLogs(prevSnapshot);
      setVaultErrorNotice('Unable to save wellness entry to encrypted vault.');
    }
  };

  const syncVitalsToWellness = async (vitals: EpisodeVitals) => {
    if (!activePerson) return;
    await handleUpdateWellness({
      ...activeWellness,
      restingHr: vitals.heartRate ?? activeWellness.restingHr,
      lastBpSystolic: vitals.bpSystolic ?? activeWellness.lastBpSystolic,
      lastBpDiastolic: vitals.bpDiastolic ?? activeWellness.lastBpDiastolic,
      lastSugarMgDl: vitals.bloodGlucoseMgDl ?? activeWellness.lastSugarMgDl,
      updatedAtIso: new Date().toISOString(),
    });
  };

  const scopedEpisodes = useMemo(
    () => (activePerson ? episodes.filter((e) => e.patientId === activePerson.id) : episodes),
    [episodes, activePerson]
  );
  const scopedLabs = useMemo(
    () => (activePerson ? labs.filter((l) => l.patientId === activePerson.id) : labs),
    [labs, activePerson]
  );
  const scopedAlarms = useMemo(
    () => (activePerson ? alarms.filter((a) => a.patientId === activePerson.id) : alarms),
    [alarms, activePerson]
  );

  const handleSaveProfile = async (profile: PatientProfile | ExtendedPatientProfile) => {
    if (!session) return;
    const normalized = normalizePersonProfile(profile, session.accountId);
    await encryptPayloadForSession(session, normalized.id, 'PROFILE', normalized);
    setProfiles((prev) => [...prev.filter((p) => p.id !== normalized.id), normalized]);
    setActivePersonId(normalized.id);
    setEditingPerson(null);

    const goalsList =
      normalized.preferredGoals && normalized.preferredGoals.length > 0
        ? normalized.preferredGoals
        : [normalized.preferredGoal ?? 'BALANCED'];
    const cuisine = normalized.cuisinePreference ?? 'BOTH';
    const initialPlan = buildPersonalizedPlanOffline(normalized, goalsList, 0, cuisine);
    const existingLog = wellnessLogs.find((w) => w.personId === normalized.id && w.dateKey === todayKey);
    const nextLog: DailyWellnessLog = existingLog
      ? {
          ...existingLog,
          waterGoalMl: initialPlan.dailyWaterGoalMl,
          stepGoal: initialPlan.dailyStepsGoal,
          plan: initialPlan,
          updatedAtIso: new Date().toISOString(),
        }
      : {
          id: `well_${normalized.id}_${todayKey}`,
          personId: normalized.id,
          dateKey: todayKey,
          steps: 0,
          stepGoal: initialPlan.dailyStepsGoal,
          waterMl: 0,
          waterGoalMl: initialPlan.dailyWaterGoalMl,
          sleepHours: 7,
          mealsChecked: [],
          workoutDone: false,
          plan: initialPlan,
          updatedAtIso: new Date().toISOString(),
        };
    await encryptPayloadForSession(session, nextLog.id, 'WELLNESS', nextLog);
    setWellnessLogs((prev) => [nextLog, ...prev.filter((w) => w.id !== nextLog.id)]);
  };

  const handleUpdatePersonWeight = async (weightKg: number) => {
    if (!session || !activePerson) return;
    const updated: ExtendedPatientProfile = {
      ...activePerson,
      weightKg,
      baselineWeightKg: activePerson.baselineWeightKg ?? activePerson.weightKg ?? weightKg,
    };
    await encryptPayloadForSession(session, updated.id, 'PROFILE', updated);
    setProfiles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleUpdatePersonGoal = async (
    goal: WellnessGoal,
    allGoals?: WellnessGoal[],
    cuisine?: CuisinePreference
  ) => {
    if (!session || !activePerson) return;
    const updated: ExtendedPatientProfile = {
      ...activePerson,
      preferredGoal: goal,
      preferredGoals: allGoals && allGoals.length > 0 ? allGoals : [goal],
      cuisinePreference: cuisine ?? activePerson.cuisinePreference ?? 'BOTH',
    };
    await encryptPayloadForSession(session, updated.id, 'PROFILE', updated);
    setProfiles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleAddPlaceToActivePerson = async (newPlace: FrequentPlace) => {
    if (!session || !activePerson) return;
    const existing = activePerson.frequentPlaces ?? [];
    const deduped = [
      newPlace,
      ...existing.filter(
        (pl) => pl.label.toLowerCase() !== newPlace.label.toLowerCase() || pl.district !== newPlace.district
      ),
    ].slice(0, 6);
    const updated: ExtendedPatientProfile = {
      ...activePerson,
      frequentPlaces: deduped,
    };
    await encryptPayloadForSession(session, updated.id, 'PROFILE', updated);
    setProfiles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleSaveReport = async (report: SavedPersonReport) => {
    if (!session) return;
    await encryptPayloadForSession(session, report.id, 'REPORT', report);
    setReports((prev) => [report, ...prev.filter((r) => r.id !== report.id)]);
  };

  const handleCompleteEpisode = async (input: EpisodeInput, result: TriageEvaluationResult) => {
    if (!session) return;
    const episodeId = `ep_${crypto.randomUUID().slice(0, 10)}`;
    const stored: StoredEpisode = {
      id: episodeId,
      patientId: input.patient.id,
      patientName: input.patient.name,
      ageMonths: input.patient.ageMonths,
      createdAtIso: new Date().toISOString(),
      triageTier: result.tier,
      redFlagCodes: result.redFlags.map((r) => r.code),
      symptomCategory: result.symptomCategory,
      respiratoryRate: input.vitals.respiratoryRate,
      heartRate: input.vitals.heartRate,
      referralToken: result.referralSlip.referralToken,
      facilityName: result.recommendedFacilities[0]?.name_en ?? 'Pending Location',
      referralCompleted: false,
    };
    await encryptPayloadForSession(session, episodeId, 'EPISODE', stored);
    setEpisodes((prev) => [stored, ...prev]);

    setCompletedTriage({ input, result, episodeId });
    setActiveTab('CHECKUP');
  };

  const handleAnalyzeVitalsStandalone = async (vitals: EpisodeVitals) => {
    if (!session) return;
    await syncVitalsToWellness(vitals);
    const patient: ExtendedPatientProfile =
      activePerson ??
      normalizePersonProfile(
        {
          id: 'vitals_self',
          accountId: session.accountId,
          name: session.displayName,
          ageMonths: 360,
          sex: 'O',
          isPregnantOrLactating: false,
          chronicConditions: [],
          allergies: [],
          workspace,
        },
        session.accountId
      );

    await handleSaveReport({
      id: `rep_${crypto.randomUUID().slice(0, 10)}`,
      personId: patient.id,
      kind: 'VITALS_LOG',
      title: `Vitals Check (${vitals.bpSystolic ? `${vitals.bpSystolic}/${vitals.bpDiastolic ?? '--'} mmHg` : 'Readings'})`,
      notes: [
        vitals.bloodGlucoseMgDl ? `Sugar: ${vitals.bloodGlucoseMgDl} mg/dL (${vitals.sugarMode ?? 'RANDOM'})` : '',
        vitals.respiratoryRate ? `Breathing: ${vitals.respiratoryRate}/min` : '',
        vitals.heartRate ? `Pulse: ${vitals.heartRate} bpm` : '',
      ]
        .filter(Boolean)
        .join(' · '),
      vitalsSnapshot: vitals,
      createdAtIso: new Date().toISOString(),
    });

    const savedPlace = patient.frequentPlaces?.[0];
    const input: EpisodeInput = {
      patient,
      bodyRegion: 'CHEST',
      durationHours: 6,
      temperatureBand: 'NORMAL',
      hydrationStatus: 'NORMAL',
      vitals,
      district: savedPlace?.district,
      userCoords:
        savedPlace && typeof savedPlace.lat === 'number' && typeof savedPlace.lng === 'number'
          ? { lat: savedPlace.lat, lng: savedPlace.lng }
          : undefined,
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
        primaryComplaint: 'CHRONIC_FLARE',
      },
    };
    const res = evaluateCareEpisode(input);
    await handleCompleteEpisode(input, res);
  };

  const handleTriggerSos = async (
    placeIndex = 0,
    overrideLoc?: { district: string; lat: number; lng: number }
  ) => {
    if (!session) return;
    unlockOfflineAudio();
    playClinicalChime('emergency');
    const savedPlace = activePerson?.frequentPlaces?.[placeIndex] ?? activePerson?.frequentPlaces?.[0];
    const targetDistrict = overrideLoc?.district ?? savedPlace?.district;
    const targetCoords = overrideLoc
      ? { lat: overrideLoc.lat, lng: overrideLoc.lng }
      : savedPlace && typeof savedPlace.lat === 'number' && typeof savedPlace.lng === 'number'
        ? { lat: savedPlace.lat, lng: savedPlace.lng }
        : undefined;

    const fallbackPatient: PatientProfile = activePerson ?? {
      id: 'sos_temp',
      accountId: session.accountId,
      name: 'SOS Emergency Patient',
      ageMonths: 360,
      sex: 'O',
      isPregnantOrLactating: false,
      chronicConditions: [],
      allergies: [],
      workspace,
    };
    const sosInput: EpisodeInput = {
      patient: fallbackPatient,
      bodyRegion: 'CHEST',
      durationHours: 1,
      temperatureBand: 'NORMAL',
      hydrationStatus: 'NORMAL',
      vitals: { measurementMethod: 'NONE' },
      district: targetDistrict,
      userCoords: targetCoords,
      answers: {
        unableToDrink: false,
        vomitsEverything: false,
        convulsions: false,
        lethargicOrUnconscious: false,
        chestIndrawingOrStridor: false,
        crushingChestPain: false,
        strokeFastSigns: false,
        severeShortnessOfBreath: true,
        uncontrolledBleeding: false,
        stiffNeckOrPetechialRash: false,
        pregnancyDangerSigns: false,
        moderateDehydration: false,
        bloodInStoolOrVomit: false,
        burnOrDeepWound: false,
        heatExhaustionSigns: false,
        persistentCoughOver14Days: false,
        primaryComplaint: 'COUGH_COLD',
      },
      emergencyOverrideCategory: 'BREATHING_DISTRESS',
    };
    const res = evaluateCareEpisode(sosInput);
    await handleCompleteEpisode(sosInput, res);
  };

  const handleSaveLab = async (record: StoredLabRecord) => {
    if (!session) return;
    await encryptPayloadForSession(session, record.id, 'LAB', record);
    setLabs((prev) => [record, ...prev]);
  };

  const handleSaveAlarm = async (alarm: StoredMedicineAlarm) => {
    if (!session) return;
    await encryptPayloadForSession(session, alarm.id, 'ALARM', alarm);
    setAlarms((prev) => {
      const exists = prev.some((a) => a.id === alarm.id);
      return exists ? prev.map((a) => (a.id === alarm.id ? alarm : a)) : [alarm, ...prev];
    });
  };

  const handleMarkReminderDone = async (alarm: StoredMedicineAlarm) => {
    if (alarm.adherenceDates.includes(todayKey)) return;
    await handleSaveAlarm({
      ...alarm,
      adherenceDates: [...alarm.adherenceDates, todayKey],
    });
  };

  const handleVerifyReferral = async (episodeId: string) => {
    if (!session) return;
    const target = episodes.find((e) => e.id === episodeId);
    if (!target) return;
    const updated: StoredEpisode = { ...target, referralCompleted: true };
    await encryptPayloadForSession(session, episodeId, 'EPISODE', updated);
    setEpisodes((prev) => prev.map((e) => (e.id === episodeId ? updated : e)));
  };

  if (booting) {
    return (
      <div className="min-h-dvh bg-[var(--bg)] text-[var(--ink)] pt-[calc(2rem+var(--sat))]">
        <DashboardSkeleton />
      </div>
    );
  }

  if (showAuthScreen || !session) {
    return (
      <AppErrorBoundary>
        <AuthLockScreen
          locale={locale}
          onChangeLocale={setLocale}
          onUnlocked={(unlocked) => {
            setSession(unlocked);
            setShowAuthScreen(false);
            setEnteredWorkspace(true);
          }}
          onOpenLegalModal={() => setLegalOpen(true)}
        />
        <LegalComplianceModal
          isOpen={legalOpen}
          locale={locale}
          telemetryConsent={telemetryConsent}
          onChangeTelemetryConsent={handleToggleTelemetryConsent}
          onWipeLocalData={handleWipeAllVaultData}
          onClose={() => setLegalOpen(false)}
        />
      </AppErrorBoundary>
    );
  }

  if (!enteredWorkspace) {
    return (
      <AppErrorBoundary>
        <LandingPage
          locale={locale}
          onChangeLocale={setLocale}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
          hasProfiles={profiles.length > 0}
          onBeginRegistration={() => {
            setEditingPerson(null);
            setOnboardingOpen(true);
            setEnteredWorkspace(true);
          }}
          onEnterWorkspace={() => setEnteredWorkspace(true)}
          onOpenPinVault={() => setShowAuthScreen(true)}
          onOpenLegalModal={() => setLegalOpen(true)}
        />
        <LegalComplianceModal
          isOpen={legalOpen}
          locale={locale}
          telemetryConsent={telemetryConsent}
          onChangeTelemetryConsent={handleToggleTelemetryConsent}
          onWipeLocalData={handleWipeAllVaultData}
          onClose={() => setLegalOpen(false)}
        />
      </AppErrorBoundary>
    );
  }

  if (profiles.length === 0) {
    return (
      <AppErrorBoundary>
        <PersonOnboardingModal
          key="first_intake"
          isOpen={true}
          canClose={false}
          fullPage={true}
          accountId={session.accountId}
          workspace={workspace}
          locale={locale}
          initialProfile={null}
          onSave={handleSaveProfile}
          onClose={() => setOnboardingOpen(false)}
        />
      </AppErrorBoundary>
    );
  }

  const strings = I18N[locale];
  const isUrdu = locale === 'ur';

  const topNavItems: Array<{ id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'HOME', label: strings.navHome, icon: Home },
    { id: 'CHECKUP', label: strings.navCheckup, icon: Stethoscope },
    { id: 'COACH', label: strings.navCoach, icon: Dumbbell },
    { id: 'VITALS', label: strings.navVitals, icon: Activity },
    { id: 'ALARMS', label: strings.navAlarmsReports, icon: Bell },
    ...(workspace === 'BHU' ? [{ id: 'BHU' as const, label: strings.navQueue, icon: Users }] : []),
  ];

  return (
    <AppErrorBoundary>
      <div
        dir={isUrdu ? 'rtl' : 'ltr'}
        className="min-h-dvh bg-transparent text-[var(--ink)] pb-[calc(5rem+var(--sab))] lg:pb-8 pl-[var(--sal)] pr-[var(--sar)] relative overflow-x-hidden transition-colors duration-300"
      >
        <OfflineIndicator isUrdu={isUrdu} />

        {/* Single Clean Unified Top Bar — Zero Header Crowding */}
        <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]/88 backdrop-blur-md no-print pt-[var(--sat)]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            {/* Zone 1: Clean Brand Lockup */}
            <button
              type="button"
              onClick={() => {
                setCompletedTriage(null);
                setActiveTab('HOME');
              }}
              className="flex items-baseline gap-1.5 whitespace-nowrap shrink-0 text-left"
            >
              <span className="font-display text-2xl font-semibold tracking-tight">tibb.</span>
              <span className="font-urdu urdu-safe text-base text-[var(--accent)] hidden sm:inline" dir="rtl" lang="ur">
                طب
              </span>
            </button>

            {/* Zone 2: Primary Nav Links */}
            <nav className="hidden lg:flex items-center gap-6 text-xs font-medium text-[var(--muted)]">
              {topNavItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-2 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    activeTab === item.id
                      ? 'border-[var(--accent)] text-[var(--ink)] font-semibold'
                      : 'border-transparent hover:text-[var(--ink)]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            {/* Zone 3: Spaced Emergency Trigger + Menu Drawer */}
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  unlockOfflineAudio();
                  setSosSheetOpen(true);
                }}
                className="min-h-[40px] px-4 rounded-full border border-[#D92D45]/45 bg-[#D92D45]/10 text-[#D92D45] dark:text-[#FCA5A5] hover:bg-[#D92D45] hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors tactile-press"
              >
                <PhoneCall className="h-3.5 w-3.5 shrink-0" />
                <span>1122</span>
              </button>

              <button
                type="button"
                aria-label="Open settings and preferences"
                aria-expanded={controlsOpen}
                onClick={() => setControlsOpen((o) => !o)}
                className="min-h-[40px] px-3.5 rounded-full ui-btn-secondary text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 tactile-press"
              >
                {controlsOpen ? <X className="h-3.5 w-3.5" /> : <SlidersHorizontal className="h-3.5 w-3.5" />}
                <span className="hidden sm:inline">{isUrdu ? 'ترتیبات' : 'Menu'}</span>
              </button>
            </div>
          </div>

          {controlsOpen && (
            <div className="border-t border-[var(--border)] bg-[var(--surface)] shadow-xl animate-dropdown-enter max-h-[calc(100dvh-4.25rem-var(--sat))] overflow-y-auto overscroll-contain pb-[calc(5rem+var(--sab))] sm:pb-6">
              <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
                {/* Language & Theme */}
                <div className="space-y-2">
                  <div className="font-semibold text-xs text-[var(--muted)]">
                    {isUrdu ? 'زبان اور تھیم' : 'Language & Appearance'}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1 p-1 rounded-full bg-[var(--surface-muted)]">
                      {(
                        [
                          ['en', 'EN'],
                          ['ur', 'اردو'],
                          ['roman', 'Roman'],
                        ] as const
                      ).map(([code, label]) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => setLocale(code)}
                          className={`min-h-[32px] px-3 rounded-full text-xs font-medium ${
                            locale === code ? 'azure-pill-active' : 'text-[var(--muted)]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setDarkMode((d) => !d)}
                      className="min-h-[38px] px-3.5 rounded-full ui-btn-secondary inline-flex items-center gap-1.5"
                    >
                      {darkMode ? <Sun className="h-3.5 w-3.5 text-[var(--accent)]" /> : <Moon className="h-3.5 w-3.5" />}
                      {darkMode ? 'Soft Lavender' : 'Plum Dark'}
                    </button>
                  </div>
                </div>

                {/* Mode & Vault */}
                <div className="space-y-2">
                  <div className="font-semibold text-xs text-[var(--muted)]">
                    {isUrdu ? 'موڈ اور والٹ تحفظ' : 'Records & Vault'}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('RECORDS');
                        setControlsOpen(false);
                      }}
                      className="min-h-[38px] px-3.5 rounded-full ui-btn-secondary inline-flex items-center gap-1.5"
                    >
                      <FileImage className="h-3.5 w-3.5 text-[var(--accent)]" /> {strings.navRecords}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setControlsOpen(false);
                        setShowAuthScreen(true);
                        setCompletedTriage(null);
                      }}
                      className="min-h-[38px] px-3.5 rounded-full ui-btn-secondary inline-flex items-center gap-1.5"
                    >
                      <Lock className="h-3.5 w-3.5" /> {strings.setPinBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const nextMode = workspace === 'GHARANA' ? 'BHU' : 'GHARANA';
                        setWorkspace(nextMode);
                        if (nextMode === 'BHU') setActiveTab('BHU');
                        setControlsOpen(false);
                      }}
                      className="min-h-[38px] px-3.5 rounded-full ui-btn-secondary inline-flex items-center gap-1.5"
                    >
                      <Users className="h-3.5 w-3.5 text-[var(--accent)]" />
                      {workspace === 'GHARANA' ? strings.bhuMode : strings.gharanaMode}
                    </button>
                  </div>
                </div>

                {/* Offline App & Legal */}
                <div className="space-y-2">
                  <div className="font-semibold text-xs text-[var(--muted)]">
                    {isUrdu ? 'مقامی ایپ اور رازداری' : 'Offline App & Privacy'}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('KIT');
                        setControlsOpen(false);
                      }}
                      className="min-h-[38px] px-3.5 rounded-full ui-btn-secondary inline-flex items-center gap-1.5"
                    >
                      <Cpu className="h-3.5 w-3.5 text-[var(--accent)]" /> {strings.navKit}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setControlsOpen(false);
                        setLegalOpen(true);
                      }}
                      className="min-h-[38px] px-3.5 rounded-full ui-btn-secondary inline-flex items-center gap-1.5"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent)]" /> {isUrdu ? 'رازداری' : 'Privacy'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setControlsOpen(false);
                        setEnteredWorkspace(false);
                      }}
                      className="min-h-[38px] px-3.5 rounded-full ui-btn-secondary"
                    >
                      {isUrdu ? 'تعارفی صفحہ' : 'Welcome Screen'}
                    </button>
                    <PWAInstallButton />
                    {!confirmWipeInMenu ? (
                      <button
                        type="button"
                        onClick={() => setConfirmWipeInMenu(true)}
                        className="min-h-[38px] px-3.5 rounded-full border border-[#D92D45]/40 text-[#D92D45] hover:bg-[#D92D45]/10 inline-flex items-center gap-1.5"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {isUrdu ? 'اکاؤنٹ اور ڈیٹا حذف کریں' : 'Delete Account'}
                      </button>
                    ) : (
                      <div className="inline-flex items-center gap-1.5 rounded-full border border-[#D92D45]/50 bg-[#D92D45]/10 px-2.5 py-1">
                        <span className="text-[11px] font-semibold text-[#D92D45]">
                          {isUrdu ? 'سب حذف کریں؟' : 'Erase all data?'}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleWipeAllVaultData()}
                          className="min-h-[28px] px-2.5 rounded-full bg-[#D92D45] text-white text-[11px] font-semibold"
                        >
                          {isUrdu ? 'ہاں' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmWipeInMenu(false)}
                          className="min-h-[28px] px-2 text-[11px] text-[var(--muted)]"
                        >
                          {isUrdu ? 'منسوخ' : 'Cancel'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </header>

        {/* Main Centered Workspace Stage */}
        <main className="max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-5 relative z-10 space-y-4">
          {vaultErrorNotice && (
            <div
              role="alert"
              className="rounded-2xl border border-[#D92D45]/35 bg-[#D92D45]/10 px-4 py-3 flex items-center justify-between text-xs text-[#D92D45] dark:text-[#FCA5A5]"
            >
              <span>{vaultErrorNotice}</span>
              <button type="button" onClick={() => setVaultErrorNotice('')} className="underline">
                Dismiss
              </button>
            </div>
          )}

          {activeReminderAlert && (
            <div
              role="alert"
              className="rounded-3xl border border-[var(--accent)] bg-[var(--surface)] p-4 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print animate-dropdown-enter"
            >
              <div className="flex items-start gap-3">
                <BellRing className="h-5 w-5 text-[var(--accent)] shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                    {isUrdu ? 'الارم کا وقت ہو گیا' : 'Scheduled Reminder Due'} ·{' '}
                    {formatTime12h(activeReminderAlert.matchedTime24h)}
                  </div>
                  <div className="text-sm font-semibold">
                    {activeReminderAlert.alarm.patientName}: {activeReminderAlert.alarm.medicineLabel}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    void handleMarkReminderDone(activeReminderAlert.alarm);
                    setActiveReminderAlert(null);
                  }}
                  className="min-h-[40px] px-4 rounded-full azure-pill-active text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Check className="h-3.5 w-3.5" /> {isUrdu ? 'مکمل نشان لگائیں' : 'Mark Done'}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveReminderAlert(null)}
                  className="min-h-[40px] px-3.5 rounded-full border border-[var(--border)] text-xs font-medium"
                >
                  {isUrdu ? 'بند کریں' : 'Dismiss'}
                </button>
              </div>
            </div>
          )}

          {activeTab !== 'HOME' && activePerson && (
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/80 px-4 py-2 no-print">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs text-[var(--muted)]">{strings.activePersonLabel}:</span>
                <select
                  aria-label={strings.activePersonLabel}
                  value={activePerson.id}
                  onChange={(e) => {
                    setActivePersonId(e.target.value);
                    setCompletedTriage(null);
                  }}
                  className="bg-transparent text-xs font-semibold text-[var(--ink)] focus:outline-none max-w-[160px] truncate min-h-[34px]"
                >
                  {profiles.map((p) => (
                    <option key={p.id} value={p.id} className="text-[#22143A] bg-white">
                      {p.name} ({p.relationship})
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingPerson(null);
                  setOnboardingOpen(true);
                }}
                className="min-h-[34px] px-3.5 rounded-full ui-btn-secondary text-xs font-semibold inline-flex items-center gap-1.5 tactile-press"
              >
                <UserPlus className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>{strings.addPersonBtn}</span>
              </button>
            </div>
          )}

          <div key={`${activePerson?.id ?? 'none'}-${activeTab}`} className="stagger-item space-y-4">
          {activeTab === 'HOME' && activePerson && (
            <HomeHubDashboard
              locale={locale}
              activePerson={activePerson}
              allPeople={profiles}
              wellness={activeWellness}
              alarms={alarms}
              episodes={episodes}
              labs={labs}
              reports={reports}
              onUpdateWellness={handleUpdateWellness}
              onUpdatePersonWeight={handleUpdatePersonWeight}
              onEditActivePerson={() => {
                setEditingPerson(activePerson);
                setOnboardingOpen(true);
              }}
              onAddPerson={() => {
                setEditingPerson(null);
                setOnboardingOpen(true);
              }}
              onMarkReminderDone={handleMarkReminderDone}
              onSwitchPerson={(pid) => setActivePersonId(pid)}
              onNavigate={(tab) => {
                if (tab === 'BHU') setWorkspace('BHU');
                setActiveTab(tab);
              }}
              onTriggerSos={handleTriggerSos}
            />
          )}

            {activeTab === 'CHECKUP' && (
              <div className="space-y-5">
                {completedTriage ? (
                  <TriageResultView
                    input={completedTriage.input}
                    result={completedTriage.result}
                    locale={locale}
                    frequentPlaces={activePerson?.frequentPlaces}
                    onStartNewCheckup={() => setCompletedTriage(null)}
                    onSaveNewPlace={handleAddPlaceToActivePerson}
                  />
                ) : (
                  <TriageWizard
                    accountId={session.accountId}
                    workspace={workspace}
                    locale={locale}
                    profiles={activePerson ? [activePerson, ...profiles.filter((p) => p.id !== activePerson.id)] : profiles}
                    onSaveProfile={handleSaveProfile}
                    onCompleteEpisode={handleCompleteEpisode}
                    onTriggerSos={() => handleTriggerSos(0)}
                    onOpenRemedies={() => setActiveTab('COACH')}
                  />
                )}
              </div>
            )}

            {activeTab === 'COACH' && activePerson && (
              <WellnessCoachView
                locale={locale}
                person={activePerson}
                wellness={activeWellness}
                onUpdateWellness={handleUpdateWellness}
                onUpdatePersonGoal={handleUpdatePersonGoal}
              />
            )}

            {activeTab === 'VITALS' && (
              <VitalsEstimator
                ageMonths={activePerson?.ageMonths ?? 360}
                locale={locale}
                onVitalsLogged={syncVitalsToWellness}
                onAnalyzeStandalone={handleAnalyzeVitalsStandalone}
              />
            )}

            {activeTab === 'ALARMS' && (
              <div className="space-y-6">
                <div className="inline-flex items-center gap-1 p-1 rounded-full border border-[var(--border)] bg-[var(--surface-muted)]/80">
                  <button
                    type="button"
                    onClick={() => setAlarmsSubMode('REMINDERS')}
                    className={`min-h-[40px] px-4 rounded-full text-xs font-medium transition-colors ${
                      alarmsSubMode === 'REMINDERS'
                        ? 'azure-pill-active font-semibold'
                        : 'text-[var(--muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {strings.navAlarms}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAlarmsSubMode('LABS')}
                    className={`min-h-[40px] px-4 rounded-full text-xs font-medium transition-colors ${
                      alarmsSubMode === 'LABS'
                        ? 'azure-pill-active font-semibold'
                        : 'text-[var(--muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {strings.navLabs}
                  </button>
                </div>

                {alarmsSubMode === 'REMINDERS' ? (
                  <MedicineAlarms
                    locale={locale}
                    accountLabel={activePerson ? `${session.displayName} (${activePerson.name})` : session.displayName}
                    profiles={activePerson ? [activePerson, ...profiles.filter((p) => p.id !== activePerson.id)] : profiles}
                    alarms={scopedAlarms}
                    episodes={scopedEpisodes}
                    labs={scopedLabs}
                    onSaveAlarm={handleSaveAlarm}
                    onOpenLabUpload={() => setAlarmsSubMode('LABS')}
                  />
                ) : (
                  <LabReportScanner
                    locale={locale}
                    profiles={activePerson ? [activePerson, ...profiles.filter((p) => p.id !== activePerson.id)] : profiles}
                    savedLabs={scopedLabs}
                    onSaveLab={handleSaveLab}
                  />
                )}
              </div>
            )}

            {activeTab === 'RECORDS' && activePerson && (
              <PersonRecordsVault
                locale={locale}
                person={activePerson}
                reports={reports}
                episodes={episodes}
                labs={labs}
                alarms={alarms}
                onEditPerson={() => {
                  setEditingPerson(activePerson);
                  setOnboardingOpen(true);
                }}
                onDeletePerson={() => handleDeletePerson(activePerson.id)}
                onSaveReport={handleSaveReport}
              />
            )}

            {activeTab === 'BHU' && (
              <BhuQueuePanel locale={locale} episodes={episodes} onVerifyReferral={handleVerifyReferral} />
            )}

            {activeTab === 'KIT' && (
              <Suspense fallback={<ScreenSkeleton />}>
                <AndroidKitView
                  locale={locale}
                  session={session}
                  onWipedAccount={() => {
                    setSession(null);
                    setShowAuthScreen(true);
                    setEnteredWorkspace(false);
                    setProfiles([]);
                    setReports([]);
                    setEpisodes([]);
                    setLabs([]);
                    setAlarms([]);
                    setWellnessLogs([]);
                  }}
                />
              </Suspense>
            )}
          </div>
        </main>

        {/* Mobile Bottom Thumb Navigation (<= 5 Items per Master Guide V2) */}
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-[calc(4rem+var(--sab))] pb-[var(--sab)] pl-[var(--sal)] pr-[var(--sar)] border-t border-[var(--border)] bg-[var(--bg)]/95 backdrop-blur-md grid grid-cols-5 items-center px-1 no-print"
        >
          {topNavItems.slice(0, 5).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                  active ? 'text-[var(--accent)] font-semibold' : 'text-[var(--muted)]'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="truncate max-w-[64px]">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <PersonOnboardingModal
          key={editingPerson?.id ?? (onboardingOpen ? 'new' : 'closed')}
          isOpen={onboardingOpen}
          canClose={profiles.length > 0}
          accountId={session.accountId}
          workspace={workspace}
          locale={locale}
          initialProfile={editingPerson}
          onSave={handleSaveProfile}
          onDelete={handleDeletePerson}
          onClose={() => {
            setOnboardingOpen(false);
            setEditingPerson(null);
          }}
        />

        {sosSheetOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={isUrdu ? 'فوری ہنگامی مدد' : 'Emergency Support'}
            className="fixed inset-0 z-50 bg-[#140C26]/75 backdrop-blur-xs flex items-center justify-center px-4 pt-[calc(1rem+var(--sat))] pb-[calc(1rem+var(--sab))] no-print"
          >
            <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto overscroll-contain rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-4 shadow-2xl animate-modal-enter">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <h3 className="font-display text-lg font-semibold text-[#D92D45] dark:text-[#FCA5A5] flex items-center gap-2">
                    <PhoneCall className="h-4 w-4" />
                    <span>{isUrdu ? 'فوری ہنگامی مدد (1122)' : 'Emergency Support (1122)'}</span>
                  </h3>
                  <p className="text-xs text-[var(--muted)] leading-relaxed">
                    {isUrdu
                      ? 'جان لیوا علامات میں فوراً ایمبولینس کو کال کریں یا ہنگامی مقام تبدیل کر کے قریبی ہسپتال کھولیں۔'
                      : 'Call an ambulance right away or pick/pin your current emergency location for nearest offline hospitals.'}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close emergency modal"
                  onClick={() => setSosSheetOpen(false)}
                  className="w-10 h-10 rounded-full border border-[var(--border)] flex items-center justify-center shrink-0"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: 'Rescue 1122', tel: '1122' },
                  { label: 'Edhi 115', tel: '115' },
                  { label: 'Chhipa 1020', tel: '1020' },
                  { label: 'Sehat 1166', tel: '1166' },
                ].map((line) => (
                  <a
                    key={line.tel}
                    href={`tel:${line.tel}`}
                    className="min-h-[42px] rounded-xl bg-[#D92D45] hover:bg-[#B82035] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <PhoneCall className="h-3.5 w-3.5" />
                    <span>{line.label}</span>
                  </a>
                ))}
              </div>

              {/* Emergency Location Selector & Add New Place Map */}
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--ink)]">
                    {isUrdu ? 'ہنگامی مقام منتخب یا تبدیل کریں' : 'Emergency Location'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSosMapOpen((m) => !m)}
                    className="text-xs font-semibold text-[var(--accent)] hover:underline"
                  >
                    {sosMapOpen
                      ? isUrdu ? 'نقشہ بند کریں' : 'Hide Pakistan Map'
                      : isUrdu ? '+ نیا مقام منتخب / شامل کریں' : '+ Change / Add New Place'}
                  </button>
                </div>

                {activePerson?.frequentPlaces && activePerson.frequentPlaces.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {activePerson.frequentPlaces.map((pl) => {
                      const active =
                        sosOverridePlace?.district === pl.district &&
                        sosOverridePlace?.areaLabel === pl.areaOrLandmark;
                      return (
                        <button
                          key={pl.id}
                          type="button"
                          onClick={() => {
                            if (typeof pl.lat === 'number' && typeof pl.lng === 'number') {
                              setSosOverridePlace({
                                district: pl.district,
                                areaLabel: pl.areaOrLandmark,
                                lat: pl.lat,
                                lng: pl.lng,
                              });
                            }
                          }}
                          className={`min-h-[32px] px-3 rounded-full text-xs font-medium border transition-colors ${
                            active ? 'azure-pill-active border-transparent font-semibold' : 'ui-btn-secondary'
                          }`}
                        >
                          {pl.label} · {pl.district}
                        </button>
                      );
                    })}
                  </div>
                )}

                {sosOverridePlace && (
                  <p className="text-[11px] font-medium text-[var(--accent)]">
                    {isUrdu ? 'منتخب مقام:' : 'Active SOS Spot:'} {sosOverridePlace.areaLabel}, {sosOverridePlace.district}
                  </p>
                )}

                {sosMapOpen && (
                  <div className="pt-1">
                    <OfflineLocationPinMap
                      lang={isUrdu ? 'ur' : 'en'}
                      compact={true}
                      showHospitalPreview={true}
                      selectedDistrict={
                        sosOverridePlace?.district ??
                        activePerson?.frequentPlaces?.[0]?.district ??
                        'Islamabad'
                      }
                      selectedCoords={
                        sosOverridePlace
                          ? { lat: sosOverridePlace.lat, lng: sosOverridePlace.lng }
                          : activePerson?.frequentPlaces?.[0]?.lat && activePerson?.frequentPlaces?.[0]?.lng
                            ? {
                                lat: activePerson.frequentPlaces[0].lat,
                                lng: activePerson.frequentPlaces[0].lng,
                              }
                            : undefined
                      }
                      onSelectPlace={(payload) => setSosOverridePlace(payload)}
                      onSaveNewPlace={({ label, district, areaLabel, lat, lng }) => {
                        setSosOverridePlace({ district, areaLabel, lat, lng });
                        void handleAddPlaceToActivePerson({
                          id: `plc_${Date.now().toString(36)}`,
                          label,
                          district,
                          areaOrLandmark: areaLabel,
                          lat,
                          lng,
                        });
                      }}
                    />
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setSosSheetOpen(false);
                  void handleTriggerSos(
                    0,
                    sosOverridePlace
                      ? {
                          district: sosOverridePlace.district,
                          lat: sosOverridePlace.lat,
                          lng: sosOverridePlace.lng,
                        }
                      : undefined
                  );
                }}
                className="w-full min-h-[46px] rounded-full azure-pill-active text-xs font-semibold"
              >
                {isUrdu
                  ? 'آف لائن ابتدائی امداد اور قریبی ہسپتال کھولیں'
                  : 'Open First-Aid Checklist & Nearest Hospitals'}
              </button>
            </div>
          </div>
        )}

        <LegalComplianceModal
          isOpen={legalOpen}
          locale={locale}
          telemetryConsent={telemetryConsent}
          onChangeTelemetryConsent={handleToggleTelemetryConsent}
          onWipeLocalData={handleWipeAllVaultData}
          onClose={() => setLegalOpen(false)}
        />
      </div>
    </AppErrorBoundary>
  );
}
