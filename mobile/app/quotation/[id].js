import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { api, extractError } from '../../src/api/client';
import {
  AppButton,
  AppInput,
  Card,
  GlassDialog,
  Screen,
  SectionHeader,
  SplitPillButton,
  StatusBadge,
} from '../../src/components/UI';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { COLORS, SPACING } from '../../src/theme/theme';

export default function QuotationDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { t } = useLanguage();

  const [quotation, setQuotation] = useState(null);
  const [revisions, setRevisions] = useState([]);
  const [dialogMode, setDialogMode] = useState(null); // null | 'request-modification' | 'reject'
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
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
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handleAccept = async () => {
    setSubmitting(true);
    setError('');
    try {
      const res = await api.post(`/api/quotations/${id}/accept`);
      const orderId = res.data.data?.order?.id;
      if (orderId) {
        router.replace(`/order/${orderId}`);
      } else {
        await loadData();
      }
    } catch (err) {
      setError(extractError(err, 'Failed to accept quotation'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDialogConfirm = async () => {
    if (!dialogMode) return;
    setSubmitting(true);
    setError('');
    try {
      await api.post(`/api/quotations/${id}/${dialogMode}`, { reason: reason.trim() });
      setReason('');
      setDialogMode(null);
      await loadData();
    } catch (err) {
      setError(extractError(err, 'Action failed'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <Screen><ActivityIndicator color={COLORS.bronze} size="large" /></Screen>;
  }

  if (!quotation) {
    return <Screen><Card><Text style={{ color: COLORS.danger }}>{error || 'Quotation not found'}</Text></Card></Screen>;
  }

  const canCustomerRespond = !quotation.locked && ['SENT', 'REVISED'].includes(quotation.status);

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

      {canCustomerRespond ? (
        <Card variant="glass" style={{ gap: SPACING.sm }}>
          <SplitPillButton title={t('acceptQuotation')} onPress={handleAccept} loading={submitting} />
          <View style={styles.row}>
            <AppButton
              title={t('requestModification')}
              onPress={() => setDialogMode('request-modification')}
              variant="secondary"
              style={{ flex: 1 }}
            />
            <AppButton
              title={t('rejectQuotation')}
              onPress={() => setDialogMode('reject')}
              variant="danger"
              style={{ flex: 1 }}
            />
          </View>
        </Card>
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

      <GlassDialog
        visible={Boolean(dialogMode)}
        onClose={() => setDialogMode(null)}
        title={dialogMode === 'reject' ? 'Decline Quotation?' : 'Request Quotation Revision'}
        subtitle={
          dialogMode === 'reject'
            ? 'Let J M J Welding Works know why this quote did not fit your needs.'
            : 'Describe dimension, material, or pricing adjustments you would like.'
        }
        confirmLabel={dialogMode === 'reject' ? 'Confirm Decline' : 'Send Request'}
        danger={dialogMode === 'reject'}
        loading={submitting}
        onConfirm={handleDialogConfirm}
      >
        <AppInput
          dark
          label="Note to Workshop"
          value={reason}
          onChangeText={setReason}
          multiline
          placeholder="e.g. Switch to 16 Gauge or powder coating..."
        />
      </GlassDialog>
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
  row: {
    flexDirection: 'row',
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
