import React, { useEffect, useState } from 'react';
import {
  Image,
  Modal,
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
import { Banner, PrimaryButton } from '../components/UI';
import type { ServiceItem } from './CustomerHomeScreen';

interface Address {
  id: string;
  label: string;
  street: string;
  city: string;
  state: string;
  postal_code: string;
}

const TIME_SLOTS = [
  '09:00-10:00',
  '11:00-12:00',
  '14:00-15:00',
  '16:00-17:00',
  '18:00-19:00',
];

function getCalendarDays() {
  const result: { iso: string; weekday: string; day: string; month: string }[] =
    [];
  for (let i = 1; i <= 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    result.push({
      iso: d.toISOString().slice(0, 10),
      weekday: d.toLocaleDateString('en-US', { weekday: 'short' }),
      day: String(d.getDate()),
      month: d.toLocaleDateString('en-US', { month: 'short' }),
    });
  }
  return result;
}

export function ServiceDetailModal({
  service,
  defaultAddressId,
  onClose,
  onBookingCreated,
}: {
  service: ServiceItem;
  defaultAddressId?: string;
  onClose: () => void;
  onBookingCreated: () => void;
}) {
  const calendarDays = getCalendarDays();
  const [step, setStep] = useState<'detail' | 'booking'>('detail');
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>(
    defaultAddressId || ''
  );
  const [showNewAddress, setShowNewAddress] = useState(false);
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [stateCode, setStateCode] = useState('');
  const [postalCode, setPostalCode] = useState('');

  const [bookingDate, setBookingDate] = useState(calendarDays[0].iso);
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch<{ addresses: Address[] }>('/addresses')
      .then((res) => {
        setAddresses(res.addresses);
        if (res.addresses.length > 0 && !defaultAddressId) {
          setSelectedAddressId(res.addresses[0].id);
        } else if (res.addresses.length === 0) {
          setShowNewAddress(true);
        }
      })
      .catch(() => setShowNewAddress(true));
  }, [defaultAddressId]);

  const selectedAddressObj = addresses.find((a) => a.id === selectedAddressId);

  async function handleConfirm() {
    setError('');
    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        service_id: service.id,
        booking_date: bookingDate,
        time_slot: timeSlot,
        notes: notes.trim() || undefined,
      };

      if (showNewAddress || !selectedAddressId) {
        if (
          !street.trim() ||
          !city.trim() ||
          !stateCode.trim() ||
          !postalCode.trim()
        ) {
          setError('Please fill in all address fields.');
          setSubmitting(false);
          return;
        }
        payload.address = {
          label: 'Home',
          street: street.trim(),
          city: city.trim(),
          state: stateCode.trim(),
          postal_code: postalCode.trim(),
        };
      } else {
        payload.address_id = selectedAddressId;
      }

      await apiFetch('/bookings', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      onBookingCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => (step === 'booking' ? setStep('detail') : onClose())}
            style={styles.headerBtn}
          >
            <Ionicons
              name={step === 'booking' ? 'arrow-back' : 'close'}
              size={22}
              color={COLORS.primary}
            />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {step === 'detail' ? 'Service Details' : 'Schedule Booking'}
          </Text>
          <View style={{ width: 32 }} />
        </View>

        {step === 'detail' ? (
          <>
            <ScrollView contentContainerStyle={styles.detailScroll}>
              {service.image_url ? (
                <Image
                  source={{ uri: service.image_url }}
                  style={styles.heroImg}
                />
              ) : (
                <View style={styles.heroFallback}>
                  <Ionicons
                    name="sparkles"
                    size={48}
                    color={COLORS.secondary}
                  />
                </View>
              )}

              <View style={styles.detailBody}>
                <View style={styles.rowBetween}>
                  <View style={styles.catBadge}>
                    <Text style={styles.catBadgeText}>
                      {service.category_name}
                    </Text>
                  </View>
                  <View style={styles.ratingBadge}>
                    <Ionicons name="star" size={14} color="#F59E0B" />
                    <Text style={styles.ratingText}>
                      {service.avg_rating > 0
                        ? `${service.avg_rating.toFixed(1)} (${service.review_count})`
                        : 'New Service'}
                    </Text>
                  </View>
                </View>

                <Text style={styles.detailTitle}>{service.name}</Text>
                <Text style={styles.detailDesc}>{service.description}</Text>

                <View style={styles.metricsRow}>
                  <View style={styles.metricBox}>
                    <Ionicons
                      name="pricetag-outline"
                      size={18}
                      color={COLORS.secondary}
                    />
                    <Text style={styles.metricVal}>
                      ${service.price.toFixed(2)}
                    </Text>
                    <Text style={styles.metricLbl}>Fixed Price</Text>
                  </View>
                  <View style={styles.metricBox}>
                    <Ionicons
                      name="time-outline"
                      size={18}
                      color={COLORS.secondary}
                    />
                    <Text style={styles.metricVal}>
                      {service.duration_minutes} mins
                    </Text>
                    <Text style={styles.metricLbl}>Est. Duration</Text>
                  </View>
                </View>

                <View style={styles.trustCard}>
                  <Text style={styles.trustHeading}>HomeEase Guarantee</Text>
                  <View style={styles.trustItem}>
                    <Ionicons
                      name="shield-checkmark"
                      size={16}
                      color={COLORS.secondary}
                    />
                    <Text style={styles.trustText}>
                      Background-verified & trained professionals
                    </Text>
                  </View>
                  <View style={styles.trustItem}>
                    <Ionicons
                      name="checkmark-circle"
                      size={16}
                      color={COLORS.secondary}
                    />
                    <Text style={styles.trustText}>
                      Upfront pricing with zero hidden charges
                    </Text>
                  </View>
                  <View style={styles.trustItem}>
                    <Ionicons
                      name="calendar"
                      size={16}
                      color={COLORS.secondary}
                    />
                    <Text style={styles.trustText}>
                      Free cancellation while booking is pending
                    </Text>
                  </View>
                </View>
              </View>
            </ScrollView>

            <View style={styles.bottomBar}>
              <View>
                <Text style={styles.bottomLbl}>Total</Text>
                <Text style={styles.bottomPrice}>
                  ${service.price.toFixed(2)}
                </Text>
              </View>
              <View style={{ flex: 1, marginLeft: 16 }}>
                <PrimaryButton
                  title="Book Now"
                  variant="secondary"
                  onPress={() => setStep('booking')}
                />
              </View>
            </View>
          </>
        ) : (
          <ScrollView contentContainerStyle={styles.body}>
            {error ? <Banner type="error" message={error} /> : null}

            <View style={styles.rowBetween}>
              <Text style={styles.sectionLabel}>1. Service Address</Text>
              {addresses.length > 0 && (
                <TouchableOpacity
                  onPress={() => setShowNewAddress(!showNewAddress)}
                >
                  <Text style={styles.linkText}>
                    {showNewAddress ? 'Use Saved Address' : '+ Add New Address'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {!showNewAddress &&
              addresses.map((addr) => (
                <TouchableOpacity
                  key={addr.id}
                  onPress={() => setSelectedAddressId(addr.id)}
                  style={[
                    styles.optionCard,
                    selectedAddressId === addr.id && styles.optionCardActive,
                  ]}
                >
                  <Text style={styles.optionTitle}>{addr.label}</Text>
                  <Text style={styles.optionSub}>
                    {addr.street}, {addr.city}, {addr.state} {addr.postal_code}
                  </Text>
                </TouchableOpacity>
              ))}

            {showNewAddress && (
              <View style={styles.addressForm}>
                <TextInput
                  value={street}
                  onChangeText={setStreet}
                  placeholder="Street address"
                  style={styles.input}
                />
                <View style={styles.row}>
                  <TextInput
                    value={city}
                    onChangeText={setCity}
                    placeholder="City"
                    style={[styles.input, { flex: 1 }]}
                  />
                  <TextInput
                    value={stateCode}
                    onChangeText={setStateCode}
                    placeholder="State"
                    style={[styles.input, { width: 78 }]}
                  />
                  <TextInput
                    value={postalCode}
                    onChangeText={setPostalCode}
                    placeholder="ZIP"
                    style={[styles.input, { width: 88 }]}
                  />
                </View>
              </View>
            )}

            <Text style={styles.sectionLabel}>2. Select Date</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
            >
              {calendarDays.map((d) => {
                const active = bookingDate === d.iso;
                return (
                  <TouchableOpacity
                    key={d.iso}
                    onPress={() => setBookingDate(d.iso)}
                    style={[styles.calCard, active && styles.calCardActive]}
                  >
                    <Text
                      style={[
                        styles.calWeekday,
                        active && { color: '#99F6E4' },
                      ]}
                    >
                      {d.weekday}
                    </Text>
                    <Text
                      style={[styles.calDay, active && { color: '#FFFFFF' }]}
                    >
                      {d.day}
                    </Text>
                    <Text
                      style={[styles.calMonth, active && { color: '#CBD5E1' }]}
                    >
                      {d.month}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={styles.sectionLabel}>3. Available Time Slot</Text>
            <View style={styles.slotGrid}>
              {TIME_SLOTS.map((slot) => (
                <TouchableOpacity
                  key={slot}
                  onPress={() => setTimeSlot(slot)}
                  style={[styles.chip, timeSlot === slot && styles.chipActive]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      timeSlot === slot && styles.chipTextActive,
                    ]}
                  >
                    {slot}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.sectionLabel}>4. Notes (Optional)</Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Gate code, parking instructions, etc."
              multiline
              style={[styles.input, { minHeight: 68 }]}
            />

            {/* Booking Summary */}
            <View style={styles.summaryBox}>
              <Text style={styles.summaryHeading}>Booking Summary</Text>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryKey}>Service</Text>
                <Text style={styles.summaryVal}>{service.name}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryKey}>Date & Time</Text>
                <Text style={styles.summaryVal}>
                  {bookingDate} · {timeSlot}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryKey}>Location</Text>
                <Text style={styles.summaryVal} numberOfLines={1}>
                  {showNewAddress
                    ? street || 'New address'
                    : selectedAddressObj?.street || 'Selected address'}
                </Text>
              </View>
              <View style={[styles.summaryRow, styles.summaryTotal]}>
                <Text style={styles.totalKey}>Total Payable</Text>
                <Text style={styles.totalVal}>
                  ${service.price.toFixed(2)}
                </Text>
              </View>
            </View>

            <PrimaryButton
              title="Confirm Booking"
              variant="secondary"
              onPress={handleConfirm}
              loading={submitting}
            />
          </ScrollView>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
  },
  headerBtn: { width: 32, alignItems: 'flex-start' },
  headerTitle: { fontSize: 17, fontWeight: '800', color: COLORS.primary },
  detailScroll: { paddingBottom: 24 },
  heroImg: { width: '100%', height: 240 },
  heroFallback: {
    width: '100%',
    height: 200,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailBody: { padding: 18 },
  catBadge: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  catBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.secondary,
    textTransform: 'uppercase',
  },
  ratingBadge: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  ratingText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  detailTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.primary,
    marginTop: 12,
  },
  detailDesc: {
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.textMuted,
    marginTop: 8,
  },
  metricsRow: { flexDirection: 'row', gap: 12, marginTop: 18 },
  metricBox: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  metricVal: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.primary,
    marginTop: 6,
  },
  metricLbl: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  trustCard: {
    marginTop: 18,
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  trustHeading: { fontSize: 14, fontWeight: '800', color: COLORS.primary },
  trustItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  trustText: { fontSize: 13, color: COLORS.textMuted },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderColor: COLORS.border,
  },
  bottomLbl: { fontSize: 11, color: COLORS.textMuted, fontWeight: '600' },
  bottomPrice: { fontSize: 20, fontWeight: '900', color: COLORS.primary },
  body: { padding: 16, paddingBottom: 36 },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primary,
    marginTop: 12,
    marginBottom: 8,
  },
  linkText: { fontSize: 12, fontWeight: '700', color: COLORS.secondary },
  optionCard: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
  },
  optionCardActive: {
    borderColor: COLORS.secondary,
    backgroundColor: COLORS.accent,
  },
  optionTitle: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  optionSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  addressForm: { gap: 8 },
  row: { flexDirection: 'row', gap: 8 },
  input: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: COLORS.text,
  },
  chipRow: { gap: 8, paddingBottom: 4 },
  calCard: {
    width: 64,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  calCardActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  calWeekday: { fontSize: 11, fontWeight: '700', color: COLORS.textMuted },
  calDay: { fontSize: 18, fontWeight: '900', color: COLORS.primary, marginVertical: 2 },
  calMonth: { fontSize: 10, fontWeight: '600', color: COLORS.textMuted },
  slotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: { fontSize: 12, fontWeight: '700', color: COLORS.textMuted },
  chipTextActive: { color: '#FFFFFF' },
  summaryBox: {
    marginTop: 18,
    marginBottom: 16,
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  summaryHeading: { fontSize: 14, fontWeight: '800', color: COLORS.primary },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  summaryKey: { fontSize: 12, color: COLORS.textMuted },
  summaryVal: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
    flexShrink: 1,
    textAlign: 'right',
  },
  summaryTotal: {
    paddingTop: 8,
    marginTop: 4,
    borderTopWidth: 1,
    borderColor: COLORS.border,
  },
  totalKey: { fontSize: 14, fontWeight: '800', color: COLORS.primary },
  totalVal: { fontSize: 17, fontWeight: '900', color: COLORS.secondary },
});
