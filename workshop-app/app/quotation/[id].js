import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { api, extractError } from '../../src/api/client';
import {
  Card,
  EmptyState,
  Screen,
  SectionHeader,
  SplitPillButton,
  StatusBadge,
} from '../../src/components/UI';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { COLORS } from '../../src/theme/theme';

export default function OwnerQuotationDetailScreen() {
  const { id } = useLocalSearchParams();
  const { isOwner } = useAuth();
  const { t } = useLanguage();

  const [quotation, setQuotation] = useState(null);
  const [revisions, setRevisions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    if (!isOwner) {
      setLoading(false);
      return;
    }
    setError('');
    try {
      const [qtRes, revRes] = await Promise.all([
        api.get(`/api/quotations/${id}`),
        api.get(`/api/quotations/${id}/revisions`),
      ]);
      setQuotation(qtRes.data.data);
      setRevisions(revRes.data.data || []);
    } catch (err) {
      setError(extractError(err, 'Failed to load quotation'));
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
        <EmptyState message="Owner permissions required to view quotations and estimated costs." />
      </Screen>
    );
  }

  if (loading) {
    return <Screen><ActivityIndicator color={COLORS.bronze} size="large" /></Screen>;
  }

  if (!quotation) {
    return <Screen><Card><Text style={{ color: COLORS.danger }}>{error || 'Quotation not found'}</Text></Card></Screen>;
  }

  return (
    <Screen ambientGlow maxWidth={820}>
      {error ? <Card style={{ borderColor: COLORS.danger }}><Text style={{ color: COLORS.danger }}>{error}</Text></Card> : null}

      <Card variant="obsidian" wave style={{ gap: 8 }}>
        <View style={styles.rowBetween}>
          <Text style={styles.codeOnDark}>{quotation.quotationNumber} • v{quotation.versionNumber}</Text>
          <StatusBadge status={quotation.status} />
        </View>
        <Text style={styles.titleOnDark}>{quotation.enquiryTitle}</Text>
        <Text style={styles.amountOnDark}>₹ {Number(quotation.totalAmount).toLocaleString('en-IN')}</Text>
        <Text style={styles.metaOnDark}>
          Pricing Basis: {quotation.pricingBasis} • Subtotal: ₹ {quotation.subtotalAmount} • Discount: ₹ {quotation.discountAmount}
        </Text>
        {quotation.termsAndConditions ? (
          <Text style={styles.metaOnDark}>Terms: {quotation.termsAndConditions}</Text>
        ) : null}
      </Card>

      <SectionHeader title="Line Items" />
      {(quotation.items || []).map((item) => (
        <Card key={item.id} variant="glass" style={{ gap: 4 }}>
          <View style={styles.rowBetween}>
            <Text style={styles.itemTitle}>{item.description}</Text>
            <Text style={styles.itemTotal}>₹ {Number(item.lineTotal).toLocaleString('en-IN')}</Text>
          </View>
          <Text style={styles.meta}>
            {item.itemType} • {item.quantity} {item.unit} × ₹ {item.unitRate}
          </Text>
        </Card>
      ))}

      {!quotation.locked && quotation.status !== 'SENT' ? (
        <View style={{ alignItems: 'flex-end' }}>
          <SplitPillButton
            title={t('sendQuotation')}
            onPress={async () => {
              setSubmitting(true);
              try {
                await api.post(`/api/quotations/${id}/send`);
                await loadData();
              } catch (err) {
                setError(extractError(err));
              } finally {
                setSubmitting(false);
              }
            }}
            loading={submitting}
          />
        </View>
      ) : null}

      {revisions.length > 0 ? (
        <>
          <SectionHeader title={`Revision History (${revisions.length})`} />
          {revisions.map((rev) => (
            <Card key={rev.id} variant="glass" style={{ gap: 4 }}>
              <Text style={styles.code}>Version {rev.versionNumber}</Text>
              <Text style={styles.meta}>{rev.changeSummary}</Text>
              <Text style={styles.meta}>Snapshot Total: ₹ {rev.snapshotPayload?.totalAmount}</Text>
            </Card>
          ))}
        </>
      ) : null}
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
  amountOnDark: {
    color: COLORS.gold,
    fontSize: 24,
    fontWeight: '800',
  },
  metaOnDark: {
    color: COLORS.textMutedOnDark,
    fontSize: 12,
  },
  code: {
    color: COLORS.bronze,
    fontSize: 13,
    fontWeight: '800',
  },
  meta: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  itemTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
    flex: 1,
  },
  itemTotal: {
    color: COLORS.obsidian,
    fontSize: 15,
    fontWeight: '800',
  },
});
