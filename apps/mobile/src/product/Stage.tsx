import { useTheme } from '@crumbs/blocks';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

/** The drawing space of the product hero, and the centre of its disc. */
export const STAGE = { width: 390, height: 500, x: 195, y: 276 } as const;

/** Every layer shares one drawing space, so layers can move separately and still line up. */
export function StageArt({ children }: { children: ReactNode }) {
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox={`0 0 ${STAGE.width} ${STAGE.height}`}>
      {children}
    </Svg>
  );
}

type Props = { label: string; children: ReactNode };

export function Stage({ label, children }: Props) {
  const theme = useTheme();
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={styles.stage}>
      <StageArt>
        <Circle cx={STAGE.x} cy={STAGE.y} r={196} fill={theme.heroSoft} />
      </StageArt>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    aspectRatio: STAGE.width / STAGE.height,
  },
});
