import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  analyzeTrainingStalls,
  checkExerciseStall,
  estimateE1RM,
  findEquipmentSwap,
  getExercisesForEquipment,
} from '../src/lib/training';
import type { WorkoutSession } from '../src/lib/types';

function makeSession(
  date: string,
  exerciseId: string,
  weightKg: number,
  reps: number,
  opts?: { isDeload?: boolean; isBossGate?: boolean },
): WorkoutSession {
  return {
    id: `${date}-${exerciseId}`,
    date,
    title: 'Sesión',
    isDeload: Boolean(opts?.isDeload),
    isBossGate: Boolean(opts?.isBossGate),
    exercises: [
      {
        exerciseId,
        name: exerciseId,
        equipment: 'barbell',
        targetRepRange: '5-8',
        sets: [{ weightKg, reps, completed: true }],
      },
    ],
  };
}

describe('training utilities', () => {
  it('estimates Epley 1RM accurately', () => {
    assert.equal(estimateE1RM(100, 1), 100);
    assert.equal(estimateE1RM(100, 10), 133.3);
    assert.equal(estimateE1RM(0, 10), 0);
    assert.equal(estimateE1RM(100, 0), 0);
  });

  it('filters catalog and swaps exercises for available equipment', () => {
    const bw = getExercisesForEquipment('bodyweight');
    assert.ok(bw.length >= 5);
    assert.ok(bw.every((e) => e.supportedEquipment.includes('bodyweight')));

    const swap = findEquipmentSwap('bb_bench_press', 'dumbbells');
    assert.ok(swap !== null);
    assert.equal(swap.pattern, 'push');
    assert.ok(swap.supportedEquipment.includes('dumbbells'));
  });

  it('detects stall after 3 flat normal sessions and skips cut/deload', () => {
    const sessions: WorkoutSession[] = [
      makeSession('2026-12-01', 'bb_bench_press', 80, 6),
      makeSession('2026-12-05', 'bb_bench_press', 80, 6),
      makeSession('2026-12-09', 'bb_bench_press', 80, 6),
    ];

    const stall = checkExerciseStall('bb_bench_press', '5-8', sessions, {
      goal: 'strength',
    });
    assert.ok(stall !== null);
    assert.equal(stall.stalled, true);

    assert.equal(
      checkExerciseStall('bb_bench_press', '5-8', sessions, { goal: 'cut' }),
      null,
    );
    assert.equal(
      checkExerciseStall('bb_bench_press', '5-8', sessions, {
        goal: 'strength',
        isDeload: true,
      }),
      null,
    );
  });

  it('suggests early deload when 2 or more exercises stall', () => {
    const sessions: WorkoutSession[] = [
      makeSession('2026-12-01', 'bb_bench_press', 80, 6),
      makeSession('2026-12-05', 'bb_bench_press', 80, 6),
      makeSession('2026-12-09', 'bb_bench_press', 80, 6),
      makeSession('2026-12-02', 'bb_back_squat', 100, 5),
      makeSession('2026-12-06', 'bb_back_squat', 100, 5),
      makeSession('2026-12-10', 'bb_back_squat', 100, 5),
    ];

    const report = analyzeTrainingStalls(sessions, { goal: 'lean_build' });
    assert.equal(report.stalledExercises.length, 2);
    assert.equal(report.suggestEarlyDeload, true);
    assert.equal(report.skippedReason, null);
  });
});
