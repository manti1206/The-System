import type {
  FocusSession,
  Quest,
  WeightEntry,
  WorkoutSession,
} from './types';

export type ChartTimeRange = '1M' | '3M' | '6M' | 'ALL';

export interface ChartPoint {
  dateIso: string;
  label: string;
  value: number;
}

const MS_PER_DAY = 86_400_000;

function parseIsoDayMs(dateIso: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) return null;
  const ms = Date.parse(`${dateIso}T12:00:00Z`);
  return Number.isFinite(ms) ? ms : null;
}

function formatShortDateLabel(dateIso: string): string {
  const parts = dateIso.split('-');
  if (parts.length !== 3) return dateIso;
  return `${parts[2]}/${parts[1]}`;
}

export function isDateWithinRange(
  dateIso: string,
  todayIso: string,
  range: ChartTimeRange,
): boolean {
  if (range === 'ALL') return parseIsoDayMs(dateIso) !== null;
  const targetMs = parseIsoDayMs(dateIso);
  const todayMs = parseIsoDayMs(todayIso);
  if (targetMs === null || todayMs === null) return false;

  const days = range === '1M' ? 30 : range === '3M' ? 90 : 180;
  const minMs = todayMs - days * MS_PER_DAY;
  return targetMs >= minMs && targetMs <= todayMs + MS_PER_DAY;
}

export function computeSessionVolumeKg(session: WorkoutSession): number {
  let volume = 0;
  for (const exercise of session.exercises) {
    for (const set of exercise.sets) {
      if (!set.completed) continue;
      if (!Number.isFinite(set.reps) || set.reps <= 0) continue;
      const effectiveWeight =
        Number.isFinite(set.weightKg) && set.weightKg > 0 ? set.weightKg : 10;
      volume += effectiveWeight * set.reps;
    }
  }
  return Math.round(volume);
}

export function computeTotalWorkoutVolumeKg(
  workouts: readonly WorkoutSession[],
): number {
  let total = 0;
  for (const session of workouts) {
    total += computeSessionVolumeKg(session);
  }
  return Math.round(total);
}

export function buildWeightChartSeries(
  weightLog: readonly WeightEntry[],
  todayIso: string,
  range: ChartTimeRange,
): ChartPoint[] {
  const map = new Map<string, number>();
  for (const entry of weightLog) {
    if (!Number.isFinite(entry.weightKg) || entry.weightKg <= 0) continue;
    if (!isDateWithinRange(entry.date, todayIso, range)) continue;
    map.set(entry.date, Math.round(entry.weightKg * 10) / 10);
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([dateIso, value]) => ({
      dateIso,
      label: formatShortDateLabel(dateIso),
      value,
    }));
}

export function buildVolumeChartSeries(
  workouts: readonly WorkoutSession[],
  todayIso: string,
  range: ChartTimeRange,
): ChartPoint[] {
  const map = new Map<string, number>();
  for (const session of workouts) {
    if (!isDateWithinRange(session.date, todayIso, range)) continue;
    const vol = computeSessionVolumeKg(session);
    if (vol <= 0) continue;
    map.set(session.date, (map.get(session.date) ?? 0) + vol);
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([dateIso, value]) => ({
      dateIso,
      label: formatShortDateLabel(dateIso),
      value: Math.round(value),
    }));
}

export function buildActivityChartSeries(
  workouts: readonly WorkoutSession[],
  focusSessions: readonly FocusSession[],
  quests: readonly Quest[],
  todayIso: string,
  range: ChartTimeRange,
): ChartPoint[] {
  const map = new Map<string, number>();

  for (const w of workouts) {
    if (!isDateWithinRange(w.date, todayIso, range)) continue;
    map.set(w.date, (map.get(w.date) ?? 0) + 3);
  }

  for (const f of focusSessions) {
    if (!isDateWithinRange(f.date, todayIso, range)) continue;
    map.set(f.date, (map.get(f.date) ?? 0) + 2);
  }

  for (const q of quests) {
    if (q.status !== 'completed') continue;
    const dateIso = q.completedAt?.slice(0, 10) ?? q.createdAt;
    if (!isDateWithinRange(dateIso, todayIso, range)) continue;
    map.set(dateIso, (map.get(dateIso) ?? 0) + 1);
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([dateIso, value]) => ({
      dateIso,
      label: formatShortDateLabel(dateIso),
      value,
    }));
}
