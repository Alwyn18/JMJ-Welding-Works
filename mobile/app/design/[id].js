import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import { api, extractError } from '../../src/api/client';
import { FabricationIllustration } from '../../src/components/Artwork';
import { Card, Screen, SmokedGlassDetailCard } from '../../src/components/UI';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { useSaved } from '../../src/context/SavedContext';
import { COLORS, RADIUS, SPACING } from '../../src/theme/theme';

export default function DesignDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const { t, pickLocalized } = useLanguage();
  const { isDesignSaved, toggleDesignSaved } = useSaved();

  const [design, setDesign] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/api/designs/${id}`)
      .then((res) => setDesign(res.data.data))
      .catch((err) => setError(extractError(err, 'Failed to load design')))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <Screen>
        <ActivityIndicator color={COLORS.bronze} size="large" />
      </Screen>
    );
  }

  if (error || !design) {
    return (
      <Screen>
        <Card><Text style={{ color: COLORS.danger }}>{error || 'Design not found'}</Text></Card>
      </Screen>
    );
  }

  const goSimilar = () => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    router.push({
      pathname: '/enquiry/new',
      params: {
        referenceDesignId: design.id,
        categoryId: design.category?.id,
        materialCode: design.material?.code || '',
        title: `Similar to: ${design.title}`,
      },
    });
  };

  const pills = [
    design.designStyle,
    design.material?.code,
    design.completedProject ? 'Completed Project' : 'Design Concept',
  ].filter(Boolean);

  return (
    <Screen ambientGlow maxWidth={780}>
      <View style={styles.showcaseWrap}>
        <View style={styles.backdropFrame}>
          {design.coverImageUrl ? (
            <Image source={{ uri: design.coverImageUrl }} style={styles.backdropImg} resizeMode="cover" />
          ) : (
            <FabricationIllustration categorySlug={design.category?.slug} dark height={240} />
          )}
        </View>

        <View style={styles.smokedOverlay}>
          <SmokedGlassDetailCard
            icon="sparkles-outline"
            kicker={pickLocalized(design.category?.name, design.category?.nameKn)}
            meta={design.locationArea || 'Sira, Karnataka'}
            title={design.title}
            pills={pills}
            footerPrimary={design.approximateSize || 'Custom Size'}
            footerSecondary={design.locationArea || 'J M J Welding Works'}
            saved={isDesignSaved(design.id)}
            onToggleSave={() => toggleDesignSaved(design.id)}
            ctaLabel={t('requestSimilar')}
            onCtaPress={goSimilar}
          />
        </View>
      </View>

      {design.description ? (
        <Card variant="glass" style={{ gap: SPACING.xs }}>
          <Text style={styles.sectionLabel}>Project Notes</Text>
          <Text style={styles.body}>{design.description}</Text>
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  showcaseWrap: {
    gap: 12,
  },
  backdropFrame: {
    height: 220,
    borderRadius: RADIUS.xl,
    overflow: 'hidden',
    backgroundColor: COLORS.obsidian,
  },
  backdropImg: {
    width: '100%',
    height: '100%',
  },
  smokedOverlay: {
    paddingHorizontal: 0,
  },
  sectionLabel: {
    color: COLORS.bronze,
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  body: {
    color: COLORS.textMuted,
    fontSize: 14,
    lineHeight: 21,
  },
});
