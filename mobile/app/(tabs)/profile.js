import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { api, extractError } from '../../src/api/client';
import {
  AppButton,
  AppInput,
  Badge,
  Card,
  GlassDialog,
  GlassDropdown,
  LanguagePill,
  LiquidGlassAppearanceSwitch,
  Screen,
  SectionHeader,
  SplitPillButton,
} from '../../src/components/UI';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { useAppTheme } from '../../src/context/ThemeContext';
import { COLORS, RADIUS } from '../../src/theme/theme';

export default function ProfileScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const hasTopNav = Platform.OS === 'web' && width >= 980;
  const { user, isAuthenticated, logout, refreshProfile } = useAuth();
  const { t, lang, setLanguage } = useLanguage();
  const { isDark, palette } = useAppTheme();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [addresses, setAddresses] = useState([]);
  const [workshop, setWorkshop] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');

  // GlassDialog: Add Address
  const [addrModalOpen, setAddrModalOpen] = useState(false);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrLine1, setAddrLine1] = useState('');
  const [addrCity, setAddrCity] = useState('Sira');
  const [addrPin, setAddrPin] = useState('572137');

  const loadAccountData = useCallback(async () => {
    try {
      const wsRes = await api.get('/api/workshop/info');
      setWorkshop(wsRes.data.data);
    } catch {
      // ignore offline
    }
    if (!isAuthenticated) return;
    try {
      const [notifRes, unreadRes, addrRes] = await Promise.all([
        api.get('/api/notifications?size=10'),
        api.get('/api/notifications/unread-count'),
        api.get('/api/addresses'),
      ]);
      setNotifications(notifRes.data.data?.items || []);
      setUnreadCount(unreadRes.data.data?.unreadCount || 0);
      setAddresses(addrRes.data.data || []);
    } catch {
      // ignore offline
    }
  }, [isAuthenticated]);

  useFocusEffect(
    useCallback(() => {
      loadAccountData();
    }, [loadAccountData])
  );

  const handleSwitchLanguage = async (nextLang) => {
    await setLanguage(nextLang);
    if (isAuthenticated) {
      try {
        await api.put('/api/profile', { preferredLanguage: nextLang });
        await refreshProfile();
      } catch {
        // local saved
      }
    }
  };

  const handleMarkAllRead = async () => {
    await api.patch('/api/notifications/read-all');
    await loadAccountData();
  };

  const handleSaveAddress = async () => {
    if (!addrLine1.trim()) return;
    try {
      await api.post('/api/addresses', {
        label: addrLabel,
        addressLine1: addrLine1.trim(),
        city: addrCity.trim() || 'Sira',
        pinCode: addrPin.trim(),
      });
      setAddrLine1('');
      setAddrModalOpen(false);
      await loadAccountData();
    } catch (err) {
      setStatusMsg(extractError(err));
    }
  };

  return (
    <Screen ambientGlow showFooter maxWidth={860}>
      <View style={styles.header}>
        <View>
          <Text style={styles.kicker}>Account & Preferences</Text>
          <Text style={[styles.title, { color: palette.text }]}>{t('profile')}</Text>
        </View>
        {!hasTopNav ? <LanguagePill /> : null}
      </View>

      {statusMsg ? <Text style={styles.infoBanner}>{statusMsg}</Text> : null}

      <Card variant="obsidian" wave style={{ gap: 10 }}>
        {isAuthenticated && user ? (
          <>
            <View style={styles.rowBetween}>
              <Text style={styles.nameOnDark}>{user.fullName}</Text>
              <Badge label={(user.roles || []).join(', ').replace(/ROLE_/g, '')} dark />
            </View>
            <Text style={styles.mutedOnDark}>Mobile: {user.mobileNumber}</Text>
            {user.email ? <Text style={styles.mutedOnDark}>Email: {user.email}</Text> : null}
            <View style={{ marginTop: 4, alignItems: 'flex-start' }}>
              <AppButton title={t('logout')} onPress={logout} variant="glass" />
            </View>
          </>
        ) : (
          <>
            <Text style={styles.nameOnDark}>Guest Explorer</Text>
            <Text style={styles.mutedOnDark}>Sign in with your customer account to request quotes and track orders</Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 6, flexWrap: 'wrap' }}>
              <SplitPillButton light title={t('login')} onPress={() => router.push('/login')} />
              <AppButton title={t('register')} onPress={() => router.push('/register')} variant="glass" />
            </View>
          </>
        )}
      </Card>

      <Card variant="glass" style={{ gap: 14 }}>
        <View style={styles.appearanceRow}>
          <View style={{ flex: 1, minWidth: 140, gap: 3 }}>
            <Text style={[styles.appearanceTitle, { color: palette.text }]}>App Appearance</Text>
            <Text style={[styles.muted, { color: palette.textMuted }]}>
              {isDark ? 'Dark Obsidian Glass Active' : 'Light Alabaster Glass Active'}
            </Text>
          </View>
          <LiquidGlassAppearanceSwitch />
        </View>
      </Card>

      <Card variant="glass" style={{ gap: 10 }}>
        <GlassDropdown
          icon="language-outline"
          label={t('language')}
          value={lang}
          options={[
            { label: 'English', value: 'en', icon: 'globe-outline', subtitle: 'Default international UI' },
            { label: 'ಕನ್ನಡ (Kannada)', value: 'kn', icon: 'language-outline', subtitle: 'ಪ್ರಾದೇಶಿಕ ಕನ್ನಡ ಭಾಷೆ' },
          ]}
          onChange={handleSwitchLanguage}
        />
      </Card>

      {isAuthenticated ? (
        <>
          <SectionHeader
            title={`${t('notifications')} (${unreadCount})`}
            actionLabel={unreadCount > 0 ? 'Mark all read' : undefined}
            onAction={handleMarkAllRead}
          />
          {notifications.length === 0 ? (
            <Card variant="glass"><Text style={styles.muted}>{t('noData')}</Text></Card>
          ) : (
            notifications.slice(0, 5).map((n) => (
              <Card
                key={n.id}
                variant="glass"
                onPress={async () => {
                  if (!n.read) {
                    await api.patch(`/api/notifications/${n.id}/read`);
                    await loadAccountData();
                  }
                }}
                style={{ gap: 4, borderColor: n.read ? COLORS.borderGlass : COLORS.bronze }}
              >
                <Text style={styles.notifTitle}>{n.title}</Text>
                <Text style={styles.muted}>{n.body}</Text>
              </Card>
            ))
          )}

          <SectionHeader
            title={t('savedAddresses')}
            actionLabel={`+ ${t('addAddress')}`}
            onAction={() => setAddrModalOpen(true)}
          />
          {addresses.map((a) => (
            <Card key={a.id} variant="glass" style={{ gap: 4 }}>
              <View style={styles.rowBetween}>
                <Text style={styles.notifTitle}>{a.label}</Text>
                {a.defaultAddress ? <Badge label="Default" tone="success" /> : null}
              </View>
              <Text style={styles.muted}>
                {a.addressLine1}, {a.city}, {a.district} {a.pinCode ? `- ${a.pinCode}` : ''}
              </Text>
            </Card>
          ))}
        </>
      ) : null}

      <Card variant="glass" style={{ gap: 6 }}>
        <Text style={styles.notifTitle}>{workshop?.workshopName || 'J M J Welding Works'}</Text>
        <Text style={styles.muted}>
          {workshop
            ? `${workshop.addressLine}, ${workshop.city}, ${workshop.district}, ${workshop.state}`
            : 'Old Industrial Estate, Santhepete, Sira, Tumkur, Karnataka'}
        </Text>
        <Text style={styles.muted}>
          Owner: {workshop?.ownerName || 'Aurther Olivera'} • Custom Gates, Grills, Railings & Sheds
        </Text>
      </Card>

      {/* GlassDialog: Add Address */}
      <GlassDialog
        visible={addrModalOpen}
        onClose={() => setAddrModalOpen(false)}
        title={t('addAddress')}
        subtitle="Save a home or construction site location for measurements and delivery."
        confirmLabel={t('save')}
        onConfirm={handleSaveAddress}
      >
        <AppInput dark label="Label" value={addrLabel} onChangeText={setAddrLabel} placeholder="Home / Site" />
        <AppInput dark label="Address Line" value={addrLine1} onChangeText={setAddrLine1} placeholder="Plot / Street" />
        <AppInput dark label="City" value={addrCity} onChangeText={setAddrCity} />
        <AppInput dark label="PIN Code" value={addrPin} onChangeText={setAddrPin} keyboardType="number-pad" />
      </GlassDialog>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  kicker: {
    color: COLORS.bronze,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  title: {
    color: COLORS.text,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  nameOnDark: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
  },
  mutedOnDark: {
    color: COLORS.textMutedOnDark,
    fontSize: 13,
  },
  notifTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
  },
  muted: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
  appearanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
    paddingVertical: 4,
    flexWrap: 'wrap',
  },
  appearanceTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  infoBanner: {
    color: COLORS.bronze,
    backgroundColor: COLORS.bronzeMuted,
    padding: 12,
    borderRadius: RADIUS.md,
    fontSize: 13,
    fontWeight: '600',
  },
});
