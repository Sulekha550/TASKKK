import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../theme/colors';
import { Banner, PrimaryButton } from '../components/UI';

export function AuthScreen() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [role, setRole] = useState<'CUSTOMER' | 'PROVIDER'>('CUSTOMER');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit() {
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        await register({
          name: name.trim(),
          email: email.trim(),
          password,
          phone: phone.trim() || undefined,
          role,
          specialty: role === 'PROVIDER' ? specialty.trim() : undefined,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  }

  async function quickDemo(demoEmail: string, demoPassword: string) {
    setError('');
    setLoading(true);
    try {
      await login(demoEmail, demoPassword);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brandRow}>
          <View style={styles.logoBox}>
            <Ionicons name="sparkles" size={24} color={COLORS.secondary} />
          </View>
          <View>
            <Text style={styles.brand}>HomeEase</Text>
            <Text style={styles.tagline}>
              Trusted home services at your doorstep
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.switchRow}>
            <TouchableOpacity
              onPress={() => {
                setMode('login');
                setError('');
              }}
              style={[styles.switchTab, mode === 'login' && styles.switchActive]}
            >
              <Text
                style={[
                  styles.switchText,
                  mode === 'login' && styles.switchTextActive,
                ]}
              >
                Sign In
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                setMode('register');
                setError('');
              }}
              style={[
                styles.switchTab,
                mode === 'register' && styles.switchActive,
              ]}
            >
              <Text
                style={[
                  styles.switchText,
                  mode === 'register' && styles.switchTextActive,
                ]}
              >
                Create Account
              </Text>
            </TouchableOpacity>
          </View>

          {error ? <Banner type="error" message={error} /> : null}

          {mode === 'register' && (
            <>
              <Text style={styles.label}>I am signing up as</Text>
              <View style={styles.roleRow}>
                {(['CUSTOMER', 'PROVIDER'] as const).map((r) => (
                  <TouchableOpacity
                    key={r}
                    onPress={() => setRole(r)}
                    style={[
                      styles.rolePill,
                      role === r && styles.rolePillActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.roleText,
                        role === r && styles.roleTextActive,
                      ]}
                    >
                      {r === 'CUSTOMER' ? 'Customer' : 'Service Provider'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Full Name</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Alex Morgan"
                style={styles.input}
              />

              <Text style={styles.label}>Phone Number</Text>
              <TextInput
                value={phone}
                onChangeText={setPhone}
                placeholder="+1 555-0199"
                keyboardType="phone-pad"
                style={styles.input}
              />

              {role === 'PROVIDER' && (
                <>
                  <Text style={styles.label}>Specialty</Text>
                  <TextInput
                    value={specialty}
                    onChangeText={setSpecialty}
                    placeholder="e.g. Plumbing & AC Repair"
                    style={styles.input}
                  />
                </>
              )}
            </>
          )}

          <Text style={styles.label}>Email Address</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            autoCapitalize="none"
            keyboardType="email-address"
            style={styles.input}
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            secureTextEntry
            style={styles.input}
          />

          <View style={styles.submitWrap}>
            <PrimaryButton
              title={mode === 'login' ? 'Sign In' : 'Create Account'}
              onPress={handleSubmit}
              loading={loading}
            />
          </View>
        </View>

        <View style={styles.demoBox}>
          <Text style={styles.demoTitle}>Quick Demo Access</Text>
          <View style={styles.demoRow}>
            <TouchableOpacity
              style={styles.demoBtn}
              onPress={() => quickDemo('customer@homeease.app', 'Customer123!')}
            >
              <Text style={styles.demoBtnText}>Demo Customer</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.demoBtn, styles.demoBtnTeal]}
              onPress={() => quickDemo('provider@homeease.app', 'Provider123!')}
            >
              <Text style={[styles.demoBtnText, { color: '#FFFFFF' }]}>
                Demo Provider
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.background },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 22,
  },
  logoBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: { fontSize: 26, fontWeight: '800', color: COLORS.primary },
  tagline: { fontSize: 13, color: COLORS.textMuted },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#0F172A',
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  switchRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  switchTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  switchActive: { backgroundColor: COLORS.primary },
  switchText: { fontSize: 13, fontWeight: '700', color: COLORS.textMuted },
  switchTextActive: { color: '#FFFFFF' },
  roleRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  rolePill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  rolePillActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.secondary,
  },
  roleText: { fontSize: 12, fontWeight: '700', color: COLORS.textMuted },
  roleTextActive: { color: COLORS.primary },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
    marginTop: 6,
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.text,
    marginBottom: 6,
  },
  submitWrap: { marginTop: 12 },
  demoBox: {
    marginTop: 18,
    padding: 14,
    borderRadius: 16,
    backgroundColor: COLORS.accent,
    borderWidth: 1,
    borderColor: '#99F6E4',
  },
  demoTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: 8,
  },
  demoRow: { flexDirection: 'row', gap: 10 },
  demoBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  demoBtnTeal: {
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondary,
  },
  demoBtnText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
});
