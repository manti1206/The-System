import type { BiometricsProfile, TrainingGoal, WeightEntry } from './types';

export type BmiCategory = 'underweight' | 'normal' | 'overweight' | 'obese';

export interface MacroBreakdown {
  proteinG: number;
  carbsG: number;
  fatG: number;
  proteinKcal: number;
  carbsKcal: number;
  fatKcal: number;
  proteinPct: number;
  carbsPct: number;
  fatPct: number;
}

export interface BiometricsSummary {
  bmi: number;
  bmiCategory: BmiCategory;
  bmiScaleRatio: number;
  bmr: number;
  tdee: number;
  weeklyWeightTrendKg: number | null;
  trendAdjustmentKcal: number;
  targetCalories: number;
  macros: MacroBreakdown;
  nutritionTip: string;
  targetWeightDeltaKg: number | null;
  estimatedWeeksToTarget: number | null;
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

function getProteinFactorPerKg(goal: TrainingGoal): number {
  switch (goal) {
    case 'cut':
      return 2.1;
    case 'recomp':
      return 2.0;
    case 'strength':
      return 1.9;
    case 'lean_build':
      return 1.8;
    case 'endurance':
      return 1.6;
  }
}

export function calculateMacros(
  targetCalories: number,
  weightKg: number,
  goal: TrainingGoal,
): MacroBreakdown {
  if (
    !Number.isFinite(targetCalories) ||
    !Number.isFinite(weightKg) ||
    targetCalories <= 0 ||
    weightKg <= 0
  ) {
    return {
      proteinG: 0,
      carbsG: 0,
      fatG: 0,
      proteinKcal: 0,
      carbsKcal: 0,
      fatKcal: 0,
      proteinPct: 0,
      carbsPct: 0,
      fatPct: 0,
    };
  }

  const maxProteinG = Math.floor((targetCalories * 0.45) / 4);
  const rawProteinG = Math.round(weightKg * getProteinFactorPerKg(goal));
  const proteinG = Math.max(0, Math.min(maxProteinG, rawProteinG));

  const minFatG = Math.round((targetCalories * 0.22) / 9);
  const maxFatG = Math.round((targetCalories * 0.32) / 9);
  const fatG = Math.max(minFatG, Math.min(maxFatG, Math.round(weightKg * 0.8)));

  const carbsG = Math.max(
    0,
    Math.round((targetCalories - proteinG * 4 - fatG * 9) / 4),
  );

  const proteinKcal = proteinG * 4;
  const fatKcal = fatG * 9;
  const carbsKcal = carbsG * 4;
  const totalKcal = Math.max(1, proteinKcal + fatKcal + carbsKcal);

  const proteinPct = Math.round((proteinKcal / totalKcal) * 100);
  const fatPct = Math.round((fatKcal / totalKcal) * 100);
  const carbsPct = Math.max(0, 100 - proteinPct - fatPct);

  return {
    proteinG,
    carbsG,
    fatG,
    proteinKcal,
    carbsKcal,
    fatKcal,
    proteinPct,
    carbsPct,
    fatPct,
  };
}

export function getBmiScaleRatio(bmi: number): number {
  if (!Number.isFinite(bmi) || bmi <= 0) return 0;
  return roundTo(clamp((bmi - 15) / (38 - 15), 0, 1), 3);
}

export function getNutritionTip(
  goal: TrainingGoal,
  bmiCategory: BmiCategory,
): string {
  if (bmiCategory === 'underweight') {
    return 'Prioriza un superávit ligero con comidas densas en energía y suficiente proteína diaria.';
  }
  switch (goal) {
    case 'cut':
      return bmiCategory === 'obese'
        ? 'Mantén proteína alta y déficit constante para perder grasa preservando músculo.'
        : 'Distribuye la proteína en 3–4 comidas y prioriza fibra y agua para controlar el hambre.';
    case 'lean_build':
      return 'Acompaña el superávit moderado con carbohidratos alrededor del entreno y 7–8 h de sueño.';
    case 'strength':
      return 'Asegura carbohidratos antes de entrenar pesado y no recortes grasas saludables.';
    case 'endurance':
      return 'Prioriza carbohidratos complejos y reposición de electrolitos en días exigentes.';
    case 'recomp':
      return 'Sostén tu peso actual manteniendo proteína alta y progresión constante en cargas.';
  }
}

export function estimateTargetWeightWeeks(
  currentWeightKg: number,
  targetWeightKg: number | undefined,
  goal: TrainingGoal,
): { deltaKg: number | null; estimatedWeeks: number | null } {
  if (
    !Number.isFinite(currentWeightKg) ||
    currentWeightKg <= 0 ||
    targetWeightKg === undefined ||
    !Number.isFinite(targetWeightKg) ||
    targetWeightKg <= 0
  ) {
    return { deltaKg: null, estimatedWeeks: null };
  }

  const deltaKg = roundTo(targetWeightKg - currentWeightKg, 1);
  if (Math.abs(deltaKg) < 0.3) {
    return { deltaKg, estimatedWeeks: 0 };
  }

  const paceKgPerWeek =
    deltaKg < 0
      ? goal === 'cut'
        ? 0.5
        : 0.35
      : goal === 'lean_build'
        ? 0.3
        : 0.25;

  return {
    deltaKg,
    estimatedWeeks: Math.max(1, Math.ceil(Math.abs(deltaKg) / paceKgPerWeek)),
  };
}

export function calculateCalorieTarget(
  profile: BiometricsProfile,
  weightLog: readonly WeightEntry[] = [],
): BiometricsSummary {
  const bmi = calculateBmi(profile.weightKg, profile.heightCm);
  const bmiCategory = classifyBmi(bmi);
  const bmiScaleRatio = getBmiScaleRatio(bmi);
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
  const macros = calculateMacros(targetCalories, profile.weightKg, profile.goal);
  const nutritionTip = getNutritionTip(profile.goal, bmiCategory);
  const targetEst = estimateTargetWeightWeeks(
    profile.weightKg,
    profile.targetWeightKg,
    profile.goal,
  );

  return {
    bmi,
    bmiCategory,
    bmiScaleRatio,
    bmr,
    tdee,
    weeklyWeightTrendKg,
    trendAdjustmentKcal,
    targetCalories,
    macros,
    nutritionTip,
    targetWeightDeltaKg: targetEst.deltaKg,
    estimatedWeeksToTarget: targetEst.estimatedWeeks,
  };
}
