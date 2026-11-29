import { Image, StyleSheet, View } from 'react-native';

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
    width: 300,
    height: 300,
    opacity: 0.1,
  },
});
