import Svg, {
  Circle,
  Ellipse,
  G,
  Line,
  Path,
  Polygon,
  Rect,
} from 'react-native-svg';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../hooks';
import type { ManualAvatarId } from '../lib';

interface SystemAvatarProps {
  avatar: ManualAvatarId;
  size?: number;
}

const ACCENT_BY_AVATAR: Readonly<Record<ManualAvatarId, string>> = {
  hunter_welcome: '#00d4ff',
  hunter_status: '#22e58b',
  scout_missions: '#00d4ff',
  athlete_training: '#38bdf8',
  scholar_focus: '#a855f7',
  merchant_boss: '#ff4560',
  core_settings: '#f4c542',
};

function renderArtwork(avatar: ManualAvatarId) {
  switch (avatar) {
    case 'hunter_welcome':
      return (
        <G>
          {/* Neon aura ring */}
          <Circle cx="32" cy="34" r="24" fill="rgba(0,212,255,0.08)" stroke="#00d4ff" strokeOpacity="0.4" strokeWidth="1.2" />
          {/* Cloak shoulders */}
          <Path d="M14 56 C16 40, 24 35, 32 35 C40 35, 48 40, 50 56 Z" fill="#111936" stroke="#00d4ff" strokeWidth="1.5" />
          {/* Inner scarf */}
          <Path d="M24 36 L32 45 L40 36" fill="none" stroke="#00d4ff" strokeWidth="1.8" strokeLinecap="round" />
          {/* Chibi head & hair silhouette */}
          <Circle cx="32" cy="24" r="11" fill="#0f172a" stroke="#e8f1ff" strokeOpacity="0.7" strokeWidth="1.2" />
          <Path d="M21 22 L24 12 L29 17 L33 10 L37 16 L43 13 L43 22" fill="#0a0f24" stroke="#00d4ff" strokeWidth="1.2" strokeLinejoin="round" />
          {/* Glowing hunter eyes */}
          <Rect x="26" y="23" width="4.5" height="2" rx="1" fill="#00d4ff" />
          <Rect x="33.5" y="23" width="4.5" height="2" rx="1" fill="#00d4ff" />
          {/* Aura sparks */}
          <Polygon points="14,18 16,14 18,18 16,22" fill="#00d4ff" />
          <Polygon points="48,16 49.5,13 51,16 49.5,19" fill="#22e58b" />
        </G>
      );

    case 'hunter_status':
      return (
        <G>
          {/* Level-up arrows */}
          <Path d="M14 28 L18 22 L22 28" fill="none" stroke="#22e58b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <Line x1="18" y1="22" x2="18" y2="38" stroke="#22e58b" strokeWidth="1.6" strokeLinecap="round" />
          <Path d="M42 22 L46 16 L50 22" fill="none" stroke="#00d4ff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <Line x1="46" y1="16" x2="46" y2="34" stroke="#00d4ff" strokeWidth="1.6" strokeLinecap="round" />
          {/* Body */}
          <Path d="M20 56 C21 42, 26 37, 32 37 C38 37, 43 42, 44 56 Z" fill="#111936" stroke="#22e58b" strokeWidth="1.5" />
          {/* Energy core */}
          <Polygon points="32,40 36,45 32,50 28,45" fill="#00d4ff" stroke="#e8f1ff" strokeWidth="0.9" />
          {/* Head */}
          <Circle cx="32" cy="25" r="10.5" fill="#0f172a" stroke="#22e58b" strokeWidth="1.4" />
          <Rect x="25.5" y="23" width="13" height="4" rx="2" fill="#050814" stroke="#00d4ff" strokeWidth="1.2" />
          <Circle cx="29" cy="25" r="1.4" fill="#22e58b" />
          <Circle cx="35" cy="25" r="1.4" fill="#22e58b" />
          {/* Base ring */}
          <Ellipse cx="32" cy="56" rx="18" ry="3" fill="rgba(34,229,139,0.2)" />
        </G>
      );

    case 'scout_missions':
      return (
        <G>
          {/* Holographic quest board */}
          <Rect x="34" y="13" width="21" height="28" rx="3" fill="#0a0f24" stroke="#00d4ff" strokeWidth="1.4" />
          <Line x1="38" y1="20" x2="50" y2="20" stroke="#22e58b" strokeWidth="1.8" strokeLinecap="round" />
          <Line x1="38" y1="27" x2="49" y2="27" stroke="#8aa0c8" strokeWidth="1.6" strokeLinecap="round" />
          <Line x1="38" y1="34" x2="46" y2="34" stroke="#8aa0c8" strokeWidth="1.6" strokeLinecap="round" />
          <Path d="M46 31 L48.5 34 L53 28" fill="none" stroke="#22e58b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          {/* Scout character */}
          <Path d="M10 56 C11 42, 16 37, 23 37 C29 37, 34 42, 35 56 Z" fill="#111936" stroke="#00d4ff" strokeWidth="1.4" />
          <Circle cx="23" cy="25" r="9.5" fill="#0f172a" stroke="#e8f1ff" strokeOpacity="0.7" strokeWidth="1.2" />
          {/* Hood / visor */}
          <Path d="M13 24 C13 14, 33 14, 33 24" fill="#111936" stroke="#00d4ff" strokeWidth="1.2" />
          <Rect x="18" y="24" width="4" height="2" rx="1" fill="#00d4ff" />
          <Rect x="24" y="24" width="4" height="2" rx="1" fill="#00d4ff" />
        </G>
      );

    case 'athlete_training':
      return (
        <G>
          {/* Neon barbell overhead */}
          <Line x1="8" y1="15" x2="56" y2="15" stroke="#e8f1ff" strokeWidth="2.4" strokeLinecap="round" />
          <Rect x="8" y="8" width="5" height="14" rx="1.5" fill="#00d4ff" />
          <Rect x="14" y="10" width="3.5" height="10" rx="1" fill="#38bdf8" />
          <Rect x="51" y="8" width="5" height="14" rx="1.5" fill="#00d4ff" />
          <Rect x="46.5" y="10" width="3.5" height="10" rx="1" fill="#38bdf8" />
          {/* Arms holding bar */}
          <Path d="M22 39 L19 25 L21 15" fill="none" stroke="#38bdf8" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M42 39 L45 25 L43 15" fill="none" stroke="#38bdf8" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          {/* Torso */}
          <Path d="M21 56 L22 38 L42 38 L43 56 Z" fill="#111936" stroke="#00d4ff" strokeWidth="1.5" />
          <Line x1="27" y1="44" x2="37" y2="44" stroke="#00d4ff" strokeOpacity="0.6" strokeWidth="1.4" />
          {/* Head + headband */}
          <Circle cx="32" cy="29" r="9.5" fill="#0f172a" stroke="#e8f1ff" strokeOpacity="0.7" strokeWidth="1.2" />
          <Rect x="22.5" y="23" width="19" height="3.2" rx="1.5" fill="#00d4ff" />
          <Circle cx="28.5" cy="30" r="1.4" fill="#e8f1ff" />
          <Circle cx="35.5" cy="30" r="1.4" fill="#e8f1ff" />
        </G>
      );

    case 'scholar_focus':
      return (
        <G>
          {/* Pomodoro halo ring */}
          <Circle cx="32" cy="30" r="22" fill="none" stroke="#a855f7" strokeOpacity="0.35" strokeWidth="2.5" />
          <Path d="M32 8 A22 22 0 0 1 54 30" fill="none" stroke="#00d4ff" strokeWidth="3" strokeLinecap="round" />
          {/* Body */}
          <Path d="M17 56 C18 42, 24 38, 32 38 C40 38, 46 42, 47 56 Z" fill="#111936" stroke="#a855f7" strokeWidth="1.5" />
          {/* Headphones */}
          <Path d="M20 26 C20 14, 44 14, 44 26" fill="none" stroke="#00d4ff" strokeWidth="2.4" strokeLinecap="round" />
          <Rect x="17" y="24" width="5" height="9" rx="2" fill="#a855f7" stroke="#00d4ff" strokeWidth="1" />
          <Rect x="42" y="24" width="5" height="9" rx="2" fill="#a855f7" stroke="#00d4ff" strokeWidth="1" />
          {/* Head & glasses */}
          <Circle cx="32" cy="27" r="10" fill="#0f172a" stroke="#e8f1ff" strokeOpacity="0.7" strokeWidth="1.2" />
          <Rect x="24.5" y="25" width="6.5" height="4.5" rx="1.2" fill="none" stroke="#00d4ff" strokeWidth="1.3" />
          <Rect x="33" y="25" width="6.5" height="4.5" rx="1.2" fill="none" stroke="#00d4ff" strokeWidth="1.3" />
          <Line x1="31" y1="27.2" x2="33" y2="27.2" stroke="#00d4ff" strokeWidth="1.3" />
          {/* Timer badge */}
          <Circle cx="49" cy="49" r="7" fill="#0a0f24" stroke="#f4c542" strokeWidth="1.3" />
          <Path d="M49 45 L49 49 L52 50.5" fill="none" stroke="#f4c542" strokeWidth="1.3" strokeLinecap="round" />
        </G>
      );

    case 'merchant_boss':
      return (
        <G>
          {/* Floating neon sword */}
          <Line x1="51" y1="10" x2="45" y2="42" stroke="#ff4560" strokeWidth="2.5" strokeLinecap="round" />
          <Line x1="41" y1="36" x2="51" y2="38" stroke="#f4c542" strokeWidth="2.5" strokeLinecap="round" />
          {/* Horns / crown */}
          <Polygon points="21,19 16,8 27,15" fill="#ff4560" stroke="#f4c542" strokeWidth="1" />
          <Polygon points="41,19 46,8 35,15" fill="#ff4560" stroke="#f4c542" strokeWidth="1" />
          {/* Armored torso */}
          <Path d="M13 56 L16 37 L44 37 L47 56 Z" fill="#1b1021" stroke="#ff4560" strokeWidth="1.6" />
          <Polygon points="30,39 36,46 30,52 24,46" fill="#f4c542" />
          {/* Knight helmet head */}
          <Rect x="20" y="16" width="20" height="19" rx="7" fill="#0a0f24" stroke="#ff4560" strokeWidth="1.5" />
          {/* Glowing visor */}
          <Polygon points="23,25 29,26.5 23,28" fill="#ff4560" />
          <Polygon points="37,25 31,26.5 37,28" fill="#ff4560" />
          {/* Gold coin */}
          <Circle cx="13" cy="46" r="6" fill="#0a0f24" stroke="#f4c542" strokeWidth="1.5" />
          <Circle cx="13" cy="46" r="2.2" fill="#f4c542" />
        </G>
      );

    case 'core_settings':
      return (
        <G>
          {/* Outer gear notches */}
          <Circle cx="32" cy="32" r="21" fill="rgba(244,197,66,0.06)" stroke="#f4c542" strokeOpacity="0.45" strokeWidth="1.4" strokeDasharray="4 4" />
          {/* Antenna */}
          <Line x1="32" y1="9" x2="32" y2="16" stroke="#00d4ff" strokeWidth="2" strokeLinecap="round" />
          <Circle cx="32" cy="8" r="2.5" fill="#f4c542" />
          {/* Robot body */}
          <Rect x="20" y="38" width="24" height="16" rx="5" fill="#111936" stroke="#00d4ff" strokeWidth="1.5" />
          {/* Shield icon on chest */}
          <Path d="M32 41 L37 43 L37 47 C37 50, 32 52, 32 52 C32 52, 27 50, 27 47 L27 43 Z" fill="rgba(0,212,255,0.22)" stroke="#f4c542" strokeWidth="1.2" />
          {/* Robot head */}
          <Rect x="17" y="16" width="30" height="20" rx="7" fill="#0a0f24" stroke="#00d4ff" strokeWidth="1.6" />
          {/* Optical visor */}
          <Rect x="22" y="22" width="20" height="8" rx="3" fill="#050814" stroke="#00d4ff" strokeWidth="1" />
          <Circle cx="27" cy="26" r="2.2" fill="#00d4ff" />
          <Circle cx="37" cy="26" r="2.2" fill="#00d4ff" />
        </G>
      );
  }
}

export function SystemAvatar({ avatar, size = 56 }: SystemAvatarProps) {
  const { colors } = useTheme();
  const accent = ACCENT_BY_AVATAR[avatar];

  return (
    <View
      style={[
        styles.frame,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.24),
          backgroundColor: colors.bg,
          borderColor: accent,
        },
      ]}
    >
      <Svg width={size - 6} height={size - 6} viewBox="0 0 64 64">
        {renderArtwork(avatar)}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
