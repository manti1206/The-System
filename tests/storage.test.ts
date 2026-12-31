import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CURRENT_SCHEMA_VERSION,
  createInitialSystemState,
  parseAndValidateSystemBackup,
  serializeSystemBackup,
} from '../src/lib/storage';

describe('storage backup serialization and validation', () => {
  it('round-trips a valid system state backup and heals derived fields', () => {
    const initial = createInitialSystemState('2026-12-30');
    initial.player.level = 10;
    initial.player.stats.VIT = 20;
    initial.player.rank = 'S'; // Stale/tampered rank should self-heal to 'E' (no bosses beaten)

    const json = serializeSystemBackup(initial);
    const parsed = parseAndValidateSystemBackup(json);

    assert.equal(parsed.ok, true);
    if (parsed.ok) {
      assert.equal(parsed.state.schemaVersion, CURRENT_SCHEMA_VERSION);
      assert.equal(parsed.state.player.level, 10);
      assert.equal(parsed.state.player.rank, 'E');
      assert.equal(parsed.state.player.maxHp, 100 + 10 * 10 + 20 * 5);
    }
  });

  it('rejects empty, corrupt, future-version, and incomplete JSON payloads', () => {
    assert.equal(parseAndValidateSystemBackup('').ok, false);
    assert.equal(parseAndValidateSystemBackup('{corrupt').ok, false);
    assert.equal(
      parseAndValidateSystemBackup(
        JSON.stringify({ schemaVersion: 99, data: {} }),
      ).ok,
      false,
    );
    assert.equal(
      parseAndValidateSystemBackup(
        JSON.stringify({ schemaVersion: 1, data: { player: {} } }),
      ).ok,
      false,
    );
  });

  it('defaults themeId to cian, persists all 5 themes, and sanitizes invalid themeId', () => {
    const initial = createInitialSystemState('2026-12-30');
    assert.equal(initial.settings.themeId, 'cian');

    for (const themeId of ['cian', 'violeta', 'rojo', 'dorado', 'esmeralda'] as const) {
      initial.settings.themeId = themeId;
      const parsed = parseAndValidateSystemBackup(serializeSystemBackup(initial));
      assert.equal(parsed.ok, true);
      if (parsed.ok) {
        assert.equal(parsed.state.settings.themeId, themeId);
      }
    }

    const legacy = JSON.parse(serializeSystemBackup(initial));
    legacy.data.settings.themeId = 'neon_invalido';
    const sanitized = parseAndValidateSystemBackup(JSON.stringify(legacy));
    assert.equal(sanitized.ok, true);
    if (sanitized.ok) {
      assert.equal(sanitized.state.settings.themeId, 'cian');
    }
  });

  it('persists injuries/onboarding fields and infers onboardingCompleted on legacy backups', () => {
    const fresh = createInitialSystemState('2026-12-31');
    assert.equal(fresh.player.onboardingCompleted, false);

    fresh.player.injuries = ['rodillas', 'hombros'];
    fresh.player.fitnessLevel = 'intermediate';
    fresh.player.onboardingCompleted = true;
    fresh.player.goalTargetDate = '2027-03-31';

    const roundTrip = parseAndValidateSystemBackup(serializeSystemBackup(fresh));
    assert.equal(roundTrip.ok, true);
    if (roundTrip.ok) {
      assert.deepEqual(roundTrip.state.player.injuries, ['rodillas', 'hombros']);
      assert.equal(roundTrip.state.player.fitnessLevel, 'intermediate');
      assert.equal(roundTrip.state.player.onboardingCompleted, true);
      assert.equal(roundTrip.state.player.goalTargetDate, '2027-03-31');
    }

    const legacy = JSON.parse(serializeSystemBackup(fresh));
    delete legacy.data.player.onboardingCompleted;
    legacy.data.player.totalXp = 500;
    const inferred = parseAndValidateSystemBackup(JSON.stringify(legacy));
    assert.equal(inferred.ok, true);
    if (inferred.ok) {
      assert.equal(inferred.state.player.onboardingCompleted, true);
    }
  });

  it('persists and clamps daily reminder settings on backup round-trip', () => {
    const fresh = createInitialSystemState('2026-12-31');
    assert.equal(fresh.settings.dailyReminderEnabled, false);
    assert.equal(fresh.settings.dailyReminderHour, 20);
    assert.equal(fresh.settings.dailyReminderMinute, 0);

    fresh.settings.dailyReminderEnabled = true;
    fresh.settings.dailyReminderHour = 25;
    fresh.settings.dailyReminderMinute = -5;

    const parsed = parseAndValidateSystemBackup(serializeSystemBackup(fresh));
    assert.equal(parsed.ok, true);
    if (parsed.ok) {
      assert.equal(parsed.state.settings.dailyReminderEnabled, true);
      assert.equal(parsed.state.settings.dailyReminderHour, 23);
      assert.equal(parsed.state.settings.dailyReminderMinute, 0);
    }
  });
});
