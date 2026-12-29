import { Fragment, type ReactElement } from 'react';
import Svg, { Circle, G, Path } from 'react-native-svg';
import type { Block } from '../schema';
import type { Theme } from '../theme';
import { useTheme } from '../ThemeContext';
import { Doughnut } from './Doughnut';
import { Gingerbread } from './Gingerbread';
import { Diya, Laddoo } from './Laddoo';

type BannerArtName = Extract<Block, { type: 'banner' }>['art'];

const desserts: Record<BannerArtName, (theme: Theme) => ReactElement> = {
  doughnut: (theme) => (
    <G transform="translate(270 140) scale(1.02)">
      <Doughnut hole={theme.heroSoft} />
    </G>
  ),
  laddoos: () => (
    <G>
      <Laddoo x={224} y={156} scale={0.76} />
      <Laddoo x={300} y={156} scale={0.76} />
      <Laddoo x={262} y={98} scale={0.8} />
      <Path d="M172 190H352V198Q340 212 318 212H206Q184 212 172 198Z" fill="#FFD84A" />
      <Diya x={206} />
      <Diya x={262} />
      <Diya x={318} />
    </G>
  ),
  gingerbread: () => (
    <G transform="translate(266 130) scale(0.98)">
      <Gingerbread />
    </G>
  ),
};

/** The dessert follows the layout; the disc, garland and snow follow the theme. */
export function BannerArt({ name }: { name: BannerArtName }) {
  const theme = useTheme();
  return (
    <Svg width={350} height={248} viewBox="0 0 350 248">
      <Circle cx={270} cy={144} r={125} fill={theme.heroSoft} />
      {theme.decoration === 'garland' && (
        <Path d="M150 -2Q205 40 250 4Q300 42 352 0" fill="none" stroke="#FFD84A" strokeWidth={10} strokeLinecap="round" strokeDasharray="0 11" />
      )}
      {/* Keyed: a reused SVG group keeps the previous dessert's transform on iOS. */}
      <Fragment key={name}>{desserts[name](theme)}</Fragment>
      {theme.decoration === 'snow' && (
        <G>
          <Path d="M330 60H331 M206 108H207 M336 142H337 M190 176H191 M318 22H319 M240 22H241 M338 214H339" stroke="#FFFFFF" strokeWidth={9} strokeLinecap="round" />
          <Path d="M150 248Q200 214 256 236Q306 214 350 230V248Z" fill="#FFFFFF" />
        </G>
      )}
    </Svg>
  );
}
