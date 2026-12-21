import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Dimensions,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BookOpenText,
  HandWaving,
  House,
  ShieldCheck,
  SignOut,
  Sparkle,
  Stack,
  TextAa,
  VideoCamera,
  X,
} from 'phosphor-react-native';
import type { Icon as PhosphorIcon } from 'phosphor-react-native';
import { Icon } from '@/components/ui/Icon';
import { Theme } from '@/constants/theme';
import { supabase } from '@/lib/supabase';

const WIDTH = Math.min(Dimensions.get('window').width * 0.78, 310);

type Item = { label: string; icon: PhosphorIcon; route: string };

const ITEMS: Item[] = [
  { label: 'Home', icon: House, route: '/(tabs)' },
  { label: 'Sign to Voice', icon: HandWaving, route: '/(tabs)/translate' },
  { label: 'Text to Sign', icon: TextAa, route: '/text-to-sign' },
  { label: 'Practice', icon: VideoCamera, route: '/(tabs)/practice' },
  { label: 'Dictionary', icon: BookOpenText, route: '/(tabs)/dictionary' },
  { label: 'Learn', icon: Stack, route: '/(tabs)/learn' },
  { label: 'AI Assistant', icon: Sparkle, route: '/chat' },
];

type Props = { visible: boolean; onClose: () => void };

export default function Sidebar({ visible, onClose }: Props) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const slide = useRef(new Animated.Value(-WIDTH)).current;
  const [mounted, setMounted] = useState(false);
  const [name, setName] = useState('Learner');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<string>('student');

  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.timing(slide, { toValue: 0, duration: 220, useNativeDriver: true }).start();
      loadUser();
    } else if (mounted) {
      Animated.timing(slide, { toValue: -WIDTH, duration: 180, useNativeDriver: true }).start(
        () => setMounted(false),
      );
    }
  }, [visible]);

  const loadUser = async () => {
    try {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      if (!user) return;
      const displayName =
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        user.email?.split('@')[0] ||
        'Learner';
      setName(displayName);
      setEmail(user.email ?? '');
      const { data: p } = await supabase.from('profiles').select('role').eq('id', user.id).single();
      if (p?.role) setRole(p.role);
    } catch {
      // Sidebar still works even if profile query fails
    }
  };

  const go = (route: string) => {
    onClose();
    setTimeout(() => router.push(route as any), 200);
  };

  const performSignOut = async () => {
    try {
      await supabase.auth.signOut();
    } catch {}
    onClose();
    router.replace('/(auth)/login' as any);
  };

  const signOut = () => {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined' || window.confirm('Are you sure you want to sign out?')) {
        performSignOut();
      }
      return;
    }
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: performSignOut,
      },
    ]);
  };

  if (!mounted) return null;

  return (
    <Modal
      transparent
      visible
      statusBarTranslucent
      animationType="none"
      onRequestClose={onClose}
    >
      <View style={styles.root}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <Animated.View
          style={[
            styles.panel,
            {
              paddingTop: Math.max(insets.top, 16) + 8,
              paddingBottom: Math.max(insets.bottom, 16),
              transform: [{ translateX: slide }],
            },
          ]}
        >
          <View style={styles.header}>
            <View style={styles.headerTop}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{name.charAt(0).toUpperCase()}</Text>
              </View>
              <Pressable onPress={onClose} hitSlop={10} style={styles.closeBtn}>
                <Icon as={X} size={20} color={Theme.textSecondary} />
              </Pressable>
            </View>
            <Text style={styles.name} numberOfLines={1}>{name}</Text>
            {!!email && <Text style={styles.email} numberOfLines={1}>{email}</Text>}
            <View style={[styles.rolePill, role === 'admin' && styles.rolePillAdmin]}>
              <Text style={[styles.roleText, role === 'admin' && styles.roleTextAdmin]}>
                {role === 'admin' ? 'Admin' : 'Student'}
              </Text>
            </View>
          </View>

          <ScrollView
            style={styles.menuList}
            contentContainerStyle={styles.menuContent}
            showsVerticalScrollIndicator={false}
          >
            {ITEMS.map((it) => (
              <Pressable key={it.label} style={styles.row} onPress={() => go(it.route)}>
                <Icon as={it.icon} size={21} color={Theme.textSecondary} weight="duotone" />
                <Text style={styles.rowText}>{it.label}</Text>
              </Pressable>
            ))}

            {role === 'admin' && (
              <Pressable style={[styles.row, styles.adminRow]} onPress={() => go('/admin')}>
                <Icon as={ShieldCheck} size={21} color={Theme.primary} weight="duotone" />
                <Text style={[styles.rowText, { color: Theme.primary, fontWeight: '700' }]}>
                  Admin Panel
                </Text>
              </Pressable>
            )}
          </ScrollView>

          <Pressable style={styles.signout} onPress={signOut}>
            <Icon as={SignOut} size={20} color={Theme.danger} weight="bold" />
            <Text style={styles.signoutText}>Sign out</Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, flexDirection: 'row' },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(15,23,42,0.45)' },
  panel: { width: WIDTH, height: '100%', backgroundColor: Theme.surface },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 18,
    borderBottomWidth: 1,
    borderBottomColor: Theme.border,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Theme.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#FFFFFF', fontSize: 20, fontWeight: '700' },
  closeBtn: { padding: 6 },
  name: { color: Theme.textPrimary, fontSize: 17, fontWeight: '700' },
  email: { color: Theme.textMuted, fontSize: 13, marginTop: 2 },
  rolePill: {
    alignSelf: 'flex-start',
    marginTop: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: Theme.surfaceAlt,
  },
  rolePillAdmin: { backgroundColor: Theme.primarySoft },
  roleText: { color: Theme.textSecondary, fontSize: 12, fontWeight: '600' },
  roleTextAdmin: { color: Theme.primary },
  menuList: { flex: 1 },
  menuContent: { paddingTop: 8, paddingBottom: 12 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    paddingHorizontal: 20,
  },
  adminRow: { backgroundColor: Theme.primaryLight },
  rowText: { color: Theme.textPrimary, fontSize: 16 },
  signout: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderTopWidth: 1,
    borderTopColor: Theme.border,
  },
  signoutText: { color: Theme.danger, fontSize: 16, fontWeight: '600' },
});
