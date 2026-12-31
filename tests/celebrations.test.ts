import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { detectCelebrationEvents } from '../src/lib/celebrations';
import { createInitialSystemState } from '../src/lib/storage';

describe('celebration event detection', () => {
  it('returns empty array when no level, rank, or achievement changed', () => {
    const prev = createInitialSystemState('2026-12-31');
    const next = structuredClone(prev);
    assert.deepEqual(detectCelebrationEvents(prev, next), []);
  });

  it('detects rank-up, level-up, and newly unlocked achievements', () => {
    const prev = createInitialSystemState('2026-12-31');
    const next = structuredClone(prev);
    next.updatedAt = '2026-12-31T12:00:00.000Z';
    next.player.level = 6;
    next.player.rank = 'D';
    next.player.defeatedBossRanks = ['E'];
    next.questsCleared = 1;
    next.player.longestStreak = 3;

    const events = detectCelebrationEvents(prev, next);
    const kinds = new Set(events.map((e) => e.kind));
    assert.ok(kinds.has('rank_up'));
    assert.ok(kinds.has('level_up'));
    assert.ok(kinds.has('achievement'));
    assert.ok(events.some((e) => e.title.includes('RANGO D')));
    assert.ok(events.some((e) => e.title.includes('NIVEL 6')));
    assert.ok(events.some((e) => e.title === 'Primer Despertar'));
    assert.ok(events.some((e) => e.title === 'Chispa de Disciplina'));
    assert.ok(events.some((e) => e.title === 'Cazador de Jefes'));
  });
});
