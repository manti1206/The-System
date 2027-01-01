import { useEffect, useRef } from 'react';
import { Animated, Easing, Modal, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useTheme } from '../hooks';
import { theme } from '../theme';

interface SystemGeneratingOverlayProps {
  visible: boolean;
  title?: string;
  subtitle?: string;
}

export function SystemGeneratingOverlay({
  visible,
  title = 'GENERANDO...',
  subtitle = 'Inicializando secuencia del Sistema...',
}: SystemGeneratingOverlayProps) {
  const { colors } = useTheme();
  const spin = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;
    spin.setValue(0);
    pulse.setValue(0);

    const spinLoop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 950,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );

    spinLoop.start();
    pulseLoop.start();

    return () => {
      spinLoop.stop();
      pulseLoop.stop();
    };
  }, [visible, spin, pulse]);

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });
  const haloScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.92, 1.08],
  });
  const haloOpacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 0.9],
  });

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.accent,
            },
          ]}
        >
          <View style={styles.spinnerStage}>
            <Animated.View
              style={[
                styles.halo,
                {
                  borderColor: colors.accent,
                  opacity: haloOpacity,
                  transform: [{ scale: haloScale }],
                },
              ]}
            />
            <Animated.View style={{ transform: [{ rotate }] }}>
              <Svg width={68} height={68} viewBox="0 0 68 68">
                <Circle
                  cx="34"
                  cy="34"
                  r="28"
                  fill="none"
                  stroke={colors.glowBorder}
                  strokeWidth="4"
                />
                <Circle
                  cx="34"
                  cy="34"
                  r="28"
                  fill="none"
                  stroke={colors.accent}
                  strokeWidth="4"
                  strokeDasharray="62 120"
                  strokeLinecap="round"
                />
              </Svg>
            </Animated.View>
          </View>

          <Text style={[styles.title, { color: colors.textAccent }]}>
            {title}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {subtitle}
          </Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 8, 20, 0.84)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  card: {
    width: '100%',
    maxWidth: 300,
    borderWidth: 1.5,
    borderRadius: theme.radius.lg,
    paddingVertical: 28,
    paddingHorizontal: 22,
    alignItems: 'center',
    gap: 12,
  },
  spinnerStage: {
    width: 82,
    height: 82,
    alignItems: 'center',
    justifyContent: 'center',
  },
  halo: {
    position: 'absolute',
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 1.5,
  },
  title: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 2.2,
  },
  subtitle: {
    ...theme.typography.mono,
    fontSize: 11,
    textAlign: 'center',
  },
});
