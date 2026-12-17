import React, { useCallback, useEffect, useState } from 'react';
import {
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiFetch } from '../api/client';
import { COLORS } from '../theme/colors';
import {
  Banner,
  EmptyState,
  PrimaryButton,
  SkeletonCard,
  StatusBadge,
} from '../components/UI';
import type { BookingItem } from './CustomerBookingsScreen';

export function ProviderJobsScreen() {
  const [jobs, setJobs] = useState<BookingItem[]>([]);
  const [segment, setSegment] = useState<'active' | 'history'>('active');
  const [selectedJob, setSelectedJob] = useState<BookingItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadJobs = useCallback(async () => {
    setError('');
    try {
      const res = await apiFetch<{ bookings: BookingItem[] }>(
        '/bookings?scope=assigned'
      );
      setJobs(res.bookings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load jobs');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const activeJobs = jobs.filter((j) =>
    ['ACCEPTED', 'IN_PROGRESS'].includes(j.status)
  );
  const historyJobs = jobs.filter((j) =>
    ['COMPLETED', 'CANCELLED'].includes(j.status)
  );
  const visibleJobs = segment === 'active' ? activeJobs : historyJobs;

  async function transitionJob(id: string, action: 'start' | 'complete') {
    setError('');
    setNotice('');
    try {
      await apiFetch(`/bookings/${id}/${action}`, { method: 'PATCH' });
      setNotice(
        action === 'start'
          ? 'Job marked In Progress.'
          : 'Job completed! Great work.'
      );
      setSelectedJob(null);
      await loadJobs();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed');
    }
  }

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadJobs();
            }}
          />
        }
      >
        <Text style={styles.title}>Assigned Jobs & History</Text>
        <Text style={styles.sub}>
          Manage active jobs and review completed assignments
        </Text>

        <View style={styles.segmentRow}>
          <TouchableOpacity
            onPress={() => setSegment('active')}
            style={[
              styles.segmentBtn,
              segment === 'active' && styles.segmentActive,
            ]}
          >
            <Text
              style={[
                styles.segmentText,
                segment === 'active' && styles.segmentTextActive,
              ]}
            >
              Active ({activeJobs.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setSegment('history')}
            style={[
              styles.segmentBtn,
              segment === 'history' && styles.segmentActive,
            ]}
          >
            <Text
              style={[
                styles.segmentText,
                segment === 'history' && styles.segmentTextActive,
              ]}
            >
              History ({historyJobs.length})
            </Text>
          </TouchableOpacity>
        </View>

        {error ? <Banner type="error" message={error} /> : null}
        {notice ? <Banner type="success" message={notice} /> : null}

        {loading ? (
          <>
            <SkeletonCard />
            <SkeletonCard />
          </>
        ) : visibleJobs.length === 0 ? (
          <EmptyState
            icon="construct-outline"
            title={
              segment === 'active' ? 'No active jobs' : 'No job history yet'
            }
            subtitle={
              segment === 'active'
                ? 'Accept incoming requests from the Requests tab.'
                : 'Completed jobs will appear here.'
            }
          />
        ) : (
          visibleJobs.map((job) => (
            <TouchableOpacity
              key={job.id}
              activeOpacity={0.9}
              onPress={() => setSelectedJob(job)}
              style={styles.card}
            >
              <View style={styles.rowBetween}>
                <Text style={styles.cat}>{job.category_name}</Text>
                <StatusBadge status={job.status} />
              </View>
              <Text style={styles.svcName}>{job.service_name}</Text>
              <Text style={styles.meta}>
                {String(job.booking_date).slice(0, 10)} · {job.time_slot}
              </Text>
              <Text style={styles.meta}>
                {job.address_street}, {job.address_city}
              </Text>

              <View style={styles.footer}>
                <Text style={styles.price}>
                  ${Number(job.total_price).toFixed(2)}
                </Text>
                {job.status === 'ACCEPTED' && (
                  <TouchableOpacity
                    onPress={() => transitionJob(job.id, 'start')}
                    style={styles.startBtn}
                  >
                    <Text style={styles.btnText}>Start Job</Text>
                  </TouchableOpacity>
                )}
                {job.status === 'IN_PROGRESS' && (
                  <TouchableOpacity
                    onPress={() => transitionJob(job.id, 'complete')}
                    style={styles.completeBtn}
                  >
                    <Text style={styles.btnText}>Complete Job</Text>
                  </TouchableOpacity>
                )}
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      {/* Job Details Modal */}
      <Modal visible={Boolean(selectedJob)} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>Job Details</Text>
              <TouchableOpacity onPress={() => setSelectedJob(null)}>
                <Ionicons name="close" size={22} color={COLORS.primary} />
              </TouchableOpacity>
            </View>
            {selectedJob && (
              <View style={styles.detailRows}>
                <StatusBadge status={selectedJob.status} />
                <Text style={styles.svcName}>{selectedJob.service_name}</Text>
                <Text style={styles.meta}>
                  Category: {selectedJob.category_name}
                </Text>
                <Text style={styles.meta}>
                  Schedule: {String(selectedJob.booking_date).slice(0, 10)} ·{' '}
                  {selectedJob.time_slot}
                </Text>
                <Text style={styles.meta}>
                  Location: {selectedJob.address_street},{' '}
                  {selectedJob.address_city}
                </Text>
                <Text style={[styles.price, { marginTop: 8 }]}>
                  Job Value: ${Number(selectedJob.total_price).toFixed(2)}
                </Text>
                <View style={{ marginTop: 14 }}>
                  {selectedJob.status === 'ACCEPTED' && (
                    <PrimaryButton
                      title="Start Job"
                      onPress={() => transitionJob(selectedJob.id, 'start')}
                    />
                  )}
                  {selectedJob.status === 'IN_PROGRESS' && (
                    <PrimaryButton
                      title="Complete Job"
                      variant="secondary"
                      onPress={() => transitionJob(selectedJob.id, 'complete')}
                    />
                  )}
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: 16, paddingBottom: 32 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.primary },
  sub: { fontSize: 13, color: COLORS.textMuted, marginBottom: 14 },
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
  },
  segmentActive: { backgroundColor: COLORS.primary },
  segmentText: { fontSize: 12, fontWeight: '700', color: COLORS.textMuted },
  segmentTextActive: { color: '#FFFFFF' },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cat: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.secondary,
    textTransform: 'uppercase',
  },
  svcName: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.primary,
    marginTop: 6,
    marginBottom: 4,
  },
  meta: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderColor: COLORS.border,
  },
  price: { fontSize: 17, fontWeight: '800', color: COLORS.primary },
  startBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  completeBtn: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  btnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: COLORS.primary },
  detailRows: { marginTop: 14, gap: 4 },
});
