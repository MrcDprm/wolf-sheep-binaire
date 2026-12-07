/**
 * Oyun taşları
 *
 * Koyun yuvarlak, kabarık bir yün bulutu; kurt köşeli, sivri kulaklı.
 * Şekilleri farklı olduğu için renk ayırt edemeyen oyuncu da ikisini karıştırmaz.
 * Koleksiyondaki görünümler (karar kaydı 005) yalnızca renk ve küçük ayrıntı değiştirir,
 * şekil aynı kalır. Mevsim şapkası taşın üst kısmına çizilir, silüeti değiştirmez.
 * Görünüm ve şapka verilmezse oyuncunun seçimi kullanılır (hooks/usePieceLook.ts).
 * Çizimler 100x100'lük bir alanda tanımlıdır, `size` ile ölçeklenir.
 */
import { memo } from 'react';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import {
  sheepSkin,
  wolfSkin,
  type Season,
  type SheepSkin,
  type SheepSkinId,
  type WolfSkin,
  type WolfSkinId,
} from '../../constants/collection';
import { usePieceLook } from '../../hooks/usePieceLook';

export type PieceKind = 'sheep' | 'wolf';

interface PieceProps {
  kind: PieceKind;
  size: number;
  /** Belirli bir görünüm (koleksiyon ekranı); verilmezse oyuncunun seçimi */
  skin?: SheepSkinId | WolfSkinId;
  /** Belirli bir şapka ya da şapkasız (null); verilmezse oyuncunun ayarı */
  hat?: Season | null;
}

// Yün bulutunu oluşturan yedi tutam (merkez x, y)
const WOOL_PUFFS: [number, number][] = [
  [50, 28],
  [74, 38],
  [78, 62],
  [60, 79],
  [36, 79],
  [20, 60],
  [25, 36],
];

function Sheep({ skin }: { skin: SheepSkin }) {
  const c = skin.colors;
  return (
    <>
      <G fill={c.wool} stroke={c.woolEdge} strokeWidth={3}>
        {WOOL_PUFFS.map(([cx, cy]) => (
          <Circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={skin.puff} />
        ))}
      </G>
      {/* Tutamların iç kenarlarını örten gövde */}
      <Circle cx={50} cy={55} r={30} fill={c.wool} />
      {/* Kulaklar */}
      <Path d="M12 50 Q20 41 32 49 Q22 58 12 50 Z" fill={c.face} />
      <Path d="M88 50 Q80 41 68 49 Q78 58 88 50 Z" fill={c.face} />
      {/* Yüz, gözler, burun; Sakız'da gözlerin çevresi siyah */}
      <Ellipse cx={50} cy={58} rx={19} ry={22} fill={c.face} />
      {skin.eyePatch ? (
        <G fill="#2B2622">
          <Ellipse cx={42} cy={54} rx={6.5} ry={5.5} />
          <Ellipse cx={58} cy={54} rx={6.5} ry={5.5} />
        </G>
      ) : null}
      <Circle cx={43} cy={54} r={3.6} fill={c.eye} />
      <Circle cx={57} cy={54} r={3.6} fill={c.eye} />
      <Ellipse cx={50} cy={68} rx={5} ry={3} fill={c.nose} />
    </>
  );
}

function Wolf({ skin }: { skin: WolfSkin }) {
  const c = skin.colors;
  return (
    <>
      {/* Baş ve sivri kulaklar */}
      <Path
        d="M14 10 L38 30 L62 30 L86 10 L84 52 L50 92 L16 52 Z"
        fill={c.fur}
        stroke={c.furEdge}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      {/* Kulak içleri */}
      <Path d="M22 22 L33 31 L24 40 Z M78 22 L67 31 L76 40 Z" fill={c.dark} />
      {/* Açık renk namlu */}
      <Path d="M33 58 L50 50 L67 58 L50 88 Z" fill={c.muzzle} />
      {/* Gözler */}
      <Path d="M30 46 L42 44 L38 50 Z" fill={c.eye} />
      <Path d="M70 46 L58 44 L62 50 Z" fill={c.eye} />
      {/* Burun */}
      <Path d="M44 64 L56 64 L50 71 Z" fill={c.nose} />
    </>
  );
}

const HAT = {
  red: '#C8453B',
  redEdge: '#9E3229',
  cream: '#F2EEE4',
  straw: '#E8C36A',
  strawEdge: '#B8913A',
  leaf: '#D9822B',
  leafEdge: '#A55E19',
  leafLight: '#E9B23C',
  stem: '#6E4A2B',
  green: '#5E8C3A',
} as const;

/** Daireyi yol olarak yazar; aynı renkteki daireler tek yolda birleşsin diye */
function circlePath(cx: number, cy: number, r: number): string {
  return `M${cx - r} ${cy} a${r} ${r} 0 1 0 ${r * 2} 0 a${r} ${r} 0 1 0 ${-r * 2} 0 Z`;
}

