import { Ionicons } from '@expo/vector-icons';
import { usePathname, useRouter } from 'expo-router';
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';

export const PersistentTopNavContext = createContext(false);
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useAppTheme } from '../context/ThemeContext';
import {
  COLORS,
  GLASS_HEAVY_STYLE,
  GLASS_STYLE,
  RADIUS,
  SHADOWS,
  SPACING,
} from '../theme/theme';
import {
  AmbientGlowOrb,
  FabricationIllustration,
  FooterWorkshopIllustration,
  ProgressiveScrim,
  WaveBackdrop,
} from './Artwork';

/**
 * VisionOS-inspired floating smoked-glass menu / dropdown (Image 1 reference).
 */
export function GlassMenuModal({ visible, onClose, title, items = [], selectedValue, onSelect }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.modalBackdrop} onPress={onClose}>
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={[styles.glassMenuBox, GLASS_HEAVY_STYLE]}
        >
          {title ? <Text style={styles.glassMenuTitle}>{title}</Text> : null}
          <ScrollView style={{ maxHeight: 340 }} showsVerticalScrollIndicator={false}>
            <View style={{ gap: 4 }}>
              {items.map((item) => {
                const active = selectedValue !== undefined && item.value === selectedValue;
                return (
                  <Pressable
                    key={String(item.value)}
                    onPress={() => {
                      onSelect?.(item.value, item);
                      onClose?.();
                    }}
                    style={({ pressed }) => [
                      styles.glassMenuItem,
                      active && styles.glassMenuItemActive,
                      pressed && { backgroundColor: 'rgba(255,255,255,0.14)' },
                    ]}
                  >
                    {item.icon ? (
                      <Ionicons
                        name={item.icon}
                        size={18}
                        color={active ? '#FFFFFF' : 'rgba(255,255,255,0.82)'}
                      />
                    ) : null}
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.glassMenuItemText, active && { fontWeight: '700' }]}>
                        {item.label}
                      </Text>
                      {item.subtitle ? (
                        <Text style={styles.glassMenuItemSub}>{item.subtitle}</Text>
                      ) : null}
                    </View>
                    {active ? (
                      <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/**
 * Sleek Apple-style Dropdown trigger pill that opens GlassMenuModal.
 */
export function GlassDropdown({ label, placeholder = 'Select...', value, options = [], onChange, icon, dark = false, style }) {
  const [open, setOpen] = useState(false);
  const { isDark, palette } = useAppTheme();
  const useDark = dark || isDark;
  const current = options.find((o) => o.value === value);

  return (
    <View style={[{ gap: 6 }, style]}>
      {label ? <Text style={[styles.inputLabel, isDark && { color: palette.textMuted }]}>{label}</Text> : null}
      <Pressable
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          styles.dropdownTrigger,
          useDark ? [styles.dropdownTriggerDark, GLASS_STYLE] : GLASS_STYLE,
          pressed && { opacity: 0.88 },
        ]}
      >
        {icon ? (
          <Ionicons
            name={icon}
            size={16}
            color={useDark ? COLORS.gold : COLORS.textMuted}
          />
        ) : null}
        <Text
          style={[
            styles.dropdownValue,
            useDark && { color: '#FFFFFF' },
            !current && { color: useDark ? COLORS.textMutedOnDark : COLORS.textSubtle },
          ]}
          numberOfLines={1}
        >
          {current ? current.label : placeholder}
        </Text>
        <Ionicons
          name="chevron-down"
          size={16}
          color={useDark ? COLORS.textMutedOnDark : COLORS.textMuted}
        />
      </Pressable>

      <GlassMenuModal
        visible={open}
        onClose={() => setOpen(false)}
        title={label || placeholder}
        items={options}
        selectedValue={value}
        onSelect={(val) => onChange?.(val)}
      />
    </View>
  );
}

/**
 * VisionOS-inspired frosted translucent modal dialog box.
 */
export function GlassDialog({
  visible,
  onClose,
  title,
  subtitle,
  children,
  confirmLabel,
  onConfirm,
  cancelLabel = 'Cancel',
  loading = false,
  danger = false,
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.modalBackdrop} onPress={onClose}>
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={[styles.glassDialogBox, GLASS_HEAVY_STYLE]}
        >
          <View style={styles.dialogHeader}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.dialogTitle}>{title}</Text>
              {subtitle ? <Text style={styles.dialogSubtitle}>{subtitle}</Text> : null}
            </View>
            <Pressable onPress={onClose} style={styles.dialogCloseBtn}>
              <Ionicons name="close" size={16} color="#FFFFFF" />
            </Pressable>
          </View>

          {children ? <View style={{ gap: 12 }}>{children}</View> : null}

          <View style={styles.dialogFooter}>
            <Pressable onPress={onClose} style={styles.dialogCancelPill}>
              <Text style={styles.dialogCancelText}>{cancelLabel}</Text>
            </Pressable>
            {confirmLabel && onConfirm ? (
              <Pressable
                onPress={onConfirm}
                disabled={loading}
                style={[
                  styles.dialogConfirmPill,
                  danger && { backgroundColor: COLORS.danger },
                ]}
              >
                {loading ? (
                  <ActivityIndicator size="small" color={danger ? '#FFFFFF' : COLORS.obsidian} />
                ) : (
                  <Text style={[styles.dialogConfirmText, danger && { color: '#FFFFFF' }]}>
                    {confirmLabel}
                  </Text>
                )}
              </Pressable>
            ) : null}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function DesktopTopNav() {
  const { width } = useWindowDimensions();
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAuthenticated } = useAuth();
  const { t, lang, setLanguage } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);

  const linkLayouts = useRef({});
  const [measured, setMeasured] = useState(false);
  const lensX = useRef(new Animated.Value(0)).current;
  const lensW = useRef(new Animated.Value(88)).current;
  const stretchX = useRef(new Animated.Value(1)).current;
  const squishY = useRef(new Animated.Value(1)).current;
  const sheenAnim = useRef(new Animated.Value(0)).current;
  const prevMatchRef = useRef(null);

  const navItems = [
    { label: t('home'), route: '/(tabs)/home', match: '/home', icon: 'home-outline' },
    { label: t('catalogue'), route: '/(tabs)/catalogue', match: '/catalogue', icon: 'grid-outline' },
    { label: t('gallery'), route: '/(tabs)/gallery', match: '/gallery', icon: 'images-outline' },
    { label: t('orders'), route: '/(tabs)/orders', match: '/orders', icon: 'clipboard-outline' },
    { label: t('profile'), route: '/(tabs)/profile', match: '/profile', icon: 'person-outline' },
  ];

  const activeItem = navItems.find((n) => pathname?.includes(n.match));
  const activeNav = activeItem?.route;

  useEffect(() => {
    if (!activeItem) return;
    const rect = linkLayouts.current[activeItem.match];
    if (!rect) return;

    if (prevMatchRef.current === null) {
      lensX.setValue(rect.x);
      lensW.setValue(rect.width);
      prevMatchRef.current = activeItem.match;
      return;
    }

    if (prevMatchRef.current !== activeItem.match) {
      prevMatchRef.current = activeItem.match;
      sheenAnim.setValue(0);
      Animated.parallel([
        Animated.spring(lensX, {
          toValue: rect.x,
          tension: 210,
          friction: 18,
          useNativeDriver: false,
        }),
        Animated.spring(lensW, {
          toValue: rect.width,
          tension: 210,
          friction: 18,
          useNativeDriver: false,
        }),
        Animated.sequence([
          Animated.timing(stretchX, {
            toValue: 1.16,
            duration: 120,
            easing: Easing.out(Easing.quad),
            useNativeDriver: false,
          }),
          Animated.spring(stretchX, {
            toValue: 1,
            tension: 190,
            friction: 11,
            useNativeDriver: false,
          }),
        ]),
        Animated.sequence([
          Animated.timing(squishY, {
            toValue: 0.88,
            duration: 120,
            easing: Easing.out(Easing.quad),
            useNativeDriver: false,
          }),
          Animated.spring(squishY, {
            toValue: 1,
            tension: 190,
            friction: 11,
            useNativeDriver: false,
          }),
        ]),
        Animated.timing(sheenAnim, {
          toValue: 1,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: false,
        }),
      ]).start();
    }
  }, [activeItem?.match, measured]);

  if (Platform.OS !== 'web' || width < 980) {
    return null;
  }

  const webGlassBarStyle =
    Platform.OS === 'web'
      ? {
          backdropFilter: 'blur(26px) saturate(190%)',
          WebkitBackdropFilter: 'blur(26px) saturate(190%)',
          backgroundColor: 'rgba(22, 24, 30, 0.72)',
          boxShadow:
            'inset 0 1px 1px rgba(255,255,255,0.28), inset 0 -1px 2px rgba(0,0,0,0.25), 0 18px 40px rgba(0,0,0,0.20)',
        }
      : null;

  const webLensStyle =
    Platform.OS === 'web'
      ? {
          backgroundImage:
            'linear-gradient(155deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.16) 55%, rgba(255,255,255,0.28) 100%)',
          backdropFilter: 'blur(16px) brightness(1.2) saturate(180%)',
          WebkitBackdropFilter: 'blur(16px) brightness(1.2) saturate(180%)',
          boxShadow:
            'inset 0 1.5px 2px rgba(255,255,255,0.75), inset 0 -1px 3px rgba(0,0,0,0.18), 0 6px 16px rgba(0,0,0,0.22)',
        }
      : null;

  const sheenTranslate = sheenAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-60, 140],
  });

  return (
    <View style={styles.desktopNavOuter}>
      <View style={[styles.desktopNavBar, GLASS_HEAVY_STYLE, webGlassBarStyle]}>
        <Pressable onPress={() => router.push('/(tabs)/home')} style={styles.brandCluster}>
          <View style={styles.brandMonogram}>
            <Text style={styles.brandMonogramText}>JMJ</Text>
          </View>
          <View>
            <Text style={styles.brandName}>JMJ Welding Works</Text>
            <Text style={styles.brandLocation}>Sira • Craft Studio</Text>
          </View>
        </Pressable>

        <View style={styles.desktopLinks}>
          {activeItem && measured ? (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.desktopLiquidLens,
                webLensStyle,
                {
                  width: lensW,
                  transform: [
                    { translateX: lensX },
                    { scaleX: stretchX },
                    { scaleY: squishY },
                  ],
                },
              ]}
            >
              <Animated.View
                style={[
                  styles.liquidSheen,
                  { transform: [{ translateX: sheenTranslate }, { rotate: '22deg' }] },
                ]}
              />
            </Animated.View>
          ) : null}

          {navItems.map((item) => {
            const active = pathname?.includes(item.match);
            return (
              <Pressable
                key={item.route}
                onLayout={(e) => {
                  const { x, width: itemW } = e.nativeEvent.layout;
                  const prev = linkLayouts.current[item.match];
                  if (!prev || Math.abs(prev.x - x) > 0.5 || Math.abs(prev.width - itemW) > 0.5) {
                    linkLayouts.current[item.match] = { x, width: itemW };
                    if (active && prevMatchRef.current === null) {
                      lensX.setValue(x);
                      lensW.setValue(itemW);
                      prevMatchRef.current = item.match;
                    }
                    if (!measured) setMeasured(true);
                  }
                }}
                onPress={() => router.push(item.route)}
                style={({ pressed, hovered }) => [
                  styles.desktopLinkPill,
                  !active && hovered && { backgroundColor: 'rgba(255,255,255,0.08)' },
                  pressed && { transform: [{ scale: 0.96 }] },
                ]}
              >
                <Ionicons
                  name={item.icon}
                  size={15}
                  color={active ? '#FFFFFF' : 'rgba(255,255,255,0.68)'}
                />
                <Text style={[styles.desktopLinkText, active && styles.desktopLinkTextActive]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.desktopRight}>
          <AppearanceMiniPill />
          <Pressable onPress={() => setMenuOpen(true)} style={styles.glassIconPill}>
            <Ionicons name="apps-outline" size={16} color="#FFFFFF" />
          </Pressable>
          <LanguagePill dark />
          <Pressable
            onPress={() => router.push(isAuthenticated ? '/enquiry/new' : '/login')}
            style={({ pressed }) => [styles.lightActionPill, pressed && { opacity: 0.88 }]}
          >
            <Text style={styles.lightActionPillText}>
              {isAuthenticated ? t('requestQuote') : t('login')}
            </Text>
            <Ionicons name={isAuthenticated ? 'add' : 'arrow-forward'} size={15} color={COLORS.obsidian} />
          </Pressable>
        </View>
      </View>

      <GlassMenuModal
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        title={user ? user.fullName : 'Quick Navigation'}
        selectedValue={activeNav}
        items={[
          ...navItems.map((n) => ({ label: n.label, value: n.route, icon: n.icon })),
          { label: lang === 'en' ? 'Switch to ಕನ್ನಡ' : 'Switch to English', value: 'LANG', icon: 'language-outline' },
        ]}
        onSelect={(val) => {
          if (val === 'LANG') {
            setLanguage(lang === 'en' ? 'kn' : 'en');
          } else {
            router.push(val);
          }
        }}
      />
    </View>
  );
}

export function Screen({
  children,
  scroll = true,
  showDesktopNav = true,
  showFooter = false,
  ambientGlow = false,
  maxWidth = 1080,
  style,
  contentContainerStyle,
}) {
  const { width } = useWindowDimensions();
  const hasPersistentTopNav = useContext(PersistentTopNavContext);
  const { palette } = useAppTheme();
  const scrollRef = useRef(null);
  const isWide = Platform.OS === 'web' && width >= 980;
  const isCompact = width < 370;

  const scrollToTop = () => {
    scrollRef.current?.scrollTo?.({ y: 0, animated: true });
  };

  const inner = (
    <View
      style={[
        styles.innerWrap,
        { paddingHorizontal: isCompact ? 12 : SPACING.md },
        isWide && { maxWidth, alignSelf: 'center', width: '100%' },
      ]}
    >
      {children}
    </View>
  );

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: palette.bg },
        Platform.OS === 'web' && { overflowX: 'hidden' },
        style,
      ]}
      edges={['top']}
    >
      {ambientGlow ? (
        <View pointerEvents="none" style={styles.glowLayer}>
          <AmbientGlowOrb size={340} style={{ position: 'absolute', top: -70, right: -60 }} />
          <AmbientGlowOrb size={280} style={{ position: 'absolute', bottom: 80, left: -80 }} />
        </View>
      ) : null}

      {showDesktopNav && !hasPersistentTopNav ? <DesktopTopNav /> : null}

      {scroll ? (
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingHorizontal: 0 },
            !isWide && !showFooter && { paddingBottom: 112 },
            !isWide && showFooter && { paddingBottom: 0 },
            isWide && { paddingTop: 18, paddingBottom: showFooter ? 0 : 48 },
            contentContainerStyle,
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {inner}
          {showFooter ? <EditorialAppFooter onBackToTop={scrollToTop} /> : null}
        </ScrollView>
      ) : (
        <View style={{ flex: 1 }}>{inner}</View>
      )}
    </SafeAreaView>
  );
}

