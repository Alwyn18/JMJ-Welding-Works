import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { api, extractError, resolveMediaUrl } from '../../src/api/client';
import { WaveBackdrop } from '../../src/components/Artwork';
import { Product3DStage } from '../../src/components/Showcase3D';
import {
  AppButton,
  AppearanceMiniPill,
  Badge,
  Card,
  EditorialShowcaseCard,
  GlassMenuModal,
  LanguagePill,
  Screen,
  SectionHeader,
  SplitPillButton,
  TimelineStep,
} from '../../src/components/UI';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { useSaved } from '../../src/context/SavedContext';
import { useAppTheme } from '../../src/context/ThemeContext';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../../src/theme/theme';

export default function HomeScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isCompact = width < 380;
  const isWide = Platform.OS === 'web' && width >= 820;
  const hasTopNav = Platform.OS === 'web' && width >= 980;
  const { user } = useAuth();
  const { t, pickLocalized } = useLanguage();
  const { isProductSaved, toggleProductSaved, isDesignSaved, toggleDesignSaved } = useSaved();
  const { isDark, palette } = useAppTheme();

  const [workshop, setWorkshop] = useState(null);
  const [categories, setCategories] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [designs, setDesigns] = useState([]);
  const [searchText, setSearchText] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setError('');
    try {
      const [wsRes, catRes, prodRes, desRes] = await Promise.all([
        api.get('/api/workshop/info'),
        api.get('/api/categories'),
        api.get('/api/products?featured=true&size=12'),
        api.get('/api/designs?featured=true&size=4'),
      ]);
      setWorkshop(wsRes.data.data);
      setCategories(catRes.data.data || []);
      setFeaturedProducts(prodRes.data.data?.items || []);
      setDesigns(desRes.data.data?.items || []);
    } catch (err) {
      setError(extractError(err, 'Could not connect to backend'));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handleSearchSubmit = () => {
    router.push({
      pathname: '/(tabs)/catalogue',
      params: searchText.trim() ? { search: searchText.trim() } : {},
    });
  };

  return (
    <Screen ambientGlow showFooter>
      {/* Curved Sculpted Dark Hero Header with Topographic Waves */}
      <View style={styles.heroWrapper}>
        <View style={[styles.heroBanner, isCompact && { paddingHorizontal: 16, paddingTop: 18, paddingBottom: 38 }]}>
          <WaveBackdrop opacity={0.75} />

          <View style={styles.heroTopBar}>
            <View style={{ flex: 1, minWidth: 0, paddingRight: 8 }}>
              <Text style={styles.heroGreeting} numberOfLines={1}>
                {user ? `Hey ${user.fullName.split(' ')[0]}!` : 'J M J Welding Works'}
              </Text>
              <Text style={styles.heroSubMeta} numberOfLines={1}>
                {workshop ? `${workshop.city}, ${workshop.district}` : 'Santhepete, Sira'}
              </Text>
            </View>

            <View style={[styles.heroControls, isCompact && { gap: 6 }]}>
              {!hasTopNav ? (
                <>
                  <AppearanceMiniPill />
                  <LanguagePill dark />
                  <Pressable onPress={() => setMenuOpen(true)} style={[styles.glassMenuTrigger, isCompact && { width: 32, height: 32, borderRadius: 16 }]}>
                    <Ionicons name="apps-outline" size={isCompact ? 15 : 17} color="#FFFFFF" />
                  </Pressable>
                </>
              ) : null}
              <Pressable
                onPress={() => router.push(user ? '/(tabs)/profile' : '/login')}
                style={[styles.avatarCircle, isCompact && { width: 34, height: 34, borderRadius: 17 }]}
              >
                <Ionicons name={user ? 'person' : 'log-in-outline'} size={isCompact ? 16 : 18} color={COLORS.obsidian} />
              </Pressable>
            </View>
          </View>

          <View style={[styles.heroBody, isWide && styles.heroBodyWide]}>
            <View style={{ flex: 1, minWidth: 0, gap: 10 }}>
              <Text style={[styles.heroHeadline, isCompact && { fontSize: 24, lineHeight: 30 }, isWide && { fontSize: 38, lineHeight: 44 }]}>
                {"Let's craft your\nbest metalwork!"}
              </Text>
              <Text style={styles.heroLead}>
                {workshop?.aboutText ||
                  'Custom MS & SS 304/316 gates, safety grills, architectural railings, rolling shutters, and structural sheds.'}
              </Text>
              <View style={{ marginTop: 6 }}>
                <SplitPillButton
                  light
                  title={t('requestQuote')}
                  onPress={() => router.push(user ? '/enquiry/new' : '/login')}
                />
              </View>
            </View>

            {isWide ? (
              <View style={styles.heroStatGlass}>
                <Text style={styles.heroStatKicker}>Sira • Est. Craft</Text>
                <Text style={styles.heroStatMain}>MS & SS 304 / 316</Text>
                <Text style={styles.heroStatSub}>Owner: {workshop?.ownerName || 'Aurther Olivera'}</Text>
                <View style={styles.heroChips}>
                  {(workshop?.specialities || ['Main Gates', 'SS Railings', 'Sheds']).slice(0, 3).map((sp) => (
                    <Badge key={sp} label={sp} dark />
                  ))}
                </View>
              </View>
            ) : null}
          </View>
        </View>

        <View style={[styles.floatingSearchOuter, isCompact && { paddingHorizontal: 8 }]}>
          <View style={styles.floatingSearch}>
            <Ionicons name="search-outline" size={18} color={COLORS.textMuted} />
            <TextInput
              value={searchText}
              onChangeText={setSearchText}
              onSubmitEditing={handleSearchSubmit}
              placeholder={t('searchPlaceholder')}
              placeholderTextColor={COLORS.textSubtle}
              style={[
                styles.searchInput,
                Platform.OS === 'web' && { outlineStyle: 'none', outlineWidth: 0, boxShadow: 'none' },
              ]}
              returnKeyType="search"
            />
            <Pressable onPress={handleSearchSubmit} style={styles.searchFilterBtn}>
              <Ionicons name="options-outline" size={17} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>
      </View>

      {loading ? <ActivityIndicator color={COLORS.bronze} size="large" style={{ marginTop: 12 }} /> : null}

      {error ? (
        <Card style={{ borderColor: COLORS.danger }}>
          <Text style={{ color: COLORS.danger, marginBottom: 10 }}>{error}</Text>
          <AppButton title={t('retry')} onPress={loadData} variant="obsidian" />
        </Card>
      ) : null}

      {categories.length > 0 ? (
        <View style={{ gap: SPACING.sm }}>
          <SectionHeader title={t('categories')} actionLabel={t('all')} onAction={() => router.push('/(tabs)/catalogue')} />
          {isWide ? (
            <View style={styles.catWrap}>
              {categories.slice(0, 6).map((cat, idx) => (
                <Pressable
                  key={cat.id}
                  onPress={() => router.push({ pathname: '/(tabs)/catalogue', params: { categorySlug: cat.slug } })}
                  style={[
                    styles.catPill,
                    isDark && { backgroundColor: palette.surfaceGlass, borderColor: palette.cardBorder },
                    idx === 0 && styles.catPillHighlight,
                  ]}
                >
                  <Text style={[styles.catPillText, isDark && { color: palette.text }, idx === 0 && { color: '#FFFFFF' }]}>
                    {pickLocalized(cat.name, cat.nameKn)}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catScroll}>
              {categories.slice(0, 6).map((cat, idx) => (
                <Pressable
                  key={cat.id}
                  onPress={() => router.push({ pathname: '/(tabs)/catalogue', params: { categorySlug: cat.slug } })}
                  style={[
                    styles.catPill,
                    isDark && { backgroundColor: palette.surfaceGlass, borderColor: palette.cardBorder },
                    idx === 0 && styles.catPillHighlight,
                  ]}
                >
                  <Text style={[styles.catPillText, isDark && { color: palette.text }, idx === 0 && { color: '#FFFFFF' }]}>
                    {pickLocalized(cat.name, cat.nameKn)}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          )}
        </View>
      ) : null}

      {featuredProducts.length > 0 ? (
        <View style={{ gap: SPACING.sm }}>
          <SectionHeader
            title="3D Studio Showcase"
            actionLabel={t('catalogue')}
            onAction={() => router.push('/(tabs)/catalogue')}
          />
          <Product3DStage
            products={featuredProducts}
            pickLocalized={pickLocalized}
            onExploreProduct={(prod) => router.push(`/product/${prod.id}`)}
          />
        </View>
      ) : null}

      {/* Editorial Progressive-Blur Showcase Cards (Image 2 right card style) */}
      <SectionHeader
        title={t('featuredProducts')}
        actionLabel={t('catalogue')}
        onAction={() => router.push('/(tabs)/catalogue')}
      />
      <View style={[styles.productGrid, isWide && styles.productGridWide]}>
        {featuredProducts.map((prod) => (
          <EditorialShowcaseCard
            key={prod.id}
            title={pickLocalized(prod.name, prod.nameKn)}
            subtitle={prod.description}
            imageUrl={resolveMediaUrl(prod.primaryImageUrl)}
            categorySlug={prod.category?.slug}
            productSlug={prod.slug}
            badgeLabel={pickLocalized(prod.category?.name, prod.category?.nameKn)}
            saved={isProductSaved(prod.id)}
            onToggleSave={() => toggleProductSaved(prod.id)}
            statLeft={(prod.materials || []).map((m) => m.code).join(' / ') || 'Custom'}
            statRight={prod.featured ? 'Featured' : 'Custom Fit'}
            actionLabel="Quote"
            actionIcon="add"
            onPress={() => router.push(`/product/${prod.id}`)}
            onActionPress={() => {
              router.push(
                user
                  ? { pathname: '/enquiry/new', params: { productId: prod.id, categoryId: prod.category?.id, title: `Custom ${prod.name}` } }
                  : '/login'
              );
            }}
            style={isWide ? { width: '48.8%' } : undefined}
          />
        ))}
      </View>

      {designs.length > 0 ? (
        <View style={{ gap: SPACING.sm }}>
          <SectionHeader
            title={t('completedProjects')}
            actionLabel={t('gallery')}
            onAction={() => router.push('/(tabs)/gallery')}
          />
          <View style={[styles.productGrid, isWide && styles.productGridWide]}>
            {designs.map((d) => (
              <EditorialShowcaseCard
                key={d.id}
                title={d.title}
                subtitle={d.description}
                imageUrl={d.coverImageUrl}
                categorySlug={d.category?.slug}
                badgeLabel={d.designStyle || 'Project'}
                saved={isDesignSaved(d.id)}
                onToggleSave={() => toggleDesignSaved(d.id)}
                statLeft={d.material?.code || 'MS / SS'}
                statRight={d.locationArea || 'Sira'}
                actionLabel="Inspect"
                actionIcon="arrow-forward"
                onPress={() => router.push(`/design/${d.id}`)}
                style={isWide ? { width: '48.8%' } : undefined}
              />
            ))}
          </View>
        </View>
      ) : null}

      <GlassMenuModal
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        title={user ? user.fullName : 'Navigate'}
        selectedValue="/(tabs)/home"
        items={[
          { label: t('home'), value: '/(tabs)/home', icon: 'home-outline' },
          { label: t('catalogue'), value: '/(tabs)/catalogue', icon: 'grid-outline' },
          { label: t('gallery'), value: '/(tabs)/gallery', icon: 'images-outline' },
          { label: t('orders'), value: '/(tabs)/orders', icon: 'clipboard-outline' },
          { label: t('profile'), value: '/(tabs)/profile', icon: 'person-outline' },
        ]}
        onSelect={(route) => router.push(route)}
      />
    </Screen>
  );
}

function KpiTile({ label, value, dark, onPress }) {
  return (
    <Card
      variant={dark ? 'obsidian' : 'glass'}
      wave={dark}
      onPress={onPress}
      style={styles.kpiTile}
    >
      <Text style={[styles.kpiValue, dark && { color: COLORS.gold }]}>{value ?? 0}</Text>
      <Text style={[styles.kpiLabel, dark && { color: COLORS.textMutedOnDark }]}>{label}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  heroWrapper: {
    marginBottom: 18,
  },
  heroBanner: {
    backgroundColor: COLORS.obsidian,
    borderRadius: 30,
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 42,
    overflow: 'hidden',
    ...SHADOWS.floating,
  },
  heroTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  heroGreeting: {
    color: COLORS.textMutedOnDark,
    fontSize: 13,
    fontWeight: '600',
  },
  heroSubMeta: {
    color: COLORS.gold,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  heroControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  glassMenuTrigger: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBody: {
    gap: 16,
  },
  heroBodyWide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 28,
  },
  heroHeadline: {
    color: '#FFFFFF',
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    letterSpacing: -0.7,
  },
  heroLead: {
    color: COLORS.textMutedOnDark,
    fontSize: 13,
    lineHeight: 20,
    maxWidth: 520,
  },
  heroStatGlass: {
    width: 280,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    borderRadius: 24,
    padding: 18,
    gap: 6,
  },
  heroStatKicker: {
    color: COLORS.gold,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  heroStatMain: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
  },
  heroStatSub: {
    color: COLORS.textMutedOnDark,
    fontSize: 12,
  },
  heroChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },
  floatingSearchOuter: {
    marginTop: -25,
    paddingHorizontal: 14,
  },
  floatingSearch: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: RADIUS.pill,
    paddingLeft: 18,
    paddingRight: 7,
    paddingVertical: 7,
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.floating,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    color: COLORS.text,
    fontSize: 14,
    paddingVertical: 6,
  },
  searchFilterBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.obsidian,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  kpiTile: {
    flex: 1,
    minWidth: '46%',
    gap: 4,
    paddingVertical: 16,
  },
  kpiValue: {
    color: COLORS.obsidian,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  kpiLabel: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  catScroll: {
    gap: 8,
    paddingVertical: 2,
    paddingHorizontal: 2,
  },
  catWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingVertical: 2,
  },
  catPill: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 16,
    paddingVertical: 10,
    ...SHADOWS.card,
  },
  catPillHighlight: {
    backgroundColor: COLORS.obsidian,
    borderColor: COLORS.obsidian,
  },
  catPillText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
  },
  productGrid: {
    gap: 14,
  },
  productGridWide: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  mutedText: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
});
