import { Image, StyleSheet, View } from 'react-native';

/**
 * Soft centered brand watermark (Sac State–style page mark).
 * Light enough to stay behind content, opaque enough to read as branding.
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 280,
    height: 280,
    opacity: 0.14,
  },
});
