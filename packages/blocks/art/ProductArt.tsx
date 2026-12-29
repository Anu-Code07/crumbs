import { Fragment, type ReactElement } from 'react';
import Svg, { Ellipse, G, Path, Rect } from 'react-native-svg';
import type { ArtName } from '../products';
import { onAccent } from '../theme';
import { Doughnut } from './Doughnut';
import { Gingerbread } from './Gingerbread';
import { Laddoo } from './Laddoo';
import { Eclair, KajuKatli, PlumCake } from './Sweets';

/** Translucent, so it works on every theme's floor. */
const Shadow = ({ y, rx }: { y: number; rx: number }) => (
  <Ellipse cx={85} cy={y} rx={rx} ry={7} fill={onAccent} opacity={0.14} />
);

const desserts: Record<ArtName, (stage: string) => ReactElement> = {
  doughnut: (stage) => (
    <G>
      <Shadow y={130} rx={50} />
      <G transform="translate(85 76) scale(0.52)">
        <Doughnut hole={stage} />
      </G>
    </G>
  ),
  eclair: () => (
    <G>
      <Shadow y={128} rx={56} />
      <Eclair />
    </G>
  ),
  laddoos: () => (
    <G>
      <Path d="M18 118H152V124Q144 136 128 136H42Q26 136 18 124Z" fill="#FFD84A" />
      <Laddoo x={56} y={94} scale={0.54} />
      <Laddoo x={114} y={94} scale={0.54} />
      <Laddoo x={85} y={50} scale={0.56} />
    </G>
  ),
  'kaju-katli': () => <KajuKatli />,
  gingerbread: () => (
    <G transform="translate(85 76) scale(0.62)">
      <Gingerbread />
    </G>
  ),
  'plum-cake': () => <PlumCake />,
};

type Props = { name: ArtName; stage: string; floor?: string; width?: number };

/** A dessert on its stage. The caller paints `stage` behind it; `floor` fills the bottom strip. */
export function ProductArt({ name, stage, floor, width = 170 }: Props) {
  return (
    <Svg width={width} height={(width * 150) / 170} viewBox="0 0 170 150">
      {floor && <Rect y={118} width={170} height={32} fill={floor} />}
      {/* Keyed for the same reason as BannerArt. */}
      <Fragment key={name}>{desserts[name](stage)}</Fragment>
    </Svg>
  );
}
