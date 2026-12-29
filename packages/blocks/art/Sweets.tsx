import { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

// These three only appear on a product stage, so they use its 170 x 150 space directly.

export function Eclair() {
  return (
    <G transform="rotate(-14 85 78)">
      <Rect x={20} y={58} width={130} height={52} rx={26} fill="#D98A45" />
      <Path d="M24 72Q26 48 48 48H122Q146 48 148 72C142 88 134 78 126 82C116 92 106 80 96 84C84 92 76 78 66 84C54 92 46 78 38 82Q26 86 24 72Z" fill="#8CCB6A" />
      <Path d="M48 60L58 70 M72 58L82 68 M96 58L106 68 M120 60L128 68" stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" />
    </G>
  );
}

function Katli({ x, y, top }: { x: number; y: number; top: string }) {
  return (
    <G transform={`translate(${x} ${y})`}>
      <Path d="M0 -34L42 0L0 34L-42 0Z" fill={top} />
      <Path d="M-42 0L0 34L42 0V8L0 42L-42 8Z" fill="#CFA97A" />
      <Path d="M-12 -8L6 -16L16 0L-4 10Z" fill="#C9D3E6" />
    </G>
  );
}

export function KajuKatli() {
  return (
    <G>
      <Katli x={56} y={94} top="#F3DDBB" />
      <Katli x={114} y={94} top="#F3DDBB" />
      <Katli x={85} y={60} top="#FBEBD0" />
    </G>
  );
}

export function PlumCake() {
  return (
    <G>
      <Ellipse cx={85} cy={126} rx={66} ry={8} fill="#FFFFFF" />
      <Path d="M31 122V88A54 50 0 0 1 139 88V122Z" fill="#5A2A1E" />
      <Path d="M31 92V86A54 50 0 0 1 139 86V92C132 106 124 94 116 98C108 114 98 96 88 98C78 114 68 96 58 98C48 108 36 104 31 92Z" fill="#FFFFFF" />
      <Path d="M84 38Q62 40 54 24Q76 18 84 38Z M86 38Q108 40 116 24Q94 18 86 38Z" fill="#2FA36B" />
      <Circle cx={79} cy={40} r={7} fill="#FF4A55" />
      <Circle cx={92} cy={40} r={7} fill="#FF4A55" />
      <Path d="M52 114H53 M74 116H75 M100 114H101 M122 116H123" stroke="#FFB65C" strokeWidth={7} strokeLinecap="round" />
    </G>
  );
}
