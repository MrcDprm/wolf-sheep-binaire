/**
 * Ay rozetlerinin çizimleri
 *
 * Her ayın kendi çizimi var; mevsimle ilgili, dini ya da resmi bir güne bağlı değil.
 * Çizimler 100x100'lük alanda, merkezde durur. Madalyon çizimi yuvarlak iç yüzüyle kırpar;
 * kenara yakın bir uç taşsa da halkaya binmez.
 *
 * Her şekil rengini `paint` üzerinden alır. Kazanılmamış rozette paint bütün renkleri
 * tek bir griye çevirir ve çizim silüete döner.
 */
import type { ReactElement } from 'react';
import { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { palette } from '../../theme';

export type Paint = (color: string) => string;

/** Taş paletinde olmayan, yalnızca rozetlerde kullanılan renkler */
const C = {
  red: '#C8473A',
  redDark: '#963228',
  ice: '#A9CBEA',
  blue: '#4F7FBF',
  blueDark: '#3A6299',
  orange: '#D98A2B',
  orangeDark: '#A9621A',
  melon: '#E25A5F',
  rind: '#3F7A2E',
  rindLight: '#BFDC94',
  wing: '#DCEBF7',
  steel: '#9AA3AF',
  steelDark: '#6E7783',
} as const;

/** Ocak: kardan koyun, etrafında kar taneleri */
function January(p: Paint) {
  return (
    <>
      <Circle cx={50} cy={68} r={22} fill={p(palette.wool)} stroke={p(palette.woolEdge)} strokeWidth={3} />
      <G fill={p(palette.wool)} stroke={p(palette.woolEdge)} strokeWidth={3}>
        <Circle cx={38} cy={28} r={9} />
        <Circle cx={50} cy={22} r={9} />
        <Circle cx={62} cy={28} r={9} />
      </G>
      <Circle cx={50} cy={36} r={14} fill={p(palette.wool)} />
      <Path d="M30 40 Q36 33 42 39 Q36 46 30 40 Z M70 40 Q64 33 58 39 Q64 46 70 40 Z" fill={p(palette.woolFace)} />
      <Ellipse cx={50} cy={41} rx={10} ry={12} fill={p(palette.woolFace)} />
      <Circle cx={46} cy={38} r={2.2} fill={p(palette.wool)} />
      <Circle cx={54} cy={38} r={2.2} fill={p(palette.wool)} />
      <G fill={p(palette.woolFace)}>
        <Circle cx={50} cy={64} r={2.6} />
        <Circle cx={50} cy={74} r={2.6} />
      </G>
      <G fill={p(C.ice)}>
        <Circle cx={18} cy={34} r={3} />
        <Circle cx={82} cy={30} r={3} />
        <Circle cx={16} cy={62} r={2.5} />
        <Circle cx={84} cy={60} r={2.5} />
        <Circle cx={26} cy={84} r={2} />
        <Circle cx={76} cy={86} r={2} />
      </G>
    </>
  );
}

/** Şubat: atkılı kurt */
function February(p: Paint) {
  return (
    <>
      <Path
        d="M24 16 L38 30 L62 30 L76 16 L80 50 L50 84 L20 50 Z"
        fill={p(palette.slate)}
        stroke={p(palette.slateEdge)}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <Path d="M28 25 L35 31 L29 37 Z M72 25 L65 31 L71 37 Z" fill={p(palette.slateDark)} />
      <Path d="M35 54 L50 47 L65 54 L50 78 Z" fill={p(palette.muzzle)} />
      <Path d="M32 44 L42 42 L39 48 Z M68 44 L58 42 L61 48 Z" fill={p(palette.straw)} />
      <Path d="M45 59 L55 59 L50 65 Z" fill={p(palette.slateDark)} />
      {/* Atkı: boyna sarılı bant ve sarkan ucu */}
      <Path d="M22 70 Q50 84 78 70 L80 80 Q50 95 20 80 Z" fill={p(C.red)} />
      <Path d="M60 82 L70 79 L71 90 L61 91 Z" fill={p(C.redDark)} />
      <Path d="M30 76 L30 84 M40 79 L40 88 M50 80 L50 89" stroke={p(C.redDark)} strokeWidth={2} />
    </>
  );
}

/** Mart: çimende kuzu */
function March(p: Paint) {
  return (
    <>
      <Path d="M20 82 Q35 76 50 80 Q65 76 80 82 L78 88 L22 88 Z" fill={p(palette.felt)} />
      <G fill={p(palette.woolFace)}>
        <Rect x={42} y={62} width={5} height={18} rx={2} />
        <Rect x={52} y={62} width={5} height={18} rx={2} />
        <Rect x={64} y={62} width={5} height={18} rx={2} />
        <Rect x={73} y={60} width={5} height={18} rx={2} />
      </G>
      <G fill={p(palette.wool)} stroke={p(palette.woolEdge)} strokeWidth={3}>
        <Circle cx={46} cy={50} r={11} />
        <Circle cx={60} cy={44} r={12} />
        <Circle cx={74} cy={50} r={11} />
        <Circle cx={66} cy={62} r={10} />
        <Circle cx={50} cy={62} r={10} />
      </G>
      <Ellipse cx={60} cy={54} rx={18} ry={11} fill={p(palette.wool)} />
      <Ellipse cx={32} cy={46} rx={9} ry={11} fill={p(palette.woolFace)} />
      <Path d="M30 36 Q22 30 20 40 Q26 42 30 36 Z" fill={p(palette.woolFace)} />
      <Circle cx={29} cy={44} r={2} fill={p(palette.wool)} />
    </>
  );
}

/** Nisan: papatya */
function April(p: Paint) {
  return (
    <>
      <Path d="M50 52 Q48 72 52 90" stroke={p(palette.felt)} strokeWidth={4} fill="none" />
      <Path d="M51 76 Q64 64 72 70 Q62 80 51 76 Z" fill={p(palette.felt)} />
      <G fill={p(palette.wool)} stroke={p(palette.woolEdge)} strokeWidth={2.5}>
        {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
          <Ellipse key={angle} cx={50} cy={24} rx={7} ry={14} transform={`rotate(${angle} 50 42)`} />
        ))}
      </G>
      <Circle cx={50} cy={42} r={10} fill={p(palette.straw)} stroke={p(palette.strawEdge)} strokeWidth={2.5} />
    </>
  );
}

