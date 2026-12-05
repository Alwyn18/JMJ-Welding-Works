import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { api, extractError } from '../../src/api/client';
import {
  AppInput,
  Card,
  EmptyState,
  GlassDropdown,
  Screen,
  SectionHeader,
  SplitPillButton,
  StatusBadge,
} from '../../src/components/UI';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { COLORS, SPACING } from '../../src/theme/theme';

export default function OwnerEnquiryDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { isOwner } = useAuth();
  const { t } = useLanguage();

  const [enquiry, setEnquiry] = useState(null);
  const [quotations, setQuotations] = useState([]);
  const [ownerNotes, setOwnerNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    if (!isOwner) {
      setLoading(false);
      return;
    }
    setError('');
    try {
      const [enqRes, qtRes] = await Promise.all([
        api.get(`/api/enquiries/${id}`),
        api.get(`/api/quotations/enquiry/${id}`),
      ]);
      setEnquiry(enqRes.data.data);
      setOwnerNotes(enqRes.data.data?.internalOwnerNotes || '');
      setQuotations(qtRes.data.data || []);
    } catch (err) {
      setError(extractError(err, 'Failed to load enquiry'));
    } finally {
      setLoading(false);
    }
  }, [id, isOwner]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  if (!isOwner) {
    return (
      <Screen ambientGlow>
        <EmptyState message="Owner permissions required to view customer enquiries and pricing." />
      </Screen>
    );
  }

  const handleStatusUpdate = async (status) => {
    try {
      await api.patch(`/api/enquiries/${id}/status`, { status, internalOwnerNotes: ownerNotes });
      await loadData();
    } catch (err) {
      setError(extractError(err, 'Failed to update enquiry'));
    }
  };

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
          Customer: {enquiry.customerName} ({enquiry.customerMobile})
        </Text>
        <Text style={styles.metaOnDark}>
          Quantity: {enquiry.quantity} {enquiry.materialCode ? `• Material: ${enquiry.materialCode}` : ''}
        </Text>
        {enquiry.finishingPreference ? <Text style={styles.metaOnDark}>Finishing: {enquiry.finishingPreference}</Text> : null}
        {enquiry.siteAddressText ? <Text style={styles.metaOnDark}>Site: {enquiry.siteAddressText}</Text> : null}
        {enquiry.customerNotes ? <Text style={styles.bodyOnDark}>{enquiry.customerNotes}</Text> : null}
      </Card>

      <Card variant="glass" style={{ gap: SPACING.sm }}>
        <Text style={styles.sectionLabel}>Owner Actions</Text>
        <AppInput
          label="Internal Owner Notes"
          value={ownerNotes}
          onChangeText={setOwnerNotes}
          multiline
          placeholder="Site measurement notes or material estimate..."
        />
        <GlassDropdown
          icon="sync-outline"
          label="Update Enquiry Stage"
          value={enquiry.status}
          options={[
            { label: 'Reviewing', value: 'REVIEWING', icon: 'eye-outline' },
            { label: 'Site Measurement Pending', value: 'SITE_MEASUREMENT_PENDING', icon: 'location-outline' },
            { label: 'Measurement Completed', value: 'MEASUREMENT_COMPLETED', icon: 'checkmark-done-outline' },
            { label: 'Closed', value: 'CLOSED', icon: 'archive-outline' },
          ]}
          onChange={handleStatusUpdate}
        />
        <View style={{ alignItems: 'flex-end', marginTop: 4 }}>
          <SplitPillButton
            title={t('createQuotation')}
            onPress={() => router.push({ pathname: '/quotation/new', params: { enquiryId: enquiry.id, title: enquiry.title } })}
          />
        </View>
      </Card>

      <SectionHeader title={t('quotations')} />
      {quotations.length === 0 ? (
        <Card variant="glass"><Text style={styles.meta}>{t('noData')}</Text></Card>
      ) : (
        quotations.map((q) => (
          <Card
            key={q.id}
            variant="glass"
            onPress={() => router.push(`/quotation/${q.id}`)}
            style={{ gap: 6 }}
          >
            <View style={styles.rowBetween}>
              <Text style={styles.code}>{q.quotationNumber} • v{q.versionNumber}</Text>
              <StatusBadge status={q.status} />
            </View>
            <Text style={styles.amount}>₹ {Number(q.totalAmount).toLocaleString('en-IN')}</Text>
            <Text style={styles.meta}>{q.pricingBasis}</Text>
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
    gap: 8,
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
    color: '#FFFFFF',
    fontSize: 14,
    lineHeight: 20,
  },
  sectionLabel: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '800',
  },
  code: {
    color: COLORS.bronze,
    fontSize: 12,
    fontWeight: '700',
  },
  amount: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
  },
  meta: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
});
