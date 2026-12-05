import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import { api, extractError, resolveMediaUrl } from '../../src/api/client';
import {
  AppInput,
  Card,
  GlassDropdown,
  Screen,
  SectionHeader,
  SplitPillButton,
  StatusBadge,
} from '../../src/components/UI';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { COLORS, SPACING } from '../../src/theme/theme';

export default function EnquiryDetailScreen() {
  const { id } = useLocalSearchParams();
  const { t } = useLanguage();

  const [enquiry, setEnquiry] = useState(null);
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setError('');
    try {
      const [enqRes, qtRes] = await Promise.all([
        api.get(`/api/enquiries/${id}`),
        api.get(`/api/quotations/enquiry/${id}`),
      ]);
      setEnquiry(enqRes.data.data);
      setQuotations(qtRes.data.data || []);
    } catch (err) {
      setError(extractError(err, 'Failed to load enquiry'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  if (loading) {
    return <Screen><ActivityIndicator color={COLORS.bronze} size="large" /></Screen>;
  }

  if (error || !enquiry) {
    return <Screen><Card><Text style={{ color: COLORS.danger }}>{error || 'Enquiry not found'}</Text></Card></Screen>;
  }

  return (
    <Screen ambientGlow maxWidth={820}>
      <Card variant="obsidian" wave style={{ gap: 8 }}>
        <View style={styles.rowBetween}>
          <Text style={styles.codeOnDark}>{enquiry.enquiryNumber}</Text>
          <StatusBadge status={enquiry.status} />
        </View>
        <Text style={styles.titleOnDark}>{enquiry.title}</Text>
        <Text style={styles.metaOnDark}>
          Quantity: {enquiry.quantity} {enquiry.materialCode ? `• Material: ${enquiry.materialCode}` : ''}
        </Text>
        {enquiry.finishingPreference ? <Text style={styles.metaOnDark}>Finishing: {enquiry.finishingPreference}</Text> : null}
        {enquiry.dimensions && Object.keys(enquiry.dimensions).length > 0 ? (
          <Text style={styles.metaOnDark}>
            Dimensions:{' '}
            {[
              enquiry.dimensions.length ? `L ${enquiry.dimensions.length}` : null,
              enquiry.dimensions.width ? `W ${enquiry.dimensions.width}` : null,
              enquiry.dimensions.height ? `H ${enquiry.dimensions.height}` : null,
              enquiry.dimensions.thickness ? `T ${enquiry.dimensions.thickness}mm` : null,
            ]
              .filter(Boolean)
              .join(' × ')}{' '}
            ({enquiry.dimensions.unit || 'ft'})
          </Text>
        ) : null}
        {enquiry.siteAddressText ? <Text style={styles.metaOnDark}>Site: {enquiry.siteAddressText}</Text> : null}
        {enquiry.customerNotes ? <Text style={styles.bodyOnDark}>{enquiry.customerNotes}</Text> : null}
        {(enquiry.attachments || []).length > 0 ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
            {enquiry.attachments.map((att) => (
              <Image
                key={att.id}
                source={{ uri: resolveMediaUrl(att.fileUrl) }}
                style={{ width: 92, height: 92, borderRadius: 12, backgroundColor: '#111' }}
                resizeMode="cover"
              />
            ))}
          </View>
        ) : null}
      </Card>

      <SectionHeader title={t('quotations')} />
      {quotations.length === 0 ? (
        <Card variant="glass"><Text style={styles.meta}>{t('noData')}</Text></Card>
      ) : (
        quotations.map((q) => (
          <Card key={q.id} variant="glass" onPress={() => router.push(`/quotation/${q.id}`)} style={{ gap: 6 }}>
            <View style={styles.rowBetween}>
              <Text style={styles.code}>{q.quotationNumber} (v{q.versionNumber})</Text>
              <StatusBadge status={q.status} />
            </View>
            <Text style={styles.amount}>₹ {Number(q.totalAmount).toLocaleString('en-IN')}</Text>
            <Text style={styles.meta}>Basis: {q.pricingBasis}</Text>
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  codeOnDark: {
    color: COLORS.gold,
    fontSize: 13,
    fontWeight: '800',
  },
  titleOnDark: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
  },
  metaOnDark: {
    color: COLORS.textMutedOnDark,
    fontSize: 13,
  },
  bodyOnDark: {
    color: '#E5E7EB',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
  },
  code: {
    color: COLORS.bronze,
    fontSize: 13,
    fontWeight: '800',
  },
  meta: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
  sectionLabel: {
    color: COLORS.bronze,
    fontSize: 13,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  amount: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '800',
  },
});
