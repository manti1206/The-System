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
});
