import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { api, extractError } from '../../src/api/client';
import {
  Badge,
  Card,
  EditorialShowcaseCard,
  EmptyState,
  GlassDropdown,
  LanguagePill,
  Screen,
  SkeletonCatalogueGrid,
  SlidingSegmentedTabs,
} from '../../src/components/UI';
import { useLanguage } from '../../src/context/LanguageContext';
import { useSaved } from '../../src/context/SavedContext';
import { useAppTheme } from '../../src/context/ThemeContext';
import { COLORS, RADIUS, SHADOWS } from '../../src/theme/theme';

export default function GalleryScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = Platform.OS === 'web' && width >= 820;
  const hasTopNav = Platform.OS === 'web' && width >= 980;
  const { t, pickLocalized } = useLanguage();
  const { isDesignSaved, toggleDesignSaved } = useSaved();
  const { palette } = useAppTheme();

  const [tab, setTab] = useState('designs');
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'completed'
  const [designs, setDesigns] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [desRes, matRes] = await Promise.all([
        api.get(`/api/designs?size=40${filterMode === 'completed' ? '&completedOnly=true' : ''}`),
        api.get('/api/materials'),
      ]);
      setDesigns(desRes.data.data?.items || []);
      setMaterials(matRes.data.data || []);
    } catch (err) {
      setError(extractError(err, 'Failed to load gallery'));
    } finally {
      setLoading(false);
    }
  }, [filterMode]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  return (
    <Screen ambientGlow showFooter>
      <View style={styles.header}>
        <View>
          <Text style={styles.kicker}>Showcase & Specs</Text>
          <Text style={[styles.title, { color: palette.text }]}>{t('gallery')}</Text>
        </View>
        {!hasTopNav ? <LanguagePill /> : null}
      </View>

      <SlidingSegmentedTabs
        value={tab}
        onChange={setTab}
        options={[
          { key: 'designs', label: t('designGallery') },
          { key: 'materials', label: t('materialsGuide') },
        ]}
      />

      {tab === 'designs' ? (
        <GlassDropdown
          icon="funnel-outline"
          value={filterMode}
          options={[
            { label: 'All Designs & Inspiration', value: 'all', icon: 'images-outline' },
            { label: 'Completed Customer Projects', value: 'completed', icon: 'checkmark-circle-outline' },
            { label: 'Saved Designs', value: 'saved', icon: 'bookmark-outline' },
          ]}
          onChange={setFilterMode}
          style={{ maxWidth: 320 }}
        />
      ) : null}

      {loading ? <SkeletonCatalogueGrid count={isWide ? 4 : 2} isWide={isWide} /> : null}
      {error ? <Text style={{ color: COLORS.danger }}>{error}</Text> : null}

      {!loading && tab === 'designs' ? (
        (filterMode === 'saved' ? designs.filter((d) => isDesignSaved(d.id)) : designs).length === 0 ? (
          <EmptyState message={filterMode === 'saved' ? 'No saved designs yet.' : t('noData')} />
        ) : (
          <View style={[styles.grid, isWide && styles.gridWide]}>
            {(filterMode === 'saved' ? designs.filter((d) => isDesignSaved(d.id)) : designs).map((d) => (
              <EditorialShowcaseCard
                key={d.id}
                title={d.title}
                subtitle={d.description}
                imageUrl={d.coverImageUrl}
                categorySlug={d.category?.slug}
                badgeLabel={d.designStyle || pickLocalized(d.category?.name, d.category?.nameKn)}
                saved={isDesignSaved(d.id)}
                onToggleSave={() => toggleDesignSaved(d.id)}
                verified={d.completedProject}
                statLeft={d.material?.code || 'MS / SS'}
                statRight={d.approximateSize || d.locationArea || 'Custom'}
                actionLabel="Inspect"
                actionIcon="arrow-forward"
                onPress={() => router.push(`/design/${d.id}`)}
                style={isWide ? { width: '48.8%' } : undefined}
              />
            ))}
          </View>
        )
      ) : null}

      {!loading && tab === 'materials' ? (
        <View style={[styles.grid, isWide && styles.gridWide]}>
          {materials.map((m, idx) => {
            const isDark = idx === 1;
            return (
              <Card
                key={m.id}
                variant={isDark ? 'obsidian' : 'glass'}
                wave={isDark}
                style={[styles.cardItem, isWide && { width: '48.8%' }]}
              >
                <View style={styles.rowBetween}>
                  <Text style={[styles.cardTitle, { color: isDark ? '#FFFFFF' : palette.text }]}>{m.name}</Text>
                  <Badge label={m.code} tone="info" dark={isDark} />
                </View>
                {m.grade ? (
                  <Text style={[styles.grade, isDark && { color: COLORS.gold }]}>Grade: {m.grade}</Text>
                ) : null}
                {m.description ? (
                  <Text style={[styles.desc, isDark && { color: COLORS.textMutedOnDark }]}>{m.description}</Text>
                ) : null}
                {m.typicalApplications ? (
                  <Text style={[styles.meta, isDark && { color: COLORS.textMutedOnDark }]}>
                    Applications: {m.typicalApplications}
                  </Text>
                ) : null}
                {m.corrosionNotes ? (
                  <Text style={[styles.meta, isDark && { color: COLORS.textMutedOnDark }]}>
                    Care & Rust Resistance: {m.corrosionNotes}
                  </Text>
                ) : null}
                <View style={styles.chipRow}>
                  {(m.finishingOptions || []).map((opt) => (
                    <Badge key={opt} label={opt} dark={isDark} />
                  ))}
                </View>
              </Card>
            );
          })}
        </View>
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
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 4,
    gap: 4,
    ...SHADOWS.card,
  },
  segment: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
  },
  segmentActive: {
    backgroundColor: COLORS.obsidian,
  },
  segmentText: {
    color: COLORS.textMuted,
    fontWeight: '700',
    fontSize: 13,
  },
  segmentTextActive: {
    color: '#FFFFFF',
  },
  grid: {
    gap: 14,
  },
  gridWide: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  cardItem: {
    gap: 8,
    borderRadius: 28,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
    flex: 1,
  },
  grade: {
    color: COLORS.bronze,
    fontSize: 13,
    fontWeight: '700',
  },
  desc: {
    color: COLORS.textMuted,
    fontSize: 13,
    lineHeight: 19,
  },
  meta: {
    color: COLORS.textSubtle,
    fontSize: 12,
    lineHeight: 17,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
});
