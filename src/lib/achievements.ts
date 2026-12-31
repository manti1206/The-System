import { computeTotalWorkoutVolumeKg } from './analytics';
import type { SystemState } from './storage';
import type { HunterRank } from './types';
import { HUNTER_RANKS } from './xp';

export type AchievementCategory =
  | 'quests'
  | 'streak'
  | 'training'
  | 'focus'
  | 'rank';

export interface EvaluatedAchievement {
  id: string;
  title: string;
  description: string;
  hint: string;
  category: AchievementCategory;
  tier: HunterRank;
  target: number;
  progress: number;
  unlocked: boolean;
}

interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  hint: string;
  category: AchievementCategory;
  tier: HunterRank;
  target: number;
  measure: (state: SystemState, totalVolumeKg: number) => number;
}

const RANK_INDEX_MAP: Readonly<Record<HunterRank, number>> = {
  E: 0,
  D: 1,
  C: 2,
  B: 3,
  A: 4,
  S: 5,
};

const ACHIEVEMENT_DEFINITIONS: readonly AchievementDefinition[] = [
  {
    id: 'ach-first-quest',
    title: 'Primer Despertar',
    description: 'Completa tu primera misión o hábito.',
    hint: 'Completa 1 misión en la pestaña Misiones.',
    category: 'quests',
    tier: 'E',
    target: 1,
    measure: (s) => s.questsCleared,
  },
  {
    id: 'ach-quests-25',
    title: 'Cazador Constante',
    description: 'Completa 25 misiones en total.',
    hint: 'Acumula misiones diarias y hábitos.',
    category: 'quests',
    tier: 'C',
    target: 25,
    measure: (s) => s.questsCleared,
  },
  {
    id: 'ach-streak-3',
    title: 'Chispa de Disciplina',
    description: 'Alcanza una racha de 3 días.',
    hint: 'Cumple al menos 1 diaria 3 días seguidos.',
    category: 'streak',
    tier: 'E',
    target: 3,
    measure: (s) => s.player.longestStreak,
  },
  {
    id: 'ach-streak-7',
    title: 'Semana de Acero',
    description: 'Mantén una racha de 7 días.',
    hint: 'Una semana completa sin romper la cadena.',
    category: 'streak',
    tier: 'D',
    target: 7,
    measure: (s) => s.player.longestStreak,
  },
  {
    id: 'ach-streak-30',
    title: 'Voluntad Inquebrantable',
    description: 'Alcanza una racha de 30 días.',
    hint: 'Un mes entero demostrando constancia.',
    category: 'streak',
    tier: 'A',
    target: 30,
    measure: (s) => s.player.longestStreak,
  },
  {
    id: 'ach-first-workout',
    title: 'Templo del Hierro',
    description: 'Registra tu primera sesión de entreno.',
    hint: 'Guarda una serie en la pestaña Entreno.',
    category: 'training',
    tier: 'E',
    target: 1,
    measure: (s) => s.workouts.length,
  },
  {
    id: 'ach-workouts-15',
    title: 'Veterano de Mazmorra',
    description: 'Completa 15 sesiones de entrenamiento.',
    hint: 'Sigue tu rutina semana tras semana.',
    category: 'training',
    tier: 'C',
    target: 15,
    measure: (s) => s.workouts.length,
  },
  {
    id: 'ach-volume-10k',
    title: 'Diez Toneladas',
    description: 'Mueve 10,000 kg de volumen acumulado.',
    hint: 'Cada serie suma al volumen total.',
    category: 'training',
    tier: 'B',
    target: 10_000,
    measure: (_s, vol) => vol,
  },
  {
    id: 'ach-focus-60',
    title: 'Mente Afilada',
    description: 'Acumula 60 minutos de enfoque.',
    hint: 'Completa sesiones Pomodoro en Enfoque.',
    category: 'focus',
    tier: 'D',
    target: 60,
    measure: (s) => s.totalFocusMinutes,
  },
  {
    id: 'ach-focus-600',
    title: 'Sabio de la Torre',
    description: 'Acumula 600 minutos de enfoque profundo.',
    hint: '10 horas de concentración real.',
    category: 'focus',
    tier: 'A',
    target: 600,
    measure: (s) => s.totalFocusMinutes,
  },
  {
    id: 'ach-first-boss',
    title: 'Cazador de Jefes',
    description: 'Derrota a tu primer Boss Gate.',
    hint: 'Cumple los requisitos y vence un jefe en Tienda.',
    category: 'rank',
    tier: 'D',
    target: 1,
    measure: (s) => s.player.defeatedBossRanks.length,
  },
  {
    id: 'ach-rank-c',
    title: 'Rango C Alcanzado',
    description: 'Asciende oficialmente al Rango C.',
    hint: 'Aumenta tu nivel y supera los Boss Gates E y D.',
    category: 'rank',
    tier: 'C',
    target: RANK_INDEX_MAP.C,
    measure: (s) => {
      const idx = HUNTER_RANKS.indexOf(s.player.rank);
      return idx >= 0 ? idx : 0;
    },
  },
];

export function evaluateAchievements(
  state: SystemState,
): EvaluatedAchievement[] {
  const totalVolumeKg = computeTotalWorkoutVolumeKg(state.workouts);

  return ACHIEVEMENT_DEFINITIONS.map((def) => {
    const rawProgress = Math.max(0, Math.floor(def.measure(state, totalVolumeKg)));
    const progress = Math.min(def.target, rawProgress);
    return {
      id: def.id,
      title: def.title,
      description: def.description,
      hint: def.hint,
      category: def.category,
      tier: def.tier,
      target: def.target,
      progress,
      unlocked: rawProgress >= def.target,
    };
  });
}

export function countUnlockedAchievements(
  achievements: readonly EvaluatedAchievement[],
): number {
  let count = 0;
  for (const item of achievements) {
    if (item.unlocked) count += 1;
  }
  return count;
}
