import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  countUnlockedAchievements,
  evaluateAchievements,
} from '../src/lib/achievements';
import { createInitialSystemState } from '../src/lib/storage';

describe('achievements evaluation', () => {
  it('starts with all 12 achievements locked on a fresh state', () => {
    const fresh = createInitialSystemState('2026-12-31');
    const list = evaluateAchievements(fresh);
    assert.equal(list.length, 12);
    assert.equal(countUnlockedAchievements(list), 0);
  });

  it('unlocks achievements deterministically from player progress', () => {
    const state = createInitialSystemState('2026-12-31');
    state.questsCleared = 25;
    state.player.longestStreak = 7;
    state.totalFocusMinutes = 65;
    state.player.defeatedBossRanks = ['E', 'D'];
    state.player.rank = 'C';
    state.workouts = [
      {
        id: 'w1',
        date: '2026-12-31',
        title: 'Pesado',
        isDeload: false,
        isBossGate: false,
        exercises: [
          {
            exerciseId: 'squat',
            name: 'Sentadilla',
            equipment: 'barbell',
            targetRepRange: '5-8',
            sets: [{ weightKg: 1000, reps: 10, completed: true }],
          },
        ],
      },
    ];

    const list = evaluateAchievements(state);
    const unlockedIds = new Set(
      list.filter((a) => a.unlocked).map((a) => a.id),
    );

    assert.ok(unlockedIds.has('ach-first-quest'));
    assert.ok(unlockedIds.has('ach-quests-25'));
    assert.ok(unlockedIds.has('ach-streak-3'));
    assert.ok(unlockedIds.has('ach-streak-7'));
    assert.ok(!unlockedIds.has('ach-streak-30'));
    assert.ok(unlockedIds.has('ach-first-workout'));
    assert.ok(unlockedIds.has('ach-volume-10k'));
    assert.ok(unlockedIds.has('ach-focus-60'));
    assert.ok(unlockedIds.has('ach-first-boss'));
    assert.ok(unlockedIds.has('ach-rank-c'));
    assert.equal(countUnlockedAchievements(list), 9);
  });
});
