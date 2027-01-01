import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import Svg, { Polygon } from 'react-native-svg';
import { BmiScaleBar } from '../components/BmiScaleBar';
import { ExercisePoseViewer } from '../components/ExercisePoseViewer';
import { MuscleMapSvg } from '../components/MuscleMapSvg';
import { ProgramCardArt } from '../components/ProgramCardArt';
import { SystemGeneratingOverlay } from '../components/SystemGeneratingOverlay';
import {
  triggerLightHaptic,
  triggerSuccessHaptic,
  triggerWarningHaptic,
  useTheme,
} from '../hooks';
import {
  EXERCISE_CATALOG,
  INJURY_LABELS,
  MUSCLE_FILTERS,
  MUSCLE_LABELS,
  TRAINING_PROGRAMS,
  analyzeTrainingStalls,
  calculateCalorieTarget,
  computeExerciseTrends,
  estimateE1RM,
  filterExerciseLibrary,
  findEquipmentSwap,
  getExerciseAlternatives,
  getExerciseById,
  getExerciseInjuryConflicts,
  getExercisesForEquipment,
  getTodayIsoDate,
  isExerciseSafeForInjuries,
  isProgramUnlocked,
  type BiologicalSex,
  type BiometricsProfile,
  type HunterRank,
  type MuscleFilterKey,
  type ProgramDay,
  type SystemState,
  type TrainingGoal,
  type TrainingProgram,
} from '../lib';
import { theme, type ThemePalette } from '../theme';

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

type TrainingTab = 'session' | 'programs' | 'library' | 'biometrics';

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

function SetHexagon({
  filled,
  isAdd = false,
  accent,
  border,
  surface,
  onPress,
}: {
  filled: boolean;
  isAdd?: boolean;
  accent: string;
  border: string;
  surface: string;
  onPress?: () => void;
}) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const prevFilledRef = useRef(filled);

  useEffect(() => {
    if (filled && !prevFilledRef.current) {
      scaleAnim.setValue(0.86);
      Animated.sequence([
        Animated.spring(scaleAnim, {
          toValue: 1.24,
          friction: 4,
          tension: 160,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 5,
          tension: 120,
          useNativeDriver: true,
        }),
      ]).start();
    }
    prevFilledRef.current = filled;
  }, [filled, scaleAnim]);

  return (
    <Pressable onPress={onPress}>
      <Animated.View
        style={[
          hexStyles.wrap,
          { transform: [{ scale: scaleAnim }] },
        ]}
      >
        <Svg width={42} height={44} viewBox="0 0 42 44">
          <Polygon
            points="21,2 39,12 39,32 21,42 3,32 3,12"
            fill={filled ? accent : surface}
            fillOpacity={filled ? 0.94 : 1}
            stroke={filled ? accent : border}
            strokeWidth={isAdd ? 1.5 : 2}
            strokeDasharray={isAdd ? '4 3' : undefined}
          />
        </Svg>
        <View style={hexStyles.center}>
          {isAdd ? (
            <Ionicons name="add" size={18} color={accent} />
          ) : filled ? (
            <Ionicons name="checkmark" size={18} color="#050814" />
          ) : null}
        </View>
      </Animated.View>
    </Pressable>
  );
}

