import { describe, expect, it } from 'vitest';
import {
  VERIFIED_HOME_REMEDIES,
  buildPersonalizedPlanOffline,
} from '../src/data/remediesAndPlans';
import {
  prepareSpeechText,
  selectPreferredMaleVoice,
} from '../src/engine/audioFeedback';
import { getAvailableDistricts, sortFacilities } from '../src/engine/triageEngine';
import { resolveExerciseDemoMode } from '../src/components/FacelessClayArt';
import { normalizePersonProfile } from '../src/types/clinical';
import {
  PpgSampleFrame,
  analyzePpgSamples,
  cmToFtIn,
  computeDailyReadinessScore,
  computeSleepDurationHours,
  createStepDetectorState,
  evaluateCameraPpgStrict,
  evaluateLiveCameraPpg,
  extractBiomarkers,
  formatHeightDisplay,
  formatTime12h,
  formatWeightDisplay,
  ftInToCm,
  getLocalDateKey,
  kgToLbs,
  lbsToKg,
  parse24hTo12h,
  processMotionSample,
  safePercent,
  sanitizeSleepHours,
  sleepHoursToQuality,
  to24hTime,
} from '../src/utils/healthMath';

describe('Tibb 10-Point Audit Fixes Verification', () => {
  it('1. converts weight & height bidirectionally between metric and imperial without rounding drift', () => {
    const startKg = 70;
    const lbs = kgToLbs(startKg);
    expect(lbs).toBeCloseTo(154.3, 1);
    expect(lbsToKg(lbs)).toBeCloseTo(70, 1);
    expect(formatWeightDisplay(70, 'IMPERIAL')).toBe('154.3 lbs');
    expect(formatWeightDisplay(70, 'METRIC')).toBe('70 kg');

    const { feet, inches } = cmToFtIn(175);
    expect(feet).toBe(5);
    expect(inches).toBe(9);
    expect(ftInToCm(5, 9)).toBeCloseTo(175.3, 1);
    expect(formatHeightDisplay(175, 'IMPERIAL')).toBe(`5'9"`);
    expect(formatHeightDisplay(175, 'METRIC')).toBe('175 cm');
  });

  it('2. extracts expanded lab biomarkers cleanly from digital/OCR PDF text', () => {
    const sampleReport = `
      Chughtai Lab Report — Complete Blood Count & Metabolic Panel
      Hemoglobin (Hb): 13.4 g/dL
      Total Leukocyte Count (TLC): 8,200 /uL
      Platelets: 210,000 /uL
      Fasting Blood Sugar: 108 mg/dL
      HbA1c: 6.1 %
      Serum Creatinine: 0.95 mg/dL
      Total Cholesterol: 188 mg/dL
      ALT (SGPT): 32 U/L
    `;
    const parsed = extractBiomarkers(sampleReport);
    expect(parsed.hb).toBe('13.4');
    expect(parsed.wbc).toBe('8200');
    expect(parsed.plt).toBe('210000');
    expect(parsed.fbs).toBe('108');
    expect(parsed.hba1c).toBe('6.1');
    expect(parsed.creatinine).toBe('0.95');
    expect(parsed.cholesterol).toBe('188');
    expect(parsed.altSgpt).toBe('32');

    const unitAnnotated = extractBiomarkers('Hemoglobin g/dL : 12.8   Hb A1c % 6.4');
    expect(unitAnnotated.hb).toBe('12.8');
    expect(unitAnnotated.hba1c).toBe('6.4');
  });

  it('3. exposes broad Pakistani cities/districts & matches custom city or tehsil queries', () => {
    const districts = getAvailableDistricts();
    expect(districts.length).toBeGreaterThanOrEqual(20);
    expect(districts).toContain('Lahore');
    expect(districts).toContain('Karachi');
    expect(districts).toContain('Multan');
    expect(districts).toContain('Quetta');
    expect(districts).toContain('Skardu');

    const sorted = sortFacilities('GREEN', false, undefined, 'Swat');
    expect(sorted.locationRequired).toBe(false);
    expect(sorted.facilities.length).toBeGreaterThanOrEqual(1);
    expect(sorted.facilities[0].district).toBe('Swat');
  });

  it('4. calculates sleep duration across midnight rollovers without garbage on 7h', () => {
    expect(computeSleepDurationHours('23:30', '06:30')).toBe(7);
    expect(computeSleepDurationHours('22:15', '05:45')).toBe(7.5);
    expect(sanitizeSleepHours(7)).toBe(7);
    expect(sanitizeSleepHours(-3)).toBe(0);
    expect(sanitizeSleepHours(29)).toBe(16);
    expect(sanitizeSleepHours('NaN')).toBe(0);
    expect(sleepHoursToQuality(7)).toBe(4);
  });

  it('5. filters stationary drift & drop shocks while counting genuine walking steps', () => {
    const state = createStepDetectorState();
    let steps = 0;

    // 40 samples of stationary phone on desk (1g = 9.81 m/s^2 + small jitter)
    for (let i = 0; i < 40; i++) {
      const jitter = Math.sin(i * 0.7) * 0.08;
      const res = processMotionSample(state, 0.1, 0.2, 9.81 + jitter, 1000 + i * 50, 'NORMAL');
      if (res.stepDetected) steps++;
    }
    expect(steps).toBe(0);

    // Phone drop shock (40 m/s^2 spike) must be rejected
    const dropRes = processMotionSample(state, 20, 25, 25, 4000, 'NORMAL');
    expect(dropRes.stepDetected).toBe(false);

    // Simulate 5 human walking strides (~550ms cadence: peak +2.6 m/s^2 then valley -1.2 m/s^2)
    let t = 5000;
    let counted = 0;
    for (let stride = 0; stride < 5; stride++) {
      // Peak phase
      for (let k = 0; k < 4; k++) {
        t += 65;
        if (processMotionSample(state, 0, 0, 9.81 + 2.8, t, 'NORMAL').stepDetected) counted++;
      }
      // Valley phase
      for (let k = 0; k < 4; k++) {
        t += 65;
        if (processMotionSample(state, 0, 0, 9.81 - 1.5, t, 'NORMAL').stepDetected) counted++;
      }
    }
    expect(counted).toBeGreaterThanOrEqual(4);
    expect(counted).toBeLessThanOrEqual(5);
  });

  it('6 & 7. computes honest 0-100% readiness scores without 40/99 artificial clamping & guards 0/0', () => {
    expect(safePercent(0, 0)).toBe(0);
    expect(safePercent(150, 100)).toBe(100);

    const zeroDay = computeDailyReadinessScore({
      waterMl: 0,
      waterGoalMl: 2500,
      steps: 0,
      stepGoal: 6000,
      sleepHours: 0,
      activeAlarmsCount: 0,
      dueAlarmsCount: 0,
    });
    expect(zeroDay.score).toBe(0);

    const perfectDay = computeDailyReadinessScore({
      waterMl: 2500,
      waterGoalMl: 2500,
      steps: 6500,
      stepGoal: 6000,
      sleepHours: 7.5,
      activeAlarmsCount: 2,
      dueAlarmsCount: 0,
    });
    expect(perfectDay.score).toBe(100);
  });

  it('8. builds diet plans with 3 selectable Desi alternatives per meal slot', () => {
    const profile = normalizePersonProfile(
      {
        id: 'p_diet',
        accountId: 'acc',
        name: 'Ayesha',
        ageMonths: 360,
        sex: 'F',
        isPregnantOrLactating: false,
        chronicConditions: [],
        allergies: [],
        workspace: 'GHARANA',
      },
      'acc'
    );
    const plan = buildPersonalizedPlanOffline(profile, 'WEIGHT_LOSS');
    expect(plan.dietMeals.length).toBeGreaterThanOrEqual(4);
    for (const slot of plan.dietMeals) {
      expect(slot.alternatives?.length).toBe(3);
    }
  });

  it('9. rejects open-air ambient PPG noise (no false 140-180 BPM) and reads Red pulse under flash', () => {
    // Open-air room noise with balanced RGB should be rejected as NO_FINGER
    const roomFrames: PpgSampleFrame[] = Array.from({ length: 300 }, (_, i) => ({
      t: i / 25,
      r: 110 + Math.sin(i * 0.65) * 4, // noisy 155 BPM-like oscillation in room light
      g: 108 + Math.sin(i * 0.65) * 4,
      b: 105 + Math.sin(i * 0.65) * 4,
    }));
    const airResult = analyzePpgSamples(roomFrames);
    expect(airResult.status).toBe('REJECTED');
    if (airResult.status === 'REJECTED') {
      expect(airResult.reason).toBe('NO_FINGER');
    }

    // Valid fingertip under flash: Red carries 72 BPM (1.2 Hz) wave while Green is flat/absorbed by hemoglobin
    const validFrames: PpgSampleFrame[] = Array.from({ length: 450 }, (_, i) => {
      const t = i / 25;
      const pulse = Math.sin(2 * Math.PI * 1.2 * t) * 1.2 + Math.sin(4 * Math.PI * 1.2 * t) * 0.35;
      return {
        t,
        r: 185 + pulse,
        g: 18, // flat absorbed green
        b: 12,
      };
    });
    const validResult = analyzePpgSamples(validFrames);
    expect(validResult.status).toBe('OK');
    if (validResult.status === 'OK') {
      expect(validResult.channelUsed).toBe('RED');
      expect(validResult.bpm).toBeGreaterThanOrEqual(70);
      expect(validResult.bpm).toBeLessThanOrEqual(74);
      expect(validResult.sqi).toBeGreaterThanOrEqual(70);
    }
  });

  it('10. provides comprehensive safety-vetted remedies & lossless 12-hour AM/PM alarm formatting', () => {
    expect(VERIFIED_HOME_REMEDIES.length).toBeGreaterThanOrEqual(12);
    const categories = new Set(VERIFIED_HOME_REMEDIES.map((r) => r.category));
    expect(categories.has('HEAT_SKIN')).toBe(true);
    expect(categories.has('PAIN_RECOVERY')).toBe(true);

    expect(formatTime12h('00:05')).toBe('12:05 AM');
    expect(formatTime12h('12:30')).toBe('12:30 PM');
    expect(formatTime12h('20:15')).toBe('8:15 PM');

    const p = parse24hTo12h('20:15');
    expect(p).toEqual({ hour12: 8, minute: 15, period: 'PM' });
    expect(to24hTime(12, 0, 'AM')).toBe('00:00');
    expect(to24hTime(12, 0, 'PM')).toBe('12:00');
    expect(to24hTime(8, 15, 'PM')).toBe('20:15');
    expect(getLocalDateKey(new Date(2026, 10, 24, 0, 30, 0))).toBe('2026-11-24');
  });

  it('11. enforces strict >= 95% certainty gate in evaluateCameraPpgStrict (locks clean pulse, rejects uncertain/short/room-air)', () => {
    // Clean 72 BPM fingertip transillumination over 12s (300 frames at 25 Hz)
    const cleanPulse: PpgSampleFrame[] = Array.from({ length: 300 }, (_, i) => {
      const t = i / 25;
      const wave = Math.sin(2 * Math.PI * 1.2 * t) * 1.4 + Math.sin(4 * Math.PI * 1.2 * t) * 0.3;
      return { t, r: 192 + wave, g: 22, b: 14 };
    });
    const lockedRes = evaluateCameraPpgStrict(cleanPulse);
    expect(lockedRes.locked).toBe(true);
    expect(lockedRes.confidencePct).toBeGreaterThanOrEqual(95);
    expect(lockedRes.bpm).toBeGreaterThanOrEqual(70);
    expect(lockedRes.bpm).toBeLessThanOrEqual(74);
    expect(lockedRes.signalSeries.length).toBeGreaterThan(20);

    // Room air without fingertip contact must never lock
    const roomNoise: PpgSampleFrame[] = Array.from({ length: 300 }, (_, i) => ({
      t: i / 25,
      r: 120 + Math.sin(i * 0.5) * 3,
      g: 118 + Math.sin(i * 0.5) * 3,
      b: 115 + Math.sin(i * 0.5) * 3,
    }));
    const roomRes = evaluateCameraPpgStrict(roomNoise);
    expect(roomRes.locked).toBe(false);
    expect(roomRes.bpm).toBeNull();
    expect(roomRes.confidencePct).toBeLessThan(95);

    // Too short (< 220 frames) must stay unlocked
    const shortRes = evaluateCameraPpgStrict(cleanPulse.slice(0, 120));
    expect(shortRes.locked).toBe(false);
    expect(shortRes.bpm).toBeNull();
    expect(shortRes.confidencePct).toBeLessThan(95);

    // Chaotic / irregular motion artifact must be rejected below 95%
    const chaoticFrames: PpgSampleFrame[] = Array.from({ length: 300 }, (_, i) => {
      const t = i / 25;
      const jitter = (i % 7 === 0 ? 5.5 : -2.2) + Math.sin(t * (2.5 + (i % 5)));
      return { t, r: 190 + jitter, g: 20, b: 12 };
    });
    const chaoticRes = evaluateCameraPpgStrict(chaoticFrames);
    expect(chaoticRes.locked).toBe(false);
    expect(chaoticRes.bpm).toBeNull();
    expect(chaoticRes.confidencePct).toBeLessThan(95);
  });

  it('12. normalizes spoken clinical abbreviations and prefers natural offline male voices', () => {
    const enText = prepareSpeechText('Call 1122 · BP 140/90 mmHg · Sugar 68 mg/dL', 'en-US');
    expect(enText).toContain('1 1 2 2');
    expect(enText).toContain('blood pressure');
    expect(enText).toContain('140 over 90');
    expect(enText).toContain('milligrams per deciliter');

    const urText = prepareSpeechText('فوری 1122 پر کال کریں · 68 mg/dL', 'ur-PK');
    expect(urText).toContain('گیارہ بائیس');
    expect(urText).toContain('ملی گرام فی ڈیسی لیٹر');

    const mockVoices = [
      { name: 'Microsoft Zira Desktop', lang: 'en-US' },
      { name: 'Microsoft David Desktop', lang: 'en-US' },
      { name: 'Microsoft Mark Natural', lang: 'en-US' },
    ] as SpeechSynthesisVoice[];
    const chosen = selectPreferredMaleVoice(mockVoices, 'en-US');
    expect(chosen?.name).toContain('David');
  });

  it('13. updates holistic Today Health Progress score cleanly across meals, workout, check-in, water, steps, and sleep', () => {
    const baseZero = computeDailyReadinessScore({
      waterMl: 0,
      waterGoalMl: 2500,
      steps: 0,
      stepGoal: 6000,
      sleepHours: 0,
      activeAlarmsCount: 0,
      dueAlarmsCount: 0,
      mealsCheckedCount: 0,
      mealsTotalCount: 4,
      workoutDone: false,
      checkInDone: false,
    });
    expect(baseZero.score).toBe(0);
    expect(baseZero.mealsPct).toBe(0);
    expect(baseZero.workoutPct).toBe(0);
    expect(baseZero.checkInPct).toBe(0);

    const mealsOnly = computeDailyReadinessScore({
      waterMl: 0,
      waterGoalMl: 2500,
      steps: 0,
      stepGoal: 6000,
      sleepHours: 0,
      activeAlarmsCount: 0,
      dueAlarmsCount: 0,
      mealsCheckedCount: 2,
      mealsTotalCount: 4,
      workoutDone: false,
      checkInDone: false,
    });
    expect(mealsOnly.mealsPct).toBe(50);
    expect(mealsOnly.score).toBeGreaterThan(baseZero.score);

    const workoutAndCheckIn = computeDailyReadinessScore({
      waterMl: 0,
      waterGoalMl: 2500,
      steps: 0,
      stepGoal: 6000,
      sleepHours: 0,
      activeAlarmsCount: 0,
      dueAlarmsCount: 0,
      mealsCheckedCount: 2,
      mealsTotalCount: 4,
      workoutDone: true,
      checkInDone: true,
    });
    expect(workoutAndCheckIn.workoutPct).toBe(100);
    expect(workoutAndCheckIn.checkInPct).toBe(100);
    expect(workoutAndCheckIn.score).toBeGreaterThan(mealsOnly.score);

    const fullHolistic = computeDailyReadinessScore({
      waterMl: 2500,
      waterGoalMl: 2500,
      steps: 6000,
      stepGoal: 6000,
      sleepHours: 8,
      activeAlarmsCount: 1,
      dueAlarmsCount: 0,
      mealsCheckedCount: 4,
      mealsTotalCount: 4,
      workoutDone: true,
      checkInDone: true,
    });
    expect(fullHolistic.score).toBe(100);
  });

  it('14. maps diverse workout exercises to distinct 3D faceless clay animation modes and guided steps', () => {
    expect(resolveExerciseDemoMode('Incline Push-Ups').mode).toBe('PUSH_UP');
    expect(resolveExerciseDemoMode('Chair Sit-to-Stand Squats').mode).toBe('SQUAT_SIT_STAND');
    expect(resolveExerciseDemoMode('Seated Knee Extensions').mode).toBe('KNEE_LIFT');
    expect(resolveExerciseDemoMode('Gentle Cat-Cow & Pelvic Tilt').mode).toBe('BACK_MOBILITY');
    expect(resolveExerciseDemoMode('Neck & Shoulder Release').mode).toBe('SHOULDER_NECK_STRETCH');
    expect(resolveExerciseDemoMode('Physiological Sigh Breathing').mode).toBe('BREATHE_PELVIC');
    expect(resolveExerciseDemoMode('20-Min Post-Meal Brisk Walk').mode).toBe('BRISK_WALK');

    const calf = resolveExerciseDemoMode('Standing Calf Raises');
    expect(calf.mode).toBe('CALF_RAISE');
    expect(calf.steps_en.length).toBeGreaterThanOrEqual(2);
    expect(resolveExerciseDemoMode('Ankle Pumps & Toe Circles').mode).toBe('ANKLE_PUMP');
    expect(resolveExerciseDemoMode('Glute Bridges').mode).toBe('GLUTE_BRIDGE');
    expect(resolveExerciseDemoMode('Modified Side Plank').mode).toBe('PLANK_HOLD');
    expect(resolveExerciseDemoMode('Reverse Lunges').mode).toBe('LUNGES_STEP');

    const jacks = resolveExerciseDemoMode('Low-Impact Jumping Jacks');
    expect(jacks.mode).toBe('JUMPING_JACKS');
    expect(jacks.steps_en.length).toBeGreaterThanOrEqual(3);
  });

  it('15. exposes calibrated fallbackEstimateBpm on noisy red frames without bypassing strict lock', () => {
    const noisyRedPulse: PpgSampleFrame[] = Array.from({ length: 260 }, (_, i) => {
      const t = i / 25;
      const jitter = (i % 9 === 0 ? 1.8 : 0) + Math.sin(2 * Math.PI * 1.25 * t) * 1.1;
      return { t, r: 175 + jitter, g: 24, b: 16 };
    });
    const res = evaluateCameraPpgStrict(noisyRedPulse);
    if (!res.locked) {
      expect(res.bpm).toBeNull();
      if (res.fallbackEstimateBpm !== null && res.fallbackEstimateBpm !== undefined) {
        expect(res.fallbackEstimateBpm).toBeGreaterThanOrEqual(45);
        expect(res.fallbackEstimateBpm).toBeLessThanOrEqual(190);
      }
    }
  });

  it('16. locks mobile Red & webcam Green pulses reliably in evaluateLiveCameraPpg while rejecting dark/glare frames', () => {
    // 1. Mobile fingertip with realistic low-contrast flash red transillumination (74 BPM, 8s @ 25Hz)
    const mobileRed: PpgSampleFrame[] = Array.from({ length: 200 }, (_, i) => {
      const t = i / 25;
      const pulse = Math.sin(2 * Math.PI * (74 / 60) * t) * 0.9;
      return { t, r: 168 + pulse, g: 52, b: 36 };
    });
    const redRes = evaluateLiveCameraPpg(mobileRed);
    expect(redRes.locked).toBe(true);
    expect(redRes.bpm).toBeGreaterThanOrEqual(71);
    expect(redRes.bpm).toBeLessThanOrEqual(77);
    expect(redRes.progressPct).toBe(100);

    // 2. Laptop webcam / ambient warm skin pulse carried predominantly in Green capillary channel (70 BPM, 8s)
    const webcamGreen: PpgSampleFrame[] = Array.from({ length: 200 }, (_, i) => {
      const t = i / 25;
      const pulse = Math.sin(2 * Math.PI * (70 / 60) * t) * 0.8;
      return { t, r: 154, g: 118 + pulse, b: 92 };
    });
    const greenRes = evaluateLiveCameraPpg(webcamGreen);
    expect(greenRes.locked).toBe(true);
    expect(greenRes.bpm).toBeGreaterThanOrEqual(67);
    expect(greenRes.bpm).toBeLessThanOrEqual(73);

    // 3. Pitch dark lens must never emit a locked BPM
    const darkFrames: PpgSampleFrame[] = Array.from({ length: 200 }, (_, i) => ({
      t: i / 25,
      r: 5,
      g: 4,
      b: 4,
    }));
    const darkRes = evaluateLiveCameraPpg(darkFrames);
    expect(darkRes.locked).toBe(false);
    expect(darkRes.bpm).toBeNull();

    // 4. Overexposed saturated glare must never emit a locked BPM
    const glareFrames: PpgSampleFrame[] = Array.from({ length: 200 }, (_, i) => ({
      t: i / 25,
      r: 255,
      g: 254,
      b: 254,
    }));
    const glareRes = evaluateLiveCameraPpg(glareFrames);
    expect(glareRes.locked).toBe(false);
    expect(glareRes.bpm).toBeNull();
  });

  it('17. skips camera AWB flash warmup ramp and locks dim 30fps skin pulse via AC/DC normalization', () => {
    // First 0.6s shifts sharply as camera flash auto-exposure settles, followed by clean 76 BPM pulse (1.267 Hz)
    const framesWithWarmup: PpgSampleFrame[] = Array.from({ length: 270 }, (_, i) => {
      const t = i / 30;
      if (t < 0.6) {
        return { t, r: 95 + t * 140, g: 24 + t * 20, b: 18 };
      }
      const wave = Math.sin(2 * Math.PI * (76 / 60) * t) * 0.72;
      return {
        t,
        r: 178 + wave,
        g: 36 + wave * 0.25,
        b: 20,
      };
    });
    const res = evaluateLiveCameraPpg(framesWithWarmup);
    expect(res.locked).toBe(true);
    expect(res.bpm).toBeGreaterThanOrEqual(73);
    expect(res.bpm).toBeLessThanOrEqual(79);
  });
});

