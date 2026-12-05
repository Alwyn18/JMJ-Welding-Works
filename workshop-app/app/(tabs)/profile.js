import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { api, getApiBaseUrl, setApiBaseUrl } from '../../src/api/client';
import {
  AppButton,
  AppInput,
  Badge,
  Card,
  GlassDropdown,
  LanguagePill,
  LiquidGlassAppearanceSwitch,
  Screen,
  SectionHeader,
} from '../../src/components/UI';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { useAppTheme } from '../../src/context/ThemeContext';
import { COLORS, RADIUS } from '../../src/theme/theme';

export default function StaffProfileScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const hasTopNav = Platform.OS === 'web' && width >= 980;
  const { user, isOwner, logout, refreshProfile } = useAuth();
  const { t, lang, setLanguage } = useLanguage();
  const { isDark, palette } = useAppTheme();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [workshopInfo, setWorkshopInfo] = useState(null);
  const [upiIdInput, setUpiIdInput] = useState('');
  const [upiNameInput, setUpiNameInput] = useState('');
  const [serverUrlInput, setServerUrlInput] = useState(getApiBaseUrl());
  const [statusMsg, setStatusMsg] = useState('');

  const loadAccountData = useCallback(async () => {
    setServerUrlInput(getApiBaseUrl());
    if (!user) return;
    try {
      const [notifRes, unreadRes, wsRes] = await Promise.all([
        api.get('/api/notifications?size=10'),
        api.get('/api/notifications/unread-count'),
        api.get('/api/workshop/info').catch(() => ({ data: { data: null } })),
      ]);
      setNotifications(notifRes.data.data?.items || []);
      setUnreadCount(unreadRes.data.data?.unreadCount || 0);
      const ws = wsRes.data?.data;
      if (ws) {
        setWorkshopInfo(ws);
        setUpiIdInput(ws.upiId || 'jmjweldingworks@oksbi');
        setUpiNameInput(ws.upiDisplayName || ws.workshopName || 'J M J Welding Works');
      }
    } catch {
      // ignore offline
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      loadAccountData();
    }, [loadAccountData])
  );

  const handleSwitchLanguage = async (nextLang) => {
    await setLanguage(nextLang);
    try {
      await api.put('/api/profile', { preferredLanguage: nextLang });
      await refreshProfile();
    } catch {
      // local saved
    }
  };

  const handleMarkAllRead = async () => {
    await api.patch('/api/notifications/read-all');
    await loadAccountData();
  };

  const handleSaveServerUrl = async () => {
    const saved = await setApiBaseUrl(serverUrlInput);
    setServerUrlInput(saved);
    setStatusMsg(`API URL saved: ${saved}`);
  };

  const handleSaveUpiSettings = async () => {
    if (!workshopInfo) return;
    try {
      const res = await api.put('/api/workshop/info', {
        ...workshopInfo,
        upiId: upiIdInput.trim(),
        upiDisplayName: upiNameInput.trim(),
      });
      setWorkshopInfo(res.data.data);
      setStatusMsg(`UPI Payment ID updated: ${upiIdInput.trim()}`);
    } catch {
      setStatusMsg('Could not update UPI Payment ID.');
    }
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  return (
    <Screen ambientGlow maxWidth={860}>
      <View style={styles.header}>
        <View>
          <Text style={styles.kicker}>Workshop Staff & Owner</Text>
          <Text style={[styles.title, { color: palette.text }]}>{t('profile')}</Text>
        </View>
        {!hasTopNav ? <LanguagePill /> : null}
      </View>

      {statusMsg ? <Text style={styles.infoBanner}>{statusMsg}</Text> : null}

      <Card variant="obsidian" wave style={{ gap: 10 }}>
        {user ? (
          <>
            <View style={styles.rowBetween}>
              <Text style={styles.nameOnDark}>{user.fullName}</Text>
              <Badge label={isOwner ? 'OWNER' : 'BATCH WORKER'} dark />
            </View>
            <Text style={styles.mutedOnDark}>Mobile: {user.mobileNumber}</Text>
            {user.email ? <Text style={styles.mutedOnDark}>Email: {user.email}</Text> : null}
            <View style={{ marginTop: 4, alignItems: 'flex-start' }}>
              <AppButton title={t('logout')} onPress={handleLogout} variant="glass" />
            </View>
          </>
        ) : null}
      </Card>

      <Card variant="glass" style={{ gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <View style={{ flex: 1, minWidth: 140, gap: 3 }}>
            <Text style={{ color: palette.text, fontSize: 16, fontWeight: '800' }}>App Appearance</Text>
            <Text style={{ color: palette.textMuted, fontSize: 12 }}>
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
            { label: 'English', value: 'en', icon: 'globe-outline', subtitle: 'Default UI language' },
            { label: 'ಕನ್ನಡ (Kannada)', value: 'kn', icon: 'language-outline', subtitle: 'ಪ್ರಾದೇಶಿಕ ಕನ್ನಡ ಭಾಷೆ' },
          ]}
          onChange={handleSwitchLanguage}
        />
      </Card>

      <SectionHeader
        title={`${t('notifications')} (${unreadCount})`}
        actionLabel={unreadCount > 0 ? 'Mark all read' : undefined}
        onAction={handleMarkAllRead}
      />
      {notifications.length === 0 ? (
        <Card variant="glass"><Text style={styles.muted}>{t('noData')}</Text></Card>
      ) : (
        notifications.slice(0, 6).map((n) => (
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

      {isOwner ? (
        <Card variant="glass" style={{ gap: 10 }}>
          <AppInput
            label="Workshop UPI ID (PhonePe / GPay / Paytm / BHIM)"
            value={upiIdInput}
            onChangeText={setUpiIdInput}
            placeholder="e.g. jmjweldingworks@oksbi"
          />
          <AppInput
            label="UPI Payee Display Name"
            value={upiNameInput}
            onChangeText={setUpiNameInput}
            placeholder="J M J Welding Works"
          />
          <AppButton title="Save UPI Settings" onPress={handleSaveUpiSettings} variant="obsidian" />
        </Card>
      ) : null}

      {isOwner ? (
        <Card variant="glass" style={{ gap: 10 }}>
          <AppInput
            label={t('serverUrl')}
            value={serverUrlInput}
            onChangeText={setServerUrlInput}
            placeholder="http://localhost:8081"
          />
          <AppButton title={t('save')} onPress={handleSaveServerUrl} variant="obsidian" />
        </Card>
      ) : null}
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
