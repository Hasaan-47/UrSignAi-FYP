import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  MagnifyingGlass,
  PencilSimple,
  Plus,
  Trash,
  VideoCamera,
  X,
} from 'phosphor-react-native';
import { Icon } from '@/components/ui/Icon';
import { haptic } from '@/components/ui/Motion';
import { Theme } from '@/constants/theme';
import {
  AdminSign,
  createAdminSign,
  deleteAdminSign,
  toggleAdminSign,
  updateAdminSign,
} from '@/services/adminApi';

type Props = {
  signs: AdminSign[];
  loading: boolean;
  onRefresh: () => void;
  bottomPad: number;
};

export default function AdminSignsTab({ signs, loading, onRefresh, bottomPad }: Props) {
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [busyId, setBusyId] = useState<string | null>(null);

  // Add / Edit Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminSign | null>(null);
  const [saving, setSaving] = useState(false);

  const [word, setWord] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [catInput, setCatInput] = useState('');
  const [urduWord, setUrduWord] = useState('');
  const [translit, setTranslit] = useState('');
  const [variant, setVariant] = useState('1');
  const [eligible, setEligible] = useState(true);
  const [videoAsset, setVideoAsset] = useState<{
    uri: string;
    name: string;
    mime: string;
  } | null>(null);

  const categories = useMemo(() => {
    const set = new Set<string>();
    signs.forEach((s) => {
      if (s.category) set.add(s.category);
    });
    return ['All', ...Array.from(set).sort()];
  }, [signs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return signs.filter((s) => {
      if (category !== 'All' && s.category !== category) return false;
      if (!q) return true;
      return (
        (s.word || '').toLowerCase().includes(q) ||
        (s.display_name || '').toLowerCase().includes(q) ||
        (s.urdu_word || '').toLowerCase().includes(q) ||
        (s.transliteration || '').toLowerCase().includes(q)
      );
    });
  }, [signs, search, category]);

  const openAdd = () => {
    setEditing(null);
    setWord('');
    setDisplayName('');
    setCatInput('');
    setUrduWord('');
    setTranslit('');
    setVariant('1');
    setEligible(true);
    setVideoAsset(null);
    setModalOpen(true);
  };

  const openEdit = (s: AdminSign) => {
    setEditing(s);
    setWord(s.word);
    setDisplayName(s.display_name ?? '');
    setCatInput(s.category ?? '');
    setUrduWord(s.urdu_word ?? '');
    setTranslit(s.transliteration ?? '');
    setVariant(String(s.variant ?? 1));
    setEligible(Boolean(s.is_learning_eligible));
    setVideoAsset(null);
    setModalOpen(true);
  };

  const pickVideo = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission needed', 'Please allow media library access to pick a sign video.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['videos'],
      allowsEditing: false,
      quality: 1,
    });
    if (res.canceled || !res.assets?.length) return;
    const asset = res.assets[0];
    setVideoAsset({
      uri: asset.uri,
      name: asset.fileName || `sign_${Date.now()}.mp4`,
      mime: asset.mimeType || 'video/mp4',
    });
  };

  const handleSave = async () => {
    if (!displayName.trim() || !catInput.trim()) {
      Alert.alert('Missing fields', 'Display name and category are required.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await updateAdminSign(editing.id, {
          display_name: displayName.trim(),
          category: catInput.trim() || null,
          urdu_word: urduWord.trim() || null,
          transliteration: translit.trim() || null,
          is_learning_eligible: eligible,
        });
      } else {
        if (!word.trim()) {
          Alert.alert('Missing word', 'Please enter a canonical word (e.g. hello).');
          setSaving(false);
          return;
        }
        if (!videoAsset) {
          Alert.alert('Missing video', 'Please pick a sign video (.mp4 / .mov).');
          setSaving(false);
          return;
        }
        await createAdminSign({
          word: word.trim(),
          display_name: displayName.trim(),
          category: catInput.trim(),
          urdu_word: urduWord.trim() || undefined,
          transliteration: translit.trim() || undefined,
          variant: Math.max(1, parseInt(variant, 10) || 1),
          is_learning_eligible: eligible,
          videoUri: videoAsset.uri,
          videoName: videoAsset.name,
          videoMime: videoAsset.mime,
        });
      }
      haptic.success();
      setModalOpen(false);
      onRefresh();
    } catch (err: any) {
      haptic.error();
      Alert.alert('Error', err?.message || 'Could not save sign');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (s: AdminSign) => {
    setBusyId(s.id);
    try {
      await toggleAdminSign(s.id);
      haptic.tap();
      onRefresh();
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Could not toggle sign');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = (s: AdminSign) => {
    Alert.alert(
      'Delete sign?',
      `Delete "${s.display_name || s.word}" (v${s.variant})? Signs with practice attempts cannot be deleted.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setBusyId(s.id);
            try {
              await deleteAdminSign(s.id);
              haptic.success();
              onRefresh();
            } catch (err: any) {
              haptic.error();
              Alert.alert('Cannot Delete', err?.message || 'Delete failed');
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
      {/* Search + Add Row */}
      <View style={styles.toolbar}>
        <View style={styles.searchBox}>
          <Icon as={MagnifyingGlass} size={17} color={Theme.textMuted} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search word, Urdu, transliteration..."
            placeholderTextColor={Theme.textMuted}
          />
          {!!search && (
            <Pressable onPress={() => setSearch('')} hitSlop={8}>
              <Icon as={X} size={16} color={Theme.textMuted} />
            </Pressable>
          )}
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={openAdd} activeOpacity={0.85}>
          <Icon as={Plus} size={18} color="#FFFFFF" weight="bold" />
          <Text style={styles.addBtnText}>Add</Text>
        </TouchableOpacity>
      </View>

      {/* Category Filter */}
      <View style={{ maxHeight: 44 }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catScroll}
        >
          {categories.map((c) => {
            const active = c === category;
            return (
              <TouchableOpacity
                key={c}
                onPress={() => setCategory(c)}
                style={[styles.catPill, active && styles.catPillActive]}
              >
                <Text style={[styles.catText, active && styles.catTextActive]}>{c}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <Text style={styles.countLine}>{filtered.length} signs</Text>

      {loading && signs.length === 0 ? (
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
            const busy = busyId === item.id;
            return (
              <View style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={{ flex: 1 }}>
                    <View style={styles.titleRow}>
                      <Text style={styles.signTitle} numberOfLines={1}>
                        {item.display_name || item.word}
                      </Text>
                      <View style={styles.varBadge}>
                        <Text style={styles.varText}>v{item.variant}</Text>
                      </View>
                    </View>
                    <Text style={styles.signMeta}>
                      {item.word} · {item.category || 'Uncategorized'}
                    </Text>
                    {!!item.urdu_word && (
                      <Text style={styles.urduText}>{item.urdu_word}</Text>
                    )}
                  </View>

                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor: item.is_learning_eligible
                          ? Theme.primaryLight
                          : Theme.surfaceAlt,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        {
                          color: item.is_learning_eligible
                            ? Theme.primary
                            : Theme.textMuted,
                        },
                      ]}
                    >
                      {item.is_learning_eligible ? 'Learning On' : 'Disabled'}
                    </Text>
                  </View>
                </View>

                <View style={styles.actionsRow}>
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => handleToggle(item)}
                    disabled={busy}
                  >
                    <Text style={styles.actionText}>
                      {item.is_learning_eligible ? 'Disable' : 'Enable'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => openEdit(item)}
                    disabled={busy}
                  >
                    <Icon as={PencilSimple} size={15} color={Theme.textSecondary} />
                    <Text style={styles.actionText}>Edit</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.actionBtn, styles.deleteBtn]}
                    onPress={() => handleDelete(item)}
                    disabled={busy}
                  >
                    <Icon as={Trash} size={15} color={Theme.danger} />
                  </TouchableOpacity>
                </View>
              </View>
            );
          }}
        />
      )}

      {/* Add / Edit Sign Modal */}
      <Modal
        visible={modalOpen}
        animationType="slide"
        transparent
        statusBarTranslucent
        onRequestClose={() => setModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalSheet,
              { paddingBottom: Math.max(insets.bottom, 18) },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editing ? 'Edit Sign' : 'Add New Sign'}
              </Text>
              <Pressable onPress={() => setModalOpen(false)} hitSlop={10}>
                <Icon as={X} size={22} color={Theme.textSecondary} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {!editing && (
                <View style={styles.row2}>
                  <View style={{ flex: 2 }}>
                    <Text style={styles.fieldLbl}>Canonical Word *</Text>
                    <TextInput
                      style={styles.fieldInput}
                      value={word}
                      onChangeText={setWord}
                      placeholder="e.g. thank_you"
                      placeholderTextColor={Theme.textMuted}
                      autoCapitalize="none"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.fieldLbl}>Variant</Text>
                    <TextInput
                      style={styles.fieldInput}
                      value={variant}
                      onChangeText={setVariant}
                      keyboardType="number-pad"
                    />
                  </View>
                </View>
              )}

              <Text style={styles.fieldLbl}>Display Name *</Text>
              <TextInput
                style={styles.fieldInput}
                value={displayName}
                onChangeText={setDisplayName}
                placeholder="e.g. Thank You"
                placeholderTextColor={Theme.textMuted}
              />

              <Text style={styles.fieldLbl}>Category *</Text>
              <TextInput
                style={styles.fieldInput}
                value={catInput}
                onChangeText={setCatInput}
                placeholder="e.g. Greetings & Courtesy"
                placeholderTextColor={Theme.textMuted}
              />

              <Text style={styles.fieldLbl}>Urdu Word</Text>
              <TextInput
                style={styles.fieldInput}
                value={urduWord}
                onChangeText={setUrduWord}
                placeholder="شکریہ"
                placeholderTextColor={Theme.textMuted}
              />

              <Text style={styles.fieldLbl}>Transliteration</Text>
              <TextInput
                style={styles.fieldInput}
                value={translit}
                onChangeText={setTranslit}
                placeholder="e.g. Shukriya"
                placeholderTextColor={Theme.textMuted}
              />

              <View style={styles.switchRow}>
                <Text style={styles.switchLbl}>Eligible for Learning Levels</Text>
                <Switch
                  value={eligible}
                  onValueChange={setEligible}
                  trackColor={{ false: Theme.borderStrong, true: Theme.primarySoft }}
                  thumbColor={eligible ? Theme.primary : '#fff'}
                />
              </View>

              {!editing && (
                <TouchableOpacity style={styles.pickBtn} onPress={pickVideo}>
                  <Icon as={VideoCamera} size={20} color={Theme.primary} weight="duotone" />
                  <Text style={styles.pickBtnText} numberOfLines={1}>
                    {videoAsset ? videoAsset.name : 'Pick Sign Video (.mp4 / .mov)'}
                  </Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={[styles.saveBtn, saving && { opacity: 0.6 }]}
                onPress={handleSave}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.saveBtnText}>
                    {editing ? 'Save Changes' : 'Upload & Create Sign'}
                  </Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  toolbar: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 12 },
  searchBox: {
    flex: 1,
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
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Theme.primary,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 44,
  },
  addBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },

  catScroll: { paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
  catPill: {
    backgroundColor: Theme.surface,
    borderWidth: 1,
    borderColor: Theme.border,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  catPillActive: { backgroundColor: Theme.primary, borderColor: Theme.primary },
  catText: { fontSize: 12, fontWeight: '600', color: Theme.textSecondary },
  catTextActive: { color: '#fff' },

  countLine: {
    paddingHorizontal: 18,
    paddingBottom: 6,
    fontSize: 12,
    fontWeight: '600',
    color: Theme.textMuted,
  },

  card: {
    backgroundColor: Theme.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: Theme.border,
    marginBottom: 10,
    ...Theme.cardShadow,
  },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  signTitle: { fontSize: 15.5, fontWeight: '700', color: Theme.textPrimary },
  varBadge: {
    backgroundColor: Theme.surfaceAlt,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  varText: { fontSize: 11, fontWeight: '700', color: Theme.textSecondary },
  signMeta: { fontSize: 12, color: Theme.textMuted, marginTop: 2 },
  urduText: { fontSize: 15, color: Theme.primary, marginTop: 3 },
  statusBadge: { borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4 },
  statusText: { fontSize: 11, fontWeight: '700' },

  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Theme.border,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Theme.surfaceAlt,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  actionText: { fontSize: 12.5, fontWeight: '600', color: Theme.textPrimary },
  deleteBtn: { marginLeft: 'auto', backgroundColor: Theme.dangerLight },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.48)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: Theme.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '88%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: Theme.textPrimary },
  row2: { flexDirection: 'row', gap: 10 },
  fieldLbl: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.textSecondary,
    marginTop: 10,
    marginBottom: 5,
  },
  fieldInput: {
    backgroundColor: Theme.surfaceAlt,
    borderWidth: 1,
    borderColor: Theme.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    color: Theme.textPrimary,
    fontSize: 14,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  switchLbl: { fontSize: 14, fontWeight: '600', color: Theme.textPrimary },
  pickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Theme.primaryLight,
    borderWidth: 1,
    borderColor: Theme.primarySoft,
    borderRadius: 12,
    padding: 13,
    marginTop: 14,
  },
  pickBtnText: { flex: 1, fontSize: 13.5, fontWeight: '600', color: Theme.primary },
  saveBtn: {
    backgroundColor: Theme.primary,
    borderRadius: 14,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
  },
  saveBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
