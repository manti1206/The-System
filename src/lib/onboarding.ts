import {
  calculateCalorieTarget,
  type MacroBreakdown,
} from './biometrics';
import { EXERCISE_CATALOG, filterExerciseLibrary } from './training';
import type {
  BiologicalSex,
  EquipmentProfile,
  FitnessLevel,
  HunterRank,
  InjuryArea,
  PlayerRole,
  TrainingGoal,
  WeekdayIndex,
} from './types';

export interface OnboardingInput {
  name: string;
  role: PlayerRole;
  sex: BiologicalSex;
  age: number;
  heightCm: number;
  weightKg: number;
  targetWeightKg?: number;
  activityFactor: number;
  goal: TrainingGoal;
  fitnessLevel: FitnessLevel;
  equipmentProfile: EquipmentProfile;
  injuries: readonly InjuryArea[];
  trainingDays: readonly WeekdayIndex[];
  todayIso: string;
}

export interface PotentialStatComparison {
  key: 'STR' | 'VIT' | 'AGI' | 'REC';
  label: string;
  currentScore: number;
  potentialScore: number;
}

export interface ProjectedRankMilestone {
  label: string;
  rank: HunterRank;
  score: number;
}

export interface OnboardingProjection {
  goalDateIso: string;
  goalDateFormatted: string;
  currentCapacityPct: number;
  potentialCapacityPct: number;
  wastedPotentialGapPct: number;
  projectedRankCurve: readonly ProjectedRankMilestone[];
  statComparisons: readonly PotentialStatComparison[];
  recommendedCalories: number;
  macros: MacroBreakdown;
  safeExercisesCount: number;
  bmi: number;
}

const SPANISH_MONTHS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
] as const;

const MS_PER_DAY = 86_400_000;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function addDaysIso(dateIso: string, days: number): string {
  const safeBase = /^\d{4}-\d{2}-\d{2}$/.test(dateIso)
    ? dateIso
    : '2026-01-01';
  const parsed = new Date(`${safeBase}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return safeBase;
  const shifted = new Date(parsed.getTime() + Math.round(days) * MS_PER_DAY);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const day = String(shifted.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatSpanishLongDate(dateIso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) return dateIso;
  const parts = dateIso.split('-');
  const year = parts[0] ?? '';
  const monthIdx = Number(parts[1] ?? '1') - 1;
  const day = Number(parts[2] ?? '1');
  const monthName = SPANISH_MONTHS[monthIdx] ?? '';
  if (!monthName) return dateIso;
  return `${day} de ${monthName} de ${year}`;
}

export function buildOnboardingProjection(
  input: OnboardingInput,
): OnboardingProjection {
  const goalDateIso = addDaysIso(input.todayIso, 90);
  const goalDateFormatted = formatSpanishLongDate(goalDateIso);

  const bio = calculateCalorieTarget({
    sex: input.sex,
    age: input.age,
    heightCm: input.heightCm,
    weightKg: input.weightKg,
    targetWeightKg: input.targetWeightKg,
    activityFactor: input.activityFactor,
    goal: input.goal,
  });

  const safeWithEquipment = filterExerciseLibrary(EXERCISE_CATALOG, {
    equipment: input.equipmentProfile,
    excludeInjuries: input.injuries,
  });
  const safeExercisesCount =
    safeWithEquipment.length > 0
      ? safeWithEquipment.length
      : filterExerciseLibrary(EXERCISE_CATALOG, {
          excludeInjuries: input.injuries,
        }).length;

  const baseCap =
    input.fitnessLevel === 'beginner'
      ? 28
      : input.fitnessLevel === 'intermediate'
        ? 44
        : 62;
  const dayBonus = Math.min(8, Math.max(0, input.trainingDays.length - 3) * 2);
  const currentCapacityPct = clamp(baseCap + dayBonus, 24, 68);
  const potentialCapacityPct = Math.min(94, currentCapacityPct + 44);
  const wastedPotentialGapPct = Math.max(
    18,
    potentialCapacityPct - currentCapacityPct,
  );

  const levelBase =
    input.fitnessLevel === 'beginner'
      ? 34
      : input.fitnessLevel === 'intermediate'
        ? 48
        : 60;

  const strBoost = input.goal === 'strength' || input.goal === 'lean_build' ? 6 : 2;
  const vitBoost = input.goal === 'cut' || input.goal === 'recomp' ? 5 : 3;
  const agiBoost = input.goal === 'endurance' || input.goal === 'cut' ? 6 : 2;
  const recBoost = input.injuries.length > 0 ? 7 : 4;

  const statComparisons: PotentialStatComparison[] = [
    {
      key: 'STR',
      label: 'Fuerza',
      currentScore: clamp(levelBase + 1, 30, 65),
      potentialScore: clamp(78 + strBoost + Math.floor(dayBonus / 2), 76, 92),
    },
    {
      key: 'VIT',
      label: 'Vitalidad',
      currentScore: clamp(levelBase - 2, 30, 65),
      potentialScore: clamp(77 + vitBoost, 76, 92),
    },
    {
      key: 'AGI',
      label: 'Agilidad',
      currentScore: clamp(levelBase - 3, 30, 65),
      potentialScore: clamp(76 + agiBoost, 76, 92),
    },
    {
      key: 'REC',
      label: 'Recuperación',
      currentScore: clamp(levelBase, 30, 65),
      potentialScore: clamp(78 + recBoost, 76, 92),
    },
  ];

  const reachesRankA =
    input.trainingDays.length >= 5 && input.fitnessLevel !== 'beginner';
  const projectedRankCurve: ProjectedRankMilestone[] = [
    { label: 'Hoy', rank: 'E', score: 15 },
    { label: 'Mes 1', rank: 'D', score: 40 },
    { label: 'Mes 2', rank: 'C', score: 66 },
    {
      label: 'Mes 3',
      rank: reachesRankA ? 'A' : 'B',
      score: reachesRankA ? 94 : 84,
    },
  ];

  return {
    goalDateIso,
    goalDateFormatted,
    currentCapacityPct,
    potentialCapacityPct,
    wastedPotentialGapPct,
    projectedRankCurve,
    statComparisons,
    recommendedCalories: bio.targetCalories,
    macros: bio.macros,
    safeExercisesCount,
    bmi: bio.bmi,
  };
}
