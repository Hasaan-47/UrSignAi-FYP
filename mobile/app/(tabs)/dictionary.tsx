import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Keyboard,
  ScrollView,
  StatusBar,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Glyph } from '@/components/ui/Glyph';
import { MagnifyingGlass, Play, X, SmileySad } from 'phosphor-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon } from '@/components/ui/Icon';
import { Enter } from '@/components/ui/Motion';
import { PressableScale } from '@/components/ui/PressableScale';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAllSigns, searchSigns, getCategories, Sign } from '@/services/signsApi';
import { supabase } from '@/lib/supabase';
import { Feature, Theme } from '@/constants/theme';

const F = Feature.dictionary;

export default function DictionaryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [signs, setSigns] = useState<Sign[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [searchFocused, setSearchFocused] = useState(false);
  const [userInitial, setUserInitial] = useState('U');

  // Sirf sabse naya request apna result dikhaye
  const requestId = useRef(0);

  useEffect(() => {
    loadCategories();
    loadSigns(null);
    loadUserInitial();
  }, []);

  const loadUserInitial = async () => {
    try {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      const name =
        user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email?.split('@')[0];
      if (name) setUserInitial(name.charAt(0).toUpperCase());
    } catch {
      // default 'U' rehne do
    }
  };

  const loadCategories = async () => {
    try {
      const data = await getCategories();
      setCategories(data);
    } catch (err) {
      console.error(err);
    }
  };

  const loadSigns = async (category: string | null) => {
    const myId = ++requestId.current;
    setLoading(true);
    try {
      const data = await getAllSigns(category ?? undefined);
      if (myId === requestId.current) setSigns(data);
    } catch (err) {
      console.error(err);
    } finally {
      if (myId === requestId.current) setLoading(false);
    }
  };

  const handleCategoryPress = (category: string | null) => {
    setActiveCategory(category);
    setQuery('');
    loadSigns(category);
  };

  const handleSearch = useCallback(async (text: string) => {
    const myId = ++requestId.current;
    setQuery(text);
    setActiveCategory(null);
    setLoading(true);
    try {
      const data = text.trim() ? await searchSigns(text.trim()) : await getAllSigns();
      if (myId === requestId.current) setSigns(data);
    } catch (err) {
      console.error(err);
    } finally {
      if (myId === requestId.current) setLoading(false);
    }
  }, []);

  const allCategories = ['All', ...categories];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={Theme.background} />

      <FlatList
        data={signs}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.listContent,
          {
            paddingTop: insets.top + (Platform.OS === 'android' ? 10 : 8),
            paddingBottom: insets.bottom + 96,
          },
        ]}
        ListHeaderComponent={
          <View style={styles.headerContainer}>
            {/* Top Bar */}
            <Enter index={0} style={styles.topBar}>
              <TouchableOpacity
                style={styles.backBtn}
                activeOpacity={0.6}
                onPress={() => router.push('/(tabs)')}
                accessibilityLabel="Back"
              >
                <Glyph name="back" size={16} color={Theme.textPrimary} />
              </TouchableOpacity>
              <View style={styles.profileBtn}>
                <Text style={styles.profileBtnText}>{userInitial}</Text>
              </View>
            </Enter>

            <Enter index={1}>
              <View style={styles.titleRow}>
                <LinearGradient colors={[F.from, F.to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.titleAccent} />
                <Text style={styles.eyebrow}>Pakistan Sign Language</Text>
              </View>
              <Text style={styles.navTitle}>Dictionary</Text>
              <Text style={styles.greetingDesc}>
                Search the PSL vocabulary in English or Urdu and watch how each sign is performed
              </Text>
            </Enter>

            {/* Search Field */}
            <Enter index={2} style={[styles.searchBar, searchFocused && styles.searchBarFocused]}>
              <Icon as={MagnifyingGlass} size="md" color={searchFocused ? F.solid : Theme.textMuted} style={{ marginRight: 10 }} />
              <TextInput
                accessibilityLabel="Search signs"
                style={styles.searchInput}
                placeholder="Search English or اردو (e.g. Help, مدد)"
                placeholderTextColor={Theme.textMuted}
                value={query}
                onChangeText={handleSearch}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                onSubmitEditing={() => Keyboard.dismiss()}
                returnKeyType="search"
              />
              {query.length > 0 && (
                <TouchableOpacity onPress={() => handleSearch('')} hitSlop={12} accessibilityRole="button" accessibilityLabel="Clear search" style={styles.clearBtn}>
                  <Icon as={X} size="sm" color={Theme.textSecondary} weight="bold" />
                </TouchableOpacity>
              )}
            </Enter>

            {/* Category Filter Chips */}
            <Enter index={3} style={styles.chipScrollContainer}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipScrollContent}
                keyboardShouldPersistTaps="handled"
              >
                {allCategories.map((item) => {
                  const isActive =
                    item === 'All' ? activeCategory === null : activeCategory === item;
                  return (
                    <PressableScale
                      key={item}
                      scaleTo={0.95}
                      onPress={() => handleCategoryPress(item === 'All' ? null : item)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isActive }}
                      style={[styles.chip, isActive ? styles.chipActive : styles.chipInactive]}
                    >
                      <Text style={[styles.chipText, isActive ? styles.chipTextActive : styles.chipTextInactive]}>
                        {item}
                      </Text>
                    </PressableScale>
                  );
                })}
              </ScrollView>
            </Enter>

            {/* Results Count Header */}
            <View style={styles.resultsRow}>
              <Text style={styles.resultsCategory} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                {activeCategory ?? (query ? `Results for "${query}"` : 'All signs')}
              </Text>
              <Text style={styles.resultsCount}>{signs.length} signs</Text>
            </View>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="small" color={Theme.primary} />
              <Text style={styles.loadingText}>Fetching PSL vocabulary…</Text>
            </View>
          ) : (
            <View style={styles.emptyBox}>
              <Icon as={SmileySad} size={44} color={Theme.textMuted} weight="duotone" style={{ marginBottom: 12 }} />
              <Text style={styles.emptyTitle}>No signs found</Text>
              <Text style={styles.emptySubtitle}>Try a different word or category</Text>
            </View>
          )
        }
        renderItem={({ item, index }) => {
          const first = index === 0;
          const last = index === signs.length - 1;
          return (
            <PressableScale
              scaleTo={0.985}
              style={[styles.row, first && styles.rowFirst, last && styles.rowLast]}
              onPress={() => router.push(`/dictionary/${item.id}`)}
              accessibilityRole="button"
              accessibilityLabel={`${item.display_name}, ${item.category || 'Vocabulary'}. Watch sign`}
            >
              <View style={styles.rowMain}>
                <Text style={styles.cardTitle}>{item.display_name}</Text>
                {!!item.urdu_word && (
                  <Text style={styles.urduText}>
                    {item.urdu_word}
                    {!!item.transliteration && <Text style={styles.translitText}>{`  ${item.transliteration}`}</Text>}
                  </Text>
                )}
                <View style={styles.rowMeta}>
                  <View style={styles.tag}>
                    <Text style={styles.tagText}>{item.category || 'Vocabulary'}</Text>
                  </View>
                  {item.variant > 1 && <Text style={styles.variantText}>Variant {item.variant}</Text>}
                </View>
              </View>
              <View style={styles.playBtn}>
                <Play size={26} color={F.solid} weight="duotone" />
              </View>
              {!last && <View style={styles.rowSeparator} />}
            </PressableScale>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.background },
  listContent: { paddingHorizontal: 20 },
  headerContainer: { marginBottom: 4 },

  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  backBtn: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: Theme.surface,
    alignItems: 'center', justifyContent: 'center', ...Theme.cardShadow,
  },
  profileBtn: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: Theme.textPrimary,
    alignItems: 'center', justifyContent: 'center',
  },
  profileBtnText: { fontSize: 15, fontWeight: '600', color: '#FFFFFF' },

  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  titleAccent: { width: 18, height: 4, borderRadius: 2 },
  eyebrow: { fontSize: 13, fontWeight: '700', color: F.solid, textTransform: 'uppercase', letterSpacing: 0.6 },
  navTitle: { fontSize: 30, lineHeight: 36, fontWeight: '700', color: Theme.textPrimary, letterSpacing: -0.6 },
  greetingDesc: { fontSize: 14, color: Theme.textSecondary, lineHeight: 20, marginTop: 6, marginBottom: 18 },

  searchBar: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Theme.surface,
    borderRadius: 14, borderWidth: 1.5, borderColor: 'transparent',
    paddingHorizontal: 14, height: 52, ...Theme.cardShadow,
  },
  searchBarFocused: { borderColor: F.solid },
  searchInput: {
    flex: 1, fontSize: 15, color: Theme.textPrimary, height: '100%',
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null),
  },
  clearBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -10 },

  chipScrollContainer: { marginTop: 14, marginHorizontal: -20 },
  chipScrollContent: { paddingHorizontal: 20, gap: 8 },
  chip: { paddingHorizontal: 16, minHeight: 40, justifyContent: 'center', borderRadius: 999, borderWidth: 1 },
  chipActive: { backgroundColor: F.solid, borderColor: F.solid },
  chipInactive: { backgroundColor: Theme.surface, borderColor: Theme.border },
  chipText: { fontSize: 13 },
  chipTextActive: { color: '#FFFFFF', fontWeight: '600' },
  chipTextInactive: { color: Theme.textSecondary, fontWeight: '500' },

  resultsRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline',
    marginTop: 24, marginBottom: 10, gap: 12,
  },
  resultsCategory: {
    flex: 1, fontSize: 12, fontWeight: '600', color: Theme.textMuted,
    letterSpacing: 1, textTransform: 'uppercase',
  },
  resultsCount: { fontSize: 12, fontWeight: '500', color: Theme.textMuted, fontVariant: ['tabular-nums'] },

  row: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Theme.surface,
    paddingVertical: 14, paddingHorizontal: 18, minHeight: 68,
  },
  rowFirst: { borderTopLeftRadius: 22, borderTopRightRadius: 22 },
  rowLast: { borderBottomLeftRadius: 22, borderBottomRightRadius: 22 },
  rowSeparator: {
    position: 'absolute', left: 18, right: 0, bottom: 0,
    height: StyleSheet.hairlineWidth, backgroundColor: Theme.border,
  },
  rowMain: { flex: 1, paddingRight: 12 },
  rowMeta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  tag: {},
  tagText: { fontSize: 12, fontWeight: '700', color: F.solid, textTransform: 'uppercase', letterSpacing: 0.5 },
  variantText: { fontSize: 12, color: Theme.textMuted },
  cardTitle: { fontSize: 17, fontWeight: '600', color: Theme.textPrimary, letterSpacing: -0.2 },
  urduText: { fontSize: 15, color: Theme.textSecondary, marginTop: 3 },
  translitText: { fontSize: 13, color: Theme.textMuted },
  playBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },

  loadingBox: { alignItems: 'center', paddingVertical: 48, gap: 10 },
  loadingText: { fontSize: 13, color: Theme.textMuted },
  emptyBox: { alignItems: 'center', paddingVertical: 48 },
  emptyTitle: { fontSize: 17, fontWeight: '600', color: Theme.textPrimary },
  emptySubtitle: { fontSize: 14, color: Theme.textSecondary, marginTop: 4 },
});
