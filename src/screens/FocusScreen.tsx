import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { triggerLightHaptic, triggerSuccessHaptic } from '../hooks';
import type { SystemState } from '../lib';
import { theme } from '../theme';

interface FocusScreenProps {
  state: SystemState;
  onCompleteSession: (durationMinutes: number) => { ok: boolean; message: string };
}

const PRESETS = [15, 25, 45, 60] as const;

export function FocusScreen({ state, onCompleteSession }: FocusScreenProps) {
  const [selectedMinutes, setSelectedMinutes] = useState<number>(25);
  const [remainingSeconds, setRemainingSeconds] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!running) return;

    const timer = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          setRunning(false);
          const res = onCompleteSession(selectedMinutes);
          setFeedback(res.message);
          void triggerSuccessHaptic(state.settings.hapticsEnabled);
          return selectedMinutes * 60;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [running, selectedMinutes, onCompleteSession, state.settings.hapticsEnabled]);

  const totalSeconds = selectedMinutes * 60;
  const progress =
    totalSeconds > 0 ? Math.min(1, 1 - remainingSeconds / totalSeconds) : 0;

  const estXp = Math.max(10, Math.round(selectedMinutes * 1.2));
  const estGold = Math.max(5, Math.round(selectedMinutes * 0.4));

  const formatClock = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleSelectPreset = (minutes: number) => {
    setRunning(false);
    setSelectedMinutes(minutes);
    setRemainingSeconds(minutes * 60);
    void triggerLightHaptic(state.settings.hapticsEnabled);
  };

  const handleFinishNow = () => {
    setRunning(false);
    const res = onCompleteSession(selectedMinutes);
    setFeedback(res.message);
    setRemainingSeconds(selectedMinutes * 60);
    void triggerSuccessHaptic(state.settings.hapticsEnabled);
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.heroCard}>
        <Text style={styles.eyebrow}>MODO ENFOQUE · POMODORO</Text>
        <Text style={styles.clock}>{formatClock(remainingSeconds)}</Text>

        <View style={styles.barTrack}>
          <View
            style={[
              styles.barFill,
              { width: `${Math.round(progress * 100)}%` },
            ]}
          />
        </View>

        <View style={styles.chipRow}>
          {PRESETS.map((mins) => (
            <Pressable
              key={mins}
              style={[
                styles.chip,
                selectedMinutes === mins && styles.chipActive,
              ]}
              onPress={() => handleSelectPreset(mins)}
            >
              <Text
                style={[
                  styles.chipText,
                  selectedMinutes === mins && styles.chipTextActive,
                ]}
              >
                {mins} min
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.btnRow}>
          <Pressable
            style={[styles.primaryBtn, { flex: 1 }]}
            onPress={() => setRunning((r) => !r)}
          >
            <Ionicons
              name={running ? 'pause' : 'play'}
              size={18}
              color={theme.colors.bg}
            />
            <Text style={styles.primaryBtnText}>
              {running ? 'Pausar' : 'Iniciar'}
            </Text>
          </Pressable>
          <Pressable
            style={styles.secondaryBtn}
            onPress={() => {
              setRunning(false);
              setRemainingSeconds(selectedMinutes * 60);
            }}
          >
            <Text style={styles.secondaryBtnText}>Reiniciar</Text>
          </Pressable>
        </View>

        <Pressable style={styles.finishBtn} onPress={handleFinishNow}>
          <Ionicons
            name="checkmark-done-outline"
            size={18}
            color={theme.colors.primary}
          />
          <Text style={styles.finishBtnText}>
            Registrar sesión completada ({selectedMinutes} min)
          </Text>
        </Pressable>

        {feedback ? <Text style={styles.feedback}>{feedback}</Text> : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>RECOMPENSAS DE LA SESIÓN</Text>
        <View style={styles.rowBetween}>
          <Text style={styles.label}>XP estimada</Text>
          <Text style={styles.value}>+{estXp} XP</Text>
        </View>
        <View style={styles.rowBetween}>
          <Text style={styles.label}>Monedas</Text>
          <Text style={[styles.value, { color: theme.colors.gold }]}>
            +{estGold}
          </Text>
        </View>
        <View style={styles.rowBetween}>
          <Text style={styles.label}>Atributos</Text>
          <Text style={styles.value}>
            {selectedMinutes >= 25 ? '+1 INT · +1 PER' : '+1 PER'}
          </Text>
        </View>
        <View style={styles.rowBetween}>
          <Text style={styles.label}>Boss Gate activo</Text>
          <Text style={styles.value}>
            {state.activeBossFight
              ? `+${selectedMinutes} min de progreso`
              : 'Ninguno'}
          </Text>
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.sectionTitle}>HISTORIAL RECIENTE</Text>
          <Text style={styles.totalText}>
            Total: {state.totalFocusMinutes} min
          </Text>
        </View>

        {state.focusSessions.length === 0 ? (
          <Text style={styles.emptyText}>
            Aún no registraste sesiones Pomodoro.
          </Text>
        ) : (
          state.focusSessions.slice(0, 8).map((session) => (
            <View key={session.id} style={styles.historyRow}>
              <View>
                <Text style={styles.historyMins}>
                  {session.durationMinutes} min
                </Text>
                <Text style={styles.historyDate}>{session.date}</Text>
              </View>
              <Text style={styles.historyReward}>
                +{session.xpEarned} XP · +{session.goldEarned} monedas
              </Text>
            </View>
          ))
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
  heroCard: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.borderActive,
    borderWidth: 1,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.xl,
    gap: theme.spacing.md,
    alignItems: 'center',
  },
  eyebrow: {
    ...theme.typography.label,
    color: theme.colors.primary,
  },
  clock: {
    fontSize: 56,
    fontWeight: '900',
    letterSpacing: 4,
    color: theme.colors.text,
  },
  barTrack: {
    width: '100%',
    height: 8,
    backgroundColor: theme.colors.surfaceElevated,
    borderRadius: theme.radius.pill,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  barFill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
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
  btnRow: {
    flexDirection: 'row',
    width: '100%',
    gap: theme.spacing.sm,
  },
  primaryBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: theme.spacing.xs,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    paddingVertical: 12,
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: theme.colors.bg,
  },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.lg,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.surfaceElevated,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.text,
  },
  finishBtn: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: theme.spacing.xs,
    borderWidth: 1,
    borderColor: theme.colors.borderActive,
    borderRadius: theme.radius.md,
    paddingVertical: 10,
    backgroundColor: theme.colors.primarySoft,
  },
  finishBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  feedback: {
    ...theme.typography.body,
    color: theme.colors.success,
    textAlign: 'center',
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  sectionTitle: {
    ...theme.typography.heading,
    color: theme.colors.text,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
  },
  value: {
    ...theme.typography.mono,
    color: theme.colors.text,
  },
  totalText: {
    ...theme.typography.mono,
    color: theme.colors.primary,
  },
  emptyText: {
    ...theme.typography.body,
    color: theme.colors.textMuted,
    textAlign: 'center',
  },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    paddingBottom: theme.spacing.sm,
  },
  historyMins: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.text,
  },
  historyDate: {
    fontSize: 11,
    color: theme.colors.textMuted,
  },
  historyReward: {
    ...theme.typography.mono,
    color: theme.colors.gold,
  },
});
