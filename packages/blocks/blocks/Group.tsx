import { StyleSheet, View } from 'react-native';
import type { BlockProps } from '../host';
import { SurfaceProvider, useSurfaceFor } from '../Surface';
import { radius } from '../theme';

/** Holds other blocks. With a background it also sets the text colour of everything inside. */
export function Group({ block, children }: BlockProps<'group'>) {
  const surface = useSurfaceFor(block.background);
  return (
    <SurfaceProvider value={surface}>
      <View
        style={[
          block.direction === 'row' ? styles.row : styles.column,
          block.background !== 'none' && [styles.filled, { backgroundColor: surface.color }],
        ]}
      >
        {children}
      </View>
    </SurfaceProvider>
  );
}

const styles = StyleSheet.create({
  column: { gap: 12 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
  filled: { padding: 20, borderRadius: radius.card },
});
