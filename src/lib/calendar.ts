import { calculateWeeklyWeightTrendKg } from './biometrics';
import type { SystemState } from './storage';
import { analyzeTrainingStalls, type StallReport } from './training';
import type {
  FocusSession,
  Quest,
  WeightEntry,
  WorkoutSession,
} from './types';

export interface MonthGridCell {
  day: number | null;
  dateIso: string | null;
  isToday: boolean;
}

export interface DayActivityFlags {
  hasMissions: boolean;
  hasTraining: boolean;
  hasFocus: boolean;
  hasWeight: boolean;
  hasPenalty: boolean;
}

export interface DayActivitySummary {
  dateIso: string;
  flags: DayActivityFlags;
  totalCount: number;
  missions: Quest[];
  workouts: WorkoutSession[];
  focusSessions: FocusSession[];
  weightEntry: WeightEntry | null;
  penaltyActiveOnDay: boolean;
  totalSets: number;
  totalFocusMinutes: number;
}

export type CalendarEntryRef =
  | { kind: 'mission'; questId: string }
  | { kind: 'workout'; workoutId: string }
  | { kind: 'workoutSet'; workoutId: string; exerciseId: string; setIndex: number }
  | { kind: 'focus'; sessionId: string }
  | { kind: 'weight'; date: string };

export interface EditWorkoutSetInput {
  workoutId: string;
  exerciseId: string;
  setIndex: number;
  weightKg: number;
  reps: number;
}

export type CalendarMutationResult =
  | { ok: true; state: SystemState; message: string }
  | { ok: false; state: SystemState; message: string };

