export type HunterRank = 'E' | 'D' | 'C' | 'B' | 'A' | 'S';

export type StatKey = 'STR' | 'VIT' | 'AGI' | 'INT' | 'PER';

export type PlayerStats = Record<StatKey, number>;

export type QuestDifficulty = HunterRank;
export type QuestPriority = 'low' | 'medium' | 'high';
export type QuestStatus = 'active' | 'completed' | 'failed';

export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
export type ItemCategory =
  | 'weapon'
  | 'armor'
  | 'accessory'
  | 'consumable'
  | 'material';

export type EquipmentProfile =
  | 'bodyweight'
  | 'minimal'
  | 'dumbbells'
  | 'barbell'
  | 'cables'
  | 'machines'
  | 'full_gym';

export type TrainingGoal =
  | 'cut'
  | 'recomp'
  | 'lean_build'
  | 'strength'
  | 'endurance';

export type PlayerRole = 'general' | 'student';
export type BiologicalSex = 'male' | 'female';
export type InjuryArea = 'rodillas' | 'espalda_baja' | 'hombros' | 'impacto';
export type FitnessLevel = 'beginner' | 'intermediate' | 'advanced';

export type GearBonus =
  | { type: 'flatXp'; value: number }
  | { type: 'xpPercent'; value: number }
  | { type: 'goldPercent'; value: number }
  | { type: 'streakShield'; value: number }
  | { type: 'statCap'; stat: StatKey; value: number }
  | { type: 'statCapAll'; value: number };

export interface InventoryItem {
  id: string;
  name: string;
  category: ItemCategory;
  rarity: ItemRarity;
  description: string;
  quantity: number;
  priceGold?: number;
  equipped?: boolean;
  bonus?: GearBonus;
}

export interface QuestGrantedReward {
  xp: number;
  gold: number;
  statPoints: number;
  statRewards?: Partial<PlayerStats>;
  bumpedStreak?: boolean;
  advancedBoss?: boolean;
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  difficulty: QuestDifficulty;
  priority: QuestPriority;
  status: QuestStatus;
  progress: number;
  targetCount?: number;
  unitLabel?: string;
  expReward: number;
  goldReward: number;
  statPointsReward: number;
  statRewards?: Partial<PlayerStats>;
  isDaily?: boolean;
  isCustom?: boolean;
  createdAt: string;
  completedAt?: string;
  grantedReward?: QuestGrantedReward;
}

export interface WorkoutSet {
  weightKg: number;
  reps: number;
  rir?: number;
  completed: boolean;
}

export interface ExerciseLog {
  exerciseId: string;
  name: string;
  equipment: EquipmentProfile;
  targetRepRange: string;
  sets: WorkoutSet[];
  isDeload?: boolean;
}

export interface WorkoutSession {
  id: string;
  date: string;
  title: string;
  exercises: ExerciseLog[];
  isDeload: boolean;
  isBossGate: boolean;
  notes?: string;
}

export interface BiometricsProfile {
  sex: BiologicalSex;
  age: number;
  heightCm: number;
  weightKg: number;
  targetWeightKg?: number;
  waistCm?: number;
  activityFactor: number;
  goal: TrainingGoal;
}

export interface FocusSession {
  id: string;
  date: string;
  durationMinutes: number;
  xpEarned: number;
  goldEarned: number;
}

export interface BossGateRequirement {
  id: string;
  label: string;
  met: boolean;
}

export interface BossGateTask {
  id: string;
  label: string;
  target: number;
  progress: number;
  unit: string;
}

export interface BossGate {
  id: string;
  rank: HunterRank;
  name: string;
  epithet: string;
  requirements: BossGateRequirement[];
  tasks: BossGateTask[];
  rewardXp: number;
  rewardGold: number;
  rewardTitle: string;
  rewardStatAll: number;
  defeated: boolean;
}

export interface PlayerProfile {
  name: string;
  role: PlayerRole;
  level: number;
  xp: number;
  totalXp: number;
  gold: number;
  rank: HunterRank;
  stats: PlayerStats;
  statPoints: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  activeTitle: string | null;
  unlockedTitles: string[];
  equipmentProfile: EquipmentProfile;
  defeatedBossRanks: HunterRank[];
  streak: number;
  longestStreak: number;
  xpEarnedDate: string | null;
  xpEarnedToday: number;
  biometrics?: BiometricsProfile;
  injuries?: InjuryArea[];
  fitnessLevel?: FitnessLevel;
  onboardingCompleted?: boolean;
  goalTargetDate?: string;
}

export type DailyDayType = 'training' | 'light' | 'rest';

export interface WeightEntry {
  date: string;
  weightKg: number;
}

export type WeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type ThemeId = 'cian' | 'violeta' | 'rojo' | 'dorado' | 'esmeralda';

export interface SystemSettings {
  penaltiesEnabled: boolean;
  restTimerSeconds: number;
  hapticsEnabled: boolean;
  themeId: ThemeId;
  trainingDays?: WeekdayIndex[];
  dailyReminderEnabled?: boolean;
  dailyReminderHour?: number;
  dailyReminderMinute?: number;
}

export interface PenaltyState {
  active: boolean;
  tasksCompleted: number;
  tasksRequired: number;
  reason: string | null;
  activatedDate: string | null;
}

export interface ActiveBossFight {
  bossId: string;
  startedAt: string;
  tasks: BossGateTask[];
}
