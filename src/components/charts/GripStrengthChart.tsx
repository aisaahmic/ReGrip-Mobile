import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polyline, Text as SvgText } from 'react-native-svg';

import { theme } from '../../config';

export function GripStrengthChart({
  data,
}: {
  data: { date: string; strength: number }[];
}) {
  const [size, setSize] = useState({ width: 0, height: 0 });

  const chartElements = useMemo(() => {
    if (data.length === 0 || size.width === 0 || size.height === 0) {
      return { points: '', coords: [], yLabels: [], gridLines: [] };
    }

    const paddingLeft = 40;
    const paddingRight = 20;
    const paddingTop = 20;
    const paddingBottom = 40;
    const w = Math.max(0, size.width - paddingLeft - paddingRight);
    const h = Math.max(0, size.height - paddingTop - paddingBottom);

    const strengths = data.map((d) => d.strength);
    const minStrength = Math.min(...strengths);
    const maxStrength = Math.max(...strengths);
    const range = Math.max(1, maxStrength - minStrength);
    
    // Add some padding to min/max for better visualization
    const yMin = Math.max(0, minStrength - range * 0.1);
    const yMax = maxStrength + range * 0.1;
    const yRange = yMax - yMin;

    // Calculate coordinates
    const coords = data.map((d, idx) => {
      const x = paddingLeft + (w * (data.length === 1 ? 0.5 : idx / (data.length - 1)));
      const y = paddingTop + (h - ((d.strength - yMin) / yRange) * h);
      return { x, y, strength: d.strength, date: d.date };
    });

    const points = coords.map((c) => `${c.x},${c.y}`).join(' ');

    // Y-axis labels (5 labels)
    const yLabels = Array.from({ length: 5 }, (_, i) => {
      const value = yMin + (yRange * (4 - i)) / 4;
      const y = paddingTop + (h * i) / 4;
      return { value: Math.round(value), y };
    });

    // Grid lines
    const gridLines = yLabels.map((label) => ({
      y: label.y,
      x1: paddingLeft,
      x2: paddingLeft + w,
    }));

    return { points, coords, yLabels, gridLines };
  }, [data, size.height, size.width]);

  const { points, coords, yLabels, gridLines } = chartElements;

  return (
    <View style={styles.wrapper}>
      <View
        style={styles.container}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          setSize({ width, height });
        }}
      >
        {size.width > 0 && size.height > 0 && (
          <Svg width={size.width} height={size.height}>
            {/* Grid lines */}
            {gridLines.map((line, idx) => (
              <Line
                key={`grid-${idx}`}
                x1={line.x1}
                y1={line.y}
                x2={line.x2}
                y2={line.y}
                stroke={theme.colors.slate600}
                strokeWidth={1}
                strokeDasharray="4,4"
              />
            ))}

            {/* Line chart */}
            <Polyline
              points={points}
              fill="none"
              stroke={theme.colors.blue400}
              strokeWidth={3}
              strokeLinejoin="round"
              strokeLinecap="round"
            />

            {/* Data points */}
            {coords.map((coord, idx) => (
              <Circle
                key={`point-${idx}`}
                cx={coord.x}
                cy={coord.y}
                r={5}
                fill={theme.colors.blue400}
                stroke={theme.colors.slate900}
                strokeWidth={2}
              />
            ))}

            {/* Y-axis labels */}
            {yLabels.map((label, idx) => (
              <SvgText
                key={`ylabel-${idx}`}
                x={35}
                y={label.y + 4}
                fill={theme.colors.slate400}
                fontSize={12}
                textAnchor="end"
              >
                {label.value}
              </SvgText>
            ))}
          </Svg>
        )}
      </View>

      {/* X-axis date labels */}
      {data.length > 0 && size.width > 0 && (
        <View style={styles.xAxisLabelsContainer}>
          {coords.map((coord, idx) => {
            // Show max 7 labels to avoid crowding
            const step = Math.ceil(data.length / 7);
            if (idx % step !== 0 && idx !== data.length - 1) return null;
            
            return (
              <Text 
                key={`xlabel-${idx}`} 
                style={[styles.xLabel, { position: 'absolute', left: coord.x - 5, bottom: 8 }]}
              >
                {coord.date}
              </Text>
            );
          })}
        </View>
      )}

      {/* Y-axis label */}
      <Text style={styles.yAxisLabel}>Grip Strength (kg)</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
  },
  container: {
    height: 280,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.slate700,
    overflow: 'hidden',
  },
  xAxisLabelsContainer: {
    position: 'relative',
    paddingTop: 12,
    paddingBottom: 8,
    minHeight: 100,
    width: '100%',
  },
  xLabel: {
    color: theme.colors.slate400,
    fontSize: 10,
    transform: [{ rotate: '-90deg' }],
    transformOrigin: 'bottom left',
    width: 100,
    textAlign: 'left',
  },
  yAxisLabel: {
    position: 'absolute',
    left: 8,
    top: 140,
    color: theme.colors.slate400,
    fontSize: 11,
    fontWeight: '600',
    transform: [{ rotate: '-90deg' }],
    transformOrigin: 'left center',
  },
});
