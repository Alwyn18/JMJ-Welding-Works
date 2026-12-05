import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { api, extractError, getRecentlyViewedProducts, resolveMediaUrl } from '../../src/api/client';
import { Product3DStage } from '../../src/components/Showcase3D';
import {
  Badge,
  EditorialShowcaseCard,
  EmptyState,
  GlassDialog,
  GlassDropdown,
  LanguagePill,
  PillInput,
  Screen,
  SectionHeader,
  SkeletonCatalogueGrid,
} from '../../src/components/UI';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { useSaved } from '../../src/context/SavedContext';
import { useAppTheme } from '../../src/context/ThemeContext';
import { COLORS, RADIUS } from '../../src/theme/theme';

const SORT_OPTIONS = [
  { label: 'Popular & Featured', value: 'featured', icon: 'flame-outline' },
  { label: 'Alphabetical (A → Z)', value: 'name_asc', icon: 'text-outline' },
  { label: 'Alphabetical (Z → A)', value: 'name_desc', icon: 'text-outline' },
  { label: 'Latest Added', value: 'newest', icon: 'time-outline' },
];

const FINISHING_FILTER_OPTIONS = [
  { label: 'All Finishings', value: '', icon: 'color-palette-outline' },
  { label: 'Primer Coating', value: 'primer', icon: 'brush-outline' },
  { label: 'Enamel Painting', value: 'enamel', icon: 'color-fill-outline' },
  { label: 'Powder Coating', value: 'powder', icon: 'sparkles-outline' },
  { label: 'Mirror / Polished SS', value: 'polish', icon: 'sunny-outline' },
  { label: 'Brushed / Matte SS', value: 'brushed', icon: 'layers-outline' },
];

