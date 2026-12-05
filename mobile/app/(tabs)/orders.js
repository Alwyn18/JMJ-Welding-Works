import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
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
import { api, extractError } from '../../src/api/client';
import {
  PaymentLedgerPanel,
  ReceiptInvoiceModal,
} from '../../src/components/PaymentComponents';
import {
  EmptyState,
  InvoiceRecordCard,
  LanguagePill,
  PillInput,
  Screen,
  SlidingSegmentedTabs,
} from '../../src/components/UI';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { useAppTheme } from '../../src/context/ThemeContext';
import { COLORS, RADIUS, SHADOWS } from '../../src/theme/theme';

const SECTION_FILTERS = {
  orders: [
    { key: 'ALL', label: 'All' },
    { key: 'QUOTATION_ACCEPTED', label: 'Accepted' },
    { key: 'FABRICATION_IN_PROGRESS', label: 'In Progress' },
    { key: 'READY_FOR_DELIVERY', label: 'Ready' },
    { key: 'COMPLETED', label: 'Completed' },
  ],
  quotations: [
    { key: 'ALL', label: 'All' },
    { key: 'SENT', label: 'Sent' },
    { key: 'REVISED', label: 'Revised' },
    { key: 'ACCEPTED', label: 'Accepted' },
    { key: 'REJECTED', label: 'Rejected' },
  ],
  enquiries: [
    { key: 'ALL', label: 'All' },
    { key: 'NEW', label: 'New' },
    { key: 'REVIEWING', label: 'Reviewing' },
    { key: 'QUOTATION_SENT', label: 'Quoted' },
    { key: 'APPROVED', label: 'Approved' },
  ],
};