// Şapkalar tahtadaki her taşa çizilir: 8×8 tahtada altmış dört taş. Çizim öğesi sayısı az kalsın
// diye aynı renk ve kenardaki parçalar tek yolda birleşir.
const BERET_CREAM = `M31.5 18 H68.5 A4.5 4.5 0 0 1 68.5 27 H31.5 A4.5 4.5 0 0 1 31.5 18 Z ${circlePath(50, 6, 6)}`;
const FLOWERS_PINK = circlePath(31, 24, 5.4) + circlePath(69, 24, 5.4);
const FLOWERS_CREAM = circlePath(40, 17, 5.4) + circlePath(60, 17, 5.4);
const FLOWER_YELLOW = circlePath(50, 14, 5.4);
const FLOWER_CENTERS = [
  [31, 24],
  [40, 17],
  [50, 14],
  [60, 17],
  [69, 24],
]
  .map(([x, y]) => circlePath(x, y, 2))
  .join(' ');

/** Şapkalar koyunun tepesine göre çizilir: alt kenarı y 24, ortası x 50 */
function Hat({ season }: { season: Season }) {
  switch (season) {
    case 'winter':
      return (
        <G strokeLinejoin="round">
          <Path d="M30 22 Q30 6 50 6 Q70 6 70 22 Z" fill={HAT.red} stroke={HAT.redEdge} strokeWidth={2.5} />
          {/* Kıvrık kenar ve ponpon */}
          <Path d={BERET_CREAM} fill={HAT.cream} stroke={HAT.redEdge} strokeWidth={2} />
          <Path d="M35 19.5 V25.5 M42 19.5 V25.5 M50 19.5 V25.5 M58 19.5 V25.5 M65 19.5 V25.5" stroke={HAT.redEdge} strokeWidth={1.4} />
        </G>
      );
    case 'spring':
      return (
        <G stroke="#C97C90" strokeWidth={1.2}>
          <Path d="M28 26 Q50 6 72 26" fill="none" stroke={HAT.green} strokeWidth={3} strokeLinecap="round" />
          <Path d={FLOWERS_PINK} fill="#F4A6BC" />
          <Path d={FLOWERS_CREAM} fill={HAT.cream} />
          <Path d={FLOWER_YELLOW} fill="#F2CF5B" />
          <Path d={FLOWER_CENTERS} fill="#E8A23A" stroke="none" />
        </G>
      );
    case 'summer':
      return (
        <G strokeLinejoin="round">
          <Ellipse cx={50} cy={22} rx={31} ry={7} fill={HAT.straw} stroke={HAT.strawEdge} strokeWidth={2.5} />
          <Path d="M35 21 Q35 5 50 5 Q65 5 65 21 Z" fill={HAT.straw} stroke={HAT.strawEdge} strokeWidth={2.5} />
          <Path d="M35.5 15 Q50 18 64.5 15 L65 19.5 Q50 22.5 35 19.5 Z" fill={HAT.red} />
        </G>
      );
    case 'autumn':
      return (
        <G strokeLinejoin="round">
          <Path d="M50 22 Q54 14 60 9" fill="none" stroke={HAT.stem} strokeWidth={2} strokeLinecap="round" />
          <Path
            d="M58 4 Q70 2 74 12 Q70 22 58 20 Q52 12 58 4 Z"
            fill={HAT.leaf}
            stroke={HAT.leafEdge}
            strokeWidth={2}
          />
          <Path d="M58 6 Q64 12 70 13" fill="none" stroke={HAT.leafEdge} strokeWidth={1.2} />
          <Path
            d="M44 10 Q36 6 31 13 Q34 21 43 20 Q47 15 44 10 Z"
            fill={HAT.leafLight}
            stroke={HAT.leafEdge}
            strokeWidth={2}
          />
        </G>
      );
  }
}

/** Kışın bereyle birlikte atkı: taşın alt kısmına, yüzü örtmeden */
function Scarf({ kind }: { kind: PieceKind }) {
  const d =
    kind === 'sheep'
      ? 'M30 80 Q50 88 70 80 L71 87 Q50 95 29 87 Z'
      : 'M36 76 Q50 81 64 76 L62 83 Q50 88 38 83 Z';
  const tail = kind === 'sheep' ? 'M60 87 L66 99 L59 99 L55 89 Z' : 'M57 83 L62 95 L56 95 L53 85 Z';
  // Uç atkının altında kalır; ayrı yol, birleşse kenar çizgisi atkının üstünde görünürdü
  return (
    <>
      <Path d={tail} fill={HAT.red} stroke={HAT.redEdge} strokeWidth={2} strokeLinejoin="round" />
      <Path d={d} fill={HAT.red} stroke={HAT.redEdge} strokeWidth={2} strokeLinejoin="round" />
    </>
  );
}

function PieceComponent({ kind, size, skin, hat }: PieceProps) {
  const chosenSheep = usePieceLook((s) => s.sheep);
  const chosenWolf = usePieceLook((s) => s.wolf);
  const chosenHat = usePieceLook((s) => s.hat);
  const season = hat === undefined ? chosenHat : hat;

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {kind === 'sheep' ? (
        <Sheep skin={sheepSkin((skin as SheepSkinId | undefined) ?? chosenSheep)} />
      ) : (
        <Wolf skin={wolfSkin((skin as WolfSkinId | undefined) ?? chosenWolf)} />
      )}
      {season === 'winter' ? <Scarf kind={kind} /> : null}
      {season ? (
        // Kurdun başı daha aşağıdan başlar: şapka kulakların arasına iner ve biraz küçülür
        <G transform={kind === 'wolf' ? 'translate(50 31) scale(0.82) translate(-50 -24)' : undefined}>
          <Hat season={season} />
        </G>
      ) : null}
    </Svg>
  );
}

export const Piece = memo(PieceComponent);
