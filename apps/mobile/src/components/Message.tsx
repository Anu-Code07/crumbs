import { layout, radius, type, useTheme } from '@crumbs/blocks';
import { Pressable, StyleSheet, Text, View } from 'react-native';

type Props = { title: string; body?: string; action?: { label: string; onPress(): void } };

/** A full-screen message for empty and not-found states. */
export function Message({ title, body, action }: Props) {
  const theme = useTheme();
  return (
    <View style={[styles.screen, { backgroundColor: theme.bg }]}>
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={1.8}
        style={[type.title, styles.centred, { color: theme.ink }]}
      >
        {title}
      </Text>
      {body && <Text style={[type.body, styles.centred, { color: theme.muted }]}>{body}</Text>}
      {action && (
        <Pressable
          accessibilityRole="button"
          onPress={action.onPress}
          style={[styles.button, { backgroundColor: theme.ink }]}
        >
          <Text style={[type.itemName, { color: theme.bg }]}>{action.label}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: layout.screenPadding,
  },
  centred: { textAlign: 'center' },
  button: {
    minHeight: 48,
    marginTop: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: radius.pill,
    justifyContent: 'center',
  },
});
