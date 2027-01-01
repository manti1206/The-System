import { Ionicons } from '@expo/vector-icons';
import { useEffect, useId, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Svg, {
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Stop,
} from 'react-native-svg';
import { useTheme } from '../hooks';
import type { ExercisePoseType, MuscleGroup } from '../lib';
import { EXERCISE_ASSET_OVERRIDES, EXERCISE_MEDIA } from './ExerciseMedia';

export interface ExercisePoseViewerProps {
  exerciseId: string;
  exerciseName?: string;
  poseType: ExercisePoseType;
  primaryMuscles?: readonly MuscleGroup[];
  startDesc?: string;
  endDesc?: string;
  targetMusclesPrimary?: readonly string[];
  targetMusclesSecondary?: readonly string[];
  size?: 'hero' | 'compact' | 'mini';
  animated?: boolean;
}

const PHASE_HOLD_MS = 1200;
const PHASE_FADE_MS = 420;
const HALF_CYCLE_MS = PHASE_HOLD_MS + PHASE_FADE_MS;

function FluidAnatomicalSilhouette({
  poseType,
  phase,
  accent,
  textAccent,
  uid,
}: {
  poseType: ExercisePoseType;
  phase: 'start' | 'end';
  accent: string;
  textAccent: string;
  uid: string;
}) {
  const isEnd = phase === 'end';
  const bodyId = `fv-body-${phase}-${uid}`;
  const shadeId = `fv-shd-${phase}-${uid}`;
  const musId = `fv-mus-${phase}-${uid}`;
  const glowId = `fv-glw-${phase}-${uid}`;

  // Distinct sculpted organic athlete curves for INICIO vs CONTRACCIÓN
  const renderOrganicPose = () => {
    switch (poseType) {
      case 'pushup':
        return isEnd ? (
          <G>
            {/* Lowered chest plank (Contracción) */}
            <Path d="M22 98 C34 90 52 84 74 82 C88 81 102 80 112 81 L110 92 C92 92 72 93 56 97 C42 100 30 105 22 104 Z" fill={`url(#${bodyId})`} />
            <Path d="M108 81 C124 80 144 82 158 88 C164 90 166 96 158 100 C142 99 124 96 108 92 Z" fill={`url(#${bodyId})`} />
            {/* Glowing pec / deltoid / tricep */}
            <Path d="M134 83 C146 82 157 86 159 94 C150 96 138 95 131 90 Z" fill={`url(#${musId})`} stroke={textAccent} strokeWidth="0.9" />
            <Path d="M144 86 C150 89 156 93 158 104 L148 104 C146 96 142 92 138 89 Z" fill={`url(#${musId})`} stroke={textAccent} strokeWidth="0.8" />
            {/* Head */}
            <Path d="M160 80 C166 74 176 74 179 81 C182 88 176 96 168 95 C161 94 157 86 160 80 Z" fill={`url(#${shadeId})`} />
            {/* Planted hand & feet */}
            <Path d="M146 103 L166 104 L164 108 L145 108 Z" fill="#9ca3af" />
            <Path d="M18 96 L28 96 L26 108 L16 108 Z" fill="#6b7280" />
          </G>
        ) : (
          <G>
            {/* Straight high plank (Inicio) */}
            <Path d="M22 100 C38 86 58 72 82 60 C96 53 108 50 116 52 L112 64 C94 68 72 78 52 92 C38 100 28 106 22 105 Z" fill={`url(#${bodyId})`} />
            <Path d="M110 51 C128 48 148 52 162 60 C166 64 162 72 152 74 C138 72 122 68 108 63 Z" fill={`url(#${bodyId})`} />
            {/* Glowing chest / core / arm */}
            <Path d="M126 55 C139 54 150 58 152 66 C142 69 131 66 124 61 Z" fill={`url(#${musId})`} stroke={textAccent} strokeWidth="0.8" />
            <Path d="M148 64 C153 76 156 90 156 104 L147 104 C146 90 144 76 140 66 Z" fill={`url(#${bodyId})`} />
            <Path d="M142 66 C146 74 148 80 149 86 L142 87 C140 80 138 73 137 68 Z" fill={`url(#${musId})`} fillOpacity="0.8" />
            {/* Head */}
            <Path d="M161 52 C168 46 178 48 180 56 C181 63 175 70 167 68 C160 66 157 58 161 52 Z" fill={`url(#${shadeId})`} />
            {/* Hands & feet */}
            <Path d="M146 103 L166 104 L164 108 L145 108 Z" fill="#9ca3af" />
            <Path d="M18 96 L28 96 L26 108 L16 108 Z" fill="#6b7280" />
          </G>
        );

      case 'bench':
        return (
          <G>
            {/* Bench pad */}
            <Path d="M36 82 L176 82 L178 90 L34 90 Z" fill={`url(#${shadeId})`} />
            <Path d="M54 90 L62 90 L62 108 L54 108 Z M148 90 L156 90 L156 108 L148 108 Z" fill="#1f2937" />
            {/* Athlete torso & legs */}
            <Path d="M52 72 C76 68 112 68 138 72 L138 82 L50 82 Z" fill={`url(#${bodyId})`} />
            <Path d="M134 72 C152 74 166 84 170 106 L158 106 C154 88 144 82 132 82 Z" fill={`url(#${shadeId})`} />
            <Path d="M40 68 C44 60 54 58 58 66 C60 73 54 80 46 79 C40 78 37 73 40 68 Z" fill={`url(#${shadeId})`} />
            {/* Chest highlight */}
            <Path d="M74 66 C92 64 108 66 112 76 L72 78 Z" fill={`url(#${musId})`} stroke={textAccent} strokeWidth="0.9" />
            {/* Moving arm + barbell */}
            {isEnd ? (
              <G>
                <Path d="M88 68 C86 52 88 38 92 26 L102 26 C100 40 98 54 98 70 Z" fill={`url(#${musId})`} stroke={textAccent} strokeWidth="0.8" />
                <Line x1="58" y1="26" x2="132" y2="26" stroke="#f3f4f6" strokeWidth="3.5" strokeLinecap="round" />
                <Path d="M62 14 L70 14 L70 38 L62 38 Z M120 14 L128 14 L128 38 L120 38 Z" fill="#374151" stroke={accent} strokeWidth="1" />
              </G>
            ) : (
              <G>
                <Path d="M84 70 C78 60 80 54 88 50 L98 54 C96 60 94 66 94 72 Z" fill={`url(#${musId})`} stroke={textAccent} strokeWidth="0.8" />
                <Line x1="58" y1="54" x2="132" y2="54" stroke="#f3f4f6" strokeWidth="3.5" strokeLinecap="round" />
                <Path d="M62 42 L70 42 L70 66 L62 66 Z M120 42 L128 42 L128 66 L120 66 Z" fill="#374151" stroke={accent} strokeWidth="1" />
              </G>
            )}
          </G>
        );

      case 'pullup':
        return (
          <G>
            {/* Pull-up bar */}
            <Line x1="36" y1="16" x2="184" y2="16" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
            {isEnd ? (
              <G>
                {/* Pulled up (Contracción) */}
                <Path d="M74 16 C82 28 84 38 88 46 L98 44 C94 34 90 24 84 16 Z" fill={`url(#${musId})`} />
                <Path d="M146 16 C138 28 136 38 132 46 L122 44 C126 34 130 24 136 16 Z" fill={`url(#${musId})`} />
                <Path d="M88 38 C98 34 122 34 132 38 C126 56 122 68 118 76 L102 76 C98 68 94 56 88 38 Z" fill={`url(#${musId})`} stroke={textAccent} strokeWidth="0.9" />
                <Path d="M100 75 L108 75 L104 104 L96 104 Z M112 75 L120 75 L124 104 L116 104 Z" fill={`url(#${bodyId})`} />
                <Path d="M101 12 C106 6 116 6 120 14 C122 22 116 28 110 28 C102 28 98 20 101 12 Z" fill={`url(#${shadeId})`} />
              </G>
            ) : (
              <G>
                {/* Dead hang (Inicio) */}
                <Path d="M82 16 C84 32 86 44 90 54 L99 52 C96 42 94 28 92 16 Z" fill={`url(#${bodyId})`} />
                <Path d="M138 16 C136 32 134 44 130 54 L121 52 C124 42 126 28 128 16 Z" fill={`url(#${bodyId})`} />
                <Path d="M90 50 C100 46 120 46 130 50 C124 68 120 78 117 86 L103 86 C100 78 96 68 90 50 Z" fill={`url(#${musId})`} fillOpacity="0.82" stroke={textAccent} strokeWidth="0.8" />
                <Path d="M102 85 L108 85 L105 110 L98 110 Z M112 85 L118 85 L122 110 L115 110 Z" fill={`url(#${bodyId})`} />
                <Path d="M101 28 C106 22 116 22 120 30 C122 38 116 44 110 44 C102 44 98 36 101 28 Z" fill={`url(#${shadeId})`} />
              </G>
            )}
          </G>
        );

      case 'squat':
        return isEnd ? (
          <G>
            {/* Deep squat (Contracción) */}
            <Path d="M96 42 C108 42 116 50 112 68 C106 76 92 78 82 74 C82 60 88 48 96 42 Z" fill={`url(#${bodyId})`} />
            {/* Glowing quads & glutes */}
            <Path d="M82 70 C98 68 122 68 134 74 C132 84 118 86 102 84 C88 83 80 78 82 70 Z" fill={`url(#${musId})`} stroke={textAccent} strokeWidth="0.9" />
            <Path d="M122 76 C132 82 130 96 126 106 L114 106 C116 94 116 84 112 78 Z" fill={`url(#${bodyId})`} />
            <Path d="M98 28 C104 22 114 24 116 32 C117 40 110 46 103 44 C96 42 94 34 98 28 Z" fill={`url(#${shadeId})`} />
            <Line x1="66" y1="44" x2="142" y2="44" stroke="#f3f4f6" strokeWidth="3.5" strokeLinecap="round" />
            <Path d="M68 32 L76 32 L76 56 L68 56 Z M132 32 L140 32 L140 56 L132 56 Z" fill="#374151" stroke={accent} strokeWidth="1" />
          </G>
        ) : (
          <G>
            {/* Standing ready (Inicio) */}
            <Path d="M98 30 C112 30 120 38 118 62 C116 68 100 68 96 62 C94 48 94 36 98 30 Z" fill={`url(#${bodyId})`} />
            <Path d="M98 62 C108 62 118 62 120 84 L108 86 C104 78 100 72 98 62 Z" fill={`url(#${musId})`} fillOpacity="0.82" stroke={textAccent} strokeWidth="0.8" />
            <Path d="M104 82 L116 82 L118 106 L104 106 Z" fill={`url(#${bodyId})`} />
            <Path d="M99 14 C106 8 116 10 118 18 C119 26 112 32 105 30 C98 28 96 20 99 14 Z" fill={`url(#${shadeId})`} />
            <Line x1="70" y1="30" x2="146" y2="30" stroke="#f3f4f6" strokeWidth="3.5" strokeLinecap="round" />
            <Path d="M72 18 L80 18 L80 42 L72 42 Z M136 18 L144 18 L144 42 L136 42 Z" fill="#374151" stroke={accent} strokeWidth="1" />
          </G>
        );

      case 'deadlift':
        return isEnd ? (
          <G>
            {/* Standing lockout (Contracción) */}
            <Path d="M96 32 C112 32 122 40 120 64 L100 64 C94 50 92 38 96 32 Z" fill={`url(#${musId})`} stroke={textAccent} strokeWidth="0.9" />
            <Path d="M98 64 C112 64 120 72 118 106 L104 106 C100 88 96 76 98 64 Z" fill={`url(#${bodyId})`} />
            <Path d="M104 38 L114 38 L118 76 L108 76 Z" fill={`url(#${bodyId})`} />
            <Path d="M100 14 C108 8 118 10 120 18 C120 26 112 32 105 30 C98 28 96 20 100 14 Z" fill={`url(#${shadeId})`} />
            <Ellipse cx="118" cy="76" rx="16" ry="16" fill="#0f172a" stroke={accent} strokeWidth="2.4" />
            <Ellipse cx="118" cy="76" rx="5" ry="5" fill="#4b5563" />
          </G>
        ) : (
          <G>
            {/* Hip hinge start (Inicio) */}
            <Path d="M62 64 C78 52 108 42 132 42 C136 46 132 56 120 58 C98 60 78 68 68 74 Z" fill={`url(#${musId})`} fillOpacity="0.88" stroke={textAccent} strokeWidth="0.8" />
            <Path d="M66 68 C78 74 86 88 92 106 L78 106 C70 92 64 78 62 70 Z" fill={`url(#${bodyId})`} />
            <Path d="M122 50 L132 50 L132 90 L122 90 Z" fill={`url(#${bodyId})`} />
            <Path d="M134 34 C142 28 152 32 152 40 C152 48 144 52 137 49 C131 46 130 39 134 34 Z" fill={`url(#${shadeId})`} />
            <Ellipse cx="126" cy="90" rx="16" ry="16" fill="#0f172a" stroke={accent} strokeWidth="2.4" />
            <Ellipse cx="126" cy="90" rx="5" ry="5" fill="#4b5563" />
          </G>
        );

      default:
        return (
          <G>
            {/* Sculpted athletic torso + active zone switching between start & end */}
            <Path
              d={
                isEnd
                  ? 'M86 38 C98 30 122 30 134 38 C132 58 124 72 118 82 L102 82 C96 72 88 58 86 38 Z'
                  : 'M88 42 C100 36 120 36 132 42 C130 62 122 76 117 86 L103 86 C98 76 90 62 88 42 Z'
              }
              fill={isEnd ? `url(#${musId})` : `url(#${bodyId})`}
              stroke={isEnd ? textAccent : '#111827'}
              strokeWidth={isEnd ? 1 : 0.7}
            />
            {/* Limbs adapting organically */}
            <Path
              d={
                isEnd
                  ? 'M86 40 C74 30 70 20 68 14 L78 14 C82 22 88 30 94 38 Z'
                  : 'M86 44 C78 58 76 70 76 78 L86 78 C88 68 90 56 94 46 Z'
              }
              fill={poseType === 'press_overhead' || poseType === 'curl' ? `url(#${musId})` : `url(#${bodyId})`}
            />
            <Path
              d={
                isEnd
                  ? 'M134 40 C146 30 150 20 152 14 L142 14 C138 22 132 30 126 38 Z'
                  : 'M134 44 C142 58 144 70 144 78 L134 78 C132 68 130 56 126 46 Z'
              }
              fill={poseType === 'press_overhead' || poseType === 'row' ? `url(#${musId})` : `url(#${bodyId})`}
            />
            {/* Sculpted legs */}
            <Path d="M100 80 L108 80 L104 106 L94 106 Z" fill={`url(#${bodyId})`} />
            <Path d="M112 80 L120 80 L126 106 L116 106 Z" fill={`url(#${bodyId})`} />
            {/* Head */}
            <Path
              d={
                isEnd
                  ? 'M100 18 C106 11 116 12 119 20 C121 28 114 35 107 34 C99 33 96 25 100 18 Z'
                  : 'M100 22 C106 15 116 16 119 24 C121 32 114 39 107 38 C99 37 96 29 100 22 Z'
              }
              fill={`url(#${shadeId})`}
            />
            {/* Accent muscle glow line on Start pose */}
            {!isEnd ? (
              <Ellipse cx="110" cy="56" rx="14" ry="8" fill={`url(#${musId})`} fillOpacity="0.82" />
            ) : null}
          </G>
        );
    }
  };

  return (
    <Svg width="100%" height="100%" viewBox="0 0 220 116">
      <Defs>
        <LinearGradient id={bodyId} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#e5e7eb" />
          <Stop offset="38%" stopColor="#9ca3af" />
          <Stop offset="78%" stopColor="#374151" />
          <Stop offset="100%" stopColor="#111827" />
        </LinearGradient>
        <LinearGradient id={shadeId} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#6b7280" />
          <Stop offset="60%" stopColor="#374151" />
          <Stop offset="100%" stopColor="#111827" />
        </LinearGradient>
        <LinearGradient id={musId} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor={textAccent} stopOpacity="1" />
          <Stop offset="50%" stopColor={accent} stopOpacity="0.96" />
          <Stop offset="100%" stopColor={accent} stopOpacity="0.65" />
        </LinearGradient>
        <RadialGradient id={glowId} cx="50%" cy="56%" r="48%">
          <Stop offset="0%" stopColor={accent} stopOpacity={isEnd ? '0.28' : '0.14'} />
          <Stop offset="100%" stopColor="#060a14" stopOpacity="0" />
        </RadialGradient>
      </Defs>

      <Ellipse cx="110" cy="70" rx="88" ry="44" fill={`url(#${glowId})`} />
      <Line x1="14" y1="108" x2="206" y2="108" stroke={accent} strokeOpacity="0.22" strokeWidth="1.2" />
      {renderOrganicPose()}
    </Svg>
  );
}

export function ExercisePoseViewer({
  exerciseId,
  exerciseName,
  poseType,
  startDesc,
  endDesc,
  targetMusclesPrimary,
  targetMusclesSecondary,
  size = 'hero',
  animated,
}: ExercisePoseViewerProps) {
  const { colors } = useTheme();
  const { width: screenWidth } = useWindowDimensions();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  const media = EXERCISE_MEDIA[exerciseId];
  const combinedSource = EXERCISE_ASSET_OVERRIDES[exerciseId] ?? media?.combined;
  const hasPair = Boolean(media?.start && media?.end);
  const hasCombined = Boolean(combinedSource);

  const shouldAnimate = animated ?? size === 'hero';
  const [dualPanel, setDualPanel] = useState(screenWidth >= 680);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [activePhase, setActivePhase] = useState<'start' | 'end'>('start');
  const fadeAnim = useRef(new Animated.Value(0)).current; // 0 = start, 1 = end

  useEffect(() => {
    if (!shouldAnimate) {
      fadeAnim.setValue(0);
      setActivePhase('start');
      return;
    }

    fadeAnim.setValue(0);
    setActivePhase('start');

    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(PHASE_HOLD_MS),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: PHASE_FADE_MS,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.delay(PHASE_HOLD_MS),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: PHASE_FADE_MS,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();

    let isStart = true;
    const phaseTimer = setInterval(() => {
      isStart = !isStart;
      setActivePhase(isStart ? 'start' : 'end');
    }, HALF_CYCLE_MS);

    return () => {
      loop.stop();
      clearInterval(phaseTimer);
    };
  }, [shouldAnimate, exerciseId, fadeAnim]);

  const startOpacity = fadeAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0],
  });
  const endOpacity = fadeAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  // Compact / Mini thumbnail view (carousel, library, program slots)
  if (size !== 'hero') {
    const thumbStyle =
      size === 'compact'
        ? { width: 80, height: 54, borderRadius: 9 }
        : { width: 48, height: 38, borderRadius: 7 };

    return (
      <View
        style={[
          styles.thumbBox,
          thumbStyle,
          { borderColor: colors.glowBorder, backgroundColor: '#060a14' },
        ]}
      >
        {media?.start ? (
          <Image
            source={media.start}
            style={styles.fullImage}
            resizeMode="cover"
          />
        ) : combinedSource ? (
          <Image
            source={combinedSource}
            style={styles.combinedThumbCrop}
            resizeMode="cover"
          />
        ) : (
          <FluidAnatomicalSilhouette
            poseType={poseType}
            phase="start"
            accent={colors.accent}
            textAccent={colors.textAccent}
            uid={uid}
          />
        )}
      </View>
    );
  }

  const activeDesc = activePhase === 'start' ? startDesc : endDesc;
  const startActive = activePhase === 'start';

  const renderHudCorners = () => (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={[styles.cornerTL, { borderColor: colors.accent }]} />
      <View style={[styles.cornerTR, { borderColor: colors.accent }]} />
      <View style={[styles.cornerBL, { borderColor: colors.accent }]} />
      <View style={[styles.cornerBR, { borderColor: colors.accent }]} />
    </View>
  );

  const renderPhaseBadges = () => (
    <View style={styles.hudTopBar}>
      <View style={styles.badgePair}>
        <View
          style={[
            styles.phaseBadge,
            {
              borderColor: startActive ? colors.accent : colors.border,
              backgroundColor: startActive
                ? colors.primarySoft
                : 'rgba(6, 10, 20, 0.78)',
            },
          ]}
        >
          <Text
            style={[
              styles.phaseBadgeText,
              { color: startActive ? colors.textAccent : colors.textMuted },
            ]}
          >
            [ INICIO ]
          </Text>
        </View>
        <View
          style={[
            styles.phaseBadge,
            {
              borderColor: !startActive ? colors.accent : colors.border,
              backgroundColor: !startActive
                ? colors.primarySoft
                : 'rgba(6, 10, 20, 0.78)',
            },
          ]}
        >
          <Text
            style={[
              styles.phaseBadgeText,
              { color: !startActive ? colors.textAccent : colors.textMuted },
            ]}
          >
            [ CONTRACCIÓN ]
          </Text>
        </View>
      </View>

      <View style={styles.topRightActions}>
        {hasPair ? (
          <Pressable
            style={[styles.modeToggle, { borderColor: colors.glowBorder }]}
            onPress={() => setDualPanel((v) => !v)}
          >
            <Ionicons
              name={dualPanel ? 'layers-outline' : 'grid-outline'}
              size={12}
              color={colors.accent}
            />
            <Text style={[styles.modeToggleText, { color: colors.textAccent }]}>
              {dualPanel ? 'Crossfade' : 'Doble'}
            </Text>
          </Pressable>
        ) : null}
        <Pressable
          style={[styles.modeToggle, { borderColor: colors.accent }]}
          onPress={() => setZoomOpen(true)}
        >
          <Ionicons name="expand-outline" size={12} color={colors.accent} />
          <Text style={[styles.modeToggleText, { color: colors.textAccent }]}>
            Ampliar
          </Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <View
      style={[
        styles.heroOuter,
        {
          borderColor: hasCombined || hasPair ? colors.accent : colors.glowBorder,
          backgroundColor: '#050814',
        },
      ]}
    >
      {/* Top HUD bar */}
      {renderPhaseBadges()}

      {/* Main Viewport (tap to enlarge) */}
      <Pressable
        style={styles.stage}
        onPress={() => setZoomOpen(true)}
        accessibilityLabel="Ampliar ilustración del ejercicio"
      >
        {hasPair && media?.start && media?.end ? (
          dualPanel ? (
            <View style={styles.dualRow}>
              <View
                style={[
                  styles.dualPane,
                  {
                    borderColor: startActive ? colors.accent : colors.border,
                  },
                ]}
              >
                <Image
                  source={media.start}
                  style={styles.fullImage}
                  resizeMode="cover"
                />
              </View>
              <View
                style={[
                  styles.dualPane,
                  {
                    borderColor: !startActive ? colors.accent : colors.border,
                  },
                ]}
              >
                <Image
                  source={media.end}
                  style={styles.fullImage}
                  resizeMode="cover"
                />
              </View>
            </View>
          ) : (
            <View style={StyleSheet.absoluteFill}>
              <Animated.View
                style={[StyleSheet.absoluteFill, { opacity: startOpacity }]}
              >
                <Image
                  source={media.start}
                  style={styles.fullImage}
                  resizeMode="contain"
                />
              </Animated.View>
              <Animated.View
                style={[StyleSheet.absoluteFill, { opacity: endOpacity }]}
              >
                <Image
                  source={media.end}
                  style={styles.fullImage}
                  resizeMode="contain"
                />
              </Animated.View>
            </View>
          )
        ) : hasCombined && combinedSource ? (
          <View style={styles.combinedWrap}>
            <Image
              source={combinedSource}
              style={styles.fullImage}
              resizeMode="contain"
            />
            {/* Animated synchronized highlight frame over Left (INICIO) / Right (CONTRACCIÓN) */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.combinedHalfLeft,
                { borderColor: colors.accent, opacity: startOpacity },
              ]}
            />
            <Animated.View
              pointerEvents="none"
              style={[
                styles.combinedHalfRight,
                { borderColor: colors.accent, opacity: endOpacity },
              ]}
            />
          </View>
        ) : (
          /* Fluid sculpted anatomical fallback crossfading INICIO ↔ CONTRACCIÓN */
          <View style={StyleSheet.absoluteFill}>
            <Animated.View
              style={[StyleSheet.absoluteFill, { opacity: startOpacity }]}
            >
              <FluidAnatomicalSilhouette
                poseType={poseType}
                phase="start"
                accent={colors.accent}
                textAccent={colors.textAccent}
                uid={uid}
              />
            </Animated.View>
            <Animated.View
              style={[StyleSheet.absoluteFill, { opacity: endOpacity }]}
            >
              <FluidAnatomicalSilhouette
                poseType={poseType}
                phase="end"
                accent={colors.accent}
                textAccent={colors.textAccent}
                uid={uid}
              />
            </Animated.View>
          </View>
        )}

        {renderHudCorners()}
      </Pressable>

      {/* Bottom Biomechanical Phase Description & Muscle Pills */}
      <View
        style={[
          styles.footer,
          { borderTopColor: colors.glowBorder, backgroundColor: '#070c18' },
        ]}
      >
        {activeDesc ? (
          <View style={styles.descRow}>
            <Text style={[styles.descBadge, { color: colors.accent }]}>
              {startActive ? 'INICIO:' : 'CONTRACCIÓN:'}
            </Text>
            <Text style={[styles.descText, { color: colors.textSecondary }]}>
              {activeDesc}
            </Text>
          </View>
        ) : exerciseName ? (
          <Text style={[styles.descBadge, { color: colors.textAccent }]}>
            {exerciseName.toUpperCase()}
          </Text>
        ) : null}

        {targetMusclesPrimary && targetMusclesPrimary.length > 0 ? (
          <View style={styles.muscleRow}>
            {targetMusclesPrimary.map((m) => (
              <View
                key={`pri-${m}`}
                style={[
                  styles.muscleChip,
                  {
                    borderColor: colors.accent,
                    backgroundColor: colors.primarySoft,
                  },
                ]}
              >
                <Text style={[styles.muscleChipText, { color: colors.textAccent }]}>
                  {m}
                </Text>
              </View>
            ))}
            {targetMusclesSecondary?.map((m) => (
              <View
                key={`sec-${m}`}
                style={[
                  styles.muscleChip,
                  {
                    borderColor: colors.border,
                    backgroundColor: 'rgba(255,255,255,0.03)',
                  },
                ]}
              >
                <Text
                  style={[styles.muscleChipText, { color: colors.textSecondary }]}
                >
                  {m}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>

      {/* Full-Screen Zoom Modal */}
      <Modal
        visible={zoomOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setZoomOpen(false)}
      >
        <View style={styles.zoomBackdrop}>
          <View
            style={[
              styles.zoomCard,
              { borderColor: colors.accent, backgroundColor: '#050814' },
            ]}
          >
            <View style={styles.zoomHeader}>
              <Text
                style={[styles.zoomTitle, { color: colors.textAccent }]}
                numberOfLines={1}
              >
                {(exerciseName ?? exerciseId).toUpperCase()}
              </Text>
              <Pressable
                style={[styles.zoomCloseBtn, { borderColor: colors.glowBorder }]}
                onPress={() => setZoomOpen(false)}
                hitSlop={8}
              >
                <Ionicons name="close" size={20} color="#f8fafc" />
              </Pressable>
            </View>

            <View style={styles.zoomStage}>
              {combinedSource ? (
                <Image
                  source={combinedSource}
                  style={styles.fullImage}
                  resizeMode="contain"
                />
              ) : hasPair && media?.start && media?.end ? (
                <View style={styles.dualRow}>
                  <View
                    style={[styles.dualPane, { borderColor: colors.accent }]}
                  >
                    <Image
                      source={media.start}
                      style={styles.fullImage}
                      resizeMode="contain"
                    />
                  </View>
                  <View
                    style={[styles.dualPane, { borderColor: colors.accent }]}
                  >
                    <Image
                      source={media.end}
                      style={styles.fullImage}
                      resizeMode="contain"
                    />
                  </View>
                </View>
              ) : (
                <View style={styles.dualRow}>
                  <View
                    style={[
                      styles.dualPane,
                      { borderColor: colors.glowBorder, backgroundColor: '#060a14' },
                    ]}
                  >
                    <FluidAnatomicalSilhouette
                      poseType={poseType}
                      phase="start"
                      accent={colors.accent}
                      textAccent={colors.textAccent}
                      uid={`z-${uid}`}
                    />
                  </View>
                  <View
                    style={[
                      styles.dualPane,
                      { borderColor: colors.accent, backgroundColor: '#060a14' },
                    ]}
                  >
                    <FluidAnatomicalSilhouette
                      poseType={poseType}
                      phase="end"
                      accent={colors.accent}
                      textAccent={colors.textAccent}
                      uid={`z-${uid}`}
                    />
                  </View>
                </View>
              )}
            </View>

            <View style={styles.zoomDetails}>
              {startDesc ? (
                <View style={styles.descRow}>
                  <Text style={[styles.descBadge, { color: colors.accent }]}>
                    INICIO:
                  </Text>
                  <Text style={[styles.descText, { color: colors.text }]}>
                    {startDesc}
                  </Text>
                </View>
              ) : null}
              {endDesc ? (
                <View style={styles.descRow}>
                  <Text style={[styles.descBadge, { color: colors.textAccent }]}>
                    CONTRACCIÓN:
                  </Text>
                  <Text style={[styles.descText, { color: colors.text }]}>
                    {endDesc}
                  </Text>
                </View>
              ) : null}
              {targetMusclesPrimary && targetMusclesPrimary.length > 0 ? (
                <View style={styles.muscleRow}>
                  {targetMusclesPrimary.map((m) => (
                    <View
                      key={`zpri-${m}`}
                      style={[
                        styles.muscleChip,
                        {
                          borderColor: colors.accent,
                          backgroundColor: colors.primarySoft,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.muscleChipText,
                          { color: colors.textAccent },
                        ]}
                      >
                        {m}
                      </Text>
                    </View>
                  ))}
                  {targetMusclesSecondary?.map((m) => (
                    <View
                      key={`zsec-${m}`}
                      style={[
                        styles.muscleChip,
                        {
                          borderColor: colors.border,
                          backgroundColor: 'rgba(255,255,255,0.04)',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.muscleChipText,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {m}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  thumbBox: {
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullImage: {
    width: '100%',
    height: '100%',
  },
  combinedThumbCrop: {
    width: '200%',
    height: '100%',
    position: 'absolute',
    top: 0,
    left: 0,
  },
  heroOuter: {
    borderWidth: 1.4,
    borderRadius: 14,
    overflow: 'hidden',
  },
  hudTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: '#070c18',
    gap: 6,
  },
  badgePair: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  phaseBadge: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  phaseBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.9,
  },
  modeToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  modeToggleText: {
    fontSize: 9,
    fontWeight: '800',
  },
  stage: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: '#050814',
    position: 'relative',
    overflow: 'hidden',
  },
  dualRow: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    padding: 6,
  },
  dualPane: {
    flex: 1,
    borderWidth: 1.4,
    borderRadius: 8,
    overflow: 'hidden',
    position: 'relative',
  },
  combinedWrap: {
    flex: 1,
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  combinedHalfLeft: {
    position: 'absolute',
    top: '10%',
    bottom: '8%',
    left: '3%',
    right: '50.5%',
    borderWidth: 1.6,
    borderRadius: 8,
  },
  combinedHalfRight: {
    position: 'absolute',
    top: '10%',
    bottom: '8%',
    left: '50.5%',
    right: '3%',
    borderWidth: 1.6,
    borderRadius: 8,
  },
  cornerTL: {
    position: 'absolute',
    top: 4,
    left: 4,
    width: 12,
    height: 12,
    borderTopWidth: 2,
    borderLeftWidth: 2,
  },
  cornerTR: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 12,
    height: 12,
    borderTopWidth: 2,
    borderRightWidth: 2,
  },
  cornerBL: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    width: 12,
    height: 12,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
  },
  cornerBR: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    width: 12,
    height: 12,
    borderBottomWidth: 2,
    borderRightWidth: 2,
  },
  footer: {
    borderTopWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 9,
    gap: 7,
  },
  descRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  descBadge: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.7,
    marginTop: 1,
  },
  descText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
  },
  muscleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  muscleChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  muscleChipText: {
    fontSize: 10,
    fontWeight: '700',
  },
  topRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  zoomBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 8, 20, 0.94)',
    justifyContent: 'center',
    padding: 14,
  },
  zoomCard: {
    borderWidth: 1.5,
    borderRadius: 16,
    overflow: 'hidden',
    maxHeight: '90%',
  },
  zoomHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
    backgroundColor: '#070c18',
    gap: 10,
  },
  zoomTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  zoomCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomStage: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: '#050814',
    position: 'relative',
    overflow: 'hidden',
  },
  zoomDetails: {
    padding: 14,
    gap: 8,
    backgroundColor: '#070c18',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
});
