import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Svg, {
  Circle,
  Line,
  Polygon,
  Polyline,
  Text as SvgText,
} from 'react-native-svg';
import { HunterEmblem } from '../components/HunterEmblem';
import {
  triggerLightHaptic,
  triggerSuccessHaptic,
  useTheme,
} from '../hooks';
import {
  INJURY_LABELS,
  buildOnboardingProjection,
  calculateCalorieTarget,
  getTodayIsoDate,
  type BiologicalSex,
  type EquipmentProfile,
  type FitnessLevel,
  type InjuryArea,
  type OnboardingInput,
  type PlayerRole,
  type SystemState,
  type TrainingGoal,
  type WeekdayIndex,
} from '../lib';
import { theme, type ThemePalette } from '../theme';

interface OnboardingScreenProps {
  state: SystemState;
  isRevisit?: boolean;
  onComplete: (input: Omit<OnboardingInput, 'todayIso'>) => {
    ok: boolean;
    message: string;
  };
  onDismiss: () => void;
}

const TOTAL_STEPS = 6;

const GOAL_OPTIONS: ReadonlyArray<{
  key: TrainingGoal;
  label: string;
  desc: string;
}> = [
  { key: 'cut', label: 'Definición', desc: 'Perder grasa manteniendo músculo' },
  { key: 'recomp', label: 'Recomposición', desc: 'Mejorar composición sin bajar mucho peso' },
  { key: 'lean_build', label: 'Volumen limpio', desc: 'Ganar masa muscular gradualmente' },
  { key: 'strength', label: 'Fuerza', desc: 'Subir cargas e índice e1RM' },
  { key: 'endurance', label: 'Resistencia', desc: 'Capacidad aeróbica y ritmo diario' },
];

const LEVEL_OPTIONS: ReadonlyArray<{
  key: FitnessLevel;
  label: string;
  desc: string;
}> = [
  { key: 'beginner', label: 'Principiante', desc: 'Menos de 6 meses o retomando' },
  { key: 'intermediate', label: 'Intermedio', desc: '6 meses a 2 años entrenando' },
  { key: 'advanced', label: 'Avanzado', desc: 'Más de 2 años con técnica sólida' },
];

const ACTIVITY_PRESETS: ReadonlyArray<{
  value: number;
  label: string;
  desc: string;
}> = [
  { value: 1.2, label: 'Sedentario', desc: 'Trabajo sentado, poco movimiento' },
  { value: 1.375, label: 'Ligero', desc: 'Ejercicio suave 1–3 días/sem' },
  { value: 1.55, label: 'Moderado', desc: 'Entreno 3–5 días/sem' },
  { value: 1.725, label: 'Activo', desc: 'Entreno intenso 6 días/sem' },
  { value: 1.9, label: 'Muy activo', desc: 'Trabajo físico o doble sesión' },
];

const INJURY_OPTIONS: readonly InjuryArea[] = [
  'rodillas',
  'espalda_baja',
  'hombros',
  'impacto',
];

const EQUIPMENT_OPTIONS: ReadonlyArray<{
  key: EquipmentProfile;
  label: string;
}> = [
  { key: 'bodyweight', label: 'Peso corporal' },
  { key: 'minimal', label: 'Mínimo (bandas/barra)' },
  { key: 'dumbbells', label: 'Mancuernas' },
  { key: 'barbell', label: 'Barra y discos' },
  { key: 'cables', label: 'Poleas' },
  { key: 'machines', label: 'Máquinas' },
  { key: 'full_gym', label: 'Gimnasio completo' },
];

const WEEKDAY_TOGGLES: ReadonlyArray<{ day: WeekdayIndex; short: string }> = [
  { day: 1, short: 'L' },
  { day: 2, short: 'M' },
  { day: 3, short: 'X' },
  { day: 4, short: 'J' },
  { day: 5, short: 'V' },
  { day: 6, short: 'S' },
  { day: 0, short: 'D' },
];

