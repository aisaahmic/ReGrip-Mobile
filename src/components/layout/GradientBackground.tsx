import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { theme } from '../../config';

export function GradientBackground({ children }: { children: React.ReactNode }) {
  return (
    <LinearGradient
      colors={[theme.colors.slate900, theme.colors.blue900, theme.colors.slate900]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <View style={styles.inner}>{children}</View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  inner: {
    flex: 1,
    padding: theme.spacing.md,
  },
});
