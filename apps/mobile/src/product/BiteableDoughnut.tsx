import { Doughnut, useTheme } from '@crumbs/blocks';
import { useEffect, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Circle, G, Path } from 'react-native-svg';
import { flavours, type Bites, type Flavour } from './doughnut';
import { STAGE, StageArt } from './Stage';

type Mark = { x: number; y: number; r: number };

/** One entry per bite: `from` is where it grows from, `marks` are the tooth marks. */
const biteShapes: { from: { x: number; y: number }; marks: Mark[] }[] = [
  {
    from: { x: 340, y: 170 },
    marks: [
      { x: 318, y: 180, r: 40 },
      { x: 282, y: 146, r: 38 },
      { x: 334, y: 222, r: 30 },
    ],
  },
  {
    from: { x: 346, y: 280 },
    marks: [
      { x: 346, y: 280, r: 46 },
      { x: 322, y: 334, r: 46 },
      { x: 276, y: 244, r: 42 },
      { x: 284, y: 306, r: 40 },
    ],
  },
  {
    from: { x: 250, y: 410 },
    marks: [
      { x: 270, y: 384, r: 52 },
      { x: 206, y: 406, r: 42 },
      { x: 232, y: 346, r: 42 },
    ],
  },
];

const reduceMotion = ReduceMotion.System;

export function BiteableDoughnut({ flavour, bites }: { flavour: Flavour; bites: Bites }) {
  const theme = useTheme();
  const squash = useSharedValue(0);

  useEffect(() => {
    if (bites === 0) return;
    squash.set(
      withSequence(
        withTiming(1, { duration: 80, reduceMotion }),
        withSpring(0, { damping: 9, stiffness: 260, reduceMotion }),
      ),
    );
  }, [bites, squash]);

  const squashed = useAnimatedStyle(() => ({
    transform: [{ scaleX: 1 + 0.05 * squash.get() }, { scaleY: 1 - 0.07 * squash.get() }],
  }));

  return (
    <>
      <Animated.View style={[StyleSheet.absoluteFill, squashed]}>
        <StageArt>
          <G transform={`translate(${STAGE.x} ${STAGE.y}) scale(1.46)`}>
            <Doughnut hole={theme.heroSoft} icing={flavours[flavour].icing} />
          </G>
        </StageArt>
        {biteShapes.slice(0, bites).map(({ from, marks }, index) => (
          <Bite key={index} from={from}>
            {marks.map((mark) => (
              <Circle key={mark.x} cx={mark.x} cy={mark.y} r={mark.r} fill={theme.heroSoft} />
            ))}
          </Bite>
        ))}
      </Animated.View>
      {/* The key restarts the fall on every bite. */}
      {bites > 0 && <Crumbs key={bites} />}
    </>
  );
}

function Bite({ from, children }: { from: { x: number; y: number }; children: ReactNode }) {
  const size = useSharedValue(0);
  useEffect(() => {
    size.set(withTiming(1, { duration: 140, easing: Easing.out(Easing.back(1.6)), reduceMotion }));
  }, [size]);
  const growing = useAnimatedStyle(() => ({ transform: [{ scale: size.get() }] }));
  const origin = `${(from.x / STAGE.width) * 100}% ${(from.y / STAGE.height) * 100}%`;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: origin }, growing]}>
      <StageArt>{children}</StageArt>
    </Animated.View>
  );
}

function Crumbs() {
  const fall = useSharedValue(0);
  useEffect(() => {
    fall.set(withTiming(1, { duration: 420, easing: Easing.in(Easing.quad), reduceMotion }));
  }, [fall]);
  const falling = useAnimatedStyle(() => ({
    opacity: Math.min(1, fall.get() * 3),
    transform: [{ translateY: -36 * (1 - fall.get()) }],
  }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, falling]}>
      <StageArt>
        <Path
          d="M330 130H331 M352 160H353 M344 116H345"
          stroke="#D98A45"
          strokeWidth={9}
          strokeLinecap="round"
        />
      </StageArt>
    </Animated.View>
  );
}
