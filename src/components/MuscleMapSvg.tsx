import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { useTheme } from '../hooks';
import { MUSCLE_LABELS, type MuscleGroup } from '../lib';

interface MuscleMapSvgProps {
  primaryMuscles: readonly MuscleGroup[];
  secondaryMuscles: readonly MuscleGroup[];
}

export function MuscleMapSvg({
  primaryMuscles,
  secondaryMuscles,
}: MuscleMapSvgProps) {
  const { colors } = useTheme();
  const primarySet = new Set<MuscleGroup>(primaryMuscles);
  const secondarySet = new Set<MuscleGroup>(secondaryMuscles);

  const fillFor = (group: MuscleGroup) => {
    if (primarySet.has(group)) return colors.accent;
    if (secondarySet.has(group)) return colors.accent;
    return '#1a243b';
  };

  const opacityFor = (group: MuscleGroup) => {
    if (primarySet.has(group)) return 0.92;
    if (secondarySet.has(group)) return 0.34;
    return 0.85;
  };

  const strokeFor = (group: MuscleGroup) => {
    if (primarySet.has(group)) return colors.textAccent;
    if (secondarySet.has(group)) return colors.accent;
    return '#2f3f66';
  };

  return (
    <View style={styles.wrap}>
      <View
        style={[
          styles.canvasBox,
          { backgroundColor: colors.bg, borderColor: colors.glowBorder },
        ]}
      >
        <Svg width="100%" height={175} viewBox="0 0 260 175">
          {/* Labels */}
          <SvgText x="65" y="14" fontSize="9" fontWeight="bold" fill={colors.textMuted} textAnchor="middle">
            FRONTAL
          </SvgText>
          <SvgText x="195" y="14" fontSize="9" fontWeight="bold" fill={colors.textMuted} textAnchor="middle">
            TRASERA
          </SvgText>

          {/* FRONT SILHOUETTE */}
          <G transform="translate(15, 18)">
            <Circle cx="50" cy="14" r="10" fill="#131c31" stroke="#32456e" strokeWidth="1.2" />
            {/* Shoulders */}
            <Circle cx="28" cy="36" r="8" fill={fillFor('hombros')} fillOpacity={opacityFor('hombros')} stroke={strokeFor('hombros')} strokeWidth="1.1" />
            <Circle cx="72" cy="36" r="8" fill={fillFor('hombros')} fillOpacity={opacityFor('hombros')} stroke={strokeFor('hombros')} strokeWidth="1.1" />
            {/* Chest */}
            <Rect x="34" y="29" width="15" height="17" rx="4" fill={fillFor('pecho')} fillOpacity={opacityFor('pecho')} stroke={strokeFor('pecho')} strokeWidth="1.1" />
            <Rect x="51" y="29" width="15" height="17" rx="4" fill={fillFor('pecho')} fillOpacity={opacityFor('pecho')} stroke={strokeFor('pecho')} strokeWidth="1.1" />
            {/* Biceps */}
            <Rect x="19" y="45" width="9" height="24" rx="4.5" fill={fillFor('biceps')} fillOpacity={opacityFor('biceps')} stroke={strokeFor('biceps')} strokeWidth="1.1" />
            <Rect x="72" y="45" width="9" height="24" rx="4.5" fill={fillFor('biceps')} fillOpacity={opacityFor('biceps')} stroke={strokeFor('biceps')} strokeWidth="1.1" />
            {/* Forearms (neutral) */}
            <Rect x="16" y="71" width="8" height="22" rx="4" fill="#131c31" stroke="#32456e" strokeWidth="1" />
            <Rect x="76" y="71" width="8" height="22" rx="4" fill="#131c31" stroke="#32456e" strokeWidth="1" />
            {/* Core / Abs */}
            <Rect x="37" y="48" width="26" height="29" rx="5" fill={fillFor('core')} fillOpacity={opacityFor('core')} stroke={strokeFor('core')} strokeWidth="1.1" />
            {/* Quads */}
            <Path d="M35 80 L48 80 L46 118 L34 118 Z" fill={fillFor('cuadriceps')} fillOpacity={opacityFor('cuadriceps')} stroke={strokeFor('cuadriceps')} strokeWidth="1.1" />
            <Path d="M52 80 L65 80 L66 118 L54 118 Z" fill={fillFor('cuadriceps')} fillOpacity={opacityFor('cuadriceps')} stroke={strokeFor('cuadriceps')} strokeWidth="1.1" />
            {/* Shins */}
            <Rect x="35" y="121" width="11" height="26" rx="4" fill="#131c31" stroke="#32456e" strokeWidth="1" />
            <Rect x="54" y="121" width="11" height="26" rx="4" fill="#131c31" stroke="#32456e" strokeWidth="1" />
          </G>

          {/* Divider line */}
          <Path d="M130 22 L130 162" stroke={colors.border} strokeWidth="1" strokeDasharray="3 3" />

          {/* BACK SILHOUETTE */}
          <G transform="translate(145, 18)">
            <Circle cx="50" cy="14" r="10" fill="#131c31" stroke="#32456e" strokeWidth="1.2" />
            {/* Rear Shoulders */}
            <Circle cx="28" cy="36" r="8" fill={fillFor('hombros')} fillOpacity={opacityFor('hombros')} stroke={strokeFor('hombros')} strokeWidth="1.1" />
            <Circle cx="72" cy="36" r="8" fill={fillFor('hombros')} fillOpacity={opacityFor('hombros')} stroke={strokeFor('hombros')} strokeWidth="1.1" />
            {/* Upper/Mid Back */}
            <Path d="M33 29 L67 29 L62 72 L38 72 Z" fill={fillFor('espalda')} fillOpacity={opacityFor('espalda')} stroke={strokeFor('espalda')} strokeWidth="1.1" />
            {/* Triceps */}
            <Rect x="19" y="45" width="9" height="24" rx="4.5" fill={fillFor('triceps')} fillOpacity={opacityFor('triceps')} stroke={strokeFor('triceps')} strokeWidth="1.1" />
            <Rect x="72" y="45" width="9" height="24" rx="4.5" fill={fillFor('triceps')} fillOpacity={opacityFor('triceps')} stroke={strokeFor('triceps')} strokeWidth="1.1" />
            {/* Forearms */}
            <Rect x="16" y="71" width="8" height="22" rx="4" fill="#131c31" stroke="#32456e" strokeWidth="1" />
            <Rect x="76" y="71" width="8" height="22" rx="4" fill="#131c31" stroke="#32456e" strokeWidth="1" />
            {/* Glutes */}
            <Rect x="34" y="74" width="15" height="16" rx="6" fill={fillFor('gluteos')} fillOpacity={opacityFor('gluteos')} stroke={strokeFor('gluteos')} strokeWidth="1.1" />
            <Rect x="51" y="74" width="15" height="16" rx="6" fill={fillFor('gluteos')} fillOpacity={opacityFor('gluteos')} stroke={strokeFor('gluteos')} strokeWidth="1.1" />
            {/* Hamstrings */}
            <Path d="M35 92 L48 92 L46 119 L35 119 Z" fill={fillFor('isquios')} fillOpacity={opacityFor('isquios')} stroke={strokeFor('isquios')} strokeWidth="1.1" />
            <Path d="M52 92 L65 92 L65 119 L54 119 Z" fill={fillFor('isquios')} fillOpacity={opacityFor('isquios')} stroke={strokeFor('isquios')} strokeWidth="1.1" />
            {/* Calves */}
            <Rect x="35" y="122" width="11" height="26" rx="5" fill={fillFor('pantorrillas')} fillOpacity={opacityFor('pantorrillas')} stroke={strokeFor('pantorrillas')} strokeWidth="1.1" />
            <Rect x="54" y="122" width="11" height="26" rx="5" fill={fillFor('pantorrillas')} fillOpacity={opacityFor('pantorrillas')} stroke={strokeFor('pantorrillas')} strokeWidth="1.1" />
          </G>
        </Svg>
      </View>

      <View style={styles.legendWrap}>
        <View style={styles.chipGroup}>
          <View style={[styles.dot, { backgroundColor: colors.accent }]} />
          <Text style={[styles.legendText, { color: colors.text }]}>
            Primarios:{' '}
            <Text style={{ color: colors.textAccent, fontWeight: '700' }}>
              {primaryMuscles.map((m) => MUSCLE_LABELS[m]).join(', ')}
            </Text>
          </Text>
        </View>
        {secondaryMuscles.length > 0 ? (
          <View style={styles.chipGroup}>
            <View
              style={[
                styles.dot,
                { backgroundColor: colors.accent, opacity: 0.4 },
              ]}
            />
            <Text style={[styles.legendText, { color: colors.textSecondary }]}>
              Secundarios:{' '}
              {secondaryMuscles.map((m) => MUSCLE_LABELS[m]).join(', ')}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 8,
  },
  canvasBox: {
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 6,
    alignItems: 'center',
  },
  legendWrap: {
    gap: 4,
  },
  chipGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 12,
    flex: 1,
  },
});
