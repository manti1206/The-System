import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DAILY_XP_CAP,
  RANK_LEVEL_THRESHOLDS,
  STAT_POINTS_PER_LEVEL,
  applyDailyXpCap,
  applyXpGain,
  calculateDerivedVitals,
  getEffectiveRank,
  getLevelProgress,
  getRankForLevel,
  revertXpGain,
  xpRequiredForLevel,
} from '../src/lib/xp';

describe('xpRequiredForLevel', () => {
  it('returns 200 XP for level 1 and scales linearly by +40 per level', () => {
    assert.equal(xpRequiredForLevel(1), 200);
    assert.equal(xpRequiredForLevel(2), 240);
    assert.equal(xpRequiredForLevel(5), 360);
    assert.equal(xpRequiredForLevel(10), 560);
  });

  it('sanitizes levels below 1 and non-finite inputs to level 1', () => {
    assert.equal(xpRequiredForLevel(0), 200);
    assert.equal(xpRequiredForLevel(-5), 200);
    assert.equal(xpRequiredForLevel(Number.NaN), 200);
  });
});

describe('rank progression and boss gating', () => {
  it('maps level thresholds to E-S ranks', () => {
    assert.equal(getRankForLevel(RANK_LEVEL_THRESHOLDS.E), 'E');
    assert.equal(getRankForLevel(RANK_LEVEL_THRESHOLDS.D - 1), 'E');
    assert.equal(getRankForLevel(RANK_LEVEL_THRESHOLDS.D), 'D');
    assert.equal(getRankForLevel(RANK_LEVEL_THRESHOLDS.C), 'C');
    assert.equal(getRankForLevel(RANK_LEVEL_THRESHOLDS.B), 'B');
    assert.equal(getRankForLevel(RANK_LEVEL_THRESHOLDS.A), 'A');
    assert.equal(getRankForLevel(RANK_LEVEL_THRESHOLDS.S), 'S');
  });

  it('blocks rank-up until the previous rank boss gate is defeated', () => {
    assert.equal(getEffectiveRank(20, []), 'E');
    assert.equal(getEffectiveRank(20, ['E']), 'D');
    assert.equal(getEffectiveRank(20, ['E', 'D']), 'C');
    assert.equal(getEffectiveRank(50, ['E', 'D', 'C']), 'B');
    assert.equal(getEffectiveRank(50, ['E', 'D', 'C', 'B', 'A']), 'S');
    // Skipped gate should stop advancement at the missing gate.
    assert.equal(getEffectiveRank(50, ['E', 'C', 'B', 'A']), 'D');
  });
});

describe('applyXpGain', () => {
  it('handles a single level-up cleanly without mutating input', () => {
    const input = {
      level: 1,
      xp: 150,
      totalXp: 150,
      statPoints: 0,
      defeatedBossRanks: [] as const,
    };

    const result = applyXpGain(input, 80);

    assert.equal(result.level, 2);
    assert.equal(result.xp, 30);
    assert.equal(result.totalXp, 230);
    assert.equal(result.levelsGained, 1);
    assert.equal(result.statPoints, STAT_POINTS_PER_LEVEL);
    assert.equal(result.xpToNextLevel, 240);
    assert.equal(result.rankBefore, 'E');
    assert.equal(result.rankAfter, 'E');
    assert.equal(input.level, 1);
    assert.equal(input.xp, 150);
  });

  it('handles multiple level-ups in a single XP gain and respects boss gates', () => {
    const result = applyXpGain(
      {
        level: 4,
        xp: 0,
        totalXp: 600,
        statPoints: 2,
        defeatedBossRanks: ['E'],
      },
      // L4->5 (320), L5->6 (360) => total 680 + 40 leftover
      720,
    );

    assert.equal(result.level, 6);
    assert.equal(result.xp, 40);
    assert.equal(result.levelsGained, 2);
    assert.equal(result.statPoints, 2 + 2 * STAT_POINTS_PER_LEVEL);
    assert.equal(result.rankBefore, 'E');
    assert.equal(result.rankAfter, 'D');
  });

  it('ignores zero, negative, and NaN XP gains', () => {
    const base = {
      level: 3,
      xp: 50,
      totalXp: 490,
      statPoints: 1,
      defeatedBossRanks: [] as const,
    };

    for (const badAmount of [0, -100, Number.NaN, Number.POSITIVE_INFINITY]) {
      const result = applyXpGain(base, badAmount);
      assert.equal(result.level, 3);
      assert.equal(result.xp, 50);
      assert.equal(result.totalXp, 490);
      assert.equal(result.xpApplied, 0);
      assert.equal(result.levelsGained, 0);
    }
  });
});

