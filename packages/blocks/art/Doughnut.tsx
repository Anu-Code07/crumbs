import { Circle, G, Path } from 'react-native-svg';

export const strawberryIcing = '#FF7FB0';

/** Drawn around 0,0 with a radius of 100. `hole` must match whatever is behind the doughnut. */
export function Doughnut({ hole, icing = strawberryIcing }: { hole: string; icing?: string }) {
  return (
    <G>
      <Circle r={100} fill="#D98A45" />
      <Path
        d="M0 -91A91 91 0 0 1 88 24C82 44 74 34 66 50C58 72 44 60 32 76C16 94 2 78 -14 86C-34 94 -42 70 -58 66C-78 60 -74 36 -86 26A91 91 0 0 1 0 -91Z"
        fill={icing}
      />
      <Path d="M-66 -34A74 74 0 0 1 -30 -68" fill="none" stroke="#FFFFFF" strokeWidth={8} strokeLinecap="round" opacity={0.7} />
      <Circle r={35} fill="#B96F31" />
      <Circle cy={4} r={31} fill={hole} />
      <G fill="none" strokeWidth={8} strokeLinecap="round">
        <Path d="M-52 -12L-62 2 M6 -70L20 -64 M56 -34L64 -46 M-14 58L-26 52" stroke="#FFE14D" />
        <Path d="M-28 -46L-40 -40 M40 -58L34 -70 M62 10L70 22 M22 54L34 48" stroke="#FFFFFF" />
        <Path d="M-60 34L-50 44 M-6 -50L-4 -64 M48 32L58 34 M54 -8L44 -14" stroke="#4B7BFF" />
      </G>
    </G>
  );
}
