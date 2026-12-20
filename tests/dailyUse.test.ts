import { describe, expect, it } from 'vitest';
import {
  buildPersonalizedPlanOffline,
  dailyMenuSeed,
  scaleExerciseByComfort,
} from '../src/data/remediesAndPlans';
import { normalizePersonProfile, type WellnessGoal } from '../src/types/clinical';
import { stableNotificationId } from '../src/utils/notificationIds';

const mk = (o: Record<string, unknown>) =>
  normalizePersonProfile({ id: 'p', accountId: 'a', name: 'T', workspace: 'GHARANA', chronicConditions: [], allergies: [], ...o } as never);

const GOALS: WellnessGoal[] = ['BALANCED', 'WEIGHT_LOSS', 'MUSCLE_GAIN', 'DIABETES_CONTROL', 'BP_FRIENDLY', 'ENERGY_STRENGTH', 'SENIOR_MOBILITY'];
const PROFILES = {
  adultMale: mk({ ageMonths: 360, sex: 'M', heightCm: 175, weightKg: 80 }),
  adultFemale: mk({ ageMonths: 300, sex: 'F', heightCm: 160, weightKg: 90 }),
  pregnant: mk({ ageMonths: 300, sex: 'F', heightCm: 160, weightKg: 60, isPregnantOrLactating: true }),
  child8: mk({ ageMonths: 96, sex: 'M', heightCm: 125, weightKg: 25 }),
  toddler: mk({ ageMonths: 36, sex: 'F', heightCm: 95, weightKg: 14 }),
  senior: mk({ ageMonths: 900, sex: 'M', heightCm: 165, weightKg: 70, chronicConditions: ['Diabetes', 'Hypertension'] }),
  postOp: mk({ ageMonths: 420, sex: 'M', heightCm: 170, weightKg: 75, recentSurgery: true }),
  allergic: mk({ ageMonths: 420, sex: 'F', heightCm: 150, weightKg: 40, allergies: ['egg', 'nuts', 'dairy'] }),
  noMeasurements: mk({ ageMonths: 420, sex: 'M' }),
  zeroMeasurements: mk({ ageMonths: 420, sex: 'M', heightCm: 0, weightKg: 0 }),
  absurdMeasurements: mk({ ageMonths: 420, sex: 'M', heightCm: 300, weightKg: 400 }),
  multiCondition: mk({ ageMonths: 780, sex: 'F', heightCm: 155, weightKg: 55, chronicConditions: ['Kidney disease', 'Asthma', 'Arthritis'] }),
  vegetarian: mk({ ageMonths: 240, sex: 'M', heightCm: 180, weightKg: 60, dietaryPreferences: ['VEGETARIAN'] }),
};
const DAYS = Array.from({ length: 14 }, (_, i) => dailyMenuSeed(new Date(2026, 11, 6 + i)));