export function Card({ children, variant = 'default', wave = false, style, onPress }) {
  const { isDark, palette } = useAppTheme();
  const isObsidian = variant === 'obsidian';
  const isGlass = variant === 'glass';
  const isGlassDark = variant === 'glassDark';

  const cardStyles = [
    styles.card,
    isDark && !isObsidian && {
      backgroundColor: palette.surface,
      borderColor: palette.cardBorder,
    },
    isGlass && [
      styles.cardGlass,
      GLASS_STYLE,
      isDark && { backgroundColor: palette.surfaceGlass, borderColor: palette.cardBorder },
    ],
    isGlassDark && [styles.cardGlassDark, GLASS_HEAVY_STYLE],
    isObsidian && styles.cardObsidian,
    style,
  ];

  const content = (
    <>
      {(isObsidian || isGlassDark) && wave ? <WaveBackdrop opacity={0.5} /> : null}
      {children}
    </>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          ...cardStyles,
          pressed && { transform: [{ scale: 0.988 }], opacity: 0.95 },
        ]}
      >
        {content}
      </Pressable>
    );
  }
  return <View style={cardStyles}>{content}</View>;
}

/**
 * Full-bleed Progressive-Blur Editorial Showcase Card inspired by Image 2 (Sophie Bennett card).
 */
