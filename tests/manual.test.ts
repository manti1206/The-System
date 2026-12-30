import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  MANUAL_CATEGORIES,
  MANUAL_GLOSSARY,
  MANUAL_LEGEND,
  MANUAL_QA,
  MANUAL_SECTIONS,
  filterGlossary,
  filterManualQa,
  filterManualSections,
  normalizeSearchText,
  type ManualAvatarId,
  type ManualCategory,
  type ManualDemoType,
  type ManualTargetTab,
} from '../src/lib/manual';

const VALID_CATEGORIES = new Set<ManualCategory>(
  MANUAL_CATEGORIES.map((c) => c.key).filter(
    (k): k is ManualCategory => k !== 'all',
  ),
);

const VALID_AVATARS = new Set<ManualAvatarId>([
  'hunter_welcome',
  'hunter_status',
  'scout_missions',
  'athlete_training',
  'scholar_focus',
  'merchant_boss',
  'core_settings',
]);

const VALID_DEMOS = new Set<ManualDemoType>([
  'offline',
  'xp',
  'missions',
  'e1rm',
  'focus',
  'shop_gates',
  'backup',
]);

const VALID_TABS = new Set<ManualTargetTab>([
  'status',
  'missions',
  'training',
  'focus',
  'shop',
  'settings',
]);

describe('manual data integrity', () => {
  it('contains 7 complete visual sections with flow nodes, live demo, and undo hint', () => {
    assert.equal(MANUAL_SECTIONS.length, 7);
    assert.equal(MANUAL_LEGEND.length, 4);
    const seenIds = new Set<string>();

    for (const section of MANUAL_SECTIONS) {
      assert.ok(section.id.length > 0);
      assert.equal(seenIds.has(section.id), false);
      seenIds.add(section.id);

      assert.ok(section.title.trim().length > 0);
      assert.ok(section.summary.trim().length > 0);
      assert.ok(section.example.trim().length > 0);
      assert.ok(section.undoHint.trim().length > 0);
      assert.ok(section.flowNodes.length >= 3);
      assert.ok(section.steps.length >= 2);
      assert.ok(section.tips.length >= 1);
      assert.ok(VALID_CATEGORIES.has(section.category));
      assert.ok(VALID_AVATARS.has(section.avatar));
      assert.ok(VALID_DEMOS.has(section.demoType));
      assert.ok(VALID_TABS.has(section.targetTab));
    }
  });

  it('contains valid Q&A items and required glossary siglas', () => {
    assert.ok(MANUAL_QA.length >= 6);
    for (const qa of MANUAL_QA) {
      assert.ok(qa.question.trim().length > 0);
      assert.ok(qa.shortAnswer.trim().length > 0);
      assert.ok(qa.solutionSteps.length >= 2);
      assert.ok(VALID_CATEGORIES.has(qa.category));
      assert.ok(VALID_TABS.has(qa.targetTab));
    }

    const terms = new Set(MANUAL_GLOSSARY.map((entry) => entry.term));
    for (const required of [
      'e1RM',
      'TDEE',
      'BMR',
      'IMC',
      'XP',
      'STR',
      'VIT',
      'AGI',
      'INT',
      'PER',
    ]) {
      assert.equal(terms.has(required), true, `Missing glossary term: ${required}`);
    }
  });
});

describe('manual search and filters', () => {
  it('normalizes accents and filters sections, Q&A, and glossary accurately', () => {
    assert.equal(normalizeSearchText('Penalización'), 'penalizacion');

    assert.ok(
      filterManualSections(MANUAL_SECTIONS, 'stall', 'all').some(
        (s) => s.id === 'training',
      ),
    );
    assert.ok(
      filterManualSections(MANUAL_SECTIONS, 'penalizacion', 'all').some(
        (s) => s.id === 'missions',
      ),
    );
    assert.ok(
      filterManualSections(MANUAL_SECTIONS, 'calendario', 'all').some(
        (s) => s.id === 'training',
      ),
    );
    assert.ok(
      filterManualSections(MANUAL_SECTIONS, 'rango', 'economia').some(
        (s) => s.id === 'shop-gates',
      ),
    );
    assert.equal(
      filterManualSections(MANUAL_SECTIONS, 'zzzinexistente', 'all').length,
      0,
    );

    assert.ok(
      filterManualQa(MANUAL_QA, 'calendario', 'all').some(
        (q) => q.id === 'qa-undo-calendar',
      ),
    );
    assert.ok(
      filterManualQa(MANUAL_QA, 'apk', 'sistema').some(
        (q) => q.id === 'qa-update-apk',
      ),
    );

    assert.ok(filterGlossary(MANUAL_GLOSSARY, 'epley').some((g) => g.term === 'e1RM'));
    assert.equal(filterGlossary(MANUAL_GLOSSARY, '').length, MANUAL_GLOSSARY.length);
  });
});
