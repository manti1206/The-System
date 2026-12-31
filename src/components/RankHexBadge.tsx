import { StyleSheet, Text, View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';

interface RankHexBadgeProps {
  label: string;
  color: string;
  bgColor: string;
  borderColor?: string;
  size?: number;
  locked?: boolean;
  sublabel?: string;
}

export function RankHexBadge({
  label,
  color,
  bgColor,
  borderColor,
  size = 64,
  locked = false,
  sublabel,
}: RankHexBadgeProps) {
  const height = Math.round(size * 1.08);
  const strokeColor = locked ? borderColor ?? 'rgba(255,255,255,0.18)' : color;
  const innerStroke = locked ? 'rgba(255,255,255,0.08)' : borderColor ?? color;

  return (
    <View style={[styles.wrap, { width: size, height }]}>
      <Svg width={size} height={height} viewBox="0 0 64 70">
        <Polygon
          points="32,3 60,19 60,51 32,67 4,51 4,19"
          fill={bgColor}
          stroke={strokeColor}
          strokeWidth={locked ? 1.5 : 2.4}
          strokeDasharray={locked ? '4 3' : undefined}
        />
        <Polygon
          points="32,9 54,22 54,48 32,61 10,48 10,22"
          fill="none"
          stroke={innerStroke}
          strokeOpacity={locked ? 0.5 : 0.45}
          strokeWidth={1.1}
        />
      </Svg>
      <View style={styles.center}>
        {sublabel ? (
          <Text style={[styles.sublabel, { color: locked ? '#6b7a99' : '#a8b8d8' }]}>
            {sublabel}
          </Text>
        ) : null}
        <Text
          style={[
            styles.label,
            {
              color: locked ? '#6b7a99' : color,
              fontSize: Math.round(size * (sublabel ? 0.34 : 0.36)),
            },
          ]}
        >
          {locked ? '?' : label}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sublabel: {
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: -2,
  },
  label: {
    fontWeight: '900',
  },
});
