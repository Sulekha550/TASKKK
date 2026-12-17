import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme/colors';

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { bg: string; fg: string }> = {
    PENDING: { bg: COLORS.warningSoft, fg: COLORS.warning },
    ACCEPTED: { bg: '#E0F2FE', fg: '#0369A1' },
    IN_PROGRESS: { bg: '#EEF2FF', fg: '#4338CA' },
    COMPLETED: { bg: COLORS.successSoft, fg: COLORS.success },
    CANCELLED: { bg: COLORS.dangerSoft, fg: COLORS.danger },
    APPROVED: { bg: COLORS.successSoft, fg: COLORS.success },
    SUSPENDED: { bg: COLORS.dangerSoft, fg: COLORS.danger },
  };
  const palette = map[status] || { bg: '#F1F5F9', fg: COLORS.textMuted };

  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      <Text style={[styles.badgeText, { color: palette.fg }]}>
        {status.replace('_', ' ')}
      </Text>
    </View>
  );
}

export function PrimaryButton({
  title,
  onPress,
  loading = false,
  variant = 'primary',
  disabled = false,
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  variant?: 'primary' | 'secondary' | 'danger' | 'outline';
  disabled?: boolean;
}) {
  const bg =
    variant === 'secondary'
      ? COLORS.secondary
      : variant === 'danger'
      ? COLORS.danger
      : variant === 'outline'
      ? 'transparent'
      : COLORS.primary;

  const textColor = variant === 'outline' ? COLORS.primary : '#FFFFFF';

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.85}
      style={[
        styles.button,
        {
          backgroundColor: bg,
          borderWidth: variant === 'outline' ? 1 : 0,
          borderColor: COLORS.border,
          opacity: disabled || loading ? 0.6 : 1,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} size="small" />
      ) : (
        <Text style={[styles.buttonText, { color: textColor }]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

export function SkeletonCard() {
  return (
    <View style={styles.skeletonCard}>
      <View style={styles.skeletonImage} />
      <View style={styles.skeletonLineLg} />
      <View style={styles.skeletonLineSm} />
    </View>
  );
}

export function EmptyState({
  icon,
  title,
  subtitle,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
}) {
  return (
    <View style={styles.emptyWrap}>
      <View style={styles.emptyIconWrap}>
        <Ionicons name={icon} size={28} color={COLORS.secondary} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptySubtitle}>{subtitle}</Text>
    </View>
  );
}

export function Banner({
  type,
  message,
}: {
  type: 'error' | 'success';
  message: string;
}) {
  const isErr = type === 'error';
  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: isErr ? COLORS.dangerSoft : COLORS.successSoft,
          borderColor: isErr ? '#FECDD3' : '#A7F3D0',
        },
      ]}
    >
      <Ionicons
        name={isErr ? 'alert-circle' : 'checkmark-circle'}
        size={18}
        color={isErr ? COLORS.danger : COLORS.success}
      />
      <Text
        style={[
          styles.bannerText,
          { color: isErr ? COLORS.danger : COLORS.success },
        ]}
      >
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  button: {
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '700',
  },
  skeletonCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  skeletonImage: {
    height: 110,
    borderRadius: 12,
    backgroundColor: '#E2E8F0',
    marginBottom: 12,
  },
  skeletonLineLg: {
    height: 14,
    width: '65%',
    borderRadius: 6,
    backgroundColor: '#E2E8F0',
    marginBottom: 8,
  },
  skeletonLineSm: {
    height: 12,
    width: '40%',
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 36,
    paddingHorizontal: 24,
    backgroundColor: COLORS.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyIconWrap: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  bannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
});
