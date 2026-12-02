import AsyncStorage from '@react-native-async-storage/async-storage';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { Input } from '@/components/ui/Input';
import { Screen } from '@/components/ui/Screen';
import { colors, fonts, radius, spacing } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { shopMediaUrl } from '@/lib/shop-api';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, Switch, Text, View } from 'react-native';

const PREFS_KEY = 'green-torque.notification-prefs.v1';

type Prefs = {
  statusUpdates: boolean;
  estimates: boolean;
  reminders: boolean;
};

const defaultPrefs: Prefs = {
  statusUpdates: true,
  estimates: true,
  reminders: true,
};

export default function AccountScreen() {
  const { profile, updateProfile, signOut, deleteAccount } = useApp();
  const [fullName, setFullName] = useState(profile?.fullName ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatarUrl);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [prefs, setPrefs] = useState<Prefs>(defaultPrefs);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    void AsyncStorage.getItem(PREFS_KEY).then((raw) => {
      if (!raw) return;
      try {
        setPrefs({ ...defaultPrefs, ...(JSON.parse(raw) as Prefs) });
      } catch {
        // ignore bad prefs
      }
    });
  }, []);

  async function savePrefs(next: Prefs) {
    setPrefs(next);
    await AsyncStorage.setItem(PREFS_KEY, JSON.stringify(next));
  }

  async function pickPhoto() {
    setError('');
    setSaved(false);
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError('Photo access is needed to set a profile picture.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
      allowsEditing: true,
      aspect: [1, 1],
    });
    if (!result.canceled && result.assets[0]?.uri) {
      setAvatarUrl(result.assets[0].uri);
    }
  }

  async function onSave() {
    setError('');
    setSaved(false);
    setSaving(true);
    try {
      await updateProfile({ fullName, phone, avatarUrl });
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save account.');
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete() {
    Alert.alert(
      'Delete account?',
      'This removes your profile from this shop app. Open repairs must be finished first.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              setDeleting(true);
              setError('');
              try {
                await deleteAccount();
                router.replace('/(auth)/welcome');
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Could not delete account.');
              } finally {
                setDeleting(false);
              }
            })();
          },
        },
      ],
    );
  }

  const preview = avatarUrl ? shopMediaUrl(avatarUrl) || avatarUrl : undefined;
  const initials =
    (profile?.fullName ?? 'GT')
      .split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'GT';

  return (
    <Screen>
      <Card compact style={styles.card}>
        <View style={styles.avatarBlock}>
          <Pressable onPress={pickPhoto} style={styles.avatarBtn} accessibilityRole="button">
            {preview ? (
              <Image source={{ uri: preview }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarFallback]}>
                <Text style={styles.initials}>{initials}</Text>
              </View>
            )}
            <View style={styles.cameraBadge}>
              <Icon name="camera" size={14} color={colors.white} />
            </View>
          </Pressable>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.avatarTitle}>Profile photo</Text>
            <Pressable onPress={pickPhoto} hitSlop={6}>
              <Text style={styles.link}>Choose photo</Text>
            </Pressable>
          </View>
        </View>
      </Card>

      <Card compact style={styles.card}>
        <Input
          label="Full name"
          value={fullName}
          onChangeText={setFullName}
          autoCapitalize="words"
          autoComplete="name"
        />
        <Input
          label="Phone"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          autoComplete="tel"
        />
        <View style={styles.readOnly}>
          <Text style={styles.readLabel}>Email</Text>
          <Text style={styles.readValue}>{profile?.email ?? '—'}</Text>
        </View>
      </Card>

      <Card compact style={styles.card}>
        <Text style={styles.sectionTitle}>Notifications</Text>
        {(
          [
            ['statusUpdates', 'Repair status updates'],
            ['estimates', 'Estimate decisions'],
            ['reminders', 'Maintenance reminders'],
          ] as const
        ).map(([key, label]) => (
          <View key={key} style={styles.prefRow}>
            <Text style={styles.prefLabel}>{label}</Text>
            <Switch
              value={prefs[key]}
              onValueChange={(value) => void savePrefs({ ...prefs, [key]: value })}
              trackColor={{ true: colors.primary, false: colors.border }}
            />
          </View>
        ))}
      </Card>

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {saved ? <Text style={styles.success}>Account saved.</Text> : null}

      <Button label={saving ? 'Saving…' : 'Save account'} loading={saving} onPress={onSave} />
      <Button label="Sign out" variant="ghost" onPress={signOut} style={{ marginTop: 10 }} />
      <Button
        label={deleting ? 'Deleting…' : 'Delete account'}
        variant="ghost"
        loading={deleting}
        onPress={confirmDelete}
        style={{ marginTop: 4 }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.md,
    marginTop: spacing.xs,
    borderRadius: radius.md,
  },
  avatarBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarBtn: {
    position: 'relative',
  },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
  },
  avatarFallback: {
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: colors.primaryDeep,
    fontFamily: fonts.display,
    fontSize: 24,
  },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primaryDeep,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.white,
  },
  avatarTitle: {
    color: colors.text,
    fontFamily: fonts.displayMedium,
    fontSize: 16,
  },
  link: {
    color: colors.primaryDeep,
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    marginTop: 2,
  },
  readOnly: {
    gap: 4,
    paddingVertical: 4,
  },
  readLabel: {
    color: colors.textDim,
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  readValue: {
    color: colors.text,
    fontFamily: fonts.bodyMedium,
    fontSize: 15,
  },
  sectionTitle: {
    color: colors.text,
    fontFamily: fonts.displayMedium,
    fontSize: 16,
    marginBottom: 8,
  },
  prefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  prefLabel: {
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 15,
    flex: 1,
    paddingRight: 12,
  },
  error: {
    color: colors.danger,
    fontFamily: fonts.bodyMedium,
    marginBottom: 10,
  },
  success: {
    color: colors.primaryDeep,
    fontFamily: fonts.bodyMedium,
    marginBottom: 10,
  },
});
