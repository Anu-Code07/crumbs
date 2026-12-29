import type { ReactElement } from 'react';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { useTheme } from '../ThemeContext';
import { Decorative } from './Decorative';

export type CategoryName = 'cakes' | 'boxes' | 'cookies';

const icons: Record<CategoryName, ReactElement> = {
  cakes: (
    <G>
      <Path d="M14 34H42L38 54H18Z" fill="#D98A45" />
      <Path d="M10 34Q8 22 20 20Q28 4 36 20Q48 22 46 34Z" fill="#FF7FB0" />
      <Circle cx={28} cy={10} r={5} fill="#E8283A" />
    </G>
  ),
  boxes: (
    <G>
      <Path d="M10 24H46V52H10Z" fill="#FFB000" />
      <Path d="M7 16H49V26H7Z" fill="#FF7FB0" />
      <Path d="M28 16V52 M28 15Q16 2 16 14Q20 17 28 15Q36 17 40 14Q40 2 28 15" fill="none" stroke="#8A1F5C" strokeWidth={4} strokeLinejoin="round" />
    </G>
  ),
  cookies: (
    <G>
      <Circle cx={28} cy={31} r={21} fill="#D98A45" />
      <Path d="M20 24H21 M34 22H35 M28 34H29 M18 38H19 M38 36H39 M30 45H31" stroke="#5A2A1E" strokeWidth={7} strokeLinecap="round" />
    </G>
  ),
};

export function CategoryIcon({ name, width = 56 }: { name: CategoryName; width?: number }) {
  const theme = useTheme();
  return (
    <Decorative>
      <Svg width={width} height={(width * 60) / 56} viewBox="0 0 56 60">
        <Circle cx={28} cy={31} r={28} fill={theme.iconBacking} />
        {icons[name]}
      </Svg>
    </Decorative>
  );
}
