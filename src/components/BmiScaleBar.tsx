import { StyleSheet, Text, View } from 'react-native';
import type { BmiCategory } from '../lib';

interface BmiScaleBarProps {
  bmi: number;
  category: BmiCategory;
  scaleRatio: number;
  textColor: string;
  mutedColor: string;
  markerColor: string;
}

const BMI_LABELS: Readonly<Record<BmiCategory, string>> = {
  underweight: 'Bajo peso',
  normal: 'Normal',
  overweight: 'Sobrepeso',
  obese: 'Obesidad',
};

const BMI_COLORS: Readonly<Record<BmiCategory, string>> = {
  underweight: '#38bdf8',
  normal: '#22e58b',
  overweight: '#f59e0b',
  obese: '#ff4560',
};

export function BmiScaleBar({
  bmi,
  category,
  scaleRatio,
  textColor,
  mutedColor,
  markerColor,
}: BmiScaleBarProps) {
  const pct = Math.min(98, Math.max(2, Math.round(scaleRatio * 100)));
  const activeColor = BMI_COLORS[category];

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: textColor }]}>ESCALA IMC</Text>
        <View style={[styles.badge, { borderColor: activeColor }]}>
          <Text style={[styles.badgeText, { color: activeColor }]}>
            {bmi} · {BMI_LABELS[category]}
          </Text>
        </View>
      </View>

      <View style={styles.trackWrap}>
        <View style={styles.segments}>
          <View style={[styles.seg, { flex: 3.5, backgroundColor: '#38bdf8' }]} />
          <View style={[styles.seg, { flex: 6.5, backgroundColor: '#22e58b' }]} />
          <View style={[styles.seg, { flex: 5, backgroundColor: '#f59e0b' }]} />
          <View style={[styles.seg, { flex: 8, backgroundColor: '#ff4560' }]} />
        </View>
        <View
          style={[
            styles.marker,
            {
              left: `${pct}%`,
              backgroundColor: markerColor,
              borderColor: '#050814',
            },
          ]}
        />
      </View>

      <View style={styles.legendRow}>
        <Text style={[styles.legend, { color: mutedColor }]}>15</Text>
        <Text style={[styles.legend, { color: mutedColor }]}>18.5</Text>
        <Text style={[styles.legend, { color: mutedColor }]}>25</Text>
        <Text style={[styles.legend, { color: mutedColor }]}>30</Text>
        <Text style={[styles.legend, { color: mutedColor }]}>38+</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  badge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  trackWrap: {
    position: 'relative',
    justifyContent: 'center',
    height: 18,
  },
  segments: {
    flexDirection: 'row',
    height: 9,
    borderRadius: 999,
    overflow: 'hidden',
    gap: 2,
  },
  seg: {
    height: '100%',
    borderRadius: 3,
  },
  marker: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    marginLeft: -7,
    top: 2,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  legend: {
    fontSize: 10,
    fontWeight: '600',
  },
});
