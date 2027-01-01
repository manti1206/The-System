import { generateDailyMissions } from './missions';
import type {
  ActiveBossFight,
  BiometricsProfile,
  DailyDayType,
  EquipmentProfile,
  FitnessLevel,
  FocusSession,
  HunterRank,
  InjuryArea,
  InventoryItem,
  PenaltyState,
  PlayerProfile,
  PlayerRole,
  Quest,
  SystemSettings,
  ThemeId,
  WeekdayIndex,
  WeightEntry,
  WorkoutSession,
} from './types';
import {
  HUNTER_RANKS,
  calculateDerivedVitals,
  getEffectiveRank,
} from './xp';

export const STORAGE_KEY = 'the_system_state_v1';
export const PRE_UPDATE_BACKUP_KEY = 'the_system_pre_update_backup_v1';
export const CURRENT_SCHEMA_VERSION = 1;

export interface SystemState {
  schemaVersion: number;
  updatedAt: string;
  player: PlayerProfile;
  settings: SystemSettings;
  quests: Quest[];
  dailyQuestDate: string;
  dailyDayType: DailyDayType;
  dailyQuestVariant: number;
  voluntaryRestDates: string[];
  penalty: PenaltyState;
  streakShieldUsedWeek: string | null;
  workouts: WorkoutSession[];
  weightLog: WeightEntry[];
  focusSessions: FocusSession[];
  inventory: InventoryItem[];
  activeBossFight: ActiveBossFight | null;
  questsCleared: number;
  totalFocusMinutes: number;
}

export interface BackupEnvelope {
  app: 'The System';
  schemaVersion: number;
  exportedAt: string;
  data: SystemState;
}

export type ParseBackupResult =
  | { ok: true; state: SystemState }
  | { ok: false; error: string };

const EQUIPMENT_PROFILES = new Set<EquipmentProfile>([
  'bodyweight',
  'minimal',
  'dumbbells',
  'barbell',
  'cables',
  'machines',
  'full_gym',
]);

