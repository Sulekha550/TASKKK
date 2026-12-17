import React, { useCallback, useEffect, useState } from 'react';
import {
  Image,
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
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../theme/colors';
import { Banner, EmptyState, SkeletonCard } from '../components/UI';
import { ServiceDetailModal } from './ServiceDetailModal';

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon?: string | null;
}

export interface ServiceItem {
  id: string;
  category_id: string;
  name: string;
  description: string;
  price: number;
  duration_minutes: number;
  image_url?: string | null;
  category_name: string;
  category_slug?: string;
  avg_rating: number;
  review_count: number;
}

export interface AddressItem {
  id: string;
  label: string;
  street: string;
  city: string;
  state: string;
  postal_code: string;
}

const CATEGORY_ICON_MAP: Record<
  string,
  { icon: keyof typeof Ionicons.glyphMap; bg: string; fg: string }
> = {
  'home-cleaning': { icon: 'sparkles', bg: '#E6FAF7', fg: '#0F8E80' },
  electrician: { icon: 'flash', bg: '#FEF3C7', fg: '#D97706' },
  plumbing: { icon: 'water', bg: '#E0F2FE', fg: '#0284C7' },
  'ac-repair': { icon: 'snow', bg: '#EDE9FE', fg: '#6D28D9' },
  'appliance-repair': { icon: 'construct', bg: '#FCE7F3', fg: '#BE185D' },
  painting: { icon: 'color-palette', bg: '#FFEDD5', fg: '#C2410C' },
  'pest-control': { icon: 'shield-checkmark', bg: '#DCFCE7', fg: '#15803D' },
};

