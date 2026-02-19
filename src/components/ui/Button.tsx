import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { theme } from '../../config';

type ButtonVariant = 'primary' | 'outline' | 'destructive' | 'ghost';

export function Button({
  title,
  leftIcon,
  onPress,
  disabled,
  loading,
  variant = 'primary',
  style,
  textStyle,
  ...rest
}: {
  title: string;
  leftIcon?: React.ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: ButtonVariant;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
} & Omit<PressableProps, 'onPress'>) {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={isDisabled ? undefined : onPress}
      style={({ pressed }) => [
        styles.base,
        variant === 'primary' ? styles.primary : undefined,
        variant === 'outline' ? styles.outline : undefined,
        variant === 'destructive' ? styles.destructive : undefined,
        variant === 'ghost' ? styles.ghost : undefined,
        pressed && !isDisabled ? styles.pressed : undefined,
        isDisabled ? styles.disabled : undefined,
        style,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'outline' || variant === 'ghost' ? theme.colors.white : theme.colors.white} />
      ) : (
        <View style={[styles.contentRow, leftIcon ? styles.contentRowWithIcon : undefined]}>
          {leftIcon ? <View style={styles.leftIcon}>{leftIcon}</View> : null}
          <Text
            style={[
              styles.text,
              variant === 'outline' || variant === 'ghost' ? styles.textOnDark : undefined,
              variant === 'destructive' ? styles.textOnDark : undefined,
              textStyle,
            ]}
          >
            {title}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 48,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.md,
  },
  pressed: {
    opacity: 0.9,
  },
  disabled: {
    opacity: 0.5,
  },
  primary: {
    backgroundColor: theme.colors.blue600,
  },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: theme.colors.slate600,
  },
  destructive: {
    backgroundColor: theme.colors.red500,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  text: {
    color: theme.colors.white,
    fontSize: theme.fontSize.md,
    fontWeight: '600',
  },
  textOnDark: {
    color: theme.colors.white,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentRowWithIcon: {
    gap: 8,
  },
  leftIcon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
