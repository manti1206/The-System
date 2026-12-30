import type {
  EquipmentProfile,
  StatKey,
  TrainingGoal,
  WorkoutSession,
  WorkoutSet,
} from './types';

export type MovementPattern =
  | 'push'
  | 'pull'
  | 'legs'
  | 'hinge'
  | 'core'
  | 'conditioning';

export interface ExerciseDefinition {
  id: string;
  name: string;
  pattern: MovementPattern;
  primaryStat: StatKey;
  supportedEquipment: readonly EquipmentProfile[];
  defaultRepRange: string;
  isLoaded: boolean;
}

export interface StallCheckOptions {
  goal: TrainingGoal;
  isDeload?: boolean;
}

export interface StallCheckItem {
  exerciseId: string;
  exerciseName: string;
  targetRepRange: string;
  recentE1RMs: readonly [number, number, number];
  stalled: boolean;
  reason: string;
}

export interface StallReport {
  stalledExercises: StallCheckItem[];
  suggestEarlyDeload: boolean;
  skippedReason: 'cut' | 'deload' | null;
}

export const EXERCISE_CATALOG: readonly ExerciseDefinition[] = [
  {
    id: 'pushup',
    name: 'Flexiones',
    pattern: 'push',
    primaryStat: 'STR',
    supportedEquipment: ['bodyweight', 'minimal'],
    defaultRepRange: '8-15',
    isLoaded: false,
  },
  {
    id: 'db_bench_press',
    name: 'Press banca con mancuernas',
    pattern: 'push',
    primaryStat: 'STR',
    supportedEquipment: ['dumbbells', 'full_gym'],
    defaultRepRange: '6-10',
    isLoaded: true,
  },
  {
    id: 'bb_bench_press',
    name: 'Press banca con barra',
    pattern: 'push',
    primaryStat: 'STR',
    supportedEquipment: ['barbell', 'full_gym'],
    defaultRepRange: '5-8',
    isLoaded: true,
  },
  {
    id: 'cable_chest_press',
    name: 'Press de pecho en polea',
    pattern: 'push',
    primaryStat: 'STR',
    supportedEquipment: ['cables', 'full_gym'],
    defaultRepRange: '8-12',
    isLoaded: true,
  },
  {
    id: 'machine_chest_press',
    name: 'Press de pecho en máquina',
    pattern: 'push',
    primaryStat: 'STR',
    supportedEquipment: ['machines', 'full_gym'],
    defaultRepRange: '8-12',
    isLoaded: true,
  },
  {
    id: 'inverted_row',
    name: 'Remo invertido',
    pattern: 'pull',
    primaryStat: 'STR',
    supportedEquipment: ['bodyweight', 'minimal'],
    defaultRepRange: '8-12',
    isLoaded: false,
  },
  {
    id: 'db_row',
    name: 'Remo con mancuerna',
    pattern: 'pull',
    primaryStat: 'STR',
    supportedEquipment: ['dumbbells', 'full_gym'],
    defaultRepRange: '8-12',
    isLoaded: true,
  },
  {
    id: 'bb_row',
    name: 'Remo con barra',
    pattern: 'pull',
    primaryStat: 'STR',
    supportedEquipment: ['barbell', 'full_gym'],
    defaultRepRange: '6-10',
    isLoaded: true,
  },
  {
    id: 'cable_lat_pulldown',
    name: 'Jalón al pecho en polea',
    pattern: 'pull',
    primaryStat: 'STR',
    supportedEquipment: ['cables', 'machines', 'full_gym'],
    defaultRepRange: '8-12',
    isLoaded: true,
  },
  {
    id: 'bw_squat',
    name: 'Sentadilla corporal',
    pattern: 'legs',
    primaryStat: 'VIT',
    supportedEquipment: ['bodyweight', 'minimal'],
    defaultRepRange: '12-20',
    isLoaded: false,
  },
  {
    id: 'db_goblet_squat',
    name: 'Sentadilla goblet con mancuerna',
    pattern: 'legs',
    primaryStat: 'STR',
    supportedEquipment: ['dumbbells', 'full_gym'],
    defaultRepRange: '8-12',
    isLoaded: true,
  },
  {
    id: 'bb_back_squat',
    name: 'Sentadilla con barra',
    pattern: 'legs',
    primaryStat: 'STR',
    supportedEquipment: ['barbell', 'full_gym'],
    defaultRepRange: '5-8',
    isLoaded: true,
  },
  {
    id: 'machine_leg_press',
    name: 'Prensa de piernas',
    pattern: 'legs',
    primaryStat: 'STR',
    supportedEquipment: ['machines', 'full_gym'],
    defaultRepRange: '8-12',
    isLoaded: true,
  },
  {
    id: 'glute_bridge',
    name: 'Puente de glúteo',
    pattern: 'hinge',
    primaryStat: 'VIT',
    supportedEquipment: ['bodyweight', 'minimal'],
    defaultRepRange: '12-15',
    isLoaded: false,
  },
  {
    id: 'db_rdl',
    name: 'Peso muerto rumano (mancuernas)',
    pattern: 'hinge',
    primaryStat: 'STR',
    supportedEquipment: ['dumbbells', 'full_gym'],
    defaultRepRange: '8-12',
    isLoaded: true,
  },
  {
    id: 'bb_deadlift',
    name: 'Peso muerto con barra',
    pattern: 'hinge',
    primaryStat: 'STR',
    supportedEquipment: ['barbell', 'full_gym'],
    defaultRepRange: '4-6',
    isLoaded: true,
  },
  {
    id: 'cable_pull_through',
    name: 'Pull-through en polea',
    pattern: 'hinge',
    primaryStat: 'STR',
    supportedEquipment: ['cables', 'full_gym'],
    defaultRepRange: '10-15',
    isLoaded: true,
  },
  {
    id: 'machine_leg_curl',
    name: 'Curl femoral sentado',
    pattern: 'hinge',
    primaryStat: 'VIT',
    supportedEquipment: ['machines', 'full_gym'],
    defaultRepRange: '10-15',
    isLoaded: true,
  },
  {
    id: 'plank_crunch',
    name: 'Abdominales / Core',
    pattern: 'core',
    primaryStat: 'VIT',
    supportedEquipment: ['bodyweight', 'minimal', 'dumbbells', 'barbell'],
    defaultRepRange: '12-20',
    isLoaded: false,
  },
  {
    id: 'cable_crunch',
    name: 'Crunch en polea',
    pattern: 'core',
    primaryStat: 'VIT',
    supportedEquipment: ['cables', 'machines', 'full_gym'],
    defaultRepRange: '10-15',
    isLoaded: true,
  },
  {
    id: 'burpees',
    name: 'Burpees / Acondicionamiento',
    pattern: 'conditioning',
    primaryStat: 'AGI',
    supportedEquipment: [
      'bodyweight',
      'minimal',
      'dumbbells',
      'barbell',
      'cables',
      'machines',
      'full_gym',
    ],
    defaultRepRange: '10-15',
    isLoaded: false,
  },
] as const;

