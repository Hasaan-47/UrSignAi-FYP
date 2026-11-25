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
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAllSigns, searchSigns, getCategories, Sign } from '@/services/signsApi';
import { supabase } from '@/lib/supabase';
import { Theme } from '@/constants/theme';

export default function DictionaryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [signs, setSigns] = useState<Sign[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [searchFocused, setSearchFocused] = useState(false);
  const [savedSigns, setSavedSigns] = useState<Set<string>>(new Set());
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

  const toggleSaved = (id: string) => {
    setSavedSigns((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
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
            <View style={styles.topBar}>
              <TouchableOpacity
                style={styles.menuBtn}
                activeOpacity={0.7}
                onPress={() => router.push('/(tabs)')}
              >
                <Ionicons name="arrow-back" size={20} color={Theme.textPrimary} />
              </TouchableOpacity>
              <Text style={styles.navTitle}>PSL Dictionary</Text>
              <View style={styles.profileBtn}>
                <Text style={styles.profileBtnText}>{userInitial}</Text>
              </View>
            </View>

            <Text style={styles.greetingDesc}>
              Search the PSL vocabulary in English or Urdu and watch how each sign is performed
            </Text>

            {/* Search Bar */}
            <View style={[styles.searchBar, searchFocused && styles.searchBarFocused]}>
              <Ionicons
                name="search"
                size={20}
                color={searchFocused ? Theme.primary : Theme.textMuted}
                style={styles.searchIcon}
              />
              <TextInput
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
                <TouchableOpacity onPress={() => handleSearch('')} hitSlop={12}>
                  <Ionicons name="close-circle" size={20} color={Theme.textMuted} />
                </TouchableOpacity>
              )}
            </View>

            {/* Category Filter Chips */}
            <View style={styles.chipScrollContainer}>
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
                    <TouchableOpacity
                      key={item}
                      onPress={() => handleCategoryPress(item === 'All' ? null : item)}
                      activeOpacity={0.8}
                      style={[styles.chip, isActive ? styles.chipActive : styles.chipInactive]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          isActive ? styles.chipTextActive : styles.chipTextInactive,
                        ]}
                      >
                        {item}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* Results Count Header */}
            <View style={styles.resultsRow}>
              <Text style={styles.resultsCategory}>
                {activeCategory ?? (query ? `Results for "${query}"` : 'All Signs')}
              </Text>
              <View style={styles.resultsBadge}>
                <Text style={styles.resultsCount}>{signs.length} signs</Text>
              </View>
            </View>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={Theme.primary} />
              <Text style={styles.loadingText}>Fetching PSL vocabulary...</Text>
            </View>
          ) : (
            <View style={styles.emptyBox}>
              <View style={styles.emptyIconCircle}>
                <Ionicons name="search-outline" size={32} color={Theme.textMuted} />
              </View>
              <Text style={styles.emptyTitle}>No signs found</Text>
              <Text style={styles.emptySubtitle}>Try a different word or category</Text>
            </View>
          )
        }
        renderItem={({ item }) => {
          const isSaved = savedSigns.has(item.id);
          return (
            <TouchableOpacity
              style={styles.card}
              activeOpacity={0.82}
              onPress={() => router.push(`/dictionary/${item.id}`)}
            >
              <View style={styles.cardMain}>
                <View style={styles.cardHeaderRow}>
                  <Text style={styles.cardTitle}>{item.display_name}</Text>
                  <TouchableOpacity
                    onPress={() => toggleSaved(item.id)}
                    hitSlop={12}
                    style={styles.bookmarkButton}
                  >
                    <Ionicons
                      name={isSaved ? 'bookmark' : 'bookmark-outline'}
                      size={22}
                      color={isSaved ? Theme.accentAmber : Theme.textMuted}
                    />
                  </TouchableOpacity>
                </View>

                {/* Urdu + Roman Urdu */}
                {!!item.urdu_word && (
                  <View style={styles.urduRow}>
                    <Text style={styles.urduText}>{item.urdu_word}</Text>
                    {!!item.transliteration && (
                      <Text style={styles.translitText}>• {item.transliteration}</Text>
                    )}
                  </View>
                )}

                {/* Tags Row — only real fields, no fabricated data */}
                <View style={styles.tagsRow}>
                  <View style={styles.tagPill}>
                    <Text style={styles.tagPillText}>{item.category || 'Vocabulary'}</Text>
                  </View>

                  {item.variant > 1 && (
                    <View style={[styles.tagPill, styles.tagVariant]}>
                      <Text style={[styles.tagPillText, { color: '#7C3AED' }]}>v{item.variant}</Text>
                    </View>
                  )}
                </View>
              </View>

              <View style={styles.chevronBox}>
                <Ionicons name="play-circle-outline" size={26} color={Theme.primary} />
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.background,
  },
  listContent: {
    paddingHorizontal: 16,
  },
  headerContainer: {
    marginBottom: 12,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  menuBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Theme.surface,
    borderWidth: 1,
    borderColor: Theme.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...Theme.cardShadow,
  },
  navTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Theme.textPrimary,
    letterSpacing: 0.2,
  },
  profileBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Theme.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Theme.border,
  },
  profileBtnText: {
    color: Theme.primary,
    fontSize: 14,
    fontWeight: '800',
  },
  greetingDesc: {
    color: Theme.textSecondary,
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
    marginTop: 4,
    marginBottom: 16,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.surface,
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 50,
    borderWidth: 1,
    borderColor: Theme.border,
    marginBottom: 14,
    ...Theme.cardShadow,
  },
  searchBarFocused: {
    borderColor: Theme.primary,
    borderWidth: 1.5,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: Theme.textPrimary,
    fontWeight: '600',
    paddingVertical: 10,
  },
  chipScrollContainer: {
    height: 40,
    marginBottom: 16,
  },
  chipScrollContent: {
    alignItems: 'center',
    paddingRight: 10,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 16,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipActive: {
    backgroundColor: Theme.primary,
  },
  chipInactive: {
    backgroundColor: Theme.surface,
    borderWidth: 1,
    borderColor: Theme.border,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '700',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  chipTextInactive: {
    color: Theme.textSecondary,
  },
  resultsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  resultsCategory: {
    fontSize: 15,
    fontWeight: '800',
    color: Theme.textPrimary,
  },
  resultsBadge: {
    backgroundColor: Theme.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  resultsCount: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.primary,
  },
  loadingBox: {
    paddingVertical: 60,
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '600',
    color: Theme.textMuted,
  },
  emptyBox: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Theme.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Theme.textPrimary,
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 13,
    color: Theme.textMuted,
    textAlign: 'center',
    paddingHorizontal: 30,
  },
  card: {
    backgroundColor: Theme.surface,
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Theme.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...Theme.cardShadow,
  },
  cardMain: {
    flex: 1,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Theme.textPrimary,
  },
  bookmarkButton: {
    padding: 4,
    marginRight: 8,
  },
  urduRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 2,
  },
  urduText: {
    fontSize: 18,
    fontWeight: '700',
    color: Theme.primary,
    writingDirection: 'rtl',
  },
  translitText: {
    fontSize: 12,
    color: Theme.textMuted,
    fontStyle: 'italic',
  },
  tagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
    marginTop: 8,
  },
  tagPill: {
    backgroundColor: Theme.surfaceAlt,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  tagPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: Theme.textSecondary,
    letterSpacing: 0.3,
  },
  tagVariant: {
    backgroundColor: '#F5F3FF',
  },
  chevronBox: {
    paddingLeft: 8,
  },
});