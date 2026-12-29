import { Circle, G, Path } from 'react-native-svg';

/** Drawn around 0,0, roughly 100 above and below. */
export function Gingerbread() {
  return (
    <G strokeLinecap="round" strokeLinejoin="round">
      <Path d="M0 -18V34 M-50 -8H50 M-4 34L-30 84 M4 34L30 84" fill="none" stroke="#B5662B" strokeWidth={38} />
      <Path d="M0 -12V34" stroke="#B5662B" strokeWidth={54} />
      <Circle cy={-58} r={38} fill="#B5662B" />
      <Path d="M-52 -20V6 M52 -20V6 M-44 74L-20 86 M44 74L20 86" fill="none" stroke="#FFFFFF" strokeWidth={6} />
      <Path d="M-16 -50Q0 -34 16 -50" fill="none" stroke="#FFFFFF" strokeWidth={6} />
      <Circle cx={-13} cy={-66} r={5} fill="#2A1636" />
      <Circle cx={13} cy={-66} r={5} fill="#2A1636" />
      <Circle cy={4} r={7} fill="#FFD15C" />
      <Circle cy={28} r={7} fill="#FFD15C" />
      <Path d="M-27 -20Q0 -8 27 -20" fill="none" stroke="#1F8A5B" strokeWidth={13} />
      <Path d="M14 -14L22 14" stroke="#1F8A5B" strokeWidth={13} />
    </G>
  );
}
