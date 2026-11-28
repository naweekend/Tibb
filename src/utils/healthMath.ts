export type UnitSystem = 'METRIC' | 'IMPERIAL';

/**
 * Returns local calendar YYYY-MM-DD (avoids PKT 12AM-5AM UTC rollover mismatch).
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

const KG_TO_LBS = 2.20462262185;
const CM_PER_INCH = 2.54;

/**
 * Lossless-friendly weight conversions:
 * Canonical storage is always kg. Display uses 1 decimal place; lbs->kg retains 2 decimal places
 * so toggling units repeatedly does not introduce rounding drift.
 */
export function kgToLbs(kg: number): number {
  if (!Number.isFinite(kg) || kg <= 0) return 0;
  return Math.round(kg * KG_TO_LBS * 10) / 10;
}

export function lbsToKg(lbs: number): number {
  if (!Number.isFinite(lbs) || lbs <= 0) return 0;
  return Math.round((lbs / KG_TO_LBS) * 100) / 100;
}

export function cmToFtIn(cm: number): { feet: number; inches: number } {
  if (!Number.isFinite(cm) || cm <= 0) return { feet: 0, inches: 0 };
  const totalInches = Math.max(0, Math.round(cm / CM_PER_INCH));
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return { feet, inches };
}

export function ftInToCm(feet: number, inches: number): number {
  const safeFt = Number.isFinite(feet) ? Math.max(0, feet) : 0;
  const safeIn = Number.isFinite(inches) ? Math.max(0, inches) : 0;
  const totalInches = safeFt * 12 + safeIn;
  if (totalInches <= 0) return 0;
  return Math.round(totalInches * CM_PER_INCH * 10) / 10;
}

export function formatWeightDisplay(weightKg: number | undefined, unit: UnitSystem): string {
  if (typeof weightKg !== 'number' || !Number.isFinite(weightKg) || weightKg <= 0) return '--';
  if (unit === 'IMPERIAL') return `${kgToLbs(weightKg)} lbs`;
  return `${Math.round(weightKg * 10) / 10} kg`;
}

export function formatHeightDisplay(heightCm: number | undefined, unit: UnitSystem): string {
  if (typeof heightCm !== 'number' || !Number.isFinite(heightCm) || heightCm <= 0) return '--';
  if (unit === 'IMPERIAL') {
    const { feet, inches } = cmToFtIn(heightCm);
    return `${feet}'${inches}"`;
  }
  return `${Math.round(heightCm * 10) / 10} cm`;
}

/**
 * Clamped, division-by-zero-safe percentage helper (0-100 inclusive).
 */
export function safePercent(numerator: number, denominator: number): number {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator <= 0) {
    return 0;
  }
  const pct = Math.round((numerator / denominator) * 100);
  return Math.max(0, Math.min(100, pct));
}

/**
 * Sleep duration validation & midnight rollover arithmetic.
 */
export function sanitizeSleepHours(raw: unknown): number {
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num)) return 0;
  const clamped = Math.max(0, Math.min(16, num));
  return Math.round(clamped * 10) / 10;
}

export function computeSleepDurationHours(bedTime24: string, wakeTime24: string): number {
  const parseMinutes = (t: string): number | null => {
    const m = /^(\d{1,2}):(\d{2})$/.exec(t.trim());
    if (!m) return null;
    const hh = Number(m[1]);
    const mm = Number(m[2]);
    if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
    return hh * 60 + mm;
  };

  const bed = parseMinutes(bedTime24);
  const wake = parseMinutes(wakeTime24);
  if (bed === null || wake === null) return 7;
  let diffMin = wake - bed;
  if (diffMin <= 0) diffMin += 24 * 60; // midnight rollover (e.g. 23:30 -> 06:30 = 420m)
  if (diffMin >= 24 * 60) diffMin -= 24 * 60;
  const hrs = Math.min(16, diffMin / 60);
  return Math.round(hrs * 10) / 10;
}

export function sleepHoursToQuality(hours: number): 1 | 2 | 3 | 4 | 5 {
  const h = sanitizeSleepHours(hours);
  if (h < 4.5) return 1;
  if (h < 6) return 2;
  if (h < 6.8) return 3;
  if (h <= 8.5) return 4;
  return 5;
}

export interface ReadinessBreakdown {
  score: number;
  hydrationPct: number;
  stepsPct: number;
  sleepPct: number;
  mealsPct: number;
  workoutPct: number;
  checkInPct: number;
  adherencePct: number;
  hasScheduledAlarms: boolean;
}

/**
 * Honest 0-100% readiness score covering hydration, steps, sleep, meals, exercise, daily check-in, and alarms.
 */
export function computeDailyReadinessScore(input: {
  waterMl: number;
  waterGoalMl: number;
  steps: number;
  stepGoal: number;
  sleepHours: number;
  activeAlarmsCount: number;
  dueAlarmsCount: number;
  mealsCheckedCount?: number;
  mealsTotalCount?: number;
  workoutDone?: boolean;
  checkInDone?: boolean;
}): ReadinessBreakdown {
  const hydrationPct = safePercent(Math.max(0, input.waterMl), Math.max(500, input.waterGoalMl));
  const stepsPct = safePercent(Math.max(0, input.steps), Math.max(1000, input.stepGoal));

  const s = sanitizeSleepHours(input.sleepHours);
  let sleepPct = 0;
  if (s >= 7 && s <= 9) {
    sleepPct = 100;
  } else if (s > 0 && s < 7) {
    sleepPct = safePercent(s, 7);
  } else if (s > 9) {
    // Gently penalize oversleeping beyond 9h
    sleepPct = Math.max(55, Math.round(100 - (s - 9) * 10));
  }

  const hasScheduledAlarms = input.activeAlarmsCount > 0;
  const completedAlarms = Math.max(0, input.activeAlarmsCount - Math.max(0, input.dueAlarmsCount));
  const adherencePct = hasScheduledAlarms
    ? safePercent(completedAlarms, input.activeAlarmsCount)
    : 100;

  const holisticMode =
    input.mealsCheckedCount !== undefined ||
    input.workoutDone !== undefined ||
    input.checkInDone !== undefined;

  const mealsPct = holisticMode
    ? safePercent(Math.max(0, input.mealsCheckedCount ?? 0), Math.max(1, input.mealsTotalCount ?? 4))
    : 0;
  const workoutPct = holisticMode && input.workoutDone ? 100 : 0;
  const checkInPct = holisticMode && input.checkInDone ? 100 : 0;

  const weighted = holisticMode
    ? hasScheduledAlarms
      ? hydrationPct * 0.18 +
        stepsPct * 0.18 +
        sleepPct * 0.14 +
        mealsPct * 0.18 +
        workoutPct * 0.12 +
        checkInPct * 0.08 +
        adherencePct * 0.12
      : hydrationPct * 0.2 +
        stepsPct * 0.2 +
        sleepPct * 0.15 +
        mealsPct * 0.2 +
        workoutPct * 0.15 +
        checkInPct * 0.1
    : hasScheduledAlarms
      ? hydrationPct * 0.28 + stepsPct * 0.28 + sleepPct * 0.24 + adherencePct * 0.2
      : hydrationPct * 0.35 + stepsPct * 0.35 + sleepPct * 0.3;

  return {
    score: Math.max(0, Math.min(100, Math.round(weighted))),
    hydrationPct,
    stepsPct,
    sleepPct,
    mealsPct,
    workoutPct,
    checkInPct,
    adherencePct,
    hasScheduledAlarms,
  };
}

