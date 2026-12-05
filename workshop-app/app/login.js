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
import { COLORS, RADIUS, SPACING } from '../src/theme/theme';

export default function StaffLoginScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const { t, setLanguage } = useLanguage();

  const [portal, setPortal] = useState('WORKER'); // 'WORKER' | 'OWNER'
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    setError('');
    if (!mobileNumber.trim() || !password) {
      setError('Enter your staff mobile number and password');
      return;
    }
    setLoading(true);
    try {
      const user = await login(mobileNumber.trim(), password, portal);
      if (user?.preferredLanguage === 'en' || user?.preferredLanguage === 'kn') {
        await setLanguage(user.preferredLanguage);
      }
      router.replace('/(tabs)/dashboard');
    } catch (err) {
      setError(extractError(err, err?.message || 'Access denied or invalid credentials'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen ambientGlow showDesktopNav={false} maxWidth={480} contentContainerStyle={styles.centerPage}>
      <Card variant="glass" style={styles.glassCard}>
        <View style={styles.topRow}>
          <Text style={styles.brandTag}>J M J Workshop App</Text>
          <LanguagePill />
        </View>

        <View style={{ gap: 4 }}>
          <Text style={styles.headline}>
            {portal === 'OWNER' ? 'Owner Command' : 'Batch Worker'}
          </Text>
          <Text style={styles.subtitle}>
            {portal === 'OWNER'
              ? 'Full workshop operations, quotations, pricing & batch assignments.'
              : 'View your batch assignments, customer delivery details & job specs.'}
          </Text>
        </View>

        {/* Strict Portal Toggle */}
        <View style={styles.portalToggle}>
          {[
            { key: 'WORKER', label: 'Worker Batch', icon: 'construct-outline' },
            { key: 'OWNER', label: 'Owner Portal', icon: 'shield-checkmark-outline' },
          ].map((item) => {
            const active = portal === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => {
                  setPortal(item.key);
                  setError('');
                }}
                style={[styles.portalPill, active && styles.portalPillActive]}
              >
                <Ionicons
                  name={item.icon}
                  size={15}
                  color={active ? '#FFFFFF' : COLORS.textSecondary}
                />
                <Text style={[styles.portalPillText, active && styles.portalPillTextActive]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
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
            {portal === 'OWNER'
              ? 'Strictly restricted to verified Owner credentials.'
              : 'Workers cannot access Owner portal, quotes, or order pricing.'}
          </Text>
          <SplitPillButton title={t('login')} onPress={handleLogin} loading={loading} />
        </View>
      </Card>

      <Card variant="obsidian" wave style={styles.noticeCard}>
        <Ionicons name="lock-closed-outline" size={20} color={COLORS.gold} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.noticeTitle}>Internal Workshop Portal</Text>
          <Text style={styles.noticeSub}>
            Customer accounts cannot sign in here. Accounts are provisioned by the workshop owner.
          </Text>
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
    color: COLORS.bronze,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  headline: {
    color: COLORS.text,
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.7,
  },
  subtitle: {
    color: COLORS.textMuted,
    fontSize: 13,
    lineHeight: 19,
  },
  portalToggle: {
    flexDirection: 'row',
    backgroundColor: 'rgba(22, 24, 28, 0.06)',
    borderRadius: RADIUS.pill,
    padding: 4,
    gap: 4,
  },
  portalPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: RADIUS.pill,
  },
  portalPillActive: {
    backgroundColor: COLORS.obsidian,
  },
  portalPillText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  portalPillTextActive: {
    color: '#FFFFFF',
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 13,
    fontWeight: '600',
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    marginTop: 4,
  },
  disclaimer: {
    flex: 1,
    color: COLORS.textMuted,
    fontSize: 12,
    lineHeight: 16,
  },
  noticeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 22,
    paddingVertical: 16,
    paddingHorizontal: 18,
  },
  noticeTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  noticeSub: {
    color: COLORS.textMutedOnDark,
    fontSize: 12,
    lineHeight: 17,
  },
});
