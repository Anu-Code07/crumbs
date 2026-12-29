import { fonts, onAccent, radius, useTheme } from '@crumbs/blocks';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from './Icon';

const tabs: Record<string, { label: string; icon: IconName }> = {
  index: { label: 'Shop', icon: 'shop' },
  saved: { label: 'Saved', icon: 'saved' },
  orders: { label: 'Orders', icon: 'orders' },
};

export function TabBar({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const theme = useTheme();

  return (
    <View
      accessibilityRole="tablist"
      style={[styles.bar, { bottom: Math.max(24, insets.bottom), backgroundColor: theme.nav }]}
    >
      {state.routes.map((route, index) => {
        const tab = tabs[route.name];
        if (!tab) return null;
        const selected = state.index === index;
        const color = selected ? onAccent : '#FFFFFF';
        const press = () => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!selected && !event.defaultPrevented) navigateToTab(route.key);
        };
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityLabel={tab.label}
            accessibilityState={{ selected }}
            onPress={press}
            style={[styles.tab, selected && { backgroundColor: theme.accent }]}
          >
            <Icon name={tab.icon} color={color} />
            <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={[styles.label, { color }]}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 20,
    right: 20,
    height: 62,
    paddingHorizontal: 8,
    borderRadius: 31,
    flexDirection: 'row',
    alignItems: 'center',
  },
  tab: {
    flex: 1,
    height: 46,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  label: { fontFamily: fonts.bold, fontSize: 16 },
});