describe('Daily-use consistency: two weeks of diet and exercise plans', () => {
  it('builds a complete, sane plan for every profile, goal and day (never throws)', () => {
    let built = 0;
    for (const [name, person] of Object.entries(PROFILES)) {
      for (const goal of GOALS) {
        for (const seed of DAYS) {
          const plan = buildPersonalizedPlanOffline(person, [goal], seed, 'BOTH');
          built++;
          expect(plan.dietMeals.length, `${name}/${goal}`).toBeGreaterThanOrEqual(4);
          expect(plan.workoutRoutine.length, `${name}/${goal}`).toBeGreaterThan(0);
          expect(plan.dailyWaterGoalMl).toBeGreaterThanOrEqual(500);
          expect(plan.dailyWaterGoalMl).toBeLessThanOrEqual(6000);
          expect(plan.dailyStepsGoal).toBeGreaterThanOrEqual(1000);
          expect(plan.dailyStepsGoal).toBeLessThanOrEqual(20000);
          for (const meal of plan.dietMeals) {
            expect(meal.title_en.trim().length).toBeGreaterThan(0);
            expect(meal.title_ur.trim().length).toBeGreaterThan(0);
            expect(meal.caloriesApprox).toBeGreaterThan(0);
          }
          for (const level of ['LIGHT', 'COMFORTABLE', 'STRONG'] as const) {
            for (const ex of plan.workoutRoutine) expect(scaleExerciseByComfort(ex, level).durationSec).toBeGreaterThan(0);
          }
        }
      }
    }
    expect(built).toBe(Object.keys(PROFILES).length * GOALS.length * 14);
  });

  it('rotates the menu day to day instead of repeating one menu forever', () => {
    const menus = new Set(DAYS.map((seed) => buildPersonalizedPlanOffline(PROFILES.adultMale, ['BALANCED'], seed, 'BOTH').dietMeals.map((m) => m.title_en).join('|')));
    expect(menus.size).toBeGreaterThanOrEqual(4);
  });

  it('never leaks a declared allergen (egg, nuts, dairy) into any meal on any day', () => {
    for (const seed of DAYS) {
      for (const goal of GOALS) {
        for (const m of buildPersonalizedPlanOffline(PROFILES.allergic, [goal], seed, 'BOTH').dietMeals) {
          const text = `${m.title_en} ${m.portions_en}`.toLowerCase();
          expect(text).not.toMatch(/\b(egg|eggs|omelette|omelet|scramble)\b/);
          expect(text).not.toMatch(/\b(almond|almonds|peanut|peanuts|walnut|cashew|pistachio|nuts?)\b/);
          expect(text.replace(/almond\/peanut butter|peanut butter|almond butter/g, '')).not.toMatch(/\b(milk|dahi|yogurt|yoghurt|raita|lassi|paneer|ghee|cheese)\b/);
        }
      }
    }
  });

  it('keeps a vegetarian plan free of meat, fish and eggs', () => {
    for (const seed of DAYS) {
      for (const goal of GOALS) {
        for (const m of buildPersonalizedPlanOffline(PROFILES.vegetarian, [goal], seed, 'BOTH').dietMeals) {
          expect(`${m.title_en} ${m.portions_en}`.toLowerCase()).not.toMatch(/\b(chicken|fish|salmon|tuna|beef|mutton|lamb|keema|mince|seekh|tikka|gosht|prawn|shrimp|egg|eggs|omelette|omelet|scramble)\b/);
        }
      }
    }
  });

  it('never gives children or pregnant women a calorie-cutting weight-loss plan', () => {
    for (const key of ['child8', 'toddler', 'pregnant'] as const) {
      const balanced = buildPersonalizedPlanOffline(PROFILES[key], ['BALANCED'], 5, 'BOTH').dietMeals.reduce((s, m) => s + m.caloriesApprox, 0);
      const loss = buildPersonalizedPlanOffline(PROFILES[key], ['WEIGHT_LOSS'], 5, 'BOTH').dietMeals.reduce((s, m) => s + m.caloriesApprox, 0);
      expect(loss).toBeGreaterThanOrEqual(balanced);
    }
    expect(buildPersonalizedPlanOffline(PROFILES.child8, ['WEIGHT_LOSS'], 0, 'BOTH').avoidNotes_en.join(' ')).toMatch(/pediatrician/i);
  });

  it('adds an energy-needs note so listed-meal calories are not mistaken for a full-day budget', () => {
    const plan = buildPersonalizedPlanOffline(PROFILES.adultMale, ['WEIGHT_LOSS'], 0, 'BOTH');
    expect(plan.avoidNotes_en.join(' ')).toMatch(/1,200 kcal/);
    expect(plan.avoidNotes_ur.length).toBe(plan.avoidNotes_en.length);
  });
});

describe('Menu of the day', () => {
  it('is stable within a day and advances by exactly one each local day all year (DST safe)', () => {
    expect(dailyMenuSeed(new Date(2026, 5, 15, 0, 5))).toBe(dailyMenuSeed(new Date(2026, 5, 15, 23, 55)));
    let prev = dailyMenuSeed(new Date(2026, 0, 1, 12));
    for (let day = 2; day <= 365; day++) {
      const d = new Date(2026, 0, day, 12);
      const cur = dailyMenuSeed(d);
      expect(cur - prev, d.toDateString()).toBe(1);
      prev = cur;
    }
  });

  it('differs across the new-year boundary', () => {
    expect(dailyMenuSeed(new Date(2027, 0, 1))).not.toBe(dailyMenuSeed(new Date(2026, 11, 31)));
  });
});

describe('Reminder notification IDs', () => {
  it('are deterministic, within the Android int range, and distinct per dose slot', () => {
    const id = 'alm_ab12cd34ef';
    expect(stableNotificationId(id, 0)).toBe(stableNotificationId(id, 0));
    expect(stableNotificationId(id, 1)).toBe(stableNotificationId(id, 0) + 1);
    for (let i = 0; i < 2000; i++) {
      const v = stableNotificationId(`alm_${i.toString(16).padStart(10, '0')}`, 1);
      expect(Number.isInteger(v)).toBe(true);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(2_147_483_647);
    }
  });

  it('do not collide for a realistic number of alarms (deterministic check of 3,000 alarm IDs)', () => {
    const seen = new Set<number>();
    for (let i = 0; i < 3000; i++) {
      for (const slot of [0, 1] as const) {
        const v = stableNotificationId(`alm_${i.toString(36).padStart(4, '0')}${(i * 7919).toString(36)}`, slot);
        expect(seen.has(v), `alarm ${i} slot ${slot}`).toBe(false);
        seen.add(v);
      }
    }
  });
});
