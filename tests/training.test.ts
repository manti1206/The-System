import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  EXERCISE_CATALOG,
  TRAINING_PROGRAMS,
  analyzeTrainingStalls,
  checkExerciseStall,
  computeExerciseTrends,
  estimateE1RM,
  filterExerciseLibrary,
  findEquipmentSwap,
  getExerciseAlternatives,
  getExerciseById,
  getExerciseInjuryConflicts,
  getExercisesForEquipment,
  isExerciseSafeForInjuries,
  isProgramUnlocked,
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
  it('has complete technical metadata on every exercise in the catalog', () => {
    assert.ok(EXERCISE_CATALOG.length >= 25);
    for (const ex of EXERCISE_CATALOG) {
      assert.ok(ex.primaryMuscles.length >= 1, `${ex.id} missing primaryMuscles`);
      assert.ok(ex.howToSteps.length >= 3, `${ex.id} missing howToSteps`);
      assert.ok(ex.proTip.trim().length > 0, `${ex.id} missing proTip`);
      assert.ok(ex.start_desc.trim().length > 0, `${ex.id} missing start_desc`);
      assert.ok(ex.end_desc.trim().length > 0, `${ex.id} missing end_desc`);
      assert.ok(
        ex.target_muscles_primary.length >= 1,
        `${ex.id} missing target_muscles_primary`,
      );
      assert.ok(
        Array.isArray(ex.target_muscles_secondary),
        `${ex.id} missing target_muscles_secondary`,
      );
      assert.ok(ex.defaultSets >= 1, `${ex.id} invalid defaultSets`);
      assert.ok(ex.poseType.length > 0, `${ex.id} missing poseType`);
    }
  });

  it('estimates Epley 1RM accurately', () => {
    assert.equal(estimateE1RM(100, 1), 100);
    assert.equal(estimateE1RM(100, 10), 133.3);
    assert.equal(estimateE1RM(0, 10), 0);
    assert.equal(estimateE1RM(100, 0), 0);
  });

  it('filters catalog, library by muscle/query, and swaps exercises', () => {
    const bw = getExercisesForEquipment('bodyweight');
    assert.ok(bw.length >= 5);
    assert.ok(bw.every((e) => e.supportedEquipment.includes('bodyweight')));

    const swap = findEquipmentSwap('bb_bench_press', 'dumbbells');
    assert.ok(swap !== null);
    assert.equal(swap.pattern, 'push');
    assert.ok(swap.supportedEquipment.includes('dumbbells'));

    const arms = filterExerciseLibrary(EXERCISE_CATALOG, { muscle: 'brazos' });
    assert.ok(arms.some((e) => e.id === 'db_bicep_curl'));

    const legs = filterExerciseLibrary(EXERCISE_CATALOG, { muscle: 'piernas' });
    assert.ok(legs.some((e) => e.id === 'calf_raise'));

    const search = filterExerciseLibrary(EXERCISE_CATALOG, { query: 'militar' });
    assert.ok(search.some((e) => e.id === 'db_shoulder_press'));

    const alts = getExerciseAlternatives('bb_bench_press', 'dumbbells');
    assert.ok(alts.length >= 1);
    assert.ok(alts.every((a) => a.id !== 'bb_bench_press'));
  });

  it('detects injury conflicts, filters safe exercises, and prioritizes safe alternatives', () => {
    const legPress = getExerciseById('machine_leg_press')!;
    const gluteBridge = getExerciseById('glute_bridge')!;

    assert.deepEqual(getExerciseInjuryConflicts(legPress, ['rodillas']), ['rodillas']);
    assert.equal(isExerciseSafeForInjuries(legPress, ['rodillas']), false);
    assert.equal(isExerciseSafeForInjuries(gluteBridge, ['rodillas']), true);

    const safeLegs = filterExerciseLibrary(EXERCISE_CATALOG, {
      muscle: 'piernas',
      excludeInjuries: ['rodillas'],
    });
    assert.ok(safeLegs.every((ex) => !ex.injuryFlags.includes('rodillas')));

    const safeAlts = getExerciseAlternatives(
      'bb_deadlift',
      'full_gym',
      ['espalda_baja'],
    );
    assert.ok(safeAlts.length >= 1);
    assert.equal(isExerciseSafeForInjuries(safeAlts[0]!, ['espalda_baja']), true);
  });

  it('computes exercise trends accurately across sessions', () => {
    const sessions: WorkoutSession[] = [
      makeSession('2026-12-01', 'bb_bench_press', 80, 6),
      makeSession('2026-12-05', 'bb_bench_press', 85, 5),
    ];
    const trends = computeExerciseTrends('bb_bench_press', sessions);
    assert.equal(trends.timesLogged, 2);
    assert.equal(trends.totalSets, 2);
    assert.equal(trends.totalReps, 11);
    assert.equal(trends.bestWeightKg, 85);
    assert.equal(trends.bestE1RM, estimateE1RM(85, 5));
    assert.equal(trends.totalVolumeKg, 80 * 6 + 85 * 5);
  });

  it('validates training programs reference valid exercises and rank locks', () => {
    assert.ok(TRAINING_PROGRAMS.length >= 6);
    for (const prog of TRAINING_PROGRAMS) {
      for (const day of prog.days) {
        for (const slot of day.slots) {
          assert.ok(
            getExerciseById(slot.exerciseId) !== undefined,
            `Program ${prog.id} references unknown exercise ${slot.exerciseId}`,
          );
        }
      }
    }

    const rankE = TRAINING_PROGRAMS.find((p) => p.rank === 'E')!;
    const rankS = TRAINING_PROGRAMS.find((p) => p.rank === 'S')!;
    assert.equal(isProgramUnlocked(rankE, 'E'), true);
    assert.equal(isProgramUnlocked(rankS, 'E'), false);
    assert.equal(isProgramUnlocked(rankS, 'S'), true);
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
