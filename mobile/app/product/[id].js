import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { api, extractError, recordRecentlyViewedProduct, resolveMediaUrl } from '../../src/api/client';
import { FabricationIllustration } from '../../src/components/Artwork';
import { ReferenceImagePicker } from '../../src/components/ReferenceImagePicker';
import { Product3DConfigurator } from '../../src/components/Showcase3D';
import { AppButton, AppInput, Badge, Card, Screen, SlidingSegmentedTabs, SmokedGlassDetailCard } from '../../src/components/UI';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { useSaved } from '../../src/context/SavedContext';
import { useAppTheme } from '../../src/context/ThemeContext';
import { COLORS, RADIUS, SPACING } from '../../src/theme/theme';

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const { t, pickLocalized } = useLanguage();
  const { isProductSaved, toggleProductSaved } = useSaved();
  const { palette } = useAppTheme();

  const [product, setProduct] = useState(null);
  const [viewMode, setViewMode] = useState('3d');
  const [config, setConfig] = useState({
    materialCode: 'MS',
    colourLabel: 'Matte Black',
    finishingLabel: 'Powder Coating',
    combinedFinishing: 'Powder Coating • Matte Black',
    dimMode: 'width_height',
    lengthFt: 0,
    widthFt: 12,
    heightFt: 6,
    thicknessMm: 2.0,
    quantity: 1,
    variation: '',
  });
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [refImage, setRefImage] = useState({ fileUrl: '', publicId: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/api/products/${id}`)
      .then((res) => {
        const prod = res.data.data;
        setProduct(prod);
        recordRecentlyViewedProduct(prod);
      })
      .catch((err) => setError(extractError(err, 'Failed to load product')))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <Screen>
        <ActivityIndicator color={COLORS.bronze} size="large" />
      </Screen>
    );
  }

  if (error || !product) {
    return (
      <Screen>
        <Card><Text style={{ color: COLORS.danger }}>{error || 'Product not found'}</Text></Card>
      </Screen>
    );
  }

  const goQuote = () => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    const summaryParts = [];
    if (config.variation) summaryParts.push(`Variation: ${config.variation}`);
    if (config.colourLabel) summaryParts.push(`Colour: ${config.colourLabel}`);
    if (config.thicknessMm) summaryParts.push(`Thickness: ${config.thicknessMm}mm`);
    if (specialInstructions.trim()) summaryParts.push(`Instructions: ${specialInstructions.trim()}`);

    router.push({
      pathname: '/enquiry/new',
      params: {
        productId: product.id,
        categoryId: product.category?.id,
        title: `Custom ${product.name}`,
        materialCode: config.materialCode,
        length: config.lengthFt ? String(config.lengthFt) : '',
        width: config.dimMode === 'length_height' ? '' : String(config.widthFt || ''),
        height: String(config.heightFt || ''),
        thickness: String(config.thicknessMm || ''),
        quantity: String(config.quantity || 1),
        finishing: config.combinedFinishing || config.finishingLabel,
        notes: summaryParts.join(' | '),
        refImageUrl: refImage.fileUrl || '',
        refPublicId: refImage.publicId || '',
      },
    });
  };

  const dimLabel =
    config.dimMode === 'length_height'
      ? `${config.lengthFt}×${config.heightFt} ft`
      : config.dimMode === 'l_w_h' || config.dimMode === 'shed_l_w_h'
      ? `${config.lengthFt}×${config.widthFt}×${config.heightFt} ft`
      : `${config.widthFt}×${config.heightFt} ft`;

  const pills = [
    config.materialCode,
    dimLabel,
    `${config.thicknessMm}mm • Qty ${config.quantity}`,
  ];

  return (
    <Screen ambientGlow showFooter maxWidth={780}>
      <SlidingSegmentedTabs
        value={viewMode}
        onChange={setViewMode}
        options={[
          { key: '3d', label: 'Interactive 3D Configurator' },
          { key: 'photo', label: 'Photo & Spec Card' },
        ]}
      />

      {viewMode === '3d' ? (
        <Card variant="glass" style={{ gap: 14, padding: 14 }}>
          <Product3DConfigurator product={product} onConfigChange={setConfig} />

          <ReferenceImagePicker
            imageUrl={refImage.fileUrl}
            publicId={refImage.publicId}
            authenticated={isAuthenticated}
            onUploaded={(info) => setRefImage({ fileUrl: info.fileUrl, publicId: info.publicId })}
            onClear={() => setRefImage({ fileUrl: '', publicId: '' })}
            onRequireLogin={() => router.push('/login')}
          />

          <AppInput
            label="Special Instructions (Optional)"
            value={specialInstructions}
            onChangeText={setSpecialInstructions}
            placeholder="Lock style, grill spacing, installation site notes..."
            multiline
          />
        </Card>
      ) : null}

      {viewMode === 'photo' ? (
        <View style={styles.backdropFrame}>
          {product.primaryImageUrl ? (
            <Image source={{ uri: resolveMediaUrl(product.primaryImageUrl) }} style={styles.backdropImg} resizeMode="cover" />
          ) : (
            <FabricationIllustration categorySlug={product.category?.slug} productSlug={product.slug} dark height={220} />
          )}
        </View>
      ) : null}

      <SmokedGlassDetailCard
        icon="shield-checkmark-outline"
        kicker={pickLocalized(product.category?.name, product.category?.nameKn)}
        meta={product.featured ? 'Featured 3D Spec' : '3D Custom Built'}
        title={pickLocalized(product.name, product.nameKn)}
        pills={pills}
        footerPrimary={`${config.materialCode} • ${config.combinedFinishing}`}
        footerSecondary="Price quoted after workshop specification review — No estimated fake pricing"
        saved={isProductSaved(product.id)}
        onToggleSave={() => toggleProductSaved(product.id)}
        ctaLabel={t('requestQuote')}
        onCtaPress={goQuote}
      />

      <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
        <AppButton
          title="Share Spec on WhatsApp"
          icon="logo-whatsapp"
          variant="obsidian"
          onPress={() => {
            const msgLines = [
              `*JMJ Welding Works — Custom Fabrication Spec*`,
              `Product: ${product.name}`,
              config.variation ? `Design Variation: ${config.variation}` : null,
              `Material: ${config.materialCode}`,
              `Finishing: ${config.combinedFinishing}`,
              `Dimensions: ${dimLabel} (${config.thicknessMm}mm gauge)`,
              `Quantity: ${config.quantity}`,
              specialInstructions.trim() ? `Notes: ${specialInstructions.trim()}` : null,
            ].filter(Boolean);
            Linking.openURL(`https://wa.me/?text=${encodeURIComponent(msgLines.join('\n'))}`);
          }}
        />
      </View>

      {product.description ? (
        <Card variant="glass" style={{ gap: SPACING.xs }}>
          <Text style={styles.sectionLabel}>Fabrication Overview</Text>
          <Text style={[styles.body, { color: palette.textMuted }]}>{product.description}</Text>
        </Card>
      ) : null}

      {(product.materials || []).length > 0 ? (
        <Card variant="glass" style={{ gap: 8 }}>
          <Text style={styles.sectionLabel}>{t('supportedMaterials')}</Text>
          <View style={styles.chipRow}>
            {product.materials.map((m) => (
              <Badge key={m.id} label={`${m.name} (${m.code})`} tone="info" />
            ))}
          </View>
        </Card>
      ) : null}

      {(product.finishingOptions || []).length > 0 ? (
        <Card variant="glass" style={{ gap: 8 }}>
          <Text style={styles.sectionLabel}>{t('finishingOptions')}</Text>
          <View style={styles.chipRow}>
            {product.finishingOptions.map((opt) => (
              <Badge key={opt} label={opt} />
            ))}
          </View>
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
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  modeRow: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.72)',
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.borderGlass,
    padding: 4,
  },
  modePill: {
    flex: 1,
    borderRadius: RADIUS.pill,
    paddingVertical: 9,
    alignItems: 'center',
  },
  modePillActive: {
    backgroundColor: COLORS.obsidian,
  },
  modePillText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  modePillTextActive: {
    color: '#FFFFFF',
  },
});
