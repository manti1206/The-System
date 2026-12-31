import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polygon, Text as SvgText } from 'react-native-svg';
import { HunterEmblem } from '../components/HunterEmblem';
import { ProgressChartsSvg } from '../components/ProgressChartsSvg';
import { RankHexBadge } from '../components/RankHexBadge';
import { triggerLightHaptic, useTheme } from '../hooks';
import {
  DAILY_XP_CAP,
  RANK_TITLES,
  buildActivityChartSeries,
  buildVolumeChartSeries,
  buildWeightChartSeries,
  countUnlockedAchievements,
  evaluateAchievements,
  getLevelProgress,
  getTodayIsoDate,
  type ChartTimeRange,
  type PlayerStats,
  type StatKey,
  type SystemState,
} from '../lib';
import { theme, type ThemePalette } from '../theme';

interface StatusScreenProps {
  state: SystemState;
  onAllocateStat: (stat: StatKey) => { ok: boolean; message: string };
  onOpenCalendar: () => void;
}

const STAT_META: ReadonlyArray<{
  key: StatKey;
  label: string;
  desc: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  { key: 'STR', label: 'Fuerza (STR)', desc: 'Carga y empuje', icon: 'barbell-outline' },
  { key: 'VIT', label: 'Vitalidad (VIT)', desc: 'HP y resistencia', icon: 'heart-outline' },
  { key: 'AGI', label: 'Agilidad (AGI)', desc: 'Cardio y movilidad', icon: 'flash-outline' },
  { key: 'INT', label: 'Inteligencia (INT)', desc: 'MP y estudio', icon: 'bulb-outline' },
  { key: 'PER', label: 'Percepción (PER)', desc: 'Enfoque y disciplina', icon: 'eye-outline' },
];

const RADAR_KEYS: readonly StatKey[] = ['STR', 'VIT', 'AGI', 'INT', 'PER'];

function StatRadar({
  stats,
  colors,
}: {
  stats: PlayerStats;
  colors: ThemePalette;
}) {
  const cx = 100;
  const cy = 96;
  const maxR = 62;
  const maxVal = Math.max(
    25,
    ...RADAR_KEYS.map((k) => stats[k] + 4),
  );

  const pointFor = (idx: number, ratio: number) => {
    const angle = (Math.PI * 2 * idx) / RADAR_KEYS.length - Math.PI / 2;
    return {
      x: cx + Math.cos(angle) * maxR * ratio,
      y: cy + Math.sin(angle) * maxR * ratio,
    };
  };

  const ringPoints = (ratio: number) =>
    RADAR_KEYS.map((_, i) => {
      const p = pointFor(i, ratio);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    }).join(' ');

  const valuePoints = RADAR_KEYS.map((k, i) => {
    const ratio = Math.min(1, Math.max(0.15, stats[k] / maxVal));
    const p = pointFor(i, ratio);
    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  }).join(' ');

  return (
    <View style={{ alignItems: 'center' }}>
      <Svg width={200} height={190} viewBox="0 0 200 190">
        {[0.33, 0.66, 1].map((ring) => (
          <Polygon
            key={ring}
            points={ringPoints(ring)}
            fill="none"
            stroke={colors.glowBorder}
            strokeWidth="1"
          />
        ))}
        {RADAR_KEYS.map((_, i) => {
          const p = pointFor(i, 1);
          return (
            <Line
              key={`axis-${i}`}
              x1={cx}
              y1={cy}
              x2={p.x}
              y2={p.y}
              stroke={colors.border}
              strokeWidth="1"
            />
          );
        })}
        <Polygon
          points={valuePoints}
          fill={colors.primarySoft}
          stroke={colors.accent}
          strokeWidth="2"
        />
        {RADAR_KEYS.map((key, i) => {
          const ratio = Math.min(1, Math.max(0.15, stats[key] / maxVal));
          const dot = pointFor(i, ratio);
          return (
            <Circle
              key={`dot-${key}`}
              cx={dot.x}
              cy={dot.y}
              r="3"
              fill={colors.textAccent}
              stroke={colors.bg}
              strokeWidth="1"
            />
          );
        })}
        {RADAR_KEYS.map((key, i) => {
          const lbl = pointFor(i, 1.24);
          return (
            <SvgText
              key={`lbl-${key}`}
              x={lbl.x}
              y={lbl.y + 4}
              fontSize="10"
              fontWeight="bold"
              fill={colors.textAccent}
              textAnchor="middle"
            >
              {`${key} ${stats[key]}`}
            </SvgText>
          );
        })}
      </Svg>
    </View>
  );
}

