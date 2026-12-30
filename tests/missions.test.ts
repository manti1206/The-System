import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  countMissedTrainingDays,
  createCustomHabitQuest,
  evaluateMissedDayPenalty,
  generateDailyMissions,
  getDailyDayType,
} from '../src/lib/missions';

describe('missions and penalties', () => {
  it('classifies Sunday as rest, Thursday as light, and others as training', () => {
    assert.equal(getDailyDayType('2026-12-27'), 'rest'); // Sunday
    assert.equal(getDailyDayType('2026-12-24'), 'light'); // Thursday
    assert.equal(getDailyDayType('2026-12-28'), 'training'); // Monday
  });

  it('adapts daily missions by role and equipment', () => {
    const studentPlan = generateDailyMissions({
      dateIso: '2026-12-28',
      level: 5,
      equipmentProfile: 'dumbbells',
      role: 'student',
    });
    assert.equal(studentPlan.dayType, 'training');
    assert.equal(studentPlan.quests.length, 4);
    assert.ok(studentPlan.quests.some((q) => q.title.includes('Estudio profundo')));

    const restPlan = generateDailyMissions({
      dateIso: '2026-12-27',
      level: 5,
      equipmentProfile: 'bodyweight',
      role: 'general',
    });
    assert.equal(restPlan.dayType, 'rest');
    assert.equal(restPlan.quests.length, 2);
  });

  it('creates custom habit quests with difficulty-scaled rewards', () => {
    const habit = createCustomHabitQuest({
      id: 'h-1',
      title: 'Leer 20 páginas',
      difficulty: 'C',
      priority: 'high',
      stat: 'INT',
      dateIso: '2026-12-28',
    });
    assert.equal(habit.isCustom, true);
    assert.equal(habit.expReward, 65);
    assert.deepEqual(habit.statRewards, { INT: 1 });
  });

  it('skips Sunday rest day when counting missed days and handles shield/toggle', () => {
    // Saturday 2026-12-26 -> Monday 2026-12-28 (Sunday in between is rest)
    assert.equal(countMissedTrainingDays('2026-12-26', '2026-12-28'), 0);
    // Monday 2026-12-28 -> Wednesday 2026-12-30 (Tuesday missed)
    assert.equal(countMissedTrainingDays('2026-12-28', '2026-12-30'), 1);

    const disabled = evaluateMissedDayPenalty({
      lastCompletedDate: '2026-12-28',
      todayIso: '2026-12-30',
      penaltiesEnabled: false,
      currentXp: 100,
      currentGold: 200,
      hasStreakShield: false,
      streakShieldUsedThisWeek: false,
    });
    assert.equal(disabled.triggered, false);

    const shielded = evaluateMissedDayPenalty({
      lastCompletedDate: '2026-12-28',
      todayIso: '2026-12-30',
      penaltiesEnabled: true,
      currentXp: 100,
      currentGold: 200,
      hasStreakShield: true,
      streakShieldUsedThisWeek: false,
    });
    assert.equal(shielded.triggered, false);
    assert.equal(shielded.usedStreakShield, true);

    const penalty = evaluateMissedDayPenalty({
      lastCompletedDate: '2026-12-28',
      todayIso: '2026-12-30',
      penaltiesEnabled: true,
      currentXp: 100,
      currentGold: 200,
      hasStreakShield: false,
      streakShieldUsedThisWeek: false,
    });
    assert.equal(penalty.triggered, true);
    assert.equal(penalty.xpLost, 40);
    assert.equal(penalty.goldLost, 30);
    assert.equal(penalty.streakReset, true);
  });
});
