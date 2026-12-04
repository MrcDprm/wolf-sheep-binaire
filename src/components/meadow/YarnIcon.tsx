/**
 * Yün yumağı simgesi: bakiyenin ve fiyatların yanında durur
 */
import Svg, { Circle, Path } from 'react-native-svg';
import { palette } from '../../theme';

export function YarnIcon({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={9.5} fill={palette.wool} stroke={palette.woolEdge} strokeWidth={2} />
      <Path
        d="M5 9 Q12 6 19 10 M4 13.5 Q12 10 20 14.5 M6.5 18 Q13 14 18.5 17.5 M10 3 Q7 12 11 21"
        fill="none"
        stroke={palette.woolEdge}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
    </Svg>
  );
}