export function EditorialShowcaseCard({
  title,
  subtitle,
  imageUrl,
  categorySlug,
  productSlug,
  verified = true,
  statLeft,
  statRight,
  actionLabel = 'View',
  actionIcon = 'add',
  onPress,
  onActionPress,
  badgeLabel,
  saved,
  onToggleSave,
  style,
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed, hovered }) => [
        styles.editorialCard,
        Platform.OS === 'web' && { transition: 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.22s ease, border-color 0.22s ease' },
        hovered && Platform.OS === 'web' && {
          transform: [{ translateY: -4 }],
          borderColor: 'rgba(229, 169, 98, 0.40)',
          boxShadow: '0 24px 48px rgba(10, 12, 16, 0.26)',
        },
        pressed && { transform: [{ scale: 0.985 }], opacity: 0.96 },
        style,
      ]}
    >
      <View style={styles.editorialVisual}>
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={styles.editorialImage} resizeMode="cover" />
        ) : (
          <FabricationIllustration categorySlug={categorySlug} productSlug={productSlug} dark height={185} />
        )}
        <ProgressiveScrim height={115} color="#191B1E" />

        {badgeLabel ? (
          <View style={[styles.editorialTopBadge, GLASS_STYLE]}>
            <Text style={styles.editorialTopBadgeText} numberOfLines={1}>{badgeLabel}</Text>
          </View>
        ) : null}

        {onToggleSave ? (
          <Pressable
            onPress={(e) => {
              e?.stopPropagation?.();
              onToggleSave();
            }}
            style={[styles.editorialSaveBtn, GLASS_STYLE, saved && styles.editorialSaveBtnActive]}
          >
            <Text style={styles.editorialSaveText}>{saved ? 'Saved' : 'Save'}</Text>
            <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={13} color="#FFFFFF" />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.editorialContent}>
        <View style={styles.editorialTitleRow}>
          <Text style={styles.editorialTitle} numberOfLines={1}>{title}</Text>
          {verified ? (
            <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
          ) : null}
        </View>

        {subtitle ? (
          <Text style={styles.editorialSub} numberOfLines={2}>{subtitle}</Text>
        ) : null}

        <View style={styles.editorialFooter}>
          <View style={styles.editorialStats}>
            {statLeft ? (
              <View style={styles.editorialStatItem}>
                <Ionicons name="layers-outline" size={14} color={COLORS.textMutedOnDark} />
                <Text style={styles.editorialStatText}>{statLeft}</Text>
              </View>
            ) : null}
            {statRight ? (
              <View style={styles.editorialStatItem}>
                <Ionicons name="resize-outline" size={14} color={COLORS.textMutedOnDark} />
                <Text style={styles.editorialStatText}>{statRight}</Text>
              </View>
            ) : null}
          </View>

          <Pressable
            onPress={(e) => {
              e?.stopPropagation?.();
              (onActionPress || onPress)?.();
            }}
            style={({ pressed, hovered }) => [
              styles.editorialActionPill,
              Platform.OS === 'web' && { transition: 'transform 0.18s ease, box-shadow 0.18s ease' },
              hovered && Platform.OS === 'web' && { transform: [{ scale: 1.04 }] },
              pressed && { transform: [{ scale: 0.94 }], opacity: 0.9 },
            ]}
          >
            <Text style={styles.editorialActionText}>{actionLabel}</Text>
            <Ionicons name={actionIcon} size={15} color={COLORS.obsidian} />
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

export function AppButton({ title, onPress, variant = 'primary', disabled, loading, icon, style }) {
  const isSecondary = variant === 'secondary';
  const isDanger = variant === 'danger';
  const isGhost = variant === 'ghost';
  const isObsidian = variant === 'obsidian';
  const isLight = variant === 'light';
  const isGlass = variant === 'glass';
  const sheen = useRef(new Animated.Value(-80)).current;

  const triggerSheen = () => {
    sheen.setValue(-80);
    Animated.timing(sheen, {
      toValue: 260,
      duration: 520,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  };

  const webSpecular =
    Platform.OS === 'web' && !isGhost
      ? {
          boxShadow: isObsidian
            ? 'inset 0 1px 1px rgba(255,255,255,0.28), 0 8px 20px rgba(16,18,22,0.22)'
            : isLight
            ? 'inset 0 1px 1px rgba(255,255,255,0.9), 0 8px 20px rgba(16,18,22,0.10)'
            : 'inset 0 1px 1.5px rgba(255,255,255,0.44), 0 8px 18px rgba(201,122,50,0.28)',
          transition: 'transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.18s ease',
        }
      : null;

  return (
    <Pressable
      onPress={onPress}
      onHoverIn={Platform.OS === 'web' ? triggerSheen : undefined}
      disabled={disabled || loading}
      style={({ pressed, hovered }) => [
        styles.button,
        { overflow: 'hidden', position: 'relative' },
        isObsidian && styles.buttonObsidian,
        isLight && styles.buttonLight,
        isGlass && [styles.buttonGlass, GLASS_STYLE],
        isSecondary && styles.buttonSecondary,
        isDanger && styles.buttonDanger,
        isGhost && styles.buttonGhost,
        webSpecular,
        hovered && Platform.OS === 'web' && !isGhost && { transform: [{ translateY: -1.5 }] },
        (disabled || loading) && styles.buttonDisabled,
        pressed && { transform: [{ scale: 0.965 }], opacity: 0.92 },
        style,
      ]}
    >
      {!isGhost && !disabled ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.btnGlossSweep,
            { transform: [{ translateX: sheen }, { rotate: '22deg' }] },
          ]}
        />
      ) : null}
      {loading ? (
        <ActivityIndicator
          color={isSecondary || isGhost || isLight ? COLORS.obsidian : '#FFFFFF'}
          size="small"
        />
      ) : (
        <View style={styles.btnInner}>
          <Text
            style={[
              styles.buttonText,
              (isSecondary || isGhost || isLight) && styles.buttonTextDark,
              isDanger && { color: COLORS.danger },
            ]}
          >
            {title}
          </Text>
          {icon ? (
            <Ionicons
              name={icon}
              size={15}
              color={isSecondary || isGhost || isLight ? COLORS.obsidian : '#FFFFFF'}
            />
          ) : null}
        </View>
      )}
    </Pressable>
  );
}

