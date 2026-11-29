import { Image, StyleSheet, View } from 'react-native';

/** Shared brand watermark — same look as shop admin / sub-admin. */
export const WATERMARK_OPACITY = 0.2;
export const WATERMARK_SIZE = 320;

/**
 * Soft fixed brand watermark (Sac State–style).
 * Anchored to the screen so it stays visible while content scrolls.
 */
export function PageWatermark() {
  return (
    <View style={styles.wrap} pointerEvents="none">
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
    ...StyleSheet.absoluteFill,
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