/** Mayıs: arı */
function May(p: Paint) {
  return (
    <>
      <Ellipse cx={44} cy={34} rx={10} ry={15} fill={p(C.wing)} transform="rotate(-25 44 34)" />
      <Ellipse cx={60} cy={32} rx={10} ry={15} fill={p(C.wing)} transform="rotate(20 60 32)" />
      <Path d="M76 56 L88 56 L76 62 Z" fill={p(palette.ink)} />
      <Ellipse cx={54} cy={58} rx={24} ry={17} fill={p(palette.straw)} stroke={p(palette.strawEdge)} strokeWidth={2.5} />
      <Ellipse cx={50} cy={58} rx={4} ry={16} fill={p(palette.ink)} />
      <Ellipse cx={63} cy={58} rx={4} ry={14} fill={p(palette.ink)} />
      <Circle cx={28} cy={56} r={11} fill={p(palette.ink)} />
      <Circle cx={24} cy={53} r={2.6} fill={p(palette.wool)} />
      <Path d="M24 46 Q20 36 14 34 M30 45 Q30 35 26 30" stroke={p(palette.ink)} strokeWidth={2.5} fill="none" />
    </>
  );
}

/** Haziran: kırkım, makas ve kırpılmış yün */
function June(p: Paint) {
  return (
    <>
      <G fill={p(palette.wool)} stroke={p(palette.woolEdge)} strokeWidth={3}>
        <Circle cx={28} cy={70} r={12} />
        <Circle cx={44} cy={74} r={12} />
        <Circle cx={36} cy={60} r={11} />
      </G>
      <Ellipse cx={36} cy={70} rx={14} ry={9} fill={p(palette.wool)} />
      {/* Makas: iki bıçak ve halkalı saplar */}
      <Path d="M76 14 L54 50 L49 47 Z" fill={p(C.steel)} stroke={p(C.steelDark)} strokeWidth={2} strokeLinejoin="round" />
      <Path d="M86 26 L56 54 L52 49 Z" fill={p(C.steel)} stroke={p(C.steelDark)} strokeWidth={2} strokeLinejoin="round" />
      <Circle cx={54} cy={51} r={3} fill={p(C.steelDark)} />
      <Circle cx={48} cy={62} r={8} fill="none" stroke={p(C.red)} strokeWidth={5} />
      <Circle cx={64} cy={64} r={8} fill="none" stroke={p(C.red)} strokeWidth={5} />
    </>
  );
}

/** Temmuz: hasır şapka */
function July(p: Paint) {
  return (
    <>
      <Ellipse cx={50} cy={62} rx={40} ry={13} fill={p(palette.straw)} stroke={p(palette.strawEdge)} strokeWidth={3} />
      <Path d="M28 62 Q28 30 50 30 Q72 30 72 62 Z" fill={p(palette.straw)} stroke={p(palette.strawEdge)} strokeWidth={3} />
      <Path d="M29 50 Q50 55 71 50 L72 60 Q50 65 28 60 Z" fill={p(palette.felt)} />
      <Path d="M36 38 L64 38 M33 46 L67 46" stroke={p(palette.strawEdge)} strokeWidth={1.8} />
    </>
  );
}

