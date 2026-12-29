import Svg, { Path } from 'react-native-svg';
import { Decorative } from './art/Decorative';

const icons = {
  bag: { box: 20, d: 'M3 7H17L16 18H4Z M7 7V5A3 3 0 0 1 13 5V7' },
  back: { box: 20, d: 'M12 4L6 10L12 16' },
  shop: { box: 18, d: 'M3 8V16H15V8 M1.5 7L3.5 2H14.5L16.5 7Z' },
  saved: { box: 18, d: 'M9 16L2.5 9.5A4 4 0 0 1 9 4.5A4 4 0 0 1 15.5 9.5Z' },
  orders: { box: 18, d: 'M2 5L9 2L16 5V13L9 16L2 13Z M2 5L9 8L16 5 M9 8V16' },
} as const;

export type IconName = keyof typeof icons;

export function Icon({ name, color }: { name: IconName; color: string }) {
  const { box, d } = icons[name];
  return (
    <Decorative>
      <Svg width={box} height={box} viewBox={`0 0 ${box} ${box}`} fill="none">
        <Path
          d={d}
          stroke={color}
          strokeWidth={name === 'back' ? 2.4 : 2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </Decorative>
  );
}
