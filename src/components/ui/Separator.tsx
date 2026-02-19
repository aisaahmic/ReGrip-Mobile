import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { theme } from '../../config';

export function Separator({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.sep, style]} />;
}

const styles = StyleSheet.create({
  sep: {
    height: 1,
    backgroundColor: theme.colors.slate700,
  },
});
