import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildActivityChartSeries,
  buildVolumeChartSeries,
  buildWeightChartSeries,
  computeSessionVolumeKg,
  computeTotalWorkoutVolumeKg,
  isDateWithinRange,
} from '../src/lib/analytics';
import type { WorkoutSession } from '../src/lib/types';

describe('analytics series and volume', () => {
  const workouts: WorkoutSession[] = [
    {
      id: 'w-old',
      date: '2026-08-01',
      title: 'Vieja',
      isDeload: false,
      isBossGate: false,
      exercises: [
        {
          exerciseId: 'bench_press',
          name: 'Press banca',
          equipment: 'barbell',
          targetRepRange: '8-12',
          sets: [{ weightKg: 60, reps: 10, completed: true }],
        },
      ],
    },
    {
      id: 'w-recent',
      date: '2026-12-20',
      title: 'Reciente',
      isDeload: false,
      isBossGate: false,
      exercises: [
        {
          exerciseId: 'pushup',
          name: 'Flexiones',
          equipment: 'bodyweight',
          targetRepRange: '10-15',
          sets: [
            { weightKg: 0, reps: 12, completed: true },
            { weightKg: 0, reps: 10, completed: false },
          ],
        },
      ],
    },
  ];

  it('computes workout volume counting bodyweight reps and skipping incomplete sets', () => {
    assert.equal(computeSessionVolumeKg(workouts[0]!), 600);
    assert.equal(computeSessionVolumeKg(workouts[1]!), 120);
    assert.equal(computeTotalWorkoutVolumeKg(workouts), 720);
  });

  it('filters ranges properly and builds sorted weight, volume, and activity series', () => {
    assert.equal(isDateWithinRange('2026-12-20', '2026-12-31', '1M'), true);
    assert.equal(isDateWithinRange('2026-08-01', '2026-12-31', '1M'), false);
    assert.equal(isDateWithinRange('2026-08-01', '2026-12-31', 'ALL'), true);

    const volume1M = buildVolumeChartSeries(workouts, '2026-12-31', '1M');
    assert.equal(volume1M.length, 1);
    assert.equal(volume1M[0]?.value, 120);

    const weights = buildWeightChartSeries(
      [
        { date: '2026-12-25', weightKg: 71.2 },
        { date: '2026-12-10', weightKg: 72.5 },
      ],
      '2026-12-31',
      '1M',
    );
    assert.deepEqual(
      weights.map((p) => p.label),
      ['10/12', '25/12'],
    );

    const activity = buildActivityChartSeries(
      workouts,
      [{ id: 'f1', date: '2026-12-20', durationMinutes: 25, xpEarned: 30, goldEarned: 10 }],
      [],
      '2026-12-31',
      '1M',
    );
    assert.equal(activity.length, 1);
    assert.equal(activity[0]?.value, 5); // workout (3) + focus (2)
  });
});
