import { StyleSheet, View } from 'react-native';
import Svg, { Path, Polygon } from 'react-native-svg';

interface HunterEmblemProps {
  accentColor: string;
  bgColor?: string;
  glowBorder?: string;
  size?: number;
}

export function HunterEmblem({
  accentColor,
  bgColor = '#050814',
  glowBorder,
  size = 56,
}: HunterEmblemProps) {
  const borderColor = glowBorder ?? `${accentColor}55`;

  return (
    <View
      style={[
        styles.frame,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.25),
          backgroundColor: bgColor,
          borderColor,
        },
      ]}
    >
      <Svg width={size - 4} height={size - 4} viewBox="0 0 100 100">
        {/* Outer angular hood silhouette */}
        <Path
          d="M50 10 L71 22 L76 44 L70 59 L90 73 L76 80 L65 72 L50 88 L35 72 L24 80 L10 73 L30 59 L24 44 L29 22 Z"
          fill="#0b1324"
          stroke={accentColor}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        {/* Inner shadow cavity */}
        <Path
          d="M50 20 L65 30 L67 49 L58 67 L50 74 L42 67 L33 49 L35 30 Z"
          fill="#04070f"
        />
        {/* Hood armor seams */}
        <Path
          d="M50 11 L50 21 M31 28 L39 32 M69 28 L61 32"
          stroke={accentColor}
          strokeOpacity="0.65"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Shoulder accents */}
        <Path
          d="M17 72 L33 65 M83 72 L67 65"
          stroke={accentColor}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Sharp glowing eyes */}
        <Polygon points="37,46 47,50 45,54 39,51" fill={accentColor} />
        <Polygon points="63,46 53,50 55,54 61,51" fill={accentColor} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