export function SplitPillButton({ title, onPress, loading, light = false, style }) {
  const arrowX = useRef(new Animated.Value(0)).current;
  const sheen = useRef(new Animated.Value(-90)).current;

  const onHoverIn = () => {
    sheen.setValue(-90);
    Animated.parallel([
      Animated.spring(arrowX, { toValue: 3, tension: 240, friction: 14, useNativeDriver: false }),
      Animated.timing(sheen, { toValue: 280, duration: 540, easing: Easing.out(Easing.cubic), useNativeDriver: false }),
    ]).start();
  };

  const onHoverOut = () => {
    Animated.spring(arrowX, { toValue: 0, tension: 240, friction: 16, useNativeDriver: false }).start();
  };

  const webSpecular =
    Platform.OS === 'web'
      ? {
          boxShadow: light
            ? 'inset 0 1px 1px rgba(255,255,255,0.9), 0 12px 26px rgba(16,18,22,0.14)'
            : 'inset 0 1px 1.5px rgba(255,255,255,0.28), 0 12px 26px rgba(16,18,22,0.24)',
          transition: 'transform 0.2s cubic-bezier(0.22, 1, 0.36, 1)',
        }
      : null;

  return (
    <Pressable
      onPress={onPress}
      onHoverIn={Platform.OS === 'web' ? onHoverIn : undefined}
      onHoverOut={Platform.OS === 'web' ? onHoverOut : undefined}
      disabled={loading}
      style={({ pressed, hovered }) => [
        styles.splitPill,
        { overflow: 'hidden', position: 'relative' },
        light && { backgroundColor: '#FFFFFF' },
        webSpecular,
        hovered && Platform.OS === 'web' && { transform: [{ translateY: -1.5 }] },
        pressed && { transform: [{ scale: 0.965 }], opacity: 0.92 },
        style,
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.btnGlossSweep,
          { transform: [{ translateX: sheen }, { rotate: '22deg' }] },
        ]}
      />
      {loading ? (
        <ActivityIndicator color={light ? COLORS.obsidian : '#FFFFFF'} size="small" style={{ paddingHorizontal: 18 }} />
      ) : (
        <>
          <Text style={[styles.splitPillText, light && { color: COLORS.obsidian }]}>{title}</Text>
          <View style={[styles.splitPillArrow, light && { backgroundColor: COLORS.obsidian }]}>
            <Animated.View style={{ transform: [{ translateX: arrowX }] }}>
              <Ionicons name="chevron-forward" size={16} color="#FFFFFF" />
            </Animated.View>
          </View>
        </>
      )}
    </Pressable>
  );
}

/**
 * Animated segmented pill switcher inspired by useLayouts & Podie.
 */
