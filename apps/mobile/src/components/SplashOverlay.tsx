import { ThemeProvider, themes } from '@crumbs/blocks';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeOut, ReduceMotion } from 'react-native-reanimated';
import { BiteableDoughnut } from '../product/BiteableDoughnut';
import { STAGE } from '../product/Stage';

const BITE_AT_MS = 200;
const DONE_AT_MS = 700;

/**
 * Picks up where the native splash screen stops: same colour, same doughnut, same place.
 * Keep the size and colour in step with expo-splash-screen in app.json.
 */
const DOUGHNUT = 200;
const scale = DOUGHNUT / 292; // The doughnut is 292 wide in the stage's drawing space.
const box = { width: STAGE.width * scale, height: STAGE.height * scale };
const centring = { marginTop: -2 * (STAGE.y - STAGE.height / 2) * scale };

export function SplashOverlay() {
  const [step, setStep] = useState<'whole' | 'bitten' | 'done'>('whole');

  useEffect(() => {
    const bite = setTimeout(() => setStep('bitten'), BITE_AT_MS);
    const done = setTimeout(() => setStep('done'), DONE_AT_MS);
    return () => {
      clearTimeout(bite);
      clearTimeout(done);
    };
  }, []);

  if (step === 'done') return null;
  return (
    <Animated.View
      testID="splash"
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      exiting={FadeOut.duration(250).reduceMotion(ReduceMotion.System)}
      style={styles.cover}
    >
      <ThemeProvider name="everyday">
        <View style={[box, centring]}>
          <BiteableDoughnut flavour="strawberry" bites={step === 'bitten' ? 1 : 0} />
        </View>
      </ThemeProvider>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cover: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: themes.everyday.heroSoft,
  },
});
