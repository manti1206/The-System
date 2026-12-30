import type {
  ActiveBossFight,
  BossGate,
  HunterRank,
  InventoryItem,
  PlayerProfile,
  StatKey,
} from './types';
import { HUNTER_RANKS } from './xp';

export interface ShopCatalogItem extends InventoryItem {
  requiredRank: HunterRank;
  priceGold: number;
  healHp?: number;
  healMp?: number;
}

export interface ActiveGearModifiers {
  flatXp: number;
  xpPercent: number;
  goldPercent: number;
  hasStreakShield: boolean;
  statCapAll: number;
  statCapPerStat: Partial<Record<StatKey, number>>;
}

export interface PurchaseResult {
  ok: boolean;
  error?: string;
  goldAfter: number;
  inventory: InventoryItem[];
}

export interface UseConsumableResult {
  ok: boolean;
  error?: string;
  hp: number;
  mp: number;
  inventory: InventoryItem[];
}

export type BossTaskKind = 'sets' | 'focus' | 'missions';

interface BossTaskTemplate {
  id: string;
  kind: BossTaskKind;
  label: string;
  target: number;
  unit: string;
}

interface BossDefinition {
  id: string;
  rank: HunterRank;
  name: string;
  epithet: string;
  minLevel: number;
  minStats: Partial<Record<StatKey, number>>;
  tasks: readonly BossTaskTemplate[];
  rewardXp: number;
  rewardGold: number;
  rewardTitle: string;
  rewardStatAll: number;
}

export const SHOP_CATALOG: readonly ShopCatalogItem[] = [
  {
    id: 'wpn-hunter-dagger',
    name: 'Daga del Cazador',
    category: 'weapon',
    rarity: 'common',
    description: 'Otorga +5 XP planos en cada misión o sesión.',
    quantity: 1,
    requiredRank: 'E',
    priceGold: 50,
    bonus: { type: 'flatXp', value: 5 },
  },
  {
    id: 'arm-leather-vest',
    name: 'Coraza de Cuero',
    category: 'armor',
    rarity: 'common',
    description: 'Aumenta +10% las monedas obtenidas.',
    quantity: 1,
    requiredRank: 'E',
    priceGold: 60,
    bonus: { type: 'goldPercent', value: 0.1 },
  },
  {
    id: 'con-hp-potion',
    name: 'Poción de Salud',
    category: 'consumable',
    rarity: 'common',
    description: 'Restaura 80 HP de inmediato.',
    quantity: 1,
    requiredRank: 'E',
    priceGold: 25,
    healHp: 80,
  },
  {
    id: 'con-mp-potion',
    name: 'Poción de Maná',
    category: 'consumable',
    rarity: 'common',
    description: 'Restaura 25 MP de inmediato.',
    quantity: 1,
    requiredRank: 'E',
    priceGold: 25,
    healMp: 25,
  },
  {
    id: 'acc-mana-orb',
    name: 'Orbe de Maná',
    category: 'accessory',
    rarity: 'uncommon',
    description: 'Eleva +5 el techo máximo de INT.',
    quantity: 1,
    requiredRank: 'D',
    priceGold: 120,
    bonus: { type: 'statCap', stat: 'INT', value: 5 },
  },
  {
    id: 'wpn-shadow-blade',
    name: 'Espada de Sombra',
    category: 'weapon',
    rarity: 'rare',
    description: 'Aumenta +12% la XP obtenida en toda actividad.',
    quantity: 1,
    requiredRank: 'C',
    priceGold: 300,
    bonus: { type: 'xpPercent', value: 0.12 },
  },
  {
    id: 'acc-iron-band',
    name: 'Banda de Voluntad de Hierro',
    category: 'accessory',
    rarity: 'rare',
    description: 'Eleva +6 el techo máximo de STR.',
    quantity: 1,
    requiredRank: 'C',
    priceGold: 320,
    bonus: { type: 'statCap', stat: 'STR', value: 6 },
  },
  {
    id: 'arm-knight-plate',
    name: 'Placa del Caballero',
    category: 'armor',
    rarity: 'epic',
    description: 'Aumenta +20% las monedas obtenidas.',
    quantity: 1,
    requiredRank: 'B',
    priceGold: 500,
    bonus: { type: 'goldPercent', value: 0.2 },
  },
  {
    id: 'arm-monarch-cloak',
    name: 'Manto del Monarca',
    category: 'armor',
    rarity: 'epic',
    description: 'Escudo de racha: perdona 1 día perdido por semana.',
    quantity: 1,
    requiredRank: 'A',
    priceGold: 950,
    bonus: { type: 'streakShield', value: 1 },
  },
  {
    id: 'wpn-demon-greatsword',
    name: 'Mandoble del Rey Demonio',
    category: 'weapon',
    rarity: 'legendary',
    description: 'Aumenta +25% la XP de toda actividad.',
    quantity: 1,
    requiredRank: 'S',
    priceGold: 1800,
    bonus: { type: 'xpPercent', value: 0.25 },
  },
] as const;

