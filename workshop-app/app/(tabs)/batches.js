import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { api, extractError } from '../../src/api/client';
import {
  AppButton,
  AppInput,
  Badge,
  Card,
  EmptyState,
  GlassDialog,
  GlassDropdown,
  Screen,
  SectionHeader,
} from '../../src/components/UI';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { COLORS, RADIUS } from '../../src/theme/theme';

export default function BatchesAndTeamScreen() {
  const { isOwner } = useAuth();
  const { t } = useLanguage();

  const [batches, setBatches] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Create/Edit Batch dialog
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [editingBatchId, setEditingBatchId] = useState(null);
  const [batchCode, setBatchCode] = useState('');
  const [batchName, setBatchName] = useState('');
  const [batchSpec, setBatchSpec] = useState('');
  const [leadWorkerId, setLeadWorkerId] = useState(null);
  const [selectedWorkerIds, setSelectedWorkerIds] = useState([]);

  // Create Worker dialog
  const [workerModalOpen, setWorkerModalOpen] = useState(false);
  const [wName, setWName] = useState('');
  const [wMobile, setWMobile] = useState('');
  const [wPassword, setWPassword] = useState('');
  const [wRole, setWRole] = useState('Welder');
  const [wSkills, setWSkills] = useState('');

  const loadData = useCallback(async () => {
    if (!isOwner) {
      setLoading(false);
      return;
    }
    setError('');
    try {
      const [bRes, wRes] = await Promise.all([api.get('/api/batches'), api.get('/api/workers')]);
      setBatches(bRes.data.data || []);
      setWorkers(wRes.data.data || []);
    } catch (err) {
      setError(extractError(err, 'Failed to load batches and workers'));
    } finally {
      setLoading(false);
    }
  }, [isOwner]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  if (!isOwner) {
    return (
      <Screen ambientGlow>
        <EmptyState message="Owner permissions required to manage worker batches and staff accounts." />
      </Screen>
    );
  }

  const openCreateBatch = () => {
    setEditingBatchId(null);
    setBatchCode(`BATCH-${String.fromCharCode(65 + batches.length)}`);
    setBatchName('');
    setBatchSpec('');
    setLeadWorkerId(null);
    setSelectedWorkerIds([]);
    setBatchModalOpen(true);
  };

  const openEditBatch = (batch) => {
    setEditingBatchId(batch.id);
    setBatchCode(batch.batchCode);
    setBatchName(batch.name);
    setBatchSpec(batch.speciality || '');
    setLeadWorkerId(batch.leadWorkerId || null);
    setSelectedWorkerIds((batch.members || []).map((m) => m.id));
    setBatchModalOpen(true);
  };

  const toggleWorkerSelection = (workerId) => {
    setSelectedWorkerIds((prev) =>
      prev.includes(workerId) ? prev.filter((id) => id !== workerId) : [...prev, workerId]
    );
  };

  const handleSaveBatch = async () => {
    if (!batchCode.trim() || !batchName.trim()) {
      setError('Enter both batch code and batch name');
      return;
    }
    setError('');
    try {
      const payload = {
        batchCode: batchCode.trim().toUpperCase(),
        name: batchName.trim(),
        speciality: batchSpec.trim() || null,
        leadWorkerId,
        workerIds: selectedWorkerIds,
        active: true,
      };
      if (editingBatchId) {
        await api.put(`/api/batches/${editingBatchId}`, payload);
      } else {
        await api.post('/api/batches', payload);
      }
      setBatchModalOpen(false);
      await loadData();
    } catch (err) {
      setError(extractError(err, 'Failed to save batch'));
    }
  };

  const handleCreateWorker = async () => {
    if (!wName.trim() || !wMobile.trim() || wPassword.length < 6) {
      setError('Enter worker name, 10-digit mobile, and password (6+ chars)');
      return;
    }
    setError('');
    try {
      await api.post('/api/workers', {
        fullName: wName.trim(),
        mobileNumber: wMobile.trim(),
        password: wPassword,
        jobRole: wRole,
        skills: wSkills.trim() || null,
        preferredLanguage: 'kn',
      });
      setWName('');
      setWMobile('');
      setWPassword('');
      setWSkills('');
      setWorkerModalOpen(false);
      await loadData();
    } catch (err) {
      setError(extractError(err, 'Failed to create worker'));
    }
  };

  return (
    <Screen ambientGlow>
      <View style={styles.header}>
        <View>
          <Text style={styles.kicker}>Owner Management</Text>
          <Text style={styles.title}>Batches & Workers</Text>
        </View>
      </View>

      {error ? (
        <Card style={{ borderColor: COLORS.danger }}>
          <Text style={{ color: COLORS.danger }}>{error}</Text>
        </Card>
      ) : null}

      {loading ? <ActivityIndicator color={COLORS.bronze} size="large" /> : null}

      <SectionHeader
        title={`Work Batches (${batches.length})`}
        actionLabel="+ New Batch"
        onAction={openCreateBatch}
      />
      {batches.length === 0 ? (
        <EmptyState
          message="Group your welders and fabricators into batches of 4–5 workers so jobs can be assigned directly by batch."
          actionLabel="Create First Batch"
          onAction={openCreateBatch}
        />
      ) : (
        batches.map((batch) => (
          <Card key={batch.id} variant="glass" style={{ gap: 10 }}>
            <View style={styles.rowBetween}>
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                <Badge label={batch.batchCode} tone="info" />
                <Text style={styles.cardTitle}>{batch.name}</Text>
              </View>
              <AppButton title="Edit Members" onPress={() => openEditBatch(batch)} variant="secondary" />
            </View>
            <Text style={styles.meta}>
              {batch.speciality || 'General Fabrication'} • {batch.memberCount} workers
              {batch.leadWorkerName ? ` • Lead: ${batch.leadWorkerName}` : ''}
            </Text>
            <View style={styles.chipsWrap}>
              {(batch.members || []).length === 0 ? (
                <Text style={styles.meta}>No workers assigned to this batch yet.</Text>
              ) : (
                batch.members.map((m) => (
                  <View key={m.id} style={styles.memberChip}>
                    <Ionicons name="person-outline" size={12} color={COLORS.bronze} />
                    <Text style={styles.memberChipText}>
                      {m.fullName} • {m.jobRole}
                    </Text>
                  </View>
                ))
              )}
            </View>
          </Card>
        ))
      )}

      <SectionHeader
        title={`${t('workers')} (${workers.length})`}
        actionLabel="+ Add Worker"
        onAction={() => setWorkerModalOpen(true)}
      />
      {workers.length === 0 ? (
        <EmptyState
          message="No workers added yet. Create worker accounts to add them into batches."
          actionLabel="+ Add Worker"
          onAction={() => setWorkerModalOpen(true)}
        />
      ) : (
        workers.map((w) => (
          <Card key={w.id} variant="glass" style={{ gap: 4 }}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>{w.fullName}</Text>
              <Badge label={w.jobRole} tone="success" />
            </View>
            <Text style={styles.meta}>
              {w.mobileNumber} {w.skills ? `• ${w.skills}` : ''}
            </Text>
          </Card>
        ))
      )}

      {/* Batch Create / Edit Dialog */}
      <GlassDialog
        visible={batchModalOpen}
        onClose={() => setBatchModalOpen(false)}
        title={editingBatchId ? `Update ${batchCode}` : 'Create Worker Batch'}
        subtitle="Select 4–5 workers to collaborate on assigned orders."
        confirmLabel={t('save')}
        onConfirm={handleSaveBatch}
      >
        <AppInput dark label="Batch Code" value={batchCode} onChangeText={setBatchCode} placeholder="BATCH-A" />
        <AppInput dark label="Batch Name" value={batchName} onChangeText={setBatchName} placeholder="Batch A — Heavy Gates" />
        <AppInput dark label="Speciality" value={batchSpec} onChangeText={setBatchSpec} placeholder="Sliding Gates & Safety Grills" />
        {workers.length > 0 ? (
          <>
            <GlassDropdown
              dark
              icon="star-outline"
              label="Batch Lead (Optional)"
              value={leadWorkerId}
              options={[
                { label: 'No designated lead', value: null, icon: 'remove-circle-outline' },
                ...workers.map((w) => ({
                  label: `${w.fullName} (${w.jobRole})`,
                  value: w.id,
                  icon: 'person-outline',
                })),
              ]}
              onChange={setLeadWorkerId}
            />
            <Text style={styles.dialogLabel}>
              Select Workers ({selectedWorkerIds.length} selected):
            </Text>
            <View style={styles.workerPickerGrid}>
              {workers.map((w) => {
                const selected = selectedWorkerIds.includes(w.id);
                return (
                  <Pressable
                    key={w.id}
                    onPress={() => toggleWorkerSelection(w.id)}
                    style={[styles.workerPickPill, selected && styles.workerPickPillActive]}
                  >
                    <Ionicons
                      name={selected ? 'checkmark-circle' : 'ellipse-outline'}
                      size={16}
                      color={selected ? '#FFFFFF' : 'rgba(255,255,255,0.65)'}
                    />
                    <Text style={styles.workerPickText}>
                      {w.fullName} ({w.jobRole})
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : (
          <Text style={{ color: 'rgba(255,255,255,0.72)', fontSize: 12 }}>
            Add workers first to populate batch members.
          </Text>
        )}
      </GlassDialog>

      {/* Add Worker Dialog */}
      <GlassDialog
        visible={workerModalOpen}
        onClose={() => setWorkerModalOpen(false)}
        title="Add Workshop Worker"
        subtitle="Creates a Worker login account. Workers cannot log into Owner portal or view prices."
        confirmLabel="Create Worker"
        onConfirm={handleCreateWorker}
      >
        <AppInput dark label={t('fullName')} value={wName} onChangeText={setWName} placeholder="Worker Name" />
        <AppInput dark label={t('mobileNumber')} value={wMobile} onChangeText={setWMobile} keyboardType="phone-pad" placeholder="98XXXXXXXX" />
        <AppInput dark label={t('password')} value={wPassword} onChangeText={setWPassword} secureTextEntry placeholder="Min 6 characters" />
        <GlassDropdown
          dark
          icon="construct-outline"
          label="Job Role"
          value={wRole}
          options={[
            { label: 'Welder', value: 'Welder', icon: 'flame-outline' },
            { label: 'Fabricator', value: 'Fabricator', icon: 'hammer-outline' },
            { label: 'Grinder & Finisher', value: 'Grinder', icon: 'sparkles-outline' },
            { label: 'Installer', value: 'Installer', icon: 'location-outline' },
            { label: 'Supervisor', value: 'Supervisor', icon: 'shield-outline' },
          ]}
          onChange={setWRole}
        />
        <AppInput dark label="Skills" value={wSkills} onChangeText={setWSkills} placeholder="Arc welding, SS TIG polish" />
      </GlassDialog>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  kicker: {
    color: COLORS.bronze,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  title: {
    color: COLORS.text,
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.7,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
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
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  memberChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.bronzeMuted,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  memberChipText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '600',
  },
  dialogLabel: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 12,
    fontWeight: '700',
  },
  workerPickerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  workerPickPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  workerPickPillActive: {
    backgroundColor: COLORS.bronze,
    borderColor: COLORS.bronze,
  },
  workerPickText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
});
