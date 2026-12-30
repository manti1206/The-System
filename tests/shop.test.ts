import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  SHOP_CATALOG,
  advanceBossFightTask,
  applyGoldModifiers,
  applyXpModifiers,
  canChallengeBoss,
  computeActiveGearModifiers,
  createBossFight,
  evaluateBossGates,
  isBossFightReadyToComplete,
  purchaseShopItem,
  revertBossFightTask,
  toggleEquipItem,
  useConsumableItem,
} from '../src/lib/shop';

describe('shop, gear modifiers, and consumables', () => {
  it('purchases valid items, rejects insufficient gold/rank, and prevents duplicate gear', () => {
    const dagger = SHOP_CATALOG.find((i) => i.id === 'wpn-hunter-dagger')!;
    const blade = SHOP_CATALOG.find((i) => i.id === 'wpn-shadow-blade')!;

    const tooLowRank = purchaseShopItem(blade, 1000, 'E', []);
    assert.equal(tooLowRank.ok, false);

    const poor = purchaseShopItem(dagger, 10, 'E', []);
    assert.equal(poor.ok, false);

    const bought = purchaseShopItem(dagger, 100, 'E', []);
    assert.equal(bought.ok, true);
    assert.equal(bought.goldAfter, 50);
    assert.equal(bought.inventory.length, 1);

    const dup = purchaseShopItem(dagger, 100, 'E', bought.inventory);
    assert.equal(dup.ok, false);
  });

  it('equips gear per slot and applies XP/gold passive modifiers', () => {
    const inventory = toggleEquipItem(
      [
        {
          id: 'wpn-hunter-dagger',
          name: 'Daga',
          category: 'weapon',
          rarity: 'common',
          description: '',
          quantity: 1,
          bonus: { type: 'flatXp', value: 5 },
        },
        {
          id: 'arm-leather-vest',
          name: 'Coraza',
          category: 'armor',
          rarity: 'common',
          description: '',
          quantity: 1,
          bonus: { type: 'goldPercent', value: 0.1 },
        },
      ],
      'wpn-hunter-dagger',
    );
    const equipped = toggleEquipItem(inventory, 'arm-leather-vest');
    const mods = computeActiveGearModifiers(equipped);

    assert.equal(mods.flatXp, 5);
    assert.equal(mods.goldPercent, 0.1);
    assert.equal(applyXpModifiers(40, mods), 45);
    assert.equal(applyGoldModifiers(50, mods), 55);
  });

  it('consumes potions safely and clamps HP/MP to maximum', () => {
    const result = useConsumableItem(
      [
        {
          id: 'con-hp-potion',
          name: 'Poción de Salud',
          category: 'consumable',
          rarity: 'common',
          description: '',
          quantity: 1,
        },
      ],
      'con-hp-potion',
      { hp: 130, maxHp: 160, mp: 32, maxMp: 32 },
    );

    assert.equal(result.ok, true);
    assert.equal(result.hp, 160);
    assert.equal(result.inventory.length, 0);
  });
});

describe('boss gates progression', () => {
  it('gates bosses by level, stats, and previous rank victories', () => {
    const gatesLocked = evaluateBossGates(
      {
        level: 3,
        stats: { STR: 12, VIT: 10, AGI: 10, INT: 10, PER: 10 },
        defeatedBossRanks: [],
      },
      null,
    );
    assert.equal(canChallengeBoss(gatesLocked[0]!, { defeatedBossRanks: [] }), true);
    assert.equal(canChallengeBoss(gatesLocked[1]!, { defeatedBossRanks: [] }), false);

    let fight = createBossFight('boss-goblin', '2026-12-30T00:00:00.000Z')!;
    assert.equal(isBossFightReadyToComplete(fight), false);

    fight = advanceBossFightTask(fight, 'sets', 4);
    fight = advanceBossFightTask(fight, 'focus', 15);
    fight = advanceBossFightTask(fight, 'missions', 2);
    assert.equal(isBossFightReadyToComplete(fight), true);

    fight = revertBossFightTask(fight, 'missions', 1);
    assert.equal(isBossFightReadyToComplete(fight), false);
    assert.equal(fight.tasks.find((t) => t.id === 'missions-e')?.progress, 1);

    fight = revertBossFightTask(fight, 'missions', 10);
    assert.equal(fight.tasks.find((t) => t.id === 'missions-e')?.progress, 0);
  });
});