const BOSS_DEFINITIONS: readonly BossDefinition[] = [
  {
    id: 'boss-goblin',
    rank: 'E',
    name: 'Goblin de Prueba',
    epithet: 'Incluso el cazador más débil debe cruzar la primera puerta.',
    minLevel: 3,
    minStats: { STR: 11 },
    tasks: [
      { id: 'sets-e', kind: 'sets', label: 'Registrar series', target: 4, unit: 'series' },
      { id: 'focus-e', kind: 'focus', label: 'Sesión Pomodoro', target: 15, unit: 'min' },
      { id: 'missions-e', kind: 'missions', label: 'Completar misiones', target: 2, unit: 'misiones' },
    ],
    rewardXp: 80,
    rewardGold: 100,
    rewardTitle: 'Cazagoblins',
    rewardStatAll: 1,
  },
  {
    id: 'boss-golem',
    rank: 'D',
    name: 'Gólem de Piedra',
    epithet: 'Resistencia pura contra fuerza de voluntad.',
    minLevel: 7,
    minStats: { VIT: 15 },
    tasks: [
      { id: 'sets-d', kind: 'sets', label: 'Registrar series', target: 8, unit: 'series' },
      { id: 'focus-d', kind: 'focus', label: 'Sesión Pomodoro', target: 25, unit: 'min' },
      { id: 'missions-d', kind: 'missions', label: 'Completar misiones', target: 4, unit: 'misiones' },
    ],
    rewardXp: 110,
    rewardGold: 180,
    rewardTitle: 'Quebrantagólems',
    rewardStatAll: 1,
  },
  {
    id: 'boss-igris',
    rank: 'C',
    name: 'Igris, Caballero Carmesí',
    epithet: 'La lealtad se gana enfrentando el filo sin retroceder.',
    minLevel: 14,
    minStats: { STR: 18, AGI: 16 },
    tasks: [
      { id: 'sets-c', kind: 'sets', label: 'Registrar series', target: 12, unit: 'series' },
      { id: 'focus-c', kind: 'focus', label: 'Sesión Pomodoro', target: 45, unit: 'min' },
      { id: 'missions-c', kind: 'missions', label: 'Completar misiones', target: 6, unit: 'misiones' },
    ],
    rewardXp: 150,
    rewardGold: 280,
    rewardTitle: 'Comandante Carmesí',
    rewardStatAll: 2,
  },
  {
    id: 'boss-ice-elf',
    rank: 'B',
    name: 'Señor Elfo de Hielo',
    epithet: 'Frío, preciso y sin margen para la distracción.',
    minLevel: 23,
    minStats: { AGI: 22, PER: 18 },
    tasks: [
      { id: 'sets-b', kind: 'sets', label: 'Registrar series', target: 16, unit: 'series' },
      { id: 'focus-b', kind: 'focus', label: 'Sesión Pomodoro', target: 60, unit: 'min' },
      { id: 'missions-b', kind: 'missions', label: 'Completar misiones', target: 8, unit: 'misiones' },
    ],
    rewardXp: 180,
    rewardGold: 420,
    rewardTitle: 'Azote de Escarcha',
    rewardStatAll: 2,
  },
  {
    id: 'boss-beru',
    rank: 'A',
    name: 'Beru, Rey Hormiga',
    epithet: 'Solo quien domina cuerpo y mente puede exigir obediencia.',
    minLevel: 34,
    minStats: { STR: 28, VIT: 28 },
    tasks: [
      { id: 'sets-a', kind: 'sets', label: 'Registrar series', target: 20, unit: 'series' },
      { id: 'focus-a', kind: 'focus', label: 'Sesión Pomodoro', target: 90, unit: 'min' },
      { id: 'missions-a', kind: 'missions', label: 'Completar misiones', target: 10, unit: 'misiones' },
    ],
    rewardXp: 220,
    rewardGold: 650,
    rewardTitle: 'Soberano de Jeju',
    rewardStatAll: 3,
  },
  {
    id: 'boss-architect',
    rank: 'S',
    name: 'El Arquitecto',
    epithet: 'La prueba final antes del trono de las Sombras.',
    minLevel: 46,
    minStats: { STR: 35, VIT: 35, AGI: 35, INT: 35, PER: 35 },
    tasks: [
      { id: 'sets-s', kind: 'sets', label: 'Registrar series', target: 25, unit: 'series' },
      { id: 'focus-s', kind: 'focus', label: 'Sesión Pomodoro', target: 120, unit: 'min' },
      { id: 'missions-s', kind: 'missions', label: 'Completar misiones', target: 12, unit: 'misiones' },
    ],
    rewardXp: 300,
    rewardGold: 1000,
    rewardTitle: 'Monarca de las Sombras',
    rewardStatAll: 4,
  },
] as const;

