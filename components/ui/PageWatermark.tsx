import { Image, Platform, StyleSheet, View } from 'react-native';

/** Shared brand watermark — same look as shop admin / sub-admin. */
export const WATERMARK_OPACITY = 0.2;
export const WATERMARK_SIZE = 320;

/**
 * Viewport-fixed brand watermark (matches shop admin).
 * Stays centered on screen while page content scrolls over it.
 */
export function PageWatermark() {
  return (
    <View style={styles.wrap} pointerEvents="none" collapsable={false}>
      <Image
        source={require('../../assets/images/logo-clear.png')}
        style={styles.logo}
        resizeMode="contain"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    // Web: true viewport fixed (same as admin CSS). Native: absolute to the screen frame.
    ...(Platform.OS === 'web'
      ? ({
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
        } as const)
      : StyleSheet.absoluteFill),
    zIndex: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: WATERMARK_SIZE,
    height: WATERMARK_SIZE,
    opacity: WATERMARK_OPACITY,
  },
});
