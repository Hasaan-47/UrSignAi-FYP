import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  CheckCircle,
  MagnifyingGlass,
  Prohibit,
  ShieldCheck,
  UserSwitch,
  X,
} from 'phosphor-react-native';
import { Icon } from '@/components/ui/Icon';
import { haptic } from '@/components/ui/Motion';
import { Theme } from '@/constants/theme';
import {
  AdminUser,
  setAdminUserRole,
  setAdminUserStatus,
} from '@/services/adminApi';

type Props = {
  users: AdminUser[];
  currentAdminId: string | null;
  loading: boolean;
  onRefresh: () => void;
  bottomPad: number;
};

export default function AdminUsersTab({
  users,
  currentAdminId,
  loading,
  onRefresh,
  bottomPad,
}: Props) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'student' | 'admin'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        (u.email || '').toLowerCase().includes(q) ||
        (u.full_name || '').toLowerCase().includes(q)
      );
    });
  }, [users, search, roleFilter]);

  const confirmStatus = (u: AdminUser) => {
    const next = !u.is_active;
    Alert.alert(
      next ? 'Activate User?' : 'Deactivate User?',
      next
        ? `Allow ${u.email || u.full_name} to sign in and use the app again?`
        : `Deactivate ${u.email || u.full_name}? Their active session and login will be blocked.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: next ? 'Activate' : 'Deactivate',
          style: next ? 'default' : 'destructive',
          onPress: async () => {
            setBusyId(u.id);
            try {
              await setAdminUserStatus(u.id, next);
              haptic.success();
              onRefresh();
            } catch (err: any) {
              haptic.error();
              Alert.alert('Error', err?.message || 'Could not update status');
            } finally {
              setBusyId(null);
            }
          },
        },
      ],
    );
  };

  const confirmRole = (u: AdminUser) => {
    const nextRole: 'student' | 'admin' = u.role === 'admin' ? 'student' : 'admin';
    Alert.alert(
      'Change User Role?',
      `Change ${u.email || u.full_name} from ${u.role} to ${nextRole}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: `Make ${nextRole}`,
          onPress: async () => {
            setBusyId(u.id);
            try {
              await setAdminUserRole(u.id, nextRole);
              haptic.success();
              onRefresh();
            } catch (err: any) {
              haptic.error();
              Alert.alert('Error', err?.message || 'Could not update role');
            } finally {
              setBusyId(null);
            }
          },
        },
      ],
    );
  };

  return (
    <View style={{ flex: 1 }}>
      {/* Search Bar */}
      <View style={styles.searchWrap}>
        <View style={styles.searchBox}>
          <Icon as={MagnifyingGlass} size={17} color={Theme.textMuted} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search by name or email..."
            placeholderTextColor={Theme.textMuted}
          />
          {!!search && (
            <Pressable onPress={() => setSearch('')} hitSlop={8}>
              <Icon as={X} size={16} color={Theme.textMuted} />
            </Pressable>
          )}
        </View>
      </View>

      {/* Role Filter Pills */}
      <View style={styles.filterRow}>
        {(['all', 'student', 'admin'] as const).map((r) => {
          const active = roleFilter === r;
          return (
            <TouchableOpacity
              key={r}
              onPress={() => setRoleFilter(r)}
              style={[styles.filterPill, active && styles.filterPillActive]}
            >
              <Text style={[styles.filterText, active && styles.filterTextActive]}>
                {r === 'all' ? 'All Users' : r === 'student' ? 'Students' : 'Admins'}
              </Text>
            </TouchableOpacity>
          );
        })}
        <Text style={styles.countText}>{filtered.length} users</Text>
      </View>

      {loading && users.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Theme.primary} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: bottomPad + 24 }}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => {
            const isSelf = item.id === currentAdminId;
            const busy = busyId === item.id;
            const initial = (item.full_name || item.email || 'U').charAt(0).toUpperCase();

            return (
              <View style={styles.card}>
                <View style={styles.userRow}>
                  <View
                    style={[
                      styles.avatar,
                      item.role === 'admin' && { backgroundColor: Theme.primary },
                    ]}
                  >
                    <Text style={styles.avatarText}>{initial}</Text>
                  </View>

                  <View style={{ flex: 1 }}>
                    <View style={styles.nameRow}>
                      <Text style={styles.userName} numberOfLines={1}>
                        {item.full_name || 'Unnamed'}
                      </Text>
                      {isSelf && (
                        <View style={styles.youBadge}>
                          <Text style={styles.youText}>You</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.userEmail} numberOfLines={1}>
                      {item.email || 'No email'}
                    </Text>
                    <Text style={styles.statsLine}>
                      {item.attempts_count} attempts · {item.signs_practiced} signs practiced
                    </Text>
                  </View>

                  <View style={{ alignItems: 'flex-end', gap: 5 }}>
                    <View
                      style={[
                        styles.roleBadge,
                        {
                          backgroundColor:
                            item.role === 'admin' ? Theme.primaryLight : Theme.surfaceAlt,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.roleText,
                          {
                            color:
                              item.role === 'admin' ? Theme.primary : Theme.textSecondary,
                          },
                        ]}
                      >
                        {item.role}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.activeLabel,
                        { color: item.is_active ? Theme.primary : Theme.danger },
                      ]}
                    >
                      {item.is_active ? 'Active' : 'Deactivated'}
                    </Text>
                  </View>
                </View>

                {!isSelf && (
                  <View style={styles.actionsRow}>
                    <TouchableOpacity
                      style={[
                        styles.actionBtn,
                        !item.is_active ? styles.enableBtn : styles.disableBtn,
                      ]}
                      onPress={() => confirmStatus(item)}
                      disabled={busy}
                    >
                      <Icon
                        as={item.is_active ? Prohibit : CheckCircle}
                        size={15}
                        color={item.is_active ? Theme.danger : Theme.primary}
                      />
                      <Text
                        style={[
                          styles.actionText,
                          { color: item.is_active ? Theme.danger : Theme.primary },
                        ]}
                      >
                        {item.is_active ? 'Deactivate' : 'Activate'}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.actionBtn}
                      onPress={() => confirmRole(item)}
                      disabled={busy}
                    >
                      <Icon
                        as={item.role === 'admin' ? UserSwitch : ShieldCheck}
                        size={15}
                        color={Theme.textPrimary}
                      />
                      <Text style={styles.actionText}>
                        {item.role === 'admin' ? 'Make Student' : 'Make Admin'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  searchWrap: { paddingHorizontal: 16, paddingTop: 12 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Theme.surface,
    borderWidth: 1,
    borderColor: Theme.border,
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: { flex: 1, color: Theme.textPrimary, fontSize: 14 },

  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  filterPill: {
    backgroundColor: Theme.surface,
    borderWidth: 1,
    borderColor: Theme.border,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  filterPillActive: { backgroundColor: Theme.primary, borderColor: Theme.primary },
  filterText: { fontSize: 12, fontWeight: '600', color: Theme.textSecondary },
  filterTextActive: { color: '#fff' },
  countText: { marginLeft: 'auto', fontSize: 12, fontWeight: '600', color: Theme.textMuted },

  card: {
    backgroundColor: Theme.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: Theme.border,
    marginBottom: 10,
    ...Theme.cardShadow,
  },
  userRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Theme.textPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  userName: { fontSize: 15, fontWeight: '700', color: Theme.textPrimary },
  youBadge: {
    backgroundColor: Theme.primaryLight,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  youText: { fontSize: 10.5, fontWeight: '700', color: Theme.primary },
  userEmail: { fontSize: 12.5, color: Theme.textSecondary, marginTop: 1 },
  statsLine: { fontSize: 11.5, color: Theme.textMuted, marginTop: 3 },

  roleBadge: { borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 },
  roleText: { fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },
  activeLabel: { fontSize: 11, fontWeight: '700' },

  actionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Theme.border,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Theme.surfaceAlt,
    borderRadius: 10,
    paddingVertical: 8,
  },
  disableBtn: { backgroundColor: Theme.dangerLight },
  enableBtn: { backgroundColor: Theme.primaryLight },
  actionText: { fontSize: 12.5, fontWeight: '700', color: Theme.textPrimary },
});
