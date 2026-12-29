import { layout, type, useTheme } from '@crumbs/blocks';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { flavourNames, flavours, type Flavour } from './doughnut';

type Props = { value: Flavour; onChange(flavour: Flavour): void };

export function FlavourPicker({ value, onChange }: Props) {
  const theme = useTheme();
  return (
    <View style={styles.group}>
      <Text style={[type.itemName, { fontSize: 16, color: theme.ink }]}>Flavour</Text>
      <View accessibilityRole="radiogroup" style={styles.row}>
        {flavourNames.map((name) => {
          const checked = name === value;
          return (
            <Pressable
              key={name}
              accessibilityRole="radio"
              accessibilityLabel={flavours[name].label}
              accessibilityState={{ checked }}
              onPress={() => onChange(name)}
              style={[styles.ring, { borderColor: checked ? theme.ink : 'transparent' }]}
            >
              <View style={[styles.dot, { backgroundColor: flavours[name].icing }]} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: 8 },
  row: { flexDirection: 'row', gap: 4, marginLeft: -3 },
  ring: {
    width: layout.touch + 10,
    height: layout.touch + 10,
    borderRadius: 27,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: { width: 38, height: 38, borderRadius: 19 },
});
