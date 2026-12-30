import type {
  DailyDayType,
  EquipmentProfile,
  PlayerRole,
  Quest,
  QuestDifficulty,
  QuestPriority,
  StatKey,
} from './types';

export interface DailyMissionInput {
  dateIso: string;
  level: number;
  equipmentProfile: EquipmentProfile;
  role: PlayerRole;
}

export interface DailyMissionPlan {
  dayType: DailyDayType;
  quests: Quest[];
}

export interface CustomHabitInput {
  id: string;
  title: string;
  description?: string;
  difficulty: QuestDifficulty;
  priority: QuestPriority;
  stat?: StatKey;
  dateIso: string;
}

export interface PenaltyEvaluationInput {
  lastCompletedDate: string | null;
  todayIso: string;
  penaltiesEnabled: boolean;
  currentXp: number;
  currentGold: number;
  hasStreakShield: boolean;
  streakShieldUsedThisWeek: boolean;
}

export interface PenaltyEvaluation {
  missedTrainingDays: number;
  triggered: boolean;
  usedStreakShield: boolean;
  xpLost: number;
  goldLost: number;
  streakReset: boolean;
  penaltyTasksRequired: number;
  reason: string | null;
}

const MS_PER_DAY = 86_400_000;

const DIFFICULTY_REWARDS: Readonly<
  Record<QuestDifficulty, { xp: number; gold: number; statPoints: number }>
> = {
  E: { xp: 30, gold: 20, statPoints: 0 },
  D: { xp: 45, gold: 35, statPoints: 0 },
  C: { xp: 65, gold: 50, statPoints: 0 },
  B: { xp: 90, gold: 75, statPoints: 1 },
  A: { xp: 120, gold: 100, statPoints: 1 },
  S: { xp: 160, gold: 150, statPoints: 2 },
};

