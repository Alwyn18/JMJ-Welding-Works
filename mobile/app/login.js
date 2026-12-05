import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { extractError } from '../src/api/client';
import {
  Card,
  LanguagePill,
  PillInput,
  Screen,
  SplitPillButton,
} from '../src/components/UI';
import { useAuth } from '../src/context/AuthContext';
import { useLanguage } from '../src/context/LanguageContext';
import { COLORS, SPACING } from '../src/theme/theme';

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const { t, setLanguage } = useLanguage();

  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    setError('');
    if (!mobileNumber.trim() || !password) {
      setError('Enter mobile number and password');
      return;
    }
    setLoading(true);
    try {
      const user = await login(mobileNumber.trim(), password);
      if (user?.preferredLanguage === 'en' || user?.preferredLanguage === 'kn') {
        await setLanguage(user.preferredLanguage);
      }
      router.replace('/(tabs)/home');
    } catch (err) {
      setError(extractError(err, 'Invalid credentials'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen ambientGlow showDesktopNav={false} maxWidth={480} contentContainerStyle={styles.centerPage}>
      {/* Frosted glass login card inspired by Image 2 */}
      <Card variant="glass" style={styles.glassCard}>
        <View style={styles.topRow}>
          <Pressable onPress={() => router.replace('/(tabs)/home')}>
            <Text style={styles.brandTag}>J M J Welding</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/register')}>
            <Text style={styles.signUpLink}>{t('register')}</Text>
          </Pressable>
        </View>

        <View style={styles.titleRow}>
          <Text style={styles.headline}>{t('login')}</Text>
          <LanguagePill />
        </View>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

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
          placeholder={t('password')}
          secureTextEntry={!showPassword}
          rightPillLabel={showPassword ? 'Hide' : 'Show'}
          onRightPillPress={() => setShowPassword((v) => !v)}
        />

        <View style={styles.actionRow}>
          <Text style={styles.disclaimer}>
            Customer Sign In — Request custom fabrication quotes & track your orders.
          </Text>
          <SplitPillButton title={t('login')} onPress={handleLogin} loading={loading} />
        </View>
      </Card>

      {/* Contrasting Obsidian Anchor Card inspired by "New in / Discover" in Image 2 */}
      <Card
        variant="obsidian"
        wave
        onPress={() => router.replace('/(tabs)/catalogue')}
        style={styles.discoverCard}
      >
        <View style={{ gap: 4 }}>
          <Text style={styles.discoverLabel}>Explore Workshop</Text>
          <Text style={styles.discoverTitle}>Gates, Grills & SS Railings</Text>
        </View>
        <View style={styles.discoverRight}>
          <Text style={styles.discoverAction}>Discover</Text>
          <Ionicons name="arrow-forward" size={16} color={COLORS.gold} />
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
  signUpLink: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 4,
  },
  headline: {
    color: COLORS.text,
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
    marginTop: 4,
  },
  disclaimer: {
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
  discoverCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingVertical: 20,
    borderRadius: 26,
  },
  discoverLabel: {
    color: COLORS.textOnDark,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  discoverTitle: {
    color: COLORS.textMutedOnDark,
    fontSize: 13,
  },
  discoverRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  discoverAction: {
    color: COLORS.gold,
    fontSize: 13,
    fontWeight: '700',
  },
});
