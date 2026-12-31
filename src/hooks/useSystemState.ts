import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  STORAGE_KEY,
  addDaysIso,
  advanceBossFightTask,
  applyDailyXpCap,
  applyGoldModifiers,
  applyXpGain,
  applyXpModifiers,
  calculateDerivedVitals,
  canChallengeBoss,
  computeActiveGearModifiers,
  createBossFight,
  createCustomHabitQuest,
  createInitialSystemState,
  deleteCalendarEntry,
  detectCelebrationEvents,
  editFocusSessionEntry,
  editWeightEntry,
  editWorkoutSetEntry,
  evaluateBossGates,
  evaluateMissedDayPenalty,
  generateDailyMissions,
  getBossDefinitionById,
  getDailyDayType,
  getEffectiveRank,
  getExerciseById,
  getIsoWeekKey,
  getShopItemById,
  getTodayIsoDate,
  isBossFightReadyToComplete,
  moveEntryToDate,
  parseAndValidateSystemBackup,
  purchaseShopItem,
  revertBossFightTask,
  revertXpGain,
  serializeSystemBackup,
  toggleEquipItem,
  useConsumableItem,
  type BiometricsProfile,
  type CalendarEntryRef,
  type CelebrationEvent,
  type EditWorkoutSetInput,
  type EquipmentProfile,
  type InjuryArea,
  type OnboardingInput,
  type PlayerRole,
  type QuestDifficulty,
  type QuestPriority,
  type StatKey,
  type SystemSettings,
  type SystemState,
  type WeekdayIndex,
} from '../lib';

export interface ActionResult {
  ok: boolean;
  message: string;
}

export interface AddHabitParams {
  title: string;
  description?: string;
  difficulty: QuestDifficulty;
  priority: QuestPriority;
  stat?: StatKey;
}

export interface LogWorkoutSetParams {
  exerciseId: string;
  weightKg: number;
  reps: number;
  rir?: number;
  isDeload?: boolean;
}

function getLastCompletedDailyDate(state: SystemState): string | null {
  let latest: string | null = null;
  for (const q of state.quests) {
    if (q.isDaily && q.status === 'completed') {
      const dateStr = q.completedAt?.slice(0, 10) ?? q.createdAt;
      if (!latest || dateStr > latest) {
        latest = dateStr;
      }
    }
  }
  return latest;
}

function applyDailyRollover(state: SystemState, todayIso: string): SystemState {
  let next = state;

  if (next.player.xpEarnedDate !== todayIso) {
    next = {
      ...next,
      player: {
        ...next.player,
        xpEarnedDate: todayIso,
        xpEarnedToday: 0,
      },
    };
  }

  if (next.dailyQuestDate === todayIso) {
    return next;
  }

  const weekKey = getIsoWeekKey(todayIso);
  const lastCompleted = getLastCompletedDailyDate(next);
  const hadDailyCompletedOnPrevDate = next.quests.some(
    (q) => q.isDaily && q.status === 'completed' && q.createdAt === next.dailyQuestDate,
  );
  const referenceDate =
    hadDailyCompletedOnPrevDate ? next.dailyQuestDate : lastCompleted;

  const mods = computeActiveGearModifiers(next.inventory);
  const shieldUsedThisWeek = next.streakShieldUsedWeek === weekKey;

  const penaltyEval = evaluateMissedDayPenalty({
    lastCompletedDate: referenceDate,
    todayIso,
    penaltiesEnabled: next.settings.penaltiesEnabled,
    currentXp: next.player.xp,
    currentGold: next.player.gold,
    hasStreakShield: mods.hasStreakShield,
    streakShieldUsedThisWeek: shieldUsedThisWeek,
    trainingDays: next.settings.trainingDays,
    voluntaryRestDates: next.voluntaryRestDates,
  });

  let updatedPlayer = { ...next.player };
  let updatedPenalty = next.penalty;
  let updatedShieldWeek = next.streakShieldUsedWeek;

  if (penaltyEval.usedStreakShield) {
    updatedShieldWeek = weekKey;
  } else if (penaltyEval.triggered) {
    updatedPlayer = {
      ...updatedPlayer,
      xp: Math.max(0, updatedPlayer.xp - penaltyEval.xpLost),
      gold: Math.max(0, updatedPlayer.gold - penaltyEval.goldLost),
      streak: 0,
    };
    updatedPenalty = {
      active: true,
      tasksCompleted: 0,
      tasksRequired: penaltyEval.penaltyTasksRequired,
      reason: penaltyEval.reason,
      activatedDate: todayIso,
    };
  }

  const customQuests = next.quests.filter((q) => !q.isDaily);
  const dailyPlan = generateDailyMissions({
    dateIso: todayIso,
    level: updatedPlayer.level,
    equipmentProfile: updatedPlayer.equipmentProfile,
    role: updatedPlayer.role,
    variant: 0,
    trainingDays: next.settings.trainingDays,
    voluntaryRestDates: next.voluntaryRestDates,
  });

  return {
    ...next,
    updatedAt: new Date().toISOString(),
    player: updatedPlayer,
    quests: [...dailyPlan.quests, ...customQuests],
    dailyQuestDate: todayIso,
    dailyDayType: dailyPlan.dayType,
    dailyQuestVariant: 0,
    penalty: updatedPenalty,
    streakShieldUsedWeek: updatedShieldWeek,
  };
}

