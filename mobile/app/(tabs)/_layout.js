import { Ionicons } from '@expo/vector-icons';
import { Tabs, useRouter } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { DesktopTopNav, PersistentTopNavContext } from '../../src/components/UI';
import { useAuth } from '../../src/context/AuthContext';
import { useAppTheme } from '../../src/context/ThemeContext';
import { GLASS_HEAVY_STYLE, RADIUS, SHADOWS } from '../../src/theme/theme';

const TAB_META = {
  home: { icon: 'home', label: 'Home' },
  catalogue: { icon: 'cube', label: '3D' },
  gallery: { icon: 'images', label: 'Gallery' },
  orders: { icon: 'receipt', label: 'Orders' },
  profile: { icon: 'person', label: 'Profile' },
};

function DockTabItem({ route, isFocused, isCompact, palette, isDark, onPress }) {
  const meta = TAB_META[route.name] || { icon: 'ellipse', label: route.name };
  const iconName = isFocused ? meta.icon : `${meta.icon}-outline`;
  const scaleAnim = useRef(new Animated.Value(isFocused ? 1 : 0.94)).current;

  useEffect(() => {
    Animated.spring(scaleAnim, {
      toValue: isFocused ? 1 : 0.96,
      tension: 220,
      friction: 16,
      useNativeDriver: false,
    }).start();
  }, [isFocused]);

  const activePillGlass =
    isFocused && Platform.OS === 'web'
      ? {
          backgroundImage: isDark
            ? 'linear-gradient(155deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.09) 100%)'
            : 'linear-gradient(155deg, rgba(20,22,26,0.09) 0%, rgba(20,22,26,0.04) 100%)',
          boxShadow: isDark
            ? 'inset 0 1px 1px rgba(255,255,255,0.30), 0 4px 12px rgba(0,0,0,0.22)'
            : 'inset 0 1px 1px rgba(255,255,255,0.85), 0 2px 8px rgba(0,0,0,0.06)',
        }
      : null;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed, hovered }) => [
        styles.dockItemBase,
        isCompact && styles.dockItemCompact,
        isFocused && [
          styles.dockItemExpanded,
          isCompact && styles.dockItemExpandedCompact,
          { backgroundColor: palette.dockActivePill },
          activePillGlass,
        ],
        !isFocused && hovered && { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(20,22,26,0.05)' },
        pressed && { transform: [{ scale: 0.94 }] },
      ]}
    >
      <Animated.View style={[styles.dockItemInner, { transform: [{ scale: scaleAnim }] }]}>
        <Ionicons
          name={iconName}
          size={isCompact ? 17 : 19}
          color={isFocused ? palette.dockActiveContent : palette.dockInactiveIcon}
        />
        {isFocused ? (
          <Text
            style={[
              styles.dockActiveLabel,
              isCompact && { fontSize: 11 },
              { color: palette.dockActiveContent },
            ]}
            numberOfLines={1}
          >
            {meta.label}
          </Text>
        ) : null}
      </Animated.View>
    </Pressable>
  );
}

function FloatingDock({ state, navigation }) {
  const { width } = useWindowDimensions();
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const { isDark, palette } = useAppTheme();

  const isCompact = width < 380;
  const fabSize = isCompact ? 46 : 52;

  if (Platform.OS === 'web' && width >= 980) {
    return null;
  }

  const webDockGlass =
    Platform.OS === 'web'
      ? {
          backdropFilter: 'blur(28px) saturate(190%)',
          WebkitBackdropFilter: 'blur(28px) saturate(190%)',
          backgroundColor: palette.dockBg,
          borderColor: palette.dockBorder,
          boxShadow: isDark
            ? 'inset 0 1px 1.5px rgba(255,255,255,0.24), inset 0 -1px 2px rgba(0,0,0,0.32), 0 16px 36px rgba(0,0,0,0.42)'
            : 'inset 0 1.5px 2px rgba(255,255,255,0.96), inset 0 -1px 2px rgba(0,0,0,0.06), 0 14px 34px rgba(16,18,24,0.14)',
        }
      : null;

  const webFabGlass =
    Platform.OS === 'web'
      ? {
          backdropFilter: 'blur(18px) saturate(180%)',
          WebkitBackdropFilter: 'blur(18px) saturate(180%)',
          backgroundImage:
            'linear-gradient(145deg, rgba(240,118,54,0.98) 0%, rgba(214,82,42,0.94) 100%)',
          boxShadow:
            'inset 0 1.5px 2px rgba(255,255,255,0.60), 0 12px 26px rgba(214,82,42,0.36)',
        }
      : null;

  return (
    <View pointerEvents="box-none" style={[styles.dockWrapper, isCompact && { left: 8, right: 8, bottom: 14 }]}>
      <View style={[styles.dockCluster, isCompact && { gap: 8 }]}>
        <View
          style={[
            styles.dockPill,
            GLASS_HEAVY_STYLE,
            { backgroundColor: palette.dockBg, borderColor: palette.dockBorder },
            webDockGlass,
            isCompact && { paddingHorizontal: 5, paddingVertical: 5, gap: 2 },
          ]}
        >
          {state.routes.map((route, idx) => (
            <DockTabItem
              key={route.key}
              route={route}
              isFocused={state.index === idx}
              isCompact={isCompact}
              palette={palette}
              isDark={isDark}
              onPress={() => {
                if (navigation?.navigate) {
                  navigation.navigate(route.name);
                } else {
                  router.push(`/(tabs)/${route.name}`);
                }
              }}
            />
          ))}
        </View>

        <Pressable
          onPress={() => {
            if (!isAuthenticated) {
              router.push('/login');
            } else {
              router.push('/enquiry/new');
            }
          }}
          style={({ pressed }) => [
            styles.detachedFab,
            { width: fabSize, height: fabSize, borderRadius: fabSize / 2 },
            webFabGlass,
            pressed && { transform: [{ scale: 0.93 }] },
          ]}
        >
          <Ionicons name="add" size={isCompact ? 22 : 26} color="#FFFFFF" />
        </Pressable>
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const { palette } = useAppTheme();

  return (
    <PersistentTopNavContext.Provider value={true}>
      <View style={{ flex: 1, backgroundColor: palette.bg }}>
        <DesktopTopNav />
        <Tabs
          tabBar={(props) => <FloatingDock {...props} />}
          screenOptions={{ headerShown: false }}
        >
          <Tabs.Screen name="home" />
          <Tabs.Screen name="catalogue" />
          <Tabs.Screen name="gallery" />
          <Tabs.Screen name="orders" />
          <Tabs.Screen name="profile" />
        </Tabs>
      </View>
    </PersistentTopNavContext.Provider>
  );
}

const styles = StyleSheet.create({
  dockWrapper: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 18,
    alignItems: 'center',
  },
  dockCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    maxWidth: 440,
  },
  dockPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 6,
    gap: 4,
    ...SHADOWS.floating,
  },
  dockItemBase: {
    height: 42,
    minWidth: 40,
    paddingHorizontal: 9,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dockItemCompact: {
    height: 36,
    minWidth: 34,
    paddingHorizontal: 6,
    borderRadius: 18,
  },
  dockItemExpanded: {
    paddingHorizontal: 14,
  },
  dockItemExpandedCompact: {
    paddingHorizontal: 10,
  },
  dockItemInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dockActiveLabel: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  detachedFab: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#E15A32',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.44)',
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.floating,
  },
});
