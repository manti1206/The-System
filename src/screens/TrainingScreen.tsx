import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { triggerLightHaptic, triggerSuccessHaptic, triggerWarningHaptic } from '../hooks';
import {
  analyzeTrainingStalls,
  calculateCalorieTarget,
  estimateE1RM,
  findEquipmentSwap,
  getExercisesForEquipment,
  getTodayIsoDate,
  type BiologicalSex,
  type BiometricsProfile,
  type SystemState,
  type TrainingGoal,
} from '../lib';
import { theme } from '../theme';

interface TrainingScreenProps {
  state: SystemState;
  onLogSet: (params: {
    exerciseId: string;
    weightKg: number;
    reps: number;
    isDeload: boolean;
  }) => { ok: boolean; message: string };
  onUpdateBiometrics: (profile: BiometricsProfile) => void;
  onAddWeightLog: (weightKg: number) => { ok: boolean; message: string };
  onOpenCalendar: () => void;
}

const REST_PRESETS = [60, 90, 120, 150] as const;

const GOAL_LABELS: Readonly<Record<TrainingGoal, string>> = {
  cut: 'Definición',
  recomp: 'Recomposición',
  lean_build: 'Volumen limpio',
  strength: 'Fuerza',
  endurance: 'Resistencia',
};

const BMI_LABELS = {
  underweight: 'Bajo peso',
  normal: 'Normal',
  overweight: 'Sobrepeso',
  obese: 'Obesidad',
} as const;

