import { useId } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, {
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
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
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  const bodyGradId = `mm-body-${uid}`;
  const shadowGradId = `mm-shd-${uid}`;
  const primaryGradId = `mm-pri-${uid}`;
  const secondaryGradId = `mm-sec-${uid}`;
  const stageGlowId = `mm-glow-${uid}`;

  const primarySet = new Set<MuscleGroup>(primaryMuscles);
  const secondarySet = new Set<MuscleGroup>(secondaryMuscles);

  const fillFor = (group: MuscleGroup) => {
    if (primarySet.has(group)) return `url(#${primaryGradId})`;
    if (secondarySet.has(group)) return `url(#${secondaryGradId})`;
    return `url(#${bodyGradId})`;
  };

  const strokeFor = (group: MuscleGroup) => {
    if (primarySet.has(group)) return colors.textAccent;
    if (secondarySet.has(group)) return colors.accent;
    return '#111827';
  };

  const strokeWidthFor = (group: MuscleGroup) => {
    if (primarySet.has(group)) return 1.25;
    if (secondarySet.has(group)) return 0.9;
    return 0.7;
  };

  return (
    <View style={styles.wrap}>
      <View
        style={[
          styles.canvasBox,
          { backgroundColor: '#05070e', borderColor: colors.glowBorder },
        ]}
      >
        <Svg width="100%" height={230} viewBox="0 0 280 230">
          <Defs>
            <LinearGradient id={bodyGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#e5e7eb" />
              <Stop offset="36%" stopColor="#9ca3af" />
              <Stop offset="76%" stopColor="#374151" />
              <Stop offset="100%" stopColor="#111827" />
            </LinearGradient>
            <LinearGradient id={shadowGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#6b7280" />
              <Stop offset="55%" stopColor="#374151" />
              <Stop offset="100%" stopColor="#111827" />
            </LinearGradient>
            <LinearGradient id={primaryGradId} x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor={colors.textAccent} stopOpacity="1" />
              <Stop offset="45%" stopColor={colors.accent} stopOpacity="0.96" />
              <Stop offset="100%" stopColor={colors.accent} stopOpacity="0.72" />
            </LinearGradient>
            <LinearGradient id={secondaryGradId} x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor={colors.textAccent} stopOpacity="0.52" />
              <Stop offset="100%" stopColor={colors.accent} stopOpacity="0.28" />
            </LinearGradient>
            <RadialGradient id={stageGlowId} cx="50%" cy="48%" r="48%">
              <Stop offset="0%" stopColor={colors.accent} stopOpacity="0.16" />
              <Stop offset="65%" stopColor={colors.accent} stopOpacity="0.04" />
              <Stop offset="100%" stopColor="#05070e" stopOpacity="0" />
            </RadialGradient>
          </Defs>

          {/* Subtle ambient stage glow */}
          <Ellipse cx="72" cy="116" rx="58" ry="86" fill={`url(#${stageGlowId})`} />
          <Ellipse cx="208" cy="116" rx="58" ry="86" fill={`url(#${stageGlowId})`} />
          <Ellipse cx="72" cy="204" rx="34" ry="5" fill={colors.accent} fillOpacity="0.16" />
          <Ellipse cx="208" cy="204" rx="34" ry="5" fill={colors.accent} fillOpacity="0.16" />

          {/* Labels */}
          <SvgText
            x="72"
            y="14"
            fontSize="9"
            fontWeight="bold"
            letterSpacing="1.6"
            fill={colors.textSecondary}
            textAnchor="middle"
          >
            FRONTAL
          </SvgText>
          <SvgText
            x="208"
            y="14"
            fontSize="9"
            fontWeight="bold"
            letterSpacing="1.6"
            fill={colors.textSecondary}
            textAnchor="middle"
          >
            TRASERA
          </SvgText>

          {/* Center divider */}
          <Line
            x1="140"
            y1="20"
            x2="140"
            y2="212"
            stroke={colors.glowBorder}
            strokeWidth="1"
            strokeDasharray="3 4"
          />

          {/* ==================== FRONTAL ==================== */}
          <G transform="translate(12, 16)">
            {/* Head & jaw */}
            <Path
              d="M60 4 C52 4 47 10 48 18 C49 24 54 29 60 29 C66 29 71 24 72 18 C73 10 68 4 60 4 Z"
              fill={`url(#${shadowGradId})`}
              stroke="#0b101d"
              strokeWidth="0.8"
            />
            {/* Neck & upper traps */}
            <Path
              d="M53 28 L42 36 L52 38 L68 38 L78 36 L67 28 Z"
              fill={`url(#${shadowGradId})`}
              stroke="#0b101d"
              strokeWidth="0.7"
            />
            {/* Left & Right Deltoids */}
            <Path
              d="M42 36 C32 36 25 43 24 52 C28 54 35 52 39 47 Z"
              fill={fillFor('hombros')}
              stroke={strokeFor('hombros')}
              strokeWidth={strokeWidthFor('hombros')}
            />
            <Path
              d="M78 36 C88 36 95 43 96 52 C92 54 85 52 81 47 Z"
              fill={fillFor('hombros')}
              stroke={strokeFor('hombros')}
              strokeWidth={strokeWidthFor('hombros')}
            />
            {/* Sculpted Pectorals */}
            <Path
              d="M40 38 L59 38 L59 57 C52 59 42 56 38 51 C37 46 38 41 40 38 Z"
              fill={fillFor('pecho')}
              stroke={strokeFor('pecho')}
              strokeWidth={strokeWidthFor('pecho')}
            />
            <Path
              d="M80 38 L61 38 L61 57 C68 59 78 56 82 51 C83 46 82 41 80 38 Z"
              fill={fillFor('pecho')}
              stroke={strokeFor('pecho')}
              strokeWidth={strokeWidthFor('pecho')}
            />
            {/* Biceps */}
            <Path
              d="M25 53 C21 59 20 70 23 78 L31 76 C33 67 34 57 35 50 Z"
              fill={fillFor('biceps')}
              stroke={strokeFor('biceps')}
              strokeWidth={strokeWidthFor('biceps')}
            />
            <Path
              d="M95 53 C99 59 100 70 97 78 L89 76 C87 67 86 57 85 50 Z"
              fill={fillFor('biceps')}
              stroke={strokeFor('biceps')}
              strokeWidth={strokeWidthFor('biceps')}
            />
            {/* Forearms & hands */}
            <Path
              d="M22 79 C17 87 14 99 14 109 L21 110 C25 101 29 90 31 78 Z"
              fill={`url(#${shadowGradId})`}
              stroke="#0b101d"
              strokeWidth="0.7"
            />
            <Path
              d="M98 79 C103 87 106 99 106 109 L99 110 C95 101 91 90 89 78 Z"
              fill={`url(#${shadowGradId})`}
              stroke="#0b101d"
              strokeWidth="0.7"
            />
            {/* Obliques & Core base */}
            <Path
              d="M40 53 L47 59 L46 92 L38 86 Z"
              fill={fillFor('core')}
              stroke={strokeFor('core')}
              strokeWidth={strokeWidthFor('core')}
            />
            <Path
              d="M80 53 L73 59 L74 92 L82 86 Z"
              fill={fillFor('core')}
              stroke={strokeFor('core')}
              strokeWidth={strokeWidthFor('core')}
            />
            {/* 6-pack abs segments */}
            {[
              'M48 59 L59 59 L59 69 L48 69 Z',
              'M61 59 L72 59 L72 69 L61 69 Z',
              'M48 70.5 L59 70.5 L59 80.5 L48 80.5 Z',
              'M61 70.5 L72 70.5 L72 80.5 L61 80.5 Z',
              'M49 82 L59 82 L59 95 L51 94 Z',
              'M61 82 L71 82 L69 94 L61 95 Z',
            ].map((d, i) => (
              <Path
                key={`ab-${i}`}
                d={d}
                fill={fillFor('core')}
                stroke={strokeFor('core')}
                strokeWidth={strokeWidthFor('core')}
              />
            ))}
            {/* Pelvis brief */}
            <Path
              d="M41 92 L59 98 L79 92 L76 104 L60 110 L44 104 Z"
              fill={`url(#${shadowGradId})`}
              stroke="#0b101d"
              strokeWidth="0.7"
            />
            {/* Teardrop Quads */}
            <Path
              d="M39 95 C35 108 35 128 38 143 L50 144 C56 130 57 112 58 100 Z"
              fill={fillFor('cuadriceps')}
              stroke={strokeFor('cuadriceps')}
              strokeWidth={strokeWidthFor('cuadriceps')}
            />
            <Path
              d="M81 95 C85 108 85 128 82 143 L70 144 C64 130 63 112 62 100 Z"
              fill={fillFor('cuadriceps')}
              stroke={strokeFor('cuadriceps')}
              strokeWidth={strokeWidthFor('cuadriceps')}
            />
            {/* Quad sweep highlight line */}
            <Path d="M44 108 Q42 124 44 139" stroke="#ffffff" strokeOpacity="0.2" strokeWidth="0.8" fill="none" />
            <Path d="M76 108 Q78 124 76 139" stroke="#ffffff" strokeOpacity="0.2" strokeWidth="0.8" fill="none" />
            {/* Knees & Shins */}
            <Path
              d="M38 146 C36 158 37 174 40 185 L49 185 C51 174 52 158 51 146 Z"
              fill={`url(#${shadowGradId})`}
              stroke="#0b101d"
              strokeWidth="0.7"
            />
            <Path
              d="M82 146 C84 158 83 174 80 185 L71 185 C69 174 68 158 69 146 Z"
              fill={`url(#${shadowGradId})`}
              stroke="#0b101d"
              strokeWidth="0.7"
            />
            {/* Feet */}
            <Path d="M39 185 L49 185 L48 192 L34 192 Z" fill="#1f2937" />
            <Path d="M71 185 L81 185 L86 192 L72 192 Z" fill="#1f2937" />
          </G>

          {/* ==================== TRASERA ==================== */}
          <G transform="translate(148, 16)">
            {/* Head */}
            <Path
              d="M60 4 C52 4 47 10 48 18 C49 24 54 29 60 29 C66 29 71 24 72 18 C73 10 68 4 60 4 Z"
              fill={`url(#${shadowGradId})`}
              stroke="#0b101d"
              strokeWidth="0.8"
            />
            {/* Upper Trapezius + V-taper Lats + Lower back (espalda) */}
            <Path
              d="M52 28 L68 28 L80 39 L60 49 L40 39 Z"
              fill={fillFor('espalda')}
              stroke={strokeFor('espalda')}
              strokeWidth={strokeWidthFor('espalda')}
            />
            <Path
              d="M39 40 L59 50 L59 88 L42 84 C37 68 36 53 39 40 Z"
              fill={fillFor('espalda')}
              stroke={strokeFor('espalda')}
              strokeWidth={strokeWidthFor('espalda')}
            />
            <Path
              d="M81 40 L61 50 L61 88 L78 84 C83 68 84 53 81 40 Z"
              fill={fillFor('espalda')}
              stroke={strokeFor('espalda')}
              strokeWidth={strokeWidthFor('espalda')}
            />
            {/* Spine crease */}
            <Line x1="60" y1="34" x2="60" y2="88" stroke="#05070e" strokeOpacity="0.55" strokeWidth="1" />
            {/* Rear Deltoids */}
            <Path
              d="M40 36 C30 37 24 44 24 53 C29 55 35 53 39 48 Z"
              fill={fillFor('hombros')}
              stroke={strokeFor('hombros')}
              strokeWidth={strokeWidthFor('hombros')}
            />
            <Path
              d="M80 36 C90 37 96 44 96 53 C91 55 85 53 81 48 Z"
              fill={fillFor('hombros')}
              stroke={strokeFor('hombros')}
              strokeWidth={strokeWidthFor('hombros')}
            />
            {/* Horseshoe Triceps */}
            <Path
              d="M25 54 C20 61 20 71 23 79 L32 76 C35 67 35 57 36 50 Z"
              fill={fillFor('triceps')}
              stroke={strokeFor('triceps')}
              strokeWidth={strokeWidthFor('triceps')}
            />
            <Path
              d="M95 54 C100 61 100 71 97 79 L88 76 C85 67 85 57 84 50 Z"
              fill={fillFor('triceps')}
              stroke={strokeFor('triceps')}
              strokeWidth={strokeWidthFor('triceps')}
            />
            {/* Forearms */}
            <Path
              d="M22 80 C17 88 14 100 14 109 L21 110 C25 101 29 90 31 78 Z"
              fill={`url(#${shadowGradId})`}
              stroke="#0b101d"
              strokeWidth="0.7"
            />
            <Path
              d="M98 80 C103 88 106 100 106 109 L99 110 C95 101 91 90 89 78 Z"
              fill={`url(#${shadowGradId})`}
              stroke="#0b101d"
              strokeWidth="0.7"
            />
            {/* Sculpted Glutes */}
            <Path
              d="M42 86 L59 90 L59 112 C48 114 38 108 38 97 C38 91 40 88 42 86 Z"
              fill={fillFor('gluteos')}
              stroke={strokeFor('gluteos')}
              strokeWidth={strokeWidthFor('gluteos')}
            />
            <Path
              d="M78 86 L61 90 L61 112 C72 114 82 108 82 97 C82 91 80 88 78 86 Z"
              fill={fillFor('gluteos')}
              stroke={strokeFor('gluteos')}
              strokeWidth={strokeWidthFor('gluteos')}
            />
            {/* Hamstrings */}
            <Path
              d="M39 109 C36 121 36 135 39 144 L51 144 C56 135 56 122 57 113 Z"
              fill={fillFor('isquios')}
              stroke={strokeFor('isquios')}
              strokeWidth={strokeWidthFor('isquios')}
            />
            <Path
              d="M81 109 C84 121 84 135 81 144 L69 144 C64 135 64 122 63 113 Z"
              fill={fillFor('isquios')}
              stroke={strokeFor('isquios')}
              strokeWidth={strokeWidthFor('isquios')}
            />
            {/* Diamond Calves */}
            <Path
              d="M39 146 C34 156 35 170 40 185 L49 185 C53 171 54 157 50 146 Z"
              fill={fillFor('pantorrillas')}
              stroke={strokeFor('pantorrillas')}
              strokeWidth={strokeWidthFor('pantorrillas')}
            />
            <Path
              d="M81 146 C86 156 85 170 80 185 L71 185 C67 171 66 157 70 146 Z"
              fill={fillFor('pantorrillas')}
              stroke={strokeFor('pantorrillas')}
              strokeWidth={strokeWidthFor('pantorrillas')}
            />
            {/* Feet */}
            <Path d="M40 185 L49 185 L48 192 L36 192 Z" fill="#1f2937" />
            <Path d="M71 185 L80 185 L84 192 L72 192 Z" fill="#1f2937" />
          </G>
        </Svg>
      </View>

      <View style={styles.legendWrap}>
        <View style={styles.chipGroup}>
          <View style={[styles.dot, { backgroundColor: colors.accent }]} />
          <Text style={[styles.legendText, { color: colors.text }]}>
            Primarios:{' '}
            <Text style={{ color: colors.textAccent, fontWeight: '800' }}>
              {primaryMuscles.map((m) => MUSCLE_LABELS[m]).join(', ')}
            </Text>
          </Text>
        </View>
        {secondaryMuscles.length > 0 ? (
          <View style={styles.chipGroup}>
            <View
              style={[
                styles.dot,
                { backgroundColor: colors.accent, opacity: 0.42 },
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
    borderRadius: 12,
    paddingVertical: 6,
    alignItems: 'center',
    overflow: 'hidden',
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
