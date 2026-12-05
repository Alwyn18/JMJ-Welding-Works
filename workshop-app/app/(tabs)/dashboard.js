import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { api, extractError } from '../../src/api/client';
import { WaveBackdrop } from '../../src/components/Artwork';
import {
  AppButton,
  Badge,
  Card,
  EmptyState,
  LanguagePill,
  Screen,
  SectionHeader,
  StatusBadge,
} from '../../src/components/UI';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../../src/theme/theme';

export default function StaffDashboardScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const hasTopNav = Platform.OS === 'web' && width >= 980;
  const { user, isOwner, isWorker } = useAuth();
  const { t } = useLanguage();

  const [dashboard, setDashboard] = useState(null);
  const [batches, setBatches] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setError('');
    try {
      if (isOwner) {
        const [dashRes, batchRes, taskRes] = await Promise.all([
          api.get('/api/dashboard/summary'),
          api.get('/api/batches'),
          api.get('/api/tasks'),
        ]);
        setDashboard(dashRes.data.data);
        setBatches(batchRes.data.data || []);
        setTasks(taskRes.data.data || []);
      } else if (isWorker) {
        const [myBatchRes, taskRes] = await Promise.all([
          api.get('/api/batches/my'),
          api.get('/api/tasks'),
        ]);
        setBatches(myBatchRes.data.data || []);
        setTasks(taskRes.data.data || []);
      }
    } catch (err) {
      setError(extractError(err, 'Failed to load workshop board'));
    } finally {
      setLoading(false);
    }
  }, [isOwner, isWorker]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handleTaskAction = async (taskId, status) => {
    try {
      await api.patch(`/api/tasks/${taskId}/status`, { status });
      await loadData();
    } catch (err) {
      setError(extractError(err, 'Failed to update task'));
    }
  };

  return (
    <Screen ambientGlow>
      {/* Hero Banner */}
      <View style={styles.heroBanner}>
        <WaveBackdrop opacity={0.75} />
        <View style={styles.heroTopRow}>
          <View style={{ flex: 1, minWidth: 0, paddingRight: 8 }}>
            <Text style={styles.heroKicker} numberOfLines={1}>
              {isOwner ? 'OWNER COMMAND CENTER' : 'WORKSHOP BATCH PORTAL'}
            </Text>
            <Text style={styles.heroName} numberOfLines={1}>
              {user ? `Hello, ${user.fullName}` : 'J M J Workshop'}
            </Text>
          </View>
          <View style={styles.heroRight}>
            {!hasTopNav ? <LanguagePill dark /> : null}
            <Badge label={isOwner ? 'OWNER' : 'BATCH WORKER'} dark />
          </View>
        </View>

        <Text style={styles.heroHeadline}>
          {isOwner
            ? 'Orders, Quotations &\nBatch Assignments.'
            : 'Assigned Batches &\nShop Floor Execution.'}
        </Text>
        <Text style={styles.heroSub}>
          {isOwner
            ? 'Manage customer quotes, group workers into batches of 4–5, and track fabrication quality.'
            : 'View your batch team, assigned fabrication jobs, customer site details, and log progress updates.'}
        </Text>
      </View>

      {loading ? <ActivityIndicator color={COLORS.bronze} size="large" /> : null}
      {error ? (
        <Card style={{ borderColor: COLORS.danger }}>
          <Text style={{ color: COLORS.danger }}>{error}</Text>
        </Card>
      ) : null}

      {/* OWNER VIEW */}
      {isOwner && dashboard ? (
        <>
          <SectionHeader
            title="Live Pipeline"
            actionLabel="Open Workspace"
            onAction={() => router.push('/(tabs)/orders')}
          />
          <View style={styles.kpiGrid}>
            <KpiCard label="Open Enquiries" value={dashboard.openEnquiries} dark onPress={() => router.push('/(tabs)/orders')} />
            <KpiCard label="Pending Quotes" value={dashboard.pendingQuotations} onPress={() => router.push('/(tabs)/orders')} />
            <KpiCard label="Active Orders" value={dashboard.activeOrders} onPress={() => router.push('/(tabs)/orders')} />
            <KpiCard label="Approvals Needed" value={dashboard.pendingTaskApprovals} onPress={() => router.push('/(tabs)/orders')} />
          </View>

          <SectionHeader
            title={`Work Batches (${batches.length})`}
            actionLabel="Manage Batches"
            onAction={() => router.push('/(tabs)/batches')}
          />
          {batches.length === 0 ? (
            <EmptyState
              message="No worker batches created yet. Group workers into batches of 4–5 to assign jobs cleanly."
              actionLabel="Create First Batch"
              onAction={() => router.push('/(tabs)/batches')}
            />
          ) : (
            <View style={styles.grid}>
              {batches.map((b) => (
                <Card key={b.id} variant="glass" style={styles.batchCard} onPress={() => router.push('/(tabs)/batches')}>
                  <View style={styles.rowBetween}>
                    <Badge label={b.batchCode} tone="info" />
                    <Text style={styles.memberCount}>{b.memberCount} workers</Text>
                  </View>
                  <Text style={styles.cardTitle}>{b.name}</Text>
                  <Text style={styles.meta}>
                    {b.speciality || 'General Fabrication'}
                    {b.leadWorkerName ? ` • Lead: ${b.leadWorkerName}` : ''}
                  </Text>
                </Card>
              ))}
            </View>
          )}

          {tasks.filter((tk) => tk.status === 'PENDING_OWNER_APPROVAL').length > 0 ? (
            <>
              <SectionHeader title="Ready for Your Approval" />
              {tasks
                .filter((tk) => tk.status === 'PENDING_OWNER_APPROVAL')
                .map((task) => (
                  <Card key={task.id} variant="glass" style={{ gap: 8 }}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.code}>{task.orderNumber}</Text>
                      <StatusBadge status={task.status} />
                    </View>
                    <Text style={styles.cardTitle}>{task.title}</Text>
                    <Text style={styles.meta}>
                      {task.assignedBatchName
                        ? `Batch: ${task.assignedBatchCode} • ${task.assignedBatchName}`
                        : `Worker: ${task.assignedWorkerName || 'Assigned'}`}
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <AppButton
                        title="Approve Work"
                        onPress={() => handleTaskAction(task.id, 'APPROVED')}
                        variant="obsidian"
                        style={{ flex: 1 }}
                      />
                      <AppButton
                        title="Open Order"
                        onPress={() => router.push(`/order/${task.orderId}`)}
                        variant="secondary"
                        style={{ flex: 1 }}
                      />
                    </View>
                  </Card>
                ))}
            </>
          ) : null}
        </>
      ) : null}

      {/* WORKER VIEW (Strict Batch & Task isolation — ZERO cost/pricing fields) */}
      {isWorker ? (
        <>
          <SectionHeader title={`My Batches (${batches.length})`} />
          {batches.length === 0 ? (
            <Card variant="glass">
              <Text style={styles.meta}>
                You have not been added to a batch yet. Ask the owner to assign your batch.
              </Text>
            </Card>
          ) : (
            <View style={styles.grid}>
              {batches.map((b) => (
                <Card key={b.id} variant="glass" style={{ gap: 8 }}>
                  <View style={styles.rowBetween}>
                    <Badge label={b.batchCode} tone="info" />
                    <Text style={styles.memberCount}>{b.memberCount} members</Text>
                  </View>
                  <Text style={styles.cardTitle}>{b.name}</Text>
                  {b.speciality ? <Text style={styles.meta}>{b.speciality}</Text> : null}
                  {b.leadWorkerName ? (
                    <Text style={styles.meta}>Batch Lead: {b.leadWorkerName}</Text>
                  ) : null}
                  <View style={styles.teamChips}>
                    {(b.members || []).map((m) => (
                      <View key={m.id} style={styles.teamChip}>
                        <Ionicons name="person-outline" size={12} color={COLORS.bronze} />
                        <Text style={styles.teamChipText}>
                          {m.fullName} ({m.jobRole})
                        </Text>
                      </View>
                    ))}
                  </View>
                </Card>
              ))}
            </View>
          )}

          <SectionHeader
            title={`Assigned Batch Work (${tasks.length})`}
            actionLabel="All Assigned Orders"
            onAction={() => router.push('/(tabs)/orders')}
          />
          {!loading && tasks.length === 0 ? (
            <EmptyState message="No fabrication tasks assigned to your batch yet." />
          ) : (
            tasks.map((task) => {
              const specs = task.approvedSpecifications || {};
              return (
                <Card
                  key={task.id}
                  variant="glass"
                  onPress={() => router.push(`/order/${task.orderId}`)}
                  style={{ gap: 8 }}
                >
                  <View style={styles.rowBetween}>
                    <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                      <Text style={styles.code}>{task.orderNumber}</Text>
                      {task.assignedBatchCode ? <Badge label={task.assignedBatchCode} tone="info" /> : null}
                    </View>
                    <StatusBadge status={task.status} />
                  </View>

                  <Text style={styles.cardTitle}>{task.title}</Text>
                  <Text style={styles.meta}>Order: {task.orderTitle}</Text>

                  {/* Customer Contact & Delivery Site Info */}
                  <View style={styles.customerBox}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.customerName}>
                        Customer: {task.customerName || 'Client'}
                      </Text>
                      {task.customerMobile ? (
                        <Text style={styles.customerPhone}>{task.customerMobile}</Text>
                      ) : null}
                    </View>
                    {specs.siteAddressText ? (
                      <Text style={styles.meta}>Site: {specs.siteAddressText}</Text>
                    ) : null}
                    {specs.materialName || specs.finishingPreference ? (
                      <Text style={styles.meta}>
                        Specs: {specs.materialName || specs.materialCode || 'Custom'}
                        {specs.finishingPreference ? ` • ${specs.finishingPreference}` : ''}
                        {specs.quantity ? ` • Qty: ${specs.quantity}` : ''}
                      </Text>
                    ) : null}
                  </View>

                  {task.ownerInstructions ? (
                    <Text style={styles.instructions}>Instructions: {task.ownerInstructions}</Text>
                  ) : null}

                  <View style={styles.actionRow}>
                    {task.status === 'ASSIGNED' ? (
                      <AppButton
                        title={t('startWork')}
                        onPress={() => handleTaskAction(task.id, 'IN_PROGRESS')}
                        variant="obsidian"
                        style={{ flex: 1 }}
                      />
                    ) : null}
                    {task.status === 'IN_PROGRESS' ? (
                      <>
                        <AppButton
                          title={t('markComplete')}
                          onPress={() => handleTaskAction(task.id, 'PENDING_OWNER_APPROVAL')}
                          variant="obsidian"
                          style={{ flex: 1 }}
                        />
                        <AppButton
                          title={t('reportIssue')}
                          onPress={() => handleTaskAction(task.id, 'ISSUE_REPORTED')}
                          variant="danger"
                          style={{ flex: 1 }}
                        />
                      </>
                    ) : null}
                  </View>
                </Card>
              );
            })
          )}
        </>
      ) : null}
    </Screen>
  );
}