export function getShopItemById(itemId: string): ShopCatalogItem | undefined {
  return SHOP_CATALOG.find((item) => item.id === itemId);
}

export function getBossDefinitionById(bossId: string): BossDefinition | undefined {
  return BOSS_DEFINITIONS.find((boss) => boss.id === bossId);
}

export function rankAtLeast(current: HunterRank, required: HunterRank): boolean {
  return HUNTER_RANKS.indexOf(current) >= HUNTER_RANKS.indexOf(required);
}

export function computeActiveGearModifiers(
  inventory: readonly InventoryItem[],
): ActiveGearModifiers {
  const mods: ActiveGearModifiers = {
    flatXp: 0,
    xpPercent: 0,
    goldPercent: 0,
    hasStreakShield: false,
    statCapAll: 0,
    statCapPerStat: {},
  };

  for (const item of inventory) {
    if (!item.equipped || !item.bonus) continue;

    switch (item.bonus.type) {
      case 'flatXp':
        mods.flatXp += item.bonus.value;
        break;
      case 'xpPercent':
        mods.xpPercent += item.bonus.value;
        break;
      case 'goldPercent':
        mods.goldPercent += item.bonus.value;
        break;
      case 'streakShield':
        if (item.bonus.value > 0) mods.hasStreakShield = true;
        break;
      case 'statCapAll':
        mods.statCapAll += item.bonus.value;
        break;
      case 'statCap': {
        const prev = mods.statCapPerStat[item.bonus.stat] ?? 0;
        mods.statCapPerStat[item.bonus.stat] = prev + item.bonus.value;
        break;
      }
    }
  }

  return mods;
}

export function applyXpModifiers(baseXp: number, mods: ActiveGearModifiers): number {
  if (!Number.isFinite(baseXp) || baseXp <= 0) return 0;
  return Math.max(0, Math.round((baseXp + mods.flatXp) * (1 + mods.xpPercent)));
}

export function applyGoldModifiers(
  baseGold: number,
  mods: ActiveGearModifiers,
): number {
  if (!Number.isFinite(baseGold) || baseGold <= 0) return 0;
  return Math.max(0, Math.round(baseGold * (1 + mods.goldPercent)));
}

