import { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PageWatermark } from '@/components/ui/PageWatermark';
import { colors, spacing } from '@/constants/theme';

type Props = {
  children: ReactNode;
  scroll?: boolean;
  style?: ViewStyle;
  includeTopInset?: boolean;
  /** Kept for call-site compatibility; screens use a flat bg + watermark. */
  variant?: 'default' | 'hero';
  watermark?: boolean;
};

export function Screen({
  children,
  scroll = true,
  style,
  includeTopInset = true,
  watermark = true,
}: Props) {
  return (
    <SafeAreaView
      style={styles.safe}
      edges={includeTopInset ? ['top', 'left', 'right'] : ['left', 'right']}>
      <View style={styles.frame}>
        {watermark ? <PageWatermark /> : null}
        {scroll ? (
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={[styles.content, style]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            bounces
            alwaysBounceVertical>
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.content, styles.fill, style]}>{children}</View>
        )}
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
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    backgroundColor: colors.bg,
  },
  scroll: {
    flex: 1,
    zIndex: 1,
    backgroundColor: 'transparent',
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingBottom: 110,
  },
  fill: {
    flex: 1,
    zIndex: 1,
  },
});
