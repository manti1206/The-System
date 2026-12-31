import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildWeeklyQuestStrip,
  countMissedTrainingDays,
  createCustomHabitQuest,
  evaluateMissedDayPenalty,
  formatCountdownHms,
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

  it('rotates daily quest variants and honors custom training/rest days', () => {
    const v0 = generateDailyMissions({
      dateIso: '2026-12-28',
      level: 3,
      equipmentProfile: 'bodyweight',
      role: 'general',
      variant: 0,
    });
    const v1 = generateDailyMissions({
      dateIso: '2026-12-28',
      level: 3,
      equipmentProfile: 'bodyweight',
      role: 'general',
      variant: 1,
    });
    assert.notEqual(v0.quests[0]?.title, v1.quests[0]?.title);
    assert.notEqual(v0.quests[0]?.id, v1.quests[0]?.id);
    assert.ok((v0.quests[0]?.targetCount ?? 0) > 0);

    // Custom training days: only Mon/Wed/Fri (1, 3, 5)
    assert.equal(getDailyDayType('2026-12-28', [1, 3, 5]), 'training'); // Mon
    assert.equal(getDailyDayType('2026-12-29', [1, 3, 5]), 'rest'); // Tue
    assert.equal(
      getDailyDayType('2026-12-28', [1, 3, 5], ['2026-12-28']),
      'rest',
    );
    assert.equal(countMissedTrainingDays('2026-12-28', '2026-12-30', [1, 3, 5]), 0);
  });

  it('builds weekly quest strip and formats countdown timer', () => {
    const strip = buildWeeklyQuestStrip({
      todayIso: '2026-12-30', // Wednesday
      quests: [
        {
          id: 'daily-2026-12-28-push',
          title: 'Flexiones',
          description: '',
          difficulty: 'D',
          priority: 'high',
          status: 'completed',
          progress: 100,
          expReward: 40,
          goldReward: 25,
          statPointsReward: 0,
          isDaily: true,
          createdAt: '2026-12-28',
          completedAt: '2026-12-28T10:00:00.000Z',
        },
      ],
      workouts: [],
      focusSessions: [],
    });
    assert.equal(strip.length, 7);
    assert.equal(strip[0]?.label, 'Lun');
    assert.equal(strip[0]?.status, 'done');
    assert.equal(strip[1]?.status, 'missed');
    assert.equal(strip[2]?.isToday, true);
    assert.equal(strip[2]?.status, 'pending');
    assert.equal(strip[3]?.status, 'future');

    assert.equal(formatCountdownHms(3661), '01:01:01');
    assert.equal(formatCountdownHms(0), '00:00:00');
  });
});
