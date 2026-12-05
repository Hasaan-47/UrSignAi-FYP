import React, { useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowClockwise,
  ArrowLeft,
  ShieldCheck,
  WarningCircle,
} from 'phosphor-react-native';
import AdminSignsTab from '@/components/admin/AdminSignsTab';
import AdminStatsTab from '@/components/admin/AdminStatsTab';
import AdminUsersTab from '@/components/admin/AdminUsersTab';
import { Icon } from '@/components/ui/Icon';
import { Theme } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import {
  AdminSign,
  AdminStats,
  AdminUser,
  getAdminStats,
  listAdminSigns,
  listAdminUsers,
} from '@/services/adminApi';

type TabKey = 'stats' | 'signs' | 'users';

export default function AdminScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<TabKey>('stats');

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [signs, setSigns] = useState<AdminSign[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [adminId, setAdminId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [accessError, setAccessError] = useState<string | null>(null);

  const loadAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setAccessError(null);

    try {
      const { data } = await supabase.auth.getSession();
      setAdminId(data.session?.user?.id ?? null);

      const [st, sg, us] = await Promise.all([
        getAdminStats(),
        listAdminSigns(),
        listAdminUsers(),
      ]);
      setStats(st);
      setSigns(sg);
      setUsers(us.users);
    } catch (err: any) {
      setAccessError(err?.message || 'Failed to load admin console');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAll(false);
  }, [loadAll]);

  const bottomPad = Math.max(insets.bottom, 12);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" backgroundColor={Theme.surface} />

      {/* Top Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.iconBtn}>
          <Icon as={ArrowLeft} size={20} color={Theme.textPrimary} weight="bold" />
        </Pressable>

        <View style={styles.titleBlock}>
          <View style={styles.titleRow}>
            <Icon as={ShieldCheck} size={18} color={Theme.primary} weight="duotone" />
            <Text style={styles.title}>Admin Console</Text>
          </View>
          <Text style={styles.subtitle}>Analytics, Signs &amp; User Access</Text>
        </View>

        <Pressable onPress={() => loadAll(true)} hitSlop={10} style={styles.iconBtn}>
          <Icon as={ArrowClockwise} size={20} color={Theme.primary} weight="bold" />
        </Pressable>
      </View>

      {accessError ? (
        <View style={styles.errorBox}>
          <Icon as={WarningCircle} size={42} color={Theme.danger} weight="duotone" />
          <Text style={styles.errorTitle}>Access Unavailable</Text>
          <Text style={styles.errorMsg}>{accessError}</Text>
          <TouchableOpacity style={styles.backPill} onPress={() => router.back()}>
            <Text style={styles.backPillText}>Back to Home</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          {/* Segmented Tab Switcher */}
          <View style={styles.segmentWrap}>
            {([
              { key: 'stats', label: 'Overview' },
              { key: 'signs', label: `Signs (${signs.length})` },
              { key: 'users', label: `Users (${users.length})` },
            ] as const).map((t) => {
              const active = tab === t.key;
              return (
                <TouchableOpacity
                  key={t.key}
                  onPress={() => setTab(t.key)}
                  style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                >
                  <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                    {t.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {tab === 'stats' && (
            <AdminStatsTab
              stats={stats}
              loading={loading}
              refreshing={refreshing}
              onRefresh={() => loadAll(true)}
              bottomPad={bottomPad}
            />
          )}
          {tab === 'signs' && (
            <AdminSignsTab
              signs={signs}
              loading={loading}
              onRefresh={() => loadAll(true)}
              bottomPad={bottomPad}
            />
          )}
          {tab === 'users' && (
            <AdminUsersTab
              users={users}
              currentAdminId={adminId}
              loading={loading}
              onRefresh={() => loadAll(true)}
              bottomPad={bottomPad}
            />
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Theme.surface,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Theme.border,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Theme.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { fontSize: 17, fontWeight: '800', color: Theme.textPrimary },
  subtitle: { fontSize: 12, color: Theme.textMuted, marginTop: 1 },

  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: Theme.surfaceAlt,
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 4,
    padding: 4,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Theme.border,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: Theme.surface,
    ...Theme.cardShadow,
  },
  segmentText: { fontSize: 13, fontWeight: '600', color: Theme.textSecondary },
  segmentTextActive: { color: Theme.primary, fontWeight: '700' },

  errorBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    gap: 8,
  },
  errorTitle: { fontSize: 18, fontWeight: '800', color: Theme.textPrimary, marginTop: 4 },
  errorMsg: { fontSize: 13.5, color: Theme.textSecondary, textAlign: 'center' },
  backPill: {
    marginTop: 12,
    backgroundColor: Theme.primary,
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  backPillText: { color: '#fff', fontSize: 14, fontWeight: '700' },
});
