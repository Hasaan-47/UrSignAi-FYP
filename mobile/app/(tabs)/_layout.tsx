import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BookOpenText, GraduationCap, HandWaving, House, VideoCamera } from 'phosphor-react-native';
import type { Icon as PhosphorIcon } from 'phosphor-react-native';
import { Theme } from '@/constants/theme';
import { haptic } from '@/components/ui/Motion';
import { useKeyboard } from '@/hooks/useKeyboard';

const TABS: { name: string; title: string; icon: PhosphorIcon }[] = [
  { name: 'index', title: 'Home', icon: House },
  { name: 'translate', title: 'Translate', icon: HandWaving },
  { name: 'practice', title: 'Practice', icon: VideoCamera },
  { name: 'dictionary', title: 'Dictionary', icon: BookOpenText },
  { name: 'learn', title: 'Learn', icon: GraduationCap },
];

/** Icon + label tab bar. Outline icons; the selected tab switches to the filled weight. */
function AppTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 8);
  const keyboard = useKeyboard();

  // Native apps hide the tab bar while typing; otherwise on edge-to-edge
  // Android it floats above the keyboard and eats the space for the input.
  if (keyboard.visible) return null;

  return (
    <View style={[styles.bar, { paddingBottom: bottomPad }]}>
      {TABS.map((tab) => {
        const route = state.routes.find((r) => r.name === tab.name);
        if (!route) return null;
        const focused = state.routes[state.index]?.name === tab.name;
        const color = focused ? Theme.primary : Theme.textMuted;
        const IconCmp = tab.icon;

        const onPress = () => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) {
            haptic.tap();
            navigation.navigate(route.name, route.params);
          }
        };

        return (
          <Pressable
            key={tab.name}
            onPress={onPress}
            accessibilityRole="tab"
            accessibilityLabel={tab.title}
            accessibilityState={{ selected: focused }}
            style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
          >
            <View style={styles.iconWrap}>
              <IconCmp size={24} color={color} weight={focused ? 'fill' : 'regular'} />
            </View>
            <Text style={[styles.label, focused && styles.labelActive]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} maxFontSizeMultiplier={1.3}>
              {tab.title}
            </Text>
            <View style={[styles.dot, focused && styles.dotActive]} />
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs tabBar={(props) => <AppTabBar {...props} />} screenOptions={{ headerShown: false }}>
      {TABS.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} options={{ title: t.title }} />
      ))}
      <Tabs.Screen name="explore" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Theme.border,
    paddingTop: 6,
    paddingHorizontal: 4,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    minHeight: 48,
    justifyContent: 'center',
  },
  itemPressed: { opacity: 0.6, transform: [{ scale: 0.96 }] },
  iconWrap: { height: 28, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  dot: { width: 4, height: 4, borderRadius: 2, marginTop: 3, backgroundColor: 'transparent' },
  dotActive: { backgroundColor: Theme.primary },
  label: {
    fontSize: 11,
    fontWeight: '500',
    color: Theme.textMuted,
  },
  labelActive: {
    color: Theme.primary,
    fontWeight: '600',
  },
});