function parseUtcDate(dateIso: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) return null;
  const parsed = new Date(`${dateIso}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
}

function formatUtcIsoDate(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isBodyweightOnly(profile: EquipmentProfile): boolean {
  return profile === 'bodyweight' || profile === 'minimal';
}

export function getDailyDayType(dateIso: string): DailyDayType {
  const date = parseUtcDate(dateIso);
  if (!date) return 'training';
  const dow = date.getUTCDay();
  if (dow === 0) return 'rest';
  if (dow === 4) return 'light';
  return 'training';
}

export function adaptiveRepTarget(
  base: number,
  level: number,
  intensityMultiplier: number,
  cap: number,
): number {
  const safeBase = Number.isFinite(base) && base > 0 ? base : 1;
  const safeLevel = Number.isFinite(level) ? Math.max(1, Math.floor(level)) : 1;
  const safeMult =
    Number.isFinite(intensityMultiplier) && intensityMultiplier > 0
      ? intensityMultiplier
      : 1;
  const safeCap = Number.isFinite(cap) && cap > 0 ? Math.floor(cap) : safeBase;

  const growth = 1 + Math.min(safeLevel - 1, 35) * 0.028;
  return Math.min(safeCap, Math.max(1, Math.round(safeBase * growth * safeMult)));
}

export function generateDailyMissions(
  input: DailyMissionInput,
): DailyMissionPlan {
  const { dateIso, level, equipmentProfile, role } = input;
  const dayType = getDailyDayType(dateIso);

  if (dayType === 'rest') {
    return {
      dayType,
      quests: [
        {
          id: `daily-${dateIso}-mobility`,
          title: 'Movilidad y estiramiento',
          description: 'Completa 15 minutos de movilidad articular y estiramientos.',
          difficulty: 'E',
          priority: 'medium',
          status: 'active',
          progress: 0,
          expReward: 30,
          goldReward: 20,
          statPointsReward: 0,
          statRewards: { AGI: 1, VIT: 1 },
          isDaily: true,
          createdAt: dateIso,
        },
        {
          id: `daily-${dateIso}-recovery`,
          title: 'Recuperación mental',
          description:
            role === 'student'
              ? 'Repasa apuntes ligeros o lee 10 páginas sin distracciones.'
              : 'Camina 20 minutos al aire libre y prioriza hidratación.',
          difficulty: 'E',
          priority: 'low',
          status: 'active',
          progress: 0,
          expReward: 30,
          goldReward: 20,
          statPointsReward: 0,
          statRewards: role === 'student' ? { INT: 1 } : { PER: 1 },
          isDaily: true,
          createdAt: dateIso,
        },
      ],
    };
  }

  const intensity = dayType === 'light' ? 0.6 : 1;
  const bodyweight = isBodyweightOnly(equipmentProfile);

  const pushReps = adaptiveRepTarget(bodyweight ? 12 : 10, level, intensity, 30);
  const squatReps = adaptiveRepTarget(bodyweight ? 15 : 10, level, intensity, 30);
  const coreReps = adaptiveRepTarget(14, level, intensity, 35);
  const runKm = Math.max(
    1,
    Math.round(adaptiveRepTarget(2, level, intensity, 5) * 10) / 10,
  );
  const studyMin = adaptiveRepTarget(25, level, intensity, 50);

  const difficulty: QuestDifficulty = dayType === 'light' ? 'E' : 'D';
  const baseXp = dayType === 'light' ? 30 : 40;
  const baseGold = dayType === 'light' ? 18 : 25;

  const fourthQuest: Quest =
    role === 'student'
      ? {
          id: `daily-${dateIso}-focus`,
          title: `Estudio profundo (${studyMin} min)`,
          description: `Completa ${studyMin} minutos de concentración sin interrupciones.`,
          difficulty,
          priority: 'high',
          status: 'active',
          progress: 0,
          expReward: baseXp + 10,
          goldReward: baseGold + 10,
          statPointsReward: 0,
          statRewards: { INT: 1, PER: 1 },
          isDaily: true,
          createdAt: dateIso,
        }
      : {
          id: `daily-${dateIso}-cardio`,
          title: `Cardio (${runKm} km)`,
          description: `Camina o trota ${runKm} km a ritmo constante.`,
          difficulty,
          priority: 'medium',
          status: 'active',
          progress: 0,
          expReward: baseXp + 10,
          goldReward: baseGold + 10,
          statPointsReward: 0,
          statRewards: { AGI: 1, VIT: 1 },
          isDaily: true,
          createdAt: dateIso,
        };

  return {
    dayType,
    quests: [
      {
        id: `daily-${dateIso}-push`,
        title: bodyweight
          ? `Flexiones (${pushReps} reps)`
          : `Empuje de tren superior (3x${pushReps})`,
        description: bodyweight
          ? `Realiza ${pushReps} flexiones con técnica controlada.`
          : `Completa 3 series de ${pushReps} repeticiones de press con tu equipo.`,
        difficulty,
        priority: 'high',
        status: 'active',
        progress: 0,
        expReward: baseXp,
        goldReward: baseGold,
        statPointsReward: 0,
        statRewards: { STR: 1 },
        isDaily: true,
        createdAt: dateIso,
      },
      {
        id: `daily-${dateIso}-legs`,
        title: bodyweight
          ? `Sentadillas (${squatReps} reps)`
          : `Piernas con carga (3x${squatReps})`,
        description: bodyweight
          ? `Realiza ${squatReps} sentadillas completas.`
          : `Completa 3 series de ${squatReps} repeticiones de sentadilla o prensa.`,
        difficulty,
        priority: 'high',
        status: 'active',
        progress: 0,
        expReward: baseXp,
        goldReward: baseGold,
        statPointsReward: 0,
        statRewards: { VIT: 1 },
        isDaily: true,
        createdAt: dateIso,
      },
      {
        id: `daily-${dateIso}-core`,
        title: `Core (${coreReps} reps)`,
        description: `Completa ${coreReps} repeticiones de abdomen o plancha equivalente.`,
        difficulty: 'E',
        priority: 'medium',
        status: 'active',
        progress: 0,
        expReward: baseXp - 5,
        goldReward: baseGold - 5,
        statPointsReward: 0,
        statRewards: { VIT: 1 },
        isDaily: true,
        createdAt: dateIso,
      },
      fourthQuest,
    ],
  };
}

export function createCustomHabitQuest(input: CustomHabitInput): Quest {
  const rewards = DIFFICULTY_REWARDS[input.difficulty];
  const trimmedTitle = input.title.trim();

  return {
    id: input.id,
    title: trimmedTitle.length > 0 ? trimmedTitle : 'Hábito personalizado',
    description:
      input.description?.trim() || 'Hábito configurable creado por el cazador.',
    difficulty: input.difficulty,
    priority: input.priority,
    status: 'active',
    progress: 0,
    expReward: rewards.xp,
    goldReward: rewards.gold,
    statPointsReward: rewards.statPoints,
    statRewards: input.stat ? { [input.stat]: 1 } : undefined,
    isDaily: false,
    isCustom: true,
    createdAt: input.dateIso,
  };
}

export function countMissedTrainingDays(
  lastCompletedDate: string | null,
  todayIso: string,
): number {
  if (!lastCompletedDate) return 0;
  const from = parseUtcDate(lastCompletedDate);
  const to = parseUtcDate(todayIso);
  if (!from || !to || from.getTime() >= to.getTime()) return 0;

  let missed = 0;
  const cursor = new Date(from.getTime() + MS_PER_DAY);

  while (cursor.getTime() < to.getTime()) {
    const iso = formatUtcIsoDate(cursor);
    if (getDailyDayType(iso) !== 'rest') {
      missed += 1;
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return missed;
}

export function evaluateMissedDayPenalty(
  input: PenaltyEvaluationInput,
): PenaltyEvaluation {
  const missedTrainingDays = countMissedTrainingDays(
    input.lastCompletedDate,
    input.todayIso,
  );

  if (!input.penaltiesEnabled || missedTrainingDays === 0) {
    return {
      missedTrainingDays,
      triggered: false,
      usedStreakShield: false,
      xpLost: 0,
      goldLost: 0,
      streakReset: false,
      penaltyTasksRequired: 0,
      reason: null,
    };
  }

  if (
    missedTrainingDays === 1 &&
    input.hasStreakShield &&
    !input.streakShieldUsedThisWeek
  ) {
    return {
      missedTrainingDays,
      triggered: false,
      usedStreakShield: true,
      xpLost: 0,
      goldLost: 0,
      streakReset: false,
      penaltyTasksRequired: 0,
      reason: 'Escudo de racha activado: día perdido perdonado esta semana.',
    };
  }

  const safeXp = Math.max(0, Math.floor(input.currentXp));
  const safeGold = Math.max(0, Math.floor(input.currentGold));

  return {
    missedTrainingDays,
    triggered: true,
    usedStreakShield: false,
    xpLost: Math.min(safeXp, 40 * missedTrainingDays),
    goldLost: Math.round(safeGold * 0.15),
    streakReset: true,
    penaltyTasksRequired: 3,
    reason: `Has fallado ${missedTrainingDays} día(s) de entrenamiento. Completa 3 tareas de penalización.`,
  };
}