export function getExerciseById(id: string): ExerciseDefinition | undefined {
  return EXERCISE_CATALOG.find((item) => item.id === id);
}

export function getExercisesForEquipment(
  equipment: EquipmentProfile,
): ExerciseDefinition[] {
  return EXERCISE_CATALOG.filter((item) =>
    item.supportedEquipment.includes(equipment),
  );
}

export function findEquipmentSwap(
  exerciseId: string,
  targetEquipment: EquipmentProfile,
): ExerciseDefinition | null {
  const source = getExerciseById(exerciseId);
  if (!source) return null;

  const candidates = EXERCISE_CATALOG.filter(
    (item) =>
      item.pattern === source.pattern &&
      item.supportedEquipment.includes(targetEquipment),
  );

  if (candidates.length === 0) return null;
  const alternative = candidates.find((item) => item.id !== source.id);
  return alternative ?? candidates[0] ?? null;
}

export function estimateE1RM(weightKg: number, reps: number): number {
  if (
    !Number.isFinite(weightKg) ||
    !Number.isFinite(reps) ||
    weightKg <= 0 ||
    reps <= 0
  ) {
    return 0;
  }

  const safeReps = Math.floor(reps);
  if (safeReps <= 0) return 0;
  if (safeReps === 1) return Math.round(weightKg * 10) / 10;

  return Math.round(weightKg * (1 + safeReps / 30) * 10) / 10;
}