const PLAYER_ROLES = new Set<PlayerRole>(['general', 'student']);
const RANK_SET = new Set<HunterRank>(HUNTER_RANKS);
const INJURY_AREAS = new Set<InjuryArea>([
  'rodillas',
  'espalda_baja',
  'hombros',
  'impacto',
]);
const FITNESS_LEVELS = new Set<FitnessLevel>([
  'beginner',
  'intermediate',
  'advanced',
]);
const THEME_IDS = new Set<ThemeId>([
  'cian',
  'violeta',
  'rojo',
  'dorado',
  'esmeralda',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function toNonNegativeInt(value: unknown, fallback: number): number {
  if (!isFiniteNumber(value)) return fallback;
  return Math.max(0, Math.floor(value));
}

export function getTodayIsoDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getIsoWeekKey(dateIso: string): string {
  const parsed = new Date(`${dateIso}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return dateIso;
  const day = parsed.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  parsed.setUTCDate(parsed.getUTCDate() + diff);
  const year = parsed.getUTCFullYear();
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const d = String(parsed.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${d}`;
}

export function createInitialSystemState(
  todayIso: string = getTodayIsoDate(),
): SystemState {
  const initialStats = { STR: 10, VIT: 10, AGI: 10, INT: 10, PER: 10 };
  const vitals = calculateDerivedVitals(1, initialStats.VIT, initialStats.INT);
  const dailyPlan = generateDailyMissions({
    dateIso: todayIso,
    level: 1,
    equipmentProfile: 'bodyweight',
    role: 'general',
  });

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    updatedAt: `${todayIso}T00:00:00.000Z`,
    player: {
      name: 'Cazador',
      role: 'general',
      level: 1,
      xp: 0,
      totalXp: 0,
      gold: 60,
      rank: 'E',
      stats: initialStats,
      statPoints: 0,
      hp: vitals.maxHp,
      maxHp: vitals.maxHp,
      mp: vitals.maxMp,
      maxMp: vitals.maxMp,
      activeTitle: null,
      unlockedTitles: [],
      equipmentProfile: 'bodyweight',
      defeatedBossRanks: [],
      streak: 0,
      longestStreak: 0,
      xpEarnedDate: todayIso,
      xpEarnedToday: 0,
      biometrics: {
        sex: 'male',
        age: 25,
        heightCm: 175,
        weightKg: 72,
        activityFactor: 1.55,
        goal: 'recomp',
      },
      injuries: [],
      fitnessLevel: 'beginner',
      onboardingCompleted: false,
      goalTargetDate: undefined,
    },
    settings: {
      penaltiesEnabled: false,
      restTimerSeconds: 90,
      hapticsEnabled: true,
      themeId: 'cian',
      trainingDays: undefined,
      dailyReminderEnabled: false,
      dailyReminderHour: 20,
      dailyReminderMinute: 0,
    },
    quests: dailyPlan.quests,
    dailyQuestDate: todayIso,
    dailyDayType: dailyPlan.dayType,
    dailyQuestVariant: 0,
    voluntaryRestDates: [],
    penalty: {
      active: false,
      tasksCompleted: 0,
      tasksRequired: 3,
      reason: null,
      activatedDate: null,
    },
    streakShieldUsedWeek: null,
    workouts: [],
    weightLog: [],
    focusSessions: [],
    inventory: [
      {
        id: 'con-hp-potion',
        name: 'Poción de Salud',
        category: 'consumable',
        rarity: 'common',
        description: 'Restaura 80 HP de inmediato.',
        quantity: 2,
        priceGold: 25,
      },
    ],
    activeBossFight: null,
    questsCleared: 0,
    totalFocusMinutes: 0,
  };
}

export function serializeSystemBackup(state: SystemState): string {
  const envelope: BackupEnvelope = {
    app: 'The System',
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: state,
  };
  return JSON.stringify(envelope, null, 2);
}

function validateBiometrics(raw: unknown): BiometricsProfile | undefined {
  if (!isRecord(raw)) return undefined;
  if (raw.sex !== 'male' && raw.sex !== 'female') return undefined;
  if (
    !isFiniteNumber(raw.age) ||
    !isFiniteNumber(raw.heightCm) ||
    !isFiniteNumber(raw.weightKg) ||
    !isFiniteNumber(raw.activityFactor)
  ) {
    return undefined;
  }

  const goal = raw.goal;
  if (
    goal !== 'cut' &&
    goal !== 'recomp' &&
    goal !== 'lean_build' &&
    goal !== 'strength' &&
    goal !== 'endurance'
  ) {
    return undefined;
  }

  return {
    sex: raw.sex,
    age: raw.age,
    heightCm: raw.heightCm,
    weightKg: raw.weightKg,
    targetWeightKg:
      isFiniteNumber(raw.targetWeightKg) && raw.targetWeightKg > 0
        ? raw.targetWeightKg
        : undefined,
    waistCm: isFiniteNumber(raw.waistCm) ? raw.waistCm : undefined,
    activityFactor: raw.activityFactor,
    goal,
  };
}

function normalizeTrainingDays(raw: unknown): WeekdayIndex[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const unique = new Set<WeekdayIndex>();
  for (const item of raw) {
    if (
      typeof item === 'number' &&
      Number.isInteger(item) &&
      item >= 0 &&
      item <= 6
    ) {
      unique.add(item as WeekdayIndex);
    }
  }
  if (unique.size === 0) return undefined;
  return Array.from(unique).sort((a, b) => a - b);
}

function normalizeIsoDateList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const unique = new Set<string>();
  for (const item of raw) {
    if (typeof item === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item)) {
      unique.add(item);
    }
  }
  return Array.from(unique).sort();
}

function normalizeInjuries(raw: unknown): InjuryArea[] {
  if (!Array.isArray(raw)) return [];
  const unique = new Set<InjuryArea>();
  for (const item of raw) {
    if (typeof item === 'string' && INJURY_AREAS.has(item as InjuryArea)) {
      unique.add(item as InjuryArea);
    }
  }
  return Array.from(unique);
}

function normalizeFitnessLevel(raw: unknown): FitnessLevel {
  if (typeof raw === 'string' && FITNESS_LEVELS.has(raw as FitnessLevel)) {
    return raw as FitnessLevel;
  }
  return 'beginner';
}

