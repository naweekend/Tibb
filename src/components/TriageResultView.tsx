import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertOctagon,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Info,
  Leaf,
  MapPin,
  Navigation,
  PhoneCall,
  Printer,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Square,
  Stethoscope,
  Volume2,
} from 'lucide-react';
import { AppLocale, I18N, URDU_AUDIO_SCRIPTS } from '../data/trilingual';
import {
  playClinicalChime,
  speakOfflineGuidance,
  stopOfflineSpeech,
  unlockOfflineAudio,
} from '../engine/audioFeedback';
import {
  GroundedExplanationResponse,
  generateVerifiedClinicalExplanation,
} from '../engine/localAiBridge';
import {
  KNOWLEDGE_BASE_META,
  StructuredGuidanceResult,
} from '../engine/offlineMedicalEngine';
import {
  EpisodeInput,
  FacilityRecord,
  TriageEvaluationResult,
  getAvailableDistricts,
  sortFacilities,
} from '../engine/triageEngine';
import type { FrequentPlace } from '../types/clinical';
import { OfflineLocationPinMap } from './OfflineLocationPinMap';
import { StabilizationTimers } from './StabilizationTimers';

interface TriageResultViewProps {
  input: EpisodeInput;
  result: TriageEvaluationResult;
  locale: AppLocale;
  frequentPlaces?: FrequentPlace[];
  onStartNewCheckup: () => void;
  onSaveNewPlace?: (place: FrequentPlace) => Promise<void> | void;
  onRecordAmrBlock?: () => void;
}

type ResultTab = 'OVERVIEW' | 'REMEDIES' | 'FIRST_AID';

const EMERGENCY_LINES = [
  { label: 'Rescue 1122', tel: '1122' },
  { label: 'Edhi 115', tel: '115' },
  { label: 'Chhipa 1020', tel: '1020' },
  { label: 'Sehat 1166', tel: '1166' },
];

const DISTRICTS = getAvailableDistricts();

