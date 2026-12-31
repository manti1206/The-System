import { StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Line,
  Polygon,
  Polyline,
  Text as SvgText,
} from 'react-native-svg';
import type { ChartPoint } from '../lib';

interface ProgressChartsSvgProps {
  points: readonly ChartPoint[];
  unit: string;
  accentColor: string;
  fillSoft: string;
  gridColor: string;
  textColor: string;
  emptyMessage: string;
}

export function ProgressChartsSvg({
  points,
  unit,
  accentColor,
  fillSoft,
  gridColor,
  textColor,
  emptyMessage,
}: ProgressChartsSvgProps) {
  if (points.length < 2) {
    const solo = points[0];
    return (
      <View style={[styles.emptyBox, { borderColor: gridColor }]}>
        <Text style={[styles.emptyText, { color: textColor }]}>
          {emptyMessage}
        </Text>
        {solo ? (
          <Text style={[styles.soloValue, { color: accentColor }]}>
            Último dato ({solo.label}): {solo.value} {unit}
          </Text>
        ) : null}
      </View>
    );
  }

  const width = 320;
  const height = 152;
  const padLeft = 38;
  const padRight = 14;
  const padTop = 16;
  const padBottom = 26;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const values = points.map((p) => p.value);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const span = rawMax - rawMin;
  const minVal = span === 0 ? Math.max(0, rawMin - 1) : rawMin - span * 0.12;
  const maxVal = span === 0 ? rawMax + 1 : rawMax + span * 0.12;
  const effectiveSpan = Math.max(0.1, maxVal - minVal);

  const coords = points.map((pt, idx) => {
    const x =
      padLeft + (points.length > 1 ? (idx / (points.length - 1)) * plotW : plotW / 2);
    const ratio = (pt.value - minVal) / effectiveSpan;
    const y = padTop + (1 - ratio) * plotH;
    return { x, y, pt };
  });

  const lineStr = coords
    .map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`)
    .join(' ');

  const firstCoord = coords[0];
  const lastCoord = coords[coords.length - 1];
  const bottomY = padTop + plotH;
  const areaStr =
    firstCoord && lastCoord
      ? `${firstCoord.x.toFixed(1)},${bottomY.toFixed(1)} ${lineStr} ${lastCoord.x.toFixed(1)},${bottomY.toFixed(1)}`
      : '';

  const formatNum = (n: number) =>
    Number.isInteger(n) ? String(n) : n.toFixed(1);

  return (
    <View style={styles.container}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        {[0, 0.5, 1].map((t) => {
          const y = padTop + t * plotH;
          return (
            <Line
              key={`g-${t}`}
              x1={padLeft}
              y1={y}
              x2={width - padRight}
              y2={y}
              stroke={gridColor}
              strokeWidth="1"
              strokeDasharray="4 4"
            />
          );
        })}

        {[0, 0.5, 1].map((t) => {
          const y = padTop + t * plotH + 3;
          const labelVal = maxVal - t * effectiveSpan;
          return (
            <SvgText
              key={`yl-${t}`}
              x={padLeft - 6}
              y={y}
              fontSize="9"
              fill={textColor}
              textAnchor="end"
            >
              {formatNum(labelVal)}
            </SvgText>
          );
        })}

        {areaStr ? <Polygon points={areaStr} fill={fillSoft} /> : null}

        <Polyline
          points={lineStr}
          fill="none"
          stroke={accentColor}
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {coords.map((c, idx) => (
          <Circle
            key={`${c.pt.dateIso}-${idx}`}
            cx={c.x}
            cy={c.y}
            r={idx === coords.length - 1 ? 4 : 2.6}
            fill={idx === coords.length - 1 ? accentColor : '#050814'}
            stroke={accentColor}
            strokeWidth="1.8"
          />
        ))}

        {firstCoord ? (
          <SvgText
            x={firstCoord.x}
            y={height - 6}
            fontSize="9"
            fill={textColor}
            textAnchor="start"
          >
            {firstCoord.pt.label}
          </SvgText>
        ) : null}

        {lastCoord ? (
          <SvgText
            x={lastCoord.x}
            y={height - 6}
            fontSize="9"
            fontWeight="bold"
            fill={accentColor}
            textAnchor="end"
          >
            {lastCoord.pt.label}
          </SvgText>
        ) : null}
      </Svg>

      {lastCoord ? (
        <View style={styles.footerRow}>
          <Text style={[styles.footerText, { color: textColor }]}>
            Mín: {formatNum(rawMin)} {unit} · Máx: {formatNum(rawMax)} {unit}
          </Text>
          <Text style={[styles.footerLatest, { color: accentColor }]}>
            Último: {formatNum(lastCoord.pt.value)} {unit}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 4,
  },
  emptyBox: {
    height: 112,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    gap: 6,
  },
  emptyText: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 17,
  },
  soloValue: {
    fontSize: 12,
    fontWeight: '800',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  footerText: {
    fontSize: 11,
  },
  footerLatest: {
    fontSize: 11,
    fontWeight: '800',
  },
});