function KpiCard({ label, value, dark, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.kpiTile,
        dark
          ? { backgroundColor: COLORS.obsidian, borderColor: 'rgba(255,255,255,0.12)' }
          : { backgroundColor: COLORS.surfaceGlass, borderColor: COLORS.borderGlass },
      ]}
    >
      <Text style={[styles.kpiValue, dark && { color: COLORS.gold }]}>{value ?? 0}</Text>
      <Text style={[styles.kpiLabel, dark && { color: COLORS.textMutedOnDark }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  heroBanner: {
    backgroundColor: COLORS.obsidian,
    borderRadius: 28,
    padding: 22,
    gap: 10,
    overflow: 'hidden',
    ...SHADOWS.hero,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  heroKicker: {
    color: COLORS.gold,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  heroName: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
    marginTop: 2,
  },
  heroRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heroHeadline: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.7,
    lineHeight: 34,
    marginTop: 4,
  },
  heroSub: {
    color: COLORS.textMutedOnDark,
    fontSize: 13,
    lineHeight: 19,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  kpiTile: {
    width: '48.2%',
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: 16,
    gap: 4,
    ...SHADOWS.soft,
  },
  kpiValue: {
    color: COLORS.text,
    fontSize: 26,
    fontWeight: '800',
  },
  kpiLabel: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  grid: {
    gap: 12,
  },
  batchCard: {
    gap: 6,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  code: {
    color: COLORS.bronze,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  memberCount: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  cardTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
  },
  meta: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
  teamChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  teamChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.bronzeMuted,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  teamChipText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '600',
  },
  customerBox: {
    backgroundColor: 'rgba(22, 24, 28, 0.04)',
    borderRadius: RADIUS.md,
    padding: 10,
    gap: 4,
  },
  customerName: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
  },
  customerPhone: {
    color: COLORS.bronze,
    fontSize: 13,
    fontWeight: '700',
  },
  instructions: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontStyle: 'italic',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
});