function awardXpAndGold(
  state: SystemState,
  baseXp: number,
  baseGold: number,
  todayIso: string,
  statBoosts?: Partial<Record<StatKey, number>>,
  bonusStatPoints: number = 0,
  bypassDailyCap: boolean = false,
): { state: SystemState; grantedXp: number; grantedGold: number; leveledUp: boolean } {
  const mods = computeActiveGearModifiers(state.inventory);
  const boostedXp = applyXpModifiers(baseXp, mods);
  const boostedGold = applyGoldModifiers(baseGold, mods);

  const earnedToday =
    state.player.xpEarnedDate === todayIso ? state.player.xpEarnedToday : 0;

  const capResult = bypassDailyCap
    ? {
        grantedXp: boostedXp,
        nextXpEarnedToday: earnedToday,
        capped: false,
      }
    : applyDailyXpCap(boostedXp, earnedToday);

  const xpResult = applyXpGain(
    {
      level: state.player.level,
      xp: state.player.xp,
      totalXp: state.player.totalXp,
      statPoints: state.player.statPoints + bonusStatPoints,
      defeatedBossRanks: state.player.defeatedBossRanks,
    },
    capResult.grantedXp,
  );

  const nextStats = { ...state.player.stats };
  if (statBoosts) {
    for (const key of ['STR', 'VIT', 'AGI', 'INT', 'PER'] as const) {
      const delta = statBoosts[key];
      if (delta && delta > 0) {
        nextStats[key] += delta;
      }
    }
  }

  const vitals = calculateDerivedVitals(
    xpResult.level,
    nextStats.VIT,
    nextStats.INT,
  );
  const leveledUp = xpResult.levelsGained > 0;

  return {
    grantedXp: capResult.grantedXp,
    grantedGold: boostedGold,
    leveledUp,
    state: {
      ...state,
      updatedAt: new Date().toISOString(),
      player: {
        ...state.player,
        level: xpResult.level,
        xp: xpResult.xp,
        totalXp: xpResult.totalXp,
        gold: state.player.gold + boostedGold,
        rank: xpResult.rankAfter,
        stats: nextStats,
        statPoints: xpResult.statPoints,
        maxHp: vitals.maxHp,
        hp: leveledUp ? vitals.maxHp : Math.min(vitals.maxHp, state.player.hp),
        maxMp: vitals.maxMp,
        mp: leveledUp ? vitals.maxMp : Math.min(vitals.maxMp, state.player.mp),
        xpEarnedDate: todayIso,
        xpEarnedToday: capResult.nextXpEarnedToday,
      },
    },
  };
}

