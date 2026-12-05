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
  AppButton,
  EmptyState,
  InvoiceRecordCard,
  LanguagePill,
  PillInput,
  Screen,
} from '../../src/components/UI';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { COLORS, RADIUS, SHADOWS } from '../../src/theme/theme';

const SECTION_FILTERS = {
  orders: [
    { key: 'ALL', label: 'All' },
    { key: 'QUOTATION_ACCEPTED', label: 'New' },
    { key: 'FABRICATION_IN_PROGRESS', label: 'Fabricating' },
    { key: 'READY_FOR_DELIVERY', label: 'Ready' },
    { key: 'COMPLETED', label: 'Completed' },
  ],
  quotations: [
    { key: 'ALL', label: 'All' },
    { key: 'DRAFT', label: 'Draft' },
    { key: 'SENT', label: 'Sent' },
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
  tasks: [
    { key: 'ALL', label: 'All' },
    { key: 'ASSIGNED', label: 'Assigned' },
    { key: 'IN_PROGRESS', label: 'In Progress' },
    { key: 'PENDING_OWNER_APPROVAL', label: 'Approval' },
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

export default function StaffOrdersScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = Platform.OS === 'web' && width >= 820;
  const hasTopNav = Platform.OS === 'web' && width >= 980;
  const { isOwner, isWorker } = useAuth();
  const { t } = useLanguage();

  const [section, setSection] = useState('orders');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [enquiries, setEnquiries] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [orders, setOrders] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [ledger, setLedger] = useState(null);
  const [activeReceipt, setActiveReceipt] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (isWorker) {
        const ordRes = await api.get('/api/orders?size=30');
        setOrders(ordRes.data.data?.items || []);
      } else if (isOwner) {
        const [enqRes, qtRes, ordRes, taskRes, ledRes] = await Promise.all([
          api.get('/api/enquiries?size=30'),
          api.get('/api/quotations?size=30'),
          api.get('/api/orders?size=30'),
          api.get('/api/tasks'),
          api.get('/api/payments/ledger').catch(() => ({ data: { data: null } })),
        ]);
        setEnquiries(enqRes.data.data?.items || []);
        setQuotations(qtRes.data.data?.items || []);
        setOrders(ordRes.data.data?.items || []);
        setTasks(taskRes.data.data || []);
        setLedger(ledRes.data.data || null);
      }
    } catch (err) {
      setError(extractError(err, 'Failed to load orders'));
    } finally {
      setLoading(false);
    }
  }, [isOwner, isWorker]);

  useFocusEffect(
    useCallback(() => {
      loadWorkspace();
    }, [loadWorkspace])
  );

  const handleApproveTask = async (taskId) => {
    try {
      await api.patch(`/api/tasks/${taskId}/status`, { status: 'APPROVED' });
      await loadWorkspace();
    } catch (err) {
      setError(extractError(err, 'Failed to approve task'));
    }
  };

  const handleVerifyPayment = async (paymentId, approved) => {
    try {
      await api.patch(`/api/payments/${paymentId}/verify`, {
        approved,
        note: approved ? 'Confirmed by workshop owner' : 'Declined by workshop owner',
      });
      await loadWorkspace();
    } catch (err) {
      setError(extractError(err, 'Failed to update payment verification'));
    }
  };

  const activeSection = isWorker ? 'orders' : section;

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    const rawList =
      activeSection === 'enquiries'
        ? enquiries
        : activeSection === 'quotations'
          ? quotations
          : activeSection === 'tasks'
            ? tasks
            : orders;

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
        item.orderTitle,
        item.customerName,
        item.customerMobile,
        item.assignedBatchCode,
        item.assignedBatchName,
        item.assignedWorkerName,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return fields.includes(query);
    });
  }, [enquiries, quotations, orders, tasks, activeSection, statusFilter, search]);

  const tabs = isOwner
    ? [
        { key: 'orders', label: t('orders'), count: orders.length },
        { key: 'ledger', label: 'Ledger', count: ledger?.items?.length || 0 },
        { key: 'quotations', label: t('quotations'), count: quotations.length },
        { key: 'enquiries', label: t('enquiries'), count: enquiries.length },
        { key: 'tasks', label: t('tasks'), count: tasks.length },
      ]
    : [{ key: 'orders', label: 'Assigned Orders', count: orders.length }];

  const activeTab = tabs.find((item) => item.key === activeSection) || tabs[0];
  const filterOptions = SECTION_FILTERS[activeSection] || [];

  return (
    <Screen ambientGlow>
      <View style={styles.headerRow}>
        <View style={styles.titleInlineRow}>
          <Text style={styles.largeTitle}>{activeTab.label}</Text>
          <Text style={styles.inlineCount}>
            {activeTab.count} {isWorker ? 'Assigned' : activeTab.label}
          </Text>
        </View>
        {!hasTopNav ? <LanguagePill /> : null}
      </View>

      <PillInput
        icon="search-outline"
        value={search}
        onChangeText={setSearch}
        placeholder={isWorker ? 'Search order, customer, phone...' : `Search ${activeTab.label.toLowerCase()}...`}
        rightPillLabel={search ? 'Clear' : undefined}
        onRightPillPress={search ? () => setSearch('') : undefined}
      />

      {activeSection !== 'ledger' ? (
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
                  active && styles.filterPillActive,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                  {pill.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {isOwner ? (
        <View style={styles.segmentRow}>
          {tabs.map((item) => {
            const active = activeSection === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => {
                  setSection(item.key);
                  setStatusFilter('ALL');
                }}
                style={[styles.segment, active && styles.segmentActive]}
              >
                <Text style={[styles.segmentText, active && styles.segmentTextActive]} numberOfLines={1}>
                  {item.label} ({item.count})
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {loading ? <ActivityIndicator color={COLORS.bronze} size="large" /> : null}
      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      {!loading && activeSection !== 'ledger' && filteredItems.length === 0 ? (
        <EmptyState
          message={
            isWorker
              ? 'No orders are currently assigned to you or your batch.'
              : search || statusFilter !== 'ALL'
                ? 'No matching records found.'
                : t('noData')
          }
        />
      ) : null}

      {!loading && isOwner && activeSection === 'ledger' ? (
        <PaymentLedgerPanel
          ledger={ledger}
          loading={loading}
          isOwner
          onOpenReceipt={(receipt) => setActiveReceipt(receipt)}
          onVerifyPayment={handleVerifyPayment}
        />
      ) : null}

      {!loading && activeSection === 'orders' && filteredItems.length > 0 ? (
        <View style={[styles.listGrid, isWide && styles.listGridWide]}>
          {filteredItems.map((o) => {
            const specs = o.approvedSpecifications || {};
            return (
              <View key={o.id} style={isWide ? styles.wideItem : undefined}>
                <InvoiceRecordCard
                  icon="receipt-outline"
                  title={`${o.customerName}${o.customerMobile ? ` • ${o.customerMobile}` : ''}`}
                  subtitle={
                    isWorker
                      ? `${o.title}${specs.siteAddressText ? ` • ${specs.siteAddressText}` : ''}`
                      : o.title
                  }
                  amountText={
                    isWorker
                      ? specs.quantity
                        ? `Qty ${specs.quantity}`
                        : 'Assigned'
                      : formatRupees(o.totalAmount)
                  }
                  refNumber={o.orderNumber}
                  status={o.status}
                  dateText={
                    o.estimatedCompletion
                      ? `Due ${formatDate(o.estimatedCompletion)}`
                      : formatDate(o.createdAt)
                  }
                  onPress={() => router.push(`/order/${o.id}`)}
                />
              </View>
            );
          })}
        </View>
      ) : null}

      {!loading && isOwner && activeSection === 'quotations' && filteredItems.length > 0 ? (
        <View style={[styles.listGrid, isWide && styles.listGridWide]}>
          {filteredItems.map((q) => (
            <View key={q.id} style={isWide ? styles.wideItem : undefined}>
              <InvoiceRecordCard
                icon="document-text-outline"
                title={q.customerName || q.enquiryTitle}
                subtitle={`${q.enquiryTitle || 'Custom Quote'} • v${q.versionNumber || 1}`}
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

      {!loading && isOwner && activeSection === 'enquiries' && filteredItems.length > 0 ? (
        <View style={[styles.listGrid, isWide && styles.listGridWide]}>
          {filteredItems.map((e) => (
            <View key={e.id} style={isWide ? styles.wideItem : undefined}>
              <InvoiceRecordCard
                icon="chatbubble-ellipses-outline"
                title={e.customerName ? `${e.customerName} (${e.customerMobile})` : e.title}
                subtitle={e.title}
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

      {!loading && isOwner && activeSection === 'tasks' && filteredItems.length > 0 ? (
        <View style={[styles.listGrid, isWide && styles.listGridWide]}>
          {filteredItems.map((task) => (
            <View key={task.id} style={[isWide ? styles.wideItem : undefined, { gap: 8 }]}>
              <InvoiceRecordCard
                icon="construct-outline"
                title={task.title}
                subtitle={
                  task.assignedBatchName
                    ? `${task.assignedBatchCode} (${task.assignedBatchName}) • ${task.customerName}`
                    : `${task.assignedWorkerName || 'Unassigned'} • ${task.customerName}`
                }
                amountText={task.assignedBatchCode || 'Task'}
                refNumber={task.orderNumber}
                status={task.status}
                dateText={formatDate(task.updatedAt || task.createdAt)}
                onPress={() => router.push(`/order/${task.orderId}`)}
              />
              {task.status === 'PENDING_OWNER_APPROVAL' ? (
                <AppButton
                  title={t('approveTask')}
                  onPress={() => handleApproveTask(task.id)}
                  variant="obsidian"
                />
              ) : null}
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
    flexWrap: 'wrap',
    backgroundColor: 'rgba(255,255,255,0.72)',
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: 'rgba(22, 24, 28, 0.08)',
    padding: 4,
    gap: 4,
  },
  segment: {
    flexGrow: 1,
    minWidth: 92,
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
