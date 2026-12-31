import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';
import { useTheme } from '../hooks';
import type { ExercisePoseType } from '../lib';

interface ExercisePoseSvgProps {
  poseType: ExercisePoseType;
}

export function ExercisePoseSvg({ poseType }: ExercisePoseSvgProps) {
  const { colors } = useTheme();
  const c = colors.accent;
  const hi = colors.textAccent;

  const renderPose = () => {
    switch (poseType) {
      case 'pushup':
        return (
          <G>
            <Line x1="25" y1="88" x2="195" y2="88" stroke={colors.border} strokeWidth="2" />
            <Circle cx="152" cy="50" r="8" fill="#1a243b" stroke={c} strokeWidth="2" />
            <Line x1="145" y1="56" x2="72" y2="73" stroke={hi} strokeWidth="5" strokeLinecap="round" />
            <Line x1="72" y1="73" x2="45" y2="86" stroke={c} strokeWidth="4" strokeLinecap="round" />
            <Line x1="140" y1="58" x2="145" y2="86" stroke={c} strokeWidth="4" strokeLinecap="round" />
            <Path d="M128 32 L128 46 M123 41 L128 46 L133 41" stroke={c} strokeWidth="2" fill="none" strokeLinecap="round" />
          </G>
        );
      case 'bench':
        return (
          <G>
            <Rect x="45" y="68" width="130" height="8" rx="3" fill="#1a243b" stroke={colors.border} strokeWidth="1.5" />
            <Line x1="65" y1="76" x2="65" y2="92" stroke={colors.border} strokeWidth="3" />
            <Line x1="155" y1="76" x2="155" y2="92" stroke={colors.border} strokeWidth="3" />
            <Circle cx="68" cy="57" r="7" fill="#1a243b" stroke={c} strokeWidth="2" />
            <Line x1="76" y1="62" x2="145" y2="62" stroke={hi} strokeWidth="5" strokeLinecap="round" />
            <Line x1="145" y1="62" x2="165" y2="88" stroke={c} strokeWidth="4" strokeLinecap="round" />
            <Line x1="98" y1="62" x2="98" y2="28" stroke={c} strokeWidth="4" strokeLinecap="round" />
            <Line x1="78" y1="28" x2="118" y2="28" stroke={hi} strokeWidth="4" strokeLinecap="round" />
            <Circle cx="78" cy="28" r="6" fill={c} />
            <Circle cx="118" cy="28" r="6" fill={c} />
          </G>
        );
      case 'pullup':
        return (
          <G>
            <Line x1="45" y1="18" x2="175" y2="18" stroke={hi} strokeWidth="4" strokeLinecap="round" />
            <Circle cx="110" cy="40" r="8" fill="#1a243b" stroke={c} strokeWidth="2" />
            <Line x1="110" y1="48" x2="110" y2="75" stroke={hi} strokeWidth="5" strokeLinecap="round" />
            <Line x1="100" y1="50" x2="88" y2="18" stroke={c} strokeWidth="4" strokeLinecap="round" />
            <Line x1="120" y1="50" x2="132" y2="18" stroke={c} strokeWidth="4" strokeLinecap="round" />
            <Line x1="105" y1="75" x2="100" y2="96" stroke={c} strokeWidth="4" strokeLinecap="round" />
            <Line x1="115" y1="75" x2="120" y2="96" stroke={c} strokeWidth="4" strokeLinecap="round" />
          </G>
        );
      case 'row':
        return (
          <G>
            <Line x1="30" y1="90" x2="190" y2="90" stroke={colors.border} strokeWidth="2" />
            <Circle cx="138" cy="42" r="8" fill="#1a243b" stroke={c} strokeWidth="2" />
            <Line x1="130" y1="48" x2="86" y2="62" stroke={hi} strokeWidth="5" strokeLinecap="round" />
            <Line x1="86" y1="62" x2="78" y2="88" stroke={c} strokeWidth="4" strokeLinecap="round" />
            <Line x1="124" y1="52" x2="118" y2="78" stroke={c} strokeWidth="4" strokeLinecap="round" />
            <Circle cx="118" cy="80" r="6" fill={c} />
            <Path d="M158 76 L158 56 M153 61 L158 56 L163 61" stroke={c} strokeWidth="2" fill="none" strokeLinecap="round" />
          </G>
        );
      case 'squat':
        return (
          <G>
            <Line x1="35" y1="92" x2="185" y2="92" stroke={colors.border} strokeWidth="2" />
            <Circle cx="106" cy="28" r="8" fill="#1a243b" stroke={c} strokeWidth="2" />
            <Line x1="104" y1="36" x2="88" y2="64" stroke={hi} strokeWidth="5" strokeLinecap="round" />
            <Line x1="88" y1="64" x2="126" y2="66" stroke={c} strokeWidth="5" strokeLinecap="round" />
            <Line x1="126" y1="66" x2="114" y2="90" stroke={c} strokeWidth="4.5" strokeLinecap="round" />
            <Line x1="100" y1="42" x2="132" y2="42" stroke={hi} strokeWidth="3.5" strokeLinecap="round" />
            <Path d="M62 46 L62 66 M57 61 L62 66 L67 61" stroke={c} strokeWidth="2" fill="none" strokeLinecap="round" />
          </G>
        );
      case 'deadlift':
        return (
          <G>
            <Line x1="30" y1="92" x2="190" y2="92" stroke={colors.border} strokeWidth="2" />
            <Circle cx="136" cy="36" r="8" fill="#1a243b" stroke={c} strokeWidth="2" />
            <Line x1="129" y1="42" x2="84" y2="56" stroke={hi} strokeWidth="5" strokeLinecap="round" />
            <Line x1="84" y1="56" x2="96" y2="90" stroke={c} strokeWidth="4.5" strokeLinecap="round" />
            <Line x1="124" y1="44" x2="124" y2="82" stroke={c} strokeWidth="3.5" strokeLinecap="round" />
            <Circle cx="124" cy="82" r="9" fill="#0a0f24" stroke={hi} strokeWidth="3" />
          </G>
        );
      case 'press_overhead':
        return (
          <G>
            <Line x1="40" y1="92" x2="180" y2="92" stroke={colors.border} strokeWidth="2" />
            <Circle cx="110" cy="40" r="8" fill="#1a243b" stroke={c} strokeWidth="2" />
            <Line x1="110" y1="48" x2="110" y2="74" stroke={hi} strokeWidth="5" strokeLinecap="round" />
            <Line x1="103" y1="74" x2="98" y2="91" stroke={c} strokeWidth="4" strokeLinecap="round" />
            <Line x1="117" y1="74" x2="122" y2="91" stroke={c} strokeWidth="4" strokeLinecap="round" />
            <Line x1="94" y1="50" x2="86" y2="20" stroke={c} strokeWidth="3.5" strokeLinecap="round" />
            <Line x1="126" y1="50" x2="134" y2="20" stroke={c} strokeWidth="3.5" strokeLinecap="round" />
            <Circle cx="86" cy="20" r="5" fill={hi} />
            <Circle cx="134" cy="20" r="5" fill={hi} />
          </G>
        );
      case 'curl':
        return (
          <G>
            <Line x1="45" y1="92" x2="175" y2="92" stroke={colors.border} strokeWidth="2" />
            <Circle cx="105" cy="28" r="8" fill="#1a243b" stroke={c} strokeWidth="2" />
            <Line x1="105" y1="36" x2="105" y2="68" stroke={hi} strokeWidth="5" strokeLinecap="round" />
            <Line x1="100" y1="68" x2="96" y2="91" stroke={c} strokeWidth="4" strokeLinecap="round" />
            <Line x1="110" y1="68" x2="114" y2="91" stroke={c} strokeWidth="4" strokeLinecap="round" />
            <Path d="M108 42 L108 58 L128 48" stroke={c} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <Circle cx="130" cy="46" r="5.5" fill={hi} />
          </G>
        );
      case 'core':
        return (
          <G>
            <Line x1="25" y1="88" x2="195" y2="88" stroke={colors.border} strokeWidth="2" />
            <Circle cx="74" cy="54" r="8" fill="#1a243b" stroke={c} strokeWidth="2" />
            <Path d="M80 61 Q98 84 128 84" stroke={hi} strokeWidth="5" fill="none" strokeLinecap="round" />
            <Line x1="128" y1="84" x2="148" y2="56" stroke={c} strokeWidth="4.5" strokeLinecap="round" />
            <Line x1="148" y1="56" x2="164" y2="86" stroke={c} strokeWidth="4.5" strokeLinecap="round" />
          </G>
        );
      case 'conditioning':
        return (
          <G>
            <Line x1="35" y1="92" x2="185" y2="92" stroke={colors.border} strokeWidth="2" />
            <Circle cx="110" cy="24" r="8" fill="#1a243b" stroke={c} strokeWidth="2" />
            <Line x1="110" y1="32" x2="110" y2="58" stroke={hi} strokeWidth="5" strokeLinecap="round" />
            <Line x1="110" y1="36" x2="88" y2="16" stroke={c} strokeWidth="3.5" strokeLinecap="round" />
            <Line x1="110" y1="36" x2="132" y2="16" stroke={c} strokeWidth="3.5" strokeLinecap="round" />
            <Line x1="106" y1="58" x2="94" y2="78" stroke={c} strokeWidth="4" strokeLinecap="round" />
            <Line x1="114" y1="58" x2="126" y2="78" stroke={c} strokeWidth="4" strokeLinecap="round" />
            <Path d="M62 72 L62 42 M57 47 L62 42 L67 47" stroke={hi} strokeWidth="2" fill="none" strokeLinecap="round" />
          </G>
        );
    }
  };

  return (
    <View
      style={[
        styles.box,
        { backgroundColor: colors.bg, borderColor: colors.glowBorder },
      ]}
    >
      <Svg width="100%" height={106} viewBox="0 0 220 106">
        {renderPose()}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderWidth: 1,
    borderRadius: 12,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
