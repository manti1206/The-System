import { Ionicons } from '@expo/vector-icons';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { SystemGeneratingOverlay } from '../components/SystemGeneratingOverlay';
import { triggerLightHaptic, triggerSuccessHaptic, triggerWarningHaptic, useTheme } from '../hooks';
import {
  DAILY_XP_CAP,
  HUNTER_RANKS,
  buildWeeklyQuestStrip,
  formatCountdownHms,
  getSecondsUntilMidnight,
  getTodayIsoDate,
  type QuestDifficulty,
  type StatKey,
  type SystemState,
} from '../lib';
import { theme, type ThemePalette } from '../theme';

interface MissionsScreenProps {
  state: SystemState;
  onCompleteQuest: (questId: string) => { ok: boolean; message: string };
  onUncompleteQuest: (questId: string) => { ok: boolean; message: string };
  onAddHabit: (params: {
    title: string;
    difficulty: QuestDifficulty;
    priority: 'low' | 'medium' | 'high';
    stat?: StatKey;
  }) => { ok: boolean; message: string };
  onDeleteQuest: (questId: string) => void;
  onCompletePenaltyTask: () => { ok: boolean; message: string };
  onRegenerateDaily: () => { ok: boolean; message: string };
  onTakeRestDay: () => { ok: boolean; message: string };
}

const DAY_TYPE_LABELS = {
  training: 'Día de entrenamiento',
  light: 'Recuperación ligera',
  rest: 'Día de descanso',
} as const;

const STAT_OPTIONS: readonly StatKey[] = ['STR', 'VIT', 'AGI', 'INT', 'PER'];

