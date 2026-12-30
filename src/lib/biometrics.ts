import type { BiometricsProfile, TrainingGoal, WeightEntry } from './types';

export type BmiCategory = 'underweight' | 'normal' | 'overweight' | 'obese';

export interface BiometricsSummary {
  bmi: number;
  bmiCategory: BmiCategory;
  bmr: number;
  tdee: number;
  weeklyWeightTrendKg: number | null;
  trendAdjustmentKcal: number;
  targetCalories: number;
}

const MS_PER_DAY = 86_400_000;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function roundTo(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

function parseIsoDayNumber(dateIso: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) return null;
  const ms = Date.parse(`${dateIso}T12:00:00Z`);
  if (!Number.isFinite(ms)) return null;
  return ms / MS_PER_DAY;
}

export function calculateBmi(weightKg: number, heightCm: number): number {
  if (
    !Number.isFinite(weightKg) ||
    !Number.isFinite(heightCm) ||
    weightKg <= 0 ||
    heightCm <= 0
  ) {
    return 0;
  }

  const heightM = heightCm / 100;
  return roundTo(weightKg / (heightM * heightM), 1);
}

export function classifyBmi(bmi: number): BmiCategory {
  if (!Number.isFinite(bmi) || bmi < 18.5) return 'underweight';
  if (bmi < 25) return 'normal';
  if (bmi < 30) return 'overweight';
  return 'obese';
}

export function calculateBmr(
  profile: Pick<BiometricsProfile, 'sex' | 'age' | 'heightCm' | 'weightKg'>,
): number {
  const { sex, age, heightCm, weightKg } = profile;
  if (
    !Number.isFinite(age) ||
    !Number.isFinite(heightCm) ||
    !Number.isFinite(weightKg) ||
    age <= 0 ||
    heightCm <= 0 ||
    weightKg <= 0
  ) {
    return 0;
  }

  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return Math.max(0, Math.round(sex === 'male' ? base + 5 : base - 161));
}

export function calculateTdee(profile: BiometricsProfile): number {
  const bmr = calculateBmr(profile);
  if (bmr <= 0 || !Number.isFinite(profile.activityFactor)) return 0;
  return Math.round(bmr * clamp(profile.activityFactor, 1.1, 2.5));
}

export function calculateWeeklyWeightTrendKg(
  weightLog: readonly WeightEntry[],
  windowDays: number = 21,
): number | null {
  const parsed: Array<{ x: number; y: number }> = [];

  for (const entry of weightLog) {
    if (!Number.isFinite(entry.weightKg) || entry.weightKg <= 0) continue;
    const dayNum = parseIsoDayNumber(entry.date);
    if (dayNum === null) continue;
    parsed.push({ x: dayNum, y: entry.weightKg });
  }

  if (parsed.length < 2) return null;

  parsed.sort((a, b) => a.x - b.x);
  const last = parsed[parsed.length - 1];
  if (!last) return null;

  const minDay = last.x - Math.max(3, windowDays);
  const windowPoints = parsed.filter((pt) => pt.x >= minDay);
  if (windowPoints.length < 2) return null;

  const first = windowPoints[0];
  const latest = windowPoints[windowPoints.length - 1];
  if (!first || !latest || latest.x - first.x < 3) return null;

  const n = windowPoints.length;
  let sumX = 0;
  let sumY = 0;
  for (const pt of windowPoints) {
    sumX += pt.x;
    sumY += pt.y;
  }

  const meanX = sumX / n;
  const meanY = sumY / n;

  let numerator = 0;
  let denominator = 0;
  for (const pt of windowPoints) {
    const dx = pt.x - meanX;
    numerator += dx * (pt.y - meanY);
    denominator += dx * dx;
  }

  if (denominator <= 0) return null;
  const slopePerDay = numerator / denominator;
  return roundTo(slopePerDay * 7, 2);
}

function getGoalCalorieOffset(goal: TrainingGoal, weightKg: number): number {
  switch (goal) {
    case 'cut':
      return -clamp(Math.round((weightKg * 6) / 10) * 10, 250, 600);
    case 'lean_build':
      return 250;
    case 'strength':
      return 200;
    case 'endurance':
      return 150;
    case 'recomp':
      return 0;
  }
}

function getGoalTrendBandKg(goal: TrainingGoal): [number, number] {
  switch (goal) {
    case 'cut':
      return [-0.75, -0.25];
    case 'lean_build':
    case 'strength':
      return [0.1, 0.45];
    case 'endurance':
    case 'recomp':
      return [-0.2, 0.2];
  }
}

export function calculateCalorieTarget(
  profile: BiometricsProfile,
  weightLog: readonly WeightEntry[] = [],
): BiometricsSummary {
  const bmi = calculateBmi(profile.weightKg, profile.heightCm);
  const bmiCategory = classifyBmi(bmi);
  const bmr = calculateBmr(profile);
  const tdee = calculateTdee(profile);
  const weeklyWeightTrendKg = calculateWeeklyWeightTrendKg(weightLog);

  const baseTarget = tdee + getGoalCalorieOffset(profile.goal, profile.weightKg);
  let trendAdjustmentKcal = 0;

  if (weeklyWeightTrendKg !== null) {
    const [minWeekly, maxWeekly] = getGoalTrendBandKg(profile.goal);
    if (weeklyWeightTrendKg > maxWeekly + 0.05) {
      trendAdjustmentKcal = -100;
    } else if (weeklyWeightTrendKg < minWeekly - 0.05) {
      trendAdjustmentKcal = 100;
    }
  }

  const targetCalories = Math.max(
    bmr,
    Math.round(baseTarget + trendAdjustmentKcal),
  );

  return {
    bmi,
    bmiCategory,
    bmr,
    tdee,
    weeklyWeightTrendKg,
    trendAdjustmentKcal,
    targetCalories,
  };
}