export function CustomerHomeScreen({
  onBooked,
  onOpenListing,
}: {
  onBooked: () => void;
  onOpenListing: (categorySlug?: string, search?: string) => void;
}) {
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [addresses, setAddresses] = useState<AddressItem[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<AddressItem | null>(
    null
  );
  const [addressPickerOpen, setAddressPickerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [activeService, setActiveService] = useState<ServiceItem | null>(null);

  const loadData = useCallback(async () => {
    setError('');
    try {
      const [catRes, svcRes, addrRes] = await Promise.all([
        apiFetch<{ categories: Category[] }>('/categories'),
        apiFetch<{ services: ServiceItem[] }>('/services'),
        apiFetch<{ addresses: AddressItem[] }>('/addresses'),
      ]);
      setCategories(catRes.categories);
      setServices(svcRes.services);
      setAddresses(addrRes.addresses);
      if (addrRes.addresses.length > 0 && !selectedAddress) {
        setSelectedAddress(addrRes.addresses[0]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load home data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedAddress]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const popularServices = [...services]
    .sort((a, b) => b.avg_rating - a.avg_rating || a.price - b.price)
    .slice(0, 5);

  const recommendedServices = services.slice(0, 6);

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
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
        {/* Top Greeting & Location Selector */}
        <View style={styles.topBar}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>
              Welcome back, {user?.name?.split(' ')[0]}
            </Text>
            <TouchableOpacity
              onPress={() => setAddressPickerOpen(true)}
              style={styles.locationPill}
            >
              <Ionicons name="location" size={14} color={COLORS.secondary} />
              <Text style={styles.locationText} numberOfLines={1}>
                {selectedAddress
                  ? `${selectedAddress.label} · ${selectedAddress.street}`
                  : 'Select service address'}
              </Text>
              <Ionicons name="chevron-down" size={14} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>
          <View style={styles.avatarBadge}>
            <Text style={styles.avatarInitial}>
              {user?.name?.charAt(0).toUpperCase() || 'H'}
            </Text>
          </View>
        </View>

        {/* Search Bar */}
        <View style={styles.searchRow}>
          <Ionicons name="search" size={18} color={COLORS.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={() => onOpenListing('', searchQuery)}
            returnKeyType="search"
            placeholder="Search for AC repair, deep clean, plumber..."
            placeholderTextColor={COLORS.textMuted}
            style={styles.searchInput}
          />
          {searchQuery.trim().length > 0 && (
            <TouchableOpacity
              onPress={() => onOpenListing('', searchQuery)}
              style={styles.searchGoBtn}
            >
              <Text style={styles.searchGoText}>Go</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Promotional Banner */}
        <TouchableOpacity
          activeOpacity={0.92}
          onPress={() => onOpenListing('home-cleaning')}
          style={styles.promoBanner}
        >
          <View style={styles.promoContent}>
            <View style={styles.promoBadge}>
              <Text style={styles.promoBadgeText}>LIMITED OFFER</Text>
            </View>
            <Text style={styles.promoTitle}>Spotless Home Deep Clean</Text>
            <Text style={styles.promoSub}>
              Verified pros at your doorstep in 60 mins. Starting at $49.
            </Text>
            <View style={styles.promoCta}>
              <Text style={styles.promoCtaText}>Explore Cleaning</Text>
              <Ionicons name="arrow-forward" size={14} color={COLORS.primary} />
            </View>
          </View>
          <View style={styles.promoArt}>
            <Ionicons name="sparkles" size={44} color="#99F6E4" />
          </View>
        </TouchableOpacity>

        {error ? <Banner type="error" message={error} /> : null}

        {/* Category Grid */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Service Categories</Text>
          <TouchableOpacity onPress={() => onOpenListing('')}>
            <Text style={styles.seeAll}>View All</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.catGrid}>
          {categories.slice(0, 7).map((cat) => {
            const theme = CATEGORY_ICON_MAP[cat.slug] || {
              icon: 'apps',
              bg: COLORS.accent,
              fg: COLORS.secondary,
            };
            return (
              <TouchableOpacity
                key={cat.id}
                onPress={() => onOpenListing(cat.slug)}
                style={styles.catGridItem}
              >
                <View style={[styles.catIconBox, { backgroundColor: theme.bg }]}>
                  <Ionicons name={theme.icon} size={22} color={theme.fg} />
                </View>
                <Text style={styles.catGridLabel} numberOfLines={2}>
                  {cat.name}
                </Text>
              </TouchableOpacity>
            );
          })}
          <TouchableOpacity
            onPress={() => onOpenListing('')}
            style={styles.catGridItem}
          >
            <View style={[styles.catIconBox, { backgroundColor: '#F1F5F9' }]}>
              <Ionicons name="grid-outline" size={22} color={COLORS.primary} />
            </View>
            <Text style={styles.catGridLabel}>All Services</Text>
          </TouchableOpacity>
        </View>

        {/* Popular Services Horizontal Carousel */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Popular Near You</Text>
          <TouchableOpacity onPress={() => onOpenListing('')}>
            <Text style={styles.seeAll}>See all</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <SkeletonCard />
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.popularRow}
          >
            {popularServices.map((svc) => (
              <TouchableOpacity
                key={svc.id}
                activeOpacity={0.9}
                onPress={() => setActiveService(svc)}
                style={styles.popularCard}
              >
                {svc.image_url ? (
                  <Image
                    source={{ uri: svc.image_url }}
                    style={styles.popularImg}
                  />
                ) : (
                  <View style={styles.popularImgFallback}>
                    <Ionicons name="home" size={26} color={COLORS.secondary} />
                  </View>
                )}
                <View style={styles.popularBody}>
                  <View style={styles.ratingRow}>
                    <Ionicons name="star" size={12} color="#F59E0B" />
                    <Text style={styles.ratingVal}>
                      {svc.avg_rating > 0 ? svc.avg_rating.toFixed(1) : '4.9'}
                    </Text>
                    <Text style={styles.durText}>· {svc.duration_minutes}m</Text>
                  </View>
                  <Text style={styles.popularTitle} numberOfLines={2}>
                    {svc.name}
                  </Text>
                  <Text style={styles.popularPrice}>
                    From ${svc.price.toFixed(0)}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* Recommended Services */}
        <View style={[styles.sectionHeader, { marginTop: 18 }]}>
          <Text style={styles.sectionTitle}>Recommended for Your Home</Text>
        </View>

        {loading ? (
          <>
            <SkeletonCard />
            <SkeletonCard />
          </>
        ) : recommendedServices.length === 0 ? (
          <EmptyState
            icon="sparkles-outline"
            title="No services available"
            subtitle="Pull down to refresh the marketplace."
          />
        ) : (
          recommendedServices.map((svc) => (
            <TouchableOpacity
              key={svc.id}
              activeOpacity={0.9}
              onPress={() => setActiveService(svc)}
              style={styles.recCard}
            >
              {svc.image_url ? (
                <Image source={{ uri: svc.image_url }} style={styles.recImg} />
              ) : (
                <View style={[styles.recImg, styles.popularImgFallback]}>
                  <Ionicons name="sparkles" size={22} color={COLORS.secondary} />
                </View>
              )}
              <View style={styles.recBody}>
                <Text style={styles.recCat}>{svc.category_name}</Text>
                <Text style={styles.recTitle} numberOfLines={1}>
                  {svc.name}
                </Text>
                <Text style={styles.recDesc} numberOfLines={2}>
                  {svc.description}
                </Text>
                <View style={styles.recFooter}>
                  <Text style={styles.recPrice}>${svc.price.toFixed(2)}</Text>
                  <Text style={styles.recDur}>{svc.duration_minutes} mins</Text>
                </View>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      {/* Address Switcher Modal */}
      <Modal visible={addressPickerOpen} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Select Service Location</Text>
              <TouchableOpacity onPress={() => setAddressPickerOpen(false)}>
                <Ionicons name="close" size={22} color={COLORS.primary} />
              </TouchableOpacity>
            </View>
            {addresses.length === 0 ? (
              <Text style={styles.emptyAddr}>
                No saved addresses yet. You can add one during booking or in Profile.
              </Text>
            ) : (
              addresses.map((addr) => (
                <TouchableOpacity
                  key={addr.id}
                  onPress={() => {
                    setSelectedAddress(addr);
                    setAddressPickerOpen(false);
                  }}
                  style={[
                    styles.addrOption,
                    selectedAddress?.id === addr.id && styles.addrOptionActive,
                  ]}
                >
                  <Text style={styles.addrLabel}>{addr.label}</Text>
                  <Text style={styles.addrSub}>
                    {addr.street}, {addr.city}, {addr.state} {addr.postal_code}
                  </Text>
                </TouchableOpacity>
              ))
            )}
          </View>
        </View>
      </Modal>

      {activeService && (
        <ServiceDetailModal
          service={activeService}
          defaultAddressId={selectedAddress?.id}
          onClose={() => setActiveService(null)}
          onBookingCreated={() => {
            setActiveService(null);
            onBooked();
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: 16, paddingBottom: 32 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  greeting: { fontSize: 13, fontWeight: '600', color: COLORS.textMuted },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  locationText: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.primary,
    maxWidth: 240,
  },
  avatarBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: { color: '#FFFFFF', fontWeight: '800', fontSize: 16 },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
    marginBottom: 16,
    shadowColor: '#0F172A',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.text },
  searchGoBtn: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  searchGoText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  promoBanner: {
    backgroundColor: COLORS.primary,
    borderRadius: 22,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
    shadowColor: COLORS.primary,
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 4,
  },
  promoContent: { flex: 1, paddingRight: 10 },
  promoBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(22, 184, 166, 0.22)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 8,
  },
  promoBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#5EEAD4',
    letterSpacing: 0.6,
  },
  promoTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  promoSub: { fontSize: 12, color: '#CBD5E1', lineHeight: 17, marginBottom: 12 },
  promoCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  promoCtaText: { fontSize: 12, fontWeight: '800', color: COLORS.primary },
  promoArt: {
    width: 68,
    height: 68,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: COLORS.primary },
  seeAll: { fontSize: 13, fontWeight: '700', color: COLORS.secondary },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  catGridItem: {
    width: '23%',
    alignItems: 'center',
    marginBottom: 14,
  },
  catIconBox: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  catGridLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
    textAlign: 'center',
  },
  popularRow: { gap: 12, paddingRight: 8 },
  popularCard: {
    width: 190,
    backgroundColor: COLORS.card,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  popularImg: { width: '100%', height: 110 },
  popularImgFallback: {
    width: '100%',
    height: 110,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  popularBody: { padding: 12 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 },
  ratingVal: { fontSize: 11, fontWeight: '800', color: COLORS.primary },
  durText: { fontSize: 11, color: COLORS.textMuted },
  popularTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: 6,
    minHeight: 36,
  },
  popularPrice: { fontSize: 14, fontWeight: '800', color: COLORS.secondary },
  recCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  recImg: { width: 92, height: 92, borderRadius: 14 },
  recBody: { flex: 1, justifyContent: 'space-between' },
  recCat: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.secondary,
    textTransform: 'uppercase',
  },
  recTitle: { fontSize: 15, fontWeight: '800', color: COLORS.primary },
  recDesc: { fontSize: 12, color: COLORS.textMuted },
  recFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  recPrice: { fontSize: 15, fontWeight: '800', color: COLORS.primary },
  recDur: { fontSize: 11, fontWeight: '600', color: COLORS.textMuted },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 18,
  },
  emptyAddr: { fontSize: 13, color: COLORS.textMuted, paddingVertical: 12 },
  addrOption: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
  },
  addrOptionActive: {
    borderColor: COLORS.secondary,
    backgroundColor: COLORS.accent,
  },
  addrLabel: { fontSize: 13, fontWeight: '800', color: COLORS.primary },
  addrSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
});
