import type {
  DailyDayType,
  EquipmentProfile,
  FocusSession,
  PlayerRole,
  Quest,
  QuestDifficulty,
  QuestPriority,
  StatKey,
  WeekdayIndex,
  WorkoutSession,
} from './types';

export interface DailyMissionInput {
  dateIso: string;
  level: number;
  equipmentProfile: EquipmentProfile;
  role: PlayerRole;
  variant?: number;
  trainingDays?: readonly WeekdayIndex[];
  voluntaryRestDates?: readonly string[];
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
  trainingDays?: readonly WeekdayIndex[];
  voluntaryRestDates?: readonly string[];
}

export type WeeklyDayStatus =
  | 'done'
  | 'partial'
  | 'pending'
  | 'rest'
  | 'missed'
  | 'future';

export interface WeeklyStripDay {
  dateIso: string;
  label: string;
  isToday: boolean;
  status: WeeklyDayStatus;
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

export function getDailyDayType(
  dateIso: string,
  trainingDays?: readonly WeekdayIndex[],
  voluntaryRestDates?: readonly string[],
): DailyDayType {
  if (voluntaryRestDates && voluntaryRestDates.includes(dateIso)) {
    return 'rest';
  }
  const date = parseUtcDate(dateIso);
  if (!date) return 'training';
  const dow = date.getUTCDay() as WeekdayIndex;

  if (trainingDays && trainingDays.length > 0) {
    if (!trainingDays.includes(dow)) return 'rest';
    if (trainingDays.length >= 6 && dow === 4) return 'light';
    return 'training';
  }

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
  const variantIndex = Math.abs(Math.floor(input.variant ?? 0)) % 3;
  const idPrefix =
    variantIndex === 0 ? `daily-${dateIso}` : `daily-${dateIso}-v${variantIndex}`;
  const dayType = getDailyDayType(
    dateIso,
    input.trainingDays,
    input.voluntaryRestDates,
  );

  if (dayType === 'rest') {
    const restTitles = [
      {
        mobilityTitle: 'Movilidad y estiramiento',
        mobilityDesc: 'Completa 15 minutos de movilidad articular y estiramientos.',
        recoveryTitle: 'Recuperación mental',
        recoveryDesc:
          role === 'student'
            ? 'Repasa apuntes ligeros o lee 10 páginas sin distracciones.'
            : 'Camina 20 minutos al aire libre y prioriza hidratación.',
      },
      {
        mobilityTitle: 'Respiración y descompresión',
        mobilityDesc: 'Dedica 12 minutos a estiramientos de cadera y espalda baja.',
        recoveryTitle: 'Caminata regenerativa',
        recoveryDesc:
          role === 'student'
            ? 'Organiza tus tareas de la semana durante 15 minutos.'
            : 'Realiza 15 minutos de caminata suave para soltar piernas.',
      },
      {
        mobilityTitle: 'Flujo articular completo',
        mobilityDesc: 'Haz 10 minutos de rotaciones suaves de hombros, cuello y tobillos.',
        recoveryTitle: 'Descanso consciente',
        recoveryDesc:
          role === 'student'
            ? 'Lee 15 minutos en papel y reduce pantallas antes de dormir.'
            : 'Bebe 2 L de agua y prepara tu sesión del próximo día.',
      },
    ] as const;
    const chosenRest = restTitles[variantIndex] ?? restTitles[0];

    return {
      dayType,
      quests: [
        {
          id: `${idPrefix}-mobility`,
          title: chosenRest.mobilityTitle,
          description: chosenRest.mobilityDesc,
          difficulty: 'E',
          priority: 'medium',
          status: 'active',
          progress: 0,
          targetCount: variantIndex === 0 ? 15 : variantIndex === 1 ? 12 : 10,
          unitLabel: 'min',
          expReward: 30,
          goldReward: 20,
          statPointsReward: 0,
          statRewards: { AGI: 1, VIT: 1 },
          isDaily: true,
          createdAt: dateIso,
        },
        {
          id: `${idPrefix}-recovery`,
          title: chosenRest.recoveryTitle,
          description: chosenRest.recoveryDesc,
          difficulty: 'E',
          priority: 'low',
          status: 'active',
          progress: 0,
          targetCount: role === 'student' ? 10 : 20,
          unitLabel: role === 'student' ? 'pág' : 'min',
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
  const plankSec = adaptiveRepTarget(40, level, intensity, 90);
  const runKm = Math.max(
    1,
    Math.round(adaptiveRepTarget(2, level, intensity, 5) * 10) / 10,
  );
  const studyMin = adaptiveRepTarget(25, level, intensity, 50);

  const difficulty: QuestDifficulty = dayType === 'light' ? 'E' : 'D';
  const baseXp = dayType === 'light' ? 30 : 40;
  const baseGold = dayType === 'light' ? 18 : 25;

  const pushCopy =
    variantIndex === 1
      ? {
          title: bodyweight
            ? `Flexiones diamante (${pushReps} reps)`
            : `Press inclinado (3x${pushReps})`,
          description: bodyweight
            ? `Completa ${pushReps} flexiones cerradas o con rodillas apoyadas.`
            : `Realiza 3 series de ${pushReps} repeticiones con control excéntrico.`,
        }
      : variantIndex === 2
        ? {
            title: bodyweight
              ? `Fondos en banco (${pushReps} reps)`
              : `Remo con carga (3x${pushReps})`,
            description: bodyweight
              ? `Realiza ${pushReps} fondos firmes cuidando la postura del hombro.`
              : `Completa 3 series de ${pushReps} repeticiones apretando la espalda.`,
          }
        : {
            title: bodyweight
              ? `Flexiones (${pushReps} reps)`
              : `Empuje de tren superior (3x${pushReps})`,
            description: bodyweight
              ? `Realiza ${pushReps} flexiones con técnica controlada.`
              : `Completa 3 series de ${pushReps} repeticiones de press con tu equipo.`,
          };

  const legCopy =
    variantIndex === 1
      ? {
          title: bodyweight
            ? `Zancadas alternas (${squatReps} reps)`
            : `Prensa o sentadilla búlgara (3x${squatReps})`,
          description: bodyweight
            ? `Haz ${squatReps} zancadas totales manteniendo el tronco recto.`
            : `Completa 3 series de ${squatReps} repeticiones controlando la bajada.`,
        }
      : variantIndex === 2
        ? {
            title: bodyweight
              ? `Puente de glúteo (${squatReps} reps)`
              : `Peso muerto rumano (3x${squatReps})`,
            description: bodyweight
              ? `Realiza ${squatReps} repeticiones sosteniendo 1s arriba.`
              : `Completa 3 series de ${squatReps} repeticiones con espalda neutra.`,
          }
        : {
            title: bodyweight
              ? `Sentadillas (${squatReps} reps)`
              : `Piernas con carga (3x${squatReps})`,
            description: bodyweight
              ? `Realiza ${squatReps} sentadillas completas.`
              : `Completa 3 series de ${squatReps} repeticiones de sentadilla o prensa.`,
          };

  const coreCopy =
    variantIndex === 1
      ? {
          title: `Plancha abdominal (${plankSec} seg)`,
          description: `Sostén una plancha firme durante ${plankSec} segundos acumulados.`,
          targetCount: plankSec,
          unitLabel: 'seg',
        }
      : variantIndex === 2
        ? {
            title: `Elevaciones de piernas (${coreReps} reps)`,
            description: `Haz ${coreReps} elevaciones lentas sin despegar la lumbar.`,
            targetCount: coreReps,
            unitLabel: 'reps',
          }
        : {
            title: `Core (${coreReps} reps)`,
            description: `Completa ${coreReps} repeticiones de abdomen o plancha equivalente.`,
            targetCount: coreReps,
            unitLabel: 'reps',
          };

  const fourthQuest: Quest =
    role === 'student'
      ? {
          id: `${idPrefix}-focus`,
          title:
            variantIndex === 1
              ? `Sesión Pomodoro (${studyMin} min)`
              : variantIndex === 2
                ? `Repaso activo (${studyMin} min)`
                : `Estudio profundo (${studyMin} min)`,
          description:
            variantIndex === 1
              ? `Completa un bloque Pomodoro de ${studyMin} minutos sin celular.`
              : variantIndex === 2
                ? `Resume o practica ejercicios clave durante ${studyMin} minutos.`
                : `Completa ${studyMin} minutos de concentración sin interrupciones.`,
          difficulty,
          priority: 'high',
          status: 'active',
          progress: 0,
          targetCount: studyMin,
          unitLabel: 'min',
          expReward: baseXp + 10,
          goldReward: baseGold + 10,
          statPointsReward: 0,
          statRewards: { INT: 1, PER: 1 },
          isDaily: true,
          createdAt: dateIso,
        }
      : {
          id: `${idPrefix}-cardio`,
          title:
            variantIndex === 1
              ? `Caminata rápida (${runKm} km)`
              : variantIndex === 2
                ? `Movilidad + cardio (${runKm} km)`
                : `Cardio (${runKm} km)`,
          description:
            variantIndex === 1
              ? `Completa ${runKm} km a paso enérgico.`
              : variantIndex === 2
                ? `Alterna movilidad articular y trote ligero hasta ${runKm} km.`
                : `Camina o trota ${runKm} km a ritmo constante.`,
          difficulty,
          priority: 'medium',
          status: 'active',
          progress: 0,
          targetCount: runKm,
          unitLabel: 'km',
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
        id: `${idPrefix}-push`,
        title: pushCopy.title,
        description: pushCopy.description,
        difficulty,
        priority: 'high',
        status: 'active',
        progress: 0,
        targetCount: pushReps,
        unitLabel: 'reps',
        expReward: baseXp,
        goldReward: baseGold,
        statPointsReward: 0,
        statRewards: { STR: 1 },
        isDaily: true,
        createdAt: dateIso,
      },
      {
        id: `${idPrefix}-legs`,
        title: legCopy.title,
        description: legCopy.description,
        difficulty,
        priority: 'high',
        status: 'active',
        progress: 0,
        targetCount: squatReps,
        unitLabel: 'reps',
        expReward: baseXp,
        goldReward: baseGold,
        statPointsReward: 0,
        statRewards: { VIT: 1 },
        isDaily: true,
        createdAt: dateIso,
      },
      {
        id: `${idPrefix}-core`,
        title: coreCopy.title,
        description: coreCopy.description,
        difficulty: 'E',
        priority: 'medium',
        status: 'active',
        progress: 0,
        targetCount: coreCopy.targetCount,
        unitLabel: coreCopy.unitLabel,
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
  trainingDays?: readonly WeekdayIndex[],
  voluntaryRestDates?: readonly string[],
): number {
  if (!lastCompletedDate) return 0;
  const from = parseUtcDate(lastCompletedDate);
  const to = parseUtcDate(todayIso);
  if (!from || !to || from.getTime() >= to.getTime()) return 0;

  let missed = 0;
  const cursor = new Date(from.getTime() + MS_PER_DAY);

  while (cursor.getTime() < to.getTime()) {
    const iso = formatUtcIsoDate(cursor);
    if (getDailyDayType(iso, trainingDays, voluntaryRestDates) !== 'rest') {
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
    input.trainingDays,
    input.voluntaryRestDates,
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

const WEEKDAY_LABELS_MON_FIRST = [
  'Lun',
  'Mar',
  'Mié',
  'Jue',
  'Vie',
  'Sáb',
  'Dom',
] as const;

export function buildWeeklyQuestStrip(params: {
  todayIso: string;
  quests: readonly Quest[];
  workouts: readonly WorkoutSession[];
  focusSessions: readonly FocusSession[];
  trainingDays?: readonly WeekdayIndex[];
  voluntaryRestDates?: readonly string[];
}): WeeklyStripDay[] {
  const {
    todayIso,
    quests,
    workouts,
    focusSessions,
    trainingDays,
    voluntaryRestDates,
  } = params;
  const anchor = parseUtcDate(todayIso) ?? new Date();
  const dow = anchor.getUTCDay();
  const diffToMonday = dow === 0 ? -6 : 1 - dow;
  const monday = new Date(anchor.getTime() + diffToMonday * MS_PER_DAY);

  const workoutDates = new Set(workouts.map((w) => w.date));
  const focusDates = new Set(focusSessions.map((f) => f.date));

  const strip: WeeklyStripDay[] = [];

  for (let i = 0; i < 7; i += 1) {
    const dayDate = new Date(monday.getTime() + i * MS_PER_DAY);
    const dateIso = formatUtcIsoDate(dayDate);
    const label = WEEKDAY_LABELS_MON_FIRST[i] ?? '';
    const isToday = dateIso === todayIso;

    if (dateIso > todayIso) {
      strip.push({ dateIso, label, isToday, status: 'future' });
      continue;
    }

    const dailyOnDay = quests.filter(
      (q) => q.isDaily && (q.createdAt === dateIso || q.completedAt?.slice(0, 10) === dateIso),
    );
    const completedDaily = dailyOnDay.filter((q) => q.status === 'completed').length;
    const completedCustom = quests.filter(
      (q) => !q.isDaily && q.status === 'completed' && q.completedAt?.slice(0, 10) === dateIso,
    ).length;
    const hasWorkout = workoutDates.has(dateIso);
    const hasFocus = focusDates.has(dateIso);
    const hasAnyActivity =
      completedDaily > 0 || completedCustom > 0 || hasWorkout || hasFocus;

    const dayType = getDailyDayType(dateIso, trainingDays, voluntaryRestDates);

    if (dayType === 'rest') {
      strip.push({
        dateIso,
        label,
        isToday,
        status: completedDaily > 0 || hasWorkout ? 'done' : 'rest',
      });
      continue;
    }

    if (isToday) {
      const allDailiesDone =
        dailyOnDay.length > 0 && completedDaily >= dailyOnDay.length;
      strip.push({
        dateIso,
        label,
        isToday,
        status: allDailiesDone ? 'done' : hasAnyActivity ? 'partial' : 'pending',
      });
      continue;
    }

    strip.push({
      dateIso,
      label,
      isToday,
      status: hasAnyActivity ? 'done' : 'missed',
    });
  }

  return strip;
}

export function getSecondsUntilMidnight(now: Date = new Date()): number {
  const secondsPassed =
    now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  return Math.max(0, 86_400 - secondsPassed);
}

export function formatCountdownHms(totalSeconds: number): string {
  const safe = Number.isFinite(totalSeconds)
    ? Math.max(0, Math.floor(totalSeconds))
    : 0;
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
