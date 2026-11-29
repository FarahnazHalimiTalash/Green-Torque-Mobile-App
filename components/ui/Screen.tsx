import { LinearGradient } from 'expo-linear-gradient';
import { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PageWatermark } from '@/components/ui/PageWatermark';
import { colors, gradients, spacing } from '@/constants/theme';

type Props = {
  children: ReactNode;
  scroll?: boolean;
  style?: ViewStyle;
  includeTopInset?: boolean;
  variant?: 'default' | 'hero';
};

export function Screen({
  children,
  scroll = true,
  style,
  includeTopInset = true,
  variant = 'default',
}: Props) {
  const body = scroll ? (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.content, style]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.content, styles.fill, style]}>{children}</View>
  );

  return (
    <SafeAreaView
      style={styles.safe}
      edges={includeTopInset ? ['top', 'left', 'right'] : ['left', 'right']}>
      <View style={styles.frame}>
        <LinearGradient
          colors={variant === 'hero' ? [...gradients.hero] : [...gradients.screen]}
          start={{ x: 0.05, y: 0 }}
          end={{ x: 0.95, y: 1 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
        <PageWatermark />
        <View style={styles.shell}>{body}</View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  frame: {
    flex: 1,
    overflow: 'hidden',
  },
  shell: {
    flex: 1,
    zIndex: 1,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    backgroundColor: 'transparent',
  },
  scroll: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 110,
    backgroundColor: 'transparent',
  },
  fill: {
    flex: 1,
  },
});
