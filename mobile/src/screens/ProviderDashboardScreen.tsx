import React, { useCallback, useEffect, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { apiFetch } from '../api/client';
import { COLORS } from '../theme/colors';
import {
  Banner,
  EmptyState,
  SkeletonCard,
  StatusBadge,
} from '../components/UI';
import type { BookingItem } from './CustomerBookingsScreen';

interface ProviderStats {
  accepted_jobs: number;
  in_progress_jobs: number;
  completed_jobs: number;
  available_requests: number;
  informational_earnings: number;
  average_rating: number;
  provider_status: string;
}

export function ProviderDashboardScreen({
  onAccepted,
}: {
  onAccepted: () => void;
}) {
  const [stats, setStats] = useState<ProviderStats | null>(null);
  const [requests, setRequests] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadData = useCallback(async () => {
    setError('');
    try {
      const [statsRes, reqRes] = await Promise.all([
        apiFetch<{ stats: ProviderStats }>('/provider/stats'),
        apiFetch<{ bookings: BookingItem[] }>('/bookings?scope=available'),
      ]);
      setStats(statsRes.stats);
      setRequests(reqRes.bookings);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load provider dashboard'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleAccept(id: string) {
    setError('');
    setNotice('');
    try {
      await apiFetch(`/bookings/${id}/accept`, { method: 'PATCH' });
      setNotice('Job accepted! Manage it in My Jobs.');
      await loadData();
      onAccepted();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not accept job');
    }
  }

  async function handleDecline(id: string) {
    setError('');
    try {
      await apiFetch(`/bookings/${id}/reject`, { method: 'PATCH' });
      setRequests((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not decline job');
    }
  }

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.scroll}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadData();
          }}
        />
      }
    >
      <Text style={styles.title}>Provider Dashboard</Text>
      <Text style={styles.sub}>Job statistics & incoming requests</Text>

      {stats && stats.provider_status !== 'APPROVED' && (
        <Banner
          type="error"
          message={`Your provider account status is ${stats.provider_status}. An Admin must approve your account before you can accept jobs.`}
        />
      )}

      {error ? <Banner type="error" message={error} /> : null}
      {notice ? <Banner type="success" message={notice} /> : null}

      {stats && (
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Available</Text>
            <Text style={styles.statValue}>{stats.available_requests}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Active Jobs</Text>
            <Text style={styles.statValue}>
              {stats.accepted_jobs + stats.in_progress_jobs}
            </Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Completed</Text>
            <Text style={styles.statValue}>{stats.completed_jobs}</Text>
          </View>
          <View style={[styles.statCard, styles.earningsCard]}>
            <Text style={[styles.statLabel, { color: '#99F6E4' }]}>
              Earnings Summary
            </Text>
            <Text style={[styles.statValue, { color: '#FFFFFF' }]}>
              ${stats.informational_earnings.toFixed(0)}
            </Text>
          </View>
        </View>
      )}

      <Text style={styles.sectionTitle}>
        Incoming Job Requests ({requests.length})
      </Text>

      {loading ? (
        <>
          <SkeletonCard />
          <SkeletonCard />
        </>
      ) : requests.length === 0 ? (
        <EmptyState
          icon="briefcase-outline"
          title="No open requests right now"
          subtitle="Pull down to refresh when new customer bookings arrive."
        />
      ) : (
        requests.map((job) => (
          <View key={job.id} style={styles.jobCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.cat}>{job.category_name}</Text>
              <StatusBadge status={job.status} />
            </View>
            <Text style={styles.jobName}>{job.service_name}</Text>
            <Text style={styles.meta}>
              {String(job.booking_date).slice(0, 10)} · {job.time_slot}
            </Text>
            <Text style={styles.meta}>
              {job.address_street}, {job.address_city}
            </Text>
            <View style={styles.jobFooter}>
              <Text style={styles.price}>
                ${Number(job.total_price).toFixed(2)}
              </Text>
              <View style={styles.actions}>
                <TouchableOpacity
                  onPress={() => handleDecline(job.id)}
                  style={styles.declineBtn}
                >
                  <Text style={styles.declineText}>Decline</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleAccept(job.id)}
                  style={styles.acceptBtn}
                >
                  <Text style={styles.acceptText}>Accept Job</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: 16, paddingBottom: 32 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.primary },
  sub: { fontSize: 13, color: COLORS.textMuted, marginBottom: 14 },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 18,
  },
  statCard: {
    width: '48%',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  earningsCard: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  statLabel: { fontSize: 12, fontWeight: '600', color: COLORS.textMuted },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.primary,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: 10,
  },
  jobCard: {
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
  jobName: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.primary,
    marginTop: 6,
    marginBottom: 4,
  },
  meta: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  jobFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderColor: COLORS.border,
  },
  price: { fontSize: 17, fontWeight: '800', color: COLORS.primary },
  actions: { flexDirection: 'row', gap: 8 },
  declineBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  declineText: { fontSize: 12, fontWeight: '700', color: COLORS.textMuted },
  acceptBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.secondary,
  },
  acceptText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
});