export function MissionsScreen({
  state,
  onCompleteQuest,
  onUncompleteQuest,
  onAddHabit,
  onDeleteQuest,
  onCompletePenaltyTask,
  onRegenerateDaily,
  onTakeRestDay,
}: MissionsScreenProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  const [title, setTitle] = useState('');
  const [difficulty, setDifficulty] = useState<QuestDifficulty>('E');
  const [stat, setStat] = useState<StatKey>('PER');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(() => getSecondsUntilMidnight());
  const [regenerating, setRegenerating] = useState(false);
  const regenTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const haloAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft(getSecondsUntilMidnight());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    return () => {
      if (regenTimerRef.current) clearTimeout(regenTimerRef.current);
    };
  }, []);

  const dailyQuests = state.quests.filter((q) => q.isDaily);
  const hasActiveDaily = dailyQuests.some((q) => q.status !== 'completed');

  useEffect(() => {
    if (!hasActiveDaily) {
      haloAnim.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(haloAnim, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(haloAnim, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [hasActiveDaily, haloAnim]);

  const haloOpacity = haloAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.22, 0.88],
  });

  const handleRegenerateWithOverlay = () => {
    setRegenerating(true);
    void triggerLightHaptic(state.settings.hapticsEnabled);
    if (regenTimerRef.current) clearTimeout(regenTimerRef.current);

    regenTimerRef.current = setTimeout(() => {
      regenTimerRef.current = null;
      const res = onRegenerateDaily();
      setFeedback(res.message);
      setRegenerating(false);
      void triggerSuccessHaptic(state.settings.hapticsEnabled);
    }, 600);
  };
  const customQuests = state.quests.filter((q) => !q.isDaily);

  const capRatio = Math.min(1, state.player.xpEarnedToday / DAILY_XP_CAP);
  const todayIso = getTodayIsoDate();
  const weeklyStrip = useMemo(
    () =>
      buildWeeklyQuestStrip({
        todayIso,
        quests: state.quests,
        workouts: state.workouts,
        focusSessions: state.focusSessions,
        trainingDays: state.settings.trainingDays,
        voluntaryRestDates: state.voluntaryRestDates,
      }),
    [
      todayIso,
      state.quests,
      state.workouts,
      state.focusSessions,
      state.settings.trainingDays,
      state.voluntaryRestDates,
    ],
  );
  const isRestDay = state.dailyDayType === 'rest';

  const handleToggleQuest = (questId: string, completed: boolean) => {
    const res = completed
      ? onUncompleteQuest(questId)
      : onCompleteQuest(questId);
    setFeedback(res.message);
    if (res.ok) {
      void (completed
        ? triggerLightHaptic(state.settings.hapticsEnabled)
        : triggerSuccessHaptic(state.settings.hapticsEnabled));
    }
  };

  const handleAddHabit = () => {
    const res = onAddHabit({
      title,
      difficulty,
      priority: 'medium',
      stat,
    });
    setFeedback(res.message);
    if (res.ok) {
      setTitle('');
      void triggerLightHaptic(state.settings.hapticsEnabled);
    }
  };

  const handlePenaltyTask = () => {
    const res = onCompletePenaltyTask();
    setFeedback(res.message);
    if (res.ok) {
      void triggerWarningHaptic(state.settings.hapticsEnabled);
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.card, { overflow: 'hidden', position: 'relative' }]}>
        <Svg
          width="100%"
          height="100%"
          preserveAspectRatio="none"
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        >
          <Defs>
            <LinearGradient id={`qhud-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor={colors.primarySoft} stopOpacity="1" />
              <Stop offset="55%" stopColor={colors.surface} stopOpacity="0.98" />
              <Stop offset="100%" stopColor={colors.bg} stopOpacity="1" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#qhud-${uid})`} />
        </Svg>
        {hasActiveDaily ? (
          <Animated.View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              {
                borderRadius: theme.radius.lg,
                borderWidth: 1.6,
                borderColor: colors.accent,
                opacity: haloOpacity,
              },
            ]}
          />
        ) : null}
        <View style={styles.rowBetween}>
          <Text style={styles.eyebrow}>INFO DE LA QUEST</Text>
          <View style={styles.hudBadgesRow}>
            <View style={styles.countdownBadge}>
              <Ionicons name="time-outline" size={12} color={colors.textAccent} />
              <Text style={styles.countdownText}>
                {formatCountdownHms(secondsLeft)}
              </Text>
            </View>
            <View style={styles.dayTag}>
              <Text style={styles.dayTagText}>
                {DAY_TYPE_LABELS[state.dailyDayType]}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.weekStrip}>
          {weeklyStrip.map((day) => {
            const dotColor =
              day.status === 'done'
                ? colors.success
                : day.status === 'partial'
                  ? colors.warning
                  : day.status === 'pending'
                    ? colors.accent
                    : day.status === 'missed'
                      ? colors.danger
                      : colors.textMuted;
            const iconName =
              day.status === 'done'
                ? 'checkmark'
                : day.status === 'rest'
                  ? 'moon-outline'
                  : day.status === 'missed'
                    ? 'close'
                    : day.status === 'partial'
                      ? 'ellipse'
                      : day.status === 'pending'
                        ? 'radio-button-off'
                        : 'remove-outline';
            return (
              <View
                key={day.dateIso}
                style={[
                  styles.weekDayCell,
                  day.isToday && styles.weekDayCellToday,
                ]}
              >
                <Text
                  style={[
                    styles.weekDayLabel,
                    day.isToday && { color: colors.accent },
                  ]}
                >
                  {day.label}
                </Text>
                <View
                  style={[
                    styles.weekDotWrap,
                    {
                      borderColor:
                        day.status === 'future'
                          ? colors.border
                          : dotColor,
                      backgroundColor:
                        day.status === 'done'
                          ? 'rgba(34, 229, 139, 0.16)'
                          : day.isToday
                            ? colors.primarySoft
                            : colors.surfaceElevated,
                    },
                  ]}
                >
                  <Ionicons
                    name={iconName}
                    size={12}
                    color={day.status === 'future' ? colors.textMuted : dotColor}
                  />
                </View>
              </View>
            );
          })}
        </View>

        <View style={styles.barHeader}>
          <Text style={styles.barLabel}>Límite diario de XP</Text>
          <Text style={styles.barMeta}>
            {state.player.xpEarnedToday} / {DAILY_XP_CAP} XP
          </Text>
        </View>
        <View style={styles.barTrack}>
          <View
            style={[
              styles.barFill,
              {
                width: `${Math.round(capRatio * 100)}%`,
                backgroundColor:
                  capRatio >= 1 ? colors.warning : colors.primary,
              },
            ]}
          />
        </View>

        <View style={styles.hudActionsRow}>
          <Pressable
            style={styles.hudActionBtn}
            onPress={handleRegenerateWithOverlay}
          >
            <Ionicons name="refresh-outline" size={14} color={colors.accent} />
            <Text style={styles.hudActionText}>Regenerar Quest</Text>
          </Pressable>
          <Pressable
            style={[
              styles.hudActionBtn,
              isRestDay && styles.hudActionBtnDisabled,
            ]}
            disabled={isRestDay}
            onPress={() => {
              const res = onTakeRestDay();
              setFeedback(res.message);
              void triggerLightHaptic(state.settings.hapticsEnabled);
            }}
          >
            <Ionicons
              name="moon-outline"
              size={14}
              color={isRestDay ? colors.textSecondary : colors.textAccent}
            />
            <Text
              style={[
                styles.hudActionText,
                isRestDay && { color: colors.textSecondary },
              ]}
            >
              {isRestDay ? 'Descansando hoy' : 'Descansar hoy'}
            </Text>
          </Pressable>
        </View>

        {feedback ? <Text style={styles.feedback}>{feedback}</Text> : null}
      </View>

      {state.penalty.active ? (
        <View style={styles.penaltyCard}>
          <View style={styles.penaltyHeader}>
            <Ionicons name="warning-outline" size={20} color={colors.danger} />
            <Text style={styles.penaltyTitle}>ZONA DE PENALIZACIÓN</Text>
          </View>
          <Text style={styles.penaltyBody}>
            {state.penalty.reason ?? 'Completa tus tareas de recuperación.'}
          </Text>
          <Text style={styles.penaltyProgress}>
            Progreso: {state.penalty.tasksCompleted} / {state.penalty.tasksRequired}
          </Text>
          <Pressable style={styles.penaltyBtn} onPress={handlePenaltyTask}>
            <Text style={styles.penaltyBtnText}>Registrar tarea (1 serie burpees)</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>DIARIAS ADAPTATIVAS</Text>
        {dailyQuests.map((quest) => {
          const completed = quest.status === 'completed';
          return (
            <View
              key={quest.id}
              style={[styles.questItem, completed && styles.questItemDone]}
            >
              <View style={styles.questInfo}>
                <View style={styles.questTop}>
                  <Text
                    style={[
                      styles.rankChip,
                      { color: colors.ranks[quest.difficulty] },
                    ]}
                  >
                    {quest.difficulty}
                  </Text>
                  <Text
                    style={[
                      styles.questTitle,
                      completed && styles.questTitleDone,
                    ]}
                  >
                    {quest.title}
                  </Text>
                </View>
                <Text style={styles.questDesc}>{quest.description}</Text>
                <View style={styles.questMetaRow}>
                  <Text style={styles.rewardText}>
                    +{quest.expReward} XP · +{quest.goldReward} monedas
                  </Text>
                  {quest.targetCount ? (
                    <Text style={styles.progressTag}>
                      [{completed ? quest.targetCount : 0}/{quest.targetCount}
                      {quest.unitLabel ? ` ${quest.unitLabel}` : ''}]
                    </Text>
                  ) : null}
                </View>
              </View>
              <Pressable
                style={[styles.completeBtn, completed && styles.completeBtnDone]}
                onPress={() => handleToggleQuest(quest.id, completed)}
              >
                <Ionicons
                  name={completed ? 'arrow-undo-outline' : 'ellipse-outline'}
                  size={18}
                  color={completed ? colors.success : colors.bg}
                />
                <Text
                  style={[
                    styles.completeBtnText,
                    completed && { color: colors.success },
                  ]}
                >
                  {completed ? 'Deshacer' : 'Listo'}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>HÁBITOS CONFIGURABLES</Text>

        <TextInput
          style={styles.input}
          placeholder="Nuevo hábito (ej. Leer 20 páginas)"
          placeholderTextColor={colors.textMuted}
          value={title}
          onChangeText={setTitle}
        />

        <Text style={styles.chipLabel}>Dificultad</Text>
        <View style={styles.chipRow}>
          {HUNTER_RANKS.map((rank) => (
            <Pressable
              key={rank}
              style={[
                styles.chip,
                difficulty === rank && styles.chipActive,
              ]}
              onPress={() => setDifficulty(rank)}
            >
              <Text
                style={[
                  styles.chipText,
                  difficulty === rank && styles.chipTextActive,
                ]}
              >
                {rank}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.chipLabel}>Atributo principal</Text>
        <View style={styles.chipRow}>
          {STAT_OPTIONS.map((key) => (
            <Pressable
              key={key}
              style={[styles.chip, stat === key && styles.chipActive]}
              onPress={() => setStat(key)}
            >
              <Text
                style={[
                  styles.chipText,
                  stat === key && styles.chipTextActive,
                ]}
              >
                {key}
              </Text>
            </Pressable>
          ))}
        </View>

        <Pressable style={styles.primaryBtn} onPress={handleAddHabit}>
          <Ionicons name="add-circle-outline" size={18} color={colors.bg} />
          <Text style={styles.primaryBtnText}>Agregar hábito</Text>
        </Pressable>

        {customQuests.length === 0 ? (
          <Text style={styles.emptyText}>
            Aún no tienes hábitos personalizados.
          </Text>
        ) : (
          customQuests.map((quest) => {
            const completed = quest.status === 'completed';
            return (
              <View
                key={quest.id}
                style={[styles.questItem, completed && styles.questItemDone]}
              >
                <View style={styles.questInfo}>
                  <View style={styles.questTop}>
                    <Text
                      style={[
                        styles.rankChip,
                        { color: colors.ranks[quest.difficulty] },
                      ]}
                    >
                      {quest.difficulty}
                    </Text>
                    <Text
                      style={[
                        styles.questTitle,
                        completed && styles.questTitleDone,
                      ]}
                    >
                      {quest.title}
                    </Text>
                  </View>
                  <Text style={styles.rewardText}>
                    +{quest.expReward} XP · +{quest.goldReward} monedas
                  </Text>
                </View>
                <View style={styles.customActions}>
                  <Pressable
                    style={[
                      styles.smallActionBtn,
                      completed && styles.completeBtnDone,
                    ]}
                    onPress={() => handleToggleQuest(quest.id, completed)}
                  >
                    <Ionicons
                      name={completed ? 'arrow-undo-outline' : 'checkmark-outline'}
                      size={18}
                      color={completed ? colors.success : colors.bg}
                    />
                  </Pressable>
                  <Pressable
                    style={styles.deleteBtn}
                    onPress={() => onDeleteQuest(quest.id)}
                  >
                    <Ionicons
                      name="trash-outline"
                      size={16}
                      color={colors.danger}
                    />
                  </Pressable>
                </View>
              </View>
            );
          })
        )}
      </View>

      <SystemGeneratingOverlay
        visible={regenerating}
        title="GENERANDO..."
        subtitle="Recalibrando Quest Diaria..."
      />
    </ScrollView>
  );
}

const createStyles = (colors: ThemePalette) => StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    padding: theme.spacing.lg,
    gap: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl,
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  eyebrow: {
    ...theme.typography.label,
    color: colors.primary,
  },
  dayTag: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.borderActive,
    borderWidth: 1,
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 4,
  },
  dayTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primary,
  },
  hudBadgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  countdownBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.glowBorder,
    borderWidth: 1,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  countdownText: {
    ...theme.typography.mono,
    fontSize: 10,
    color: colors.textAccent,
  },
  weekStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 4,
  },
  weekDayCell: {
    flex: 1,
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  weekDayCellToday: {
    borderColor: colors.accent,
    backgroundColor: colors.primarySoft,
  },
  weekDayLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  weekDotWrap: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hudActionsRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  hudActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: colors.glowBorder,
    borderRadius: theme.radius.md,
    backgroundColor: colors.surfaceElevated,
    paddingVertical: 8,
  },
  hudActionBtnDisabled: {
    opacity: 1,
    borderColor: colors.border,
  },
  hudActionText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
  },
  questMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  progressTag: {
    ...theme.typography.mono,
    fontSize: 10,
    color: colors.textAccent,
    backgroundColor: colors.primarySoft,
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  barHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  barLabel: {
    ...theme.typography.body,
    color: colors.textSecondary,
  },
  barMeta: {
    ...theme.typography.mono,
    color: colors.text,
  },
  barTrack: {
    height: 8,
    backgroundColor: colors.surfaceElevated,
    borderRadius: theme.radius.pill,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  barFill: {
    height: '100%',
    borderRadius: theme.radius.pill,
  },
  feedback: {
    ...theme.typography.body,
    color: colors.success,
  },
  penaltyCard: {
    backgroundColor: 'rgba(255, 69, 96, 0.12)',
    borderColor: colors.danger,
    borderWidth: 1,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
  penaltyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  penaltyTitle: {
    ...theme.typography.heading,
    color: colors.danger,
  },
  penaltyBody: {
    ...theme.typography.body,
    color: colors.text,
  },
  penaltyProgress: {
    ...theme.typography.mono,
    color: colors.warning,
  },
  penaltyBtn: {
    backgroundColor: colors.danger,
    borderRadius: theme.radius.md,
    paddingVertical: theme.spacing.sm,
    alignItems: 'center',
    marginTop: theme.spacing.xs,
  },
  penaltyBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.text,
  },
  sectionTitle: {
    ...theme.typography.heading,
    color: colors.text,
  },
  questItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing.md,
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
  },
  questItemDone: {
    opacity: 0.65,
    borderColor: 'rgba(34, 229, 139, 0.35)',
  },
  questInfo: {
    flex: 1,
    gap: 4,
  },
  questTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  rankChip: {
    fontSize: 12,
    fontWeight: '900',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    backgroundColor: colors.surface,
  },
  questTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  questTitleDone: {
    textDecorationLine: 'line-through',
    color: colors.textSecondary,
  },
  questDesc: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  rewardText: {
    ...theme.typography.mono,
    color: colors.gold,
    fontSize: 11,
  },
  completeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    borderRadius: theme.radius.md,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  completeBtnDone: {
    backgroundColor: 'rgba(34, 229, 139, 0.14)',
    borderColor: colors.success,
    borderWidth: 1,
  },
  completeBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.bg,
  },
  input: {
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    color: colors.text,
    fontSize: 14,
  },
  chipLabel: {
    ...theme.typography.label,
    color: colors.textMuted,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.xs,
  },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: theme.radius.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 6,
    backgroundColor: colors.surfaceElevated,
  },
  chipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  chipText: {
    ...theme.typography.mono,
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: colors.primary,
  },
  primaryBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: theme.spacing.xs,
    backgroundColor: colors.primary,
    borderRadius: theme.radius.md,
    paddingVertical: 10,
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.bg,
  },
  emptyText: {
    ...theme.typography.body,
    color: colors.textMuted,
    textAlign: 'center',
  },
  customActions: {
    flexDirection: 'row',
    gap: theme.spacing.xs,
  },
  smallActionBtn: {
    backgroundColor: colors.primary,
    borderRadius: theme.radius.sm,
    padding: 8,
  },
  deleteBtn: {
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: theme.radius.sm,
    padding: 8,
    backgroundColor: 'rgba(255, 69, 96, 0.1)',
  },
});