export function canPurchaseItem(
  item: ShopCatalogItem,
  playerGold: number,
  playerRank: HunterRank,
  inventory: readonly InventoryItem[],
): { ok: boolean; reason?: string } {
  if (!rankAtLeast(playerRank, item.requiredRank)) {
    return { ok: false, reason: `Requiere Rango ${item.requiredRank}.` };
  }

  if (playerGold < item.priceGold) {
    return { ok: false, reason: 'Monedas insuficientes.' };
  }

  if (item.category !== 'consumable') {
    const owned = inventory.some((ownedItem) => ownedItem.id === item.id);
    if (owned) {
      return { ok: false, reason: 'Ya posees este equipamiento.' };
    }
  }

  return { ok: true };
}

export function purchaseShopItem(
  item: ShopCatalogItem,
  playerGold: number,
  playerRank: HunterRank,
  inventory: readonly InventoryItem[],
): PurchaseResult {
  const check = canPurchaseItem(item, playerGold, playerRank, inventory);
  if (!check.ok) {
    return {
      ok: false,
      error: check.reason,
      goldAfter: playerGold,
      inventory: [...inventory],
    };
  }

  const nextInventory = inventory.map((entry) => ({ ...entry }));
  const existing = nextInventory.find((entry) => entry.id === item.id);

  if (existing && item.category === 'consumable') {
    existing.quantity += 1;
  } else {
    nextInventory.push({
      id: item.id,
      name: item.name,
      category: item.category,
      rarity: item.rarity,
      description: item.description,
      quantity: 1,
      priceGold: item.priceGold,
      equipped: false,
      bonus: item.bonus,
    });
  }

  return {
    ok: true,
    goldAfter: playerGold - item.priceGold,
    inventory: nextInventory,
  };
}

export function toggleEquipItem(
  inventory: readonly InventoryItem[],
  itemId: string,
): InventoryItem[] {
  const target = inventory.find((entry) => entry.id === itemId);
  if (!target || target.category === 'consumable' || target.category === 'material') {
    return [...inventory];
  }

  const willEquip = !target.equipped;

  return inventory.map((entry) => {
    if (entry.id === itemId) {
      return { ...entry, equipped: willEquip };
    }
    if (willEquip && entry.category === target.category && entry.equipped) {
      return { ...entry, equipped: false };
    }
    return { ...entry };
  });
}

export function useConsumableItem(
  inventory: readonly InventoryItem[],
  itemId: string,
  vitals: { hp: number; maxHp: number; mp: number; maxMp: number },
): UseConsumableResult {
  const target = inventory.find((entry) => entry.id === itemId);
  if (!target || target.category !== 'consumable' || target.quantity <= 0) {
    return {
      ok: false,
      error: 'Consumible no disponible.',
      hp: vitals.hp,
      mp: vitals.mp,
      inventory: [...inventory],
    };
  }

  const catalogItem = getShopItemById(itemId);
  const healHp = catalogItem?.healHp ?? 0;
  const healMp = catalogItem?.healMp ?? 0;

  if (healHp <= 0 && healMp <= 0) {
    return {
      ok: false,
      error: 'Este ítem no tiene efecto restaurador.',
      hp: vitals.hp,
      mp: vitals.mp,
      inventory: [...inventory],
    };
  }

  const nextInventory: InventoryItem[] = [];
  for (const entry of inventory) {
    if (entry.id === itemId) {
      const remaining = entry.quantity - 1;
      if (remaining > 0) {
        nextInventory.push({ ...entry, quantity: remaining });
      }
    } else {
      nextInventory.push({ ...entry });
    }
  }

  return {
    ok: true,
    hp: Math.min(vitals.maxHp, vitals.hp + healHp),
    mp: Math.min(vitals.maxMp, vitals.mp + healMp),
    inventory: nextInventory,
  };
}

