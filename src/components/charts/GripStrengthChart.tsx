import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';

import { theme } from '../../config';

export function GripStrengthChart({
  data,
}: {
  data: { strength: number }[];
}) {
  const [size, setSize] = useState({ width: 0, height: 0 });

  const points = useMemo(() => {
    if (data.length === 0) return '';
    if (size.width === 0 || size.height === 0) return '';

    const padding = 12;
    const w = Math.max(0, size.width - padding * 2);
    const h = Math.max(0, size.height - padding * 2);

    const strengths = data.map((d) => d.strength);
    const min = Math.min(...strengths);
    const max = Math.max(...strengths);
    const range = Math.max(1, max - min);

    return data
      .map((d, idx) => {
        const x = padding + (w * (data.length === 1 ? 0.5 : idx / (data.length - 1)));
        const y = padding + (h - ((d.strength - min) / range) * h);
        return `${x},${y}`;
      })
      .join(' ');
  }, [data, size.height, size.width]);

  return (
    <View
      style={styles.container}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        setSize({ width, height });
      }}
    >
      <Svg width={size.width} height={size.height}>
        <Polyline
          points={points}
          fill="none"
          stroke={theme.colors.blue400}
          strokeWidth={3}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 240,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.slate700,
    overflow: 'hidden',
  },
});