export function StatusScreen({
  state,
  onAllocateStat,
  onOpenCalendar,
}: StatusScreenProps) {
  const { colors, isUrgent, urgentAccent } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const { player } = state;
  const [feedback, setFeedback] = useState<string | null>(null);
  const [chartMetric, setChartMetric] = useState<'weight' | 'volume' | 'activity'>('activity');
  const [chartRange, setChartRange] = useState<ChartTimeRange>('1M');
  const [selectedAchId, setSelectedAchId] = useState<string | null>(null);

  const xpProgress = getLevelProgress(player.level, player.xp);
  const hpRatio = player.maxHp > 0 ? Math.min(1, player.hp / player.maxHp) : 0;
  const mpRatio = player.maxMp > 0 ? Math.min(1, player.mp / player.maxMp) : 0;
  const rankColor = colors.ranks[player.rank];

  const todayIso = getTodayIsoDate();
  const chartPoints = useMemo(() => {
    if (chartMetric === 'weight') {
      return buildWeightChartSeries(state.weightLog, todayIso, chartRange);
    }
    if (chartMetric === 'volume') {
      return buildVolumeChartSeries(state.workouts, todayIso, chartRange);
    }
    return buildActivityChartSeries(
      state.workouts,
      state.focusSessions,
      state.quests,
      todayIso,
      chartRange,
    );
  }, [
    chartMetric,
    chartRange,
    state.weightLog,
    state.workouts,
    state.focusSessions,
    state.quests,
    todayIso,
  ]);

  const achievements = useMemo(() => evaluateAchievements(state), [state]);
  const unlockedAchCount = countUnlockedAchievements(achievements);
  const selectedAch =
    achievements.find((a) => a.id === selectedAchId) ??
    achievements.find((a) => a.unlocked) ??
    achievements[0] ??
    null;

  const dailyDone = state.quests.filter(
    (q) => q.isDaily && q.status === 'completed',
  ).length;
  const dailyTotal = state.quests.filter((q) => q.isDaily).length;

  const handleAllocate = (key: StatKey) => {
    const res = onAllocateStat(key);
    setFeedback(res.message);
    if (res.ok) {
      void triggerLightHaptic(state.settings.hapticsEnabled);
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View
        style={[
          styles.heroCard,
          isUrgent && { borderColor: urgentAccent },
        ]}
      >
        <View style={styles.heroHeader}>
          <HunterEmblem
            accentColor={isUrgent ? urgentAccent : colors.accent}
            bgColor={colors.bg}
            glowBorder={isUrgent ? `${urgentAccent}55` : colors.glowBorder}
            size={60}
          />
          <View style={styles.heroIdentity}>
            <Text style={styles.eyebrow}>ESTADO DEL JUGADOR</Text>
            <Text style={styles.playerName}>{player.name}</Text>
            <Text style={styles.titleText}>
              {player.activeTitle ?? RANK_TITLES[player.rank]}
            </Text>
          </View>
          <RankHexBadge
            label={player.rank}
            sublabel="RANGO"
            color={rankColor}
            bgColor={colors.surfaceElevated}
            borderColor={colors.glowBorder}
            size={66}
          />
        </View>

        <View style={styles.kpiRow}>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiLabel}>NIVEL</Text>
            <Text style={styles.kpiValue}>{player.level}</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiLabel}>ENTRENOS</Text>
            <Text style={[styles.kpiValue, { color: colors.textAccent }]}>
              {state.workouts.length}
            </Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiLabel}>RACHA</Text>
            <Text style={[styles.kpiValue, { color: colors.warning }]}>
              {player.streak}d
            </Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiLabel}>MONEDAS</Text>
            <Text style={[styles.kpiValue, { color: colors.gold }]}>
              {player.gold}
            </Text>
          </View>
        </View>

        <View style={styles.barGroup}>
          <View style={styles.barHeader}>
            <Text style={styles.barTitle}>XP</Text>
            <Text style={styles.barMeta}>
              {xpProgress.currentXp} / {xpProgress.requiredXp} XP
            </Text>
          </View>
          <View style={styles.barTrack}>
            <View
              style={[
                styles.barFill,
                {
                  width: `${Math.round(xpProgress.ratio * 100)}%`,
                  backgroundColor: colors.accent,
                },
              ]}
            />
          </View>
        </View>

        <View style={styles.vitalsRow}>
          <View style={styles.vitalCol}>
            <View style={styles.barHeader}>
              <Text style={styles.barTitle}>HP</Text>
              <Text style={styles.barMeta}>
                {player.hp}/{player.maxHp}
              </Text>
            </View>
            <View style={styles.barTrack}>
              <View
                style={[
                  styles.barFill,
                  {
                    width: `${Math.round(hpRatio * 100)}%`,
                    backgroundColor: colors.danger,
                  },
                ]}
              />
            </View>
          </View>

          <View style={styles.vitalCol}>
            <View style={styles.barHeader}>
              <Text style={styles.barTitle}>MP</Text>
              <Text style={styles.barMeta}>
                {player.mp}/{player.maxMp}
              </Text>
            </View>
            <View style={styles.barTrack}>
              <View
                style={[
                  styles.barFill,
                  {
                    width: `${Math.round(mpRatio * 100)}%`,
                    backgroundColor: colors.textAccent,
                  },
                ]}
              />
            </View>
          </View>
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>ATRIBUTOS Y RADAR</Text>
          <View style={styles.pointsBadge}>
            <Text style={styles.pointsText}>
              {player.statPoints} pts libres
            </Text>
          </View>
        </View>

        <StatRadar stats={player.stats} colors={colors} />

        {feedback ? <Text style={styles.feedbackText}>{feedback}</Text> : null}

        {STAT_META.map((item) => (
          <View key={item.key} style={styles.statRow}>
            <View style={styles.statLeft}>
              <Ionicons name={item.icon} size={18} color={colors.accent} />
              <View>
                <Text style={styles.statLabel}>{item.label}</Text>
                <Text style={styles.statDesc}>{item.desc}</Text>
              </View>
            </View>
            <View style={styles.statRight}>
              <Text style={styles.statValue}>{player.stats[item.key]}</Text>
              <Pressable
                style={[
                  styles.plusBtn,
                  player.statPoints <= 0 && styles.plusBtnDisabled,
                ]}
                disabled={player.statPoints <= 0}
                onPress={() => handleAllocate(item.key)}
              >
                <Text
                  style={[
                    styles.plusBtnText,
                    player.statPoints <= 0 && styles.plusBtnTextDisabled,
                  ]}
                >
                  +1
                </Text>
              </Pressable>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>PROGRESO Y GRÁFICOS</Text>
          <View style={styles.rangeRow}>
            {(['1M', '3M', '6M', 'ALL'] as const).map((r) => (
              <Pressable
                key={r}
                style={[styles.rangeChip, chartRange === r && styles.rangeChipActive]}
                onPress={() => {
                  setChartRange(r);
                  void triggerLightHaptic(state.settings.hapticsEnabled);
                }}
              >
                <Text
                  style={[
                    styles.rangeChipText,
                    chartRange === r && styles.rangeChipTextActive,
                  ]}
                >
                  {r === 'ALL' ? 'Todo' : r}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.metricTabsRow}>
          {(
            [
              { key: 'activity', label: 'Actividad' },
              { key: 'volume', label: 'Volumen (kg)' },
              { key: 'weight', label: 'Peso (kg)' },
            ] as const
          ).map((m) => (
            <Pressable
              key={m.key}
              style={[styles.metricTab, chartMetric === m.key && styles.metricTabActive]}
              onPress={() => {
                setChartMetric(m.key);
                void triggerLightHaptic(state.settings.hapticsEnabled);
              }}
            >
              <Text
                style={[
                  styles.metricTabText,
                  chartMetric === m.key && styles.metricTabTextActive,
                ]}
              >
                {m.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <ProgressChartsSvg
          points={chartPoints}
          unit={chartMetric === 'weight' ? 'kg' : chartMetric === 'volume' ? 'kg' : 'pts'}
          accentColor={colors.accent}
          fillSoft={colors.primarySoft}
          gridColor={colors.glowBorder}
          textColor={colors.textSecondary}
          emptyMessage={
            chartMetric === 'weight'
              ? 'Registra al menos 2 pesos en Entreno → Biometría para ver tu curva.'
              : chartMetric === 'volume'
                ? 'Registra entrenamientos en 2 días distintos para ver tu volumen.'
                : 'Completa misiones, sesiones o Pomodoro en 2 días distintos para graficar actividad.'
          }
        />
      </View>

      <View style={styles.card}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>LOGROS DEL CAZADOR</Text>
          <View style={styles.pointsBadge}>
            <Text style={styles.pointsText}>
              {unlockedAchCount} / {achievements.length}
            </Text>
          </View>
        </View>

        <View style={styles.achGrid}>
          {achievements.map((ach) => {
            const active = selectedAch?.id === ach.id;
            const tierColor = colors.ranks[ach.tier];
            return (
              <Pressable
                key={ach.id}
                style={[
                  styles.achCell,
                  active && styles.achCellActive,
                ]}
                onPress={() => {
                  setSelectedAchId(ach.id);
                  void triggerLightHaptic(state.settings.hapticsEnabled);
                }}
              >
                <RankHexBadge
                  label={ach.tier}
                  color={tierColor}
                  bgColor={ach.unlocked ? colors.primarySoft : colors.surfaceElevated}
                  borderColor={ach.unlocked ? tierColor : colors.border}
                  size={52}
                  locked={!ach.unlocked}
                />
                <Text
                  style={[
                    styles.achCellTitle,
                    !ach.unlocked && { color: colors.textMuted },
                  ]}
                  numberOfLines={2}
                >
                  {ach.unlocked ? ach.title : 'Desconocido'}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {selectedAch ? (
          <View style={styles.achDetailBox}>
            <View style={styles.sectionHeader}>
              <Text style={styles.achDetailTitle}>
                {selectedAch.unlocked ? selectedAch.title : 'Logro bloqueado'}
              </Text>
              <Text style={styles.barMeta}>
                {selectedAch.progress} / {selectedAch.target}
              </Text>
            </View>
            <Text style={styles.achDetailDesc}>
              {selectedAch.unlocked ? selectedAch.description : selectedAch.hint}
            </Text>
            <View style={styles.barTrack}>
              <View
                style={[
                  styles.barFill,
                  {
                    width: `${Math.min(100, Math.round((selectedAch.progress / Math.max(1, selectedAch.target)) * 100))}%`,
                    backgroundColor: selectedAch.unlocked
                      ? colors.success
                      : colors.accent,
                  },
                ]}
              />
            </View>
          </View>
        ) : null}
      </View>

      <View style={styles.card}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>RESUMEN DE HOY</Text>
          <Pressable style={styles.pointsBadge} onPress={onOpenCalendar}>
            <Text style={styles.pointsText}>Calendario ›</Text>
          </Pressable>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Misiones diarias</Text>
          <Text style={styles.summaryValue}>
            {dailyDone} / {dailyTotal}
          </Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Límite XP diario</Text>
          <Text style={styles.summaryValue}>
            {player.xpEarnedToday} / {DAILY_XP_CAP} XP
          </Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Mejor racha</Text>
          <Text style={styles.summaryValue}>{player.longestStreak} días</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Tiempo enfocado total</Text>
          <Text style={styles.summaryValue}>{state.totalFocusMinutes} min</Text>
        </View>
        {state.activeBossFight ? (
          <View style={styles.bossAlert}>
            <Ionicons name="skull-outline" size={16} color={colors.danger} />
            <Text style={styles.bossAlertText}>
              Boss Gate activo: completa sus tareas en Entreno, Enfoque y Misiones.
            </Text>
          </View>
        ) : null}
      </View>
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
      gap: theme.spacing.lg,
      paddingBottom: theme.spacing.xxl,
    },
    heroCard: {
      backgroundColor: colors.surface,
      borderColor: colors.glowBorder,
      borderWidth: 1.2,
      borderRadius: theme.radius.lg,
      padding: theme.spacing.lg,
      gap: theme.spacing.md,
    },
    heroHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    heroIdentity: {
      flex: 1,
      gap: 2,
    },
    eyebrow: {
      ...theme.typography.label,
      color: colors.textAccent,
    },
    playerName: {
      fontSize: 21,
      fontWeight: '900',
      letterSpacing: 1.2,
      color: colors.text,
    },
    titleText: {
      fontSize: 12,
      color: colors.textSecondary,
    },
    rankBadge: {
      minWidth: 62,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1.5,
      borderRadius: theme.radius.md,
      backgroundColor: colors.surfaceElevated,
      paddingVertical: theme.spacing.xs,
      paddingHorizontal: theme.spacing.sm,
    },
    rankLabel: {
      fontSize: 9,
      fontWeight: '700',
      letterSpacing: 1.4,
      color: colors.textMuted,
    },
    rankLetter: {
      fontSize: 26,
      fontWeight: '900',
    },
    kpiRow: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
    },
    kpiBox: {
      flex: 1,
      backgroundColor: colors.surfaceElevated,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: colors.glowBorder,
      paddingVertical: theme.spacing.sm,
      alignItems: 'center',
    },
    kpiLabel: {
      fontSize: 10,
      fontWeight: '700',
      letterSpacing: 1.2,
      color: colors.textMuted,
    },
    kpiValue: {
      fontSize: 18,
      fontWeight: '800',
      color: colors.text,
      marginTop: 2,
    },
    barGroup: {
      gap: 6,
    },
    vitalsRow: {
      flexDirection: 'row',
      gap: theme.spacing.md,
    },
    vitalCol: {
      flex: 1,
      gap: 6,
    },
    barHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    barTitle: {
      ...theme.typography.label,
      color: colors.textSecondary,
    },
    barMeta: {
      ...theme.typography.mono,
      color: colors.text,
    },
    barTrack: {
      height: 8,
      borderRadius: theme.radius.pill,
      backgroundColor: colors.surfaceElevated,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: colors.glowBorder,
    },
    barFill: {
      height: '100%',
      borderRadius: theme.radius.pill,
    },
    card: {
      backgroundColor: colors.surface,
      borderColor: colors.glowBorder,
      borderWidth: 1,
      borderRadius: theme.radius.lg,
      padding: theme.spacing.lg,
      gap: theme.spacing.md,
    },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    sectionTitle: {
      ...theme.typography.heading,
      color: colors.text,
    },
    pointsBadge: {
      backgroundColor: colors.primarySoft,
      borderColor: colors.glowBorder,
      borderWidth: 1,
      borderRadius: theme.radius.pill,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: 4,
    },
    pointsText: {
      ...theme.typography.mono,
      color: colors.textAccent,
    },
    feedbackText: {
      ...theme.typography.body,
      color: colors.success,
    },
    statRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: theme.spacing.xs,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    statLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      flex: 1,
    },
    statLabel: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.text,
    },
    statDesc: {
      fontSize: 12,
      color: colors.textMuted,
    },
    statRight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
    },
    statValue: {
      fontSize: 18,
      fontWeight: '800',
      color: colors.text,
      minWidth: 28,
      textAlign: 'right',
    },
    plusBtn: {
      backgroundColor: colors.accent,
      borderRadius: theme.radius.sm,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 6,
      minWidth: 40,
      alignItems: 'center',
    },
    plusBtnDisabled: {
      backgroundColor: colors.surfaceElevated,
      borderColor: colors.border,
      borderWidth: 1,
      opacity: 1,
    },
    plusBtnText: {
      fontSize: 12,
      fontWeight: '800',
      color: colors.bg,
    },
    plusBtnTextDisabled: {
      color: colors.textSecondary,
    },
    summaryRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    summaryLabel: {
      ...theme.typography.body,
      color: colors.textSecondary,
    },
    summaryValue: {
      ...theme.typography.mono,
      color: colors.text,
    },
    bossAlert: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      backgroundColor: 'rgba(255, 69, 96, 0.12)',
      borderColor: colors.danger,
      borderWidth: 1,
      borderRadius: theme.radius.md,
      padding: theme.spacing.sm,
    },
    bossAlertText: {
      flex: 1,
      fontSize: 12,
      color: colors.text,
    },
    rangeRow: {
      flexDirection: 'row',
      gap: 4,
    },
    rangeChip: {
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: theme.radius.sm,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceElevated,
    },
    rangeChipActive: {
      borderColor: colors.accent,
      backgroundColor: colors.primarySoft,
    },
    rangeChipText: {
      fontSize: 10,
      fontWeight: '700',
      color: colors.textSecondary,
    },
    rangeChipTextActive: {
      color: colors.accent,
    },
    metricTabsRow: {
      flexDirection: 'row',
      gap: 6,
    },
    metricTab: {
      flex: 1,
      paddingVertical: 7,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceElevated,
      alignItems: 'center',
    },
    metricTabActive: {
      borderColor: colors.accent,
      backgroundColor: colors.accent,
    },
    metricTabText: {
      fontSize: 11,
      fontWeight: '800',
      color: colors.textSecondary,
    },
    metricTabTextActive: {
      color: colors.bg,
    },
    achGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    achCell: {
      width: '31%',
      flexGrow: 1,
      alignItems: 'center',
      gap: 4,
      paddingVertical: 8,
      paddingHorizontal: 4,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceElevated,
    },
    achCellActive: {
      borderColor: colors.accent,
      backgroundColor: colors.primarySoft,
    },
    achCellTitle: {
      fontSize: 10,
      fontWeight: '700',
      color: colors.text,
      textAlign: 'center',
    },
    achDetailBox: {
      backgroundColor: colors.surfaceElevated,
      borderColor: colors.glowBorder,
      borderWidth: 1,
      borderRadius: theme.radius.md,
      padding: theme.spacing.md,
      gap: 6,
    },
    achDetailTitle: {
      fontSize: 13,
      fontWeight: '800',
      color: colors.textAccent,
    },
    achDetailDesc: {
      fontSize: 12,
      color: colors.textSecondary,
    },
  });
