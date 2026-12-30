import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildMonthGrid,
  deleteCalendarEntry,
  editFocusSessionEntry,
  editWeightEntry,
  editWorkoutSetEntry,
  formatDisplayDate,
  getDayActivity,
  groupActivityByDate,
  isValidIsoDate,
  moveEntryToDate,
  recomputeCalendarDerivedSummaries,
  shiftIsoDate,
} from '../src/lib/calendar';
import { createInitialSystemState } from '../src/lib/storage';

function makeSeededState() {
  const state = createInitialSystemState('2026-12-30');
  state.quests[0] = {
    ...state.quests[0]!,
    status: 'completed',
    progress: 100,
    completedAt: '2026-12-28T12:00:00.000Z',
  };
  state.workouts = [
    {
      id: 'w-1',
      date: '2026-12-28',
      title: 'Entrenamiento diario',
      isDeload: false,
      isBossGate: false,
      exercises: [
        {
          exerciseId: 'bb_bench_press',
          name: 'Press banca con barra',
          equipment: 'barbell',
          targetRepRange: '5-8',
          sets: [
            { weightKg: 80, reps: 6, completed: true },
            { weightKg: 80, reps: 5, completed: true },
          ],
        },
      ],
    },
  ];
  state.focusSessions = [
    {
      id: 'f-1',
      date: '2026-12-28',
      durationMinutes: 25,
      xpEarned: 30,
      goldEarned: 10,
    },
  ];
  state.totalFocusMinutes = 25;
  state.weightLog = [
    { date: '2026-12-21', weightKg: 80.0 },
    { date: '2026-12-28', weightKg: 79.5 },
  ];
  state.penalty = {
    active: true,
    tasksCompleted: 1,
    tasksRequired: 3,
    reason: 'Fallo',
    activatedDate: '2026-12-29',
  };
  return state;
}

describe('calendar date helpers', () => {
  it('validates ISO dates, shifts days, formats DD/MM/YYYY, and builds month grid', () => {
    assert.equal(isValidIsoDate('2026-12-30'), true);
    assert.equal(isValidIsoDate('2026-02-30'), false);
    assert.equal(isValidIsoDate('2026-13-01'), false);
    assert.equal(isValidIsoDate('30/12/2026'), false);

    assert.equal(shiftIsoDate('2026-12-30', 2), '2027-01-01');
    assert.equal(shiftIsoDate('2026-12-01', -1), '2026-11-30');
    assert.equal(formatDisplayDate('2026-12-30'), '30/12/2026');

    const grid = buildMonthGrid(2026, 11, '2026-12-30'); // December 2026
    // Dec 1, 2026 is Tuesday -> 1 leading empty cell (Mon) + 31 days = 32 cells
    assert.equal(grid.length, 32);
    assert.equal(grid[0]?.day, null);
    assert.equal(grid[1]?.day, 1);
    assert.equal(grid.some((c) => c.dateIso === '2026-12-30' && c.isToday), true);
  });
});

describe('calendar grouping and mutations', () => {
  it('groups missions, workouts, focus, weight, and penalties by date', () => {
    const state = makeSeededState();
    const grouped = groupActivityByDate(state);
    const day28 = grouped['2026-12-28'];
    assert.ok(day28);
    assert.equal(day28.flags.hasMissions, true);
    assert.equal(day28.flags.hasTraining, true);
    assert.equal(day28.flags.hasFocus, true);
    assert.equal(day28.flags.hasWeight, true);
    assert.equal(day28.totalSets, 2);
    assert.equal(day28.totalFocusMinutes, 25);

    const day29 = getDayActivity(state, '2026-12-29');
    assert.equal(day29.flags.hasPenalty, true);
  });

  it('moves workouts, individual sets, focus sessions, missions, and weight immutably', () => {
    const state = makeSeededState();

    // Reject invalid target date
    assert.equal(
      moveEntryToDate(state, { kind: 'workout', workoutId: 'w-1' }, '2026-02-30').ok,
      false,
    );

    // Move single set to another date
    const movedSet = moveEntryToDate(
      state,
      { kind: 'workoutSet', workoutId: 'w-1', exerciseId: 'bb_bench_press', setIndex: 1 },
      '2026-12-29',
    );
    assert.equal(movedSet.ok, true);
    assert.equal(getDayActivity(movedSet.state, '2026-12-28').totalSets, 1);
    assert.equal(getDayActivity(movedSet.state, '2026-12-29').totalSets, 1);
    // Original state unchanged
    assert.equal(getDayActivity(state, '2026-12-28').totalSets, 2);

    // Move focus, mission, and weight
    const movedFocus = moveEntryToDate(state, { kind: 'focus', sessionId: 'f-1' }, '2026-12-30');
    assert.equal(movedFocus.ok, true);
    assert.equal(getDayActivity(movedFocus.state, '2026-12-30').totalFocusMinutes, 25);

    const movedMission = moveEntryToDate(
      state,
      { kind: 'mission', questId: state.quests[0]!.id },
      '2026-12-30',
    );
    assert.equal(movedMission.ok, true);
    assert.equal(getDayActivity(movedMission.state, '2026-12-30').missions.length, 1);

    const movedWeight = moveEntryToDate(state, { kind: 'weight', date: '2026-12-28' }, '2026-12-30');
    assert.equal(movedWeight.ok, true);
    assert.equal(getDayActivity(movedWeight.state, '2026-12-30').weightEntry?.weightKg, 79.5);
  });

  it('edits sets, weight, focus duration, deletes entries, and recomputes derived summaries', () => {
    const state = makeSeededState();

    const editedSet = editWorkoutSetEntry(state, {
      workoutId: 'w-1',
      exerciseId: 'bb_bench_press',
      setIndex: 0,
      weightKg: 85,
      reps: 7,
    });
    assert.equal(editedSet.ok, true);
    assert.equal(editedSet.state.workouts[0]?.exercises[0]?.sets[0]?.weightKg, 85);

    const editedWeight = editWeightEntry(state, '2026-12-28', 79.0);
    assert.equal(editedWeight.ok, true);
    assert.equal(editedWeight.state.player.biometrics?.weightKg, 79.0);
    const summaries = recomputeCalendarDerivedSummaries(editedWeight.state);
    assert.equal(summaries.weeklyWeightTrendKg, -1.0);

    const editedFocus = editFocusSessionEntry(state, 'f-1', 45);
    assert.equal(editedFocus.ok, true);
    assert.equal(editedFocus.state.totalFocusMinutes, 45);

    const deletedSet = deleteCalendarEntry(state, {
      kind: 'workoutSet',
      workoutId: 'w-1',
      exerciseId: 'bb_bench_press',
      setIndex: 0,
    });
    assert.equal(deletedSet.ok, true);
    assert.equal(getDayActivity(deletedSet.state, '2026-12-28').totalSets, 1);

    const deletedFocus = deleteCalendarEntry(state, { kind: 'focus', sessionId: 'f-1' });
    assert.equal(deletedFocus.ok, true);
    assert.equal(deletedFocus.state.totalFocusMinutes, 0);
  });
});
