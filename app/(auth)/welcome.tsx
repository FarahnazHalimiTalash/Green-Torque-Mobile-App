import { Button } from '@/components/ui/Button';
import { FadeIn } from '@/components/ui/FadeIn';
import { Icon } from '@/components/ui/Icon';
import { Logo } from '@/components/ui/Logo';
import { Screen } from '@/components/ui/Screen';
import { SHOP_INFO } from '@/constants/shop-info';
import { colors, fonts, radius, shadow, spacing } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

const showDemo = __DEV__;

export default function WelcomeScreen() {
  const { signInDemo } = useApp();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function onDemo() {
    setError('');
    setLoading(true);
    try {
      await signInDemo();
      router.replace('/(app)/(tabs)');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start demo.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen style={styles.screen} watermark={false}>
      <FadeIn>
        <View style={styles.hero}>
          <LinearGradient
            colors={['rgba(22,163,74,0.18)', 'rgba(228,240,232,0.5)', 'transparent']}
            style={styles.glow}
          />
          <Logo height={96} width={340} />
          <Text style={styles.shopName}>{SHOP_INFO.name}</Text>
        </View>
      </FadeIn>

      <FadeIn delay={100}>
        <View style={styles.shopCard}>
          <Pressable
            style={styles.shopRow}
            onPress={() => Linking.openURL(`tel:${SHOP_INFO.phoneTel}`)}
            accessibilityRole="button">
            <Icon name="call" size={18} color={colors.primaryDeep} />
            <Text style={styles.shopValue}>{SHOP_INFO.phone}</Text>
          </Pressable>
          <Pressable
            style={styles.shopRow}
            onPress={() =>
              Linking.openURL(
                `https://maps.apple.com/?q=${encodeURIComponent(SHOP_INFO.mapsQuery)}`,
              )
            }
            accessibilityRole="button">
            <Icon name="navigate" size={18} color={colors.primaryDeep} />
            <Text style={styles.shopValue}>{SHOP_INFO.address}</Text>
          </Pressable>
          <View style={styles.hoursBlock}>
            {SHOP_INFO.hours.map((row) => (
              <View key={row.label} style={styles.hoursRow}>
                <Text style={styles.hoursLabel}>{row.label}</Text>
                <Text style={styles.hoursValue}>{row.value}</Text>
              </View>
            ))}
          </View>
        </View>
      </FadeIn>

      <FadeIn delay={160} style={styles.actions}>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button label="Sign in" onPress={() => router.push('/(auth)/login')} />
        <Button
          label="Create account"
          variant="secondary"
          onPress={() => router.push('/(auth)/signup')}
        />
        {showDemo ? (
          <Button
            label="Continue as Farahnaz (demo)"
            variant="ghost"
            loading={loading}
            onPress={onDemo}
          />
        ) : null}
      </FadeIn>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xl,
  },
  hero: {
    alignItems: 'center',
    paddingTop: 36,
    paddingBottom: 16,
  },
  glow: {
    position: 'absolute',
    top: -10,
    width: 300,
    height: 300,
    borderRadius: 150,
  },
  shopName: {
    marginTop: 12,
    color: colors.textMuted,
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    textAlign: 'center',
  },
  shopCard: {
    gap: 12,
    paddingHorizontal: 4,
    marginBottom: spacing.md,
  },
  shopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  shopValue: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
  },
  hoursBlock: {
    marginTop: 4,
    gap: 4,
  },
  hoursRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  hoursLabel: {
    color: colors.textDim,
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
    width: 72,
  },
  hoursValue: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 13,
    flex: 1,
    textAlign: 'right',
  },
  actions: {
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: spacing.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    ...shadow.card,
  },
  error: {
    color: colors.danger,
    textAlign: 'center',
    fontFamily: fonts.bodyMedium,
  },
});