export const TriageResultView: React.FC<TriageResultViewProps> = ({
  input,
  result,
  locale,
  frequentPlaces = [],
  onStartNewCheckup,
  onSaveNewPlace,
  onRecordAmrBlock,
}) => {
  const s = I18N[locale];
  const isUrdu = locale === 'ur';

  const [resultTab, setResultTab] = useState<ResultTab>(
    result.tier === 'RED' ? 'FIRST_AID' : 'OVERVIEW'
  );
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [aiResponse, setAiResponse] = useState<GroundedExplanationResponse | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [followUpQuery, setFollowUpQuery] = useState('');
  const [expandedConditionId, setExpandedConditionId] = useState<string | null>(null);
  const [kbScopeOpen, setKbScopeOpen] = useState(false);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioLang, setAudioLang] = useState<'ur-PK' | 'en-US'>(isUrdu ? 'ur-PK' : 'en-US');
  const hasAutoSpokenRedRef = useRef<string | null>(null);

  const structured = result.structuredGuidance as StructuredGuidanceResult | undefined;
  const topConditionMatch = structured?.matches?.[0];
  const topCondition = topConditionMatch?.condition;
  const topConditionId = topCondition?.id ?? null;
  const shouldAutoOpenStabilizer =
    result.tier === 'RED' ||
    topConditionId === 'cond_panic_episode_non_cardiac' ||
    topConditionId === 'cond_dka_diabetic_crisis';

  useEffect(() => {
    setResultTab(result.tier === 'RED' ? 'FIRST_AID' : 'OVERVIEW');
  }, [result.referralSlip.referralToken, result.tier]);

  useEffect(() => {
    if (structured?.matches?.[0]?.condition.id) {
      setExpandedConditionId(structured.matches[0].condition.id);
    }
  }, [structured]);

  // Nearest Hospitals + Public/Private Sector Filter + Pin Map Coords
  const [sectorFilter, setSectorFilter] = useState<'ALL' | 'PUBLIC' | 'PRIVATE'>('ALL');
  const [activeCoords, setActiveCoords] = useState<{ lat: number; lng: number } | undefined>(
    input.userCoords ??
      (frequentPlaces[0]?.lat && frequentPlaces[0]?.lng
        ? { lat: frequentPlaces[0].lat, lng: frequentPlaces[0].lng }
        : undefined)
  );
  const [selectedDistrict, setSelectedDistrict] = useState<string>(
    input.district ?? frequentPlaces[0]?.district ?? ''
  );
  const [selectedPlaceId, setSelectedPlaceId] = useState<string>(frequentPlaces[0]?.id ?? '');
  const [facilities, setFacilities] = useState<FacilityRecord[]>(result.recommendedFacilities);
  const [locationRequired, setLocationRequired] = useState<boolean>(result.locationRequired);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');

  useEffect(() => {
    const firstPlace = frequentPlaces[0];
    const initialCoords =
      input.userCoords ??
      (firstPlace && typeof firstPlace.lat === 'number' && typeof firstPlace.lng === 'number'
        ? { lat: firstPlace.lat, lng: firstPlace.lng }
        : undefined);
    const initialDist = input.district ?? firstPlace?.district ?? '';
    setActiveCoords(initialCoords);
    setSelectedDistrict(initialDist);
    setSelectedPlaceId(firstPlace?.id ?? '');

    if (initialCoords || initialDist) {
      const sorted = sortFacilities(
        result.tier,
        input.patient.ageMonths <= 60,
        initialCoords,
        initialDist || undefined,
        sectorFilter
      );
      setFacilities(sorted.facilities);
      setLocationRequired(sorted.locationRequired);
    } else {
      setFacilities(result.recommendedFacilities);
      setLocationRequired(result.locationRequired);
    }
  }, [result, frequentPlaces, input.patient.ageMonths, input.userCoords, input.district, sectorFilter]);

  const getGuidanceSpeechScript = (targetLang: 'ur-PK' | 'en-US'): string => {
    if (result.tier === 'RED') {
      if (targetLang === 'ur-PK') return URDU_AUDIO_SCRIPTS.emergencyRedirect;
      const aidTitle = result.emergencyFirstAid?.title_en;
      return aidTitle
        ? `Emergency alert: ${aidTitle}. Call 1122 immediately and follow the on-screen first aid steps.`
        : 'Red danger sign detected. Call 1122 immediately and follow first aid steps.';
    }
    if (targetLang === 'ur-PK') {
      return result.matchedHomeCare?.escalation_warning_ur ?? URDU_AUDIO_SCRIPTS.greenHomeCare;
    }
    if (topCondition) {
      return `Possible explanation: ${topCondition.name}. ${topCondition.whenToConsultDoctor}`;
    }
    return (
      result.matchedHomeCare?.escalation_warning_en ??
      'No immediate red emergency detected. Follow the safe supportive steps and seek a doctor if symptoms worsen.'
    );
  };

  const handleToggleAudio = async (langOverride?: 'ur-PK' | 'en-US') => {
    const nextLang = langOverride ?? audioLang;
    if (langOverride) setAudioLang(langOverride);
    if (audioPlaying && !langOverride) {
      stopOfflineSpeech();
      setAudioPlaying(false);
      return;
    }
    unlockOfflineAudio();
    setAudioPlaying(true);
    await speakOfflineGuidance(getGuidanceSpeechScript(nextLang), nextLang);
  };

  useEffect(() => {
    if (result.tier === 'RED' && hasAutoSpokenRedRef.current !== result.referralSlip.referralToken) {
      hasAutoSpokenRedRef.current = result.referralSlip.referralToken;
      playClinicalChime('emergency');
      const initialLang: 'ur-PK' | 'en-US' = isUrdu ? 'ur-PK' : 'en-US';
      setAudioLang(initialLang);
      setAudioPlaying(true);
      void speakOfflineGuidance(getGuidanceSpeechScript(initialLang), initialLang);
    }

    const payload = JSON.stringify(result.referralSlip);
    QRCode.toDataURL(payload, { margin: 1, width: 168 }).then(setQrDataUrl).catch(() => {});

    if (result.tier !== 'RED') {
      setAiLoading(true);
      generateVerifiedClinicalExplanation({
        ageMonths: input.patient.ageMonths,
        triageTier: result.tier,
        homeCare: result.matchedHomeCare,
        diseaseRef: result.matchedDiseaseRef,
      })
        .then((res) => setAiResponse(res))
        .finally(() => setAiLoading(false));
    }

    return () => {
      stopOfflineSpeech();
    };
  }, [input, result]);

  const applyHospitalLookup = (
    coords: { lat: number; lng: number } | undefined,
    district: string,
    sector: 'ALL' | 'PUBLIC' | 'PRIVATE' = sectorFilter
  ) => {
    setLocationError('');
    setActiveCoords(coords);
    setSelectedDistrict(district);
    if (!coords && !district) {
      setFacilities([]);
      setLocationRequired(true);
      return;
    }
    const sorted = sortFacilities(
      result.tier,
      input.patient.ageMonths <= 60,
      coords,
      district || undefined,
      sector
    );
    setFacilities(sorted.facilities);
    setLocationRequired(false);
  };

  const handleSelectSavedPlace = (place: FrequentPlace) => {
    setSelectedPlaceId(place.id);
    const coords =
      typeof place.lat === 'number' && typeof place.lng === 'number'
        ? { lat: place.lat, lng: place.lng }
        : undefined;
    applyHospitalLookup(coords, place.district);
  };

  const handleRequestGps = () => {
    setLocationError('');
    if (!navigator.geolocation) {
      setLocationError(
        isUrdu
          ? 'اس براؤزر میں GPS دستیاب نہیں۔ نقشے یا ضلع سے چنیں۔'
          : 'GPS unavailable. Choose city/street or drop a pin below.'
      );
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setSelectedPlaceId('');
        applyHospitalLookup(coords, selectedDistrict);
        setLocating(false);
      },
      () => {
        setLocating(false);
        setLocationError(
          isUrdu
            ? 'لوکیشن کی اجازت نہیں ملی۔ محفوظ مقام یا شہر/سڑک کا مینو استعمال کریں۔'
            : 'Location permission declined. Use saved places or the City/Town/Street selector below.'
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSectorChange = (nextSector: 'ALL' | 'PUBLIC' | 'PRIVATE') => {
    setSectorFilter(nextSector);
    if (activeCoords || selectedDistrict) {
      applyHospitalLookup(activeCoords, selectedDistrict, nextSector);
    }
  };

  const handleTestFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!followUpQuery.trim()) return;
    setAiLoading(true);
    const res = await generateVerifiedClinicalExplanation({
      ageMonths: input.patient.ageMonths,
      triageTier: result.tier,
      homeCare: result.matchedHomeCare,
      diseaseRef: result.matchedDiseaseRef,
      userQuery: followUpQuery,
    });
    setAiResponse(res);
    if (res.audit.amrBlocked) {
      onRecordAmrBlock?.();
    }
    setAiLoading(false);
  };

  const firstAid = result.emergencyFirstAid;

  return (
    <div dir={isUrdu ? 'rtl' : 'ltr'} className="space-y-5">
      {/* Top Tier Alert / Explanation Banner */}
      {result.tier === 'RED' ? (
        <div className="rounded-3xl bg-[#D92D45] text-white p-5 sm:p-7 space-y-4 shadow-lg">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertOctagon className="h-8 w-8 shrink-0 mt-0.5" strokeWidth={2} />
              <div>
                <p className="text-xs font-semibold tracking-wider uppercase opacity-90">
                  {s.redBannerLabel}
                </p>
                <h1
                  className={`font-display text-2xl sm:text-3xl font-semibold mt-1 ${
                    isUrdu ? 'font-urdu leading-[1.7]' : ''
                  }`}
                >
                  {s.redHeadline}
                </h1>
                <p
                  className={`text-sm opacity-95 mt-1 ${
                    isUrdu ? 'font-urdu text-base leading-[1.9]' : ''
                  }`}
                >
                  {s.redSubline}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => void handleToggleAudio()}
                className="min-h-[44px] px-3.5 rounded-full bg-white/20 hover:bg-white/30 text-xs font-semibold inline-flex items-center gap-1.5 tactile-press"
              >
                {audioPlaying ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-4 w-4" />}
                <span>{audioPlaying ? (isUrdu ? 'روکیں' : 'Stop') : s.urduAudio}</span>
              </button>
              <div className="inline-flex rounded-full bg-black/20 p-0.5 text-[11px] font-semibold">
                {(['en-US', 'ur-PK'] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => void handleToggleAudio(code)}
                    className={`min-h-[36px] px-2.5 rounded-full transition-colors ${
                      audioLang === code ? 'bg-white text-[#D92D45]' : 'text-white/85 hover:text-white'
                    }`}
                  >
                    {code === 'en-US' ? 'EN' : 'اردو'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {EMERGENCY_LINES.map((line) => (
              <a
                key={line.tel}
                href={`tel:${line.tel}`}
                className="min-h-[48px] rounded-xl bg-white text-[#D92D45] font-semibold text-xs px-3 flex items-center justify-center gap-2 hover:bg-rose-50 transition-colors"
              >
                <PhoneCall className="h-4 w-4" /> {line.label}
              </a>
            ))}
          </div>
        </div>
      ) : (
        <div
          className={`rounded-3xl border p-5 sm:p-7 ${
            result.tier === 'AMBER'
              ? 'border-amber-500/35 bg-amber-50/90 dark:bg-amber-950/35 text-[var(--ink)]'
              : 'glass-panel'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2
                className={`h-7 w-7 shrink-0 mt-0.5 ${
                  result.tier === 'AMBER'
                    ? 'text-[#D97706] dark:text-amber-400'
                    : 'text-[var(--accent)]'
                }`}
              />
              <div>
                <span className="text-xs font-semibold tracking-wider uppercase text-[var(--muted)]">
                  {result.tier === 'AMBER' ? s.amberBannerLabel : s.greenBannerLabel}
                </span>
                <h1 className="font-display text-2xl sm:text-3xl font-semibold mt-1">
                  {structured?.outcome === 'UNDETERMINED'
                    ? isUrdu
                      ? 'واضح مطابقت نہیں ملی — ڈاکٹر سے مشورہ کریں'
                      : 'Needs Doctor Assessment'
                    : topCondition
                      ? isUrdu
                        ? `ممکنہ وجہ: ${topCondition.name_ur}`
                        : `Possible Cause: ${topCondition.name}`
                      : isUrdu
                        ? result.matchedHomeCare?.title_ur ?? result.matchedDiseaseRef.title_ur
                        : result.matchedHomeCare?.title_en ?? result.matchedDiseaseRef.title_en}
                </h1>
                {!isUrdu && (topCondition || result.matchedHomeCare) && (
                  <p className="font-urdu urdu-safe text-base text-[var(--accent)] mt-1" dir="rtl">
                    {topCondition?.name_ur ?? result.matchedHomeCare?.title_ur}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => void handleToggleAudio()}
                className="min-h-[44px] px-3.5 rounded-full ui-btn-secondary text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                {audioPlaying ? (
                  <Square className="h-3.5 w-3.5 text-[var(--accent)]" />
                ) : (
                  <Volume2 className="h-4 w-4 text-[var(--accent)]" />
                )}
                <span>{audioPlaying ? (isUrdu ? 'روکیں' : 'Stop') : s.urduAudio}</span>
              </button>
              <div className="inline-flex rounded-full bg-[var(--surface-muted)] border border-[var(--border)] p-0.5 text-[11px] font-semibold">
                {(['en-US', 'ur-PK'] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => void handleToggleAudio(code)}
                    className={`min-h-[36px] px-2.5 rounded-full transition-colors ${
                      audioLang === code
                        ? 'azure-pill-active'
                        : 'text-[var(--muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {code === 'en-US' ? 'EN' : 'اردو'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {result.amberReasons.length > 0 && (
            <div className="mt-4 rounded-2xl border border-amber-500/30 bg-[var(--surface)] p-3.5 space-y-1">
              {result.amberReasons.map((reason) => (
                <p key={reason} className="text-xs sm:text-sm">
                  • {reason}
                </p>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3-Bar Digestible Navigation (Overview & Causes | Home Remedies | First Aid & Care) */}
      <div
        role="tablist"
        aria-label={isUrdu ? 'نتائج کے حصے' : 'Result Sections'}
        className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-[var(--surface-muted)] border border-[var(--border)]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={resultTab === 'OVERVIEW'}
          onClick={() => setResultTab('OVERVIEW')}
          className={`min-h-[48px] px-2.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
            resultTab === 'OVERVIEW'
              ? 'bg-[#2C194D] text-white shadow-sm'
              : 'text-[var(--muted)] hover:text-[var(--ink)]'
          }`}
        >
          <ClipboardList className="w-4 h-4 shrink-0" />
          <span className="truncate">{isUrdu ? 'جائزہ اور وجوہات' : 'Overview & Causes'}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={resultTab === 'REMEDIES'}
          onClick={() => setResultTab('REMEDIES')}
          className={`min-h-[48px] px-2.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
            resultTab === 'REMEDIES'
              ? 'bg-[#2C194D] text-white shadow-sm'
              : 'text-[var(--muted)] hover:text-[var(--ink)]'
          }`}
        >
          <Leaf className="w-4 h-4 shrink-0" />
          <span className="truncate">{isUrdu ? 'گھریلو علاج' : 'Home Remedies'}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={resultTab === 'FIRST_AID'}
          onClick={() => setResultTab('FIRST_AID')}
          className={`min-h-[48px] px-2.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
            resultTab === 'FIRST_AID'
              ? result.tier === 'RED'
                ? 'bg-[#D92D45] text-white shadow-sm'
                : 'bg-[#2C194D] text-white shadow-sm'
              : 'text-[var(--muted)] hover:text-[var(--ink)]'
          }`}
        >
          <Stethoscope className="w-4 h-4 shrink-0" />
          <span className="truncate">{isUrdu ? 'فرسٹ ایڈ و ہسپتال' : 'First Aid & Care'}</span>
        </button>
      </div>

      {/* BAR 1: OVERVIEW & CAUSES */}
      {resultTab === 'OVERVIEW' && (
        <div className="space-y-4">
          {structured?.conflictDetected && (
            <div className="rounded-2xl border border-[#D92D45]/35 bg-[#D92D45]/10 p-4 flex items-start gap-2.5 text-xs">
              <ShieldAlert className="h-4 w-4 text-[#D92D45] shrink-0 mt-0.5" />
              <p className={isUrdu ? 'font-urdu text-sm leading-relaxed' : 'leading-relaxed'}>
                {isUrdu ? structured.conflictExplanation_ur : structured.conflictExplanation_en}
              </p>
            </div>
          )}

          {structured?.blockedUnsafeInputNotice && (
            <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 flex items-start gap-2.5 text-xs">
              <ShieldAlert className="h-4 w-4 text-[#D97706] dark:text-amber-300 shrink-0 mt-0.5" />
              <p>{structured.blockedUnsafeInputNotice}</p>
            </div>
          )}

          {result.tier === 'RED' && (
            <div className="rounded-3xl border-2 border-[#D92D45]/30 bg-[var(--surface)] p-5 space-y-3">
              <div className="flex items-center gap-2 text-[#D92D45] font-semibold text-sm">
                <AlertOctagon className="w-5 h-5 shrink-0" />
                <span>
                  {isUrdu
                    ? 'ہنگامی خطرے کی علامات پائی گئی ہیں'
                    : 'Emergency Danger Signs Detected — Immediate Care Priority'}
                </span>
              </div>
              {result.redFlags.length > 0 && (
                <ul className="space-y-1 text-xs text-[var(--ink)]">
                  {result.redFlags.map((flag) => (
                    <li key={flag.code}>• {isUrdu ? flag.label_ur : flag.label_en}</li>
                  ))}
                </ul>
              )}
              <button
                type="button"
                onClick={() => setResultTab('FIRST_AID')}
                className="min-h-[44px] px-4 rounded-xl bg-[#D92D45] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <ShieldAlert className="w-4 h-4" />
                <span>{isUrdu ? 'فرسٹ ایڈ اور ہسپتال دیکھیں' : 'Open First Aid & Nearest Hospitals'}</span>
              </button>
            </div>
          )}

          {result.tier !== 'RED' && structured?.outcome === 'UNDETERMINED' && (
            <div className="glass-panel rounded-3xl p-5 space-y-2.5 border border-amber-500/30">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)]">
                <Info className="h-4 w-4 text-[var(--accent)]" />
                <span>
                  {isUrdu
                    ? 'آف لائن اصولوں میں واضح مطابقت نہیں ملی'
                    : 'No Clear Single Match — Safe Next Steps'}
                </span>
              </div>
              <p className={`text-sm leading-relaxed text-[var(--muted)] ${isUrdu ? 'font-urdu text-base' : ''}`}>
                {isUrdu ? structured.undeterminedReason_ur : structured.undeterminedReason_en}
              </p>
            </div>
          )}

          {/* Ranked Possible Condition Matches */}
          {result.tier !== 'RED' && structured && structured.matches.length > 0 && (
            <div className="glass-panel rounded-3xl p-5 space-y-3.5">
              <div className="space-y-1 border-b border-[var(--border)] pb-3">
                <h2 className={`font-display text-lg font-semibold ${isUrdu ? 'font-urdu text-xl' : ''}`}>
                  {isUrdu ? 'ممکنہ طبی وجوہات (حتمی تشخیص نہیں)' : 'Possible Explanations (Non-Diagnostic)'}
                </h2>
                <p className={`text-xs text-[var(--muted)] ${isUrdu ? 'font-urdu text-sm' : ''}`}>
                  {isUrdu ? structured.nonDiagnosticDisclaimer_ur : structured.nonDiagnosticDisclaimer_en}
                </p>
              </div>

              <div className="space-y-2.5">
                {structured.matches.map((item) => {
                  const c = item.condition;
                  const open = expandedConditionId === c.id;
                  return (
                    <div
                      key={c.id}
                      className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedConditionId(open ? null : c.id)}
                        aria-expanded={open}
                        className="w-full min-h-[48px] p-4 flex items-start justify-between gap-3 text-left"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-base font-semibold">
                              {isUrdu ? c.name_ur : c.name}
                            </span>
                            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] font-semibold">
                              {c.possibleSeverity}
                            </span>
                          </div>
                          <p className={`text-xs text-[var(--accent)] font-medium ${isUrdu ? 'font-urdu text-sm' : ''}`}>
                            {isUrdu ? item.nonDiagnosticIntro_ur : item.nonDiagnosticIntro_en}
                          </p>
                          <p className={`text-xs text-[var(--muted)] leading-relaxed ${isUrdu ? 'font-urdu text-sm' : ''}`}>
                            {isUrdu ? c.shortDescription_ur : c.shortDescription}
                          </p>
                        </div>
                        <ChevronDown
                          className={`h-4 w-4 text-[var(--muted)] shrink-0 mt-1 transition-transform ${
                            open ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      {open && (
                        <div className="px-4 pb-4 pt-2 border-t border-[var(--border)] space-y-3 text-xs">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div className="rounded-xl bg-[var(--surface-muted)] p-3 space-y-1">
                              <div className="font-semibold text-[var(--ink)]">
                                {isUrdu ? 'عام علامات' : 'Common Symptoms'}
                              </div>
                              <p className="text-[var(--muted)]">
                                {[...c.commonSymptoms, ...c.associatedSymptoms].join(' · ')}
                              </p>
                            </div>
                            <div className="rounded-xl bg-[var(--surface-muted)] p-3 space-y-1">
                              <div className="font-semibold text-[var(--ink)]">
                                {isUrdu ? 'خطرے کے عوامل' : 'Risk Factors'}
                              </div>
                              <p className="text-[var(--muted)]">{c.riskFactors.join(' · ')}</p>
                            </div>
                          </div>

                          <div className="rounded-xl border border-[var(--border)] p-3 space-y-1">
                            <div className="font-semibold text-[var(--ink)]">
                              {isUrdu ? 'خصوصی احتیاط (بچے، بزرگ، حمل)' : 'Special Precautions'}
                            </div>
                            <p>
                              <strong>{isUrdu ? 'بچے:' : 'Children:'}</strong> {c.specialPrecautions.children}
                            </p>
                            <p>
                              <strong>{isUrdu ? 'بزرگ:' : 'Older Adults:'}</strong> {c.specialPrecautions.olderAdults}
                            </p>
                            <p>
                              <strong>{isUrdu ? 'حمل:' : 'Pregnancy:'}</strong> {c.specialPrecautions.pregnancy}
                            </p>
                          </div>

                          <div className="text-[var(--muted)] flex flex-wrap items-center gap-2 pt-1">
                            <span>
                              Sources: {c.sources.map((src) => `${src.institution} (${src.year})`).join(', ')}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>Reviewed: {c.lastReviewedDate}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Offline Grounded Summary & Follow-Up Question */}
          {result.tier !== 'RED' && (
            <div className="glass-panel rounded-3xl p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[var(--accent)]" />
                  <h2 className="font-display text-base sm:text-lg font-semibold">
                    {s.verifiedExplanationTitle}
                  </h2>
                </div>
                {aiResponse && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {aiResponse.audit.passed ? s.groundTruthVerified : s.amrGuardTriggered}
                  </span>
                )}
              </div>

              {aiLoading ? (
                <p className="text-sm text-[var(--muted)]">{s.agentThinking}</p>
              ) : aiResponse ? (
                <div className="space-y-2.5 text-sm leading-relaxed">
                  <p className={isUrdu ? 'font-urdu text-base leading-[1.9]' : ''}>
                    {isUrdu
                      ? aiResponse.explanation_ur
                      : locale === 'roman'
                        ? aiResponse.explanation_roman
                        : aiResponse.explanation_en}
                  </p>
                  {!isUrdu && (
                    <p className="font-urdu urdu-safe text-sm text-[var(--muted)]" dir="rtl">
                      {aiResponse.explanation_ur}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--muted)] pt-1">
                    <span>{aiResponse.sourceCitation}</span>
                  </div>
                </div>
              ) : null}

              <form onSubmit={handleTestFollowUp} className="pt-3 border-t border-[var(--border)] flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  maxLength={160}
                  value={followUpQuery}
                  onChange={(e) => setFollowUpQuery(e.target.value)}
                  placeholder={s.followUpPlaceholder}
                  className="flex-1 min-h-[44px] ui-input px-3.5 text-sm"
                />
                <button
                  type="submit"
                  className="min-h-[44px] px-5 rounded-full azure-pill-active text-xs font-semibold whitespace-nowrap shrink-0 tactile-press"
                >
                  {s.followUpSubmitBtn}
                </button>
              </form>
            </div>
          )}

          {/* Knowledge Base Coverage Accordion */}
          <div className="glass-panel rounded-3xl p-4">
            <button
              type="button"
              onClick={() => setKbScopeOpen((o) => !o)}
              aria-expanded={kbScopeOpen}
              className="w-full min-h-[44px] flex items-center justify-between gap-2 text-xs font-semibold text-[var(--ink)]"
            >
              <span className="inline-flex items-center gap-1.5">
                <Info className="h-4 w-4 text-[var(--accent)]" />
                {isUrdu
                  ? 'آف لائن طبی علم کی حدود اور ذرائع'
                  : 'Offline Knowledge Base Sources & Limitations'}
              </span>
              <ChevronDown
                className={`h-4 w-4 text-[var(--muted)] transition-transform ${
                  kbScopeOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
            {kbScopeOpen && (
              <div className="pt-3 mt-2 border-t border-[var(--border)] space-y-2 text-xs text-[var(--muted)]">
                <ul className="space-y-1">
                  {(isUrdu
                    ? KNOWLEDGE_BASE_META.scopeAndLimitations_ur
                    : KNOWLEDGE_BASE_META.scopeAndLimitations_en
                  ).map((line) => (
                    <li key={line} className={isUrdu ? 'font-urdu text-sm leading-relaxed' : 'leading-relaxed'}>
                      • {line}
                    </li>
                  ))}
                </ul>
                <div className="pt-1">
                  <strong>{isUrdu ? 'مستند ذرائع:' : 'Clinical References:'}</strong>{' '}
                  {KNOWLEDGE_BASE_META.sources.join(' · ')} (Reviewed {KNOWLEDGE_BASE_META.lastReviewedDate})
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* BAR 2: HOME REMEDIES */}
      {resultTab === 'REMEDIES' && (
        <div className="space-y-4">
          {result.tier === 'RED' ? (
            <div className="rounded-3xl border-2 border-[#D92D45]/35 bg-[#D92D45]/8 p-6 space-y-3">
              <div className="flex items-center gap-2 text-[#D92D45] font-display text-lg font-semibold">
                <ShieldAlert className="w-5 h-5 shrink-0" />
                <span>
                  {isUrdu
                    ? 'ایمرجنسی میں گھریلو علاج محفوظ نہیں'
                    : 'No Home Remedies During Red Emergency Signs'}
                </span>
              </div>
              <p className="text-sm text-[var(--ink)] leading-relaxed">
                {isUrdu
                  ? 'موجودہ علامات فوری طبی توجہ کی متقاضی ہیں۔ براہِ کرم گھریلو ٹوٹکوں کے بجائے فوری فرسٹ ایڈ پر عمل کریں اور 1122 یا قریبی ہسپتال رجوع کریں۔'
                  : 'Current danger signs require immediate medical stabilization. Skip home remedies and follow the First Aid steps & 1122 emergency care.'}
              </p>
              <button
                type="button"
                onClick={() => setResultTab('FIRST_AID')}
                className="min-h-[44px] px-4 rounded-xl bg-[#D92D45] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Stethoscope className="w-4 h-4" />
                <span>{isUrdu ? 'فرسٹ ایڈ اور ہسپتال دیکھیں' : 'Go to First Aid & Hospitals'}</span>
              </button>
            </div>
          ) : (
            <>
              {/* Condition-Specific Safe Supportive Care */}
              {topCondition && (
                <div className="glass-panel rounded-3xl p-5 space-y-4">
                  <div className="space-y-1">
                    <h2 className={`font-display text-lg font-semibold ${isUrdu ? 'font-urdu text-xl' : ''}`}>
                      {isUrdu
                        ? `${topCondition.name_ur} — گھریلو دیکھ بھال`
                        : `${topCondition.name} — Safe Home Support`}
                    </h2>
                  </div>

                  {topCondition.safeHomeCare.applicable ? (
                    <ol className="space-y-2.5">
                      {(isUrdu ? topCondition.safeHomeCare.steps_ur : topCondition.safeHomeCare.steps_en).map(
                        (step, idx) => (
                          <li
                            key={step}
                            className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] px-3.5 py-2.5 text-sm flex items-start gap-2.5"
                          >
                            <span className="w-6 h-6 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] font-mono-tabular text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                              {idx + 1}
                            </span>
                            <span className={isUrdu ? 'font-urdu text-base leading-relaxed' : 'leading-relaxed'}>
                              {step}
                            </span>
                          </li>
                        )
                      )}
                    </ol>
                  ) : (
                    <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 space-y-1.5">
                      <div className="text-sm font-semibold text-[#D97706] dark:text-amber-300">
                        {isUrdu
                          ? 'کوئی محفوظ گھریلو علاج نہیں — طبی معائنہ ضروری ہے'
                          : 'No Safe Home Remedy — Clinical Evaluation Required'}
                      </div>
                      <p className="text-xs sm:text-sm text-[var(--ink)] leading-relaxed">
                        {isUrdu
                          ? topCondition.safeHomeCare.noteWhenNotApplicable_ur
                          : topCondition.safeHomeCare.noteWhenNotApplicable_en}
                      </p>
                    </div>
                  )}

                  {topCondition.avoidList.length > 0 && (
                    <div className="rounded-2xl border border-[#D92D45]/25 bg-[#D92D45]/5 p-4 space-y-1.5">
                      <div className="text-xs font-semibold text-[#D92D45]">
                        {isUrdu ? 'کن چیزوں سے پرہیز کریں' : 'What to Avoid'}
                      </div>
                      <ul className="space-y-1 text-xs text-[var(--ink)]">
                        {topCondition.avoidList.map((av) => (
                          <li key={av}>• {av}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* Protocol Home Remedies (Verified WHO/Pakistan Guidance) */}
              {result.matchedHomeCare && (
                <div className="glass-panel rounded-3xl p-5 space-y-4">
                  <div>
                    <h2 className={`font-display text-lg font-semibold ${isUrdu ? 'font-urdu text-xl' : ''}`}>
                      {s.homeCareStepsTitle}
                    </h2>
                    <p className="text-xs text-[var(--muted)] mt-0.5">
                      {result.matchedHomeCare.sourceCitation}
                    </p>
                  </div>

                  <ol className="space-y-3">
                    {result.matchedHomeCare.steps_en.map((step, i) => (
                      <li key={step} className="border-b border-[var(--border)] pb-3 last:border-0 last:pb-0">
                        <p className={`text-sm leading-relaxed ${isUrdu ? 'font-urdu text-base leading-[1.9]' : ''}`}>
                          <span className="font-mono-tabular font-semibold mr-2">{i + 1}.</span>
                          {isUrdu
                            ? result.matchedHomeCare?.steps_ur[i] ?? step
                            : locale === 'roman'
                              ? result.matchedHomeCare?.steps_roman[i] ?? step
                              : step}
                        </p>
                        {!isUrdu && result.matchedHomeCare?.steps_ur[i] && (
                          <p className="font-urdu urdu-safe text-sm text-[var(--muted)] mt-1" dir="rtl">
                            {result.matchedHomeCare.steps_ur[i]}
                          </p>
                        )}
                      </li>
                    ))}
                  </ol>

                  <div className="rounded-2xl border border-[#D92D45]/25 bg-[#D92D45]/5 p-4 space-y-1.5">
                    {(isUrdu
                      ? result.matchedHomeCare.contraindications_ur
                      : result.matchedHomeCare.contraindications_en
                    ).map((c) => (
                      <p key={c} className={`text-xs text-[#D92D45] ${isUrdu ? 'font-urdu text-sm' : ''}`}>
                        • {c}
                      </p>
                    ))}
                    <p className={`text-xs font-medium text-[var(--ink)] pt-1 ${isUrdu ? 'font-urdu text-sm' : ''}`}>
                      {isUrdu
                        ? result.matchedHomeCare.escalation_warning_ur
                        : result.matchedHomeCare.escalation_warning_en}
                    </p>
                  </div>
                </div>
              )}

              {!topCondition && !result.matchedHomeCare && (
                <div className="glass-panel rounded-3xl p-5 text-sm text-[var(--muted)]">
                  {isUrdu
                    ? 'آرام کریں، صاف پانی یا ORS کے چھوٹے گھونٹ لیں، اور علامات بڑھنے پر ڈاکٹر سے رجوع کریں۔'
                    : 'Rest, keep hydrated with clean water or ORS sips, avoid unprescribed medicines, and consult a qualified doctor if symptoms persist.'}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* BAR 3: FIRST AID & CARE (First-Aid Steps, Live Visual Pacers, Referral QR, Nearest Hospitals) */}
      {resultTab === 'FIRST_AID' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-4">
            {/* Immediate Emergency First-Aid Card */}
            {result.tier === 'RED' && firstAid && (
              <div className="rounded-3xl border-2 border-[#D92D45]/30 bg-[var(--surface)] p-5 sm:p-6 space-y-4">
                <div className="border-b border-[var(--border)] pb-3">
                  <h2
                    className={`font-display text-xl font-semibold text-[#D92D45] ${
                      isUrdu ? 'font-urdu text-2xl' : ''
                    }`}
                  >
                    {s.firstAidDoNowTitle}
                  </h2>
                  <p className="text-xs text-[var(--muted)] mt-0.5">
                    {isUrdu ? firstAid.title_ur : firstAid.title_en} · {firstAid.sourceCitation}
                  </p>
                </div>

                <ol className="space-y-3">
                  {firstAid.do_now_en.map((step, i) => (
                    <li key={step} className="border-b border-[var(--border)] pb-3 last:border-0 last:pb-0">
                      <p
                        className={`text-sm font-medium leading-relaxed ${
                          isUrdu ? 'font-urdu text-base leading-[1.9]' : ''
                        }`}
                      >
                        <span className="font-mono-tabular font-bold text-[#D92D45] mr-2">
                          {i + 1}.
                        </span>
                        {isUrdu ? firstAid.do_now_ur[i] : step}
                      </p>
                      {!isUrdu && firstAid.do_now_ur[i] && (
                        <p className="font-urdu urdu-safe text-sm text-[var(--muted)] mt-1" dir="rtl">
                          {firstAid.do_now_ur[i]}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>

                <div className="rounded-2xl border border-[#D92D45]/25 bg-[#D92D45]/5 p-4 space-y-1.5">
                  <p className="text-xs font-semibold text-[#D92D45] flex items-center gap-1.5">
                    <ShieldAlert className="h-4 w-4 shrink-0" /> {s.firstAidDoNotTitle}
                  </p>
                  {(isUrdu ? firstAid.do_not_ur : firstAid.do_not_en).map((item) => (
                    <p
                      key={item}
                      className={`text-xs text-[var(--ink)] ${
                        isUrdu ? 'font-urdu text-sm leading-[1.8]' : ''
                      }`}
                    >
                      • {item}
                    </p>
                  ))}
                </div>
              </div>
            )}

            {/* Visual Live First-Aid Pacer Suite (CPR, Breath, Sugar, Calm) */}
            <StabilizationTimers
              emergencyCategory={result.emergencyFirstAid?.id ?? null}
              conditionId={topConditionId}
              lang={isUrdu ? 'ur' : 'en'}
              defaultCollapsed={!shouldAutoOpenStabilizer}
            />

            {/* Doctor Consultation & Escalation Rules */}
            {topCondition && (
              <div className="glass-panel rounded-3xl p-5 space-y-2.5 text-xs sm:text-sm">
                <div className="font-display text-base font-semibold text-[var(--ink)]">
                  {isUrdu ? 'ڈاکٹر سے رجوع کرنے کی علامات' : 'When to Seek Medical Care'}
                </div>
                <div>
                  <strong>{isUrdu ? 'ڈاکٹر سے مشورہ:' : 'Consult Doctor:'}</strong>{' '}
                  {topCondition.whenToConsultDoctor}
                </div>
                <div>
                  <strong>{isUrdu ? 'فوری کلینک:' : 'Urgent Care:'}</strong>{' '}
                  {topCondition.whenUrgentCare}
                </div>
                <div className="text-[#D92D45] font-medium">
                  <strong>{isUrdu ? 'ایمرجنسی 1122:' : 'Emergency 1122:'}</strong>{' '}
                  {topCondition.whenEmergencyServices}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 space-y-4">
            {/* Referral QR Slip */}
            <div className="glass-panel rounded-3xl p-5">
              <h2 className="font-display text-base sm:text-lg font-semibold">{s.qrSlipTitle}</h2>
              <p className="text-xs text-[var(--muted)] mt-0.5">{s.qrSlipSubline}</p>

              <div className="mt-3.5 flex items-center gap-4">
                <div className="w-28 h-28 rounded-xl border border-[var(--border)] bg-white p-2 flex items-center justify-center shrink-0">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt="Offline Referral QR Code"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <span className="text-xs text-[var(--muted)]">QR...</span>
                  )}
                </div>
                <div className="space-y-1 text-xs">
                  <div className="font-mono-tabular font-semibold text-sm">
                    {result.referralSlip.referralToken}
                  </div>
                  <div>
                    Tier: <strong>{result.referralSlip.tier}</strong>
                  </div>
                  <div>
                    Age: <span className="font-mono-tabular">{result.referralSlip.ageBracket}</span>
                  </div>
                  <div>
                    Flag: <span className="font-mono-tabular">{result.referralSlip.primaryFlag}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Nearest Public & Private Hospitals + Cascading Address Menu / Map */}
            <div className="glass-panel rounded-3xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-base sm:text-lg font-semibold">
                  {s.nearestFacilitiesTitle}
                </h2>
                <div className="flex items-center gap-1 rounded-xl bg-[var(--surface-muted)] p-1 border border-[var(--border)]">
                  {(['ALL', 'PUBLIC', 'PRIVATE'] as const).map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => handleSectorChange(sec)}
                      className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold transition-colors ${
                        sectorFilter === sec
                          ? 'azure-pill-active'
                          : 'text-[var(--muted)] hover:text-[var(--ink)]'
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
              </div>

              {frequentPlaces.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                    {isUrdu ? 'محفوظ مقامات (آف لائن)' : 'Saved Places (Offline)'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {frequentPlaces.map((pl) => (
                      <button
                        key={pl.id}
                        type="button"
                        onClick={() => handleSelectSavedPlace(pl)}
                        className={`min-h-[40px] px-3.5 rounded-full text-xs font-medium border transition-colors ${
                          selectedPlaceId === pl.id
                            ? 'azure-pill-active border-transparent font-semibold'
                            : 'ui-btn-secondary'
                        }`}
                      >
                        {pl.label} · {pl.district}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <OfflineLocationPinMap
                compact={true}
                showHospitalPreview={false}
                lang={isUrdu ? 'ur' : 'en'}
                selectedDistrict={selectedDistrict}
                selectedCoords={activeCoords}
                onSelectPlace={({ district, lat, lng }) => {
                  setSelectedPlaceId('');
                  applyHospitalLookup({ lat, lng }, district);
                }}
                onSaveNewPlace={
                  onSaveNewPlace
                    ? ({ label, district, areaLabel, lat, lng }) => {
                        void onSaveNewPlace({
                          id: `plc_${Date.now().toString(36)}`,
                          label,
                          district,
                          areaOrLandmark: areaLabel,
                          lat,
                          lng,
                        });
                      }
                    : undefined
                }
              />

              <div className="rounded-2xl bg-[var(--surface-muted)] p-3.5 space-y-2.5 border border-[var(--border)]">
                {locationRequired && (
                  <div>
                    <p className="text-xs font-semibold text-[var(--ink)]">{s.locationRequiredTitle}</p>
                    <p className="text-xs text-[var(--muted)] mt-0.5">{s.locationRequiredBody}</p>
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={locating}
                    onClick={handleRequestGps}
                    className="flex-1 min-h-[44px] px-4 rounded-full azure-pill-active text-xs font-semibold inline-flex items-center justify-center gap-2 tactile-press"
                  >
                    <Navigation className="h-3.5 w-3.5" /> {locating ? s.locatingGps : s.useGpsBtn}
                  </button>
                  <select
                    value={DISTRICTS.includes(selectedDistrict) ? selectedDistrict : ''}
                    onChange={(e) => {
                      setSelectedPlaceId('');
                      applyHospitalLookup(undefined, e.target.value);
                    }}
                    aria-label={s.orChooseArea}
                    className="flex-1 min-h-[44px] ui-input px-3 text-xs"
                  >
                    <option value="">{s.allDistrictsOption}</option>
                    {DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                {locationError && (
                  <p className="text-xs text-[#D97706] dark:text-amber-300">{locationError}</p>
                )}
              </div>

              {!locationRequired && facilities.length > 0 && (
                <div className="space-y-3 pt-1">
                  {facilities.slice(0, 5).map((fac) => (
                    <div
                      key={fac.id}
                      className="border-b border-[var(--border)] pb-3 last:border-0 last:pb-0 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                          {fac.sectorType === 'PRIVATE'
                            ? isUrdu ? 'نجی' : 'Private'
                            : isUrdu ? 'سرکاری' : 'Public'}
                          {fac.emergency24x7 ? ' · 24/7' : ''}
                        </div>
                        <div className="text-sm font-semibold">{isUrdu ? fac.name_ur : fac.name_en}</div>
                        {!isUrdu && (
                          <div className="font-urdu urdu-safe text-xs text-[var(--muted)]" dir="rtl">
                            {fac.name_ur}
                          </div>
                        )}
                        <div className="mt-1 flex items-center gap-2 text-xs text-[var(--muted)]">
                          <MapPin className="h-3 w-3 shrink-0" />
                          <span className="truncate">
                            {fac.tehsil}, {fac.district}
                          </span>
                          {typeof fac.distanceKm === 'number' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-tabular font-semibold text-[var(--accent)]">
                                {fac.distanceKm} km
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                      <a
                        href={`tel:${fac.phone}`}
                        className="min-h-[44px] px-3.5 rounded-full azure-pill-active text-xs font-medium inline-flex items-center gap-1 shrink-0 tactile-press"
                      >
                        <PhoneCall className="h-3 w-3" /> {s.callBtn}
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Bottom Print & Reset Actions */}
      <div className="flex flex-col sm:flex-row gap-3 no-print pt-1">
        <button
          type="button"
          onClick={() => window.print()}
          className="flex-1 min-h-[48px] rounded-full azure-pill-active text-sm font-semibold inline-flex items-center justify-center gap-2 tactile-press"
        >
          <Printer className="h-4 w-4" /> {s.printSummaryBtn}
        </button>
        <button
          type="button"
          onClick={onStartNewCheckup}
          className="flex-1 min-h-[48px] rounded-full ui-btn-secondary text-sm font-semibold inline-flex items-center justify-center gap-2 tactile-press"
        >
          <RotateCcw className="h-4 w-4" /> {s.startNewCheckupBtn}
        </button>
      </div>
    </div>
  );
};