export function TrainingScreen({
  state,
  onLogSet,
  onUpdateBiometrics,
  onAddWeightLog,
  onOpenCalendar,
}: TrainingScreenProps) {
  const equipmentExercises = useMemo(
    () => getExercisesForEquipment(state.player.equipmentProfile),
    [state.player.equipmentProfile],
  );

  const [selectedExId, setSelectedExId] = useState(
    equipmentExercises[0]?.id ?? 'pushup',
  );
  const [weightInput, setWeightInput] = useState('20');
  const [repsInput, setRepsInput] = useState('10');
  const [isDeload, setIsDeload] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Rest timer state
  const [restPreset, setRestPreset] = useState(state.settings.restTimerSeconds);
  const [restRemaining, setRestRemaining] = useState(
    state.settings.restTimerSeconds,
  );
  const [restRunning, setRestRunning] = useState(false);

  // Biometrics calculator state
  const baseBio = state.player.biometrics ?? {
    sex: 'male' as BiologicalSex,
    age: 25,
    heightCm: 175,
    weightKg: 72,
    activityFactor: 1.55,
    goal: 'recomp' as TrainingGoal,
  };
  const [sex, setSex] = useState<BiologicalSex>(baseBio.sex);
  const [ageInput, setAgeInput] = useState(String(baseBio.age));
  const [heightInput, setHeightInput] = useState(String(baseBio.heightCm));
  const [bioWeightInput, setBioWeightInput] = useState(String(baseBio.weightKg));
  const [activityInput, setActivityInput] = useState(
    String(baseBio.activityFactor),
  );
  const [goal, setGoal] = useState<TrainingGoal>(baseBio.goal);
  const [bioFeedback, setBioFeedback] = useState<string | null>(null);

  useEffect(() => {
    const valid = equipmentExercises.some((e) => e.id === selectedExId);
    if (!valid && equipmentExercises[0]) {
      setSelectedExId(equipmentExercises[0].id);
    }
  }, [equipmentExercises, selectedExId]);

  useEffect(() => {
    if (!restRunning) return;

    const timer = setInterval(() => {
      setRestRemaining((prev) => {
        if (prev <= 1) {
          setRestRunning(false);
          void triggerSuccessHaptic(state.settings.hapticsEnabled);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [restRunning, state.settings.hapticsEnabled]);

  const parsedWeight = Number(weightInput.replace(',', '.'));
  const parsedReps = Number(repsInput);
  const previewE1RM = estimateE1RM(parsedWeight, parsedReps);

  const stallReport = useMemo(
    () =>
      analyzeTrainingStalls(state.workouts, {
        goal,
        isDeload,
      }),
    [state.workouts, goal, isDeload],
  );

  const bioProfile: BiometricsProfile = {
    sex,
    age: Number(ageInput) || 25,
    heightCm: Number(heightInput) || 175,
    weightKg: Number(bioWeightInput.replace(',', '.')) || 72,
    activityFactor: Number(activityInput.replace(',', '.')) || 1.55,
    goal,
  };

  const bioSummary = useMemo(
    () => calculateCalorieTarget(bioProfile, state.weightLog),
    [bioProfile, state.weightLog],
  );

  const todayIso = getTodayIsoDate();
  const todaySets = state.workouts
    .filter((w) => w.date === todayIso)
    .reduce(
      (sum, session) =>
        sum + session.exercises.reduce((s, ex) => s + ex.sets.length, 0),
      0,
    );

  const handleLogSet = () => {
    const res = onLogSet({
      exerciseId: selectedExId,
      weightKg: Number.isFinite(parsedWeight) ? parsedWeight : 0,
      reps: parsedReps,
      isDeload,
    });
    setFeedback(res.message);
    if (res.ok) {
      void triggerLightHaptic(state.settings.hapticsEnabled);
      setRestRemaining(restPreset);
      setRestRunning(true);
    } else {
      void triggerWarningHaptic(state.settings.hapticsEnabled);
    }
  };

  const handleSwapExercise = () => {
    const swap = findEquipmentSwap(selectedExId, state.player.equipmentProfile);
    if (swap) {
      setSelectedExId(swap.id);
      setFeedback(`Cambiado a: ${swap.name}`);
      void triggerLightHaptic(state.settings.hapticsEnabled);
    }
  };

  const handleSaveBio = () => {
    onUpdateBiometrics(bioProfile);
    const weightRes = onAddWeightLog(bioProfile.weightKg);
    setBioFeedback(
      weightRes.ok ? `Perfil actualizado. ${weightRes.message}` : weightRes.message,
    );
    void triggerLightHaptic(state.settings.hapticsEnabled);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.sectionTitle}>REGISTRO RÁPIDO</Text>
          <Pressable onPress={onOpenCalendar}>
            <Text style={styles.badgeText}>{todaySets} series hoy · Ver calendario ›</Text>
          </Pressable>
        </View>

        <Text style={styles.label}>
          Ejercicio (equipo: {state.player.equipmentProfile})
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.exRow}
        >
          {equipmentExercises.map((ex) => (
            <Pressable
              key={ex.id}
              style={[
                styles.chip,
                selectedExId === ex.id && styles.chipActive,
              ]}
              onPress={() => setSelectedExId(ex.id)}
            >
              <Text
                style={[
                  styles.chipText,
                  selectedExId === ex.id && styles.chipTextActive,
                ]}
              >
                {ex.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <Pressable style={styles.swapBtn} onPress={handleSwapExercise}>
          <Ionicons
            name="swap-horizontal-outline"
            size={16}
            color={theme.colors.primary}
          />
          <Text style={styles.swapBtnText}>Alternar ejercicio compatible</Text>
        </Pressable>

        <View style={styles.inputRow}>
          <View style={styles.inputCol}>
            <Text style={styles.label}>Peso (kg)</Text>
            <TextInput
              style={styles.input}
              keyboardType="decimal-pad"
              value={weightInput}
              onChangeText={setWeightInput}
            />
          </View>
          <View style={styles.inputCol}>
            <Text style={styles.label}>Reps</Text>
            <TextInput
              style={styles.input}
              keyboardType="number-pad"
              value={repsInput}
              onChangeText={setRepsInput}
            />
          </View>
          <View style={styles.e1rmBox}>
            <Text style={styles.label}>e1RM</Text>
            <Text style={styles.e1rmValue}>
              {previewE1RM > 0 ? `${previewE1RM} kg` : '—'}
            </Text>
          </View>
        </View>

        <View style={styles.rowBetween}>
          <Text style={styles.bodyText}>Marcar como descarga (deload)</Text>
          <Switch
            value={isDeload}
            onValueChange={setIsDeload}
            trackColor={{
              false: theme.colors.surfaceElevated,
              true: theme.colors.primary,
            }}
          />
        </View>

        <Pressable style={styles.primaryBtn} onPress={handleLogSet}>
          <Ionicons name="add-circle-outline" size={18} color={theme.colors.bg} />
          <Text style={styles.primaryBtnText}>Registrar serie</Text>
        </Pressable>

        {feedback ? <Text style={styles.feedback}>{feedback}</Text> : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>TEMPORIZADOR DE DESCANSO</Text>
        <Text style={styles.timerDisplay}>{formatTimer(restRemaining)}</Text>
        <View style={styles.chipRow}>
          {REST_PRESETS.map((sec) => (
            <Pressable
              key={sec}
              style={[styles.chip, restPreset === sec && styles.chipActive]}
              onPress={() => {
                setRestPreset(sec);
                setRestRemaining(sec);
                setRestRunning(false);
              }}
            >
              <Text
                style={[
                  styles.chipText,
                  restPreset === sec && styles.chipTextActive,
                ]}
              >
                {sec}s
              </Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.btnRow}>
          <Pressable
            style={[styles.primaryBtn, { flex: 1 }]}
            onPress={() => {
              if (restRemaining === 0) setRestRemaining(restPreset);
              setRestRunning((r) => !r);
            }}
          >
            <Text style={styles.primaryBtnText}>
              {restRunning ? 'Pausar' : 'Iniciar'}
            </Text>
          </Pressable>
          <Pressable
            style={styles.secondaryBtn}
            onPress={() => {
              setRestRunning(false);
              setRestRemaining(restPreset);
            }}
          >
            <Text style={styles.secondaryBtnText}>Reiniciar</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>CONTROL DE ESTANCAMIENTO</Text>
        {stallReport.skippedReason ? (
          <Text style={styles.mutedText}>
            Stall check omitido en modo{' '}
            {stallReport.skippedReason === 'cut' ? 'definición' : 'descarga'}.
          </Text>
        ) : stallReport.stalledExercises.length === 0 ? (
          <Text style={styles.successText}>
            Sin estancamientos detectados (se requieren 3 sesiones planas).
          </Text>
        ) : (
          <View style={{ gap: theme.spacing.sm }}>
            {stallReport.suggestEarlyDeload ? (
              <View style={styles.warningBox}>
                <Ionicons
                  name="alert-circle-outline"
                  size={18}
                  color={theme.colors.warning}
                />
                <Text style={styles.warningText}>
                  Sugerencia: activa una descarga temprana (2+ ejercicios estancados).
                </Text>
              </View>
            ) : null}
            {stallReport.stalledExercises.map((item) => (
              <View
                key={`${item.exerciseId}-${item.targetRepRange}`}
                style={styles.stallItem}
              >
                <Text style={styles.stallName}>{item.exerciseName}</Text>
                <Text style={styles.stallReason}>{item.reason}</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>BIOMETRÍA (IMC / BMR / TDEE)</Text>

        <View style={styles.chipRow}>
          <Pressable
            style={[styles.chip, sex === 'male' && styles.chipActive]}
            onPress={() => setSex('male')}
          >
            <Text
              style={[styles.chipText, sex === 'male' && styles.chipTextActive]}
            >
              Hombre
            </Text>
          </Pressable>
          <Pressable
            style={[styles.chip, sex === 'female' && styles.chipActive]}
            onPress={() => setSex('female')}
          >
            <Text
              style={[
                styles.chipText,
                sex === 'female' && styles.chipTextActive,
              ]}
            >
              Mujer
            </Text>
          </Pressable>
        </View>

        <View style={styles.inputRow}>
          <View style={styles.inputCol}>
            <Text style={styles.label}>Edad</Text>
            <TextInput
              style={styles.input}
              keyboardType="number-pad"
              value={ageInput}
              onChangeText={setAgeInput}
            />
          </View>
          <View style={styles.inputCol}>
            <Text style={styles.label}>Altura (cm)</Text>
            <TextInput
              style={styles.input}
              keyboardType="decimal-pad"
              value={heightInput}
              onChangeText={setHeightInput}
            />
          </View>
          <View style={styles.inputCol}>
            <Text style={styles.label}>Peso (kg)</Text>
            <TextInput
              style={styles.input}
              keyboardType="decimal-pad"
              value={bioWeightInput}
              onChangeText={setBioWeightInput}
            />
          </View>
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Factor de actividad (1.2 - 2.0)</Text>
          <TextInput
            style={styles.input}
            keyboardType="decimal-pad"
            value={activityInput}
            onChangeText={setActivityInput}
          />
        </View>

        <Text style={styles.label}>Objetivo</Text>
        <View style={styles.chipRow}>
          {(['cut', 'recomp', 'lean_build', 'strength', 'endurance'] as const).map(
            (item) => (
              <Pressable
                key={item}
                style={[styles.chip, goal === item && styles.chipActive]}
                onPress={() => setGoal(item)}
              >
                <Text
                  style={[
                    styles.chipText,
                    goal === item && styles.chipTextActive,
                  ]}
                >
                  {GOAL_LABELS[item]}
                </Text>
              </Pressable>
            ),
          )}
        </View>

        <View style={styles.metricsGrid}>
          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>IMC</Text>
            <Text style={styles.metricValue}>{bioSummary.bmi}</Text>
            <Text style={styles.metricSub}>
              {BMI_LABELS[bioSummary.bmiCategory]}
            </Text>
          </View>
          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>BMR</Text>
            <Text style={styles.metricValue}>{bioSummary.bmr}</Text>
            <Text style={styles.metricSub}>kcal/día</Text>
          </View>
          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>TDEE</Text>
            <Text style={styles.metricValue}>{bioSummary.tdee}</Text>
            <Text style={styles.metricSub}>kcal/día</Text>
          </View>
          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>OBJETIVO</Text>
            <Text style={[styles.metricValue, { color: theme.colors.primary }]}>
              {bioSummary.targetCalories}
            </Text>
            <Text style={styles.metricSub}>
              {bioSummary.weeklyWeightTrendKg !== null
                ? `Tend: ${bioSummary.weeklyWeightTrendKg > 0 ? '+' : ''}${bioSummary.weeklyWeightTrendKg} kg/sem`
                : 'Sin tendencia aún'}
            </Text>
          </View>
        </View>

        <Pressable style={styles.secondaryBtnFull} onPress={handleSaveBio}>
          <Text style={styles.secondaryBtnText}>
            Guardar biometría y peso de hoy
          </Text>
        </Pressable>

        {bioFeedback ? <Text style={styles.feedback}>{bioFeedback}</Text> : null}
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
  },
  sectionTitle: {
    ...theme.typography.heading,
    color: theme.colors.text,
  },
  badgeText: {
    ...theme.typography.mono,
    color: theme.colors.primary,
  },
  label: {
    ...theme.typography.label,
    color: theme.colors.textMuted,
  },
  bodyText: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
  },
  exRow: {
    gap: theme.spacing.xs,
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
  swapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    borderWidth: 1,
    borderColor: theme.colors.borderActive,
    borderRadius: theme.radius.md,
    paddingVertical: 8,
    backgroundColor: theme.colors.primarySoft,
  },
  swapBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  inputRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  inputCol: {
    flex: 1,
    gap: 4,
  },
  input: {
    backgroundColor: theme.colors.surfaceElevated,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 8,
    color: theme.colors.text,
    fontSize: 14,
  },
  e1rmBox: {
    minWidth: 78,
    backgroundColor: theme.colors.surfaceElevated,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.sm,
  },
  e1rmValue: {
    ...theme.typography.mono,
    color: theme.colors.primary,
    marginTop: 2,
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
  secondaryBtn: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.lg,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.surfaceElevated,
  },
  secondaryBtnFull: {
    borderWidth: 1,
    borderColor: theme.colors.borderActive,
    borderRadius: theme.radius.md,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: theme.colors.surfaceElevated,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.text,
  },
  btnRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  timerDisplay: {
    fontSize: 42,
    fontWeight: '900',
    letterSpacing: 3,
    color: theme.colors.primary,
    textAlign: 'center',
  },
  feedback: {
    ...theme.typography.body,
    color: theme.colors.success,
  },
  mutedText: {
    ...theme.typography.body,
    color: theme.colors.textMuted,
  },
  successText: {
    ...theme.typography.body,
    color: theme.colors.success,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    backgroundColor: 'rgba(245, 184, 46, 0.14)',
    borderColor: theme.colors.warning,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    padding: theme.spacing.sm,
  },
  warningText: {
    flex: 1,
    fontSize: 12,
    color: theme.colors.warning,
    fontWeight: '600',
  },
  stallItem: {
    backgroundColor: theme.colors.surfaceElevated,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    padding: theme.spacing.sm,
  },
  stallName: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.text,
  },
  stallReason: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  metricBox: {
    width: '48%',
    backgroundColor: theme.colors.surfaceElevated,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    alignItems: 'center',
  },
  metricLabel: {
    ...theme.typography.label,
    color: theme.colors.textMuted,
  },
  metricValue: {
    fontSize: 22,
    fontWeight: '800',
    color: theme.colors.text,
    marginTop: 2,
  },
  metricSub: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
});