describe('applyDailyXpCap, getLevelProgress, and calculateDerivedVitals', () => {
  it('enforces the daily XP cap and reports partial grants', () => {
    const within = applyDailyXpCap(100, 50);
    assert.deepEqual(within, {
      grantedXp: 100,
      nextXpEarnedToday: 150,
      capped: false,
    });

    const partial = applyDailyXpCap(100, DAILY_XP_CAP - 40);
    assert.deepEqual(partial, {
      grantedXp: 40,
      nextXpEarnedToday: DAILY_XP_CAP,
      capped: true,
    });

    const full = applyDailyXpCap(50, DAILY_XP_CAP);
    assert.deepEqual(full, {
      grantedXp: 0,
      nextXpEarnedToday: DAILY_XP_CAP,
      capped: true,
    });
  });

  it('calculates clamped progress ratios and derived HP/MP', () => {
    assert.deepEqual(getLevelProgress(1, 100), {
      currentXp: 100,
      requiredXp: 200,
      ratio: 0.5,
    });
    assert.equal(getLevelProgress(1, 999).ratio, 1);

    assert.deepEqual(calculateDerivedVitals(1, 10, 10), {
      maxHp: 160,
      maxMp: 32,
    });
    assert.deepEqual(calculateDerivedVitals(5, 16, 14), {
      maxHp: 230,
      maxMp: 48,
    });
  });
});

describe('revertXpGain', () => {
  it('reverts XP within the same level and clamps at level 1 / 0 XP', () => {
    const sameLevel = revertXpGain(
      {
        level: 2,
        xp: 120,
        totalXp: 320,
        statPoints: 3,
        defeatedBossRanks: [],
      },
      40,
    );
    assert.equal(sameLevel.level, 2);
    assert.equal(sameLevel.xp, 80);
    assert.equal(sameLevel.totalXp, 280);
    assert.equal(sameLevel.levelsGained, 0);
    assert.equal(sameLevel.statPoints, 3);

    const floor = revertXpGain(
      {
        level: 1,
        xp: 20,
        totalXp: 20,
        statPoints: 0,
        defeatedBossRanks: [],
      },
      500,
    );
    assert.equal(floor.level, 1);
    assert.equal(floor.xp, 0);
    assert.equal(floor.totalXp, 0);
    assert.equal(floor.levelsGained, 0);
    assert.equal(floor.statPoints, 0);
  });

  it('drops levels, returns stat points, and recalculates rank when reverting across thresholds', () => {
    const result = revertXpGain(
      {
        level: 6,
        xp: 40,
        totalXp: 1320,
        statPoints: 5,
        defeatedBossRanks: ['E'],
      },
      80,
    );
    assert.equal(result.level, 5);
    assert.equal(result.xp, 320); // level 5 requires 360; 40 - 80 + 360 = 320
    assert.equal(result.levelsGained, -1);
    assert.equal(result.statPoints, 5 - STAT_POINTS_PER_LEVEL);
    assert.equal(result.rankBefore, 'D');
    assert.equal(result.rankAfter, 'E');
  });

  it('ignores zero, negative, and NaN XP reversions', () => {
    const base = {
      level: 3,
      xp: 90,
      totalXp: 530,
      statPoints: 2,
      defeatedBossRanks: [] as const,
    };
    for (const badAmount of [0, -50, Number.NaN, Number.POSITIVE_INFINITY]) {
      const result = revertXpGain(base, badAmount);
      assert.equal(result.level, 3);
      assert.equal(result.xp, 90);
      assert.equal(result.totalXp, 530);
      assert.equal(result.xpApplied, 0);
    }
  });
});