export function useSystemState() {
  const [state, setState] = useState<SystemState>(() =>
    createInitialSystemState(getTodayIsoDate()),
  );
  const [hydrated, setHydrated] = useState(false);
  const [persistenceError, setPersistenceError] = useState<string | null>(null);
  const [celebrationQueue, setCelebrationQueue] = useState<CelebrationEvent[]>(
    [],
  );
  const skipNextPersistRef = useRef(false);
  const prevStateForCelebrationsRef = useRef<SystemState | null>(null);
  const suppressCelebrationsRef = useRef(false);

  // Instant offline-first load from AsyncStorage
  useEffect(() => {
    let active = true;

    async function hydrate() {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (!active) return;

        if (raw) {
          const parsed = parseAndValidateSystemBackup(raw);
          if (parsed.ok) {
            const rolled = applyDailyRollover(parsed.state, getTodayIsoDate());
            setState(rolled);
          } else {
            setPersistenceError(parsed.error);
          }
        }
      } catch {
        if (active) {
          setPersistenceError('No se pudo leer el almacenamiento local.');
        }
      } finally {
        if (active) {
          skipNextPersistRef.current = true;
          setHydrated(true);
        }
      }
    }

    void hydrate();

    return () => {
      active = false;
    };
  }, []);

  // Persist changes in the background after initial hydration
  useEffect(() => {
    if (!hydrated) return;
    if (skipNextPersistRef.current) {
      skipNextPersistRef.current = false;
      return;
    }

    void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {
      setPersistenceError('No se pudo guardar el progreso en el dispositivo.');
    });
  }, [state, hydrated]);

  // Detect level-ups, rank-ups, and newly unlocked achievements
  useEffect(() => {
    if (!hydrated) return;

    const prev = prevStateForCelebrationsRef.current;
    prevStateForCelebrationsRef.current = state;

    if (!prev) return;
    if (suppressCelebrationsRef.current) {
      suppressCelebrationsRef.current = false;
      return;
    }

    const newEvents = detectCelebrationEvents(prev, state);
    if (newEvents.length > 0) {
      setCelebrationQueue((q) => [...q, ...newEvents]);
    }
  }, [state, hydrated]);

  const dismissCelebration = useCallback(() => {
    setCelebrationQueue((q) => q.slice(1));
  }, []);

  const completeQuest = useCallback(
    (questId: string): ActionResult => {
      const todayIso = getTodayIsoDate();
      let result: ActionResult = { ok: false, message: 'Misión no encontrada.' };

      setState((prev) => {
        const target = prev.quests.find((q) => q.id === questId);
        if (!target || target.status === 'completed') {
          result = { ok: false, message: 'Esta misión ya fue completada.' };
          return prev;
        }

        const updatedQuests = prev.quests.map((q) =>
          q.id === questId
            ? {
                ...q,
                status: 'completed' as const,
                progress: 100,
                completedAt: new Date().toISOString(),
              }
            : q,
        );

        const dailyCompletedCountBefore = prev.quests.filter(
          (q) => q.isDaily && q.status === 'completed',
        ).length;
        const shouldBumpStreak =
          Boolean(target.isDaily) && dailyCompletedCountBefore === 0;
        const hadActiveBoss = Boolean(prev.activeBossFight);

        const reward = awardXpAndGold(
          {
            ...prev,
            quests: updatedQuests,
            questsCleared: prev.questsCleared + 1,
            activeBossFight: prev.activeBossFight
              ? advanceBossFightTask(prev.activeBossFight, 'missions', 1)
              : null,
          },
          target.expReward,
          target.goldReward,
          todayIso,
          target.statRewards,
          target.statPointsReward,
        );

        const questsWithSnapshot = reward.state.quests.map((q) =>
          q.id === questId
            ? {
                ...q,
                grantedReward: {
                  xp: reward.grantedXp,
                  gold: reward.grantedGold,
                  statPoints: target.statPointsReward,
                  statRewards: target.statRewards,
                  bumpedStreak: shouldBumpStreak,
                  advancedBoss: hadActiveBoss,
                },
              }
            : q,
        );

        const nextStreak = shouldBumpStreak
          ? reward.state.player.streak + 1
          : reward.state.player.streak;
        const nextLongest = Math.max(
          reward.state.player.longestStreak,
          nextStreak,
        );

        result = {
          ok: true,
          message: reward.leveledUp
            ? `¡Subiste de nivel! +${reward.grantedXp} XP · +${reward.grantedGold} monedas`
            : `Misión completada: +${reward.grantedXp} XP · +${reward.grantedGold} monedas`,
        };

        return {
          ...reward.state,
          quests: questsWithSnapshot,
          player: {
            ...reward.state.player,
            streak: nextStreak,
            longestStreak: nextLongest,
          },
        };
      });

      return result;
    },
    [],
  );

  const uncompleteQuest = useCallback((questId: string): ActionResult => {
    const todayIso = getTodayIsoDate();
    let result: ActionResult = {
      ok: false,
      message: 'Esta misión no está completada.',
    };

    setState((prev) => {
      const target = prev.quests.find((q) => q.id === questId);
      if (!target || target.status !== 'completed') {
        return prev;
      }

      const granted = target.grantedReward ?? {
        xp: target.expReward,
        gold: target.goldReward,
        statPoints: target.statPointsReward,
        statRewards: target.statRewards,
        bumpedStreak: false,
        advancedBoss: false,
      };

      const updatedQuests = prev.quests.map((q) =>
        q.id === questId
          ? {
              ...q,
              status: 'active' as const,
              progress: 0,
              completedAt: undefined,
              grantedReward: undefined,
            }
          : q,
      );

      const xpResult = revertXpGain(
        {
          level: prev.player.level,
          xp: prev.player.xp,
          totalXp: prev.player.totalXp,
          statPoints: Math.max(0, prev.player.statPoints - granted.statPoints),
          defeatedBossRanks: prev.player.defeatedBossRanks,
        },
        granted.xp,
      );

      const nextStats = { ...prev.player.stats };
      if (granted.statRewards) {
        for (const key of ['STR', 'VIT', 'AGI', 'INT', 'PER'] as const) {
          const delta = granted.statRewards[key];
          if (delta && delta > 0) {
            nextStats[key] = Math.max(1, nextStats[key] - delta);
          }
        }
      }

      const vitals = calculateDerivedVitals(
        xpResult.level,
        nextStats.VIT,
        nextStats.INT,
      );

      const nextXpEarnedToday =
        prev.player.xpEarnedDate === todayIso
          ? Math.max(0, prev.player.xpEarnedToday - granted.xp)
          : prev.player.xpEarnedToday;

      const dailyCompletedAfter = updatedQuests.filter(
        (q) => q.isDaily && q.status === 'completed',
      ).length;
      const shouldDecrementStreak =
        Boolean(target.isDaily) &&
        dailyCompletedAfter === 0 &&
        prev.player.streak > 0;

      const nextBossFight =
        prev.activeBossFight && granted.advancedBoss
          ? revertBossFightTask(prev.activeBossFight, 'missions', 1)
          : prev.activeBossFight;

      result = {
        ok: true,
        message: `Misión desmarcada (-${granted.xp} XP · -${granted.gold} monedas).`,
      };

      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        quests: updatedQuests,
        questsCleared: Math.max(0, prev.questsCleared - 1),
        activeBossFight: nextBossFight,
        player: {
          ...prev.player,
          level: xpResult.level,
          xp: xpResult.xp,
          totalXp: xpResult.totalXp,
          gold: Math.max(0, prev.player.gold - granted.gold),
          rank: xpResult.rankAfter,
          stats: nextStats,
          statPoints: xpResult.statPoints,
          maxHp: vitals.maxHp,
          hp: Math.min(vitals.maxHp, prev.player.hp),
          maxMp: vitals.maxMp,
          mp: Math.min(vitals.maxMp, prev.player.mp),
          streak: shouldDecrementStreak
            ? Math.max(0, prev.player.streak - 1)
            : prev.player.streak,
          xpEarnedToday: nextXpEarnedToday,
        },
      };
    });

    return result;
  }, []);

  const addCustomHabit = useCallback((params: AddHabitParams): ActionResult => {
    const trimmed = params.title.trim();
    if (!trimmed) {
      return { ok: false, message: 'Escribe un título para el hábito.' };
    }

    const todayIso = getTodayIsoDate();
    const habit = createCustomHabitQuest({
      id: `custom-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      title: trimmed,
      description: params.description,
      difficulty: params.difficulty,
      priority: params.priority,
      stat: params.stat,
      dateIso: todayIso,
    });

    setState((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      quests: [habit, ...prev.quests],
    }));

    return { ok: true, message: 'Hábito añadido.' };
  }, []);

  const deleteQuest = useCallback((questId: string): void => {
    setState((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      quests: prev.quests.filter((q) => q.id !== questId),
    }));
  }, []);

  const completePenaltyTask = useCallback((): ActionResult => {
    let result: ActionResult = { ok: false, message: 'No hay penalización activa.' };

    setState((prev) => {
      if (!prev.penalty.active) return prev;
      const completed = prev.penalty.tasksCompleted + 1;
      const cleared = completed >= prev.penalty.tasksRequired;

      result = {
        ok: true,
        message: cleared
          ? '¡Zona de penalización superada!'
          : `Tarea registrada (${completed}/${prev.penalty.tasksRequired}).`,
      };

      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        penalty: cleared
          ? {
              active: false,
              tasksCompleted: 0,
              tasksRequired: prev.penalty.tasksRequired,
              reason: null,
              activatedDate: null,
            }
          : {
              ...prev.penalty,
              tasksCompleted: completed,
            },
      };
    });

    return result;
  }, []);

  const allocateStatPoint = useCallback((stat: StatKey): ActionResult => {
    let result: ActionResult = {
      ok: false,
      message: 'No tienes puntos de atributo disponibles.',
    };

    setState((prev) => {
      if (prev.player.statPoints <= 0) return prev;
      const nextStats = {
        ...prev.player.stats,
        [stat]: prev.player.stats[stat] + 1,
      };
      const vitals = calculateDerivedVitals(
        prev.player.level,
        nextStats.VIT,
        nextStats.INT,
      );

      result = { ok: true, message: `+1 ${stat} asignado.` };

      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        player: {
          ...prev.player,
          stats: nextStats,
          statPoints: prev.player.statPoints - 1,
          maxHp: vitals.maxHp,
          hp: stat === 'VIT' ? Math.min(vitals.maxHp, prev.player.hp + 5) : prev.player.hp,
          maxMp: vitals.maxMp,
          mp: stat === 'INT' ? Math.min(vitals.maxMp, prev.player.mp + 2) : prev.player.mp,
        },
      };
    });

    return result;
  }, []);

  const logWorkoutSet = useCallback(
    (params: LogWorkoutSetParams): ActionResult => {
      const exercise = getExerciseById(params.exerciseId);
      if (!exercise) {
        return { ok: false, message: 'Ejercicio no encontrado.' };
      }

      if (!Number.isFinite(params.reps) || params.reps <= 0) {
        return { ok: false, message: 'Ingresa repeticiones válidas.' };
      }

      const weightKg = Number.isFinite(params.weightKg)
        ? Math.max(0, params.weightKg)
        : 0;
      const todayIso = getTodayIsoDate();
      let result: ActionResult = { ok: true, message: 'Serie registrada.' };

      setState((prev) => {
        const isDeload = Boolean(params.isDeload);
        const existingIndex = prev.workouts.findIndex(
          (w) => w.date === todayIso && w.isDeload === isDeload && !w.isBossGate,
        );

        const newSet = {
          weightKg,
          reps: Math.floor(params.reps),
          rir: params.rir,
          completed: true,
        };

        const nextWorkouts = prev.workouts.map((w) => ({
          ...w,
          exercises: w.exercises.map((e) => ({
            ...e,
            sets: [...e.sets],
          })),
        }));

        if (existingIndex >= 0) {
          const session = nextWorkouts[existingIndex];
          if (session) {
            const exEntry = session.exercises.find(
              (e) => e.exerciseId === exercise.id,
            );
            if (exEntry) {
              exEntry.sets.push(newSet);
            } else {
              session.exercises.push({
                exerciseId: exercise.id,
                name: exercise.name,
                equipment: prev.player.equipmentProfile,
                targetRepRange: exercise.defaultRepRange,
                sets: [newSet],
                isDeload,
              });
            }
          }
        } else {
          nextWorkouts.push({
            id: `wrk-${todayIso}-${Date.now()}`,
            date: todayIso,
            title: isDeload ? 'Sesión de descarga' : 'Entrenamiento diario',
            isDeload,
            isBossGate: false,
            exercises: [
              {
                exerciseId: exercise.id,
                name: exercise.name,
                equipment: prev.player.equipmentProfile,
                targetRepRange: exercise.defaultRepRange,
                sets: [newSet],
                isDeload,
              },
            ],
          });
        }

        const reward = awardXpAndGold(
          {
            ...prev,
            workouts: nextWorkouts,
            activeBossFight: prev.activeBossFight
              ? advanceBossFightTask(prev.activeBossFight, 'sets', 1)
              : null,
          },
          10,
          5,
          todayIso,
        );

        result = {
          ok: true,
          message: `Serie guardada (+${reward.grantedXp} XP · +${reward.grantedGold} monedas).`,
        };

        return reward.state;
      });

      return result;
    },
    [],
  );

  const updateBiometrics = useCallback((biometrics: BiometricsProfile): void => {
    setState((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      player: {
        ...prev.player,
        biometrics,
      },
    }));
  }, []);

  const addWeightLog = useCallback((weightKg: number): ActionResult => {
    if (!Number.isFinite(weightKg) || weightKg <= 0) {
      return { ok: false, message: 'Ingresa un peso válido en kg.' };
    }

    const todayIso = getTodayIsoDate();
    setState((prev) => {
      const filtered = prev.weightLog.filter((entry) => entry.date !== todayIso);
      const nextLog = [...filtered, { date: todayIso, weightKg }].sort((a, b) =>
        a.date < b.date ? -1 : a.date > b.date ? 1 : 0,
      );

      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        weightLog: nextLog,
        player: {
          ...prev.player,
          biometrics: prev.player.biometrics
            ? { ...prev.player.biometrics, weightKg }
            : undefined,
        },
      };
    });

    return { ok: true, message: `Peso de hoy guardado (${weightKg} kg).` };
  }, []);

  const completeFocusSession = useCallback(
    (durationMinutes: number): ActionResult => {
      const mins = Math.max(1, Math.round(durationMinutes));
      const todayIso = getTodayIsoDate();
      let result: ActionResult = { ok: false, message: 'Sesión inválida.' };

      setState((prev) => {
        const baseXp = Math.max(10, Math.round(mins * 1.2));
        const baseGold = Math.max(5, Math.round(mins * 0.4));
        const statBoosts: Partial<Record<StatKey, number>> =
          mins >= 25 ? { INT: 1, PER: 1 } : { PER: 1 };

        const reward = awardXpAndGold(
          {
            ...prev,
            focusSessions: [
              {
                id: `foc-${Date.now()}`,
                date: todayIso,
                durationMinutes: mins,
                xpEarned: baseXp,
                goldEarned: baseGold,
              },
              ...prev.focusSessions,
            ].slice(0, 60),
            totalFocusMinutes: prev.totalFocusMinutes + mins,
            activeBossFight: prev.activeBossFight
              ? advanceBossFightTask(prev.activeBossFight, 'focus', mins)
              : null,
          },
          baseXp,
          baseGold,
          todayIso,
          statBoosts,
        );

        result = {
          ok: true,
          message: `Enfoque completado (${mins} min): +${reward.grantedXp} XP · +${reward.grantedGold} monedas.`,
        };

        return reward.state;
      });

      return result;
    },
    [],
  );

  const buyShopItem = useCallback((itemId: string): ActionResult => {
    const item = getShopItemById(itemId);
    if (!item) return { ok: false, message: 'Artículo no encontrado.' };

    let result: ActionResult = { ok: false, message: 'No se pudo comprar.' };

    setState((prev) => {
      const purchase = purchaseShopItem(
        item,
        prev.player.gold,
        prev.player.rank,
        prev.inventory,
      );

      if (!purchase.ok) {
        result = { ok: false, message: purchase.error ?? 'Compra rechazada.' };
        return prev;
      }

      result = { ok: true, message: `Compraste ${item.name}.` };

      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        player: {
          ...prev.player,
          gold: purchase.goldAfter,
        },
        inventory: purchase.inventory,
      };
    });

    return result;
  }, []);

  const toggleEquip = useCallback((itemId: string): void => {
    setState((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      inventory: toggleEquipItem(prev.inventory, itemId),
    }));
  }, []);

  const useConsumable = useCallback((itemId: string): ActionResult => {
    let result: ActionResult = { ok: false, message: 'No se pudo usar el consumible.' };

    setState((prev) => {
      const used = useConsumableItem(prev.inventory, itemId, {
        hp: prev.player.hp,
        maxHp: prev.player.maxHp,
        mp: prev.player.mp,
        maxMp: prev.player.maxMp,
      });

      if (!used.ok) {
        result = { ok: false, message: used.error ?? 'Consumible no disponible.' };
        return prev;
      }

      result = { ok: true, message: 'Consumible usado. Vitales restaurados.' };

      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        player: {
          ...prev.player,
          hp: used.hp,
          mp: used.mp,
        },
        inventory: used.inventory,
      };
    });

    return result;
  }, []);

  const startBossFight = useCallback((bossId: string): ActionResult => {
    let result: ActionResult = { ok: false, message: 'No puedes desafiar a este jefe aún.' };

    setState((prev) => {
      const gates = evaluateBossGates(prev.player, prev.activeBossFight);
      const gate = gates.find((g) => g.id === bossId);
      if (!gate) {
        result = { ok: false, message: 'Jefe no encontrado.' };
        return prev;
      }

      if (!canChallengeBoss(gate, prev.player)) {
        result = { ok: false, message: 'Aún no cumples todos los requisitos de este jefe.' };
        return prev;
      }

      const fight = createBossFight(bossId, new Date().toISOString());
      if (!fight) return prev;

      result = { ok: true, message: `¡Combate iniciado contra ${gate.name}!` };

      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        activeBossFight: fight,
      };
    });

    return result;
  }, []);

  const claimBossVictory = useCallback((): ActionResult => {
    let result: ActionResult = { ok: false, message: 'No hay combate listo para finalizar.' };

    setState((prev) => {
      if (!prev.activeBossFight || !isBossFightReadyToComplete(prev.activeBossFight)) {
        return prev;
      }

      const def = getBossDefinitionById(prev.activeBossFight.bossId);
      if (!def) return prev;

      const todayIso = getTodayIsoDate();
      const nextDefeated = prev.player.defeatedBossRanks.includes(def.rank)
        ? prev.player.defeatedBossRanks
        : [...prev.player.defeatedBossRanks, def.rank];

      const unlockedTitles = prev.player.unlockedTitles.includes(def.rewardTitle)
        ? prev.player.unlockedTitles
        : [...prev.player.unlockedTitles, def.rewardTitle];

      const reward = awardXpAndGold(
        {
          ...prev,
          activeBossFight: null,
          player: {
            ...prev.player,
            defeatedBossRanks: nextDefeated,
            activeTitle: def.rewardTitle,
            unlockedTitles,
            rank: getEffectiveRank(prev.player.level, nextDefeated),
          },
        },
        def.rewardXp,
        def.rewardGold,
        todayIso,
        {
          STR: def.rewardStatAll,
          VIT: def.rewardStatAll,
          AGI: def.rewardStatAll,
          INT: def.rewardStatAll,
          PER: def.rewardStatAll,
        },
        0,
        true,
      );

      result = {
        ok: true,
        message: `¡${def.name} derrotado! Rango actual: ${reward.state.player.rank}. Título: ${def.rewardTitle}.`,
      };

      return reward.state;
    });

    return result;
  }, []);

  const updateSettings = useCallback((partial: Partial<SystemSettings>): void => {
    setState((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      settings: {
        ...prev.settings,
        ...partial,
      },
    }));
  }, []);

  const setEquipmentProfile = useCallback((equipmentProfile: EquipmentProfile): void => {
    setState((prev) => {
      const todayIso = getTodayIsoDate();
      const customQuests = prev.quests.filter((q) => !q.isDaily);
      const completedDailyIds = new Set(
        prev.quests
          .filter((q) => q.isDaily && q.status === 'completed')
          .map((q) => q.id),
      );
      const plan = generateDailyMissions({
        dateIso: todayIso,
        level: prev.player.level,
        equipmentProfile,
        role: prev.player.role,
        variant: prev.dailyQuestVariant,
        trainingDays: prev.settings.trainingDays,
        voluntaryRestDates: prev.voluntaryRestDates,
      });

      const mergedDaily = plan.quests.map((q) =>
        completedDailyIds.has(q.id)
          ? { ...q, status: 'completed' as const, progress: 100 }
          : q,
      );

      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        player: {
          ...prev.player,
          equipmentProfile,
        },
        quests: [...mergedDaily, ...customQuests],
        dailyDayType: plan.dayType,
      };
    });
  }, []);

  const setPlayerRole = useCallback((role: PlayerRole): void => {
    setState((prev) => {
      const todayIso = getTodayIsoDate();
      const customQuests = prev.quests.filter((q) => !q.isDaily);
      const completedDaily = prev.quests.filter(
        (q) => q.isDaily && q.status === 'completed',
      );
      const plan = generateDailyMissions({
        dateIso: todayIso,
        level: prev.player.level,
        equipmentProfile: prev.player.equipmentProfile,
        role,
        variant: prev.dailyQuestVariant,
        trainingDays: prev.settings.trainingDays,
        voluntaryRestDates: prev.voluntaryRestDates,
      });

      const completedIds = new Set(completedDaily.map((q) => q.id));
      const mergedDaily = [
        ...completedDaily,
        ...plan.quests.filter((q) => !completedIds.has(q.id)),
      ].slice(0, plan.quests.length);

      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        player: {
          ...prev.player,
          role,
        },
        quests: [...mergedDaily, ...customQuests],
        dailyDayType: plan.dayType,
      };
    });
  }, []);

  const regenerateDailyMissions = useCallback((): ActionResult => {
    const todayIso = getTodayIsoDate();
    let result: ActionResult = {
      ok: false,
      message: 'Ya completaste todas las misiones diarias de hoy.',
    };

    setState((prev) => {
      const currentDailies = prev.quests.filter((q) => q.isDaily);
      const completedDailies = currentDailies.filter(
        (q) => q.status === 'completed',
      );
      if (
        currentDailies.length > 0 &&
        completedDailies.length >= currentDailies.length
      ) {
        return prev;
      }

      const nextVariant = (prev.dailyQuestVariant + 1) % 3;
      const plan = generateDailyMissions({
        dateIso: todayIso,
        level: prev.player.level,
        equipmentProfile: prev.player.equipmentProfile,
        role: prev.player.role,
        variant: nextVariant,
        trainingDays: prev.settings.trainingDays,
        voluntaryRestDates: prev.voluntaryRestDates,
      });

      const usedIds = new Set(completedDailies.map((q) => q.id));
      const replacementCandidates = plan.quests.filter((q) => !usedIds.has(q.id));
      let repIdx = 0;

      const updatedDailies = currentDailies.map((q) => {
        if (q.status === 'completed') return q;
        const candidate = replacementCandidates[repIdx];
        if (!candidate) return q;
        repIdx += 1;
        return usedIds.has(candidate.id)
          ? { ...candidate, id: `${candidate.id}-r${Date.now()}` }
          : candidate;
      });

      const customQuests = prev.quests.filter((q) => !q.isDaily);
      result = {
        ok: true,
        message: 'Quest diaria regenerada con nuevas variantes.',
      };

      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        quests: [
          ...(updatedDailies.length > 0 ? updatedDailies : plan.quests),
          ...customQuests,
        ],
        dailyDayType: plan.dayType,
        dailyQuestVariant: nextVariant,
      };
    });

    return result;
  }, []);

  const takeRestDayToday = useCallback((): ActionResult => {
    const todayIso = getTodayIsoDate();
    let result: ActionResult = {
      ok: false,
      message: 'Hoy ya es día de descanso.',
    };

    setState((prev) => {
      if (prev.dailyDayType === 'rest') return prev;

      const nextRestDates = Array.from(
        new Set([...prev.voluntaryRestDates, todayIso]),
      )
        .sort()
        .slice(-60);

      const completedDailies = prev.quests.filter(
        (q) => q.isDaily && q.status === 'completed',
      );
      const customQuests = prev.quests.filter((q) => !q.isDaily);
      const restPlan = generateDailyMissions({
        dateIso: todayIso,
        level: prev.player.level,
        equipmentProfile: prev.player.equipmentProfile,
        role: prev.player.role,
        variant: prev.dailyQuestVariant,
        trainingDays: prev.settings.trainingDays,
        voluntaryRestDates: nextRestDates,
      });

      const usedIds = new Set(completedDailies.map((q) => q.id));
      const newRestQuests = restPlan.quests.filter((q) => !usedIds.has(q.id));

      result = {
        ok: true,
        message: 'Día de descanso activado sin penalización.',
      };

      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        voluntaryRestDates: nextRestDates,
        dailyDayType: 'rest',
        quests: [...completedDailies, ...newRestQuests, ...customQuests],
      };
    });

    return result;
  }, []);

  const setTrainingDays = useCallback((days: WeekdayIndex[]): ActionResult => {
    const uniqueSorted = Array.from(
      new Set(
        days.filter(
          (d): d is WeekdayIndex =>
            Number.isInteger(d) && d >= 0 && d <= 6,
        ),
      ),
    ).sort((a, b) => a - b);

    if (uniqueSorted.length === 0) {
      return {
        ok: false,
        message: 'Elige al menos 1 día de entrenamiento.',
      };
    }

    const todayIso = getTodayIsoDate();
    setState((prev) => {
      const nextDayType = getDailyDayType(
        todayIso,
        uniqueSorted,
        prev.voluntaryRestDates,
      );
      let nextQuests = prev.quests;

      if (nextDayType !== prev.dailyDayType) {
        const completedDailies = prev.quests.filter(
          (q) => q.isDaily && q.status === 'completed',
        );
        const customQuests = prev.quests.filter((q) => !q.isDaily);
        const plan = generateDailyMissions({
          dateIso: todayIso,
          level: prev.player.level,
          equipmentProfile: prev.player.equipmentProfile,
          role: prev.player.role,
          variant: prev.dailyQuestVariant,
          trainingDays: uniqueSorted,
          voluntaryRestDates: prev.voluntaryRestDates,
        });
        const usedIds = new Set(completedDailies.map((q) => q.id));
        const uncompletedFresh = plan.quests.filter((q) => !usedIds.has(q.id));
        nextQuests = [...completedDailies, ...uncompletedFresh, ...customQuests];
      }

      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        settings: {
          ...prev.settings,
          trainingDays: uniqueSorted,
        },
        dailyDayType: nextDayType,
        quests: nextQuests,
      };
    });

    return {
      ok: true,
      message: `Agenda guardada (${uniqueSorted.length} días/sem).`,
    };
  }, []);

  const completeOnboarding = useCallback(
    (input: Omit<OnboardingInput, 'todayIso'>): ActionResult => {
      const todayIso = getTodayIsoDate();
      const goalTargetDate = addDaysIso(todayIso, 90);
      const cleanName = input.name.trim().slice(0, 28) || 'Cazador';
      const cleanDays: WeekdayIndex[] =
        input.trainingDays.length > 0
          ? Array.from(new Set(input.trainingDays)).sort((a, b) => a - b)
          : [1, 2, 3, 4, 5, 6];
      const cleanInjuries = Array.from(new Set(input.injuries));
      const biometrics: BiometricsProfile = {
        sex: input.sex,
        age: Math.max(12, Math.min(100, Math.round(input.age || 25))),
        heightCm: Math.max(120, Math.min(230, Math.round(input.heightCm || 175))),
        weightKg: Math.max(30, Math.min(250, input.weightKg || 72)),
        targetWeightKg:
          input.targetWeightKg && input.targetWeightKg > 0
            ? input.targetWeightKg
            : undefined,
        activityFactor: Math.max(1.1, Math.min(2.3, input.activityFactor || 1.55)),
        goal: input.goal,
      };

      setState((prev) => {
        const completedDailies = prev.quests.filter(
          (q) => q.isDaily && q.status === 'completed',
        );
        const customQuests = prev.quests.filter((q) => !q.isDaily);
        const plan = generateDailyMissions({
          dateIso: todayIso,
          level: prev.player.level,
          equipmentProfile: input.equipmentProfile,
          role: input.role,
          variant: 0,
          trainingDays: cleanDays,
          voluntaryRestDates: prev.voluntaryRestDates,
        });
        const usedIds = new Set(completedDailies.map((q) => q.id));
        const freshDailies = plan.quests.filter((q) => !usedIds.has(q.id));

        const nextWeightLog = [
          ...prev.weightLog.filter((w) => w.date !== todayIso),
          { date: todayIso, weightKg: biometrics.weightKg },
        ].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          player: {
            ...prev.player,
            name: cleanName,
            role: input.role,
            equipmentProfile: input.equipmentProfile,
            biometrics,
            injuries: cleanInjuries,
            fitnessLevel: input.fitnessLevel,
            onboardingCompleted: true,
            goalTargetDate,
          },
          settings: {
            ...prev.settings,
            trainingDays: cleanDays,
          },
          quests: [...completedDailies, ...freshDailies, ...customQuests],
          dailyDayType: plan.dayType,
          dailyQuestVariant: 0,
          weightLog: nextWeightLog,
        };
      });

      return { ok: true, message: '¡Despertar completado! Programa de 90 días listo.' };
    },
    [],
  );

  const dismissOnboarding = useCallback((): void => {
    setState((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      player: {
        ...prev.player,
        onboardingCompleted: true,
      },
    }));
  }, []);

  const updateInjuries = useCallback((injuries: InjuryArea[]): void => {
    const clean = Array.from(new Set(injuries));
    setState((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      player: {
        ...prev.player,
        injuries: clean,
      },
    }));
  }, []);

  const setPlayerName = useCallback((name: string): void => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      player: {
        ...prev.player,
        name: trimmed.slice(0, 28),
      },
    }));
  }, []);

  const exportBackupJson = useCallback((): string => {
    return serializeSystemBackup(state);
  }, [state]);

  const importBackupJson = useCallback((rawJson: string): ActionResult => {
    const parsed = parseAndValidateSystemBackup(rawJson);
    if (!parsed.ok) {
      return { ok: false, message: parsed.error };
    }

    suppressCelebrationsRef.current = true;
    setCelebrationQueue([]);
    setState(applyDailyRollover(parsed.state, getTodayIsoDate()));
    setPersistenceError(null);
    return { ok: true, message: 'Respaldo importado correctamente.' };
  }, []);

  const resetProgress = useCallback((): void => {
    suppressCelebrationsRef.current = true;
    setCelebrationQueue([]);
    const fresh = createInitialSystemState(getTodayIsoDate());
    setState(fresh);
    setPersistenceError(null);
  }, []);

  const moveCalendarEntry = useCallback(
    (entry: CalendarEntryRef, targetDateIso: string): ActionResult => {
      let result: ActionResult = { ok: false, message: 'No se pudo mover el registro.' };
      setState((prev) => {
        const mutation = moveEntryToDate(prev, entry, targetDateIso);
        result = { ok: mutation.ok, message: mutation.message };
        return mutation.ok ? mutation.state : prev;
      });
      return result;
    },
    [],
  );

  const editCalendarWorkoutSet = useCallback(
    (params: EditWorkoutSetInput): ActionResult => {
      let result: ActionResult = { ok: false, message: 'No se pudo editar la serie.' };
      setState((prev) => {
        const mutation = editWorkoutSetEntry(prev, params);
        result = { ok: mutation.ok, message: mutation.message };
        return mutation.ok ? mutation.state : prev;
      });
      return result;
    },
    [],
  );

  const editCalendarWeight = useCallback(
    (dateIso: string, weightKg: number): ActionResult => {
      let result: ActionResult = { ok: false, message: 'No se pudo guardar el peso.' };
      setState((prev) => {
        const mutation = editWeightEntry(prev, dateIso, weightKg);
        result = { ok: mutation.ok, message: mutation.message };
        return mutation.ok ? mutation.state : prev;
      });
      return result;
    },
    [],
  );

  const editCalendarFocus = useCallback(
    (sessionId: string, durationMinutes: number): ActionResult => {
      let result: ActionResult = { ok: false, message: 'No se pudo editar la sesión.' };
      setState((prev) => {
        const mutation = editFocusSessionEntry(prev, sessionId, durationMinutes);
        result = { ok: mutation.ok, message: mutation.message };
        return mutation.ok ? mutation.state : prev;
      });
      return result;
    },
    [],
  );

  const deleteCalendarEntryAction = useCallback(
    (entry: CalendarEntryRef): ActionResult => {
      if (entry.kind === 'mission') {
        return uncompleteQuest(entry.questId);
      }

      let result: ActionResult = { ok: false, message: 'No se pudo eliminar el registro.' };
      setState((prev) => {
        const mutation = deleteCalendarEntry(prev, entry);
        result = { ok: mutation.ok, message: mutation.message };
        return mutation.ok ? mutation.state : prev;
      });
      return result;
    },
    [uncompleteQuest],
  );

  return {
    state,
    hydrated,
    persistenceError,
    completeQuest,
    uncompleteQuest,
    addCustomHabit,
    deleteQuest,
    completePenaltyTask,
    allocateStatPoint,
    logWorkoutSet,
    updateBiometrics,
    addWeightLog,
    completeFocusSession,
    buyShopItem,
    toggleEquip,
    useConsumable,
    startBossFight,
    claimBossVictory,
    updateSettings,
    setEquipmentProfile,
    setPlayerRole,
    setPlayerName,
    regenerateDailyMissions,
    takeRestDayToday,
    setTrainingDays,
    completeOnboarding,
    dismissOnboarding,
    updateInjuries,
    exportBackupJson,
    importBackupJson,
    resetProgress,
    moveCalendarEntry,
    editCalendarWorkoutSet,
    editCalendarWeight,
    editCalendarFocus,
    deleteCalendarEntry: deleteCalendarEntryAction,
    activeCelebration: celebrationQueue[0] ?? null,
    dismissCelebration,
  };
}