export function OnboardingScreen({
  state,
  isRevisit = false,
  onComplete,
  onDismiss,
}: OnboardingScreenProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const baseBio = state.player.biometrics ?? {
    sex: 'male' as BiologicalSex,
    age: 25,
    heightCm: 175,
    weightKg: 72,
    activityFactor: 1.55,
    goal: 'recomp' as TrainingGoal,
  };

  const [step, setStep] = useState(0);
  const [name, setName] = useState(state.player.name);
  const [sex, setSex] = useState<BiologicalSex>(baseBio.sex);
  const [role, setRole] = useState<PlayerRole>(state.player.role);
  const [goal, setGoal] = useState<TrainingGoal>(baseBio.goal);
  const [fitnessLevel, setFitnessLevel] = useState<FitnessLevel>(
    state.player.fitnessLevel ?? 'beginner',
  );
  const [activityFactor, setActivityFactor] = useState<number>(
    baseBio.activityFactor,
  );
  const [ageInput, setAgeInput] = useState(String(baseBio.age));
  const [heightInput, setHeightInput] = useState(String(baseBio.heightCm));
  const [weightInput, setWeightInput] = useState(String(baseBio.weightKg));
  const [targetWeightInput, setTargetWeightInput] = useState(
    baseBio.targetWeightKg ? String(baseBio.targetWeightKg) : '',
  );
  const [injuries, setInjuries] = useState<InjuryArea[]>(
    state.player.injuries ? [...state.player.injuries] : [],
  );
  const [equipmentProfile, setEquipmentProfile] = useState<EquipmentProfile>(
    state.player.equipmentProfile,
  );
  const [trainingDays, setTrainingDays] = useState<WeekdayIndex[]>(
    state.settings.trainingDays && state.settings.trainingDays.length > 0
      ? [...state.settings.trainingDays]
      : [1, 2, 3, 4, 5, 6],
  );

  const parsedAge = Number(ageInput) || 25;
  const parsedHeight = Number(heightInput) || 175;
  const parsedWeight = Number(weightInput.replace(',', '.')) || 72;
  const parsedTargetWeight = Number(targetWeightInput.replace(',', '.'));
  const cleanTargetWeight =
    targetWeightInput.trim().length > 0 &&
    Number.isFinite(parsedTargetWeight) &&
    parsedTargetWeight > 0
      ? parsedTargetWeight
      : undefined;

  const liveBio = useMemo(
    () =>
      calculateCalorieTarget({
        sex,
        age: parsedAge,
        heightCm: parsedHeight,
        weightKg: parsedWeight,
        targetWeightKg: cleanTargetWeight,
        activityFactor,
        goal,
      }),
    [sex, parsedAge, parsedHeight, parsedWeight, cleanTargetWeight, activityFactor, goal],
  );

  const projection = useMemo(
    () =>
      buildOnboardingProjection({
        name: name.trim() || 'Cazador',
        role,
        sex,
        age: parsedAge,
        heightCm: parsedHeight,
        weightKg: parsedWeight,
        targetWeightKg: cleanTargetWeight,
        activityFactor,
        goal,
        fitnessLevel,
        equipmentProfile,
        injuries,
        trainingDays,
        todayIso: getTodayIsoDate(),
      }),
    [
      name,
      role,
      sex,
      parsedAge,
      parsedHeight,
      parsedWeight,
      cleanTargetWeight,
      activityFactor,
      goal,
      fitnessLevel,
      equipmentProfile,
      injuries,
      trainingDays,
    ],
  );

  const toggleInjury = (area: InjuryArea) => {
    setInjuries((prev) =>
      prev.includes(area) ? prev.filter((i) => i !== area) : [...prev, area],
    );
    void triggerLightHaptic(state.settings.hapticsEnabled);
  };

  const toggleDay = (day: WeekdayIndex) => {
    setTrainingDays((prev) => {
      if (prev.includes(day)) {
        return prev.length > 1 ? prev.filter((d) => d !== day) : prev;
      }
      return [...prev, day].sort((a, b) => a - b);
    });
    void triggerLightHaptic(state.settings.hapticsEnabled);
  };

  const handleFinish = () => {
    onComplete({
      name: name.trim() || 'Cazador',
      role,
      sex,
      age: parsedAge,
      heightCm: parsedHeight,
      weightKg: parsedWeight,
      targetWeightKg: cleanTargetWeight,
      activityFactor,
      goal,
      fitnessLevel,
      equipmentProfile,
      injuries,
      trainingDays,
    });
    void triggerSuccessHaptic(state.settings.hapticsEnabled);
  };

  const rankSvgWidth = 280;
  const rankSvgHeight = 128;
  const rankCoords = projection.projectedRankCurve.map((m, idx) => {
    const x = 30 + (idx / Math.max(1, projection.projectedRankCurve.length - 1)) * (rankSvgWidth - 60);
    const y = 98 - (m.score / 100) * 72;
    return { x, y, milestone: m };
  });
  const rankPolyline = rankCoords
    .map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`)
    .join(' ');
  const firstRc = rankCoords[0];
  const lastRc = rankCoords[rankCoords.length - 1];
  const rankArea =
    firstRc && lastRc
      ? `${firstRc.x.toFixed(1)},104 ${rankPolyline} ${lastRc.x.toFixed(1)},104`
      : '';

  return (
    <View style={styles.root}>
      {/* Header Progress */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.eyebrow}>DESPERTAR DEL CAZADOR</Text>
          <View style={styles.headerRight}>
            <Text style={styles.stepCounter}>
              Paso {step + 1} / {TOTAL_STEPS}
            </Text>
            <Pressable
              onPress={onDismiss}
              hitSlop={8}
              style={styles.skipBtn}
            >
              <Text style={styles.skipText}>
                {isRevisit ? 'Cerrar' : 'Omitir'}
              </Text>
            </Pressable>
          </View>
        </View>
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${Math.round(((step + 1) / TOTAL_STEPS) * 100)}%` },
            ]}
          />
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* STEP 1: IDENTIDAD Y OBJETIVO */}
        {step === 0 ? (
          <View style={styles.card}>
            <View style={styles.centerHero}>
              <HunterEmblem
                accentColor={colors.accent}
                bgColor={colors.bg}
                glowBorder={colors.glowBorder}
                size={76}
              />
              <Text style={styles.title}>Configura tu Sistema</Text>
              <Text style={styles.subtitle}>
                100% offline, gratis y adaptado a tu cuerpo y equipo.
              </Text>
            </View>

            <Text style={styles.label}>¿Cómo te llamamos?</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej. Cazador"
              placeholderTextColor={colors.textMuted}
              value={name}
              onChangeText={setName}
            />

            <Text style={styles.label}>Sexo biológico (para BMR)</Text>
            <View style={styles.rowGap}>
              {(['male', 'female'] as const).map((item) => (
                <Pressable
                  key={item}
                  style={[
                    styles.choiceHalf,
                    sex === item && styles.choiceActive,
                  ]}
                  onPress={() => setSex(item)}
                >
                  <Text
                    style={[
                      styles.choiceTitle,
                      sex === item && styles.choiceTitleActive,
                    ]}
                  >
                    {item === 'male' ? 'Hombre' : 'Mujer'}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.label}>Enfoque diario</Text>
            <View style={styles.rowGap}>
              <Pressable
                style={[
                  styles.choiceHalf,
                  role === 'general' && styles.choiceActive,
                ]}
                onPress={() => setRole('general')}
              >
                <Text
                  style={[
                    styles.choiceTitle,
                    role === 'general' && styles.choiceTitleActive,
                  ]}
                >
                  General (Cardio)
                </Text>
              </Pressable>
              <Pressable
                style={[
                  styles.choiceHalf,
                  role === 'student' && styles.choiceActive,
                ]}
                onPress={() => setRole('student')}
              >
                <Text
                  style={[
                    styles.choiceTitle,
                    role === 'student' && styles.choiceTitleActive,
                  ]}
                >
                  Estudiante
                </Text>
              </Pressable>
            </View>

            <Text style={styles.label}>Objetivo principal</Text>
            <View style={{ gap: 8 }}>
              {GOAL_OPTIONS.map((opt) => {
                const active = goal === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    style={[styles.optionCard, active && styles.choiceActive]}
                    onPress={() => setGoal(opt.key)}
                  >
                    <Text
                      style={[
                        styles.choiceTitle,
                        active && styles.choiceTitleActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                    <Text style={styles.optionDesc}>{opt.desc}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        {/* STEP 2: NIVEL Y ACTIVIDAD */}
        {step === 1 ? (
          <View style={styles.card}>
            <Text style={styles.title}>Nivel y Actividad</Text>
            <Text style={styles.subtitle}>
              Esto calibra tu proyección a 90 días y tu gasto calórico diario.
            </Text>

            <Text style={styles.label}>Experiencia entrenando</Text>
            <View style={{ gap: 8 }}>
              {LEVEL_OPTIONS.map((opt) => {
                const active = fitnessLevel === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    style={[styles.optionCard, active && styles.choiceActive]}
                    onPress={() => setFitnessLevel(opt.key)}
                  >
                    <Text
                      style={[
                        styles.choiceTitle,
                        active && styles.choiceTitleActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                    <Text style={styles.optionDesc}>{opt.desc}</Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.label}>Actividad semanal</Text>
            <View style={{ gap: 8 }}>
              {ACTIVITY_PRESETS.map((preset) => {
                const active = Math.abs(activityFactor - preset.value) < 0.01;
                return (
                  <Pressable
                    key={preset.value}
                    style={[styles.optionCard, active && styles.choiceActive]}
                    onPress={() => setActivityFactor(preset.value)}
                  >
                    <View style={styles.rowBetween}>
                      <Text
                        style={[
                          styles.choiceTitle,
                          active && styles.choiceTitleActive,
                        ]}
                      >
                        {preset.label}
                      </Text>
                      <Text style={styles.factorBadge}>×{preset.value}</Text>
                    </View>
                    <Text style={styles.optionDesc}>{preset.desc}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        {/* STEP 3: BIOMETRÍA Y META */}
        {step === 2 ? (
          <View style={styles.card}>
            <Text style={styles.title}>Tus Medidas</Text>
            <Text style={styles.subtitle}>
              Calculamos tu IMC, calorías objetivo y reparto de macros en tiempo real.
            </Text>

            <View style={styles.rowGap}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.label}>Edad</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="number-pad"
                  value={ageInput}
                  onChangeText={setAgeInput}
                />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.label}>Estatura (cm)</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="decimal-pad"
                  value={heightInput}
                  onChangeText={setHeightInput}
                />
              </View>
            </View>

            <View style={styles.rowGap}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.label}>Peso actual (kg)</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="decimal-pad"
                  value={weightInput}
                  onChangeText={setWeightInput}
                />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.label}>Peso objetivo (kg)</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="decimal-pad"
                  placeholder="Opcional"
                  placeholderTextColor={colors.textMuted}
                  value={targetWeightInput}
                  onChangeText={setTargetWeightInput}
                />
              </View>
            </View>

            <View style={styles.livePreviewBox}>
              <View style={styles.previewCol}>
                <Text style={styles.previewLabel}>IMC ACTUAL</Text>
                <Text style={styles.previewVal}>{liveBio.bmi}</Text>
              </View>
              <View style={styles.previewDivider} />
              <View style={styles.previewCol}>
                <Text style={styles.previewLabel}>OBJETIVO KCAL</Text>
                <Text style={[styles.previewVal, { color: colors.accent }]}>
                  {liveBio.targetCalories}
                </Text>
              </View>
            </View>
          </View>
        ) : null}

        {/* STEP 4: LESIONES / PROTECCIÓN ARTICULAR */}
        {step === 3 ? (
          <View style={styles.card}>
            <Text style={styles.title}>Protección Articular</Text>
            <Text style={styles.subtitle}>
              Si tienes molestias, el Sistema te avisará y priorizará alternativas seguras.
            </Text>

            <Pressable
              style={[
                styles.optionCard,
                injuries.length === 0 && styles.choiceActive,
              ]}
              onPress={() => setInjuries([])}
            >
              <View style={styles.rowBetween}>
                <Text
                  style={[
                    styles.choiceTitle,
                    injuries.length === 0 && styles.choiceTitleActive,
                  ]}
                >
                  Ninguna molestia
                </Text>
                {injuries.length === 0 ? (
                  <Ionicons name="checkmark-circle" size={18} color={colors.accent} />
                ) : null}
              </View>
              <Text style={styles.optionDesc}>
                Acceso completo a los 25 ejercicios sin restricciones.
              </Text>
            </Pressable>

            {INJURY_OPTIONS.map((area) => {
              const active = injuries.includes(area);
              return (
                <Pressable
                  key={area}
                  style={[
                    styles.optionCard,
                    active && {
                      borderColor: colors.warning,
                      backgroundColor: 'rgba(245, 158, 11, 0.12)',
                    },
                  ]}
                  onPress={() => toggleInjury(area)}
                >
                  <View style={styles.rowBetween}>
                    <Text
                      style={[
                        styles.choiceTitle,
                        active && { color: colors.warning },
                      ]}
                    >
                      {INJURY_LABELS[area]}
                    </Text>
                    <Ionicons
                      name={active ? 'shield-checkmark' : 'shield-outline'}
                      size={18}
                      color={active ? colors.warning : colors.textMuted}
                    />
                  </View>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {/* STEP 5: EQUIPO Y DÍAS */}
        {step === 4 ? (
          <View style={styles.card}>
            <Text style={styles.title}>Equipo y Días</Text>
            <Text style={styles.subtitle}>
              Adaptamos misiones diarias, biblioteca y tus días de descanso.
            </Text>

            <Text style={styles.label}>Equipo disponible</Text>
            <View style={styles.chipWrap}>
              {EQUIPMENT_OPTIONS.map((opt) => {
                const active = equipmentProfile === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setEquipmentProfile(opt.key)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        active && styles.chipTextActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.label}>
              Días de entrenamiento ({trainingDays.length}/7)
            </Text>
            <View style={styles.daysRow}>
              {WEEKDAY_TOGGLES.map((item) => {
                const active = trainingDays.includes(item.day);
                return (
                  <Pressable
                    key={item.day}
                    style={[styles.dayCircle, active && styles.dayCircleActive]}
                    onPress={() => toggleDay(item.day)}
                  >
                    <Text
                      style={[
                        styles.dayCircleText,
                        active && styles.dayCircleTextActive,
                      ]}
                    >
                      {item.short}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={styles.optionDesc}>
              Los días apagados serán descanso automático sin penalización.
            </Text>
          </View>
        ) : null}

        {/* STEP 6: ANÁLISIS COMPLETO (90 DÍAS) */}
        {step === 5 ? (
          <View style={{ gap: theme.spacing.md }}>
            <View style={styles.card}>
              <View style={styles.completeHeader}>
                <Ionicons name="checkmark-circle" size={26} color={colors.success} />
                <Text style={styles.title}>Análisis completo</Text>
              </View>
              <Text style={styles.subtitle}>
                El Sistema proyecta tu progreso a 90 días:
              </Text>
              <View style={styles.goalDateBox}>
                <Text style={styles.goalDateLabel}>FECHA OBJETIVO</Text>
                <Text style={styles.goalDateValue}>
                  {projection.goalDateFormatted}
                </Text>
              </View>

              {/* Capacity Comparison */}
              <View style={styles.capBarsRow}>
                <View style={styles.capCol}>
                  <View style={styles.capTrack}>
                    <View
                      style={[
                        styles.capFill,
                        {
                          height: `${projection.currentCapacityPct}%`,
                          backgroundColor: colors.danger,
                        },
                      ]}
                    />
                  </View>
                  <Text style={styles.capPct}>
                    {projection.currentCapacityPct}%
                  </Text>
                  <Text style={styles.capLbl}>Actual</Text>
                </View>
                <View style={styles.capCol}>
                  <View style={styles.capTrack}>
                    <View
                      style={[
                        styles.capFill,
                        {
                          height: `${projection.potentialCapacityPct}%`,
                          backgroundColor: colors.success,
                        },
                      ]}
                    />
                  </View>
                  <Text style={[styles.capPct, { color: colors.success }]}>
                    {projection.potentialCapacityPct}%
                  </Text>
                  <Text style={styles.capLbl}>Potencial 90d</Text>
                </View>
              </View>
              <Text style={styles.gapNote}>
                Puedes desbloquear +{projection.wastedPotentialGapPct}% de tu capacidad física con constancia diaria.
              </Text>
            </View>

            {/* 2x2 Potential Stats */}
            <View style={styles.card}>
              <Text style={styles.label}>DESBLOQUEA TU POTENCIAL (90 DÍAS)</Text>
              <View style={styles.statGrid}>
                {projection.statComparisons.map((stat) => (
                  <View key={stat.key} style={styles.statCard}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.statCardLabel}>{stat.label}</Text>
                      <Text style={[styles.statCardVal, { color: colors.success }]}>
                        {stat.potentialScore}
                      </Text>
                    </View>
                    <Text style={styles.statCardNow}>
                      Hoy: {stat.currentScore} → Meta: {stat.potentialScore}
                    </Text>
                    <View style={styles.thickTrack}>
                      <View
                        style={[
                          styles.thickFill,
                          {
                            width: `${stat.potentialScore}%`,
                            backgroundColor: colors.success,
                          },
                        ]}
                      />
                    </View>
                  </View>
                ))}
              </View>
            </View>

            {/* Projected Rank Curve */}
            <View style={styles.card}>
              <Text style={styles.label}>PROYECCIÓN DE RANGO</Text>
              <Svg
                width="100%"
                height={rankSvgHeight}
                viewBox={`0 0 ${rankSvgWidth} ${rankSvgHeight}`}
              >
                <Line
                  x1={24}
                  y1={104}
                  x2={rankSvgWidth - 24}
                  y2={104}
                  stroke={colors.border}
                  strokeWidth="1"
                />
                {rankArea ? (
                  <Polygon points={rankArea} fill={colors.primarySoft} />
                ) : null}
                <Polyline
                  points={rankPolyline}
                  fill="none"
                  stroke={colors.accent}
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {rankCoords.map((c) => (
                  <Circle
                    key={c.milestone.label}
                    cx={c.x}
                    cy={c.y}
                    r={5}
                    fill={colors.accent}
                    stroke={colors.bg}
                    strokeWidth="2"
                  />
                ))}
                {rankCoords.map((c) => (
                  <SvgText
                    key={`rk-${c.milestone.label}`}
                    x={c.x}
                    y={c.y - 10}
                    fontSize="11"
                    fontWeight="bold"
                    fill={colors.textAccent}
                    textAnchor="middle"
                  >
                    {c.milestone.rank}
                  </SvgText>
                ))}
                {rankCoords.map((c) => (
                  <SvgText
                    key={`lb-${c.milestone.label}`}
                    x={c.x}
                    y={121}
                    fontSize="10"
                    fill={colors.textSecondary}
                    textAnchor="middle"
                  >
                    {c.milestone.label}
                  </SvgText>
                ))}
              </Svg>
            </View>

            {/* Summary Nutrition + Safety */}
            <View style={styles.card}>
              <Text style={styles.label}>TU PLAN INICIAL</Text>
              <View style={styles.summaryLine}>
                <Text style={styles.optionDesc}>Objetivo calórico</Text>
                <Text style={[styles.choiceTitle, { color: colors.accent }]}>
                  {projection.recommendedCalories} kcal/día
                </Text>
              </View>
              <View style={styles.summaryLine}>
                <Text style={styles.optionDesc}>Macros (P / C / G)</Text>
                <Text style={styles.choiceTitle}>
                  {projection.macros.proteinG}g / {projection.macros.carbsG}g /{' '}
                  {projection.macros.fatG}g
                </Text>
              </View>
              <View style={styles.summaryLine}>
                <Text style={styles.optionDesc}>Ejercicios seguros listos</Text>
                <Text style={[styles.choiceTitle, { color: colors.success }]}>
                  {projection.safeExercisesCount}
                </Text>
              </View>
            </View>
          </View>
        ) : null}
      </ScrollView>

      {/* Bottom Footer Buttons */}
      <View style={styles.footer}>
        {step > 0 ? (
          <Pressable
            style={styles.backBtn}
            onPress={() => {
              setStep((s) => Math.max(0, s - 1));
              void triggerLightHaptic(state.settings.hapticsEnabled);
            }}
          >
            <Text style={styles.backBtnText}>Atrás</Text>
          </Pressable>
        ) : null}

        {step < TOTAL_STEPS - 1 ? (
          <Pressable
            style={styles.nextBtn}
            onPress={() => {
              setStep((s) => Math.min(TOTAL_STEPS - 1, s + 1));
              void triggerLightHaptic(state.settings.hapticsEnabled);
            }}
          >
            <Text style={styles.nextBtnText}>Continuar</Text>
            <Ionicons name="arrow-forward" size={18} color={colors.bg} />
          </Pressable>
        ) : (
          <Pressable style={styles.nextBtn} onPress={handleFinish}>
            <Ionicons name="flash" size={18} color={colors.bg} />
            <Text style={styles.nextBtnText}>Empezar Mi Programa</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: colors.bg,
    },
    header: {
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.md,
      paddingBottom: theme.spacing.sm,
      gap: 8,
      borderBottomWidth: 1,
      borderBottomColor: colors.glowBorder,
      backgroundColor: colors.surface,
    },
    headerTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    eyebrow: {
      ...theme.typography.label,
      color: colors.accent,
    },
    headerRight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    stepCounter: {
      ...theme.typography.mono,
      fontSize: 11,
      color: colors.textSecondary,
    },
    skipBtn: {
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: theme.radius.sm,
      borderWidth: 1,
      borderColor: colors.border,
    },
    skipText: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.textSecondary,
    },
    progressTrack: {
      height: 6,
      backgroundColor: colors.surfaceElevated,
      borderRadius: 999,
      overflow: 'hidden',
    },
    progressFill: {
      height: '100%',
      backgroundColor: colors.accent,
      borderRadius: 999,
    },
    scroll: {
      flex: 1,
    },
    content: {
      padding: theme.spacing.lg,
      paddingBottom: theme.spacing.xxl,
    },
    card: {
      backgroundColor: colors.surface,
      borderColor: colors.glowBorder,
      borderWidth: 1,
      borderRadius: theme.radius.lg,
      padding: theme.spacing.lg,
      gap: theme.spacing.md,
    },
    centerHero: {
      alignItems: 'center',
      gap: 6,
      marginBottom: 4,
    },
    completeHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    title: {
      fontSize: 22,
      fontWeight: '900',
      color: colors.text,
      textAlign: 'center',
    },
    subtitle: {
      fontSize: 13,
      color: colors.textSecondary,
      textAlign: 'center',
      lineHeight: 18,
    },
    label: {
      ...theme.typography.label,
      color: colors.textMuted,
      marginTop: 4,
    },
    input: {
      backgroundColor: colors.surfaceElevated,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: theme.radius.md,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: 10,
      color: colors.text,
      fontSize: 14,
    },
    rowGap: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
    },
    rowBetween: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    choiceHalf: {
      flex: 1,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceElevated,
      borderRadius: theme.radius.md,
      paddingVertical: 12,
      alignItems: 'center',
    },
    optionCard: {
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceElevated,
      borderRadius: theme.radius.md,
      padding: theme.spacing.md,
      gap: 3,
    },
    choiceActive: {
      borderColor: colors.accent,
      backgroundColor: colors.primarySoft,
    },
    choiceTitle: {
      fontSize: 14,
      fontWeight: '800',
      color: colors.text,
    },
    choiceTitleActive: {
      color: colors.accent,
    },
    optionDesc: {
      fontSize: 12,
      color: colors.textSecondary,
    },
    factorBadge: {
      ...theme.typography.mono,
      color: colors.textAccent,
      fontSize: 12,
    },
    livePreviewBox: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.primarySoft,
      borderColor: colors.accent,
      borderWidth: 1,
      borderRadius: theme.radius.md,
      paddingVertical: 14,
      marginTop: 4,
    },
    previewCol: {
      flex: 1,
      alignItems: 'center',
      gap: 2,
    },
    previewDivider: {
      width: 1,
      height: 36,
      backgroundColor: colors.glowBorder,
    },
    previewLabel: {
      fontSize: 10,
      fontWeight: '800',
      color: colors.textSecondary,
      letterSpacing: 1,
    },
    previewVal: {
      fontSize: 24,
      fontWeight: '900',
      color: colors.text,
    },
    chipWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    chip: {
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceElevated,
      borderRadius: theme.radius.sm,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    chipActive: {
      borderColor: colors.accent,
      backgroundColor: colors.primarySoft,
    },
    chipText: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.textSecondary,
    },
    chipTextActive: {
      color: colors.accent,
    },
    daysRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: 6,
    },
    dayCircle: {
      flex: 1,
      aspectRatio: 1,
      maxWidth: 42,
      borderRadius: 21,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceElevated,
      alignItems: 'center',
      justifyContent: 'center',
    },
    dayCircleActive: {
      borderColor: colors.accent,
      backgroundColor: colors.accent,
    },
    dayCircleText: {
      fontSize: 12,
      fontWeight: '800',
      color: colors.textSecondary,
    },
    dayCircleTextActive: {
      color: colors.bg,
    },
    goalDateBox: {
      alignSelf: 'center',
      backgroundColor: colors.primarySoft,
      borderColor: colors.accent,
      borderWidth: 1,
      borderRadius: theme.radius.md,
      paddingHorizontal: 20,
      paddingVertical: 10,
      alignItems: 'center',
      gap: 2,
    },
    goalDateLabel: {
      fontSize: 9,
      fontWeight: '800',
      letterSpacing: 1.4,
      color: colors.textAccent,
    },
    goalDateValue: {
      fontSize: 17,
      fontWeight: '900',
      color: colors.text,
    },
    capBarsRow: {
      flexDirection: 'row',
      justifyContent: 'space-evenly',
      alignItems: 'flex-end',
      height: 150,
      marginTop: 6,
    },
    capCol: {
      alignItems: 'center',
      gap: 4,
    },
    capTrack: {
      width: 58,
      height: 112,
      borderRadius: 10,
      backgroundColor: colors.surfaceElevated,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: 'hidden',
      justifyContent: 'flex-end',
    },
    capFill: {
      width: '100%',
      borderRadius: 8,
    },
    capPct: {
      fontSize: 15,
      fontWeight: '900',
      color: colors.text,
    },
    capLbl: {
      fontSize: 11,
      color: colors.textSecondary,
    },
    gapNote: {
      fontSize: 12,
      color: colors.textAccent,
      textAlign: 'center',
    },
    statGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    statCard: {
      width: '48%',
      backgroundColor: colors.surfaceElevated,
      borderColor: colors.glowBorder,
      borderWidth: 1,
      borderRadius: theme.radius.md,
      padding: 10,
      gap: 5,
    },
    statCardLabel: {
      fontSize: 12,
      fontWeight: '800',
      color: colors.text,
    },
    statCardVal: {
      fontSize: 15,
      fontWeight: '900',
    },
    statCardNow: {
      fontSize: 10,
      color: colors.textSecondary,
    },
    thickTrack: {
      height: 10,
      borderRadius: 5,
      backgroundColor: colors.bg,
      overflow: 'hidden',
    },
    thickFill: {
      height: '100%',
      borderRadius: 5,
    },
    summaryLine: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 4,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    footer: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
      padding: theme.spacing.lg,
      backgroundColor: colors.surface,
      borderTopWidth: 1,
      borderTopColor: colors.glowBorder,
    },
    backBtn: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: theme.radius.md,
      paddingHorizontal: 18,
      paddingVertical: 13,
      justifyContent: 'center',
    },
    backBtnText: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.textSecondary,
    },
    nextBtn: {
      flex: 1,
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.accent,
      borderRadius: theme.radius.md,
      paddingVertical: 13,
    },
    nextBtnText: {
      fontSize: 14,
      fontWeight: '900',
      color: colors.bg,
    },
  });
