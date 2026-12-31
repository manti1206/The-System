import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  calculateBmi,
  calculateBmr,
  calculateCalorieTarget,
  calculateMacros,
  calculateTdee,
  calculateWeeklyWeightTrendKg,
  classifyBmi,
  estimateTargetWeightWeeks,
  getBmiScaleRatio,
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
    assert.ok(summary.macros.proteinG > 0);
    assert.ok(summary.macros.fatG > 0);
    assert.ok(summary.nutritionTip.length > 10);
  });

  it('computes macro breakdown, BMI scale ratio, and target weight estimate', () => {
    const macros = calculateMacros(2200, 75, 'recomp');
    assert.equal(macros.proteinG, 150);
    assert.equal(macros.fatG, 60);
    assert.ok(macros.carbsG > 0);
    assert.equal(macros.proteinPct + macros.carbsPct + macros.fatPct, 100);

    assert.equal(getBmiScaleRatio(15), 0);
    assert.equal(getBmiScaleRatio(38), 1);
    assert.ok(getBmiScaleRatio(22.9) > 0.3 && getBmiScaleRatio(22.9) < 0.4);

    const est = estimateTargetWeightWeeks(80, 74, 'cut');
    assert.equal(est.deltaKg, -6);
    assert.equal(est.estimatedWeeks, 12);

    const atGoal = estimateTargetWeightWeeks(74, 74.1, 'recomp');
    assert.equal(atGoal.estimatedWeeks, 0);
  });
});
