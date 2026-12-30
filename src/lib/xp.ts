import type { HunterRank } from './types';

export const HUNTER_RANKS: readonly HunterRank[] = [
  'E',
  'D',
  'C',
  'B',
  'A',
  'S',
] as const;

export const RANK_LEVEL_THRESHOLDS: Readonly<Record<HunterRank, number>> = {
  E: 1,
  D: 6,
  C: 13,
  B: 22,
  A: 33,
  S: 46,
};

export const RANK_TITLES: Readonly<Record<HunterRank, string>> = {
  E: 'Weakest Hunter',
  D: 'Trainee Hunter',
  C: 'Awakened Hunter',
  B: 'Elite Hunter',
  A: 'National-Level Candidate',
  S: 'Shadow Monarch',
};

export const DAILY_XP_CAP = 260;
export const STAT_POINTS_PER_LEVEL = 3;

export interface XpStateInput {
  level: number;
  xp: number;
  totalXp: number;
  statPoints: number;
  defeatedBossRanks: readonly HunterRank[];
}

export interface XpGainResult {
  level: number;
  xp: number;
  totalXp: number;
  statPoints: number;
  levelsGained: number;
  xpApplied: number;
  xpToNextLevel: number;
  rankBefore: HunterRank;
  rankAfter: HunterRank;
}

export interface DailyXpCapResult {
  grantedXp: number;
  nextXpEarnedToday: number;
  capped: boolean;
}

export interface LevelProgress {
  currentXp: number;
  requiredXp: number;
  ratio: number;
}

export interface DerivedVitals {
  maxHp: number;
  maxMp: number;
}

function sanitizePositiveInt(value: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(fallback, Math.floor(value));
}

function sanitizeNonNegative(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return value;
}

export function xpRequiredForLevel(level: number): number {
  const safeLevel = sanitizePositiveInt(level, 1);
  return 200 + (safeLevel - 1) * 40;
}

export function getRankForLevel(level: number): HunterRank {
  const safeLevel = sanitizePositiveInt(level, 1);
  let resolved: HunterRank = 'E';

  for (const rank of HUNTER_RANKS) {
    if (safeLevel >= RANK_LEVEL_THRESHOLDS[rank]) {
      resolved = rank;
    }
  }

  return resolved;
}

export function getEffectiveRank(
  level: number,
  defeatedBossRanks: readonly HunterRank[],
): HunterRank {
  const safeLevel = sanitizePositiveInt(level, 1);
  const defeated = new Set<HunterRank>(defeatedBossRanks);

  let currentRank: HunterRank = 'E';

  for (let i = 0; i < HUNTER_RANKS.length - 1; i += 1) {
    const gateRank = HUNTER_RANKS[i];
    const nextRank = HUNTER_RANKS[i + 1];
    if (!gateRank || !nextRank) break;

    const meetsLevel = safeLevel >= RANK_LEVEL_THRESHOLDS[nextRank];
    const bossDefeated = defeated.has(gateRank);

    if (meetsLevel && bossDefeated) {
      currentRank = nextRank;
    } else {
      break;
    }
  }

  return currentRank;
}

export function calculateDerivedVitals(
  level: number,
  vit: number,
  int: number,
): DerivedVitals {
  const safeLevel = sanitizePositiveInt(level, 1);
  const safeVit = Math.floor(sanitizeNonNegative(vit));
  const safeInt = Math.floor(sanitizeNonNegative(int));

  return {
    maxHp: Math.floor(100 + safeLevel * 10 + safeVit * 5),
    maxMp: Math.floor(10 + safeLevel * 2 + safeInt * 2),
  };
}

export function applyDailyXpCap(
  requestedXp: number,
  xpEarnedToday: number,
  dailyCap: number = DAILY_XP_CAP,
): DailyXpCapResult {
  const safeRequested = Math.floor(sanitizeNonNegative(requestedXp));
  const safeEarned = Math.floor(sanitizeNonNegative(xpEarnedToday));
  const safeCap = Math.floor(sanitizeNonNegative(dailyCap));

  const remaining = Math.max(0, safeCap - safeEarned);
  const grantedXp = Math.min(safeRequested, remaining);

  return {
    grantedXp,
    nextXpEarnedToday: safeEarned + grantedXp,
    capped: grantedXp < safeRequested,
  };
}

export function getLevelProgress(level: number, xp: number): LevelProgress {
  const requiredXp = xpRequiredForLevel(level);
  const currentXp = Math.floor(sanitizeNonNegative(xp));
  const ratio = requiredXp > 0 ? Math.min(1, currentXp / requiredXp) : 0;

  return {
    currentXp,
    requiredXp,
    ratio,
  };
}

export function applyXpGain(
  state: XpStateInput,
  amount: number,
): XpGainResult {
  const startLevel = sanitizePositiveInt(state.level, 1);
  const startXp = Math.floor(sanitizeNonNegative(state.xp));
  const startTotalXp = Math.floor(sanitizeNonNegative(state.totalXp));
  const startStatPoints = Math.floor(sanitizeNonNegative(state.statPoints));
  const xpApplied = Math.floor(sanitizeNonNegative(amount));

  const rankBefore = getEffectiveRank(startLevel, state.defeatedBossRanks);

  let level = startLevel;
  let xp = startXp + xpApplied;
  let levelsGained = 0;

  while (xp >= xpRequiredForLevel(level)) {
    xp -= xpRequiredForLevel(level);
    level += 1;
    levelsGained += 1;
  }

  const rankAfter = getEffectiveRank(level, state.defeatedBossRanks);

  return {
    level,
    xp,
    totalXp: startTotalXp + xpApplied,
    statPoints: startStatPoints + levelsGained * STAT_POINTS_PER_LEVEL,
    levelsGained,
    xpApplied,
    xpToNextLevel: xpRequiredForLevel(level),
    rankBefore,
    rankAfter,
  };
}

export function revertXpGain(
  state: XpStateInput,
  amount: number,
): XpGainResult {
  const startLevel = sanitizePositiveInt(state.level, 1);
  const startXp = Math.floor(sanitizeNonNegative(state.xp));
  const startTotalXp = Math.floor(sanitizeNonNegative(state.totalXp));
  const startStatPoints = Math.floor(sanitizeNonNegative(state.statPoints));
  const xpReverted = Math.floor(sanitizeNonNegative(amount));

  const rankBefore = getEffectiveRank(startLevel, state.defeatedBossRanks);

  let level = startLevel;
  let xp = startXp - xpReverted;
  let levelsLost = 0;

  while (xp < 0 && level > 1) {
    level -= 1;
    xp += xpRequiredForLevel(level);
    levelsLost += 1;
  }

  if (xp < 0) {
    xp = 0;
  }

  const rankAfter = getEffectiveRank(level, state.defeatedBossRanks);

  return {
    level,
    xp,
    totalXp: Math.max(0, startTotalXp - xpReverted),
    statPoints: Math.max(0, startStatPoints - levelsLost * STAT_POINTS_PER_LEVEL),
    levelsGained: levelsLost === 0 ? 0 : -levelsLost,
    xpApplied: xpReverted === 0 ? 0 : -xpReverted,
    xpToNextLevel: xpRequiredForLevel(level),
    rankBefore,
    rankAfter,
  };
}
