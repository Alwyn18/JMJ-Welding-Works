import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { api, extractError } from '../../src/api/client';
import {
  formatReceiptDateTime,
  formatRupees,
  getPlatformMeta,
  PaymentCheckoutModal,
  ReceiptInvoiceModal,
} from '../../src/components/PaymentComponents';
import {
  AppButton,
  AppInput,
  Badge,
  Card,
  GlassDialog,
  GlassDropdown,
  Screen,
  SectionHeader,
  StatusBadge,
  TimelineStep,
} from '../../src/components/UI';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { COLORS, RADIUS, SPACING } from '../../src/theme/theme';

const ORDER_STATUSES = [
  'QUOTATION_ACCEPTED',
  'ADVANCE_RECEIVED',
  'MATERIAL_PROCUREMENT',
  'FABRICATION_STARTED',
  'FABRICATION_IN_PROGRESS',
  'FINISHING_AND_PAINTING',
  'READY_FOR_DELIVERY',
  'INSTALLATION_IN_PROGRESS',
  'COMPLETED',
];

export default function StaffOrderDetailScreen() {
  const { id } = useLocalSearchParams();
  const { isOwner, isWorker } = useAuth();
  const { t } = useLanguage();

  const [order, setOrder] = useState(null);
  const [history, setHistory] = useState([]);
  const [updates, setUpdates] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [batches, setBatches] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [workshopInfo, setWorkshopInfo] = useState(null);
  const [activeReceipt, setActiveReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Dialog states
  const [paymentModal, setPaymentModal] = useState(false);
  const [taskModal, setTaskModal] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskInstructions, setTaskInstructions] = useState('');
  const [assignMode, setAssignMode] = useState('BATCH'); // 'BATCH' | 'WORKER'
  const [selectedBatchId, setSelectedBatchId] = useState(null);
  const [selectedWorkerId, setSelectedWorkerId] = useState(null);
  const [updateModal, setUpdateModal] = useState(false);
  const [updateMsg, setUpdateMsg] = useState('');

  const loadData = useCallback(async () => {
    setError('');
    try {
      const calls = [
        api.get(`/api/orders/${id}`),
        api.get(`/api/orders/${id}/history`),
        api.get(`/api/orders/${id}/updates`),
        api.get(`/api/tasks?orderId=${id}`),
      ];
      if (isOwner) {
        calls.push(api.get('/api/batches'));
        calls.push(api.get('/api/workers'));
        calls.push(api.get(`/api/orders/${id}/payments`).catch(() => ({ data: { data: [] } })));
        calls.push(api.get('/api/workshop/info').catch(() => ({ data: { data: null } })));
      }
      const [ordRes, histRes, updRes, taskRes, batchRes, workerRes, payRes, wsRes] = await Promise.all(calls);
      setOrder(ordRes.data.data);
      setHistory(histRes.data.data || []);
      setUpdates(updRes.data.data || []);
      setTasks(taskRes.data.data || []);
      if (batchRes) {
        const bList = batchRes.data.data || [];
        setBatches(bList);
        if (bList.length > 0 && !selectedBatchId) setSelectedBatchId(bList[0].id);
      }
      if (workerRes) {
        const wList = workerRes.data.data || [];
        setWorkers(wList);
        if (wList.length > 0 && !selectedWorkerId) setSelectedWorkerId(wList[0].id);
      }
      if (payRes) setPayments(payRes.data.data || []);
      if (wsRes) setWorkshopInfo(wsRes.data.data || null);
    } catch (err) {
      setError(extractError(err, 'Failed to load order details'));
    } finally {
      setLoading(false);
    }
  }, [id, isOwner, selectedBatchId, selectedWorkerId]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handleVerifyPayment = async (paymentId, approved) => {
    try {
      await api.patch(`/api/payments/${paymentId}/verify`, {
        approved,
        note: approved ? 'Confirmed by workshop owner' : 'Declined by workshop owner',
      });
      await loadData();
    } catch (err) {
      setError(extractError(err));
    }
  };

  const handleOrderStatus = async (status) => {
    try {
      await api.patch(`/api/orders/${id}/status`, { status });
      await loadData();
    } catch (err) {
      setError(extractError(err));
    }
  };

  const handleAssignTask = async () => {
    if (!taskTitle.trim()) return;
    try {
      await api.post('/api/tasks', {
        orderId: Number(id),
        assignedBatchId: assignMode === 'BATCH' ? selectedBatchId : null,
        assignedWorkerId: assignMode === 'WORKER' ? selectedWorkerId : null,
        title: taskTitle.trim(),
        ownerInstructions: taskInstructions.trim() || null,
      });
      setTaskTitle('');
      setTaskInstructions('');
      setTaskModal(false);
      await loadData();
    } catch (err) {
      setError(extractError(err, 'Failed to assign batch/worker task'));
    }
  };

  const handleTaskStatus = async (taskId, status) => {
    try {
      await api.patch(`/api/tasks/${taskId}/status`, { status });
      await loadData();
    } catch (err) {
      setError(extractError(err));
    }
  };

  const handlePostUpdate = async () => {
    if (!updateMsg.trim()) return;
    try {
      await api.post('/api/updates', {
        orderId: Number(id),
        updateType: 'PROGRESS',
        message: updateMsg.trim(),
        visibleToCustomer: isOwner,
      });
      setUpdateMsg('');
      setUpdateModal(false);
      await loadData();
    } catch (err) {
      setError(extractError(err));
    }
  };

  const handleToggleVisibility = async (updateId, visibleToCustomer) => {
    try {
      await api.patch(`/api/updates/${updateId}/visibility`, { visibleToCustomer });
      await loadData();
    } catch (err) {
      setError(extractError(err));
    }
  };

  if (loading) {
    return (
      <Screen>
        <ActivityIndicator color={COLORS.bronze} size="large" />
      </Screen>
    );
  }

  const specs = order?.approvedSpecifications || {};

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

          <Text style={styles.metaOnDark}>
            Customer: {order.customerName}
            {order.customerMobile ? ` • ${order.customerMobile}` : ''}
          </Text>
          {specs.siteAddressText ? (
            <Text style={styles.metaOnDark}>Site: {specs.siteAddressText}</Text>
          ) : null}

          {/* Financials rendered strictly for Owner only — never for Workers */}
          {isOwner && order.totalAmount !== null && order.totalAmount !== undefined ? (
            <>
              <Text style={styles.amountOnDark}>
                Total: ₹ {Number(order.totalAmount).toLocaleString('en-IN')}  •  Paid: ₹{' '}
                {Number(order.paidAmount || 0).toLocaleString('en-IN')}
              </Text>
              <Text style={styles.metaOnDark}>
                Balance Due: ₹ {Number(order.balanceAmount || 0).toLocaleString('en-IN')}
              </Text>
            </>
          ) : null}
        </Card>
      ) : null}

      {order ? (
        <Card variant="glass" style={{ gap: 6 }}>
          <Text style={styles.itemTitle}>Approved Job Specifications</Text>
          <Text style={styles.meta}>
            Quantity: {specs.quantity ?? 1}
            {specs.materialName ? ` • ${specs.materialName}` : ''}
            {specs.finishingPreference ? ` • ${specs.finishingPreference}` : ''}
          </Text>
          <Text style={styles.meta}>
            Installation: {specs.installationRequired ? 'Required at site' : 'Workshop pickup'}
            {order.estimatedCompletion ? ` • Target Date: ${order.estimatedCompletion}` : ''}
          </Text>
        </Card>
      ) : null}

      {isOwner && order ? (
        <Card variant="glass" style={{ gap: SPACING.sm }}>
          <GlassDropdown
            icon="sync-outline"
            label="Fabrication Stage"
            value={order.status}
            options={ORDER_STATUSES.map((st) => ({
              label: st.replace(/_/g, ' '),
              value: st,
              icon: 'checkmark-circle-outline',
            }))}
            onChange={handleOrderStatus}
          />
          <View style={styles.row}>
            <AppButton title={t('recordPayment')} onPress={() => setPaymentModal(true)} variant="obsidian" style={{ flex: 1 }} />
            <AppButton title="Assign Batch / Worker" onPress={() => setTaskModal(true)} variant="secondary" style={{ flex: 1 }} />
          </View>
        </Card>
      ) : null}

      <AppButton title={`+ ${t('postUpdate')}`} onPress={() => setUpdateModal(true)} variant="obsidian" />

      {isOwner && order ? (
        <>
          <SectionHeader title="Payment Ledger & Receipts" />
          {payments.length === 0 ? (
            <Card variant="glass">
              <Text style={styles.meta}>No Cash or UPI payments recorded yet for this order.</Text>
            </Card>
          ) : (
            payments.map((p) => {
              const meta = getPlatformMeta(p.paymentPlatform, p.paymentMode);
              const isConfirmed = p.status === 'CONFIRMED';
              const isPending = p.status === 'PENDING_VERIFICATION';
              return (
                <Card key={p.id} variant="glass" style={{ gap: 8 }}>
                  <Pressable onPress={() => setActiveReceipt(p)} style={{ gap: 6 }}>
                    <View style={styles.rowBetween}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                        <View style={[styles.platChip, { backgroundColor: meta.color }]}>
                          <Text style={styles.platChipText}>{meta.short}</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.itemTitle} numberOfLines={1}>
                            {meta.label} • {formatRupees(p.amount)}
                          </Text>
                          <Text style={styles.meta} numberOfLines={1}>
                            {p.receiptNumber} • {p.transactionReference || 'REF'}
                          </Text>
                        </View>
                      </View>
                      <Badge
                        label={isConfirmed ? 'CONFIRMED' : isPending ? 'PENDING CASH' : 'REJECTED'}
                        tone={isConfirmed ? 'success' : isPending ? 'warning' : 'danger'}
                      />
                    </View>
                    <View style={styles.rowBetween}>
                      <Text style={styles.meta}>
                        {formatReceiptDateTime(p.paidAt)} • Bal: {formatRupees(p.orderBalanceAfter)}
                      </Text>
                      <View style={styles.receiptMiniBtn}>
                        <Ionicons name="receipt-outline" size={13} color={COLORS.obsidian} />
                        <Text style={styles.receiptMiniText}>Invoice</Text>
                      </View>
                    </View>
                  </Pressable>
                  {isPending ? (
                    <View style={styles.row}>
                      <AppButton
                        title="Approve Cash"
                        onPress={() => handleVerifyPayment(p.id, true)}
                        variant="obsidian"
                        style={{ flex: 1 }}
                      />
                      <AppButton
                        title="Reject"
                        onPress={() => handleVerifyPayment(p.id, false)}
                        variant="danger"
                        style={{ flex: 1 }}
                      />
                    </View>
                  ) : null}
                </Card>
              );
            })
          )}
        </>
      ) : null}

      {tasks.length > 0 ? (
        <>
          <SectionHeader title={isWorker ? 'Assigned Work Sheet' : t('tasks')} />
          {tasks.map((task) => (
            <Card key={task.id} variant="glass" style={{ gap: 8 }}>
              <View style={styles.rowBetween}>
                <Text style={styles.itemTitle}>{task.title}</Text>
                <StatusBadge status={task.status} />
              </View>
              <Text style={styles.meta}>
                {task.assignedBatchName
                  ? `Batch: ${task.assignedBatchCode} — ${task.assignedBatchName}`
                  : `Worker: ${task.assignedWorkerName || 'Unassigned'}`}
              </Text>
              {task.ownerInstructions ? (
                <Text style={styles.body}>Notes: {task.ownerInstructions}</Text>
              ) : null}

              {isWorker ? (
                <View style={styles.row}>
                  {task.status === 'ASSIGNED' ? (
                    <AppButton
                      title={t('startWork')}
                      onPress={() => handleTaskStatus(task.id, 'IN_PROGRESS')}
                      variant="obsidian"
                      style={{ flex: 1 }}
                    />
                  ) : null}
                  {task.status === 'IN_PROGRESS' ? (
                    <>
                      <AppButton
                        title={t('markComplete')}
                        onPress={() => handleTaskStatus(task.id, 'PENDING_OWNER_APPROVAL')}
                        variant="obsidian"
                        style={{ flex: 1 }}
                      />
                      <AppButton
                        title={t('reportIssue')}
                        onPress={() => handleTaskStatus(task.id, 'ISSUE_REPORTED')}
                        variant="danger"
                        style={{ flex: 1 }}
                      />
                    </>
                  ) : null}
                </View>
              ) : null}

              {isOwner && task.status === 'PENDING_OWNER_APPROVAL' ? (
                <AppButton
                  title={t('approveTask')}
                  onPress={() => handleTaskStatus(task.id, 'APPROVED')}
                  variant="obsidian"
                />
              ) : null}
            </Card>
          ))}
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
              <Badge
                label={u.visibleToCustomer ? t('sharedWithCustomer') : t('internalOnly')}
                tone={u.visibleToCustomer ? 'success' : 'warning'}
              />
            </View>
            {u.message ? <Text style={styles.body}>{u.message}</Text> : null}
            {u.photoUrl ? <Image source={{ uri: u.photoUrl }} style={styles.photo} /> : null}
            {isOwner ? (
              <AppButton
                title={u.visibleToCustomer ? 'Hide from Customer' : t('shareWithCustomer')}
                onPress={() => handleToggleVisibility(u.id, !u.visibleToCustomer)}
                variant="secondary"
              />
            ) : null}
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
                subtitle={isWorker ? undefined : h.customerNote}
                timestamp={idx === history.length - 1 ? 'Current' : 'Done'}
              />
            ))}
          </View>
        </>
      ) : null}

      {isOwner ? (
        <PaymentCheckoutModal
          visible={paymentModal}
          order={order}
          workshopInfo={workshopInfo}
          isOwner
          onClose={() => setPaymentModal(false)}
          onSuccess={(createdPayment) => {
            loadData();
            if (createdPayment) setActiveReceipt(createdPayment);
          }}
        />
      ) : null}

      <ReceiptInvoiceModal
        visible={Boolean(activeReceipt)}
        payment={activeReceipt}
        onClose={() => setActiveReceipt(null)}
      />

      {isOwner ? (
        <GlassDialog
          visible={taskModal}
          onClose={() => setTaskModal(false)}
          title="Assign Fabrication Work"
          subtitle="Assign this job step to a Batch (4–5 workers) or individual worker."
          confirmLabel="Assign Work"
          onConfirm={handleAssignTask}
        >
          <AppInput
            dark
            label="Task Title"
            value={taskTitle}
            onChangeText={setTaskTitle}
            placeholder="e.g. Cut & weld sliding gate frame"
          />
          <AppInput
            dark
            label="Owner Instructions"
            value={taskInstructions}
            onChangeText={setTaskInstructions}
            placeholder="Gauge, finish, or site notes..."
          />
          <GlassDropdown
            dark
            icon="people-outline"
            label="Assignment Mode"
            value={assignMode}
            options={[
              { label: 'Assign to Worker Batch (4–5 team)', value: 'BATCH', icon: 'people-outline' },
              { label: 'Assign to Individual Worker', value: 'WORKER', icon: 'person-outline' },
            ]}
            onChange={setAssignMode}
          />
          {assignMode === 'BATCH' && batches.length > 0 ? (
            <GlassDropdown
              dark
              icon="layers-outline"
              label="Select Batch"
              value={selectedBatchId}
              options={batches.map((b) => ({
                label: `${b.batchCode} • ${b.name} (${b.memberCount} workers)`,
                value: b.id,
                icon: 'people-outline',
              }))}
              onChange={setSelectedBatchId}
            />
          ) : null}
          {assignMode === 'WORKER' && workers.length > 0 ? (
            <GlassDropdown
              dark
              icon="person-outline"
              label="Select Worker"
              value={selectedWorkerId}
              options={workers.map((w) => ({
                label: `${w.fullName} (${w.jobRole})`,
                value: w.id,
                icon: 'construct-outline',
              }))}
              onChange={setSelectedWorkerId}
            />
          ) : null}
        </GlassDialog>
      ) : null}

      <GlassDialog
        visible={updateModal}
        onClose={() => setUpdateModal(false)}
        title={t('postUpdate')}
        subtitle="Log fabrication progress or report an issue for the workshop."
        confirmLabel="Post"
        onConfirm={handlePostUpdate}
      >
        <AppInput
          dark
          label="Progress Note"
          value={updateMsg}
          onChangeText={setUpdateMsg}
          multiline
          placeholder="Describe work completed..."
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
  platChip: {
    minWidth: 38,
    height: 32,
    borderRadius: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  platChipText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
  },
  receiptMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(22,24,28,0.08)',
  },
  receiptMiniText: {
    color: COLORS.obsidian,
    fontSize: 11,
    fontWeight: '800',
  },
});