export interface CalendarDerivedSummaries {
  stallReport: StallReport;
  weeklyWeightTrendKg: number | null;
}

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function isValidIsoDate(dateIso: string): boolean {
  const match = ISO_DATE_RE.exec(dateIso);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;

  const dt = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

export function shiftIsoDate(dateIso: string, deltaDays: number): string {
  if (!isValidIsoDate(dateIso) || !Number.isFinite(deltaDays)) {
    return dateIso;
  }
  const dt = new Date(`${dateIso}T12:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + Math.trunc(deltaDays));
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(
    dt.getUTCDate(),
  )}`;
}

export function formatDisplayDate(dateIso: string): string {
  const match = ISO_DATE_RE.exec(dateIso);
  if (!match) return dateIso;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function buildMonthGrid(
  year: number,
  monthIndex0: number,
  todayIso: string,
): MonthGridCell[] {
  const firstDay = new Date(Date.UTC(year, monthIndex0, 1, 12, 0, 0));
  const lastDay = new Date(Date.UTC(year, monthIndex0 + 1, 0, 12, 0, 0));
  const totalDays = lastDay.getUTCDate();

  // Monday = 0 ... Sunday = 6
  let leadingEmpty = firstDay.getUTCDay() - 1;
  if (leadingEmpty < 0) leadingEmpty = 6;

  const cells: MonthGridCell[] = [];
  for (let i = 0; i < leadingEmpty; i += 1) {
    cells.push({ day: null, dateIso: null, isToday: false });
  }

  for (let d = 1; d <= totalDays; d += 1) {
    const dateIso = `${year}-${pad2(monthIndex0 + 1)}-${pad2(d)}`;
    cells.push({
      day: d,
      dateIso,
      isToday: dateIso === todayIso,
    });
  }

  return cells;
}

function createEmptyDaySummary(dateIso: string): DayActivitySummary {
  return {
    dateIso,
    flags: {
      hasMissions: false,
      hasTraining: false,
      hasFocus: false,
      hasWeight: false,
      hasPenalty: false,
    },
    totalCount: 0,
    missions: [],
    workouts: [],
    focusSessions: [],
    weightEntry: null,
    penaltyActiveOnDay: false,
    totalSets: 0,
    totalFocusMinutes: 0,
  };
}

function ensureDay(
  map: Record<string, DayActivitySummary>,
  dateIso: string,
): DayActivitySummary {
  const existing = map[dateIso];
  if (existing) return existing;
  const created = createEmptyDaySummary(dateIso);
  map[dateIso] = created;
  return created;
}

function questCompletionDate(quest: Quest): string | null {
  if (quest.status !== 'completed') return null;
  if (quest.completedAt && quest.completedAt.length >= 10) {
    const slice = quest.completedAt.slice(0, 10);
    if (isValidIsoDate(slice)) return slice;
  }
  return isValidIsoDate(quest.createdAt) ? quest.createdAt : null;
}

export function groupActivityByDate(
  state: SystemState,
): Record<string, DayActivitySummary> {
  const map: Record<string, DayActivitySummary> = {};

  for (const quest of state.quests) {
    const dateIso = questCompletionDate(quest);
    if (!dateIso) continue;
    const summary = ensureDay(map, dateIso);
    summary.missions.push(quest);
    summary.flags.hasMissions = true;
    summary.totalCount += 1;
  }

  for (const workout of state.workouts) {
    if (!isValidIsoDate(workout.date)) continue;
    const summary = ensureDay(map, workout.date);
    summary.workouts.push(workout);
    summary.flags.hasTraining = true;
    const setCount = workout.exercises.reduce(
      (acc, ex) => acc + ex.sets.length,
      0,
    );
    summary.totalSets += setCount;
    summary.totalCount += 1;
  }

  for (const session of state.focusSessions) {
    if (!isValidIsoDate(session.date)) continue;
    const summary = ensureDay(map, session.date);
    summary.focusSessions.push(session);
    summary.flags.hasFocus = true;
    summary.totalFocusMinutes += session.durationMinutes;
    summary.totalCount += 1;
  }

  for (const weight of state.weightLog) {
    if (!isValidIsoDate(weight.date)) continue;
    const summary = ensureDay(map, weight.date);
    summary.weightEntry = weight;
    summary.flags.hasWeight = true;
    summary.totalCount += 1;
  }

  if (
    state.penalty.active &&
    state.penalty.activatedDate &&
    isValidIsoDate(state.penalty.activatedDate)
  ) {
    const summary = ensureDay(map, state.penalty.activatedDate);
    summary.penaltyActiveOnDay = true;
    summary.flags.hasPenalty = true;
    summary.totalCount += 1;
  }

  return map;
}

export function getDayActivity(
  state: SystemState,
  dateIso: string,
): DayActivitySummary {
  const grouped = groupActivityByDate(state);
  return grouped[dateIso] ?? createEmptyDaySummary(dateIso);
}

function syncBiometricsWeight(
  state: SystemState,
  sortedWeightLog: WeightEntry[],
): SystemState['player'] {
  const latest = sortedWeightLog[sortedWeightLog.length - 1];
  if (!state.player.biometrics || !latest) {
    return state.player;
  }
  return {
    ...state.player,
    biometrics: {
      ...state.player.biometrics,
      weightKg: latest.weightKg,
    },
  };
}

function cloneWorkouts(workouts: readonly WorkoutSession[]): WorkoutSession[] {
  return workouts.map((w) => ({
    ...w,
    exercises: w.exercises.map((ex) => ({
      ...ex,
      sets: ex.sets.map((s) => ({ ...s })),
    })),
  }));
}

function sortWorkoutsAsc(workouts: WorkoutSession[]): WorkoutSession[] {
  return workouts.sort((a, b) =>
    a.date < b.date ? -1 : a.date > b.date ? 1 : a.id.localeCompare(b.id),
  );
}

function sortFocusDesc(sessions: FocusSession[]): FocusSession[] {
  return sessions.sort((a, b) =>
    a.date > b.date ? -1 : a.date < b.date ? 1 : b.id.localeCompare(a.id),
  );
}

function sortWeightAsc(entries: WeightEntry[]): WeightEntry[] {
  return entries.sort((a, b) =>
    a.date < b.date ? -1 : a.date > b.date ? 1 : 0,
  );
}

export function moveEntryToDate(
  state: SystemState,
  entry: CalendarEntryRef,
  targetDateIso: string,
): CalendarMutationResult {
  if (!isValidIsoDate(targetDateIso)) {
    return {
      ok: false,
      state,
      message: 'Fecha destino inválida (usa formato YYYY-MM-DD).',
    };
  }

  switch (entry.kind) {
    case 'mission': {
      const target = state.quests.find((q) => q.id === entry.questId);
      if (!target || target.status !== 'completed') {
        return {
          ok: false,
          state,
          message: 'La misión completada no se encontró.',
        };
      }

      const quests = state.quests.map((q) =>
        q.id === entry.questId
          ? { ...q, completedAt: `${targetDateIso}T12:00:00.000Z` }
          : q,
      );

      return {
        ok: true,
        state: {
          ...state,
          updatedAt: new Date().toISOString(),
          quests,
        },
        message: `Misión movida al ${formatDisplayDate(targetDateIso)}.`,
      };
    }

    case 'workout': {
      const exists = state.workouts.some((w) => w.id === entry.workoutId);
      if (!exists) {
        return {
          ok: false,
          state,
          message: 'Sesión de entrenamiento no encontrada.',
        };
      }

      const workouts = sortWorkoutsAsc(
        state.workouts.map((w) =>
          w.id === entry.workoutId ? { ...w, date: targetDateIso } : w,
        ),
      );

      return {
        ok: true,
        state: {
          ...state,
          updatedAt: new Date().toISOString(),
          workouts,
        },
        message: `Entrenamiento movido al ${formatDisplayDate(targetDateIso)}.`,
      };
    }

    case 'workoutSet': {
      const cloned = cloneWorkouts(state.workouts);
      const sourceSessionIdx = cloned.findIndex((w) => w.id === entry.workoutId);
      if (sourceSessionIdx < 0) {
        return { ok: false, state, message: 'Sesión origen no encontrada.' };
      }

      const sourceSession = cloned[sourceSessionIdx];
      if (!sourceSession) {
        return { ok: false, state, message: 'Sesión origen no encontrada.' };
      }

      if (sourceSession.date === targetDateIso) {
        return { ok: false, state, message: 'La serie ya está en esa fecha.' };
      }

      const exIdx = sourceSession.exercises.findIndex(
        (ex) => ex.exerciseId === entry.exerciseId,
      );
      if (exIdx < 0) {
        return { ok: false, state, message: 'Ejercicio no encontrado.' };
      }

      const sourceEx = sourceSession.exercises[exIdx];
      if (!sourceEx || !sourceEx.sets[entry.setIndex]) {
        return { ok: false, state, message: 'Serie no encontrada.' };
      }

      const [movedSet] = sourceEx.sets.splice(entry.setIndex, 1);
      if (!movedSet) {
        return { ok: false, state, message: 'Serie no encontrada.' };
      }

      // Clean up empty exercise / session in source
      if (sourceEx.sets.length === 0) {
        sourceSession.exercises.splice(exIdx, 1);
      }
      if (sourceSession.exercises.length === 0) {
        cloned.splice(sourceSessionIdx, 1);
      }

      // Attach to existing target session (same deload flag) or create one
      const targetSession = cloned.find(
        (w) =>
          w.date === targetDateIso &&
          w.isDeload === sourceSession.isDeload &&
          !w.isBossGate,
      );

      if (targetSession) {
        const targetEx = targetSession.exercises.find(
          (ex) => ex.exerciseId === sourceEx.exerciseId,
        );
        if (targetEx) {
          targetEx.sets.push(movedSet);
        } else {
          targetSession.exercises.push({
            ...sourceEx,
            sets: [movedSet],
          });
        }
      } else {
        cloned.push({
          id: `wrk-${targetDateIso}-moved-${Date.now()}`,
          date: targetDateIso,
          title: sourceSession.isDeload
            ? 'Sesión de descarga'
            : 'Entrenamiento diario',
          isDeload: sourceSession.isDeload,
          isBossGate: false,
          exercises: [
            {
              ...sourceEx,
              sets: [movedSet],
            },
          ],
        });
      }

      return {
        ok: true,
        state: {
          ...state,
          updatedAt: new Date().toISOString(),
          workouts: sortWorkoutsAsc(cloned),
        },
        message: `Serie movida al ${formatDisplayDate(targetDateIso)}.`,
      };
    }

    case 'focus': {
      const exists = state.focusSessions.some((f) => f.id === entry.sessionId);
      if (!exists) {
        return { ok: false, state, message: 'Sesión Pomodoro no encontrada.' };
      }

      const focusSessions = sortFocusDesc(
        state.focusSessions.map((f) =>
          f.id === entry.sessionId ? { ...f, date: targetDateIso } : f,
        ),
      );

      return {
        ok: true,
        state: {
          ...state,
          updatedAt: new Date().toISOString(),
          focusSessions,
        },
        message: `Sesión de enfoque movida al ${formatDisplayDate(targetDateIso)}.`,
      };
    }

    case 'weight': {
      const source = state.weightLog.find((w) => w.date === entry.date);
      if (!source) {
        return { ok: false, state, message: 'Registro de peso no encontrado.' };
      }

      const remaining = state.weightLog.filter(
        (w) => w.date !== entry.date && w.date !== targetDateIso,
      );
      const weightLog = sortWeightAsc([
        ...remaining,
        { date: targetDateIso, weightKg: source.weightKg },
      ]);

      return {
        ok: true,
        state: {
          ...state,
          updatedAt: new Date().toISOString(),
          weightLog,
          player: syncBiometricsWeight(state, weightLog),
        },
        message: `Peso movido al ${formatDisplayDate(targetDateIso)}.`,
      };
    }
  }
}

export function editWorkoutSetEntry(
  state: SystemState,
  input: EditWorkoutSetInput,
): CalendarMutationResult {
  if (
    !Number.isFinite(input.weightKg) ||
    input.weightKg < 0 ||
    !Number.isFinite(input.reps) ||
    Math.floor(input.reps) < 1
  ) {
    return {
      ok: false,
      state,
      message: 'Ingresa un peso (>= 0) y repeticiones (>= 1) válidos.',
    };
  }

  const cloned = cloneWorkouts(state.workouts);
  const session = cloned.find((w) => w.id === input.workoutId);
  const exercise = session?.exercises.find(
    (ex) => ex.exerciseId === input.exerciseId,
  );
  const targetSet = exercise?.sets[input.setIndex];

  if (!targetSet) {
    return { ok: false, state, message: 'Serie no encontrada.' };
  }

  targetSet.weightKg = Math.round(input.weightKg * 10) / 10;
  targetSet.reps = Math.floor(input.reps);

  return {
    ok: true,
    state: {
      ...state,
      updatedAt: new Date().toISOString(),
      workouts: cloned,
    },
    message: `Serie corregida: ${targetSet.weightKg} kg × ${targetSet.reps} reps.`,
  };
}

export function editWeightEntry(
  state: SystemState,
  dateIso: string,
  weightKg: number,
): CalendarMutationResult {
  if (!isValidIsoDate(dateIso)) {
    return { ok: false, state, message: 'Fecha inválida.' };
  }
  if (!Number.isFinite(weightKg) || weightKg <= 0) {
    return { ok: false, state, message: 'Ingresa un peso válido (> 0 kg).' };
  }

  const rounded = Math.round(weightKg * 10) / 10;
  const filtered = state.weightLog.filter((w) => w.date !== dateIso);
  const weightLog = sortWeightAsc([...filtered, { date: dateIso, weightKg: rounded }]);

  return {
    ok: true,
    state: {
      ...state,
      updatedAt: new Date().toISOString(),
      weightLog,
      player: syncBiometricsWeight(state, weightLog),
    },
    message: `Peso del ${formatDisplayDate(dateIso)} guardado (${rounded} kg).`,
  };
}

export function editFocusSessionEntry(
  state: SystemState,
  sessionId: string,
  durationMinutes: number,
): CalendarMutationResult {
  if (!Number.isFinite(durationMinutes) || Math.floor(durationMinutes) < 1) {
    return { ok: false, state, message: 'Duración mínima: 1 minuto.' };
  }

  const target = state.focusSessions.find((f) => f.id === sessionId);
  if (!target) {
    return { ok: false, state, message: 'Sesión Pomodoro no encontrada.' };
  }

  const mins = Math.floor(durationMinutes);
  const delta = mins - target.durationMinutes;
  const focusSessions = state.focusSessions.map((f) =>
    f.id === sessionId ? { ...f, durationMinutes: mins } : f,
  );
  const sumMinutes = focusSessions.reduce(
    (sum, s) => sum + s.durationMinutes,
    0,
  );

  return {
    ok: true,
    state: {
      ...state,
      updatedAt: new Date().toISOString(),
      focusSessions,
      totalFocusMinutes: Math.max(
        sumMinutes,
        Math.max(0, state.totalFocusMinutes + delta),
      ),
    },
    message: `Sesión corregida a ${mins} min.`,
  };
}

export function deleteCalendarEntry(
  state: SystemState,
  entry: CalendarEntryRef,
): CalendarMutationResult {
  switch (entry.kind) {
    case 'workout': {
      const exists = state.workouts.some((w) => w.id === entry.workoutId);
      if (!exists) {
        return { ok: false, state, message: 'Entrenamiento no encontrado.' };
      }
      return {
        ok: true,
        state: {
          ...state,
          updatedAt: new Date().toISOString(),
          workouts: state.workouts.filter((w) => w.id !== entry.workoutId),
        },
        message: 'Entrenamiento eliminado.',
      };
    }

    case 'workoutSet': {
      const cloned = cloneWorkouts(state.workouts);
      const sIdx = cloned.findIndex((w) => w.id === entry.workoutId);
      if (sIdx < 0) {
        return { ok: false, state, message: 'Sesión no encontrada.' };
      }
      const session = cloned[sIdx];
      const eIdx = session
        ? session.exercises.findIndex((ex) => ex.exerciseId === entry.exerciseId)
        : -1;
      if (!session || eIdx < 0) {
        return { ok: false, state, message: 'Ejercicio no encontrado.' };
      }
      const ex = session.exercises[eIdx];
      if (!ex || !ex.sets[entry.setIndex]) {
        return { ok: false, state, message: 'Serie no encontrada.' };
      }

      ex.sets.splice(entry.setIndex, 1);
      if (ex.sets.length === 0) {
        session.exercises.splice(eIdx, 1);
      }
      if (session.exercises.length === 0) {
        cloned.splice(sIdx, 1);
      }

      return {
        ok: true,
        state: {
          ...state,
          updatedAt: new Date().toISOString(),
          workouts: cloned,
        },
        message: 'Serie eliminada.',
      };
    }

    case 'focus': {
      const target = state.focusSessions.find((f) => f.id === entry.sessionId);
      if (!target) {
        return { ok: false, state, message: 'Sesión no encontrada.' };
      }
      const focusSessions = state.focusSessions.filter(
        (f) => f.id !== entry.sessionId,
      );
      return {
        ok: true,
        state: {
          ...state,
          updatedAt: new Date().toISOString(),
          focusSessions,
          totalFocusMinutes: Math.max(
            0,
            state.totalFocusMinutes - target.durationMinutes,
          ),
        },
        message: 'Sesión Pomodoro eliminada.',
      };
    }

    case 'weight': {
      const exists = state.weightLog.some((w) => w.date === entry.date);
      if (!exists) {
        return { ok: false, state, message: 'Registro de peso no encontrado.' };
      }
      const weightLog = state.weightLog.filter((w) => w.date !== entry.date);
      return {
        ok: true,
        state: {
          ...state,
          updatedAt: new Date().toISOString(),
          weightLog,
          player: syncBiometricsWeight(state, weightLog),
        },
        message: 'Registro de peso eliminado.',
      };
    }

    case 'mission': {
      const target = state.quests.find((q) => q.id === entry.questId);
      if (!target) {
        return { ok: false, state, message: 'Misión no encontrada.' };
      }
      const quests = target.isDaily
        ? state.quests.map((q) =>
            q.id === entry.questId
              ? {
                  ...q,
                  status: 'active' as const,
                  progress: 0,
                  completedAt: undefined,
                  grantedReward: undefined,
                }
              : q,
          )
        : state.quests.filter((q) => q.id !== entry.questId);

      return {
        ok: true,
        state: {
          ...state,
          updatedAt: new Date().toISOString(),
          quests,
          questsCleared:
            target.status === 'completed'
              ? Math.max(0, state.questsCleared - 1)
              : state.questsCleared,
        },
        message: target.isDaily
          ? 'Misión diaria marcada como pendiente.'
          : 'Misión eliminada.',
      };
    }
  }
}

export function recomputeCalendarDerivedSummaries(
  state: SystemState,
): CalendarDerivedSummaries {
  const goal = state.player.biometrics?.goal ?? 'recomp';
  return {
    stallReport: analyzeTrainingStalls(state.workouts, { goal }),
    weeklyWeightTrendKg: calculateWeeklyWeightTrendKg(state.weightLog),
  };
}
