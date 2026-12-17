import React, { useCallback, useEffect, useState } from 'react';
import {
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
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../theme/colors';
import { Banner, PrimaryButton, StatusBadge } from '../components/UI';
import type { AddressItem } from './CustomerHomeScreen';

export function ProfileScreen({
  onOpenBookings,
}: {
  onOpenBookings?: () => void;
}) {
  const { user, logout } = useAuth();
  const [addresses, setAddresses] = useState<AddressItem[]>([]);
  const [bookingCount, setBookingCount] = useState(0);
  const [addModal, setAddModal] = useState(false);
  const [label, setLabel] = useState('Home');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [stateCode, setStateCode] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const isCustomer = user?.role === 'CUSTOMER';

  const loadProfileData = useCallback(async () => {
    try {
      const [addrRes, bookRes] = await Promise.all([
        isCustomer
          ? apiFetch<{ addresses: AddressItem[] }>('/addresses')
          : Promise.resolve({ addresses: [] }),
        apiFetch<{ bookings: unknown[] }>('/bookings'),
      ]);
      setAddresses(addrRes.addresses);
      setBookingCount(bookRes.bookings.length);
    } catch {
      // ignore initial fetch failure
    }
  }, [isCustomer]);

  useEffect(() => {
    loadProfileData();
  }, [loadProfileData]);

  async function handleAddAddress() {
    if (!street.trim() || !city.trim() || !stateCode.trim() || !postalCode.trim()) {
      setError('All address fields are required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await apiFetch('/addresses', {
        method: 'POST',
        body: JSON.stringify({
          label: label.trim() || 'Home',
          street: street.trim(),
          city: city.trim(),
          state: stateCode.trim(),
          postal_code: postalCode.trim(),
        }),
      });
      setAddModal(false);
      setStreet('');
      setCity('');
      setStateCode('');
      setPostalCode('');
      await loadProfileData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save address');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteAddress(id: string) {
    try {
      await apiFetch(`/addresses/${id}`, { method: 'DELETE' });
      await loadProfileData();
    } catch {
      // ignore
    }
  }

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.container}
    >
      <View style={styles.card}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={28} color={COLORS.secondary} />
        </View>
        <Text style={styles.name}>{user?.name}</Text>
        <Text style={styles.email}>{user?.email}</Text>
        {user?.phone ? (
          <Text style={styles.phone}>{user.phone}</Text>
        ) : null}
        <View style={styles.badges}>
          <StatusBadge status={user?.role || 'CUSTOMER'} />
          {user?.role === 'PROVIDER' && user?.provider_status && (
            <StatusBadge status={user.provider_status} />
          )}
        </View>
        {user?.specialty && (
          <Text style={styles.specialty}>Specialty: {user.specialty}</Text>
        )}
      </View>

      {isCustomer && (
        <>
          <TouchableOpacity
            onPress={onOpenBookings}
            style={styles.historyCard}
          >
            <View style={styles.row}>
              <Ionicons name="calendar" size={20} color={COLORS.secondary} />
              <View style={{ marginLeft: 12 }}>
                <Text style={styles.sectionTitle}>Booking History</Text>
                <Text style={styles.subText}>
                  {bookingCount} total bookings placed
                </Text>
              </View>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={COLORS.textMuted}
            />
          </TouchableOpacity>

          <View style={styles.addrSection}>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>Saved Addresses</Text>
              <TouchableOpacity onPress={() => setAddModal(true)}>
                <Text style={styles.addLink}>+ Add Address</Text>
              </TouchableOpacity>
            </View>
            {addresses.length === 0 ? (
              <Text style={styles.emptyText}>No saved addresses yet.</Text>
            ) : (
              addresses.map((addr) => (
                <View key={addr.id} style={styles.addrRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.addrLabel}>{addr.label}</Text>
                    <Text style={styles.subText}>
                      {addr.street}, {addr.city}, {addr.state} {addr.postal_code}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => handleDeleteAddress(addr.id)}
                  >
                    <Ionicons
                      name="trash-outline"
                      size={18}
                      color={COLORS.danger}
                    />
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
        </>
      )}

      <View style={{ marginTop: 20 }}>
        <PrimaryButton title="Sign Out" variant="danger" onPress={logout} />
      </View>

      <Modal visible={addModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>Add New Address</Text>
              <TouchableOpacity onPress={() => setAddModal(false)}>
                <Ionicons name="close" size={22} color={COLORS.primary} />
              </TouchableOpacity>
            </View>
            {error ? <Banner type="error" message={error} /> : null}
            <TextInput
              value={label}
              onChangeText={setLabel}
              placeholder="Label (Home, Office)"
              style={styles.input}
            />
            <TextInput
              value={street}
              onChangeText={setStreet}
              placeholder="Street address"
              style={styles.input}
            />
            <TextInput
              value={city}
              onChangeText={setCity}
              placeholder="City"
              style={styles.input}
            />
            <View style={styles.rowGap}>
              <TextInput
                value={stateCode}
                onChangeText={setStateCode}
                placeholder="State"
                style={[styles.input, { flex: 1 }]}
              />
              <TextInput
                value={postalCode}
                onChangeText={setPostalCode}
                placeholder="ZIP"
                style={[styles.input, { flex: 1 }]}
              />
            </View>
            <PrimaryButton
              title="Save Address"
              variant="secondary"
              loading={saving}
              onPress={handleAddAddress}
            />
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  container: { padding: 16, paddingBottom: 36 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  name: { fontSize: 20, fontWeight: '800', color: COLORS.primary },
  email: { fontSize: 13, color: COLORS.textMuted, marginTop: 4 },
  phone: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  badges: { flexDirection: 'row', gap: 8, marginTop: 12 },
  specialty: { fontSize: 13, color: COLORS.text, marginTop: 12 },
  historyCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: COLORS.primary },
  subText: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  addLink: { fontSize: 12, fontWeight: '700', color: COLORS.secondary },
  addrSection: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyText: { fontSize: 13, color: COLORS.textMuted },
  addrRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderColor: COLORS.border,
  },
  addrLabel: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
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
    gap: 10,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: COLORS.primary },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  rowGap: { flexDirection: 'row', gap: 10 },
});
