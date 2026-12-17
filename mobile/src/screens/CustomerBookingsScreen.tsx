import React, { useCallback, useEffect, useState } from 'react';
import {
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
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

export interface BookingItem {
  id: string;
  service_name: string;
  category_name: string;
  booking_date: string;
  time_slot: string;
  status: 'PENDING' | 'ACCEPTED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  total_price: number;
  provider_name?: string | null;
  address_street: string;
  address_city: string;
  review_id?: string | null;
  review_rating?: number | null;
}

const STEPS = ['PENDING', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED'];

export function CustomerBookingsScreen() {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [segment, setSegment] = useState<'upcoming' | 'history'>('upcoming');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reviewTarget, setReviewTarget] = useState<BookingItem | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadBookings = useCallback(async () => {
    setError('');
    try {
      const res = await apiFetch<{ bookings: BookingItem[] }>('/bookings');
      setBookings(res.bookings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load bookings');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const upcomingBookings = bookings.filter((b) =>
    ['PENDING', 'ACCEPTED', 'IN_PROGRESS'].includes(b.status)
  );
  const historyBookings = bookings.filter((b) =>
    ['COMPLETED', 'CANCELLED'].includes(b.status)
  );
  const visibleBookings =
    segment === 'upcoming' ? upcomingBookings : historyBookings;

  async function handleCancel(id: string) {
    setError('');
    setNotice('');
    try {
      await apiFetch(`/bookings/${id}/cancel`, {
        method: 'PATCH',
        body: JSON.stringify({ reason: 'Cancelled by customer' }),
      });
      setNotice('Booking cancelled.');
      await loadBookings();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not cancel booking');
    }
  }

  async function submitReview() {
    if (!reviewTarget) return;
    setSubmitting(true);
    setError('');
    setNotice('');
    try {
      await apiFetch('/reviews', {
        method: 'POST',
        body: JSON.stringify({
          booking_id: reviewTarget.id,
          rating,
          comment: comment.trim() || undefined,
        }),
      });
      setReviewTarget(null);
      setComment('');
      setRating(5);
      setNotice('Thank you! Your review has been submitted.');
      await loadBookings();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Review submission failed');
    } finally {
      setSubmitting(false);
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
              loadBookings();
            }}
          />
        }
      >
        <Text style={styles.pageTitle}>My Bookings</Text>
        <Text style={styles.pageSub}>
          Track live progress, cancel pending requests, or rate completed jobs
        </Text>

        <View style={styles.segmentRow}>
          <TouchableOpacity
            onPress={() => setSegment('upcoming')}
            style={[
              styles.segmentBtn,
              segment === 'upcoming' && styles.segmentActive,
            ]}
          >
            <Text
              style={[
                styles.segmentText,
                segment === 'upcoming' && styles.segmentTextActive,
              ]}
            >
              Upcoming ({upcomingBookings.length})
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
              History ({historyBookings.length})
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
        ) : visibleBookings.length === 0 ? (
          <EmptyState
            icon="calendar-outline"
            title={
              segment === 'upcoming'
                ? 'No upcoming bookings'
                : 'No past bookings yet'
            }
            subtitle={
              segment === 'upcoming'
                ? 'Explore services to schedule your next home visit.'
                : 'Completed and cancelled bookings will appear here.'
            }
          />
        ) : (
          visibleBookings.map((b) => {
            const stepIdx = STEPS.indexOf(b.status);
            return (
              <View key={b.id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cat}>{b.category_name}</Text>
                  <StatusBadge status={b.status} />
                </View>
                <Text style={styles.svcName}>{b.service_name}</Text>
                <Text style={styles.meta}>
                  {String(b.booking_date).slice(0, 10)} · {b.time_slot}
                </Text>
                <Text style={styles.meta}>
                  {b.address_street}, {b.address_city}
                </Text>
                <Text style={styles.meta}>
                  Provider: {b.provider_name || 'Awaiting assignment'}
                </Text>

                {b.status === 'CANCELLED' ? (
                  <View style={styles.cancelledBanner}>
                    <Ionicons
                      name="close-circle"
                      size={15}
                      color={COLORS.danger}
                    />
                    <Text style={styles.cancelledText}>
                      This booking was cancelled
                    </Text>
                  </View>
                ) : (
                  <View style={styles.tracker}>
                    {STEPS.map((step, i) => (
                      <View key={step} style={styles.stepItem}>
                        <View
                          style={[
                            styles.stepDot,
                            i <= stepIdx && styles.stepDotDone,
                          ]}
                        />
                        <Text
                          style={[
                            styles.stepLabel,
                            i <= stepIdx && styles.stepLabelDone,
                          ]}
                        >
                          {step.replace('_', ' ')}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}

                <View style={styles.footer}>
                  <Text style={styles.price}>
                    ${Number(b.total_price).toFixed(2)}
                  </Text>

                  {b.status === 'PENDING' && (
                    <TouchableOpacity
                      onPress={() => handleCancel(b.id)}
                      style={styles.cancelBtn}
                    >
                      <Text style={styles.cancelText}>Cancel Booking</Text>
                    </TouchableOpacity>
                  )}

                  {b.status === 'COMPLETED' && !b.review_id && (
                    <TouchableOpacity
                      onPress={() => setReviewTarget(b)}
                      style={styles.reviewBtn}
                    >
                      <Text style={styles.reviewText}>Leave Review</Text>
                    </TouchableOpacity>
                  )}

                  {b.review_id && (
                    <View style={styles.reviewedPill}>
                      <Ionicons name="star" size={13} color="#F59E0B" />
                      <Text style={styles.reviewedText}>
                        Rated {b.review_rating}/5
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      <Modal visible={Boolean(reviewTarget)} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Rate Your Experience</Text>
            <Text style={styles.modalSub}>{reviewTarget?.service_name}</Text>

            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity key={star} onPress={() => setRating(star)}>
                  <Ionicons
                    name={star <= rating ? 'star' : 'star-outline'}
                    size={32}
                    color="#F59E0B"
                  />
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              value={comment}
              onChangeText={setComment}
              placeholder="Share feedback about the provider..."
              multiline
              style={styles.reviewInput}
            />

            <View style={styles.modalActions}>
              <View style={{ flex: 1 }}>
                <PrimaryButton
                  title="Close"
                  variant="outline"
                  onPress={() => setReviewTarget(null)}
                />
              </View>
              <View style={{ flex: 1 }}>
                <PrimaryButton
                  title="Submit"
                  variant="secondary"
                  loading={submitting}
                  onPress={submitReview}
                />
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: 16, paddingBottom: 32 },
  pageTitle: { fontSize: 22, fontWeight: '800', color: COLORS.primary },
  pageSub: { fontSize: 13, color: COLORS.textMuted, marginBottom: 14 },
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
  cancelledBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    padding: 10,
    borderRadius: 10,
    backgroundColor: COLORS.dangerSoft,
  },
  cancelledText: { fontSize: 12, fontWeight: '700', color: COLORS.danger },
  tracker: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderColor: COLORS.border,
  },
  stepItem: { alignItems: 'center', flex: 1 },
  stepDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#CBD5E1',
    marginBottom: 4,
  },
  stepDotDone: { backgroundColor: COLORS.secondary },
  stepLabel: { fontSize: 9, color: COLORS.textMuted, fontWeight: '600' },
  stepLabelDone: { color: COLORS.primary, fontWeight: '800' },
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
  cancelBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.dangerSoft,
  },
  cancelText: { fontSize: 12, fontWeight: '700', color: COLORS.danger },
  reviewBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.secondary,
  },
  reviewText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
  reviewedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFBEB',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  reviewedText: { fontSize: 12, fontWeight: '700', color: '#B45309' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 20,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: COLORS.primary },
  modalSub: { fontSize: 13, color: COLORS.textMuted, marginTop: 2 },
  starsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginVertical: 16,
  },
  reviewInput: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 12,
    minHeight: 80,
    fontSize: 13,
    marginBottom: 14,
  },
  modalActions: { flexDirection: 'row', gap: 10 },
});
