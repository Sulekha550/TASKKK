import React, { useCallback, useEffect, useState } from 'react';
import {
  Image,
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
import { Banner, EmptyState, SkeletonCard } from '../components/UI';
import { ServiceDetailModal } from './ServiceDetailModal';
import type { Category, ServiceItem } from './CustomerHomeScreen';

export function ServiceListingScreen({
  initialCategory = '',
  initialQuery = '',
  onBooked,
}: {
  initialCategory?: string;
  initialQuery?: string;
  onBooked: () => void;
}) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [activeService, setActiveService] = useState<ServiceItem | null>(null);

  useEffect(() => {
    setSelectedCategory(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    setSearchQuery(initialQuery);
  }, [initialQuery]);

  const loadData = useCallback(async () => {
    setError('');
    try {
      const params = new URLSearchParams();
      if (selectedCategory) params.set('category', selectedCategory);
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      const queryStr = params.toString() ? `?${params.toString()}` : '';

      const [catRes, svcRes] = await Promise.all([
        apiFetch<{ categories: Category[] }>('/categories'),
        apiFetch<{ services: ServiceItem[] }>(`/services${queryStr}`),
      ]);
      setCategories(catRes.categories);
      setServices(svcRes.services);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load services');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedCategory, searchQuery]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Text style={styles.title}>Browse Services</Text>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={COLORS.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search by service or category..."
            placeholderTextColor={COLORS.textMuted}
            style={styles.searchInput}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catRow}
        >
          <TouchableOpacity
            onPress={() => setSelectedCategory('')}
            style={[
              styles.catPill,
              selectedCategory === '' && styles.catPillActive,
            ]}
          >
            <Text
              style={[
                styles.catText,
                selectedCategory === '' && styles.catTextActive,
              ]}
            >
              All
            </Text>
          </TouchableOpacity>
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              onPress={() => setSelectedCategory(cat.slug)}
              style={[
                styles.catPill,
                selectedCategory === cat.slug && styles.catPillActive,
              ]}
            >
              <Text
                style={[
                  styles.catText,
                  selectedCategory === cat.slug && styles.catTextActive,
                ]}
              >
                {cat.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={styles.list}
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
        {error ? <Banner type="error" message={error} /> : null}

        {loading ? (
          <>
            <SkeletonCard />
            <SkeletonCard />
          </>
        ) : services.length === 0 ? (
          <EmptyState
            icon="search-outline"
            title="No matching services"
            subtitle="Try adjusting your search keywords or category filter."
          />
        ) : (
          services.map((svc) => (
            <TouchableOpacity
              key={svc.id}
              activeOpacity={0.9}
              onPress={() => setActiveService(svc)}
              style={styles.card}
            >
              {svc.image_url ? (
                <Image source={{ uri: svc.image_url }} style={styles.img} />
              ) : (
                <View style={styles.imgFallback}>
                  <Ionicons name="home-outline" size={28} color={COLORS.secondary} />
                </View>
              )}
              <View style={styles.body}>
                <View style={styles.topMeta}>
                  <Text style={styles.catLabel}>{svc.category_name}</Text>
                  <View style={styles.ratingPill}>
                    <Ionicons name="star" size={12} color="#F59E0B" />
                    <Text style={styles.ratingText}>
                      {svc.avg_rating > 0 ? svc.avg_rating.toFixed(1) : 'New'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.name}>{svc.name}</Text>
                <Text style={styles.desc} numberOfLines={2}>
                  {svc.description}
                </Text>
                <View style={styles.footer}>
                  <View>
                    <Text style={styles.price}>
                      Starts at ${svc.price.toFixed(2)}
                    </Text>
                    <Text style={styles.dur}>
                      Est. {svc.duration_minutes} mins
                    </Text>
                  </View>
                  <View style={styles.viewBtn}>
                    <Text style={styles.viewBtnText}>View & Book</Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      {activeService && (
        <ServiceDetailModal
          service={activeService}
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
  header: {
    backgroundColor: COLORS.card,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: 10,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
    marginBottom: 10,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.text },
  catRow: { gap: 8, paddingBottom: 4 },
  catPill: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  catPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  catText: { fontSize: 12, fontWeight: '700', color: COLORS.textMuted },
  catTextActive: { color: '#FFFFFF' },
  list: { padding: 16, paddingBottom: 32 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    overflow: 'hidden',
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  img: { width: '100%', height: 155 },
  imgFallback: {
    width: '100%',
    height: 130,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { padding: 14 },
  topMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  catLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.secondary,
    textTransform: 'uppercase',
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFBEB',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  ratingText: { fontSize: 11, fontWeight: '700', color: '#B45309' },
  name: { fontSize: 16, fontWeight: '800', color: COLORS.primary },
  desc: { fontSize: 13, color: COLORS.textMuted, marginTop: 4, marginBottom: 12 },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  price: { fontSize: 16, fontWeight: '800', color: COLORS.primary },
  dur: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  viewBtn: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
  },
  viewBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
});