export function parseAndValidateSystemBackup(
  rawJson: string,
): ParseBackupResult {
  if (typeof rawJson !== 'string' || rawJson.trim().length === 0) {
    return { ok: false, error: 'El respaldo JSON está vacío.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'El JSON está corrupto o mal formado.' };
  }

  if (!isRecord(parsed)) {
    return { ok: false, error: 'El respaldo debe ser un objeto JSON válido.' };
  }

  // Accept either wrapped BackupEnvelope ({ data, schemaVersion }) or raw SystemState.
  const isEnvelope = 'data' in parsed;
  const schemaVersion = isEnvelope ? parsed.schemaVersion : parsed.schemaVersion;
  const candidate = isEnvelope ? parsed.data : parsed;

  if (!isFiniteNumber(schemaVersion) || schemaVersion < 1) {
    return { ok: false, error: 'Falta o es inválida la versión de esquema.' };
  }

  if (schemaVersion > CURRENT_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Versión de respaldo incompatible (v${schemaVersion}). Actualiza la app.`,
    };
  }

  if (!isRecord(candidate)) {
    return { ok: false, error: 'El respaldo no contiene datos de estado.' };
  }

  if (!isRecord(candidate.player)) {
    return { ok: false, error: 'Falta el perfil del jugador en el respaldo.' };
  }

  const rawPlayer = candidate.player;
  if (!isRecord(rawPlayer.stats)) {
    return { ok: false, error: 'Faltan las estadísticas del jugador.' };
  }

  const rawStats = rawPlayer.stats;
  if (
    !isFiniteNumber(rawStats.STR) ||
    !isFiniteNumber(rawStats.VIT) ||
    !isFiniteNumber(rawStats.AGI) ||
    !isFiniteNumber(rawStats.INT) ||
    !isFiniteNumber(rawStats.PER)
  ) {
    return {
      ok: false,
      error: 'Las estadísticas STR/VIT/AGI/INT/PER están incompletas.',
    };
  }

  if (
    !Array.isArray(candidate.quests) ||
    !Array.isArray(candidate.workouts) ||
    !Array.isArray(candidate.weightLog) ||
    !Array.isArray(candidate.focusSessions) ||
    !Array.isArray(candidate.inventory)
  ) {
    return {
      ok: false,
      error: 'El respaldo tiene listas incompletas o inválidas.',
    };
  }

  const fallback = createInitialSystemState();
  const level = Math.max(1, toNonNegativeInt(rawPlayer.level, 1));
  const stats = {
    STR: Math.max(1, Math.floor(rawStats.STR)),
    VIT: Math.max(1, Math.floor(rawStats.VIT)),
    AGI: Math.max(1, Math.floor(rawStats.AGI)),
    INT: Math.max(1, Math.floor(rawStats.INT)),
    PER: Math.max(1, Math.floor(rawStats.PER)),
  };

  const defeatedBossRanks: HunterRank[] = Array.isArray(rawPlayer.defeatedBossRanks)
    ? rawPlayer.defeatedBossRanks.filter(
        (r): r is HunterRank => typeof r === 'string' && RANK_SET.has(r as HunterRank),
      )
    : [];

  const vitals = calculateDerivedVitals(level, stats.VIT, stats.INT);
  const rank = getEffectiveRank(level, defeatedBossRanks);

  const equipmentProfile: EquipmentProfile =
    typeof rawPlayer.equipmentProfile === 'string' &&
    EQUIPMENT_PROFILES.has(rawPlayer.equipmentProfile as EquipmentProfile)
      ? (rawPlayer.equipmentProfile as EquipmentProfile)
      : fallback.player.equipmentProfile;

  const role: PlayerRole =
    typeof rawPlayer.role === 'string' && PLAYER_ROLES.has(rawPlayer.role as PlayerRole)
      ? (rawPlayer.role as PlayerRole)
      : fallback.player.role;

  const rawSettings = isRecord(candidate.settings) ? candidate.settings : {};
  const rawPenalty = isRecord(candidate.penalty) ? candidate.penalty : {};

  const dailyDayType: DailyDayType =
    candidate.dailyDayType === 'rest' ||
    candidate.dailyDayType === 'light' ||
    candidate.dailyDayType === 'training'
      ? candidate.dailyDayType
      : fallback.dailyDayType;

  const normalized: SystemState = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    updatedAt:
      typeof candidate.updatedAt === 'string'
        ? candidate.updatedAt
        : new Date().toISOString(),
    player: {
      name:
        typeof rawPlayer.name === 'string' && rawPlayer.name.trim().length > 0
          ? rawPlayer.name.trim()
          : 'Cazador',
      role,
      level,
      xp: toNonNegativeInt(rawPlayer.xp, 0),
      totalXp: toNonNegativeInt(rawPlayer.totalXp, 0),
      gold: toNonNegativeInt(rawPlayer.gold, 0),
      rank,
      stats,
      statPoints: toNonNegativeInt(rawPlayer.statPoints, 0),
      hp: Math.min(vitals.maxHp, toNonNegativeInt(rawPlayer.hp, vitals.maxHp)),
      maxHp: vitals.maxHp,
      mp: Math.min(vitals.maxMp, toNonNegativeInt(rawPlayer.mp, vitals.maxMp)),
      maxMp: vitals.maxMp,
      activeTitle:
        typeof rawPlayer.activeTitle === 'string' ? rawPlayer.activeTitle : null,
      unlockedTitles: Array.isArray(rawPlayer.unlockedTitles)
        ? rawPlayer.unlockedTitles.filter((t): t is string => typeof t === 'string')
        : [],
      equipmentProfile,
      defeatedBossRanks,
      streak: toNonNegativeInt(rawPlayer.streak, 0),
      longestStreak: toNonNegativeInt(rawPlayer.longestStreak, 0),
      xpEarnedDate:
        typeof rawPlayer.xpEarnedDate === 'string' ? rawPlayer.xpEarnedDate : null,
      xpEarnedToday: toNonNegativeInt(rawPlayer.xpEarnedToday, 0),
      biometrics: validateBiometrics(rawPlayer.biometrics) ?? fallback.player.biometrics,
      injuries: normalizeInjuries(rawPlayer.injuries),
      fitnessLevel: normalizeFitnessLevel(rawPlayer.fitnessLevel),
      onboardingCompleted:
        typeof rawPlayer.onboardingCompleted === 'boolean'
          ? rawPlayer.onboardingCompleted
          : toNonNegativeInt(rawPlayer.totalXp, 0) > 0 ||
            (candidate.workouts as unknown[]).length > 0 ||
            toNonNegativeInt(candidate.questsCleared, 0) > 0,
      goalTargetDate:
        typeof rawPlayer.goalTargetDate === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(rawPlayer.goalTargetDate)
          ? rawPlayer.goalTargetDate
          : undefined,
    },
    settings: {
      penaltiesEnabled:
        typeof rawSettings.penaltiesEnabled === 'boolean'
          ? rawSettings.penaltiesEnabled
          : false,
      restTimerSeconds:
        isFiniteNumber(rawSettings.restTimerSeconds) &&
        rawSettings.restTimerSeconds >= 15
          ? Math.floor(rawSettings.restTimerSeconds)
          : 90,
      hapticsEnabled:
        typeof rawSettings.hapticsEnabled === 'boolean'
          ? rawSettings.hapticsEnabled
          : true,
      themeId:
        typeof rawSettings.themeId === 'string' &&
        THEME_IDS.has(rawSettings.themeId as ThemeId)
          ? (rawSettings.themeId as ThemeId)
          : 'cian',
      trainingDays: normalizeTrainingDays(rawSettings.trainingDays),
      dailyReminderEnabled:
        typeof rawSettings.dailyReminderEnabled === 'boolean'
          ? rawSettings.dailyReminderEnabled
          : false,
      dailyReminderHour:
        isFiniteNumber(rawSettings.dailyReminderHour)
          ? Math.min(23, Math.max(0, Math.floor(rawSettings.dailyReminderHour)))
          : 20,
      dailyReminderMinute:
        isFiniteNumber(rawSettings.dailyReminderMinute)
          ? Math.min(59, Math.max(0, Math.floor(rawSettings.dailyReminderMinute)))
          : 0,
    },
    quests: candidate.quests as Quest[],
    dailyQuestDate:
      typeof candidate.dailyQuestDate === 'string'
        ? candidate.dailyQuestDate
        : fallback.dailyQuestDate,
    dailyDayType,
    dailyQuestVariant: toNonNegativeInt(candidate.dailyQuestVariant, 0) % 3,
    voluntaryRestDates: normalizeIsoDateList(candidate.voluntaryRestDates),
    penalty: {
      active: Boolean(rawPenalty.active),
      tasksCompleted: toNonNegativeInt(rawPenalty.tasksCompleted, 0),
      tasksRequired: Math.max(1, toNonNegativeInt(rawPenalty.tasksRequired, 3)),
      reason: typeof rawPenalty.reason === 'string' ? rawPenalty.reason : null,
      activatedDate:
        typeof rawPenalty.activatedDate === 'string'
          ? rawPenalty.activatedDate
          : null,
    },
    streakShieldUsedWeek:
      typeof candidate.streakShieldUsedWeek === 'string'
        ? candidate.streakShieldUsedWeek
        : null,
    workouts: candidate.workouts as WorkoutSession[],
    weightLog: candidate.weightLog as WeightEntry[],
    focusSessions: candidate.focusSessions as FocusSession[],
    inventory: candidate.inventory as InventoryItem[],
    activeBossFight: isRecord(candidate.activeBossFight)
      ? (candidate.activeBossFight as unknown as ActiveBossFight)
      : null,
    questsCleared: toNonNegativeInt(candidate.questsCleared, 0),
    totalFocusMinutes: toNonNegativeInt(candidate.totalFocusMinutes, 0),
  };

  return { ok: true, state: normalized };
}