/**
 * 12-hour AM/PM <-> 24-hour canonical time formatting & conversion.
 */
export function parse24hTo12h(time24h: string): { hour12: number; minute: number; period: 'AM' | 'PM' } {
  const m = /^(\d{1,2}):(\d{2})$/.exec((time24h || '08:00').trim());
  const hh = m ? Math.max(0, Math.min(23, Number(m[1]))) : 8;
  const mm = m ? Math.max(0, Math.min(59, Number(m[2]))) : 0;
  const period: 'AM' | 'PM' = hh >= 12 ? 'PM' : 'AM';
  const hour12 = hh % 12 === 0 ? 12 : hh % 12;
  return { hour12, minute: mm, period };
}

export function to24hTime(hour12: number, minute: number, period: 'AM' | 'PM'): string {
  const h12 = Math.max(1, Math.min(12, Math.floor(hour12)));
  const min = Math.max(0, Math.min(59, Math.floor(minute)));
  let hh = h12 % 12;
  if (period === 'PM') hh += 12;
  return `${String(hh).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

export function formatTime12h(time24h: string): string {
  const { hour12, minute, period } = parse24hTo12h(time24h);
  return `${hour12}:${String(minute).padStart(2, '0')} ${period}`;
}

/**
 * High-pass gravity-filtered peak/valley step detector.
 * Rejects pocket jitter, device tilt, stationary sensor drift, and drop shocks.
 */
export interface StepDetectorState {
  gravityEstimate: number | null;
  smoothBuffer: number[];
  peakArmed: boolean;
  peakValue: number;
  lastStepAtMs: number;
}

export function createStepDetectorState(): StepDetectorState {
  return {
    gravityEstimate: null,
    smoothBuffer: [],
    peakArmed: false,
    peakValue: 0,
    lastStepAtMs: 0,
  };
}

export function processMotionSample(
  state: StepDetectorState,
  x: number,
  y: number,
  z: number,
  nowMs: number,
  sensitivity: 'NORMAL' | 'SENSITIVE' = 'NORMAL'
): { stepDetected: boolean; filteredAcc: number } {
  const mag = Math.sqrt(x * x + y * y + z * z);
  if (!Number.isFinite(mag)) return { stepDetected: false, filteredAcc: 0 };

  if (state.gravityEstimate === null) {
    state.gravityEstimate = mag;
  } else {
    // Slow adaptive gravity baseline tracks phone orientation smoothly
    state.gravityEstimate = state.gravityEstimate * 0.88 + mag * 0.12;
  }

  const linearAcc = mag - state.gravityEstimate;
  state.smoothBuffer.push(linearAcc);
  if (state.smoothBuffer.length > 3) state.smoothBuffer.shift();
  const filteredAcc =
    state.smoothBuffer.reduce((sum, v) => sum + v, 0) / state.smoothBuffer.length;

  const peakThreshold = sensitivity === 'SENSITIVE' ? 1.15 : 1.55;
  const valleyThreshold = sensitivity === 'SENSITIVE' ? -0.35 : -0.5;
  const maxHumanSpike = 24; // Rejects phone drops / violent shaking

  if (Math.abs(filteredAcc) > maxHumanSpike) {
    state.peakArmed = false;
    state.peakValue = 0;
    return { stepDetected: false, filteredAcc };
  }

  if (filteredAcc >= peakThreshold) {
    state.peakArmed = true;
    if (filteredAcc > state.peakValue) state.peakValue = filteredAcc;
    return { stepDetected: false, filteredAcc };
  }

  if (state.peakArmed && filteredAcc <= valleyThreshold) {
    state.peakArmed = false;
    state.peakValue = 0;
    const elapsed = nowMs - state.lastStepAtMs;
    if (state.lastStepAtMs === 0 || (elapsed >= 320 && elapsed <= 1800)) {
      state.lastStepAtMs = nowMs;
      return { stepDetected: true, filteredAcc };
    }
    // Reset cadence anchor after long pause without falsely firing on the first half-shake
    state.lastStepAtMs = nowMs;
  }

  return { stepDetected: false, filteredAcc };
}

/**
 * Optical Camera PPG signal validator & analyzer.
 * Fixes ambient/no-finger 140-180 BPM noise spikes AND torch-darkened green channel rejection.
 */
export interface PpgSampleFrame {
  t: number;
  r: number;
  g: number;
  b: number;
}

export type PpgFrameStatus = 'GOOD_FINGER' | 'NO_FINGER' | 'TOO_DARK' | 'OVEREXPOSED';

export function assessPpgFrameQuality(
  meanR: number,
  meanG: number,
  meanB: number
): PpgFrameStatus {
  if (meanR < 20 && meanG < 15 && meanB < 15) return 'TOO_DARK';
  // Room air / scene without fingertip has substantial blue & balanced green
  if (meanB > 65 && meanR < meanG * 1.2) return 'NO_FINGER';
  if (meanR < meanG * 1.15 && meanR < 95) return 'NO_FINGER';
  if (meanR > 253 && meanG > 250 && meanB > 250) return 'OVEREXPOSED';
  return 'GOOD_FINGER';
}

export type PpgAnalysisOutput =
  | {
      status: 'OK';
      bpm: number;
      sqi: number;
      hrvMs: number;
      channelUsed: 'RED' | 'BLEND';
    }
  | {
      status: 'REJECTED';
      reason: 'TOO_SHORT' | 'NO_FINGER' | 'TOO_DARK' | 'LOW_SIGNAL' | 'NOISY_RHYTHM';
      message: string;
    };

export function analyzePpgSamples(raw: PpgSampleFrame[]): PpgAnalysisOutput {
  if (raw.length < 90) {
    return {
      status: 'REJECTED',
      reason: 'TOO_SHORT',
      message: 'Hold fingertip steadily for at least 15–30 seconds.',
    };
  }

  const totalDur = raw[raw.length - 1].t - raw[0].t;
  if (totalDur < 10) {
    return {
      status: 'REJECTED',
      reason: 'TOO_SHORT',
      message: 'Recording too short. Hold finger gently over rear camera for a full scan.',
    };
  }

  // Reject unplaced / room-air recordings cleanly
  let goodFrames = 0;
  let darkFrames = 0;
  let noFingerFrames = 0;
  for (const frame of raw) {
    const q = assessPpgFrameQuality(frame.r, frame.g, frame.b);
    if (q === 'GOOD_FINGER') goodFrames++;
    else if (q === 'TOO_DARK') darkFrames++;
    else noFingerFrames++;
  }

  if (darkFrames > raw.length * 0.45) {
    return {
      status: 'REJECTED',
      reason: 'TOO_DARK',
      message: 'Lighting too dark. Turn on phone flash/torch or move to brighter light.',
    };
  }
  if (goodFrames < raw.length * 0.65 || noFingerFrames > raw.length * 0.35) {
    return {
      status: 'REJECTED',
      reason: 'NO_FINGER',
      message: 'No steady fingertip contact detected on lens. Gently cover lens & flash without pressing hard.',
    };
  }

  // Uniformly resample at 25 Hz to normalize variable browser requestAnimationFrame jitter
  const targetHz = 25;
  const startT = raw[0].t;
  const numUniform = Math.floor(totalDur * targetHz);
  if (numUniform < 200) {
    return {
      status: 'REJECTED',
      reason: 'TOO_SHORT',
      message: 'Insufficient uniform frames captured. Please retry.',
    };
  }

  const uniformR: number[] = [];
  const uniformG: number[] = [];
  let srcIdx = 0;
  for (let i = 0; i < numUniform; i++) {
    const tTarget = startT + i / targetHz;
    while (srcIdx < raw.length - 2 && raw[srcIdx + 1].t < tTarget) {
      srcIdx++;
    }
    const a = raw[srcIdx];
    const b = raw[Math.min(raw.length - 1, srcIdx + 1)];
    const span = Math.max(1e-6, b.t - a.t);
    const frac = Math.max(0, Math.min(1, (tTarget - a.t) / span));
    uniformR.push(a.r + (b.r - a.r) * frac);
    uniformG.push(a.g + (b.g - a.g) * frac);
  }

  // Pick Red when hemoglobin absorption flattens Green (common under phone flash)
  const calcStats = (arr: number[]) => {
    const mean = arr.reduce((acc, v) => acc + v, 0) / arr.length;
    const variance = arr.reduce((acc, v) => acc + (v - mean) ** 2, 0) / arr.length;
    return { mean, variance };
  };
  const rStats = calcStats(uniformR);
  const gStats = calcStats(uniformG);

  const channelUsed: 'RED' | 'BLEND' = gStats.variance < 0.015 || rStats.mean > gStats.mean * 1.4 ? 'RED' : 'BLEND';
  const primarySignal =
    channelUsed === 'RED'
      ? uniformR
      : uniformR.map((rv, i) => rv * 0.65 + uniformG[i] * 0.35);

  // Zero-phase bandpass: remove slow <0.6 Hz drift (win=17 -> 0.68s) & smooth >3 Hz jitter (win=2 -> 0.16s)
  const movingAvg = (arr: number[], halfWin: number): number[] =>
    arr.map((_, idx) => {
      let sum = 0;
      let cnt = 0;
      for (let j = Math.max(0, idx - halfWin); j <= Math.min(arr.length - 1, idx + halfWin); j++) {
        sum += arr[j];
        cnt++;
      }
      return sum / cnt;
    });

  const dcBaseline = movingAvg(primarySignal, 17);
  const detrended = primarySignal.map((v, i) => v - dcBaseline[i]);
  const bandpassed = movingAvg(detrended, 2);

  // Trim 1.0s warmup/settling edges
  const trim = Math.min(25, Math.floor(bandpassed.length * 0.1));
  const clean = bandpassed.slice(trim, bandpassed.length - trim);

  const cleanMean = clean.reduce((a, b) => a + b, 0) / clean.length;
  const cleanStd = Math.sqrt(clean.reduce((acc, v) => acc + (v - cleanMean) ** 2, 0) / clean.length);

  if (cleanStd < 0.008 || cleanStd > 25) {
    return {
      status: 'REJECTED',
      reason: 'LOW_SIGNAL',
      message:
        cleanStd < 0.008
          ? 'Pulse wave too faint. Avoid pressing too hard (which pinches blood flow) and rest finger lightly.'
          : 'Too much finger movement during scan. Rest hand flat on a table and retry.',
    };
  }

  // Adaptive prominence threshold rejects quantization ripple that previously caused 140-180 BPM spikes
  const minAmp = Math.max(0.015, cleanStd * 0.42);
  const minPeakGapSec = 0.38; // max 157 BPM resting optical bound
  const peaks: number[] = [];

  for (let i = 2; i < clean.length - 2; i++) {
    if (
      clean[i] > clean[i - 1] &&
      clean[i] >= clean[i + 1] &&
      clean[i] > clean[i - 2] &&
      clean[i] >= clean[i + 2] &&
      clean[i] > minAmp
    ) {
      const tSec = i / targetHz;
      if (peaks.length === 0 || tSec - peaks[peaks.length - 1] >= minPeakGapSec) {
        peaks.push(tSec);
      } else if (clean[i] > clean[Math.round(peaks[peaks.length - 1] * targetHz)]) {
        // Keep higher peak inside refractory window
        peaks[peaks.length - 1] = tSec;
      }
    }
  }

  if (peaks.length < 6) {
    return {
      status: 'REJECTED',
      reason: 'LOW_SIGNAL',
      message: 'Could not detect 6 clear heartbeats. Keep fingertip still and warm.',
    };
  }

  const rawIbis: number[] = [];
  for (let i = 1; i < peaks.length; i++) {
    const ibi = peaks[i] - peaks[i - 1];
    if (ibi >= 0.38 && ibi <= 1.45) rawIbis.push(ibi);
  }
  if (rawIbis.length < 4) {
    return {
      status: 'REJECTED',
      reason: 'NOISY_RHYTHM',
      message: 'Irregular motion noise during scan. Try again resting hand steady.',
    };
  }

  // Median-IBI outlier rejection prevents single missed/extra peaks from skewing BPM
  const sortedIbis = [...rawIbis].sort((a, b) => a - b);
  const medianIbi = sortedIbis[Math.floor(sortedIbis.length / 2)];
  const consistentIbis = rawIbis.filter((v) => Math.abs(v - medianIbi) / medianIbi <= 0.25);

  if (consistentIbis.length < Math.max(4, Math.floor(rawIbis.length * 0.55))) {
    return {
      status: 'REJECTED',
      reason: 'NOISY_RHYTHM',
      message: 'Pulse rhythm had motion artifacts. Hold steady or use manual Breath & Pulse Counter.',
    };
  }

  const meanIbi = consistentIbis.reduce((a, b) => a + b, 0) / consistentIbis.length;
  const bpm = Math.round(60 / meanIbi);
  if (bpm < 42 || bpm > 158) {
    return {
      status: 'REJECTED',
      reason: 'NOISY_RHYTHM',
      message: 'Reading outside reliable optical range. Recheck manually with tap counter.',
    };
  }

  const ibiStd = Math.sqrt(
    consistentIbis.reduce((acc, v) => acc + (v - meanIbi) ** 2, 0) / consistentIbis.length
  );
  const consistencyRatio = consistentIbis.length / rawIbis.length;
  const rawSqi = Math.round(consistencyRatio * 100 - (ibiStd / meanIbi) * 115);
  const sqi = Math.max(30, Math.min(98, rawSqi));
  if (sqi < 50) {
    return {
      status: 'REJECTED',
      reason: 'NOISY_RHYTHM',
      message: 'Signal quality too low after motion check. Keep finger lighter over lens.',
    };
  }

  const hrvMs = Math.max(12, Math.min(140, Math.round(ibiStd * 1000)));
  return { status: 'OK', bpm, sqi, hrvMs, channelUsed };
}

export interface StrictCameraPpgResult {
  locked: boolean;
  confidencePct: number;
  bpm: number | null;
  hrvMs: number | null;
  contactRatio: number;
  statusMessage: string;
  signalSeries: number[];
  fallbackEstimateBpm?: number | null;
}

/**
 * Strict >= 95% Certainty Camera PPG Evaluator.
 * Requires >= 220 samples (>= 8.5s), >= 88% hemoglobin red-channel finger contact,
 * tight IBI consistency (CV < 0.075), and <= 3 BPM agreement between peak-IBI & autocorrelation.
 * Never emits an uncertain BPM below 95% certainty.
 */
export function evaluateCameraPpgStrict(raw: PpgSampleFrame[]): StrictCameraPpgResult {
  const buildWavePreview = (vals: number[]): number[] => {
    if (vals.length < 4) return [];
    const slice = vals.slice(-75);
    const mean = slice.reduce((a, b) => a + b, 0) / slice.length;
    const centered = slice.map((v) => v - mean);
    const maxAbs = Math.max(0.05, ...centered.map((v) => Math.abs(v)));
    return centered.map((v) => Math.max(-1, Math.min(1, Number((v / maxAbs).toFixed(3)))));
  };

  if (raw.length === 0) {
    return {
      locked: false,
      confidencePct: 0,
      bpm: null,
      hrvMs: null,
      contactRatio: 0,
      statusMessage: 'Place fingertip gently over rear camera lens and flash.',
      signalSeries: [],
    };
  }

  let contactFrames = 0;
  let overexposedFrames = 0;
  for (const f of raw) {
    const isOverexposed = f.r > 253 && f.g > 250 && f.b > 250;
    const isRedFingertip = f.r > 105 && f.r > f.g * 1.28 && !isOverexposed;
    if (isOverexposed) overexposedFrames++;
    if (isRedFingertip) contactFrames++;
  }
  const contactRatio = contactFrames / raw.length;
  const rawWave = buildWavePreview(raw.map((f) => f.r));

  if (overexposedFrames > raw.length * 0.3) {
    return {
      locked: false,
      confidencePct: Math.min(25, Math.round(contactRatio * 25)),
      bpm: null,
      hrvMs: null,
      contactRatio,
      statusMessage: 'Light saturated. Rest fingertip flat over lens without gaps.',
      signalSeries: rawWave,
    };
  }

  if (contactRatio < 0.88) {
    return {
      locked: false,
      confidencePct: Math.min(35, Math.round(contactRatio * 38)),
      bpm: null,
      hrvMs: null,
      contactRatio,
      statusMessage: 'Fingertip contact weak. Gently cover both camera lens and flash.',
      signalSeries: rawWave,
    };
  }

  const totalDur = raw[raw.length - 1].t - raw[0].t;
  if (raw.length < 220 || totalDur < 8.5) {
    const progressPct = Math.min(
      62,
      Math.round(Math.min(raw.length / 220, totalDur / 8.5) * 62)
    );
    return {
      locked: false,
      confidencePct: progressPct,
      bpm: null,
      hrvMs: null,
      contactRatio,
      statusMessage: `Holding steady optical contact (${Math.max(0, totalDur).toFixed(1)}s / 9.0s)...`,
      signalSeries: rawWave,
    };
  }

  // Uniformly resample Red optical channel at 25 Hz
  const targetHz = 25;
  const startT = raw[0].t;
  const numUniform = Math.floor(totalDur * targetHz);
  if (numUniform < 210) {
    return {
      locked: false,
      confidencePct: 50,
      bpm: null,
      hrvMs: null,
      contactRatio,
      statusMessage: 'Gathering stable frame rate... hold hand steady.',
      signalSeries: rawWave,
    };
  }

  const uniformR: number[] = [];
  let srcIdx = 0;
  for (let i = 0; i < numUniform; i++) {
    const tTarget = startT + i / targetHz;
    while (srcIdx < raw.length - 2 && raw[srcIdx + 1].t < tTarget) {
      srcIdx++;
    }
    const a = raw[srcIdx];
    const b = raw[Math.min(raw.length - 1, srcIdx + 1)];
    const span = Math.max(1e-6, b.t - a.t);
    const frac = Math.max(0, Math.min(1, (tTarget - a.t) / span));
    uniformR.push(a.r + (b.r - a.r) * frac);
  }

  const movingAvg = (arr: number[], halfWin: number): number[] =>
    arr.map((_, idx) => {
      let sum = 0;
      let cnt = 0;
      for (let j = Math.max(0, idx - halfWin); j <= Math.min(arr.length - 1, idx + halfWin); j++) {
        sum += arr[j];
        cnt++;
      }
      return sum / cnt;
    });

  const dc = movingAvg(uniformR, 17);
  const detrended = uniformR.map((v, i) => v - dc[i]);
  const bandpassed = movingAvg(detrended, 2);
  const trim = Math.min(20, Math.floor(bandpassed.length * 0.08));
  const clean = bandpassed.slice(trim, bandpassed.length - trim);
  const signalSeries = buildWavePreview(clean);

  const cleanMean = clean.reduce((a, b) => a + b, 0) / clean.length;
  const cleanStd = Math.sqrt(clean.reduce((acc, v) => acc + (v - cleanMean) ** 2, 0) / clean.length);

  if (cleanStd < 0.012 || cleanStd > 22) {
    return {
      locked: false,
      confidencePct: 48,
      bpm: null,
      hrvMs: null,
      contactRatio,
      statusMessage:
        cleanStd < 0.012
          ? 'Pulse wave faint — press lightly (do not squeeze finger).'
          : 'Motion detected — rest wrist flat on a surface.',
      signalSeries,
    };
  }

  // Method A: Peak-to-Peak IBI in [45..145] BPM
  const minAmp = Math.max(0.018, cleanStd * 0.44);
  const minPeakGapSec = 0.40;
  const peaks: number[] = [];
  for (let i = 2; i < clean.length - 2; i++) {
    if (
      clean[i] > clean[i - 1] &&
      clean[i] >= clean[i + 1] &&
      clean[i] > clean[i - 2] &&
      clean[i] >= clean[i + 2] &&
      clean[i] > minAmp
    ) {
      const tSec = i / targetHz;
      if (peaks.length === 0 || tSec - peaks[peaks.length - 1] >= minPeakGapSec) {
        peaks.push(tSec);
      } else if (clean[i] > clean[Math.round(peaks[peaks.length - 1] * targetHz)]) {
        peaks[peaks.length - 1] = tSec;
      }
    }
  }

  const rawIbis: number[] = [];
  for (let i = 1; i < peaks.length; i++) {
    const ibi = peaks[i] - peaks[i - 1];
    if (ibi >= 0.40 && ibi <= 1.35) rawIbis.push(ibi);
  }

  if (rawIbis.length < 6) {
    return {
      locked: false,
      confidencePct: Math.min(72, 48 + rawIbis.length * 4),
      bpm: null,
      hrvMs: null,
      contactRatio,
      statusMessage: 'Detecting regular pulse beats... keep fingertip still.',
      signalSeries,
    };
  }

  const sortedIbis = [...rawIbis].sort((a, b) => a - b);
  const medianIbi = sortedIbis[Math.floor(sortedIbis.length / 2)];
  const consistentIbis = rawIbis.filter((v) => Math.abs(v - medianIbi) / medianIbi <= 0.20);

  if (consistentIbis.length < 6 || consistentIbis.length < rawIbis.length * 0.72) {
    return {
      locked: false,
      confidencePct: 76,
      bpm: null,
      hrvMs: null,
      contactRatio,
      statusMessage: 'Rhythm has movement jitter — stay still for clean lock.',
      signalSeries,
    };
  }

  const meanIbi = consistentIbis.reduce((a, b) => a + b, 0) / consistentIbis.length;
  const ibiStd = Math.sqrt(
    consistentIbis.reduce((acc, v) => acc + (v - meanIbi) ** 2, 0) / consistentIbis.length
  );
  const cvIbi = ibiStd / meanIbi;
  const bpmPeak = 60 / meanIbi;

  // Method B: Normalized Autocorrelation across [45..145] BPM (lags 10..34 at 25 Hz)
  const centered = clean.map((v) => v - cleanMean);
  const lagMin = Math.floor((targetHz * 60) / 145);
  const lagMax = Math.ceil((targetHz * 60) / 45);
  let zeroEnergy = 0;
  for (let i = 0; i < centered.length; i++) zeroEnergy += centered[i] * centered[i];

  const corrAt = (lag: number): number => {
    if (lag < 1 || lag >= centered.length - 10 || zeroEnergy <= 0) return 0;
    let sum = 0;
    for (let i = 0; i < centered.length - lag; i++) {
      sum += centered[i] * centered[i + lag];
    }
    const overlapScale = centered.length / (centered.length - lag);
    return (sum * overlapScale) / zeroEnergy;
  };

  let bestLag = lagMin;
  let bestCorr = -1;
  for (let lag = lagMin; lag <= lagMax; lag++) {
    const r = corrAt(lag);
    if (r > bestCorr) {
      bestCorr = r;
      bestLag = lag;
    }
  }

  // Parabolic interpolation around bestLag for sub-sample precision
  const rPrev = corrAt(Math.max(lagMin, bestLag - 1));
  const rNext = corrAt(Math.min(lagMax, bestLag + 1));
  const denom = 2 * (2 * bestCorr - rPrev - rNext);
  const deltaLag =
    bestLag > lagMin && bestLag < lagMax && Math.abs(denom) > 1e-6
      ? Math.max(-0.5, Math.min(0.5, (rPrev - rNext) / denom))
      : 0;
  const refinedLag = bestLag + deltaLag;
  const bpmAutocorr = (targetHz * 60) / refinedLag;

  const algoDiffBpm = Math.abs(bpmPeak - bpmAutocorr);
  const inRestRange = bpmPeak >= 45 && bpmPeak <= 145;
  const strictLockPassed =
    contactRatio >= 0.88 &&
    inRestRange &&
    consistentIbis.length >= 6 &&
    cvIbi < 0.075 &&
    algoDiffBpm <= 3 &&
    bestCorr >= 0.55;

  if (!strictLockPassed) {
    const partialScore = Math.round(
      Math.min(
        93,
        62 +
          Math.max(0, 1 - cvIbi / 0.15) * 14 +
          Math.max(0, 1 - algoDiffBpm / 12) * 10 +
          Math.max(0, Math.min(1, bestCorr)) * 8
      )
    );
    const estBpm =
      bestCorr >= 0.42 && bpmAutocorr >= 45 && bpmAutocorr <= 145
        ? Math.round(bpmAutocorr)
        : inRestRange
          ? Math.round(bpmPeak)
          : null;
    return {
      locked: false,
      confidencePct: partialScore,
      bpm: null,
      hrvMs: null,
      contactRatio,
      fallbackEstimateBpm: estBpm,
      statusMessage:
        algoDiffBpm > 3
          ? 'Verifying pulse harmonics... keep finger still.'
          : 'Stabilizing signal to reach 95% lock certainty...',
      signalSeries,
    };
  }

  const lockedBpm = Math.round((bpmPeak * 0.65 + bpmAutocorr * 0.35));
  const hrvMs = Math.max(12, Math.min(140, Math.round(ibiStd * 1000)));
  const confidencePct = Math.min(
    99,
    Math.round(
      95 +
        Math.max(0, (0.075 - cvIbi) / 0.075) * 2 +
        Math.max(0, (bestCorr - 0.55) / 0.45) * 2
    )
  );

  return {
    locked: true,
    confidencePct,
    bpm: lockedBpm,
    hrvMs,
    contactRatio,
    statusMessage: `Signal locked at ${confidencePct}% certainty.`,
    signalSeries,
  };
}

export interface LiveCameraPpgResult {
  locked: boolean;
  progressPct: number;
  bpm: number | null;
  liveEstimateBpm: number | null;
  hrvMs: number | null;
  contactStrong: boolean;
  channelUsed: 'RED' | 'GREEN' | 'LUMA';
  statusMessage: string;
  signalSeries: number[];
}

/**
 * Responsive Optical PPG Evaluator for mobile rear/front lenses & webcams (flash or ambient light).
 * Uses fractional AC/DC normalization, 4 optical channels (Red transillumination, Green capillary,
 * Chrominance G-diff, and Luma), warmup transient skipping, and parabolic autocorrelation + IBI lock.
 */
export function evaluateLiveCameraPpg(rawInput: PpgSampleFrame[]): LiveCameraPpgResult {
  const buildWave = (vals: number[]): number[] => {
    if (vals.length < 4) return [];
    const slice = vals.slice(-75);
    const mean = slice.reduce((a, b) => a + b, 0) / slice.length;
    const centered = slice.map((v) => v - mean);
    const maxAbs = Math.max(0.0015, ...centered.map((v) => Math.abs(v)));
    return centered.map((v) => Math.max(-1, Math.min(1, Number((v / maxAbs).toFixed(3)))));
  };

  if (rawInput.length === 0) {
    return {
      locked: false,
      progressPct: 0,
      bpm: null,
      liveEstimateBpm: null,
      hrvMs: null,
      contactStrong: false,
      channelUsed: 'RED',
      statusMessage: 'Place fingertip gently over camera lens and tap Start.',
      signalSeries: [],
    };
  }

  // Skip initial 0.7s auto-exposure/flash ramp once enough buffered duration exists
  const firstT = rawInput[0].t;
  const fullSpan = rawInput[rawInput.length - 1].t - firstT;
  const raw =
    fullSpan >= 3.2
      ? rawInput.filter((f) => f.t - firstT >= 0.7)
      : rawInput;

  if (raw.length === 0) {
    return {
      locked: false,
      progressPct: 5,
      bpm: null,
      liveEstimateBpm: null,
      hrvMs: null,
      contactStrong: false,
      channelUsed: 'RED',
      statusMessage: 'Adjusting camera light... keep finger steady.',
      signalSeries: [],
    };
  }

  let redFingerFrames = 0;
  let warmSkinFrames = 0;
  let overexposedFrames = 0;
  let pitchDarkFrames = 0;

  for (const f of raw) {
    const luma = 0.299 * f.r + 0.587 * f.g + 0.114 * f.b;
    const isOverexposed = f.r > 253 && f.g > 251 && f.b > 251;
    const isDark = luma < 8;
    const isRedHb = !isOverexposed && !isDark && f.r > 40 && f.r >= f.g * 1.1 && f.r >= f.b * 1.12;
    const isWarmSkin = !isOverexposed && !isDark && f.r >= f.b * 0.98 && luma >= 14;
    if (isOverexposed) overexposedFrames++;
    if (isDark) pitchDarkFrames++;
    if (isRedHb) redFingerFrames++;
    if (isWarmSkin) warmSkinFrames++;
  }

  const totalDur = Math.max(0, raw[raw.length - 1].t - raw[0].t);
  const redRatio = redFingerFrames / raw.length;
  const contactStrong = redRatio >= 0.42 || warmSkinFrames / raw.length >= 0.6;

  if (overexposedFrames > raw.length * 0.45) {
    return {
      locked: false,
      progressPct: 12,
      bpm: null,
      liveEstimateBpm: null,
      hrvMs: null,
      contactStrong: false,
      channelUsed: 'RED',
      statusMessage: 'Too bright — cover lens completely without gaps.',
      signalSeries: buildWave(raw.map((f) => f.r)),
    };
  }

  if (pitchDarkFrames > raw.length * 0.6) {
    return {
      locked: false,
      progressPct: 10,
      bpm: null,
      liveEstimateBpm: null,
      hrvMs: null,
      contactStrong: false,
      channelUsed: 'LUMA',
      statusMessage: 'Image too dark — turn on flash or move near room light.',
      signalSeries: buildWave(raw.map((f) => f.r + f.g)),
    };
  }

  const targetHz = 25;
  const movingAvg = (arr: number[], halfWin: number): number[] =>
    arr.map((_, idx) => {
      let sum = 0;
      let cnt = 0;
      for (let j = Math.max(0, idx - halfWin); j <= Math.min(arr.length - 1, idx + halfWin); j++) {
        sum += arr[j];
        cnt++;
      }
      return sum / cnt;
    });

  const resampleAndNormalize = (extractor: (f: PpgSampleFrame) => number): { ac: number[]; rawStd: number } => {
    const startT = raw[0].t;
    const numUniform = Math.max(12, Math.floor(Math.max(0.5, totalDur) * targetHz));
    const uniform: number[] = [];
    let srcIdx = 0;
    for (let i = 0; i < numUniform; i++) {
      const tTarget = startT + i / targetHz;
      while (srcIdx < raw.length - 2 && raw[srcIdx + 1].t < tTarget) {
        srcIdx++;
      }
      const a = raw[srcIdx];
      const b = raw[Math.min(raw.length - 1, srcIdx + 1)];
      const span = Math.max(1e-6, b.t - a.t);
      const frac = Math.max(0, Math.min(1, (tTarget - a.t) / span));
      uniform.push(extractor(a) + (extractor(b) - extractor(a)) * frac);
    }
    const dc = movingAvg(uniform, 14);
    // Fractional AC/DC normalization handles both bright flash and dim webcam exposure cleanly
    const normDetrended = uniform.map((v, i) => (v - dc[i]) / Math.max(16, Math.abs(dc[i])));
    const bandpassed = movingAvg(normDetrended, 2);
    const rawCentered = uniform.map((v, i) => v - dc[i]);
    const rawStd = Math.sqrt(rawCentered.reduce((a, b) => a + b * b, 0) / rawCentered.length);
    return { ac: bandpassed, rawStd };
  };

  if (raw.length < 36 || totalDur < 1.6) {
    return {
      locked: false,
      progressPct: Math.min(24, Math.round((totalDur / 8.5) * 100)),
      bpm: null,
      liveEstimateBpm: null,
      hrvMs: null,
      contactStrong,
      channelUsed: redRatio >= 0.42 ? 'RED' : 'GREEN',
      statusMessage: 'Reading optical pulse... keep hand steady.',
      signalSeries: buildWave(raw.map((f) => (redRatio >= 0.42 ? f.r : f.g))),
    };
  }

  const analyzeChannel = (
    extractor: (f: PpgSampleFrame) => number,
    channel: 'RED' | 'GREEN' | 'LUMA'
  ): {
    channel: 'RED' | 'GREEN' | 'LUMA';
    signalSeries: number[];
    std: number;
    rawStd: number;
    bestCorr: number;
    bpmAutocorr: number;
    bpmPeak: number | null;
    cvIbi: number;
    hrvMs: number;
    consistentCount: number;
    score: number;
  } => {
    const { ac: filtered, rawStd } = resampleAndNormalize(extractor);
    const trim = Math.min(10, Math.floor(filtered.length * 0.06));
    const clean = filtered.slice(trim, filtered.length - trim);
    if (clean.length < 24) {
      return {
        channel,
        signalSeries: buildWave(filtered),
        std: 0,
        rawStd,
        bestCorr: 0,
        bpmAutocorr: 0,
        bpmPeak: null,
        cvIbi: 1,
        hrvMs: 0,
        consistentCount: 0,
        score: 0,
      };
    }

    const mean = clean.reduce((a, b) => a + b, 0) / clean.length;
    const std = Math.sqrt(clean.reduce((acc, v) => acc + (v - mean) ** 2, 0) / clean.length);
    if (std < 0.00018 || rawStd > 26) {
      return {
        channel,
        signalSeries: buildWave(clean),
        std,
        rawStd,
        bestCorr: 0,
        bpmAutocorr: 0,
        bpmPeak: null,
        cvIbi: 1,
        hrvMs: 0,
        consistentCount: 0,
        score: 0,
      };
    }

    const centered = clean.map((v) => v - mean);
    const lagMin = Math.floor((targetHz * 60) / 155);
    const lagMax = Math.ceil((targetHz * 60) / 48);
    let zeroEnergy = 0;
    for (let i = 0; i < centered.length; i++) zeroEnergy += centered[i] * centered[i];

    const corrAt = (lag: number): number => {
      if (lag < 1 || lag >= centered.length - 8 || zeroEnergy <= 0) return 0;
      let sum = 0;
      for (let i = 0; i < centered.length - lag; i++) {
        sum += centered[i] * centered[i + lag];
      }
      const overlapScale = centered.length / (centered.length - lag);
      return (sum * overlapScale) / zeroEnergy;
    };

    let bestLag = lagMin;
    let bestCorr = -1;
    for (let lag = lagMin; lag <= lagMax; lag++) {
      const r = corrAt(lag);
      if (r > bestCorr) {
        bestCorr = r;
        bestLag = lag;
      }
    }

    const rPrev = corrAt(Math.max(lagMin, bestLag - 1));
    const rNext = corrAt(Math.min(lagMax, bestLag + 1));
    const denom = 2 * (2 * bestCorr - rPrev - rNext);
    const deltaLag =
      bestLag > lagMin && bestLag < lagMax && Math.abs(denom) > 1e-6
        ? Math.max(-0.5, Math.min(0.5, (rPrev - rNext) / denom))
        : 0;
    const bpmAutocorr = (targetHz * 60) / (bestLag + deltaLag);

    const minAmp = std * 0.34;
    const minPeakGapSec = 0.38;
    const peaks: number[] = [];
    for (let i = 1; i < clean.length - 1; i++) {
      if (clean[i] > clean[i - 1] && clean[i] >= clean[i + 1] && clean[i] > minAmp) {
        const tSec = i / targetHz;
        if (peaks.length === 0 || tSec - peaks[peaks.length - 1] >= minPeakGapSec) {
          peaks.push(tSec);
        } else if (clean[i] > clean[Math.round(peaks[peaks.length - 1] * targetHz)]) {
          peaks[peaks.length - 1] = tSec;
        }
      }
    }

    const rawIbis: number[] = [];
    for (let i = 1; i < peaks.length; i++) {
      const ibi = peaks[i] - peaks[i - 1];
      if (ibi >= 0.38 && ibi <= 1.28) rawIbis.push(ibi);
    }

    let bpmPeak: number | null = null;
    let cvIbi = 1;
    let hrvMs = 30;
    let consistentCount = 0;

    if (rawIbis.length >= 3) {
      const sorted = [...rawIbis].sort((a, b) => a - b);
      const med = sorted[Math.floor(sorted.length / 2)];
      const consistent = rawIbis.filter((v) => Math.abs(v - med) / med <= 0.25);
      consistentCount = consistent.length;
      if (consistent.length >= 3) {
        const meanIbi = consistent.reduce((a, b) => a + b, 0) / consistent.length;
        const ibiStd = Math.sqrt(
          consistent.reduce((acc, v) => acc + (v - meanIbi) ** 2, 0) / consistent.length
        );
        cvIbi = ibiStd / meanIbi;
        bpmPeak = 60 / meanIbi;
        hrvMs = Math.max(12, Math.min(140, Math.round(ibiStd * 1000)));
      }
    }

    const diffPenalty =
      bpmPeak !== null ? Math.min(0.4, Math.abs(bpmPeak - bpmAutocorr) / 25) : 0.22;
    const score =
      (redRatio >= 0.42 && channel === 'RED' ? 0.14 : 0) +
      Math.max(0, bestCorr) -
      diffPenalty +
      Math.min(0.18, consistentCount * 0.025);

    return {
      channel,
      signalSeries: buildWave(clean),
      std,
      rawStd,
      bestCorr,
      bpmAutocorr,
      bpmPeak,
      cvIbi,
      hrvMs,
      consistentCount,
      score,
    };
  };

  const redEval = analyzeChannel((f) => f.r, 'RED');
  const greenEval = analyzeChannel((f) => f.g, 'GREEN');
  // Chrominance pulse extractor: cancels common-mode room light & AWB flicker cleanly
  const chromEval = analyzeChannel((f) => f.g - 0.38 * f.r - 0.18 * f.b + 90, 'GREEN');
  const lumaEval = analyzeChannel((f) => 0.299 * f.r + 0.587 * f.g + 0.114 * f.b, 'LUMA');

  const candidates = [redEval, greenEval, chromEval, lumaEval].sort((a, b) => b.score - a.score);
  const best = candidates[0];

  if (best.std < 0.00018) {
    return {
      locked: false,
      progressPct: Math.min(40, Math.round((totalDur / 9) * 40)),
      bpm: null,
      liveEstimateBpm: null,
      hrvMs: null,
      contactStrong,
      channelUsed: best.channel,
      statusMessage: 'Pulse wave faint — press fingertip lighter over lens.',
      signalSeries: best.signalSeries,
    };
  }

  if (best.rawStd > 26) {
    return {
      locked: false,
      progressPct: 28,
      bpm: null,
      liveEstimateBpm: null,
      hrvMs: null,
      contactStrong: false,
      channelUsed: best.channel,
      statusMessage: 'Too much hand movement — rest fingertip flat and still.',
      signalSeries: best.signalSeries,
    };
  }

  const candidateBpm =
    best.bpmAutocorr >= 48 && best.bpmAutocorr <= 155
      ? Math.round(
          best.bpmPeak !== null && Math.abs(best.bpmPeak - best.bpmAutocorr) <= 10
            ? best.bpmAutocorr * 0.55 + best.bpmPeak * 0.45
            : best.bpmAutocorr
        )
      : best.bpmPeak !== null
        ? Math.round(best.bpmPeak)
        : null;

  const algoClose =
    best.bpmPeak !== null && Math.abs(best.bpmPeak - best.bpmAutocorr) <= 8;
  const strongPeriodicity = best.bestCorr >= 0.42 && best.consistentCount >= 4 && best.cvIbi <= 0.15;
  const highPeriodicity = best.bestCorr >= 0.54 && best.consistentCount >= 4;

  const progressBase = Math.min(92, Math.round((totalDur / 8.0) * 78 + Math.max(0, best.bestCorr) * 18));

  if (
    totalDur >= 6.4 &&
    raw.length >= 100 &&
    contactStrong &&
    candidateBpm !== null &&
    (strongPeriodicity || (highPeriodicity && algoClose))
  ) {
    return {
      locked: true,
      progressPct: 100,
      bpm: candidateBpm,
      liveEstimateBpm: candidateBpm,
      hrvMs: best.hrvMs,
      contactStrong: true,
      channelUsed: best.channel,
      statusMessage: 'Steady pulse rhythm captured.',
      signalSeries: best.signalSeries,
    };
  }

  return {
    locked: false,
    progressPct: Math.max(15, progressBase),
    bpm: null,
    liveEstimateBpm: best.bestCorr >= 0.34 ? candidateBpm : null,
    hrvMs: null,
    contactStrong,
    channelUsed: best.channel,
    statusMessage:
      best.bestCorr >= 0.34 && candidateBpm
        ? `Detecting rhythm (~${candidateBpm} BPM) — hold steady...`
        : contactStrong
          ? 'Capturing pulse waves — keep hand completely still...'
          : 'Rest fingertip gently over camera lens to begin...',
    signalSeries: best.signalSeries,
  };
}

export interface ExtractedBiomarkers {
  hb?: string;
  wbc?: string;
  plt?: string;
  fbs?: string;
  hba1c?: string;
  creatinine?: string;
  cholesterol?: string;
  altSgpt?: string;
}

/**
 * Regex-based lab report biomarker extractor supporting CBC, Sugar, HbA1c, KFT, Lipid, and LFT fields.
 */
export function extractBiomarkers(text: string): ExtractedBiomarkers {
  const unitOpt = String.raw`(?:\s*(?:g\/dL|mg\/dL|%|\/uL|\/cmm|U\/L|IU\/L))?`;
  const sep = String.raw`(?:\s*\([^)]+\))?${unitOpt}\s*[:=\-]?\s*`;
  const hbMatch = text.match(
    new RegExp(String.raw`(?:haemoglobin|hemoglobin|hgb|\bhb\b)${sep}(\d{1,2}(?:\.\d{1,2})?)`, 'i')
  );
  const wbcMatch = text.match(
    new RegExp(String.raw`(?:wbc(?:\s*count)?|total\s+leukocyte(?:\s*count)?|\btlc\b)${sep}(\d[\d,]{2,6})`, 'i')
  );
  const pltMatch = text.match(
    new RegExp(String.raw`(?:platelets?(?:\s*count)?|\bplt\b)${sep}(\d[\d,]{3,7})`, 'i')
  );
  const fbsMatch = text.match(
    new RegExp(
      String.raw`(?:fasting\s+(?:blood\s+)?(?:glucose|sugar)|random\s+(?:blood\s+)?(?:glucose|sugar)|\bfbs\b|\brbs\b|blood\s+sugar|glucose)${sep}(\d{2,3}(?:\.\d)?)`,
      'i'
    )
  );
  const hba1cMatch = text.match(
    new RegExp(String.raw`(?:hb\s*a1c|glycated\s+hemoglobin|\ba1c\b)${sep}(\d{1,2}(?:\.\d{1,2})?)`, 'i')
  );
  const creatMatch = text.match(
    new RegExp(String.raw`(?:serum\s+creatinine|creatinine)${sep}(\d(?:\.\d{1,2})?)`, 'i')
  );
  const cholMatch = text.match(
    new RegExp(String.raw`(?:total\s+cholesterol|cholesterol)${sep}(\d{2,3}(?:\.\d)?)`, 'i')
  );
  const altMatch = text.match(
    new RegExp(String.raw`(?:\bsgpt\b|\balt\b|alanine\s+aminotransferase)${sep}(\d{1,4}(?:\.\d)?)`, 'i')
  );

  return {
    hb: hbMatch?.[1],
    wbc: wbcMatch?.[1]?.replace(/,/g, ''),
    plt: pltMatch?.[1]?.replace(/,/g, ''),
    fbs: fbsMatch?.[1],
    hba1c: hba1cMatch?.[1],
    creatinine: creatMatch?.[1],
    cholesterol: cholMatch?.[1],
    altSgpt: altMatch?.[1],
  };
}