/** Ağustos: karpuz dilimi */
function August(p: Paint) {
  return (
    <>
      <Path d="M8 38 A42 42 0 0 0 92 38 Z" fill={p(C.rind)} />
      <Path d="M14 38 A36 36 0 0 0 86 38 Z" fill={p(C.rindLight)} />
      <Path d="M19 38 A31 31 0 0 0 81 38 Z" fill={p(C.melon)} />
      <G fill={p(palette.ink)}>
        <Ellipse cx={38} cy={48} rx={2} ry={3.2} />
        <Ellipse cx={50} cy={56} rx={2} ry={3.2} />
        <Ellipse cx={62} cy={48} rx={2} ry={3.2} />
        <Ellipse cx={44} cy={62} rx={2} ry={3.2} />
        <Ellipse cx={56} cy={62} rx={2} ry={3.2} />
      </G>
    </>
  );
}

/** Eylül: düşen yaprak */
function September(p: Paint) {
  return (
    <>
      <Path
        d="M50 10 C80 28 82 62 50 86 C18 62 20 28 50 10 Z"
        fill={p(C.orange)}
        stroke={p(C.orangeDark)}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <Path
        d="M50 18 L50 92 M50 38 L36 30 M50 38 L64 30 M50 54 L32 44 M50 54 L68 44 M50 70 L38 62 M50 70 L62 62"
        stroke={p(C.orangeDark)}
        strokeWidth={2.5}
        fill="none"
        strokeLinecap="round"
      />
    </>
  );
}

/** Ekim: mantar */
function October(p: Paint) {
  return (
    <>
      <Path d="M22 84 Q36 78 50 82 Q64 78 78 84 L76 90 L24 90 Z" fill={p(palette.felt)} />
      <Path d="M38 50 L35 82 Q50 88 65 82 L62 50 Z" fill={p(palette.wool)} stroke={p(palette.woolEdge)} strokeWidth={3} />
      <Path d="M14 52 Q16 16 50 16 Q84 16 86 52 Q50 60 14 52 Z" fill={p(C.red)} stroke={p(C.redDark)} strokeWidth={3} strokeLinejoin="round" />
      <G fill={p(palette.wool)}>
        <Circle cx={34} cy={34} r={6} />
        <Circle cx={56} cy={28} r={5} />
        <Circle cx={70} cy={42} r={5} />
        <Circle cx={46} cy={46} r={4} />
      </G>
    </>
  );
}

/** Kasım: şemsiye ve yağmur */
function November(p: Paint) {
  return (
    <>
      <Path d="M50 50 L50 78 Q50 86 42 84" stroke={p(palette.slateDark)} strokeWidth={4} fill="none" strokeLinecap="round" />
      <Path
        d="M12 50 Q12 16 50 16 Q88 16 88 50 Q78.5 43 69 50 Q59.5 43 50 50 Q40.5 43 31 50 Q21.5 43 12 50 Z"
        fill={p(C.blue)}
        stroke={p(C.blueDark)}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <Path d="M50 16 Q40 30 31 50 M50 16 Q60 30 69 50" stroke={p(C.blueDark)} strokeWidth={2} fill="none" />
      <G fill={p(C.ice)}>
        <Path d="M20 62 Q16 70 20 72 Q24 70 20 62 Z" />
        <Path d="M80 60 Q76 68 80 70 Q84 68 80 60 Z" />
        <Path d="M28 78 Q24 86 28 88 Q32 86 28 78 Z" />
        <Path d="M72 76 Q68 84 72 86 Q76 84 72 76 Z" />
      </G>
    </>
  );
}

/** Aralık: ponponlu bere */
function December(p: Paint) {
  return (
    <>
      <Path d="M20 66 Q20 28 50 28 Q80 28 80 66 Z" fill={p(C.red)} stroke={p(C.redDark)} strokeWidth={3} />
      <Path d="M36 34 L36 62 M50 30 L50 62 M64 34 L64 62" stroke={p(C.redDark)} strokeWidth={2} />
      <Rect x={15} y={60} width={70} height={18} rx={8} fill={p(palette.wool)} stroke={p(palette.woolEdge)} strokeWidth={3} />
      <Path d="M27 63 L27 75 M39 63 L39 75 M51 63 L51 75 M63 63 L63 75 M75 63 L75 75" stroke={p(palette.woolEdge)} strokeWidth={2} />
      <Circle cx={50} cy={22} r={11} fill={p(palette.wool)} stroke={p(palette.woolEdge)} strokeWidth={3} />
    </>
  );
}

/** Ay numarasına (1-12) göre çizim */
export const MONTH_DRAWINGS: readonly ((paint: Paint) => ReactElement)[] = [
  January,
  February,
  March,
  April,
  May,
  June,
  July,
  August,
  September,
  October,
  November,
  December,
];