export function getSessionBestE1RM(sets: readonly WorkoutSet[]): number {
  let best = 0;

  for (const set of sets) {
    if (!set.completed || set.reps <= 0) continue;
    const e1rm = estimateE1RM(set.weightKg, set.reps);
    if (e1rm > best) {
      best = e1rm;
    }
  }

  return best;
}

export function checkExerciseStall(
  exerciseId: string,
  targetRepRange: string,
  sessions: readonly WorkoutSession[],
  options: StallCheckOptions,
): StallCheckItem | null {
  if (options.goal === 'cut' || options.isDeload) {
    return null;
  }

  const history: Array<{ date: string; bestE1RM: number; name: string }> = [];

  for (const session of sessions) {
    if (session.isDeload || session.isBossGate) continue;

    for (const exercise of session.exercises) {
      if (
        exercise.isDeload ||
        exercise.exerciseId !== exerciseId ||
        exercise.targetRepRange !== targetRepRange
      ) {
        continue;
      }

      const bestE1RM = getSessionBestE1RM(exercise.sets);
      if (bestE1RM > 0) {
        history.push({
          date: session.date,
          bestE1RM,
          name: exercise.name,
        });
      }
    }
  }

  if (history.length < 3) return null;

  history.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

  const h0 = history[history.length - 3];
  const h1 = history[history.length - 2];
  const h2 = history[history.length - 1];
  if (!h0 || !h1 || !h2) return null;

  const e0 = h0.bestE1RM;
  const e1 = h1.bestE1RM;
  const e2 = h2.bestE1RM;

  const stalled = e0 > 0 && e1 <= e0 * 1.01 && e2 <= e0 * 1.01;
  const name = getExerciseById(exerciseId)?.name ?? h2.name;

  return {
    exerciseId,
    exerciseName: name,
    targetRepRange,
    recentE1RMs: [e0, e1, e2],
    stalled,
    reason: stalled
      ? `3 sesiones sin superar +1% en e1RM (${e0} → ${e1} → ${e2} kg)`
      : 'En progresión',
  };
}

export function analyzeTrainingStalls(
  sessions: readonly WorkoutSession[],
  options: StallCheckOptions,
): StallReport {
  if (options.goal === 'cut') {
    return {
      stalledExercises: [],
      suggestEarlyDeload: false,
      skippedReason: 'cut',
    };
  }

  if (options.isDeload) {
    return {
      stalledExercises: [],
      suggestEarlyDeload: false,
      skippedReason: 'deload',
    };
  }

  const seen = new Set<string>();
  const stalledExercises: StallCheckItem[] = [];

  for (const session of sessions) {
    if (session.isDeload || session.isBossGate) continue;

    for (const exercise of session.exercises) {
      if (exercise.isDeload) continue;
      const key = `${exercise.exerciseId}::${exercise.targetRepRange}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const result = checkExerciseStall(
        exercise.exerciseId,
        exercise.targetRepRange,
        sessions,
        options,
      );
      if (result && result.stalled) {
        stalledExercises.push(result);
      }
    }
  }

  return {
    stalledExercises,
    suggestEarlyDeload: stalledExercises.length >= 2,
    skippedReason: null,
  };
}
