import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { triggerLightHaptic, triggerSuccessHaptic, triggerWarningHaptic } from '../hooks';
import {
  DAILY_XP_CAP,
  HUNTER_RANKS,
  type QuestDifficulty,
  type StatKey,
  type SystemState,
} from '../lib';
import { theme } from '../theme';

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
}: MissionsScreenProps) {
  const [title, setTitle] = useState('');
  const [difficulty, setDifficulty] = useState<QuestDifficulty>('E');
  const [stat, setStat] = useState<StatKey>('PER');
  const [feedback, setFeedback] = useState<string | null>(null);

  const dailyQuests = state.quests.filter((q) => q.isDaily);
  const customQuests = state.quests.filter((q) => !q.isDaily);

  const capRatio = Math.min(1, state.player.xpEarnedToday / DAILY_XP_CAP);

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
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.eyebrow}>MISIONES DIARIAS</Text>
          <View style={styles.dayTag}>
            <Text style={styles.dayTagText}>
              {DAY_TYPE_LABELS[state.dailyDayType]}
            </Text>
          </View>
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
                  capRatio >= 1 ? theme.colors.warning : theme.colors.primary,
              },
            ]}
          />
        </View>

        {feedback ? <Text style={styles.feedback}>{feedback}</Text> : null}
      </View>

      {state.penalty.active ? (
        <View style={styles.penaltyCard}>
          <View style={styles.penaltyHeader}>
            <Ionicons name="warning-outline" size={20} color={theme.colors.danger} />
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
                      { color: theme.colors.ranks[quest.difficulty] },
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
                <Text style={styles.rewardText}>
                  +{quest.expReward} XP · +{quest.goldReward} monedas
                </Text>
              </View>
              <Pressable
                style={[styles.completeBtn, completed && styles.completeBtnDone]}
                onPress={() => handleToggleQuest(quest.id, completed)}
              >
                <Ionicons
                  name={completed ? 'arrow-undo-outline' : 'ellipse-outline'}
                  size={18}
                  color={completed ? theme.colors.success : theme.colors.bg}
                />
                <Text
                  style={[
                    styles.completeBtnText,
                    completed && { color: theme.colors.success },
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
          placeholderTextColor={theme.colors.textMuted}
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
          <Ionicons name="add-circle-outline" size={18} color={theme.colors.bg} />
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
                        { color: theme.colors.ranks[quest.difficulty] },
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
                      color={completed ? theme.colors.success : theme.colors.bg}
                    />
                  </Pressable>
                  <Pressable
                    style={styles.deleteBtn}
                    onPress={() => onDeleteQuest(quest.id)}
                  >
                    <Ionicons
                      name="trash-outline"
                      size={16}
                      color={theme.colors.danger}
                    />
                  </Pressable>
                </View>
              </View>
            );
          })
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  content: {
    padding: theme.spacing.lg,
    gap: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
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
    color: theme.colors.primary,
  },
  dayTag: {
    backgroundColor: theme.colors.primarySoft,
    borderColor: theme.colors.borderActive,
    borderWidth: 1,
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 4,
  },
  dayTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  barHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  barLabel: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
  },
  barMeta: {
    ...theme.typography.mono,
    color: theme.colors.text,
  },
  barTrack: {
    height: 8,
    backgroundColor: theme.colors.surfaceElevated,
    borderRadius: theme.radius.pill,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  barFill: {
    height: '100%',
    borderRadius: theme.radius.pill,
  },
  feedback: {
    ...theme.typography.body,
    color: theme.colors.success,
  },
  penaltyCard: {
    backgroundColor: 'rgba(255, 69, 96, 0.12)',
    borderColor: theme.colors.danger,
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
    color: theme.colors.danger,
  },
  penaltyBody: {
    ...theme.typography.body,
    color: theme.colors.text,
  },
  penaltyProgress: {
    ...theme.typography.mono,
    color: theme.colors.warning,
  },
  penaltyBtn: {
    backgroundColor: theme.colors.danger,
    borderRadius: theme.radius.md,
    paddingVertical: theme.spacing.sm,
    alignItems: 'center',
    marginTop: theme.spacing.xs,
  },
  penaltyBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.text,
  },
  sectionTitle: {
    ...theme.typography.heading,
    color: theme.colors.text,
  },
  questItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing.md,
    backgroundColor: theme.colors.surfaceElevated,
    borderColor: theme.colors.border,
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
    backgroundColor: theme.colors.surface,
  },
  questTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.text,
  },
  questTitleDone: {
    textDecorationLine: 'line-through',
    color: theme.colors.textSecondary,
  },
  questDesc: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  rewardText: {
    ...theme.typography.mono,
    color: theme.colors.gold,
    fontSize: 11,
  },
  completeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  completeBtnDone: {
    backgroundColor: 'rgba(34, 229, 139, 0.14)',
    borderColor: theme.colors.success,
    borderWidth: 1,
  },
  completeBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.bg,
  },
  input: {
    backgroundColor: theme.colors.surfaceElevated,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    color: theme.colors.text,
    fontSize: 14,
  },
  chipLabel: {
    ...theme.typography.label,
    color: theme.colors.textMuted,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.xs,
  },
  chip: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 6,
    backgroundColor: theme.colors.surfaceElevated,
  },
  chipActive: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primarySoft,
  },
  chipText: {
    ...theme.typography.mono,
    color: theme.colors.textSecondary,
  },
  chipTextActive: {
    color: theme.colors.primary,
  },
  primaryBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: theme.spacing.xs,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    paddingVertical: 10,
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: theme.colors.bg,
  },
  emptyText: {
    ...theme.typography.body,
    color: theme.colors.textMuted,
    textAlign: 'center',
  },
  customActions: {
    flexDirection: 'row',
    gap: theme.spacing.xs,
  },
  smallActionBtn: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.sm,
    padding: 8,
  },
  deleteBtn: {
    borderWidth: 1,
    borderColor: theme.colors.danger,
    borderRadius: theme.radius.sm,
    padding: 8,
    backgroundColor: 'rgba(255, 69, 96, 0.1)',
  },
});
