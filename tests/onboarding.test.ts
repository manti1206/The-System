import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  addDaysIso,
  buildOnboardingProjection,
  formatSpanishLongDate,
} from '../src/lib/onboarding';

describe('onboarding projection', () => {
  it('adds 90 days safely across year boundaries and formats Spanish dates', () => {
    const plus90 = addDaysIso('2026-12-31', 90);
    assert.equal(plus90, '2027-03-31');
    assert.equal(formatSpanishLongDate(plus90), '31 de marzo de 2027');
  });

  it('computes 90-day projections and reduces safe exercise count with injuries', () => {
    const noInjuries = buildOnboardingProjection({
      name: 'Cazador',
      role: 'general',
      sex: 'male',
      age: 26,
      heightCm: 178,
      weightKg: 80,
      targetWeightKg: 74,
      activityFactor: 1.55,
      goal: 'cut',
      fitnessLevel: 'beginner',
      equipmentProfile: 'full_gym',
      injuries: [],
      trainingDays: [1, 3, 5],
      todayIso: '2026-12-31',
    });

    const withInjuries = buildOnboardingProjection({
      name: 'Cazador',
      role: 'general',
      sex: 'male',
      age: 26,
      heightCm: 178,
      weightKg: 80,
      targetWeightKg: 74,
      activityFactor: 1.55,
      goal: 'cut',
      fitnessLevel: 'beginner',
      equipmentProfile: 'full_gym',
      injuries: ['rodillas', 'espalda_baja'],
      trainingDays: [1, 2, 3, 4, 5],
      todayIso: '2026-12-31',
    });

    assert.equal(noInjuries.goalDateIso, '2027-03-31');
    assert.equal(noInjuries.statComparisons.length, 4);
    assert.equal(noInjuries.projectedRankCurve.length, 4);
    assert.ok(noInjuries.recommendedCalories > 1200);
    assert.ok(noInjuries.macros.proteinG > 0);
    assert.ok(withInjuries.safeExercisesCount < noInjuries.safeExercisesCount);
    assert.ok(
      withInjuries.potentialCapacityPct > withInjuries.currentCapacityPct,
    );
  });
});