export function evaluateBossGates(
  player: Pick<PlayerProfile, 'level' | 'stats' | 'defeatedBossRanks'>,
  activeFight: ActiveBossFight | null,
): BossGate[] {
  const defeatedSet = new Set<HunterRank>(player.defeatedBossRanks);

  return BOSS_DEFINITIONS.map((def) => {
    const requirements = [
      {
        id: `${def.id}-lvl`,
        label: `Nivel ${def.minLevel}+`,
        met: player.level >= def.minLevel,
      },
      ...Object.entries(def.minStats).map(([stat, minVal]) => {
        const key = stat as StatKey;
        const required = minVal ?? 0;
        return {
          id: `${def.id}-${key}`,
          label: `${key} ${required}+`,
          met: player.stats[key] >= required,
        };
      }),
    ];

    const isActive = activeFight?.bossId === def.id;
    const tasks = isActive
      ? activeFight.tasks.map((task) => ({ ...task }))
      : def.tasks.map((task) => ({
          id: task.id,
          label: task.label,
          target: task.target,
          progress: 0,
          unit: task.unit,
        }));

    return {
      id: def.id,
      rank: def.rank,
      name: def.name,
      epithet: def.epithet,
      requirements,
      tasks,
      rewardXp: def.rewardXp,
      rewardGold: def.rewardGold,
      rewardTitle: def.rewardTitle,
      rewardStatAll: def.rewardStatAll,
      defeated: defeatedSet.has(def.rank),
    };
  });
}

export function canChallengeBoss(
  boss: BossGate,
  player: Pick<PlayerProfile, 'defeatedBossRanks'>,
): boolean {
  if (boss.defeated) return false;

  const bossIdx = HUNTER_RANKS.indexOf(boss.rank);
  for (let i = 0; i < bossIdx; i += 1) {
    const prevRank = HUNTER_RANKS[i];
    if (prevRank && !player.defeatedBossRanks.includes(prevRank)) {
      return false;
    }
  }

  return boss.requirements.every((req) => req.met);
}

export function createBossFight(
  bossId: string,
  startedAtIso: string,
): ActiveBossFight | null {
  const def = getBossDefinitionById(bossId);
  if (!def) return null;

  return {
    bossId: def.id,
    startedAt: startedAtIso,
    tasks: def.tasks.map((task) => ({
      id: task.id,
      label: task.label,
      target: task.target,
      progress: 0,
      unit: task.unit,
    })),
  };
}

export function advanceBossFightTask(
  fight: ActiveBossFight,
  kind: BossTaskKind,
  amount: number,
): ActiveBossFight {
  if (!Number.isFinite(amount) || amount <= 0) return fight;
  const def = getBossDefinitionById(fight.bossId);
  if (!def) return fight;

  const templateMap = new Map<string, BossTaskKind>();
  for (const template of def.tasks) {
    templateMap.set(template.id, template.kind);
  }

  return {
    ...fight,
    tasks: fight.tasks.map((task) => {
      if (templateMap.get(task.id) !== kind) return task;
      return {
        ...task,
        progress: Math.min(task.target, task.progress + Math.floor(amount)),
      };
    }),
  };
}

export function isBossFightReadyToComplete(fight: ActiveBossFight): boolean {
  if (fight.tasks.length === 0) return false;
  return fight.tasks.every((task) => task.progress >= task.target);
}

export function revertBossFightTask(
  fight: ActiveBossFight,
  kind: BossTaskKind,
  amount: number,
): ActiveBossFight {
  if (!Number.isFinite(amount) || amount <= 0) return fight;
  const def = getBossDefinitionById(fight.bossId);
  if (!def) return fight;

  const templateMap = new Map<string, BossTaskKind>();
  for (const template of def.tasks) {
    templateMap.set(template.id, template.kind);
  }

  const delta = Math.floor(amount);
  return {
    ...fight,
    tasks: fight.tasks.map((task) => {
      if (templateMap.get(task.id) !== kind) return task;
      return {
        ...task,
        progress: Math.max(0, task.progress - delta),
      };
    }),
  };
}
