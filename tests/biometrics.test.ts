import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  calculateBmi,
  calculateBmr,
  calculateCalorieTarget,
  calculateTdee,
  calculateWeeklyWeightTrendKg,
  classifyBmi,
} from '../src/lib/biometrics';

describe('biometrics calculations', () => {
  it('computes and classifies BMI accurately', () => {
    assert.equal(calculateBmi(70, 175), 22.9);
    assert.equal(classifyBmi(17.5), 'underweight');
    assert.equal(classifyBmi(22.9), 'normal');
    assert.equal(classifyBmi(27.0), 'overweight');
    assert.equal(classifyBmi(31.2), 'obese');
    assert.equal(calculateBmi(0, 175), 0);
  });

  it('computes Mifflin-St Jeor BMR and TDEE for male and female', () => {
    const male = {
      sex: 'male' as const,
      age: 25,
      heightCm: 175,
      weightKg: 70,
      activityFactor: 1.55,
      goal: 'recomp' as const,
    };
    const female = { ...male, sex: 'female' as const };

    assert.equal(calculateBmr(male), 1674);
    assert.equal(calculateBmr(female), 1508);
    assert.equal(calculateTdee(male), Math.round(1674 * 1.55));
  });

  it('calculates weekly weight trend and adjusts target calories with BMR floor', () => {
    const weightLog = [
      { date: '2026-12-01', weightKg: 80.0 },
      { date: '2026-12-08', weightKg: 79.5 },
      { date: '2026-12-15', weightKg: 79.0 },
    ];
    assert.equal(calculateWeeklyWeightTrendKg(weightLog), -0.5);

    const gainingOnCut = [
      { date: '2026-12-01', weightKg: 80.0 },
      { date: '2026-12-15', weightKg: 80.8 },
    ];
    const summary = calculateCalorieTarget(
      {
        sex: 'male',
        age: 30,
        heightCm: 180,
        weightKg: 80,
        activityFactor: 1.5,
        goal: 'cut',
      },
      gainingOnCut,
    );

    assert.equal(summary.trendAdjustmentKcal, -100);
    assert.ok(summary.targetCalories >= summary.bmr);
  });
});
