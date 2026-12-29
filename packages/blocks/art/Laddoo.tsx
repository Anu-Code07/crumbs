import { Circle, G, Path } from 'react-native-svg';

/** One laddoo, drawn around 0,0 with a radius of 50. */
export function Laddoo({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${scale})`}>
      <Circle r={50} fill="#FF9A1F" />
      <Path d="M-34 -8H30 M-26 -26H26 M-34 12H34 M-22 30H26" fill="none" stroke="#FFC65C" strokeWidth={9} strokeLinecap="round" strokeDasharray="0 15" />
      <Path d="M-14 -33L-7 -37 M8 -36L15 -31 M-2 -22L4 -26" fill="none" stroke="#7DB64B" strokeWidth={7} strokeLinecap="round" />
    </G>
  );
}

/** A small clay lamp whose flame tip is at x, 199. */
export function Diya({ x }: { x: number }) {
  return (
    <G transform={`translate(${x} 0)`}>
      <Path d="M0 222Q-9 212 0 199Q9 212 0 222Z" fill="#FFF3CF" />
      <Path d="M-15 221H15Q12 236 0 236Q-12 236 -15 221Z" fill="#8A1F5C" />
    </G>
  );
}
