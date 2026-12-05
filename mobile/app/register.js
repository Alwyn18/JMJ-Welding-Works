import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { extractError } from '../src/api/client';
import {
  Card,
  GlassDropdown,
  PillInput,
  Screen,
  SplitPillButton,
} from '../src/components/UI';
import { useAuth } from '../src/context/AuthContext';
import { useLanguage } from '../src/context/LanguageContext';
import { COLORS, SPACING } from '../src/theme/theme';

export default function RegisterScreen() {
  const router = useRouter();
  const { register } = useAuth();
  const { t, lang, setLanguage } = useLanguage();

  const [fullName, setFullName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [preferredLanguage, setPreferredLanguage] = useState(lang);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRegister = async () => {
    setError('');
    if (!fullName.trim() || !mobileNumber.trim() || password.length < 6) {
      setError('Enter full name, 10-digit mobile number, and password (6+ chars)');
      return;
    }
    setLoading(true);
    try {
      await register({
        fullName: fullName.trim(),
        mobileNumber: mobileNumber.trim(),
        password,
        preferredLanguage,
      });
      await setLanguage(preferredLanguage);
      router.replace('/(tabs)/home');
    } catch (err) {
      setError(extractError(err, 'Registration failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen ambientGlow showDesktopNav={false} maxWidth={480} contentContainerStyle={styles.centerPage}>
      <Card variant="glass" style={styles.glassCard}>
        <View style={styles.topRow}>
          <Pressable onPress={() => router.replace('/(tabs)/home')}>
            <Text style={styles.brandTag}>J M J Welding</Text>
          </Pressable>
          <Pressable onPress={() => router.replace('/login')}>
            <Text style={styles.signInLink}>{t('login')}</Text>
          </Pressable>
        </View>

        <Text style={styles.headline}>{t('register')}</Text>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <PillInput
          icon="person-outline"
          value={fullName}
          onChangeText={setFullName}
          placeholder={t('fullName')}
        />

        <PillInput
          icon="call-outline"
          value={mobileNumber}
          onChangeText={setMobileNumber}
          placeholder={t('mobileNumber')}
          keyboardType="phone-pad"
        />

        <PillInput
          icon="key-outline"
          value={password}
          onChangeText={setPassword}
          placeholder="Password (6+ characters)"
          secureTextEntry={!showPassword}
          rightPillLabel={showPassword ? 'Hide' : 'Show'}
          onRightPillPress={() => setShowPassword((v) => !v)}
        />

        <GlassDropdown
          icon="language-outline"
          label={t('language')}
          value={preferredLanguage}
          options={[
            { label: 'English', value: 'en', icon: 'globe-outline' },
            { label: 'ಕನ್ನಡ (Kannada)', value: 'kn', icon: 'language-outline' },
          ]}
          onChange={setPreferredLanguage}
        />

        <View style={styles.footerRow}>
          <Text style={styles.note}>Instant access to custom quotes & order tracking.</Text>
          <SplitPillButton title="Join" onPress={handleRegister} loading={loading} />
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  centerPage: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 32,
  },
  glassCard: {
    gap: SPACING.md,
    padding: 24,
    borderRadius: 28,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandTag: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  signInLink: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
  },
  headline: {
    color: COLORS.text,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 4,
  },
  note: {
    flex: 1,
    color: COLORS.textMuted,
    fontSize: 11,
    lineHeight: 16,
  },
  errorText: {
    color: COLORS.danger,
    backgroundColor: COLORS.dangerBg,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    fontSize: 13,
    fontWeight: '600',
  },
});