export function SlidingSegmentedTabs({ options = [], value, onChange }) {
  const { isDark, palette } = useAppTheme();
  const activeIdx = Math.max(0, options.findIndex((o) => o.key === value));
  const [barWidth, setBarWidth] = useState(0);
  const slideX = useRef(new Animated.Value(0)).current;
  const tabW = barWidth > 8 && options.length > 0 ? (barWidth - 8) / options.length : 0;

  useEffect(() => {
    if (tabW > 0) {
      Animated.spring(slideX, {
        toValue: 4 + activeIdx * tabW,
        tension: 210,
        friction: 18,
        useNativeDriver: false,
      }).start();
    }
  }, [activeIdx, tabW]);

  return (
    <View
      onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
      style={[
        styles.segTrack,
        isDark && { backgroundColor: palette.surfaceGlass, borderColor: palette.cardBorder },
      ]}
    >
      {tabW > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.segActivePill,
            {
              width: tabW,
              transform: [{ translateX: slideX }],
              backgroundColor: isDark ? '#FFFFFF' : COLORS.obsidian,
            },
          ]}
        />
      ) : null}
      {options.map((opt) => {
        const active = opt.key === value;
        return (
          <Pressable key={opt.key} onPress={() => onChange?.(opt.key)} style={styles.segItem}>
            <Text
              style={[
                styles.segText,
                { color: isDark ? palette.textMuted : COLORS.textSecondary },
                active && { color: isDark ? COLORS.obsidian : '#FFFFFF' },
              ]}
              numberOfLines={1}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * Shimmer Bento Skeleton grid inspired by Podie & OriginKit loading states.
 */
export function SkeletonCatalogueGrid({ count = 4, isWide = false }) {
  const { isDark, palette } = useAppTheme();
  const pulse = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.9, duration: 750, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
        Animated.timing(pulse, { toValue: 0.45, duration: 750, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  return (
    <View style={[{ gap: 14 }, isWide && { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }]}>
      {Array.from({ length: count }).map((_, idx) => (
        <Animated.View
          key={idx}
          style={[
            styles.skeletonCard,
            isDark && { backgroundColor: palette.surfaceGlass, borderColor: palette.cardBorder },
            isWide && { width: '48.8%' },
            { opacity: pulse },
          ]}
        >
          <View style={[styles.skeletonBlock, { height: 150, borderRadius: 16 }, isDark && { backgroundColor: 'rgba(255,255,255,0.08)' }]} />
          <View style={[styles.skeletonBlock, { height: 18, width: '68%', borderRadius: 8 }, isDark && { backgroundColor: 'rgba(255,255,255,0.08)' }]} />
          <View style={[styles.skeletonBlock, { height: 13, width: '88%', borderRadius: 8 }, isDark && { backgroundColor: 'rgba(255,255,255,0.06)' }]} />
        </Animated.View>
      ))}
    </View>
  );
}

export function PillInput({
  icon,
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  keyboardType,
  rightPillLabel,
  onRightPillPress,
  style,
}) {
  const [focused, setFocused] = useState(false);
  const { isDark, palette } = useAppTheme();
  const webNoOutline =
    Platform.OS === 'web' ? { outlineStyle: 'none', outlineWidth: 0, boxShadow: 'none' } : null;

  return (
    <View
      style={[
        styles.pillInputWrap,
        GLASS_STYLE,
        isDark && { backgroundColor: palette.surfaceGlass, borderColor: palette.cardBorder },
        focused && styles.inputFocusedOuter,
        style,
      ]}
    >
      {icon ? (
        <View style={[styles.pillInputIcon, isDark && { backgroundColor: 'rgba(255,255,255,0.10)' }]}>
          <Ionicons name={icon} size={15} color={focused ? COLORS.bronze : palette.text} />
        </View>
      ) : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={palette.textSubtle}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[styles.pillInputField, { color: palette.text }, webNoOutline]}
      />
      {rightPillLabel ? (
        <Pressable
          onPress={onRightPillPress}
          style={[styles.pillInlineAction, isDark && { backgroundColor: 'rgba(255,255,255,0.12)', borderColor: palette.cardBorder }]}
        >
          <Text style={[styles.pillInlineActionText, { color: palette.text }]}>{rightPillLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function AppInput({ label, value, onChangeText, placeholder, multiline, keyboardType, secureTextEntry, dark = false, style }) {
  const [focused, setFocused] = useState(false);
  const { isDark, palette } = useAppTheme();
  const useDark = dark || isDark;
  const webNoOutline =
    Platform.OS === 'web' ? { outlineStyle: 'none', outlineWidth: 0, boxShadow: 'none' } : null;

  return (
    <View style={[styles.inputGroup, style]}>
      {label ? <Text style={[styles.inputLabel, useDark && { color: COLORS.textMutedOnDark }]}>{label}</Text> : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={useDark ? 'rgba(255,255,255,0.44)' : COLORS.textSubtle}
        multiline={multiline}
        keyboardType={keyboardType}
        secureTextEntry={secureTextEntry}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[
          styles.input,
          useDark && styles.inputDark,
          multiline && styles.inputMultiline,
          focused && (useDark ? styles.inputFocusedDark : styles.inputFocusedOuter),
          webNoOutline,
        ]}
      />
    </View>
  );
}

export function Badge({ label, tone = 'bronze', dark = false, style }) {
  const palette = dark
    ? { bg: 'rgba(255,255,255,0.14)', fg: '#F3E5D0' }
    : {
        bronze: { bg: COLORS.bronzeMuted, fg: '#9A5618' },
        obsidian: { bg: COLORS.obsidian, fg: '#FFFFFF' },
        success: { bg: COLORS.successBg, fg: '#15803D' },
        warning: { bg: COLORS.warningBg, fg: '#B45309' },
        danger: { bg: COLORS.dangerBg, fg: '#DC2626' },
        info: { bg: COLORS.infoBg, fg: '#1D4ED8' },
      }[tone] || { bg: COLORS.bronzeMuted, fg: '#9A5618' };

  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }, style]}>
      <Text style={[styles.badgeText, { color: palette.fg }]}>{label}</Text>
    </View>
  );
}

export function StatusBadge({ status }) {
  const s = String(status || '').toUpperCase();
  let tone = 'bronze';
  if (['APPROVED', 'ACCEPTED', 'COMPLETED', 'ADVANCE_RECEIVED'].includes(s)) {
    tone = 'success';
  } else if (['REJECTED', 'CANCELLED', 'ISSUE_REPORTED', 'EXPIRED'].includes(s)) {
    tone = 'danger';
  } else if (['MODIFICATION_REQUESTED', 'PENDING_OWNER_APPROVAL', 'SITE_MEASUREMENT_PENDING'].includes(s)) {
    tone = 'warning';
  } else if (['SENT', 'IN_PROGRESS', 'FABRICATION_IN_PROGRESS', 'NEW'].includes(s)) {
    tone = 'info';
  }
  return <Badge label={s.replace(/_/g, ' ')} tone={tone} />;
}

export function SectionHeader({ title, actionLabel, onAction }) {
  const { palette } = useAppTheme();
  return (
    <View style={styles.sectionHeader}>
      <Text style={[styles.sectionTitle, { color: palette.text }]}>{title}</Text>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} style={styles.sectionActionBtn}>
          <Text style={[styles.sectionAction, { color: palette.textMuted }]}>{actionLabel}</Text>
          <Ionicons name="chevron-forward" size={14} color={palette.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

/**
 * Compact header pill for quick Light / Dark switching.
 */
export function AppearanceMiniPill() {
  const { isDark, toggleAppearance } = useAppTheme();
  return (
    <Pressable
      onPress={toggleAppearance}
      style={({ pressed }) => [
        styles.langPill,
        styles.langPillDark,
        pressed && { opacity: 0.85, transform: [{ scale: 0.96 }] },
      ]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        <Ionicons name={isDark ? 'moon' : 'sunny'} size={13} color={isDark ? '#FDE68A' : '#FFFFFF'} />
        <Text style={[styles.langPillText, { color: '#FFFFFF' }]}>{isDark ? 'Dark' : 'Light'}</Text>
      </View>
    </Pressable>
  );
}

/**
 * Glossy Spherical Liquid Glass Appearance Toggle inspired by Pinterest Ref (pin/663225482665941291).
 */
export function LiquidGlassAppearanceSwitch() {
  const { isDark, toggleAppearance } = useAppTheme();
  const knobX = useRef(new Animated.Value(isDark ? 64 : -4)).current;
  const knobScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(knobX, {
        toValue: isDark ? 64 : -4,
        tension: 190,
        friction: 15,
        useNativeDriver: false,
      }),
      Animated.sequence([
        Animated.timing(knobScale, {
          toValue: 1.12,
          duration: 120,
          easing: Easing.out(Easing.quad),
          useNativeDriver: false,
        }),
        Animated.spring(knobScale, {
          toValue: 1,
          tension: 180,
          friction: 11,
          useNativeDriver: false,
        }),
      ]),
    ]).start();
  }, [isDark]);

  const webTrackStyle =
    Platform.OS === 'web'
      ? {
          backgroundImage: isDark
            ? 'linear-gradient(180deg, rgba(20,22,26,0.96) 0%, rgba(36,40,48,0.92) 100%)'
            : 'linear-gradient(180deg, rgba(58,63,74,0.88) 0%, rgba(86,92,106,0.82) 100%)',
          boxShadow:
            'inset 0 2px 6px rgba(0,0,0,0.45), inset 0 -1px 1px rgba(255,255,255,0.22), 0 8px 20px rgba(0,0,0,0.18)',
        }
      : null;

  const webBubbleLensStyle =
    Platform.OS === 'web'
      ? {
          backdropFilter: 'blur(14px) brightness(1.18) saturate(160%)',
          WebkitBackdropFilter: 'blur(14px) brightness(1.18) saturate(160%)',
          backgroundImage:
            'radial-gradient(circle at 30% 28%, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.12) 48%, rgba(20,22,26,0.52) 100%)',
          boxShadow:
            'inset 0 2px 3px rgba(255,255,255,0.72), inset 0 -3px 6px rgba(0,0,0,0.48), 0 10px 24px rgba(0,0,0,0.34)',
        }
      : null;

  return (
    <Pressable
      onPress={toggleAppearance}
      style={[styles.liquidSwitchTrack, webTrackStyle]}
      accessibilityRole="switch"
      accessibilityState={{ checked: isDark }}
    >
      <Text
        style={[
          styles.liquidSwitchText,
          isDark ? { left: 18, right: 'auto' } : { right: 16, left: 'auto' },
        ]}
      >
        {isDark ? 'Dark' : 'Light'}
      </Text>

      <Animated.View
        pointerEvents="none"
        style={[
          styles.liquidSwitchBubble,
          webBubbleLensStyle,
          {
            transform: [{ translateX: knobX }, { scale: knobScale }],
          },
        ]}
      >
        <Ionicons
          name={isDark ? 'moon' : 'sunny'}
          size={24}
          color="#FFFFFF"
          style={
            Platform.OS === 'web'
              ? { filter: 'drop-shadow(0 0 8px rgba(255,255,255,0.75))' }
              : undefined
          }
        />
      </Animated.View>
    </Pressable>
  );
}

export function LanguagePill({ dark = false }) {
  const { lang, toggleLanguage } = useLanguage();
  return (
    <Pressable
      onPress={toggleLanguage}
      style={[
        styles.langPill,
        dark && styles.langPillDark,
      ]}
    >
      <Text style={[styles.langPillText, dark && { color: '#FFFFFF' }]}>
        {lang === 'en' ? 'EN • ಕನ್ನಡ' : 'ಕನ್ನಡ • EN'}
      </Text>
    </Pressable>
  );
}

export function EmptyState({ message, actionLabel, onAction }) {
  return (
    <Card variant="glass" style={styles.emptyCard}>
      <Ionicons name="layers-outline" size={28} color={COLORS.textSubtle} style={{ marginBottom: 8 }} />
      <Text style={styles.emptyText}>{message}</Text>
      {actionLabel && onAction ? (
        <AppButton title={actionLabel} onPress={onAction} variant="obsidian" style={{ marginTop: 14 }} />
      ) : null}
    </Card>
  );
}

export function TimelineStep({ active, last, title, subtitle, timestamp }) {
  return (
    <View style={styles.timelineRow}>
      <View style={styles.timelineRail}>
        <View style={[styles.timelineDotOuter, active && styles.timelineDotOuterActive]}>
          <View style={[styles.timelineDotInner, active && styles.timelineDotInnerActive]} />
        </View>
        {!last ? <View style={styles.timelineLine} /> : null}
      </View>
      <Card variant="glass" style={[styles.timelineCard, active && styles.timelineCardActive]}>
        <View style={styles.timelineTop}>
          <Text style={styles.timelineTitle}>{title}</Text>
          {timestamp ? <Text style={styles.timelineTime}>{timestamp}</Text> : null}
        </View>
        {subtitle ? <Text style={styles.timelineSub}>{subtitle}</Text> : null}
      </Card>
    </View>
  );
}

/**
 * Smoked frosted glass detail card inspired by Image 1 (UI/UX Designer Glass Card).
 */
export function SmokedGlassDetailCard({
  icon = 'shield-checkmark-outline',
  kicker,
  meta,
  title,
  pills = [],
  footerPrimary,
  footerSecondary,
  saved,
  onToggleSave,
  ctaLabel = 'Request Quote',
  onCtaPress,
}) {
  return (
    <View style={[styles.smokedDetailCard, GLASS_HEAVY_STYLE]}>
      <View style={styles.smokedTopRow}>
        <View style={styles.smokedIconCircle}>
          <Ionicons name={icon} size={22} color={COLORS.gold} />
        </View>
        {onToggleSave ? (
          <Pressable
            onPress={onToggleSave}
            style={[styles.smokedSavePill, saved && styles.smokedSavePillActive]}
          >
            <Text style={styles.smokedSaveText}>{saved ? 'Saved' : 'Save'}</Text>
            <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={14} color="#FFFFFF" />
          </Pressable>
        ) : null}
      </View>

      <View style={{ gap: 6 }}>
        <View style={styles.smokedMetaRow}>
          {kicker ? <Text style={styles.smokedKicker}>{kicker}</Text> : null}
          {meta ? <Text style={styles.smokedMeta}>{meta}</Text> : null}
        </View>
        <Text style={styles.smokedTitle}>{title}</Text>
        {pills.length > 0 ? (
          <View style={styles.smokedPillsRow}>
            {pills.map((p) => (
              <View key={p} style={[styles.smokedAttrPill, GLASS_STYLE]}>
                <Text style={styles.smokedAttrText}>{p}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>

      <View style={styles.smokedDivider} />

      <View style={styles.smokedFooter}>
        <View style={{ flex: 1, minWidth: 160, gap: 2 }}>
          {footerPrimary ? <Text style={styles.smokedFooterMain}>{footerPrimary}</Text> : null}
          {footerSecondary ? <Text style={styles.smokedFooterSub}>{footerSecondary}</Text> : null}
        </View>
        {onCtaPress ? (
          <Pressable
            onPress={onCtaPress}
            style={({ pressed }) => [styles.smokedCtaPill, pressed && { opacity: 0.88 }]}
          >
            <Text style={styles.smokedCtaText}>{ctaLabel}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

/**
 * Clean iOS Invoice-style card inspired by Image 2 (Invoices list).
 */
export function InvoiceRecordCard({
  icon = 'receipt-outline',
  title,
  subtitle,
  amountText,
  refNumber,
  status,
  dateText,
  onPress,
}) {
  const { isDark, palette } = useAppTheme();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed, hovered }) => [
        styles.invoiceCard,
        isDark && { backgroundColor: palette.surface, borderColor: palette.cardBorder },
        hovered && Platform.OS === 'web' && { transform: [{ translateY: -2 }] },
        pressed && { transform: [{ scale: 0.99 }], opacity: 0.94 },
      ]}
    >
      <View style={styles.invoiceTop}>
        <View style={[styles.invoiceIconBox, isDark && { backgroundColor: 'rgba(255,255,255,0.08)' }]}>
          <Ionicons name={icon} size={18} color={palette.textMuted} />
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text style={[styles.invoiceTitle, { color: palette.text }]} numberOfLines={1}>{title}</Text>
          {subtitle ? <Text style={[styles.invoiceSub, { color: palette.textMuted }]} numberOfLines={1}>{subtitle}</Text> : null}
        </View>
        {amountText ? <Text style={[styles.invoiceAmount, { color: palette.text }]}>{amountText}</Text> : null}
      </View>

      <View style={[styles.invoiceDivider, isDark && { borderColor: 'rgba(255,255,255,0.14)' }]} />

      <View style={[styles.invoiceBottom, { flexWrap: 'wrap', gap: 6 }]}>
        <View style={styles.invoiceRefWrap}>
          <Ionicons name="document-text-outline" size={14} color={palette.textSubtle} />
          <Text style={[styles.invoiceRef, { color: palette.textMuted }]}>{refNumber}</Text>
          <StatusBadge status={status} />
        </View>
        {dateText ? <Text style={[styles.invoiceDate, { color: palette.textSubtle }]}>{dateText}</Text> : null}
      </View>
    </Pressable>
  );
}

export function EditorialAppFooter({ onBackToTop }) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { isAuthenticated } = useAuth();
  const isWide = width >= 820;

  return (
    <View style={[styles.footerCard, !isWide && { paddingBottom: 92 }]}>
      <View style={[styles.footerContainer, isWide && { paddingHorizontal: 40 }]}>
        {/* Top 3-Column Balanced Editorial Row */}
        <View style={[styles.footerTopGrid, !isWide && { flexDirection: 'column', gap: 20 }]}>
          <View style={styles.footerColLeft}>
            <Text style={styles.footerBrand}>JMJ Welding Works.</Text>
            <Text style={styles.footerSub}>Custom Steel & Fabrication</Text>
            <Text style={styles.footerMuted}>Sira, Tumkur • Karnataka</Text>
          </View>

          <View style={styles.footerColCenter}>
            <Text style={styles.footerGroupTitle}>Explore</Text>
            <View style={{ gap: 8 }}>
              <View style={styles.footerLinksRow}>
                {[
                  { label: 'Home', path: '/(tabs)/home' },
                  { label: '3D Catalogue', path: '/(tabs)/catalogue' },
                  { label: 'Gallery', path: '/(tabs)/gallery' },
                  { label: 'Orders', path: '/(tabs)/orders' },
                ].map((lnk) => (
                  <Pressable key={lnk.label} onPress={() => router.push(lnk.path)} style={styles.footerLinkBtn}>
                    <Text style={styles.footerLinkText}>{lnk.label}</Text>
                  </Pressable>
                ))}
              </View>
              <View style={styles.footerLinksRow}>
                {[
                  { label: 'MS Gates', path: '/(tabs)/catalogue?categorySlug=ms-gates-grills-railings' },
                  { label: 'CNC Jali', path: '/(tabs)/catalogue?categorySlug=cnc-cutting-designer' },
                  { label: 'SS Railings', path: '/(tabs)/catalogue?categorySlug=ss-gates-railings' },
                  { label: 'Profile', path: '/(tabs)/profile' },
                ].map((lnk) => (
                  <Pressable key={lnk.label} onPress={() => router.push(lnk.path)} style={styles.footerLinkBtn}>
                    <Text style={styles.footerLinkText}>{lnk.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>

          <View style={[styles.footerColRight, isWide && { alignItems: 'flex-end' }]}>
            <Text style={styles.footerGroupTitle}>Get in touch</Text>
            <Pressable
              onPress={() => router.push(isAuthenticated ? '/enquiry/new' : '/login')}
              style={({ pressed }) => [styles.footerContactLink, pressed && { opacity: 0.78 }]}
            >
              <Text style={styles.footerContactText}>Request a Custom Quote</Text>
              <Ionicons name="arrow-up-outline" size={13} color="#FFFFFF" style={{ transform: [{ rotate: '45deg' }] }} />
            </Pressable>
            <Text style={styles.footerCopyright}>© 2026 JMJ Welding Works</Text>
          </View>
        </View>

        {/* Bold Statement + Back to top Row */}
        <View style={styles.footerMidRow}>
          <Text style={[styles.footerStatement, !isWide && { fontSize: 26 }]}>
            Forged to last.
          </Text>
          <Pressable
            onPress={onBackToTop}
            style={({ pressed, hovered }) => [
              styles.backToTopBtn,
              hovered && Platform.OS === 'web' && { opacity: 0.8 },
              pressed && { transform: [{ translateY: -2 }] },
            ]}
          >
            <Text style={styles.backToTopText}>Back to top</Text>
            <Ionicons name="arrow-up" size={14} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      {/* Full-Width Oversized Watermark + Monochrome Architectural Line-Art Strip */}
      <View style={styles.footerArtworkStage}>
        <Text
          style={[
            styles.footerWatermark,
            !isWide && { fontSize: 28, letterSpacing: 3 },
          ]}
          numberOfLines={1}
        >
          JMJ WELDING WORKS
        </Text>
        <FooterWorkshopIllustration />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  glowLayer: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  innerWrap: {
    gap: SPACING.md,
  },
  scrollContent: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    gap: SPACING.md,
  },

  // Full-Width Apple visionOS Frosted Navbar
  desktopNavOuter: {
    width: '100%',
    paddingHorizontal: 0,
    paddingTop: 0,
    paddingBottom: 0,
  },
  desktopNavBar: {
    width: '100%',
    backgroundColor: COLORS.surfaceGlassDark,
    borderRadius: 0,
    borderBottomWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 28,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    ...SHADOWS.floating,
  },
  brandCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 4,
  },
  brandMonogram: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandMonogramText: {
    color: COLORS.gold,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  brandName: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  brandLocation: {
    color: COLORS.textMutedOnDark,
    fontSize: 10,
    fontWeight: '500',
  },
  desktopLinks: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  desktopLiquidLens: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.24)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.45)',
    overflow: 'hidden',
  },
  liquidSheen: {
    position: 'absolute',
    top: -12,
    bottom: -12,
    width: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.34)',
  },
  desktopLinkPill: {
    zIndex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
  },
  desktopLinkPillActive: {
    backgroundColor: COLORS.surfaceGlassActive,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  desktopLinkText: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 13,
    fontWeight: '600',
  },
  desktopLinkTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  desktopRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  glassIconPill: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lightActionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    paddingVertical: 9,
    gap: 6,
    ...SHADOWS.card,
  },
  lightActionPillText: {
    color: COLORS.obsidian,
    fontSize: 12,
    fontWeight: '700',
  },

  // Glass Menu Modal & Dropdown
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 12, 16, 0.52)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  glassMenuBox: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: COLORS.surfaceGlassMenu,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: COLORS.borderGlassDark,
    padding: 12,
    gap: 8,
    ...SHADOWS.floating,
  },
  glassMenuTitle: {
    color: 'rgba(255,255,255,0.64)',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    paddingHorizontal: 12,
    paddingTop: 4,
  },
  glassMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: RADIUS.pill,
  },
  glassMenuItemActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  glassMenuItemText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  glassMenuItemSub: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 11,
    marginTop: 1,
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surfaceGlass,
    borderWidth: 1,
    borderColor: COLORS.borderGlass,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 16,
    paddingVertical: 12,
    ...SHADOWS.card,
  },
  dropdownTriggerDark: {
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderColor: COLORS.borderGlassDark,
  },
  dropdownValue: {
    flex: 1,
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '600',
  },

  // Glass Dialog Box
  glassDialogBox: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: 'rgba(34, 38, 45, 0.86)',
    borderRadius: 30,
    borderWidth: 1,
    borderColor: COLORS.borderGlassDark,
    padding: 22,
    gap: 16,
    ...SHADOWS.floating,
  },
  dialogHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  dialogTitle: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  dialogSubtitle: {
    color: COLORS.textMutedOnDark,
    fontSize: 13,
    lineHeight: 18,
  },
  dialogCloseBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialogFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 4,
  },
  dialogCancelPill: {
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  dialogCancelText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  dialogConfirmPill: {
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: RADIUS.pill,
    backgroundColor: '#FFFFFF',
  },
  dialogConfirmText: {
    color: COLORS.obsidian,
    fontSize: 13,
    fontWeight: '800',
  },

  // Cards
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md + 2,
    overflow: 'hidden',
    ...SHADOWS.card,
  },
  cardGlass: {
    backgroundColor: COLORS.surfaceGlass,
    borderColor: COLORS.borderGlass,
  },
  cardGlassDark: {
    backgroundColor: COLORS.surfaceGlassDark,
    borderColor: COLORS.borderGlassDark,
  },
  cardObsidian: {
    backgroundColor: COLORS.obsidianCard,
    borderColor: 'rgba(255,255,255,0.10)',
  },

  // Image 2 Editorial Showcase Card
  editorialCard: {
    backgroundColor: '#191B1E',
    borderRadius: 30,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    overflow: 'hidden',
    ...SHADOWS.floating,
  },
  editorialVisual: {
    position: 'relative',
    height: 185,
    backgroundColor: '#25282E',
  },
  editorialImage: {
    width: '100%',
    height: '100%',
  },
  editorialTopBadge: {
    position: 'absolute',
    top: 14,
    left: 14,
    maxWidth: '64%',
    backgroundColor: 'rgba(20, 22, 26, 0.56)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.20)',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  editorialTopBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  editorialContent: {
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 18,
    gap: 8,
  },
  editorialTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  editorialTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
    flexShrink: 1,
  },
  editorialSub: {
    color: COLORS.textMutedOnDark,
    fontSize: 13,
    lineHeight: 19,
  },
  editorialFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    gap: 10,
  },
  editorialStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  editorialStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  editorialStatText: {
    color: COLORS.textMutedOnDark,
    fontSize: 12,
    fontWeight: '600',
  },
  editorialActionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 15,
    paddingVertical: 9,
    ...SHADOWS.card,
  },
  editorialActionText: {
    color: COLORS.obsidian,
    fontSize: 13,
    fontWeight: '700',
  },

  // Buttons & Inputs
  button: {
    backgroundColor: COLORS.bronze,
    borderRadius: RADIUS.pill,
    paddingVertical: 13,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonObsidian: {
    backgroundColor: COLORS.obsidian,
  },
  buttonLight: {
    backgroundColor: '#FFFFFF',
    ...SHADOWS.card,
  },
  buttonGlass: {
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  buttonSecondary: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: 'rgba(23, 25, 28, 0.14)',
  },
  buttonDanger: {
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: 'rgba(220, 38, 38, 0.28)',
  },
  buttonGhost: {
    backgroundColor: 'transparent',
    paddingVertical: 8,
  },
  buttonDisabled: {
    opacity: 0.55,
  },
  btnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  buttonTextDark: {
    color: COLORS.obsidian,
  },
  splitPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: COLORS.obsidian,
    borderRadius: RADIUS.pill,
    paddingLeft: 18,
    paddingRight: 6,
    paddingVertical: 6,
    gap: 12,
    ...SHADOWS.card,
  },
  splitPillText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  splitPillArrow: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.bronze,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.84)',
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.borderGlass,
    paddingLeft: 8,
    paddingRight: 8,
    paddingVertical: 6,
    gap: 10,
    ...SHADOWS.card,
  },
  pillInputIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.surfaceTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillInputField: {
    flex: 1,
    minWidth: 0,
    color: COLORS.text,
    fontSize: 15,
    paddingVertical: 6,
  },
  pillInlineAction: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  pillInlineActionText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '700',
  },
  inputGroup: {
    gap: 6,
  },
  inputLabel: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  input: {
    backgroundColor: COLORS.surfaceTint,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    color: COLORS.text,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  inputDark: {
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderColor: 'rgba(255,255,255,0.18)',
    color: '#FFFFFF',
  },
  inputMultiline: {
    minHeight: 88,
    textAlignVertical: 'top',
  },
  inputFocusedOuter: {
    borderColor: 'rgba(201, 122, 50, 0.52)',
  },
  inputFocusedDark: {
    borderColor: 'rgba(255, 255, 255, 0.48)',
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  sectionActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  sectionAction: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  langPill: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  langPillDark: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderColor: 'rgba(255,255,255,0.20)',
  },
  langPillText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '700',
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyText: {
    color: COLORS.textMuted,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  timelineRow: {
    flexDirection: 'row',
    gap: 12,
  },
  timelineRail: {
    width: 22,
    alignItems: 'center',
  },
  timelineDotOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: COLORS.textSubtle,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  timelineDotOuterActive: {
    borderColor: COLORS.obsidian,
  },
  timelineDotInner: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'transparent',
  },
  timelineDotInnerActive: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.obsidian,
  },
  timelineLine: {
    width: 1.5,
    flex: 1,
    backgroundColor: 'rgba(23,25,28,0.16)',
    marginVertical: 4,
  },
  timelineCard: {
    flex: 1,
    marginBottom: 10,
    paddingVertical: 14,
  },
  timelineCardActive: {
    borderColor: COLORS.bronze,
  },
  timelineTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  timelineTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
    flex: 1,
  },
  timelineTime: {
    color: COLORS.textSubtle,
    fontSize: 12,
    fontWeight: '600',
  },
  timelineSub: {
    color: COLORS.textMuted,
    fontSize: 13,
    marginTop: 4,
    lineHeight: 18,
  },
  editorialSaveBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(20, 22, 26, 0.56)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  editorialSaveBtnActive: {
    backgroundColor: COLORS.bronze,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  editorialSaveText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },

  // Smoked Glass Detail Card (Image 1)
  smokedDetailCard: {
    backgroundColor: 'rgba(26, 28, 32, 0.72)',
    borderRadius: 32,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.20)',
    padding: 24,
    gap: 18,
    ...SHADOWS.floating,
  },
  smokedTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  smokedIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  smokedSavePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  smokedSavePillActive: {
    backgroundColor: 'rgba(201, 122, 50, 0.45)',
    borderColor: COLORS.gold,
  },
  smokedSaveText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  smokedMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  smokedKicker: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  smokedMeta: {
    color: COLORS.textMutedOnDark,
    fontSize: 13,
  },
  smokedTitle: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  smokedPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
  },
  smokedAttrPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  smokedAttrText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  smokedDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  smokedFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  smokedFooterMain: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  smokedFooterSub: {
    color: COLORS.textMutedOnDark,
    fontSize: 12,
  },
  smokedCtaPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.30)',
    borderRadius: RADIUS.md,
    paddingHorizontal: 18,
    paddingVertical: 11,
  },
  smokedCtaText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },

  // Invoice-style Record Card (Image 2)
  invoiceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 12,
    ...SHADOWS.card,
  },
  invoiceTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  invoiceIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  invoiceTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  invoiceSub: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
  invoiceAmount: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '800',
  },
  invoiceDivider: {
    height: 1,
    borderStyle: 'dashed',
    borderTopWidth: 1,
    borderColor: 'rgba(20, 22, 25, 0.10)',
  },
  invoiceBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  invoiceRefWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
    flex: 1,
  },
  invoiceRef: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  invoiceDate: {
    color: COLORS.textSubtle,
    fontSize: 12,
    fontWeight: '500',
  },
  liquidSwitchTrack: {
    width: 118,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#252830',
    justifyContent: 'center',
    position: 'relative',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  liquidSwitchText: {
    position: 'absolute',
    color: 'rgba(255,255,255,0.72)',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  liquidSwitchBubble: {
    position: 'absolute',
    top: -6,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.46)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnGlossSweep: {
    position: 'absolute',
    top: -12,
    bottom: -12,
    width: 32,
    backgroundColor: 'rgba(255,255,255,0.26)',
  },
  segTrack: {
    flexDirection: 'row',
    position: 'relative',
    backgroundColor: 'rgba(255,255,255,0.74)',
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.borderGlass,
    padding: 4,
  },
  segActivePill: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 0,
    borderRadius: RADIUS.pill,
    ...SHADOWS.card,
  },
  segItem: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  segText: {
    fontSize: 12,
    fontWeight: '700',
  },
  skeletonCard: {
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.68)',
    borderWidth: 1,
    borderColor: COLORS.borderGlass,
    padding: 16,
    gap: 10,
  },
  skeletonBlock: {
    backgroundColor: 'rgba(20, 22, 26, 0.08)',
  },
  footerCard: {
    width: '100%',
    marginTop: 32,
    borderRadius: 0,
    backgroundColor: '#0D0E12',
    borderTopWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    paddingTop: 38,
    overflow: 'hidden',
  },
  footerContainer: {
    width: '100%',
    maxWidth: 1320,
    alignSelf: 'center',
    paddingHorizontal: 20,
  },
  footerTopGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 32,
  },
  footerColLeft: {
    gap: 4,
    minWidth: 190,
  },
  footerBrand: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  footerSub: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 12,
    fontWeight: '600',
  },
  footerMuted: {
    color: 'rgba(255,255,255,0.48)',
    fontSize: 12,
  },
  footerColCenter: {
    flex: 1,
    gap: 10,
    minWidth: 0,
    alignItems: 'flex-start',
  },
  footerGroupTitle: {
    color: 'rgba(255,255,255,0.48)',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  footerLinksRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 20,
  },
  footerLinkBtn: {
    paddingVertical: 2,
  },
  footerLinkText: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 13,
    fontWeight: '600',
  },
  footerColRight: {
    gap: 6,
    minWidth: 190,
  },
  footerContactLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  footerContactText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  footerCopyright: {
    color: 'rgba(255,255,255,0.42)',
    fontSize: 11,
    marginTop: 4,
  },
  footerMidRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 34,
    paddingBottom: 18,
  },
  footerStatement: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -0.9,
  },
  backToTopBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  backToTopText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  footerArtworkStage: {
    width: '100%',
    position: 'relative',
    marginTop: 6,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  footerWatermark: {
    position: 'absolute',
    top: 2,
    color: 'rgba(255,255,255,0.06)',
    fontSize: 78,
    fontWeight: '900',
    letterSpacing: 10,
    textAlign: 'center',
    userSelect: 'none',
  },
});
