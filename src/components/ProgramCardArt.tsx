import { Ionicons } from '@expo/vector-icons';
import { useId } from 'react';
import {
  Image,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
} from 'react-native';
import Svg, {
  Defs,
  Ellipse,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { useTheme } from '../hooks';
import type { HunterRank } from '../lib';
import { RankHexBadge } from './RankHexBadge';

/**
 * Mapa estático 100% offline para retratos de programas en assets/programs/<programId>.png.
 * Descomenta cada línea a medida que guardes el archivo PNG correspondiente en disco
 * (Metro Bundler falla si require() apunta a un archivo inexistente).
 */
export const PROGRAM_ART_OVERRIDES: Partial<
  Record<string, ImageSourcePropType>
> = {
  // 'prog-e-basic': require('../../assets/programs/prog-e-basic.png'),
  // 'prog-e-dumbbells': require('../../assets/programs/prog-e-dumbbells.png'),
  // 'prog-d-compound': require('../../assets/programs/prog-d-compound.png'),
  // 'prog-c-shadow': require('../../assets/programs/prog-c-shadow.png'),
  // 'prog-b-elite': require('../../assets/programs/prog-b-elite.png'),
  // 'prog-a-crimson-guard': require('../../assets/programs/prog-a-crimson-guard.png'),
  // 'prog-s-monarch': require('../../assets/programs/prog-s-monarch.png'),
};

interface ProgramCardArtProps {
  programId: string;
  rank: HunterRank;
  variant?: 'card' | 'hero';
  locked?: boolean;
}

export function ProgramCardArt({
  programId,
  rank,
  variant = 'card',
  locked = false,
}: ProgramCardArtProps) {
  const { colors } = useTheme();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const rankColor = colors.ranks[rank];
  const bgId = `pc-bg-${uid}`;
  const auraId = `pc-aura-${uid}`;
  const scrimId = `pc-scrim-${uid}`;

  const override = PROGRAM_ART_OVERRIDES[programId];

  return (
    <View
      style={[
        styles.wrap,
        variant === 'hero' ? styles.heroWrap : styles.cardWrap,
        { borderColor: locked ? colors.border : rankColor },
      ]}
    >
      {override ? (
        <Image
          source={override}
          style={styles.fullImage}
          resizeMode="cover"
        />
      ) : (
        <View style={styles.fallbackStage}>
          <Svg
            width="100%"
            height="100%"
            viewBox="0 0 200 240"
            preserveAspectRatio="xMidYMid slice"
            style={StyleSheet.absoluteFill}
          >
            <Defs>
              <LinearGradient id={bgId} x1="0%" y1="0%" x2="0%" y2="100%">
                <Stop offset="0%" stopColor="#0d1428" />
                <Stop offset="55%" stopColor="#060a16" />
                <Stop offset="100%" stopColor="#04060c" />
              </LinearGradient>
              <RadialGradient id={auraId} cx="50%" cy="38%" r="52%">
                <Stop offset="0%" stopColor={rankColor} stopOpacity="0.24" />
                <Stop offset="65%" stopColor={rankColor} stopOpacity="0.05" />
                <Stop offset="100%" stopColor="#04060c" stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Rect x="0" y="0" width="200" height="240" fill={`url(#${bgId})`} />
            <Ellipse cx="100" cy="94" rx="88" ry="80" fill={`url(#${auraId})`} />
          </Svg>

          <View
            style={{
              paddingBottom: variant === 'card' ? 68 : 20,
              paddingTop: locked ? 20 : 0,
            }}
          >
            <RankHexBadge
              label={rank}
              sublabel="RANGO"
              color={rankColor}
              bgColor="rgba(5, 8, 20, 0.85)"
              borderColor={locked ? colors.border : rankColor}
              size={variant === 'hero' ? 88 : 66}
              locked={false}
            />
          </View>
        </View>
      )}

      {/* Always-on bottom dark scrim so overlaid title/equipment stay crisp */}
      <Svg
        width="100%"
        height="100%"
        preserveAspectRatio="none"
        style={styles.scrimLayer}
        pointerEvents="none"
      >
        <Defs>
          <LinearGradient id={scrimId} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#04060c" stopOpacity="0" />
            <Stop offset="42%" stopColor="#04060c" stopOpacity="0.28" />
            <Stop offset="76%" stopColor="#04060c" stopOpacity="0.82" />
            <Stop offset="100%" stopColor="#04060c" stopOpacity="0.96" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${scrimId})`} />
      </Svg>

      {/* Top-right lock cluster: NEVER overlaps bottom title or subtitle */}
      {locked ? (
        <View style={styles.lockOverlay} pointerEvents="none">
          <View style={styles.lockCircle}>
            <Ionicons name="lock-closed" size={14} color="#f1f5f9" />
          </View>
          <View style={styles.lockPill}>
            <Text style={styles.lockText} numberOfLines={1}>
              Rango {rank} requerido
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    overflow: 'hidden',
    backgroundColor: '#050814',
    position: 'relative',
  },
  cardWrap: {
    width: '100%',
    height: '100%',
    borderRadius: 16,
    borderWidth: 1.4,
  },
  heroWrap: {
    width: '100%',
    height: 248,
    borderBottomWidth: 1.5,
  },
  fullImage: {
    width: '100%',
    height: '100%',
  },
  fallbackStage: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrimLayer: {
    ...StyleSheet.absoluteFill,
    zIndex: 2,
  },
  lockOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(4, 6, 14, 0.42)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    padding: 10,
    gap: 6,
    zIndex: 4,
  },
  lockCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(15, 23, 42, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(229, 231, 235, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockPill: {
    backgroundColor: 'rgba(5, 8, 20, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(229, 231, 235, 0.26)',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  lockText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#e5e7eb',
    letterSpacing: 0.4,
  },
});
