import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api, extractError } from '../../src/api/client';
import {
  formatReceiptDateTime,
  formatRupees,
  getPlatformMeta,
  PaymentCheckoutModal,
  ReceiptInvoiceModal,
} from '../../src/components/PaymentComponents';
import {
  Badge,
  Card,
  Screen,
  SectionHeader,
  StatusBadge,
  TimelineStep,
} from '../../src/components/UI';
import { useLanguage } from '../../src/context/LanguageContext';
import { COLORS, RADIUS } from '../../src/theme/theme';

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams();
  const { t } = useLanguage();

  const [order, setOrder] = useState(null);
  const [history, setHistory] = useState([]);
  const [updates, setUpdates] = useState([]);
  const [payments, setPayments] = useState([]);
  const [workshopInfo, setWorkshopInfo] = useState(null);
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setError('');
    try {
      const [ordRes, histRes, updRes, payRes, wsRes] = await Promise.all([
        api.get(`/api/orders/${id}`),
        api.get(`/api/orders/${id}/history`),
        api.get(`/api/orders/${id}/updates`),
        api.get(`/api/orders/${id}/payments`).catch(() => ({ data: { data: [] } })),
        api.get('/api/workshop/info').catch(() => ({ data: { data: null } })),
      ]);
      setOrder(ordRes.data.data);
      setHistory(histRes.data.data || []);
      setUpdates(updRes.data.data || []);
      setPayments(payRes.data.data || []);
      setWorkshopInfo(wsRes.data.data || null);
    } catch (err) {
      setError(extractError(err, 'Failed to load order details'));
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
    return (
      <Screen>
        <ActivityIndicator color={COLORS.bronze} size="large" />
      </Screen>
    );
  }

  return (
    <Screen ambientGlow maxWidth={860}>
      {error ? (
        <Card style={{ borderColor: COLORS.danger }}>
          <Text style={{ color: COLORS.danger }}>{error}</Text>
        </Card>
      ) : null}

      {order ? (
        <Card variant="obsidian" wave style={{ gap: 10 }}>
          <View style={styles.rowBetween}>
            <Text style={styles.codeOnDark}>{order.orderNumber}</Text>
            <StatusBadge status={order.status} />
          </View>
          <Text style={styles.titleOnDark}>{order.title}</Text>
          <Text style={styles.amountOnDark}>
            Total: ₹ {Number(order.totalAmount || 0).toLocaleString('en-IN')}  •  Paid: ₹{' '}
            {Number(order.paidAmount || 0).toLocaleString('en-IN')}
          </Text>
          <Text style={styles.metaOnDark}>
            Balance Due: ₹ {Number(order.balanceAmount || 0).toLocaleString('en-IN')}
          </Text>
          {order.estimatedCompletion ? (
            <Text style={styles.metaOnDark}>Estimated Completion: {order.estimatedCompletion}</Text>
          ) : null}
          {Number(order.balanceAmount || 0) > 0 ? (
            <Pressable
              onPress={() => setPayModalOpen(true)}
              style={({ pressed }) => [styles.payNowBtn, pressed && { opacity: 0.88 }]}
            >
              <Ionicons name="card-outline" size={17} color={COLORS.obsidian} />
              <Text style={styles.payNowText}>
                Pay Balance ({formatRupees(order.balanceAmount)}) • Cash / UPI
              </Text>
              <Ionicons name="arrow-forward" size={16} color={COLORS.obsidian} />
            </Pressable>
          ) : (
            <View style={styles.paidFullBadge}>
              <Ionicons name="checkmark-circle" size={16} color="#22C55E" />
              <Text style={styles.paidFullText}>Order Fully Paid</Text>
            </View>
          )}
        </Card>
      ) : null}

      {order ? (
        <>
          <SectionHeader title="Payment Ledger & Receipts" />
          {payments.length === 0 ? (
            <Card variant="glass" style={{ gap: 8 }}>
              <Text style={styles.meta}>
                No payments recorded yet. Choose Cash or Online UPI (PhonePe, Google Pay, Paytm, BHIM).
              </Text>
              {Number(order.balanceAmount || 0) > 0 ? (
                <Pressable onPress={() => setPayModalOpen(true)} style={styles.inlinePayBtn}>
                  <Ionicons name="wallet-outline" size={15} color="#FFFFFF" />
                  <Text style={styles.inlinePayText}>Make First Payment</Text>
                </Pressable>
              ) : null}
            </Card>
          ) : (
            <View style={{ gap: 8 }}>
              {payments.map((p) => {
                const meta = getPlatformMeta(p.paymentPlatform, p.paymentMode);
                const isConfirmed = p.status === 'CONFIRMED';
                const isPending = p.status === 'PENDING_VERIFICATION';
                return (
                  <Pressable
                    key={p.id}
                    onPress={() => setActiveReceipt(p)}
                    style={({ pressed }) => [styles.payLedgerCard, pressed && { opacity: 0.9 }]}
                  >
                    <View style={[styles.platBadge, { backgroundColor: meta.color }]}>
                      <Text style={styles.platBadgeText}>{meta.short}</Text>
                    </View>
                    <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                      <View style={styles.rowBetween}>
                        <Text style={styles.itemTitle} numberOfLines={1}>
                          {meta.label} • {formatRupees(p.amount)}
                        </Text>
                        <Badge
                          label={isConfirmed ? 'CONFIRMED' : isPending ? 'PENDING' : 'REJECTED'}
                          tone={isConfirmed ? 'success' : isPending ? 'warning' : 'danger'}
                        />
                      </View>
                      <Text style={styles.meta} numberOfLines={1}>
                        {p.receiptNumber} • {p.transactionReference || 'REF'} • {formatReceiptDateTime(p.paidAt)}
                      </Text>
                      <View style={styles.rowBetween}>
                        <Text style={styles.meta}>Balance After: {formatRupees(p.orderBalanceAfter)}</Text>
                        <View style={styles.viewInvoicePill}>
                          <Ionicons name="receipt-outline" size={12} color={COLORS.obsidian} />
                          <Text style={styles.viewInvoiceText}>View Invoice</Text>
                        </View>
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
        </>
      ) : null}

      <SectionHeader title="Workshop Updates" />
      {updates.length === 0 ? (
        <Card variant="glass">
          <Text style={styles.meta}>{t('noData')}</Text>
        </Card>
      ) : (
        updates.map((u) => (
          <Card key={u.id} variant="glass" style={{ gap: 8 }}>
            <View style={styles.rowBetween}>
              <Text style={styles.itemTitle}>{u.updatedByName}</Text>
              <Badge label={u.updateType || 'PROGRESS'} tone="success" />
            </View>
            {u.message ? <Text style={styles.body}>{u.message}</Text> : null}
            {u.photoUrl ? <Image source={{ uri: u.photoUrl }} style={styles.photo} /> : null}
          </Card>
        ))
      )}

      {history.length > 0 ? (
        <>
          <SectionHeader title="Live Order Timeline" />
          <View>
            {history.map((h, idx) => (
              <TimelineStep
                key={h.id}
                active={idx === history.length - 1}
                last={idx === history.length - 1}
                title={h.toStatus.replace(/_/g, ' ')}
                subtitle={h.customerNote}
                timestamp={idx === history.length - 1 ? 'Current' : 'Done'}
              />
            ))}
          </View>
        </>
      ) : null}

      <PaymentCheckoutModal
        visible={payModalOpen}
        order={order}
        workshopInfo={workshopInfo}
        isOwner={false}
        onClose={() => setPayModalOpen(false)}
        onSuccess={(createdPayment) => {
          loadData();
          if (createdPayment) setActiveReceipt(createdPayment);
        }}
      />

      <ReceiptInvoiceModal
        visible={Boolean(activeReceipt)}
        payment={activeReceipt}
        onClose={() => setActiveReceipt(null)}
      />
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
    fontSize: 15,
    fontWeight: '700',
  },
  metaOnDark: {
    color: COLORS.textMutedOnDark,
    fontSize: 13,
  },
  itemTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
  },
  meta: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
  body: {
    color: COLORS.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
  photo: {
    width: '100%',
    height: 220,
    borderRadius: RADIUS.md,
  },
  payNowBtn: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingVertical: 11,
    paddingHorizontal: 16,
  },
  payNowText: {
    color: COLORS.obsidian,
    fontSize: 13.5,
    fontWeight: '800',
  },
  paidFullBadge: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(34,197,94,0.16)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  paidFullText: {
    color: '#86EFAC',
    fontSize: 12,
    fontWeight: '800',
  },
  inlinePayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: COLORS.obsidian,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  inlinePayText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  payLedgerCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 13,
    borderRadius: RADIUS.lg,
    backgroundColor: 'rgba(255,255,255,0.88)',
    borderWidth: 1,
    borderColor: 'rgba(22,24,28,0.08)',
  },
  platBadge: {
    minWidth: 40,
    height: 36,
    borderRadius: 11,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  platBadgeText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '900',
  },
  viewInvoicePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(22,24,28,0.08)',
  },
  viewInvoiceText: {
    color: COLORS.obsidian,
    fontSize: 11,
    fontWeight: '800',
  },
});