const hexStyles = StyleSheet.create({
  wrap: {
    width: 42,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export function TrainingScreen({
  state,
  onLogSet,
  onUpdateBiometrics,
  onAddWeightLog,
  onOpenCalendar,
}: TrainingScreenProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [subTab, setSubTab] = useState<TrainingTab>('session');

  const equipmentExercises = useMemo(
    () => getExercisesForEquipment(state.player.equipmentProfile),
    [state.player.equipmentProfile],
  );

  // Active session queue (populated when starting a program day or defaulting to equipment)
  const [queueIds, setQueueIds] = useState<string[] | null>(null);
  const [activeProgramLabel, setActiveProgramLabel] = useState<string | null>(null);
  const [extraSetsMap, setExtraSetsMap] = useState<Record<string, number>>({});

  const activeQueue = useMemo(() => {
    if (queueIds && queueIds.length > 0) {
      return queueIds
        .map((id) => getExerciseById(id))
        .filter((e): e is NonNullable<typeof e> => e !== undefined);
    }
    return equipmentExercises;
  }, [queueIds, equipmentExercises]);

  const [selectedExId, setSelectedExId] = useState(
    equipmentExercises[0]?.id ?? 'pushup',
  );
  const currentExercise =
    getExerciseById(selectedExId) ?? activeQueue[0] ?? EXERCISE_CATALOG[0]!;

  const [weightInput, setWeightInput] = useState('20');
  const [repsInput, setRepsInput] = useState('10');
  const [isDeload, setIsDeload] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Session chronometer
  const [sessionSec, setSessionSec] = useState(0);
  const [sessionRunning, setSessionRunning] = useState(false);

  // Rest timer
  const [restPreset, setRestPreset] = useState(state.settings.restTimerSeconds);
  const [restRemaining, setRestRemaining] = useState(
    state.settings.restTimerSeconds,
  );
  const [restRunning, setRestRunning] = useState(false);

  // Programs UI
  const [showAllProgramsGrid, setShowAllProgramsGrid] = useState(false);
  const [detailProgram, setDetailProgram] = useState<TrainingProgram | null>(null);
  const [selectedFreq, setSelectedFreq] = useState<3 | 4 | 5>(4);
  const [generating, setGenerating] = useState(false);
  const genTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Animations
  const tabAnim = useRef(new Animated.Value(1)).current;
  const exSlideAnim = useRef(new Animated.Value(0)).current;
  const exFadeAnim = useRef(new Animated.Value(1)).current;
  const prevExIndexRef = useRef(0);

  useEffect(() => {
    tabAnim.setValue(0);
    Animated.timing(tabAnim, {
      toValue: 1,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [subTab, tabAnim]);

  useEffect(() => {
    const idx = activeQueue.findIndex((e) => e.id === currentExercise.id);
    const dir = idx >= prevExIndexRef.current ? 1 : -1;
    prevExIndexRef.current = Math.max(0, idx);

    exSlideAnim.setValue(dir * 26);
    exFadeAnim.setValue(0.25);
    Animated.parallel([
      Animated.timing(exSlideAnim, {
        toValue: 0,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(exFadeAnim, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start();
  }, [currentExercise.id, activeQueue, exSlideAnim, exFadeAnim]);

  useEffect(() => {
    return () => {
      if (genTimerRef.current) {
        clearTimeout(genTimerRef.current);
      }
    };
  }, []);

  // Library UI
  const userInjuries = state.player.injuries ?? [];
  const [libQuery, setLibQuery] = useState('');
  const [libMuscle, setLibMuscle] = useState<MuscleFilterKey>('all');
  const [onlySafeLib, setOnlySafeLib] = useState(userInjuries.length > 0);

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
  const [targetWeightInput, setTargetWeightInput] = useState(
    baseBio.targetWeightKg ? String(baseBio.targetWeightKg) : '',
  );
  const [activityInput, setActivityInput] = useState(
    String(baseBio.activityFactor),
  );
  const [goal, setGoal] = useState<TrainingGoal>(baseBio.goal);
  const [bioFeedback, setBioFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionRunning) return;
    const timer = setInterval(() => setSessionSec((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [sessionRunning]);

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

  const todayIso = getTodayIsoDate();
  const todaySets = state.workouts
    .filter((w) => w.date === todayIso)
    .reduce(
      (sum, session) =>
        sum + session.exercises.reduce((s, ex) => s + ex.sets.length, 0),
      0,
    );

  const completedSetsTodayForCurrent = useMemo(() => {
    let count = 0;
    for (const w of state.workouts) {
      if (w.date !== todayIso) continue;
      for (const ex of w.exercises) {
        if (ex.exerciseId === currentExercise.id) {
          count += ex.sets.length;
        }
      }
    }
    return count;
  }, [state.workouts, todayIso, currentExercise.id]);

  const targetSetsCount = Math.max(
    completedSetsTodayForCurrent,
    currentExercise.defaultSets + (extraSetsMap[currentExercise.id] ?? 0),
  );

  const exerciseTrends = useMemo(
    () => computeExerciseTrends(currentExercise.id, state.workouts),
    [currentExercise.id, state.workouts],
  );

  const alternatives = useMemo(
    () =>
      getExerciseAlternatives(
        currentExercise.id,
        state.player.equipmentProfile,
        userInjuries,
      ),
    [currentExercise.id, state.player.equipmentProfile, userInjuries],
  );

  const injuryConflicts = useMemo(
    () => getExerciseInjuryConflicts(currentExercise, userInjuries),
    [currentExercise, userInjuries],
  );

  const firstSafeAlt = useMemo(
    () =>
      alternatives.find((alt) =>
        isExerciseSafeForInjuries(alt, userInjuries),
      ) ?? null,
    [alternatives, userInjuries],
  );

  const stallReport = useMemo(
    () => analyzeTrainingStalls(state.workouts, { goal, isDeload }),
    [state.workouts, goal, isDeload],
  );

  const libraryResults = useMemo(
    () =>
      filterExerciseLibrary(EXERCISE_CATALOG, {
        query: libQuery,
        muscle: libMuscle,
        excludeInjuries: onlySafeLib ? userInjuries : undefined,
      }),
    [libQuery, libMuscle, onlySafeLib, userInjuries],
  );

  const parsedTargetWeight = Number(targetWeightInput.replace(',', '.'));
  const bioProfile: BiometricsProfile = {
    sex,
    age: Number(ageInput) || 25,
    heightCm: Number(heightInput) || 175,
    weightKg: Number(bioWeightInput.replace(',', '.')) || 72,
    targetWeightKg:
      targetWeightInput.trim().length > 0 &&
      Number.isFinite(parsedTargetWeight) &&
      parsedTargetWeight > 0
        ? parsedTargetWeight
        : undefined,
    activityFactor: Number(activityInput.replace(',', '.')) || 1.55,
    goal,
  };

  const bioSummary = useMemo(
    () => calculateCalorieTarget(bioProfile, state.weightLog),
    [bioProfile, state.weightLog],
  );

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleLogSet = () => {
    const res = onLogSet({
      exerciseId: currentExercise.id,
      weightKg: Number.isFinite(parsedWeight) ? parsedWeight : 0,
      reps: parsedReps,
      isDeload,
    });
    setFeedback(res.message);
    if (res.ok) {
      if (!sessionRunning) setSessionRunning(true);
      void triggerSuccessHaptic(state.settings.hapticsEnabled);
      setRestRemaining(restPreset);
      setRestRunning(true);
    } else {
      void triggerWarningHaptic(state.settings.hapticsEnabled);
    }
  };

  const handleSwapExercise = () => {
    const swap = findEquipmentSwap(
      currentExercise.id,
      state.player.equipmentProfile,
      userInjuries,
    );
    if (swap) {
      setSelectedExId(swap.id);
      setFeedback(`Cambiado a: ${swap.name}`);
      void triggerLightHaptic(state.settings.hapticsEnabled);
    }
  };

  const handleStartProgramDay = (progName: string, day: ProgramDay) => {
    setGenerating(true);
    void triggerLightHaptic(state.settings.hapticsEnabled);
    if (genTimerRef.current) clearTimeout(genTimerRef.current);

    genTimerRef.current = setTimeout(() => {
      genTimerRef.current = null;
      const ids = day.slots.map((s) => s.exerciseId);
      setQueueIds(ids);
      setActiveProgramLabel(`${progName} · Día ${day.dayNumber}`);
      if (ids[0]) setSelectedExId(ids[0]);
      setSessionSec(0);
      setSessionRunning(true);
      setDetailProgram(null);
      setGenerating(false);
      setSubTab('session');
      setFeedback(`Sesión iniciada: ${progName} — Día ${day.dayNumber}`);
      void triggerSuccessHaptic(state.settings.hapticsEnabled);
    }, 600);
  };

  const openProgramDetail = (prog: TrainingProgram) => {
    const freq = prog.daysPerWeek <= 3 ? 3 : prog.daysPerWeek === 4 ? 4 : 5;
    setSelectedFreq(freq);
    setDetailProgram(prog);
    void triggerLightHaptic(state.settings.hapticsEnabled);
  };

  const rankedProgramGroups = useMemo(() => {
    const order: readonly HunterRank[] = ['S', 'A', 'B', 'C', 'D', 'E'];
    return order
      .map((rank) => ({
        rank,
        programs: TRAINING_PROGRAMS.filter((p) => p.rank === rank),
      }))
      .filter((group) => group.programs.length > 0);
  }, []);

  const handleSaveBio = () => {
    onUpdateBiometrics(bioProfile);
    const weightRes = onAddWeightLog(bioProfile.weightKg);
    setBioFeedback(
      weightRes.ok ? `Perfil actualizado. ${weightRes.message}` : weightRes.message,
    );
    void triggerLightHaptic(state.settings.hapticsEnabled);
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* 4 Sub-tabs */}
      <View style={styles.tabRow}>
        {(
          [
            { key: 'session', label: 'Sesión' },
            { key: 'programs', label: 'Programas' },
            { key: 'library', label: 'Biblioteca' },
            { key: 'biometrics', label: 'Biometría' },
          ] as const
        ).map((t) => (
          <Pressable
            key={t.key}
            style={[styles.subTab, subTab === t.key && styles.subTabActive]}
            onPress={() => {
              setSubTab(t.key);
              void triggerLightHaptic(state.settings.hapticsEnabled);
            }}
          >
            <Text
              style={[
                styles.subTabText,
                subTab === t.key && styles.subTabTextActive,
              ]}
            >
              {t.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* ==================== TAB 1: SESIÓN ACTIVA ==================== */}
      {subTab === 'session' ? (
        <Animated.View
          style={{
            gap: theme.spacing.md,
            opacity: tabAnim,
            transform: [
              {
                translateY: tabAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [10, 0],
                }),
              },
            ],
          }}
        >
          {/* Active session timer bar */}
          <View style={styles.sessionBar}>
            <View style={styles.rowGap}>
              <Ionicons name="time-outline" size={16} color={colors.accent} />
              <Text style={styles.sessionClock}>{formatTimer(sessionSec)}</Text>
              <Pressable
                style={styles.sessionMiniBtn}
                onPress={() => setSessionRunning((r) => !r)}
              >
                <Ionicons
                  name={sessionRunning ? 'pause' : 'play'}
                  size={13}
                  color={colors.bg}
                />
              </Pressable>
              <Pressable
                style={styles.sessionResetBtn}
                onPress={() => {
                  setSessionRunning(false);
                  setSessionSec(0);
                }}
              >
                <Ionicons name="refresh" size={13} color={colors.textSecondary} />
              </Pressable>
            </View>
            <Pressable onPress={onOpenCalendar}>
              <Text style={styles.badgeText}>
                {todaySets} series · Calendario ›
              </Text>
            </Pressable>
          </View>

          {activeProgramLabel ? (
            <View style={styles.programTagRow}>
              <Text style={styles.programTagText}>
                Programa: {activeProgramLabel}
              </Text>
              <Pressable
                onPress={() => {
                  setQueueIds(null);
                  setActiveProgramLabel(null);
                }}
              >
                <Text style={styles.clearQueueText}>Salir</Text>
              </Pressable>
            </View>
          ) : null}

          {/* Horizontal exercise carousel */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.exRow}
          >
            {activeQueue.map((ex) => {
              const active = ex.id === currentExercise.id;
              return (
                <Pressable
                  key={ex.id}
                  style={[styles.exMiniCard, active && styles.exMiniCardActive]}
                  onPress={() => setSelectedExId(ex.id)}
                >
                  <ExercisePoseViewer
                    exerciseId={ex.id}
                    poseType={ex.poseType}
                    primaryMuscles={ex.primaryMuscles}
                    size="mini"
                    animated={false}
                  />
                  <Text
                    style={[
                      styles.exMiniText,
                      active && { color: colors.accent },
                    ]}
                    numberOfLines={1}
                  >
                    {ex.name}
                  </Text>
                </Pressable>
              );
            })}
            <Pressable
              style={styles.exMiniCard}
              onPress={() => setSubTab('library')}
            >
              <Ionicons name="add-circle-outline" size={20} color={colors.accent} />
              <Text style={[styles.exMiniText, { color: colors.accent }]}>
                Biblioteca
              </Text>
            </Pressable>
          </ScrollView>

          {/* Hero Exercise Execution Card */}
          <Animated.View
            style={[
              styles.card,
              {
                opacity: exFadeAnim,
                transform: [{ translateX: exSlideAnim }],
              },
            ]}
          >
            <ExercisePoseViewer
              exerciseId={currentExercise.id}
              exerciseName={currentExercise.name}
              poseType={currentExercise.poseType}
              primaryMuscles={currentExercise.primaryMuscles}
              startDesc={currentExercise.start_desc}
              endDesc={currentExercise.end_desc}
              targetMusclesPrimary={currentExercise.target_muscles_primary}
              targetMusclesSecondary={currentExercise.target_muscles_secondary}
              size="hero"
              animated
            />

            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={styles.exTitle}>{currentExercise.name}</Text>
                <Text style={styles.exSubtitle}>
                  {targetSetsCount} series × {currentExercise.defaultRepRange} reps
                  {!currentExercise.isLoaded ? ' · Peso corporal' : ''}
                </Text>
              </View>
              <Pressable style={styles.swapIconBtn} onPress={handleSwapExercise}>
                <Ionicons
                  name="swap-horizontal-outline"
                  size={18}
                  color={colors.accent}
                />
              </Pressable>
            </View>

            {injuryConflicts.length > 0 ? (
              <View style={styles.warningBox}>
                <Ionicons name="shield-outline" size={18} color={colors.warning} />
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={styles.warningText}>
                    Alerta articular: involucra{' '}
                    {injuryConflicts.map((c) => INJURY_LABELS[c]).join(', ')}.
                  </Text>
                  {firstSafeAlt ? (
                    <Pressable
                      style={styles.safeSwapBtn}
                      onPress={() => {
                        setSelectedExId(firstSafeAlt.id);
                        setFeedback(`Alternativa segura: ${firstSafeAlt.name}`);
                        void triggerLightHaptic(state.settings.hapticsEnabled);
                      }}
                    >
                      <Text style={styles.safeSwapBtnText}>
                        Cambiar por alternativa segura ({firstSafeAlt.name})
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            ) : null}

            {/* Interactive Set Hexagons */}
            <View style={styles.hexRow}>
              {Array.from({ length: targetSetsCount }).map((_, idx) => (
                <SetHexagon
                  key={`${currentExercise.id}-hex-${idx}`}
                  filled={idx < completedSetsTodayForCurrent}
                  accent={colors.accent}
                  border={colors.borderActive}
                  surface={colors.surfaceElevated}
                  onPress={handleLogSet}
                />
              ))}
              <SetHexagon
                filled={false}
                isAdd
                accent={colors.accent}
                border={colors.border}
                surface={colors.bg}
                onPress={() => {
                  setExtraSetsMap((prev) => ({
                    ...prev,
                    [currentExercise.id]: (prev[currentExercise.id] ?? 0) + 1,
                  }));
                  void triggerLightHaptic(state.settings.hapticsEnabled);
                }}
              />
            </View>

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
                  false: colors.surfaceElevated,
                  true: colors.accent,
                }}
              />
            </View>

            <Pressable style={styles.primaryBtn} onPress={handleLogSet}>
              <Ionicons name="checkmark-circle" size={19} color={colors.bg} />
              <Text style={styles.primaryBtnText}>Registrar Serie</Text>
            </Pressable>

            {feedback ? <Text style={styles.feedback}>{feedback}</Text> : null}
          </Animated.View>

          {/* Compact Rest Timer */}
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>DESCANSO</Text>
              <Text style={styles.restClock}>{formatTimer(restRemaining)}</Text>
            </View>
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

          {/* Technical Exercise Guide */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>GUÍA TÉCNICA</Text>

            <View style={styles.proTipBox}>
              <Ionicons name="bulb-outline" size={18} color={colors.accent} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.proTipTitle}>CONSEJO PRO</Text>
                <Text style={styles.proTipText}>{currentExercise.proTip}</Text>
              </View>
            </View>

            <Text style={styles.label}>Cómo realizarlo</Text>
            <View style={{ gap: 8 }}>
              {currentExercise.howToSteps.map((step, idx) => (
                <View key={`step-${idx}`} style={styles.stepRow}>
                  <View style={styles.stepBadge}>
                    <Text style={styles.stepNum}>{idx + 1}</Text>
                  </View>
                  <Text style={styles.stepText}>{step}</Text>
                </View>
              ))}
            </View>

            <Text style={styles.label}>Grupos musculares</Text>
            <MuscleMapSvg
              primaryMuscles={currentExercise.primaryMuscles}
              secondaryMuscles={currentExercise.secondaryMuscles}
            />

            {alternatives.length > 0 ? (
              <>
                <Text style={styles.label}>Alternativas del ejercicio</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.exRow}
                >
                  {alternatives.map((alt) => (
                    <Pressable
                      key={alt.id}
                      style={styles.altCard}
                      onPress={() => {
                        setSelectedExId(alt.id);
                        setFeedback(`Cambiado a: ${alt.name}`);
                        void triggerLightHaptic(state.settings.hapticsEnabled);
                      }}
                    >
                      <ExercisePoseViewer
                        exerciseId={alt.id}
                        poseType={alt.poseType}
                        primaryMuscles={alt.primaryMuscles}
                        size="compact"
                        animated={false}
                      />
                      <Text style={styles.altName} numberOfLines={2}>
                        {alt.name}
                      </Text>
                      <Text style={styles.altMeta}>
                        {alt.primaryMuscles.map((m) => MUSCLE_LABELS[m]).join(', ')}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </>
            ) : null}
          </View>

          {/* Exercise Trends */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>TENDENCIAS DE ESTE EJERCICIO</Text>
            <View style={styles.metricsGrid}>
              <View style={styles.metricBox}>
                <Text style={styles.metricLabel}>VECES</Text>
                <Text style={styles.metricValue}>{exerciseTrends.timesLogged}</Text>
              </View>
              <View style={styles.metricBox}>
                <Text style={styles.metricLabel}>SERIES</Text>
                <Text style={styles.metricValue}>{exerciseTrends.totalSets}</Text>
              </View>
              <View style={styles.metricBox}>
                <Text style={styles.metricLabel}>REPS</Text>
                <Text style={styles.metricValue}>{exerciseTrends.totalReps}</Text>
              </View>
              <View style={styles.metricBox}>
                <Text style={styles.metricLabel}>MEJOR e1RM</Text>
                <Text style={[styles.metricValue, { color: colors.accent }]}>
                  {exerciseTrends.bestE1RM > 0
                    ? `${exerciseTrends.bestE1RM}`
                    : '—'}
                </Text>
              </View>
            </View>
          </View>

          {/* Stall Check */}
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
                      color={colors.warning}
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
        </Animated.View>
      ) : null}

      {/* ==================== TAB 2: PROGRAMAS POR RANGO ==================== */}
      {subTab === 'programs' ? (
        <Animated.View
          style={{
            gap: theme.spacing.lg,
            opacity: tabAnim,
            transform: [
              {
                translateY: tabAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [10, 0],
                }),
              },
            ],
          }}
        >
          <View style={styles.rowBetween}>
            <View>
              <Text style={styles.sectionTitle}>PROGRAMAS DE RANGO</Text>
              <Text style={styles.mutedText}>
                Rango actual: {state.player.rank} · E → S
              </Text>
            </View>
            <Pressable
              style={styles.viewAllBtn}
              onPress={() => {
                setShowAllProgramsGrid((v) => !v);
                void triggerLightHaptic(state.settings.hapticsEnabled);
              }}
            >
              <Text style={styles.viewAllText}>
                {showAllProgramsGrid ? 'Vista por Rango' : 'Ver Todo'}
              </Text>
            </Pressable>
          </View>

          {showAllProgramsGrid ? (
            <View style={styles.programGrid}>
              {TRAINING_PROGRAMS.map((prog) => {
                const unlocked = isProgramUnlocked(prog, state.player.rank);
                const rankColor = colors.ranks[prog.rank];
                return (
                  <Pressable
                    key={prog.id}
                    style={styles.programGridItem}
                    onPress={() => openProgramDetail(prog)}
                  >
                    <ProgramCardArt
                      programId={prog.id}
                      rank={prog.rank}
                      variant="card"
                      locked={!unlocked}
                    />
                    <View style={styles.cardTextOverlay} pointerEvents="none">
                      <View style={[styles.rankTagPill, { borderColor: rankColor }]}>
                        <Text style={[styles.rankTagText, { color: rankColor }]}>
                          RANK {prog.rank}
                        </Text>
                      </View>
                      <Text style={styles.posterTitle} numberOfLines={2}>
                        {prog.name.toUpperCase()}
                      </Text>
                      <Text style={styles.posterMeta}>
                        {prog.daysPerWeek}×/sem · {prog.equipmentHint}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ) : (
            rankedProgramGroups.map((group) => {
              const rankColor = colors.ranks[group.rank];
              return (
                <View key={group.rank} style={{ gap: 10 }}>
                  <View style={styles.rowBetween}>
                    <View style={styles.rowGap}>
                      <View
                        style={[styles.rankDot, { backgroundColor: rankColor }]}
                      />
                      <Text style={[styles.rankSectionTitle, { color: rankColor }]}>
                        RANGO {group.rank}
                      </Text>
                    </View>
                    <Pressable onPress={() => setShowAllProgramsGrid(true)}>
                      <Text style={styles.seeAllLink}>Ver Todo ›</Text>
                    </Pressable>
                  </View>

                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.rankCarousel}
                    contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
                  >
                    {group.programs.map((prog) => {
                      const unlocked = isProgramUnlocked(prog, state.player.rank);
                      return (
                        <Pressable
                          key={prog.id}
                          style={styles.posterCard}
                          onPress={() => openProgramDetail(prog)}
                        >
                          <ProgramCardArt
                            programId={prog.id}
                            rank={prog.rank}
                            variant="card"
                            locked={!unlocked}
                          />
                          <View style={styles.cardTextOverlay} pointerEvents="none">
                            <View
                              style={[
                                styles.rankTagPill,
                                { borderColor: rankColor },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.rankTagText,
                                  { color: rankColor },
                                ]}
                              >
                                RANK {prog.rank} · {prog.daysPerWeek}×/SEM
                              </Text>
                            </View>
                            <Text style={styles.posterTitle} numberOfLines={2}>
                              {prog.name.toUpperCase()}
                            </Text>
                            <Text style={styles.posterMeta}>
                              {prog.equipmentHint}
                            </Text>
                          </View>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </View>
              );
            })
          )}
        </Animated.View>
      ) : null}

      {/* ==================== TAB 3: BIBLIOTECA ==================== */}
      {subTab === 'library' ? (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            BIBLIOTECA ({libraryResults.length})
          </Text>
          <View style={styles.searchWrap}>
            <Ionicons name="search-outline" size={17} color={colors.accent} />
            <TextInput
              style={styles.searchInput}
              placeholder="Buscar ejercicio o músculo..."
              placeholderTextColor={colors.textMuted}
              value={libQuery}
              onChangeText={setLibQuery}
            />
            {libQuery.length > 0 ? (
              <Pressable onPress={() => setLibQuery('')} hitSlop={8}>
                <Ionicons
                  name="close-circle"
                  size={17}
                  color={colors.textSecondary}
                />
              </Pressable>
            ) : null}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.exRow}
          >
            {MUSCLE_FILTERS.map((f) => (
              <Pressable
                key={f.key}
                style={[styles.chip, libMuscle === f.key && styles.chipActive]}
                onPress={() => setLibMuscle(f.key)}
              >
                <Text
                  style={[
                    styles.chipText,
                    libMuscle === f.key && styles.chipTextActive,
                  ]}
                >
                  {f.label}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          {userInjuries.length > 0 ? (
            <Pressable
              style={[
                styles.chip,
                onlySafeLib && {
                  borderColor: colors.success,
                  backgroundColor: 'rgba(34, 229, 139, 0.14)',
                },
                { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6 },
              ]}
              onPress={() => {
                setOnlySafeLib((v) => !v);
                void triggerLightHaptic(state.settings.hapticsEnabled);
              }}
            >
              <Ionicons
                name={onlySafeLib ? 'shield-checkmark' : 'shield-outline'}
                size={14}
                color={onlySafeLib ? colors.success : colors.textSecondary}
              />
              <Text
                style={[
                  styles.chipText,
                  onlySafeLib && { color: colors.success },
                ]}
              >
                {onlySafeLib ? 'Solo seguros (activo)' : 'Mostrar todos'}
              </Text>
            </Pressable>
          ) : null}

          {libraryResults.map((ex) => {
            const conflicts = getExerciseInjuryConflicts(ex, userInjuries);
            return (
              <Pressable
                key={ex.id}
                style={styles.libRow}
                onPress={() => {
                  setSelectedExId(ex.id);
                  setSubTab('session');
                  void triggerLightHaptic(state.settings.hapticsEnabled);
                }}
              >
                <ExercisePoseViewer
                  exerciseId={ex.id}
                  poseType={ex.poseType}
                  primaryMuscles={ex.primaryMuscles}
                  size="mini"
                  animated={false}
                />
                <View style={{ flex: 1, gap: 2 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={styles.libName}>{ex.name}</Text>
                    {conflicts.length > 0 ? (
                      <View style={styles.cautionBadge}>
                        <Text style={styles.cautionText}>Precaución</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={styles.libMeta}>
                    {ex.target_muscles_primary.join(', ')} ·{' '}
                    {ex.defaultSets}×{ex.defaultRepRange}
                  </Text>
                </View>
                <View style={styles.openLibBadge}>
                  <Text style={styles.openLibText}>Ver / Entrenar</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {/* ==================== TAB 4: BIOMETRÍA ==================== */}
      {subTab === 'biometrics' ? (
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

          <View style={styles.inputRow}>
            <View style={styles.inputCol}>
              <Text style={styles.label}>Peso objetivo (kg)</Text>
              <TextInput
                style={styles.input}
                keyboardType="decimal-pad"
                placeholder="Ej. 68"
                placeholderTextColor={colors.textMuted}
                value={targetWeightInput}
                onChangeText={setTargetWeightInput}
              />
            </View>
            <View style={styles.inputCol}>
              <Text style={styles.label}>Factor actividad</Text>
              <TextInput
                style={styles.input}
                keyboardType="decimal-pad"
                value={activityInput}
                onChangeText={setActivityInput}
              />
            </View>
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

          <View style={styles.calorieHero}>
            <View style={styles.rowGap}>
              <Ionicons name="flame" size={20} color={colors.accent} />
              <Text style={styles.calorieHeroEyebrow}>
                TU OBJETIVO CALÓRICO
              </Text>
            </View>
            <Text style={styles.calorieHeroNumber}>
              {bioSummary.targetCalories.toLocaleString('es-ES')} kcal
            </Text>
            <Text style={styles.calorieHeroSub}>
              {bioSummary.targetWeightDeltaKg !== null &&
              bioSummary.estimatedWeeksToTarget !== null
                ? bioSummary.estimatedWeeksToTarget === 0
                  ? 'Estás en tu rango de peso objetivo.'
                  : `${bioSummary.targetWeightDeltaKg > 0 ? '+' : ''}${bioSummary.targetWeightDeltaKg} kg hasta la meta · ~${bioSummary.estimatedWeeksToTarget} semanas`
                : bioSummary.weeklyWeightTrendKg !== null
                  ? `Tendencia actual: ${bioSummary.weeklyWeightTrendKg > 0 ? '+' : ''}${bioSummary.weeklyWeightTrendKg} kg/sem`
                  : 'al día'}
            </Text>
          </View>

          <View style={styles.macrosCard}>
            <Text style={styles.label}>MACROS DIARIOS SUGERIDOS</Text>
            <View style={styles.macrosRow}>
              <View style={styles.macroBox}>
                <Text style={[styles.macroName, { color: '#38bdf8' }]}>
                  PROTEÍNA
                </Text>
                <Text style={styles.macroGrams}>
                  {bioSummary.macros.proteinG}g
                </Text>
                <Text style={styles.macroPct}>
                  {bioSummary.macros.proteinPct}%
                </Text>
                <View style={styles.macroTrack}>
                  <View
                    style={[
                      styles.macroFill,
                      {
                        width: `${bioSummary.macros.proteinPct}%`,
                        backgroundColor: '#38bdf8',
                      },
                    ]}
                  />
                </View>
              </View>
              <View style={styles.macroBox}>
                <Text style={[styles.macroName, { color: '#22e58b' }]}>
                  CARBOS
                </Text>
                <Text style={styles.macroGrams}>
                  {bioSummary.macros.carbsG}g
                </Text>
                <Text style={styles.macroPct}>
                  {bioSummary.macros.carbsPct}%
                </Text>
                <View style={styles.macroTrack}>
                  <View
                    style={[
                      styles.macroFill,
                      {
                        width: `${bioSummary.macros.carbsPct}%`,
                        backgroundColor: '#22e58b',
                      },
                    ]}
                  />
                </View>
              </View>
              <View style={styles.macroBox}>
                <Text style={[styles.macroName, { color: '#f59e0b' }]}>
                  GRASAS
                </Text>
                <Text style={styles.macroGrams}>
                  {bioSummary.macros.fatG}g
                </Text>
                <Text style={styles.macroPct}>
                  {bioSummary.macros.fatPct}%
                </Text>
                <View style={styles.macroTrack}>
                  <View
                    style={[
                      styles.macroFill,
                      {
                        width: `${bioSummary.macros.fatPct}%`,
                        backgroundColor: '#f59e0b',
                      },
                    ]}
                  />
                </View>
              </View>
            </View>
          </View>

          <BmiScaleBar
            bmi={bioSummary.bmi}
            category={bioSummary.bmiCategory}
            scaleRatio={bioSummary.bmiScaleRatio}
            textColor={colors.textSecondary}
            mutedColor={colors.textMuted}
            markerColor={colors.text}
          />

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
              <Text style={styles.metricLabel}>AJUSTE TEND.</Text>
              <Text style={[styles.metricValue, { color: colors.accent }]}>
                {bioSummary.trendAdjustmentKcal > 0 ? '+' : ''}
                {bioSummary.trendAdjustmentKcal}
              </Text>
              <Text style={styles.metricSub}>kcal/día</Text>
            </View>
          </View>

          <View style={styles.proTipBox}>
            <Ionicons name="sparkles-outline" size={18} color={colors.accent} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.proTipTitle}>TIP DEL SISTEMA</Text>
              <Text style={styles.proTipText}>{bioSummary.nutritionTip}</Text>
            </View>
          </View>

          <Pressable style={styles.secondaryBtnFull} onPress={handleSaveBio}>
            <Text style={styles.secondaryBtnText}>
              Guardar biometría y peso de hoy
            </Text>
          </Pressable>

          {bioFeedback ? <Text style={styles.feedback}>{bioFeedback}</Text> : null}
        </View>
      ) : null}

      {/* Full-Screen Program Detail Modal */}
      <Modal
        visible={detailProgram !== null}
        animationType="slide"
        onRequestClose={() => setDetailProgram(null)}
      >
        {detailProgram ? (
          (() => {
            const unlocked = isProgramUnlocked(detailProgram, state.player.rank);
            const rankColor = colors.ranks[detailProgram.rank];
            const firstDay = detailProgram.days[0];
            return (
              <View style={styles.detailModalRoot}>
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={{ paddingBottom: 110 }}
                >
                  <View style={{ position: 'relative' }}>
                    <ProgramCardArt
                      programId={detailProgram.id}
                      rank={detailProgram.rank}
                      variant="hero"
                      locked={!unlocked}
                    />
                    <Pressable
                      style={styles.detailCloseBtn}
                      onPress={() => setDetailProgram(null)}
                    >
                      <Ionicons name="close" size={22} color="#f8fafc" />
                    </Pressable>
                  </View>

                  <View style={styles.detailBody}>
                    <View
                      style={[
                        styles.rankTagPill,
                        { borderColor: rankColor, alignSelf: 'flex-start' },
                      ]}
                    >
                      <Text style={[styles.rankTagText, { color: rankColor }]}>
                        RANGO {detailProgram.rank} · {detailProgram.equipmentHint}
                      </Text>
                    </View>
                    <Text style={styles.detailHeroTitle}>
                      {detailProgram.name.toUpperCase()}
                    </Text>
                    <Text style={styles.bodyText}>{detailProgram.subtitle}</Text>

                    <Text style={styles.label}>FRECUENCIA SEMANAL</Text>
                    <View style={styles.chipRow}>
                      {([3, 4, 5] as const).map((freq) => (
                        <Pressable
                          key={freq}
                          style={[
                            styles.chip,
                            selectedFreq === freq && styles.chipActive,
                          ]}
                          onPress={() => setSelectedFreq(freq)}
                        >
                          <Text
                            style={[
                              styles.chipText,
                              selectedFreq === freq && styles.chipTextActive,
                            ]}
                          >
                            {freq}× / sem
                          </Text>
                        </Pressable>
                      ))}
                    </View>

                    <Text style={styles.label}>DÍAS DEL PROGRAMA</Text>
                    <View style={{ gap: 12 }}>
                      {detailProgram.days.map((day) => (
                        <View
                          key={`${detailProgram.id}-modal-d${day.dayNumber}`}
                          style={styles.dayBox}
                        >
                          <View style={styles.rowBetween}>
                            <Text style={styles.dayTitle}>
                              Día {day.dayNumber}: {day.title}
                            </Text>
                            <Text style={styles.dayXp}>+{day.xpBonus} XP</Text>
                          </View>

                          <View style={{ gap: 8 }}>
                            {day.slots.map((slot) => {
                              const ex = getExerciseById(slot.exerciseId);
                              return (
                                <View
                                  key={`${day.dayNumber}-${slot.exerciseId}`}
                                  style={styles.detailSlotRow}
                                >
                                  {ex ? (
                                    <ExercisePoseViewer
                                      exerciseId={ex.id}
                                      poseType={ex.poseType}
                                      primaryMuscles={ex.primaryMuscles}
                                      size="mini"
                                      animated={false}
                                    />
                                  ) : null}
                                  <View style={{ flex: 1 }}>
                                    <Text style={styles.libName}>
                                      {ex?.name ?? slot.exerciseId}
                                    </Text>
                                    <Text style={styles.libMeta}>
                                      {slot.sets} series × {slot.reps} reps
                                    </Text>
                                  </View>
                                </View>
                              );
                            })}
                          </View>

                          {unlocked ? (
                            <Pressable
                              style={styles.secondaryBtnFull}
                              onPress={() =>
                                handleStartProgramDay(detailProgram.name, day)
                              }
                            >
                              <Text style={styles.secondaryBtnText}>
                                Iniciar Día {day.dayNumber}
                              </Text>
                            </Pressable>
                          ) : null}
                        </View>
                      ))}
                    </View>
                  </View>
                </ScrollView>

                <View style={styles.detailFooter}>
                  {unlocked && firstDay ? (
                    <Pressable
                      style={styles.primaryBtn}
                      onPress={() =>
                        handleStartProgramDay(detailProgram.name, firstDay)
                      }
                    >
                      <Ionicons name="play" size={18} color={colors.bg} />
                      <Text style={styles.primaryBtnText}>
                        Iniciar Programa ({selectedFreq}×/sem)
                      </Text>
                    </Pressable>
                  ) : (
                    <View style={styles.lockedFooterBtn}>
                      <Ionicons
                        name="lock-closed"
                        size={16}
                        color={colors.textSecondary}
                      />
                      <Text style={styles.lockedFooterText}>
                        Requiere Rango {detailProgram.rank} para desbloquear
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            );
          })()
        ) : null}
      </Modal>

      <SystemGeneratingOverlay
        visible={generating}
        title="GENERANDO..."
        subtitle="Inicializando secuencia de entrenamiento..."
      />
    </ScrollView>
  );
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.bg,
    },
    content: {
      padding: theme.spacing.lg,
      gap: theme.spacing.md,
      paddingBottom: theme.spacing.xxl,
    },
    tabRow: {
      flexDirection: 'row',
      gap: 6,
    },
    subTab: {
      flex: 1,
      paddingVertical: 8,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      alignItems: 'center',
    },
    subTabActive: {
      backgroundColor: colors.accent,
      borderColor: colors.accent,
    },
    subTabText: {
      fontSize: 11,
      fontWeight: '800',
      color: colors.textSecondary,
    },
    subTabTextActive: {
      color: colors.bg,
    },
    sessionBar: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderColor: colors.glowBorder,
      borderWidth: 1,
      borderRadius: theme.radius.md,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: 8,
    },
    rowGap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    sessionClock: {
      ...theme.typography.mono,
      color: colors.text,
      fontSize: 14,
    },
    sessionMiniBtn: {
      backgroundColor: colors.accent,
      borderRadius: theme.radius.pill,
      padding: 5,
    },
    sessionResetBtn: {
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: theme.radius.pill,
      padding: 4,
    },
    programTagRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      backgroundColor: colors.primarySoft,
      borderColor: colors.glowBorder,
      borderWidth: 1,
      borderRadius: theme.radius.sm,
      paddingHorizontal: 10,
      paddingVertical: 6,
    },
    programTagText: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.textAccent,
    },
    clearQueueText: {
      fontSize: 11,
      fontWeight: '800',
      color: colors.danger,
    },
    card: {
      backgroundColor: colors.surface,
      borderColor: colors.glowBorder,
      borderWidth: 1,
      borderRadius: theme.radius.lg,
      padding: theme.spacing.lg,
      gap: theme.spacing.md,
    },
    programLockedCard: {
      opacity: 0.78,
      borderColor: colors.border,
    },
    rowBetween: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 8,
    },
    sectionTitle: {
      ...theme.typography.heading,
      color: colors.text,
    },
    badgeText: {
      ...theme.typography.mono,
      fontSize: 11,
      color: colors.textAccent,
    },
    label: {
      ...theme.typography.label,
      color: colors.textMuted,
    },
    bodyText: {
      ...theme.typography.body,
      color: colors.textSecondary,
    },
    exRow: {
      gap: theme.spacing.xs,
    },
    exChip: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: theme.radius.pill,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: 7,
      backgroundColor: colors.surfaceElevated,
    },
    exTitle: {
      fontSize: 18,
      fontWeight: '900',
      color: colors.text,
    },
    exSubtitle: {
      fontSize: 12,
      color: colors.textAccent,
      marginTop: 2,
    },
    swapIconBtn: {
      width: 38,
      height: 38,
      borderRadius: 19,
      borderWidth: 1,
      borderColor: colors.borderActive,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    hexRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      alignItems: 'center',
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
      borderColor: colors.accent,
      backgroundColor: colors.primarySoft,
    },
    chipText: {
      ...theme.typography.mono,
      color: colors.textSecondary,
    },
    chipTextActive: {
      color: colors.textAccent,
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
      backgroundColor: colors.surfaceElevated,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: theme.radius.md,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: 8,
      color: colors.text,
      fontSize: 14,
    },
    e1rmBox: {
      minWidth: 78,
      backgroundColor: colors.surfaceElevated,
      borderColor: colors.glowBorder,
      borderWidth: 1,
      borderRadius: theme.radius.md,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.sm,
    },
    e1rmValue: {
      ...theme.typography.mono,
      color: colors.accent,
      marginTop: 2,
    },
    primaryBtn: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      gap: theme.spacing.xs,
      backgroundColor: colors.accent,
      borderRadius: theme.radius.md,
      paddingVertical: 11,
    },
    primaryBtnText: {
      fontSize: 14,
      fontWeight: '800',
      color: colors.bg,
    },
    secondaryBtn: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: theme.radius.md,
      paddingHorizontal: theme.spacing.lg,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: colors.surfaceElevated,
    },
    secondaryBtnFull: {
      borderWidth: 1,
      borderColor: colors.borderActive,
      borderRadius: theme.radius.md,
      paddingVertical: 10,
      alignItems: 'center',
      backgroundColor: colors.surfaceElevated,
    },
    secondaryBtnText: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.text,
    },
    btnRow: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
    },
    restClock: {
      fontSize: 22,
      fontWeight: '900',
      color: colors.accent,
    },
    proTipBox: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
      backgroundColor: colors.primarySoft,
      borderColor: colors.borderActive,
      borderWidth: 1,
      borderRadius: theme.radius.md,
      padding: 12,
    },
    proTipTitle: {
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 1.3,
      color: colors.accent,
    },
    proTipText: {
      fontSize: 13,
      lineHeight: 18,
      color: colors.text,
    },
    stepRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 8,
    },
    stepBadge: {
      width: 22,
      height: 22,
      borderRadius: 11,
      backgroundColor: colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 1,
    },
    stepNum: {
      fontSize: 11,
      fontWeight: '900',
      color: colors.bg,
    },
    stepText: {
      flex: 1,
      fontSize: 13,
      lineHeight: 19,
      color: colors.textSecondary,
    },
    altCard: {
      width: 150,
      backgroundColor: colors.surfaceElevated,
      borderColor: colors.glowBorder,
      borderWidth: 1,
      borderRadius: theme.radius.md,
      padding: 10,
      gap: 4,
    },
    altName: {
      fontSize: 12,
      fontWeight: '800',
      color: colors.text,
    },
    altMeta: {
      fontSize: 10,
      color: colors.textAccent,
    },
    feedback: {
      ...theme.typography.body,
      color: colors.success,
    },
    mutedText: {
      ...theme.typography.body,
      color: colors.textMuted,
    },
    successText: {
      ...theme.typography.body,
      color: colors.success,
    },
    warningBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      backgroundColor: 'rgba(245, 184, 46, 0.14)',
      borderColor: colors.warning,
      borderWidth: 1,
      borderRadius: theme.radius.md,
      padding: theme.spacing.sm,
    },
    warningText: {
      flex: 1,
      fontSize: 12,
      color: colors.warning,
      fontWeight: '600',
    },
    stallItem: {
      backgroundColor: colors.surfaceElevated,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: theme.radius.md,
      padding: theme.spacing.sm,
    },
    stallName: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.text,
    },
    stallReason: {
      fontSize: 12,
      color: colors.textSecondary,
    },
    progName: {
      fontSize: 18,
      fontWeight: '900',
      color: colors.text,
    },
    lockPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: colors.surfaceElevated,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: theme.radius.pill,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    lockText: {
      fontSize: 10,
      fontWeight: '700',
      color: colors.textSecondary,
    },
    dayBox: {
      backgroundColor: colors.surfaceElevated,
      borderColor: colors.glowBorder,
      borderWidth: 1,
      borderRadius: theme.radius.md,
      padding: 12,
      gap: 6,
    },
    dayTitle: {
      fontSize: 14,
      fontWeight: '800',
      color: colors.text,
    },
    dayXp: {
      ...theme.typography.mono,
      color: colors.accent,
    },
    slotText: {
      fontSize: 12,
      color: colors.textSecondary,
    },
    searchWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.surfaceElevated,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: theme.radius.md,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    searchInput: {
      flex: 1,
      color: colors.text,
      fontSize: 14,
      paddingVertical: 0,
    },
    libRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
      backgroundColor: colors.surfaceElevated,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: theme.radius.md,
      padding: 12,
    },
    libName: {
      fontSize: 14,
      fontWeight: '800',
      color: colors.text,
    },
    libMeta: {
      fontSize: 11,
      color: colors.textSecondary,
    },
    openLibBadge: {
      backgroundColor: colors.primarySoft,
      borderColor: colors.borderActive,
      borderWidth: 1,
      borderRadius: theme.radius.sm,
      paddingHorizontal: 9,
      paddingVertical: 6,
    },
    openLibText: {
      fontSize: 11,
      fontWeight: '800',
      color: colors.textAccent,
    },
    metricsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
    },
    metricBox: {
      width: '48%',
      backgroundColor: colors.surfaceElevated,
      borderColor: colors.glowBorder,
      borderWidth: 1,
      borderRadius: theme.radius.md,
      padding: theme.spacing.md,
      alignItems: 'center',
    },
    metricLabel: {
      ...theme.typography.label,
      color: colors.textMuted,
    },
    metricValue: {
      fontSize: 22,
      fontWeight: '800',
      color: colors.text,
      marginTop: 2,
    },
    metricSub: {
      fontSize: 11,
      color: colors.textSecondary,
      marginTop: 2,
    },
    calorieHero: {
      backgroundColor: colors.primarySoft,
      borderColor: colors.accent,
      borderWidth: 1.4,
      borderRadius: theme.radius.lg,
      paddingVertical: theme.spacing.lg,
      paddingHorizontal: theme.spacing.md,
      alignItems: 'center',
      gap: 4,
    },
    calorieHeroEyebrow: {
      ...theme.typography.label,
      color: colors.textAccent,
      letterSpacing: 1.4,
    },
    calorieHeroNumber: {
      fontSize: 34,
      fontWeight: '900',
      color: colors.text,
      marginTop: 2,
    },
    calorieHeroSub: {
      fontSize: 12,
      color: colors.textAccent,
      textAlign: 'center',
    },
    macrosCard: {
      gap: 8,
    },
    macrosRow: {
      flexDirection: 'row',
      gap: 8,
    },
    macroBox: {
      flex: 1,
      backgroundColor: colors.surfaceElevated,
      borderColor: colors.glowBorder,
      borderWidth: 1,
      borderRadius: theme.radius.md,
      padding: 10,
      gap: 3,
      alignItems: 'center',
    },
    macroName: {
      fontSize: 9,
      fontWeight: '900',
      letterSpacing: 1,
    },
    macroGrams: {
      fontSize: 18,
      fontWeight: '900',
      color: colors.text,
    },
    macroPct: {
      fontSize: 10,
      color: colors.textSecondary,
    },
    macroTrack: {
      width: '100%',
      height: 5,
      borderRadius: 999,
      backgroundColor: colors.bg,
      overflow: 'hidden',
      marginTop: 2,
    },
    macroFill: {
      height: '100%',
      borderRadius: 999,
    },
    safeSwapBtn: {
      alignSelf: 'flex-start',
      borderWidth: 1,
      borderColor: colors.warning,
      borderRadius: theme.radius.sm,
      backgroundColor: colors.surface,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    safeSwapBtnText: {
      fontSize: 11,
      fontWeight: '800',
      color: colors.warning,
    },
    cautionBadge: {
      borderWidth: 1,
      borderColor: colors.warning,
      borderRadius: 4,
      backgroundColor: 'rgba(245, 158, 11, 0.14)',
      paddingHorizontal: 5,
      paddingVertical: 1,
    },
    cautionText: {
      fontSize: 9,
      fontWeight: '800',
      color: colors.warning,
    },
    exMiniCard: {
      width: 92,
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: theme.radius.md,
      padding: 6,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
    },
    exMiniCardActive: {
      borderColor: colors.accent,
      backgroundColor: colors.primarySoft,
    },
    exMiniText: {
      fontSize: 10,
      fontWeight: '700',
      color: colors.textSecondary,
      textAlign: 'center',
    },
    viewAllBtn: {
      borderWidth: 1,
      borderColor: colors.glowBorder,
      backgroundColor: colors.primarySoft,
      borderRadius: theme.radius.pill,
      paddingHorizontal: 12,
      paddingVertical: 6,
    },
    viewAllText: {
      fontSize: 11,
      fontWeight: '800',
      color: colors.accent,
    },
    rankDot: {
      width: 10,
      height: 10,
      borderRadius: 5,
    },
    rankSectionTitle: {
      fontSize: 15,
      fontWeight: '900',
      letterSpacing: 1.4,
    },
    seeAllLink: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.textAccent,
    },
    rankCarousel: {
      marginHorizontal: -theme.spacing.lg,
    },
    posterCard: {
      width: 204,
      height: 266,
      borderRadius: 16,
      overflow: 'hidden',
      position: 'relative',
    },
    programGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
    },
    programGridItem: {
      width: '48%',
      height: 238,
      borderRadius: 16,
      overflow: 'hidden',
      position: 'relative',
    },
    cardTextOverlay: {
      position: 'absolute',
      left: 12,
      right: 12,
      bottom: 12,
      gap: 4,
      zIndex: 5,
    },
    rankTagPill: {
      alignSelf: 'flex-start',
      borderWidth: 1,
      borderRadius: 6,
      paddingHorizontal: 7,
      paddingVertical: 2,
      backgroundColor: 'rgba(5, 8, 20, 0.78)',
    },
    rankTagText: {
      fontSize: 9,
      fontWeight: '900',
      letterSpacing: 1,
    },
    posterTitle: {
      fontSize: 17,
      fontWeight: '900',
      color: '#f8fafc',
      letterSpacing: 0.4,
    },
    posterMeta: {
      fontSize: 10,
      fontWeight: '600',
      color: '#cbd5e1',
    },
    detailModalRoot: {
      flex: 1,
      backgroundColor: colors.bg,
    },
    detailCloseBtn: {
      position: 'absolute',
      top: 42,
      right: 16,
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: 'rgba(5, 8, 20, 0.78)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.22)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    detailBody: {
      padding: theme.spacing.lg,
      gap: theme.spacing.md,
    },
    detailHeroTitle: {
      fontSize: 28,
      fontWeight: '900',
      color: colors.text,
      letterSpacing: 0.8,
    },
    detailSlotRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: colors.bg,
      borderRadius: theme.radius.sm,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 6,
    },
    detailFooter: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      padding: theme.spacing.lg,
      backgroundColor: colors.surface,
      borderTopWidth: 1,
      borderTopColor: colors.glowBorder,
    },
    lockedFooterBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: colors.surfaceElevated,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: theme.radius.md,
      paddingVertical: 13,
    },
    lockedFooterText: {
      fontSize: 13,
      fontWeight: '800',
      color: colors.textSecondary,
    },
  });