function formatDate(iso) {
  if (!iso) return 'Recent';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return 'Recent';
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatRupees(value) {
  return `₹${Number(value || 0).toLocaleString('en-IN')}`;
}

export default function OrdersWorkspaceScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = Platform.OS === 'web' && width >= 820;
  const hasTopNav = Platform.OS === 'web' && width >= 980;
  const { isAuthenticated } = useAuth();
  const { t } = useLanguage();
  const { isDark, palette } = useAppTheme();

  const [section, setSection] = useState('orders');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [enquiries, setEnquiries] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [orders, setOrders] = useState([]);
  const [ledger, setLedger] = useState(null);
  const [activeReceipt, setActiveReceipt] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadWorkspace = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError('');
    try {
      const [enqRes, qtRes, ordRes, ledRes] = await Promise.all([
        api.get('/api/enquiries?size=30'),
        api.get('/api/quotations?size=30'),
        api.get('/api/orders?size=30'),
        api.get('/api/payments/ledger').catch(() => ({ data: { data: null } })),
      ]);
      setEnquiries(enqRes.data.data?.items || []);
      setQuotations(qtRes.data.data?.items || []);
      setOrders(ordRes.data.data?.items || []);
      setLedger(ledRes.data.data || null);
    } catch (err) {
      setError(extractError(err, 'Failed to load your project workspace'));
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useFocusEffect(
    useCallback(() => {
      loadWorkspace();
    }, [loadWorkspace])
  );

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    const rawList =
      section === 'enquiries' ? enquiries : section === 'quotations' ? quotations : orders;

    return rawList.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) {
        return false;
      }
      if (!query) return true;
      const fields = [
        item.enquiryNumber,
        item.quotationNumber,
        item.orderNumber,
        item.title,
        item.enquiryTitle,
        item.materialCode,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return fields.includes(query);
    });
  }, [enquiries, quotations, orders, section, statusFilter, search]);

  if (!isAuthenticated) {
    return (
      <Screen ambientGlow showFooter>
        <View style={styles.headerRow}>
          <View style={styles.titleInlineRow}>
            <Text style={[styles.largeTitle, { color: palette.text }]}>{t('orders')}</Text>
            <Text style={[styles.inlineCount, { color: palette.textMuted }]}>Workspace</Text>
          </View>
          {!hasTopNav ? <LanguagePill /> : null}
        </View>
        <EmptyState
          message="Sign in to submit custom fabrication enquiries, review quotations, and track your live project invoices."
          actionLabel={t('login')}
          onAction={() => router.push('/login')}
        />
      </Screen>
    );
  }

  const tabs = [
    { key: 'orders', label: t('orders'), count: orders.length },
    { key: 'ledger', label: 'Ledger', count: ledger?.items?.length || 0 },
    { key: 'quotations', label: t('quotations'), count: quotations.length },
    { key: 'enquiries', label: t('enquiries'), count: enquiries.length },
  ];

  const activeTab = tabs.find((item) => item.key === section) || tabs[0];
  const filterOptions = SECTION_FILTERS[section] || [];
  const searchPlaceholder =
    section === 'enquiries'
      ? 'Search your enquiries...'
      : section === 'quotations'
        ? 'Search quotations...'
        : section === 'ledger'
          ? 'Search ledger by order or receipt...'
          : 'Search orders & invoices...';

  return (
    <Screen ambientGlow showFooter>
      <View style={styles.headerRow}>
        <View style={styles.titleInlineRow}>
          <Text style={[styles.largeTitle, { color: palette.text }]}>{activeTab.label}</Text>
          <Text style={[styles.inlineCount, { color: palette.textMuted }]}>
            {activeTab.count} {activeTab.label}
          </Text>
        </View>
        <View style={styles.headerActions}>
          {hasTopNav ? (
            <Pressable
              onPress={() => router.push('/enquiry/new')}
              style={({ pressed }) => [styles.newQuoteChip, pressed && { opacity: 0.85 }]}
            >
              <Ionicons name="add" size={16} color="#FFFFFF" />
              <Text style={styles.newQuoteText}>{t('requestQuote')}</Text>
            </Pressable>
          ) : null}
          {!hasTopNav ? <LanguagePill /> : null}
        </View>
      </View>

      <PillInput
        icon="search-outline"
        value={search}
        onChangeText={setSearch}
        placeholder={searchPlaceholder}
        rightPillLabel={search ? 'Clear' : undefined}
        onRightPillPress={search ? () => setSearch('') : undefined}
      />

      {section !== 'ledger' ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterPillsRow}
          style={{ flexGrow: 0 }}
        >
          {filterOptions.map((pill) => {
            const active = statusFilter === pill.key;
            return (
              <Pressable
                key={pill.key}
                onPress={() => setStatusFilter(pill.key)}
                style={({ pressed }) => [
                  styles.filterPill,
                  isDark && { backgroundColor: palette.surfaceGlass, borderWidth: 1, borderColor: palette.cardBorder },
                  active && styles.filterPillActive,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Text style={[styles.filterPillText, isDark && { color: palette.textMuted }, active && styles.filterPillTextActive]}>
                  {pill.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      <SlidingSegmentedTabs
        value={section}
        onChange={(nextKey) => {
          setSection(nextKey);
          setStatusFilter('ALL');
        }}
        options={tabs.map((item) => ({ key: item.key, label: `${item.label} (${item.count})` }))}
      />

      {loading ? <ActivityIndicator color={COLORS.bronze} size="large" /> : null}
      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      {!loading && section !== 'ledger' && filteredItems.length === 0 ? (
        <EmptyState
          message={search || statusFilter !== 'ALL' ? 'No matching records found.' : t('noData')}
          actionLabel={t('requestQuote')}
          onAction={() => router.push('/enquiry/new')}
        />
      ) : null}

      {!loading && section === 'ledger' ? (
        <PaymentLedgerPanel
          ledger={ledger}
          loading={loading}
          isOwner={false}
          onOpenReceipt={(receipt) => setActiveReceipt(receipt)}
        />
      ) : null}

      {!loading && section === 'orders' && filteredItems.length > 0 ? (
        <View style={[styles.listGrid, isWide && styles.listGridWide]}>
          {filteredItems.map((o) => (
            <View key={o.id} style={isWide ? styles.wideItem : undefined}>
              <InvoiceRecordCard
                icon="receipt-outline"
                title={o.title}
                subtitle={`Paid ${formatRupees(o.paidAmount)} • Balance ${formatRupees(o.balanceAmount)}`}
                amountText={formatRupees(o.totalAmount)}
                refNumber={o.orderNumber}
                status={o.status}
                dateText={formatDate(o.createdAt)}
                onPress={() => router.push(`/order/${o.id}`)}
              />
            </View>
          ))}
        </View>
      ) : null}

      {!loading && section === 'quotations' && filteredItems.length > 0 ? (
        <View style={[styles.listGrid, isWide && styles.listGridWide]}>
          {filteredItems.map((q) => (
            <View key={q.id} style={isWide ? styles.wideItem : undefined}>
              <InvoiceRecordCard
                icon="document-text-outline"
                title={q.enquiryTitle || q.quotationNumber}
                subtitle={`${q.pricingBasis || 'Standard'} • v${q.versionNumber || 1}`}
                amountText={formatRupees(q.totalAmount)}
                refNumber={q.quotationNumber}
                status={q.status}
                dateText={formatDate(q.createdAt)}
                onPress={() => router.push(`/quotation/${q.id}`)}
              />
            </View>
          ))}
        </View>
      ) : null}

      {!loading && section === 'enquiries' && filteredItems.length > 0 ? (
        <View style={[styles.listGrid, isWide && styles.listGridWide]}>
          {filteredItems.map((e) => (
            <View key={e.id} style={isWide ? styles.wideItem : undefined}>
              <InvoiceRecordCard
                icon="chatbubble-ellipses-outline"
                title={e.title}
                subtitle={e.materialCode || 'Custom Fabrication'}
                amountText={`Qty ${e.quantity || 1}`}
                refNumber={e.enquiryNumber}
                status={e.status}
                dateText={formatDate(e.createdAt)}
                onPress={() => router.push(`/enquiry/${e.id}`)}
              />
            </View>
          ))}
        </View>
      ) : null}

      <ReceiptInvoiceModal
        visible={Boolean(activeReceipt)}
        payment={activeReceipt}
        onClose={() => setActiveReceipt(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  titleInlineRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 10,
    flexWrap: 'wrap',
  },
  largeTitle: {
    color: COLORS.text,
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.9,
  },
  inlineCount: {
    color: COLORS.textMuted,
    fontSize: 15,
    fontWeight: '500',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  newQuoteChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#3B82F6',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
    ...SHADOWS.soft,
  },
  newQuoteText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  filterPillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 2,
  },
  filterPill: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
    backgroundColor: '#EAEAE6',
  },
  filterPillActive: {
    backgroundColor: '#3B82F6',
    ...SHADOWS.soft,
  },
  filterPillText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  filterPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.72)',
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: 'rgba(22, 24, 28, 0.08)',
    padding: 4,
    gap: 4,
  },
  segment: {
    flex: 1,
    borderRadius: RADIUS.pill,
    paddingVertical: 9,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  segmentActive: {
    backgroundColor: COLORS.obsidian,
  },
  segmentText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  segmentTextActive: {
    color: '#FFFFFF',
  },
  listGrid: {
    gap: 12,
  },
  listGridWide: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  wideItem: {
    width: '48.8%',
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 13,
    fontWeight: '600',
  },
});