export default function CatalogueScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { width } = useWindowDimensions();
  const isWide = Platform.OS === 'web' && width >= 820;
  const hasTopNav = Platform.OS === 'web' && width >= 980;
  const { user } = useAuth();
  const { t, pickLocalized } = useLanguage();
  const { isProductSaved, toggleProductSaved } = useSaved();
  const { isDark, palette } = useAppTheme();

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [recentProducts, setRecentProducts] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(params.categorySlug || '');
  const [materialCode, setMaterialCode] = useState('');
  const [finishingFilter, setFinishingFilter] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [onlyPopular, setOnlyPopular] = useState(false);
  const [search, setSearch] = useState(params.search ? String(params.search) : '');
  const [onlySaved, setOnlySaved] = useState(false);
  const [show3DStage, setShow3DStage] = useState(true);
  const [compareOpen, setCompareOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (params.categorySlug !== undefined) {
      setSelectedCategory(String(params.categorySlug || ''));
    }
  }, [params.categorySlug]);

  useEffect(() => {
    if (params.search !== undefined) {
      setSearch(String(params.search || ''));
    }
  }, [params.search]);

  const loadCatalogue = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const query = new URLSearchParams();
      if (selectedCategory) query.set('categorySlug', selectedCategory);
      if (materialCode) query.set('materialCode', materialCode);
      if (search.trim()) query.set('search', search.trim());
      if (sortBy) query.set('sortBy', sortBy);
      query.set('size', '150');

      const [catRes, prodRes, recent] = await Promise.all([
        api.get('/api/categories'),
        api.get(`/api/products?${query.toString()}`),
        getRecentlyViewedProducts(),
      ]);
      setCategories(catRes.data.data || []);
      setProducts(prodRes.data.data?.items || []);
      setRecentProducts(recent);
    } catch (err) {
      setError(extractError(err, 'Failed to load products'));
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, materialCode, search, sortBy]);

  useFocusEffect(
    useCallback(() => {
      loadCatalogue();
    }, [loadCatalogue])
  );

  const materialOptions = [
    { label: `${t('all')} Metals`, value: '', icon: 'color-filter-outline' },
    { label: 'Mild Steel (MS)', value: 'MS', icon: 'shield-outline' },
    { label: 'Stainless Steel (SS 202)', value: 'SS_202', icon: 'layers-outline' },
    { label: 'Stainless Steel (SS 304)', value: 'SS_304', icon: 'sparkles-outline' },
    { label: 'Marine Grade (SS 316)', value: 'SS_316', icon: 'water-outline' },
  ];

  const savedList = useMemo(() => products.filter((p) => isProductSaved(p.id)), [products, isProductSaved]);

  const visibleProducts = useMemo(() => {
    return products.filter((prod) => {
      if (onlySaved && !isProductSaved(prod.id)) return false;
      if (onlyPopular && !prod.featured) return false;
      if (finishingFilter) {
        const joinedFin = (prod.finishingOptions || []).join(' ').toLowerCase();
        if (!joinedFin.includes(finishingFilter)) return false;
      }
      return true;
    });
  }, [products, onlySaved, onlyPopular, finishingFilter, isProductSaved]);

  const stageProducts = visibleProducts;

  return (
    <Screen ambientGlow showFooter>
      <View style={styles.header}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.kicker}>Custom Metalwork · {visibleProducts.length} 3D Models</Text>
          <Text style={[styles.title, { color: palette.text }]}>{t('catalogue')}</Text>
        </View>
        <View style={styles.headerRight}>
          <Pressable
            onPress={() => setShow3DStage((prev) => !prev)}
            style={({ pressed }) => [
              styles.savedFilterPill,
              show3DStage && styles.savedFilterPillActive,
              pressed && { opacity: 0.85 },
            ]}
          >
            <Ionicons name="cube-outline" size={14} color={show3DStage ? '#FFFFFF' : COLORS.text} />
            <Text style={[styles.savedFilterText, show3DStage && styles.savedFilterTextActive]}>3D</Text>
          </Pressable>
          <Pressable
            onPress={() => setOnlyPopular((prev) => !prev)}
            style={({ pressed }) => [
              styles.savedFilterPill,
              onlyPopular && styles.savedFilterPillActive,
              pressed && { opacity: 0.85 },
            ]}
          >
            <Ionicons name={onlyPopular ? 'flame' : 'flame-outline'} size={14} color={onlyPopular ? '#FFFFFF' : COLORS.text} />
            <Text style={[styles.savedFilterText, onlyPopular && styles.savedFilterTextActive]}>Popular</Text>
          </Pressable>
          <Pressable
            onPress={() => setOnlySaved((prev) => !prev)}
            style={({ pressed }) => [
              styles.savedFilterPill,
              onlySaved && styles.savedFilterPillActive,
              pressed && { opacity: 0.85 },
            ]}
          >
            <Ionicons
              name={onlySaved ? 'bookmark' : 'bookmark-outline'}
              size={14}
              color={onlySaved ? '#FFFFFF' : COLORS.text}
            />
            <Text style={[styles.savedFilterText, onlySaved && styles.savedFilterTextActive]}>Saved</Text>
          </Pressable>
          {savedList.length >= 2 ? (
            <Pressable
              onPress={() => setCompareOpen(true)}
              style={({ pressed }) => [styles.savedFilterPill, pressed && { opacity: 0.85 }]}
            >
              <Ionicons name="git-compare-outline" size={14} color={COLORS.bronze} />
              <Text style={styles.savedFilterText}>Compare</Text>
            </Pressable>
          ) : null}
          {!hasTopNav ? <LanguagePill /> : null}
        </View>
      </View>

      <PillInput
        icon="search-outline"
        value={search}
        onChangeText={setSearch}
        placeholder="Search by product name or material (e.g. SS 304, Gate)..."
        rightPillLabel={search ? 'Clear' : undefined}
        onRightPillPress={() => setSearch('')}
      />

      {categories.length > 0 ? (
        isWide ? (
          <View style={styles.catWrap}>
            <Pressable
              onPress={() => setSelectedCategory('')}
              style={[
                styles.catChip,
                isDark && { backgroundColor: palette.surfaceGlass, borderColor: palette.cardBorder },
                !selectedCategory && styles.catChipActive,
              ]}
            >
              <Text style={[styles.catChipText, isDark && { color: palette.text }, !selectedCategory && styles.catChipTextActive]}>
                All Categories
              </Text>
            </Pressable>
            {categories.slice(0, 6).map((cat) => {
              const active = selectedCategory === cat.slug;
              return (
                <Pressable
                  key={cat.id}
                  onPress={() => setSelectedCategory(active ? '' : cat.slug)}
                  style={[
                    styles.catChip,
                    isDark && { backgroundColor: palette.surfaceGlass, borderColor: palette.cardBorder },
                    active && styles.catChipActive,
                  ]}
                >
                  <Text style={[styles.catChipText, isDark && { color: palette.text }, active && styles.catChipTextActive]}>
                    {pickLocalized(cat.name, cat.nameKn)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catPillsRow}>
            <Pressable
              onPress={() => setSelectedCategory('')}
              style={[
                styles.catChip,
                isDark && { backgroundColor: palette.surfaceGlass, borderColor: palette.cardBorder },
                !selectedCategory && styles.catChipActive,
              ]}
            >
              <Text style={[styles.catChipText, isDark && { color: palette.text }, !selectedCategory && styles.catChipTextActive]}>
                All Categories
              </Text>
            </Pressable>
            {categories.slice(0, 6).map((cat) => {
              const active = selectedCategory === cat.slug;
              return (
                <Pressable
                  key={cat.id}
                  onPress={() => setSelectedCategory(active ? '' : cat.slug)}
                  style={[
                    styles.catChip,
                    isDark && { backgroundColor: palette.surfaceGlass, borderColor: palette.cardBorder },
                    active && styles.catChipActive,
                  ]}
                >
                  <Text style={[styles.catChipText, isDark && { color: palette.text }, active && styles.catChipTextActive]}>
                    {pickLocalized(cat.name, cat.nameKn)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )
      ) : null}

      {/* Unified Metal, Finishing & Sort Filter Row (single Category strip above) */}
      <View style={styles.dropdownRow}>
        <GlassDropdown
          icon="shield-outline"
          placeholder="Material"
          value={materialCode}
          options={materialOptions}
          onChange={setMaterialCode}
          style={{ flex: 1, minWidth: isWide ? 180 : 140 }}
        />
        <GlassDropdown
          icon="color-palette-outline"
          placeholder="Finishing"
          value={finishingFilter}
          options={FINISHING_FILTER_OPTIONS}
          onChange={setFinishingFilter}
          style={{ flex: 1, minWidth: isWide ? 180 : 140 }}
        />
        <GlassDropdown
          icon="swap-vertical-outline"
          placeholder="Sort By"
          value={sortBy}
          options={SORT_OPTIONS}
          onChange={setSortBy}
          style={{ flex: 1, minWidth: isWide ? 180 : 140 }}
        />
      </View>

      {show3DStage && !loading && stageProducts.length > 0 ? (
        <Product3DStage
          products={stageProducts}
          pickLocalized={pickLocalized}
          onExploreProduct={(prod) => router.push(`/product/${prod.id}`)}
        />
      ) : null}

      {recentProducts.length > 0 && !selectedCategory && !search ? (
        <View style={{ gap: 8 }}>
          <SectionHeader title="Recently Viewed" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.recentScroll}>
            {recentProducts.map((rp) => (
              <Pressable key={rp.id} onPress={() => router.push(`/product/${rp.id}`)} style={styles.recentPill}>
                <Ionicons name="cube-outline" size={14} color={COLORS.bronze} />
                <Text style={styles.recentPillText} numberOfLines={1}>
                  {pickLocalized(rp.name, rp.nameKn)}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}

      {loading ? <SkeletonCatalogueGrid count={isWide ? 4 : 2} isWide={isWide} /> : null}
      {error ? <Text style={{ color: COLORS.danger }}>{error}</Text> : null}

      {!loading && visibleProducts.length === 0 ? (
        <EmptyState message={onlySaved ? 'No saved products yet.' : t('noData')} />
      ) : (
        <View style={[styles.grid, isWide && styles.gridWide]}>
          {visibleProducts.map((prod) => (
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
              statRight={prod.featured ? 'Featured • 3D Model' : 'Interactive 3D'}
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
      )}

      <GlassDialog
        visible={compareOpen}
        onClose={() => setCompareOpen(false)}
        title="Compare Saved Designs"
        subtitle="Side-by-side fabrication comparison of your top 2 saved items"
        cancelLabel="Close"
      >
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {savedList.slice(0, 2).map((item) => (
            <View
              key={item.id}
              style={{
                flex: 1,
                backgroundColor: 'rgba(255,255,255,0.08)',
                borderRadius: 16,
                padding: 12,
                gap: 6,
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.14)',
              }}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 14 }} numberOfLines={2}>
                {pickLocalized(item.name, item.nameKn)}
              </Text>
              <Badge label={item.category?.name || 'Custom'} dark />
              <Text style={{ color: 'rgba(255,255,255,0.72)', fontSize: 11 }}>
                Metals: {(item.materials || []).map((m) => m.code).join(', ') || 'MS / SS'}
              </Text>
              <Text style={{ color: 'rgba(255,255,255,0.72)', fontSize: 11 }} numberOfLines={2}>
                Finish: {(item.finishingOptions || []).join(', ') || 'Powder / Enamel'}
              </Text>
              <Text style={{ color: '#DFB06E', fontSize: 11, fontWeight: '700' }}>
                {item.dimensionGuidance || 'Custom Built'}
              </Text>
              <Pressable
                onPress={() => {
                  setCompareOpen(false);
                  router.push(`/product/${item.id}`);
                }}
                style={{
                  marginTop: 4,
                  backgroundColor: '#FFFFFF',
                  borderRadius: 999,
                  paddingVertical: 7,
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: COLORS.obsidian, fontSize: 11, fontWeight: '800' }}>Open 3D Spec</Text>
              </Pressable>
            </View>
          ))}
        </View>
      </GlassDialog>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: 10,
  },
  headerRight: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  savedFilterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.78)',
    borderWidth: 1,
    borderColor: 'rgba(22, 24, 28, 0.08)',
  },
  savedFilterPillActive: {
    backgroundColor: COLORS.obsidian,
    borderColor: COLORS.obsidian,
  },
  savedFilterText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '700',
  },
  savedFilterTextActive: {
    color: '#FFFFFF',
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
  dropdownRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  catPillsRow: {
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
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.78)',
    borderWidth: 1,
    borderColor: 'rgba(22, 24, 28, 0.08)',
  },
  catChipActive: {
    backgroundColor: COLORS.obsidian,
    borderColor: COLORS.obsidian,
  },
  catChipText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '700',
  },
  catChipTextActive: {
    color: '#FFFFFF',
  },
  recentScroll: {
    gap: 8,
  },
  recentPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.84)',
    borderWidth: 1,
    borderColor: 'rgba(22,24,28,0.08)',
    maxWidth: 210,
  },
  recentPillText: {
    color: COLORS.obsidian,
    fontSize: 12,
    fontWeight: '700',
  },
  grid: {
    gap: 14,
  },
  gridWide: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
});
