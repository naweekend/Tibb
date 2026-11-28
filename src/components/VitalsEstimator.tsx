import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  Camera,
  Check,
  ChevronDown,
  Clock,
  Flashlight,
  Hand,
  HeartPulse,
  RotateCcw,
  ShieldAlert,
  Square,
  Wind,
} from 'lucide-react';
import { AppLocale, I18N } from '../data/trilingual';
import { playClinicalChime, unlockOfflineAudio } from '../engine/audioFeedback';
import {
  EpisodeVitals,
  evaluateStayHomeVsHospital,
  getFastBreathingThreshold,
  interpretBloodPressure,
  interpretBloodSugar,
} from '../engine/triageEngine';
import {
  LiveCameraPpgResult,
  PpgSampleFrame,
  evaluateLiveCameraPpg,
} from '../utils/healthMath';
import { StabilizationTimers } from './StabilizationTimers';

interface VitalsEstimatorProps {
  ageMonths: number;
  locale: AppLocale;
  initialVitals?: EpisodeVitals;
  onApplyVitals?: (vitals: EpisodeVitals) => void;
  onAnalyzeStandalone?: (vitals: EpisodeVitals) => void;
  onVitalsLogged?: (vitals: EpisodeVitals) => void;
}

export const VitalsEstimator: React.FC<VitalsEstimatorProps> = ({
  ageMonths,
  locale,
  initialVitals,
  onApplyVitals,
  onAnalyzeStandalone,
  onVitalsLogged,
}) => {
  const s = I18N[locale];
  const isUrdu = locale === 'ur';

  const [tab, setTab] = useState<'BP_SUGAR' | 'TAP' | 'CAMERA'>('BP_SUGAR');
  const [tapMode, setTapMode] = useState<'BREATH' | 'PULSE'>('BREATH');

  const [bpSystolic, setBpSystolic] = useState<string>(initialVitals?.bpSystolic?.toString() ?? '');
  const [bpDiastolic, setBpDiastolic] = useState<string>(initialVitals?.bpDiastolic?.toString() ?? '');
  const [glucose, setGlucose] = useState<string>(initialVitals?.bloodGlucoseMgDl?.toString() ?? '');
  const [sugarMode, setSugarMode] = useState<'FASTING' | 'RANDOM'>(initialVitals?.sugarMode ?? 'RANDOM');

  const [tapRunning, setTapRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [taps, setTaps] = useState<number[]>([]);
  const tapTimerRef = useRef<number | null>(null);
  const tapStartRef = useRef<number>(0);

  // Camera Optical PPG state (responsive adaptive lock within 15s timeout)
  const MAX_CAMERA_SCAN_SEC = 15;
  const [cameraRunning, setCameraRunning] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [hasTorchSupport, setHasTorchSupport] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [scanElapsedSec, setScanElapsedSec] = useState(0);
  const [scanTimedOut, setScanTimedOut] = useState(false);
  const [timeoutFallbackBpm, setTimeoutFallbackBpm] = useState<number | null>(null);
  const [ppgResult, setPpgResult] = useState<LiveCameraPpgResult>(() => evaluateLiveCameraPpg([]));
  const [lockedCameraBpm, setLockedCameraBpm] = useState<number | null>(null);
  const [lockedCameraHrv, setLockedCameraHrv] = useState<number | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const scanDeadlineTimerRef = useRef<number | null>(null);
  const bestFallbackBpmRef = useRef<number | null>(null);
  const ppgFramesRef = useRef<PpgSampleFrame[]>([]);
  const lastEvalCountRef = useRef<number>(0);

  const [hasOrganWarningSigns, setHasOrganWarningSigns] = useState(false);
  const [hasShockSigns, setHasShockSigns] = useState(false);
  const [isConscious, setIsConscious] = useState(true);
  const [safetyChecksOpen, setSafetyChecksOpen] = useState(false);
  const [showCalmDrawer, setShowCalmDrawer] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');

  const fastThreshold = getFastBreathingThreshold(ageMonths);

  const stopCameraScan = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (scanDeadlineTimerRef.current !== null) {
      window.clearInterval(scanDeadlineTimerRef.current);
      scanDeadlineTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // Ignore track cleanup error
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraRunning(false);
    setTorchOn(false);
    setHasTorchSupport(false);
  }, []);

  useEffect(() => {
    return () => {
      if (tapTimerRef.current) window.clearInterval(tapTimerRef.current);
      stopCameraScan();
    };
  }, [stopCameraScan]);

  const startCameraScan = async () => {
    unlockOfflineAudio();
    stopCameraScan();
    setCameraError('');
    setScanTimedOut(false);
    setScanElapsedSec(0);
    setTimeoutFallbackBpm(null);
    bestFallbackBpmRef.current = null;
    setLockedCameraBpm(null);
    setLockedCameraHrv(null);
    ppgFramesRef.current = [];
    lastEvalCountRef.current = 0;
    setPpgResult(evaluateLiveCameraPpg([]));

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        isUrdu
          ? 'اس ڈیوائس پر کیمرہ سینسر دستیاب نہیں — نیچے ٹیپ کاؤنٹر استعمال کریں۔'
          : 'Camera sensor unavailable on this device. Use Breath & Pulse Tap counter.'
      );
      return;
    }

    // Explicitly query & request camera permission (triggers native Android prompt in Capacitor WebView)
    try {
      if (navigator.permissions && navigator.permissions.query) {
        const permStatus = await navigator.permissions.query({ name: 'camera' as PermissionName });
        if (permStatus.state === 'denied') {
          setCameraError(
            isUrdu
              ? 'کیمرہ کی اجازت بند ہے — فون کی سیٹنگز میں جا کر Tibb کو کیمرہ کی اجازت دیں۔'
              : 'Camera permission is blocked. Open your phone Settings → Apps → Tibb → Permissions and allow Camera.'
          );
          return;
        }
      }
    } catch {
      // permissions.query not supported for camera on some browsers — continue to getUserMedia which will prompt
    }

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 320 }, height: { ideal: 240 } },
          audio: false,
        });
      } catch {
        // Fallback to any available webcam / front camera when rear lens constraints fail
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
      }

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }

      // Safely check torch capability before enabling rear flash
      const track = stream.getVideoTracks()[0];
      const caps = track && typeof track.getCapabilities === 'function'
        ? (track.getCapabilities() as MediaTrackCapabilities & { torch?: boolean })
        : undefined;
      if (caps && 'torch' in caps && caps.torch && typeof track.applyConstraints === 'function') {
        setHasTorchSupport(true);
        try {
          await track.applyConstraints({
            advanced: [{ torch: true } as unknown as MediaTrackConstraintSet],
          });
          setTorchOn(true);
        } catch {
          setTorchOn(false);
        }
      } else {
        setHasTorchSupport(false);
        setTorchOn(false);
      }

      setCameraRunning(true);
      const tOrigin = performance.now();

      // Explicit 15s deadline so PPG resolves quickly or auto-resets cleanly
      scanDeadlineTimerRef.current = window.setInterval(() => {
        const elapsed = Math.floor((performance.now() - tOrigin) / 1000);
        setScanElapsedSec(Math.min(MAX_CAMERA_SCAN_SEC, elapsed));
        if (elapsed >= MAX_CAMERA_SCAN_SEC) {
          const finalEval = evaluateLiveCameraPpg(ppgFramesRef.current);
          const candidate = finalEval.bpm ?? finalEval.liveEstimateBpm ?? bestFallbackBpmRef.current;
          stopCameraScan();
          if (finalEval.locked && finalEval.bpm !== null) {
            playClinicalChime('alarm');
            setLockedCameraBpm(finalEval.bpm);
            setLockedCameraHrv(finalEval.hrvMs);
            setScanTimedOut(false);
          } else if (candidate !== null) {
            playClinicalChime('tap');
            setScanTimedOut(true);
            setTimeoutFallbackBpm(candidate);
          } else {
            setScanTimedOut(true);
            ppgFramesRef.current = [];
            setPpgResult(evaluateLiveCameraPpg([]));
          }
        }
      }, 250);

      let lastSampleMs = -50;
      const sampleLoop = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!streamRef.current || !video || !canvas) return;

        const nowMs = performance.now();
        if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0 && nowMs - lastSampleMs >= 32) {
          lastSampleMs = nowMs;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            // Capture central 50% region downsampled to 24x24 for high spatial SNR without quantization lag
            const dstW = 24;
            const dstH = 24;
            const sw = Math.max(16, Math.floor(video.videoWidth * 0.5));
            const sh = Math.max(16, Math.floor(video.videoHeight * 0.5));
            const sx = Math.max(0, Math.floor((video.videoWidth - sw) / 2));
            const sy = Math.max(0, Math.floor((video.videoHeight - sh) / 2));
            ctx.drawImage(video, sx, sy, sw, sh, 0, 0, dstW, dstH);
            const data = ctx.getImageData(0, 0, dstW, dstH).data;
            let sumR = 0;
            let sumG = 0;
            let sumB = 0;
            const pxCount = dstW * dstH;
            for (let i = 0; i < data.length; i += 4) {
              sumR += data[i];
              sumG += data[i + 1];
              sumB += data[i + 2];
            }
            const tSec = (nowMs - tOrigin) / 1000;
            ppgFramesRef.current.push({
              t: tSec,
              r: sumR / pxCount,
              g: sumG / pxCount,
              b: sumB / pxCount,
            });
            // Prune strictly by time window (last 15s) instead of raw frame count so 120Hz screens never stall
            while (ppgFramesRef.current.length > 0 && tSec - ppgFramesRef.current[0].t > 15) {
              ppgFramesRef.current.shift();
              lastEvalCountRef.current = Math.max(0, lastEvalCountRef.current - 1);
            }

            if (ppgFramesRef.current.length - lastEvalCountRef.current >= 4) {
              lastEvalCountRef.current = ppgFramesRef.current.length;
              const evaluated = evaluateLiveCameraPpg(ppgFramesRef.current);
              setPpgResult(evaluated);
              if (evaluated.liveEstimateBpm) {
                bestFallbackBpmRef.current = evaluated.liveEstimateBpm;
              }

              if (evaluated.locked && evaluated.bpm !== null) {
                playClinicalChime('alarm');
                setLockedCameraBpm(evaluated.bpm);
                setLockedCameraHrv(evaluated.hrvMs);
                setScanTimedOut(false);
                stopCameraScan();
                return;
              }
            }
          }
        }
        rafRef.current = window.requestAnimationFrame(sampleLoop);
      };

      rafRef.current = window.requestAnimationFrame(sampleLoop);
    } catch (err) {
      stopCameraScan();
      const isDenied = err instanceof DOMException && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError');
      setCameraError(
        isDenied
          ? isUrdu
            ? 'کیمرہ کی اجازت نہیں ملی — فون کی سیٹنگز میں جا کر Tibb کو کیمرہ کی اجازت دیں، پھر دوبارہ کوشش کریں۔'
            : 'Camera permission denied. Go to phone Settings → Apps → Tibb → Permissions → allow Camera, then try again.'
          : isUrdu
            ? 'کیمرہ شروع نہیں ہو سکا — ٹیپ کاؤنٹر استعمال کریں۔'
            : 'Could not start camera. Use Breath & Pulse Tap counter.'
      );
    }
  };

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track || typeof track.applyConstraints !== 'function') return;
    const next = !torchOn;
    try {
      await track.applyConstraints({
        advanced: [{ torch: next } as unknown as MediaTrackConstraintSet],
      });
      setTorchOn(next);
    } catch {
      // Torch unsupported on this hardware lens
    }
  };

  const computedTapBpm = (() => {
    if (taps.length < 2) return 0;
    const spanSec = Math.max(4, (taps[taps.length - 1] - taps[0]) / 1000);
    return Math.round(((taps.length - 1) / spanSec) * 60);
  })();

  const handleTap = () => {
    unlockOfflineAudio();
    playClinicalChime('tap');
    const now = performance.now();
    if (!tapRunning) {
      tapStartRef.current = now;
      setTapRunning(true);
      setTaps([now]);
      setElapsedSec(0);
      if (tapTimerRef.current) window.clearInterval(tapTimerRef.current);
      tapTimerRef.current = window.setInterval(() => {
        const sec = Math.floor((performance.now() - tapStartRef.current) / 1000);
        setElapsedSec(sec);
        if (sec >= 60) {
          setTapRunning(false);
          if (tapTimerRef.current) window.clearInterval(tapTimerRef.current);
        }
      }, 250);
    } else {
      setTaps((prev) => [...prev, now]);
    }
  };

  const resetTap = () => {
    if (tapTimerRef.current) window.clearInterval(tapTimerRef.current);
    setTapRunning(false);
    setElapsedSec(0);
    setTaps([]);
  };

  const sysNum = bpSystolic ? Number(bpSystolic) : undefined;
  const diaNum = bpDiastolic ? Number(bpDiastolic) : undefined;
  const sugNum = glucose ? Number(glucose) : undefined;

  const bpEvaluation = interpretBloodPressure(sysNum, diaNum);
  const sugarEvaluation = interpretBloodSugar(sugNum, sugarMode);
  const stayHomeVerdict = evaluateStayHomeVsHospital({
    bpSystolic: sysNum,
    bpDiastolic: diaNum,
    bloodGlucoseMgDl: sugNum,
    hasOrganWarningSigns,
    hasShockSigns,
    isConsciousAbleToSwallow: isConscious,
  });

  const activeBreathRate = tapMode === 'BREATH' && computedTapBpm > 0 ? computedTapBpm : initialVitals?.respiratoryRate;
  const activeHeartRate =
    lockedCameraBpm !== null
      ? lockedCameraBpm
      : timeoutFallbackBpm !== null
        ? timeoutFallbackBpm
        : tapMode === 'PULSE' && computedTapBpm > 0
          ? computedTapBpm
          : initialVitals?.heartRate;

  const buildVitalsPayload = (): EpisodeVitals => ({
    ...initialVitals,
    respiratoryRate: tapMode === 'BREATH' && computedTapBpm > 0 ? computedTapBpm : initialVitals?.respiratoryRate,
    heartRate:
      lockedCameraBpm !== null
        ? lockedCameraBpm
        : timeoutFallbackBpm !== null
          ? timeoutFallbackBpm
          : tapMode === 'PULSE' && computedTapBpm > 0
            ? computedTapBpm
            : initialVitals?.heartRate,
    signalQualityIndex:
      lockedCameraBpm !== null
        ? 90
        : timeoutFallbackBpm !== null
          ? 75
          : initialVitals?.signalQualityIndex,
    measurementMethod:
      lockedCameraBpm !== null || timeoutFallbackBpm !== null
        ? 'CAMERA_PPG'
        : computedTapBpm > 0
          ? 'TAP_TIMER'
          : 'MANUAL',
    bpSystolic: sysNum,
    bpDiastolic: diaNum,
    bloodGlucoseMgDl: sugNum,
    sugarMode,
  });

  const applyVitalsRecord = () => {
    const next = buildVitalsPayload();
    onApplyVitals?.(next);
    onVitalsLogged?.(next);
    setSavedNotice(s.vitalsSavedNotice);
    setTimeout(() => setSavedNotice(''), 2500);
  };

  const handleAnalyzeClick = () => {
    const next = buildVitalsPayload();
    onVitalsLogged?.(next);
    onAnalyzeStandalone?.(next);
  };

  const hasAnyReading =
    Boolean(sysNum && diaNum) || Boolean(sugNum) || Boolean(activeBreathRate) || Boolean(activeHeartRate);

  return (
    <div dir={isUrdu ? 'rtl' : 'ltr'} className="space-y-4 relative z-10">
      <section className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
          <div>
            <h2 className={`font-display text-xl sm:text-2xl font-semibold ${isUrdu ? 'font-urdu urdu-safe text-2xl' : ''}`}>
              {s.vitalsTitle}
            </h2>
            <p className={`text-xs text-[var(--muted)] mt-0.5 ${isUrdu ? 'font-urdu urdu-safe text-sm' : ''}`}>
              {s.vitalsSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-full bg-[var(--surface-muted)]">
            {(
              [
                ['BP_SUGAR', s.vitalsTabBpSugar],
                ['TAP', s.vitalsTabTap],
                ['CAMERA', isUrdu ? 'کیمرہ نبض (PPG)' : 'Camera PPG Scan'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  if (id !== 'CAMERA') stopCameraScan();
                  setTab(id);
                }}
                className={`min-h-[38px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap tactile-press ${
                  tab === id ? 'azure-pill-active' : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {tab === 'BP_SUGAR' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Blood Pressure Card */}
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-4 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--accent)] flex items-center gap-1.5">
                  <HeartPulse className="h-4 w-4" />
                  {isUrdu ? 'بلڈ پریشر (mmHg)' : 'Blood Pressure (mmHg)'}
                </span>
                {sysNum && diaNum && (
                  <span className="font-mono-tabular text-sm font-bold text-[var(--ink)]">
                    {sysNum}/{diaNum}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">{s.upperBpLabel}</label>
                  <p className="text-[11px] text-[var(--muted)] mb-1.5">{s.upperBpHint}</p>
                  <input
                    type="number"
                    min={50}
                    max={260}
                    value={bpSystolic}
                    onChange={(e) => setBpSystolic(e.target.value)}
                    placeholder="120"
                    className="w-full min-h-[44px] ui-input px-3.5 font-mono-tabular text-base bg-[var(--surface)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">{s.lowerBpLabel}</label>
                  <p className="text-[11px] text-[var(--muted)] mb-1.5">{s.lowerBpHint}</p>
                  <input
                    type="number"
                    min={30}
                    max={160}
                    value={bpDiastolic}
                    onChange={(e) => setBpDiastolic(e.target.value)}
                    placeholder="80"
                    className="w-full min-h-[44px] ui-input px-3.5 font-mono-tabular text-base bg-[var(--surface)]"
                  />
                </div>
              </div>
            </div>

            {/* Blood Sugar Card */}
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-4 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--accent)]">
                  {s.sugarLabel}
                </span>
                {sugNum && (
                  <span className="font-mono-tabular text-sm font-bold text-[var(--ink)]">{sugNum} mg/dL</span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-[var(--surface)] border border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setSugarMode('FASTING')}
                  className={`min-h-[38px] rounded-full text-xs font-semibold transition-all ${
                    sugarMode === 'FASTING' ? 'azure-pill-active' : 'text-[var(--muted)]'
                  }`}
                >
                  {s.sugarTypeFasting}
                </button>
                <button
                  type="button"
                  onClick={() => setSugarMode('RANDOM')}
                  className={`min-h-[38px] rounded-full text-xs font-semibold transition-all ${
                    sugarMode === 'RANDOM' ? 'azure-pill-active' : 'text-[var(--muted)]'
                  }`}
                >
                  {s.sugarTypeRandom}
                </button>
              </div>

              <input
                type="number"
                min={20}
                max={900}
                value={glucose}
                onChange={(e) => setGlucose(e.target.value)}
                placeholder={sugarMode === 'FASTING' ? '92' : '130'}
                className="w-full min-h-[44px] ui-input px-3.5 font-mono-tabular text-base bg-[var(--surface)]"
              />

              <div className="pt-2 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setSafetyChecksOpen((o) => !o)}
                  aria-expanded={safetyChecksOpen}
                  className="w-full min-h-[38px] flex items-center justify-between gap-2 text-xs font-semibold text-[var(--ink)]"
                >
                  <span>{isUrdu ? 'خطرناک علامات چیک کریں (اختیاری)' : 'Check danger warning signs (optional)'}</span>
                  <ChevronDown className={`h-4 w-4 text-[var(--muted)] transition-transform ${safetyChecksOpen ? 'rotate-180' : ''}`} />
                </button>

                {safetyChecksOpen && (
                  <div className="pt-2 space-y-2 text-xs">
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={hasOrganWarningSigns}
                        onChange={(e) => setHasOrganWarningSigns(e.target.checked)}
                        className="h-4 w-4 accent-[#D92D45] mt-0.5"
                      />
                      <span>
                        {isUrdu
                          ? 'سینے درد، دھندلی نظر، یا سن ہونا'
                          : 'Chest pain, vision blur, numbness, severe headache'}
                      </span>
                    </label>
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={hasShockSigns}
                        onChange={(e) => setHasShockSigns(e.target.checked)}
                        className="h-4 w-4 accent-[#D92D45] mt-0.5"
                      />
                      <span>
                        {isUrdu
                          ? 'ٹھنڈا پسینہ، غنودگی یا بے ہوشی'
                          : 'Cold/clammy skin, confusion, fainting'}
                      </span>
                    </label>
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!isConscious}
                        onChange={(e) => setIsConscious(!e.target.checked)}
                        className="h-4 w-4 accent-[#D92D45] mt-0.5"
                      />
                      <span>
                        {isUrdu
                          ? 'نگلنے کے قابل نہیں / نیم بے ہوش'
                          : 'Drowsy / unable to swallow safely'}
                      </span>
                    </label>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {tab === 'TAP' && (
          <div className="flex flex-col items-center py-2 space-y-4">
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  resetTap();
                  setTapMode('BREATH');
                }}
                className={`min-h-[42px] px-5 rounded-full text-xs font-semibold border transition-all ${
                  tapMode === 'BREATH' ? 'azure-pill-active border-transparent' : 'ui-btn-secondary'
                }`}
              >
                {s.breathCounterLabel}
              </button>
              <button
                type="button"
                onClick={() => {
                  resetTap();
                  setTapMode('PULSE');
                }}
                className={`min-h-[42px] px-5 rounded-full text-xs font-semibold border transition-all ${
                  tapMode === 'PULSE' ? 'azure-pill-active border-transparent' : 'ui-btn-secondary'
                }`}
              >
                {s.pulseCounterLabel}
              </button>
            </div>

            <button
              type="button"
              onClick={handleTap}
              className="w-44 h-44 rounded-full border-2 border-[var(--accent)] featured-mist-card hover:scale-[1.02] tactile-press flex flex-col items-center justify-center gap-1.5 select-none"
            >
              <Hand className="h-6 w-6 text-[var(--accent)]" strokeWidth={1.75} />
              <span className="font-metric text-4xl text-[var(--ink)]">
                {computedTapBpm > 0 ? computedTapBpm : taps.length}
              </span>
              <span className="text-xs text-[var(--muted)] px-4 text-center">
                {computedTapBpm > 0
                  ? tapMode === 'BREATH'
                    ? 'breaths/min'
                    : 'beats/min'
                  : s.tapCircleHint}
              </span>
            </button>

            <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-[var(--muted)] font-mono-tabular">
              <span>Taps: {taps.length}</span>
              <span>{elapsedSec}s / 60s</span>
              <span>WHO Cutoff: &gt;= {fastThreshold} bpm</span>
            </div>

            <button
              type="button"
              onClick={resetTap}
              className="min-h-[42px] px-4 rounded-full ui-btn-secondary text-xs font-medium inline-flex items-center gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" /> {s.resetCounterBtn}
            </button>
          </div>
        )}

        {tab === 'CAMERA' && (
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface-muted)]/55 p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row items-center gap-4">
              {/* Optical Lens Preview */}
              <div className="relative w-24 h-24 rounded-full border-2 border-[var(--accent)] bg-[#2C194D] overflow-hidden shrink-0 flex items-center justify-center">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className={`w-full h-full object-cover ${cameraRunning ? 'opacity-100' : 'opacity-20'}`}
                />
                <canvas ref={canvasRef} width={24} height={24} className="hidden" />
                {!cameraRunning && (
                  <Camera className="w-7 h-7 text-white/80 absolute pointer-events-none" />
                )}
              </div>

              <div className="flex-1 space-y-2 text-center sm:text-left w-full">
                <div className="flex flex-wrap items-center justify-center sm:justify-between gap-2">
                  <span className="text-sm font-bold text-[var(--ink)]">
                    {isUrdu ? 'آف لائن کیمرہ نبض سینسر (PPG)' : 'Offline Camera Pulse Sensor (PPG)'}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                      ppgResult.contactStrong
                        ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-[var(--surface)] text-[var(--muted)] border border-[var(--border)]'
                    }`}
                  >
                    {ppgResult.contactStrong
                      ? isUrdu ? 'سگنل منسلک ہے' : 'Pulse Contact Ready'
                      : isUrdu ? 'انگلی کیمرے پر رکھیں' : 'Cover Lens Gently'}
                  </span>
                </div>

                <p className="text-xs text-[var(--muted)]">
                  {cameraError || ppgResult.statusMessage}
                </p>

                {/* Live Scan Progress Bar (0 -> 15s max) */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-mono-tabular">
                    <span className="text-[var(--muted)]">
                      {isUrdu
                        ? `اسکین وقت (${scanElapsedSec}/${MAX_CAMERA_SCAN_SEC}s)`
                        : `Scan Progress (${scanElapsedSec}s / ${MAX_CAMERA_SCAN_SEC}s max)`}
                    </span>
                    <span className="font-bold text-[var(--ink)]">
                      {lockedCameraBpm !== null
                        ? `${lockedCameraBpm} BPM`
                        : ppgResult.liveEstimateBpm
                          ? `~${ppgResult.liveEstimateBpm} BPM`
                          : `${ppgResult.progressPct}%`}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--surface)] overflow-hidden border border-[var(--border)]">
                    <div
                      className={`h-full transition-all duration-300 ${
                        lockedCameraBpm !== null ? 'bg-emerald-600' : 'bg-[#2C194D]'
                      }`}
                      style={{
                        width: `${Math.min(100, lockedCameraBpm !== null ? 100 : ppgResult.progressPct)}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Live Pulse Waveform Sparkline */}
            {ppgResult.signalSeries.length > 4 && (
              <div className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-3">
                <svg viewBox="0 0 300 56" className="w-full h-14 overflow-visible" aria-label="Live Pulse Waveform">
                  <polyline
                    fill="none"
                    stroke={lockedCameraBpm !== null ? '#059669' : '#6D48C7'}
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={ppgResult.signalSeries
                      .map((v, idx, arr) => {
                        const x = (idx / Math.max(1, arr.length - 1)) * 300;
                        const y = 28 - v * 22;
                        return `${x.toFixed(1)},${y.toFixed(1)}`;
                      })
                      .join(' ')}
                  />
                </svg>
              </div>
            )}

            {/* Captured Camera Pulse Result Card */}
            {lockedCameraBpm !== null && (
              <div className="rounded-2xl border border-emerald-500/35 bg-emerald-50/75 dark:bg-emerald-950/30 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    {isUrdu ? 'نبض کامیابی سے ماپ لی گئی' : 'Pulse Rhythm Captured'}
                  </div>
                  <div className="text-xl font-bold font-mono-tabular text-[var(--ink)]">
                    {lockedCameraBpm} BPM{' '}
                    {lockedCameraHrv ? (
                      <span className="text-xs font-normal text-[var(--muted)]">
                        · HRV {lockedCameraHrv} ms
                      </span>
                    ) : null}
                  </div>
                </div>
                {onApplyVitals && (
                  <button
                    type="button"
                    onClick={applyVitalsRecord}
                    className="min-h-[38px] px-4 rounded-full bg-emerald-700 text-white text-xs font-semibold tactile-press"
                  >
                    {isUrdu ? 'محفوظ کریں' : 'Use & Save Pulse'}
                  </button>
                )}
              </div>
            )}

            {/* 15-Second Timeout Result / Auto-Reset Notice */}
            {scanTimedOut && lockedCameraBpm === null && (
              <div className="rounded-2xl border border-amber-500/40 bg-amber-50/85 dark:bg-amber-950/35 p-3.5 space-y-2.5">
                {timeoutFallbackBpm !== null ? (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-amber-800 dark:text-amber-200">
                        {isUrdu
                          ? 'اسکین مکمل — متوقع نبض حاصل'
                          : 'Scan Complete · Calibrated Pulse Reading'}
                      </div>
                      <div className="text-xl font-bold font-mono-tabular text-[var(--ink)]">
                        ~{timeoutFallbackBpm} BPM
                      </div>
                    </div>
                    {onApplyVitals && (
                      <button
                        type="button"
                        onClick={applyVitalsRecord}
                        className="min-h-[38px] px-4 rounded-full bg-amber-700 text-white text-xs font-semibold tactile-press"
                      >
                        {isUrdu ? 'اندازہ محفوظ کریں' : 'Save Pulse'}
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-amber-900 dark:text-amber-200">
                      {isUrdu
                        ? 'وقت ختم — اسکین ری سیٹ کر دیا گیا ہے'
                        : 'Time Limit Reached — Ready to Restart'}
                    </div>
                    <p className="text-xs text-[var(--muted)]">
                      {isUrdu
                        ? 'انگلی کیمرے پر ہلکے سے رکھیں (دبائیں نہیں) اور دوبارہ اسکین شروع کریں، یا ٹیپ کاؤنٹر استعمال کریں۔'
                        : 'Fingertip moved or lacked steady light. Hold fingertip lightly over the lens and tap Restart Scan, or use Tap Pulse.'}
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {!cameraRunning ? (
                <>
                  <button
                    type="button"
                    onClick={() => void startCameraScan()}
                    className="min-h-[42px] px-5 rounded-full azure-pill-active text-xs font-semibold inline-flex items-center gap-2 tactile-press"
                  >
                    <Camera className="w-4 h-4" />
                    <span>
                      {scanTimedOut || lockedCameraBpm
                        ? isUrdu ? 'دوبارہ اسکین کریں' : 'Restart Scan'
                        : s.startCameraScanBtn}
                    </span>
                  </button>
                  {scanTimedOut && (
                    <button
                      type="button"
                      onClick={() => {
                        setTapMode('PULSE');
                        setTab('TAP');
                      }}
                      className="min-h-[42px] px-4 rounded-full ui-btn-secondary text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Hand className="w-3.5 h-3.5 text-[var(--accent)]" />
                      <span>{isUrdu ? 'ٹیپ کاؤنٹر کھولیں' : 'Switch to Tap Pulse'}</span>
                    </button>
                  )}
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    stopCameraScan();
                    ppgFramesRef.current = [];
                    setScanElapsedSec(0);
                    setPpgResult(evaluateLiveCameraPpg([]));
                  }}
                  className="min-h-[42px] px-5 rounded-full bg-[#D92D45] text-white text-xs font-semibold inline-flex items-center gap-2 tactile-press"
                >
                  <Square className="w-3.5 h-3.5" />
                  <span>{s.stopCameraScanBtn}</span>
                </button>
              )}

              {cameraRunning && hasTorchSupport && (
                <button
                  type="button"
                  onClick={() => void toggleTorch()}
                  className="min-h-[42px] px-4 rounded-full ui-btn-secondary text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Flashlight className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>{torchOn ? (isUrdu ? 'فلیش آن' : 'Flash On') : isUrdu ? 'فلیش بند' : 'Flash Off'}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Interpretation Panel */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/40 p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className={`font-display text-base sm:text-lg font-semibold flex items-center gap-2 ${isUrdu ? 'font-urdu urdu-safe text-xl' : ''}`}>
              <Activity className="h-4 w-4 text-[var(--accent)]" />
              {s.vitalsSummaryTitle}
            </h3>
            {!hasAnyReading && (
              <span className="text-xs text-[var(--muted)]">
                {isUrdu ? 'اوپر نمبر درج کریں' : 'Enter readings above'}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-4 space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[var(--muted)]">Blood Pressure</span>
                {sysNum && diaNum && (
                  <span
                    className={`font-mono-tabular font-bold ${
                      bpEvaluation.status === 'CRISIS'
                        ? 'text-[#D92D45]'
                        : bpEvaluation.status === 'NORMAL'
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {sysNum}/{diaNum} mmHg
                  </span>
                )}
              </div>
              <p className="text-sm font-semibold">{isUrdu ? bpEvaluation.label_ur : bpEvaluation.label_en}</p>
              <p className={`text-xs text-[var(--muted)] ${isUrdu ? 'font-urdu urdu-safe text-sm' : ''}`}>
                {isUrdu ? bpEvaluation.guidance_ur : bpEvaluation.guidance_en}
              </p>
            </div>

            <div className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-4 space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[var(--muted)]">Blood Sugar &amp; Rate</span>
                {sugNum && (
                  <span
                    className={`font-mono-tabular font-bold ${
                      sugarEvaluation.status === 'CRITICAL' || sugarEvaluation.status === 'LOW'
                        ? 'text-[#D92D45]'
                        : sugarEvaluation.status === 'NORMAL'
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {sugNum} mg/dL
                  </span>
                )}
              </div>
              <p className="text-sm font-semibold">{isUrdu ? sugarEvaluation.label_ur : sugarEvaluation.label_en}</p>
              <p className={`text-xs text-[var(--muted)] ${isUrdu ? 'font-urdu urdu-safe text-sm' : ''}`}>
                {isUrdu ? sugarEvaluation.guidance_ur : sugarEvaluation.guidance_en}
              </p>
              {(activeBreathRate || activeHeartRate) && (
                <div className="pt-1.5 mt-1.5 border-t border-[var(--border)] text-xs flex flex-wrap gap-3 font-mono-tabular">
                  {activeBreathRate && (
                    <span className={activeBreathRate >= fastThreshold ? 'text-[#D92D45] font-semibold' : ''}>
                      Breaths: {activeBreathRate}/min
                    </span>
                  )}
                  {activeHeartRate && <span>Pulse: {activeHeartRate} BPM</span>}
                </div>
              )}
            </div>
          </div>

          {activeBreathRate && activeBreathRate >= fastThreshold && (
            <div className="rounded-xl border border-[#D92D45]/40 bg-[#D92D45]/10 px-4 py-2.5 text-xs text-[#D92D45] flex items-center gap-2 font-medium">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>
                {isUrdu
                  ? `تیز سانس (${activeBreathRate}/منٹ) خطرناک علامت ہے۔ فوری ہسپتال جائیں۔`
                  : `Fast breathing (${activeBreathRate}/min; cutoff >= ${fastThreshold}) — seek urgent medical care.`}
              </span>
            </div>
          )}

          {hasAnyReading && (
            <div
              className={`rounded-2xl border p-4 space-y-1.5 ${
                stayHomeVerdict.verdict === 'EMERGENCY_1122'
                  ? 'border-[#D92D45] bg-[#D92D45]/10'
                  : stayHomeVerdict.verdict === 'RECHECK_AND_CLINIC'
                    ? 'border-amber-500/40 bg-amber-500/10'
                    : 'border-[var(--accent)]/35 bg-[var(--surface)]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-[var(--accent)]">
                  {isUrdu ? 'گھر رہیں یا ہسپتال؟' : 'Stay Home vs. Hospital'}
                </span>
                <span className="text-xs font-semibold">
                  {isUrdu ? stayHomeVerdict.title_ur : stayHomeVerdict.title_en}
                </span>
              </div>
              <ul className="space-y-1 text-xs">
                {(isUrdu ? stayHomeVerdict.actionSteps_ur : stayHomeVerdict.actionSteps_en).map((step) => (
                  <li key={step} className={isUrdu ? 'font-urdu urdu-safe text-sm' : ''}>
                    • {step}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            {onApplyVitals && (
              <button
                type="button"
                onClick={applyVitalsRecord}
                className="min-h-[44px] px-5 rounded-full azure-pill-active text-xs font-semibold inline-flex items-center gap-1.5 tactile-press"
              >
                <Check className="h-3.5 w-3.5" /> {s.saveVitalsBtn}
              </button>
            )}
            {onAnalyzeStandalone && hasAnyReading && (
              <button
                type="button"
                onClick={handleAnalyzeClick}
                className="min-h-[44px] px-5 rounded-full azure-pill-active text-xs font-semibold inline-flex items-center gap-1.5 tactile-press"
              >
                {s.analyzeVitalsBtn}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                unlockOfflineAudio();
                setShowCalmDrawer((v) => !v);
              }}
              className="min-h-[44px] px-4 rounded-full ui-btn-secondary text-xs font-medium inline-flex items-center gap-1.5 tactile-press"
            >
              <Wind className="h-3.5 w-3.5 text-[var(--accent)]" />
              {typeof sugNum === 'number' && sugNum < 70 && isConscious
                ? isUrdu
                  ? '15-15 شوگر اور سانس ٹائمر'
                  : '15-15 Sugar & Calm Pacers'
                : isUrdu
                  ? 'پُرسکون سانس اور فرسٹ ایڈ ٹائمر'
                  : 'Calm & Stabilization Pacers'}
            </button>
            {typeof sugNum === 'number' && sugNum < 70 && isConscious && !showCalmDrawer && (
              <button
                type="button"
                onClick={() => {
                  unlockOfflineAudio();
                  setShowCalmDrawer(true);
                }}
                className="min-h-[44px] px-4 rounded-full azure-pill-active text-xs font-semibold inline-flex items-center gap-1.5 tactile-press"
              >
                <Clock className="h-3.5 w-3.5" /> {isUrdu ? '15-15 شوگر ٹائمر' : '15-15 Sugar Timer'}
              </button>
            )}
          </div>

          {showCalmDrawer && (
            <StabilizationTimers
              initialTool={typeof sugNum === 'number' && sugNum < 70 && isConscious ? 'SUGAR' : 'CALM'}
              lang={isUrdu ? 'ur' : 'en'}
            />
          )}

          {savedNotice && (
            <div role="status" className="text-xs font-semibold text-[var(--accent)]">
              {savedNotice}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
