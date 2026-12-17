import React, { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { COLORS } from './src/theme/colors';
import { SplashScreen } from './src/screens/SplashScreen';
import { AuthScreen } from './src/screens/AuthScreen';
import { CustomerHomeScreen } from './src/screens/CustomerHomeScreen';
import { ServiceListingScreen } from './src/screens/ServiceListingScreen';
import { CustomerBookingsScreen } from './src/screens/CustomerBookingsScreen';
import { ProviderDashboardScreen } from './src/screens/ProviderDashboardScreen';
import { ProviderJobsScreen } from './src/screens/ProviderJobsScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';

function MainApp() {
  const { user, loading } = useAuth();
  const [showSplash, setShowSplash] = useState(true);
  const [tab, setTab] = useState<'home' | 'services' | 'bookings' | 'profile'>(
    'home'
  );
  const [listingCategory, setListingCategory] = useState('');
  const [listingQuery, setListingQuery] = useState('');

  if (showSplash) {
    return <SplashScreen onFinish={() => setShowSplash(false)} />;
  }

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={COLORS.secondary} />
      </View>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  const isProvider = user.role === 'PROVIDER';

  const tabs: {
    key: 'home' | 'services' | 'bookings' | 'profile';
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
  }[] = isProvider
    ? [
        { key: 'home', label: 'Requests', icon: 'flash' },
        { key: 'bookings', label: 'My Jobs', icon: 'briefcase' },
        { key: 'profile', label: 'Profile', icon: 'person' },
      ]
    : [
        { key: 'home', label: 'Home', icon: 'home' },
        { key: 'services', label: 'Services', icon: 'grid' },
        { key: 'bookings', label: 'Bookings', icon: 'calendar' },
        { key: 'profile', label: 'Profile', icon: 'person' },
      ];

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.content}>
        {tab === 'home' &&
          (isProvider ? (
            <ProviderDashboardScreen onAccepted={() => setTab('bookings')} />
          ) : (
            <CustomerHomeScreen
              onBooked={() => setTab('bookings')}
              onOpenListing={(cat = '', q = '') => {
                setListingCategory(cat);
                setListingQuery(q);
                setTab('services');
              }}
            />
          ))}

        {tab === 'services' && !isProvider && (
          <ServiceListingScreen
            initialCategory={listingCategory}
            initialQuery={listingQuery}
            onBooked={() => setTab('bookings')}
          />
        )}

        {tab === 'bookings' &&
          (isProvider ? <ProviderJobsScreen /> : <CustomerBookingsScreen />)}

        {tab === 'profile' && (
          <ProfileScreen onOpenBookings={() => setTab('bookings')} />
        )}
      </View>

      <View style={styles.tabBar}>
        {tabs.map((item) => {
          const active = tab === item.key;
          return (
            <TouchableOpacity
              key={item.key}
              onPress={() => setTab(item.key)}
              style={styles.tabItem}
            >
              <Ionicons
                name={item.icon}
                size={21}
                color={active ? COLORS.secondary : COLORS.textMuted}
              />
              <Text
                style={[
                  styles.tabLabel,
                  { color: active ? COLORS.primary : COLORS.textMuted },
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <AuthProvider>
        <MainApp />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  content: { flex: 1 },
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
});
