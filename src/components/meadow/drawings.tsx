/**
 * Mera parçalarının çizimleri
 *
 * Her çizim parçanın kendi kutusunda tanımlıdır: `0 0 w h`, w ve h constants/meadow.ts'teki
 * boylardır. Yer alt kenardadır (y = h). Taşlarla aynı dil: düz dolgu, koyu kenar çizgisi.
 * Yel değirmeninin kanatları dönebilsin diye ayrı çizilir (WindmillSails).
 */
import type { ReactElement } from 'react';
import { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { palette } from '../../theme';

/** Meraya özgü renkler; taş ve tahta renkleri theme'den gelir */
export const meadowColors = {
  wood: '#9A6B3F',
  woodEdge: '#6E4A2B',
  roof: '#B5533C',
  roofEdge: '#8E3E2C',
  stone: '#A9A39A',
  stoneEdge: '#7F786F',
  water: '#7FB7D6',
  waterEdge: '#5A93B5',
  leaf: '#4F8A3A',
  leafEdge: '#3D6E2C',
  leafLight: '#6FA84E',
  flower: '#E58FA6',
  apple: '#D9503F',
  slateRoof: '#6B5F57',
  slateRoofEdge: '#544A43',
} as const;

const c = meadowColors;
const SW = 1.4; // kenar çizgisi kalınlığı (sahne birimi)

function Fence() {
  const posts = [5, 25, 45, 64, 79];
  return (
    <G stroke={c.woodEdge} strokeWidth={SW} strokeLinejoin="round">
      <Rect x={2} y={8} width={80} height={4} rx={1.5} fill={c.wood} />
      <Rect x={2} y={16} width={80} height={4} rx={1.5} fill={c.wood} />
      {posts.map((x) => (
        <Path key={x} d={`M${x - 2.6} 25 V5 L${x} 2 L${x + 2.6} 5 V25 Z`} fill={c.wood} />
      ))}
    </G>
  );
}

function HayBale() {
  return (
    <G strokeLinejoin="round">
      <Rect x={2} y={4} width={30} height={19} rx={4} fill={palette.straw} stroke={palette.strawEdge} strokeWidth={SW} />
      {/* Saman çizgileri ve iki bağ */}
      <Path d="M6 10 H14 M18 9 H28 M7 16 H12 M20 17 H28" stroke={palette.strawEdge} strokeWidth={1} strokeLinecap="round" />
      <Path d="M11 4.5 V22.5 M23 4.5 V22.5" stroke={c.woodEdge} strokeWidth={1.6} />
    </G>
  );
}

function WaterTrough() {
  return (
    <G stroke={c.woodEdge} strokeWidth={SW} strokeLinejoin="round">
      <Path d="M7 17 V12 M35 17 V12" strokeWidth={2.4} />
      <Path d="M2 3 H40 L37 13 H5 Z" fill={c.wood} />
      <Path d="M5 4.5 H37 L36 7.5 H6 Z" fill={c.water} stroke={c.waterEdge} strokeWidth={0.8} />
      <Path d="M10 9.5 H32" strokeWidth={0.8} />
    </G>
  );
}

function Tree() {
  return (
    <G strokeLinejoin="round">
      <Path d="M23 77 L24.5 44 H29.5 L31 77 Z" fill={c.wood} stroke={c.woodEdge} strokeWidth={SW} />
      <G fill={c.leaf} stroke={c.leafEdge} strokeWidth={SW}>
        <Circle cx={15} cy={38} r={12} />
        <Circle cx={39} cy={38} r={12} />
        <Circle cx={27} cy={20} r={15} />
      </G>
      <Circle cx={27} cy={35} r={13} fill={c.leaf} />
      <G fill={c.leafLight}>
        <Circle cx={21} cy={16} r={5} />
        <Circle cx={11} cy={34} r={3.5} />
        <Circle cx={34} cy={30} r={3} />
      </G>
    </G>
  );
}

function FruitTree() {
  return (
    <G strokeLinejoin="round">
      <Path d="M21 69 L22.5 42 H27.5 L29 69 Z" fill={c.wood} stroke={c.woodEdge} strokeWidth={SW} />
      <Ellipse cx={25} cy={26} rx={22} ry={20} fill={c.leafLight} stroke={c.leafEdge} strokeWidth={SW} />
      <Ellipse cx={22} cy={20} rx={9} ry={6} fill="#86BC63" />
      <G fill={c.apple} stroke={c.roofEdge} strokeWidth={0.8}>
        <Circle cx={14} cy={27} r={3} />
        <Circle cx={30} cy={16} r={3} />
        <Circle cx={36} cy={31} r={3} />
        <Circle cx={23} cy={36} r={3} />
        <Circle cx={10} cy={17} r={2.6} />
      </G>
    </G>
  );
}

function Barn() {
  return (
    <G strokeLinejoin="round">
      <Path d="M8 53 V24 L40 8 L72 24 V53 Z" fill={c.roof} stroke={c.roofEdge} strokeWidth={SW} />
      {/* Damın iki yanı ve beyaz kenar */}
      <Path d="M3 26 L40 5 L77 26" fill="none" stroke={c.slateRoof} strokeWidth={5} strokeLinecap="round" />
      <Path d="M3 26 L40 5 L77 26" fill="none" stroke={c.slateRoofEdge} strokeWidth={1} />
      {/* Samanlık penceresi */}
      <Rect x={33} y={16} width={14} height={10} fill={palette.woolFace} stroke={palette.wool} strokeWidth={1.6} />
      {/* Kapı ve çapraz tahtalar */}
      <Rect x={26} y={32} width={28} height={21} fill={c.roofEdge} stroke={palette.wool} strokeWidth={1.8} />
      <Path d="M26 32 L54 53 M54 32 L26 53 M40 32 V53" stroke={palette.wool} strokeWidth={1.4} />
    </G>
  );
}

function Sheepdog() {
  // Sağa bakar: siyah sırt, beyaz göğüs ve ayaklar
  return (
    <G strokeLinejoin="round" strokeLinecap="round">
      <Path d="M5 11 Q1 6 3 3" fill="none" stroke={palette.woolFace} strokeWidth={2.6} />
      <G stroke={palette.woolFace} strokeWidth={2.6}>
        <Path d="M8 17 V23 M13 17 V23 M19 17 V23 M23 17 V23" />
      </G>
      <Path d="M8 23 H9 M13 23 H14 M19 23 H20 M23 23 H24" stroke={palette.wool} strokeWidth={2.4} />
      <Ellipse cx={15} cy={14} rx={11} ry={5.5} fill={palette.woolFace} />
      <Ellipse cx={21} cy={16} rx={4.5} ry={3.5} fill={palette.wool} />
      <Circle cx={24} cy={8} r={4.6} fill={palette.woolFace} />
      <Path d="M25 7 Q30 8 29 11 Q26 12 24 11 Z" fill={palette.wool} />
      <Path d="M21 5 L20 1 L24 4 Z" fill={palette.woolFace} />
      <Circle cx={29} cy={10.3} r={1} fill={palette.woolFace} />
      <Circle cx={25} cy={7} r={0.9} fill={palette.wool} />
    </G>
  );
}

function Well() {
  return (
    <G strokeLinejoin="round">
      <Path d="M8 14 V30 M24 14 V30" stroke={c.woodEdge} strokeWidth={2.4} />
      <Path d="M2 13 L16 2 L30 13 Z" fill={c.roof} stroke={c.roofEdge} strokeWidth={SW} />
      <Path d="M8 17 H24" stroke={c.woodEdge} strokeWidth={1.6} />
      <Path d="M16 17 V24" stroke={c.woodEdge} strokeWidth={0.8} />
      <Path d="M13.5 24 H18.5 L18 28 H14 Z" fill={c.wood} stroke={c.woodEdge} strokeWidth={0.8} />
      <Path d="M4 29 H28 V41 H4 Z" fill={c.stone} stroke={c.stoneEdge} strokeWidth={SW} />
      <Ellipse cx={16} cy={29} rx={12} ry={2.6} fill={c.stoneEdge} />
      <Path d="M4 35 H28 M10 29 V35 M20 29 V35 M15 35 V41 M24 35 V41 M8 35 V41" stroke={c.stoneEdge} strokeWidth={0.8} />
    </G>
  );
}

function FlowerField() {
  const flowers: [number, number, string][] = [
    [12, 12, c.flower],
    [22, 7, palette.wool],
    [31, 14, palette.straw],
    [40, 8, c.flower],
    [49, 15, palette.wool],
    [57, 9, palette.straw],
    [65, 14, c.flower],
    [18, 17, palette.straw],
    [44, 18, c.flower],
    [28, 20, palette.wool],
    [58, 19, c.flower],
  ];
  return (
    <G>
      <Ellipse cx={38} cy={13} rx={37} ry={10} fill={c.leafLight} opacity={0.7} />
      {flowers.map(([x, y, color]) => (
        <G key={`${x}-${y}`}>
          <Path d={`M${x} ${y} V${y + 3.5}`} stroke={c.leafEdge} strokeWidth={0.9} />
          <Circle cx={x} cy={y} r={2.2} fill={color} />
          <Circle cx={x} cy={y} r={0.8} fill={palette.strawEdge} />
        </G>
      ))}
    </G>
  );
}

function StreamBridge() {
  // Sahnenin altında soldan sağa akan dere, ortasında tahta kemer köprü
  return (
    <G strokeLinejoin="round">
      <Path
        d="M0 12 Q45 6 90 11 T180 10 T270 12 T360 9 V40 H0 Z"
        fill={c.water}
        stroke={c.waterEdge}
        strokeWidth={SW}
      />
      <Path d="M30 22 H52 M98 28 H126 M230 24 H258 M300 31 H330 M70 34 H86" stroke={palette.wool} strokeWidth={1.4} strokeLinecap="round" opacity={0.7} />
      {/* Köprü: kemer, korkuluk, tahtalar */}
      <Path d="M146 26 Q180 4 214 26 L210 30 Q180 12 150 30 Z" fill={c.wood} stroke={c.woodEdge} strokeWidth={SW} />
      <Path d="M150 18 Q180 -4 210 18" fill="none" stroke={c.woodEdge} strokeWidth={1.6} />
      <Path d="M156 22 V14 M168 17 V7.5 M180 15 V5 M192 17 V7.5 M204 22 V14" stroke={c.woodEdge} strokeWidth={1.4} />
    </G>
  );
}

function ShepherdHut() {
  return (
    <G strokeLinejoin="round">
      <Rect x={37} y={4} width={7} height={12} fill={c.stone} stroke={c.stoneEdge} strokeWidth={SW} />
      <Path d="M7 47 V22 H49 V47 Z" fill={c.stone} stroke={c.stoneEdge} strokeWidth={SW} />
      <Path d="M7 30 H49 M7 38 H49 M16 22 V30 M30 22 V30 M42 22 V30 M22 30 V38 M38 30 V38 M14 38 V47 M44 38 V47" stroke={c.stoneEdge} strokeWidth={0.8} />
      <Path d="M2 24 L28 6 L54 24 Z" fill={c.roof} stroke={c.roofEdge} strokeWidth={SW} />
      <Rect x={22} y={31} width={12} height={16} rx={5} fill={c.wood} stroke={c.woodEdge} strokeWidth={SW} />
      <Rect x={38} y={28} width={8} height={7} fill={palette.straw} stroke={c.woodEdge} strokeWidth={1} />
    </G>
  );
}

function Beehive() {
  return (
    <G strokeLinejoin="round">
      <Path d="M5 29 V24 M17 29 V24" stroke={c.woodEdge} strokeWidth={2} />
      <Rect x={2} y={21} width={18} height={4} fill={c.wood} stroke={c.woodEdge} strokeWidth={1} />
      <Path d="M3 21 Q3 3 11 3 Q19 3 19 21 Z" fill={palette.straw} stroke={palette.strawEdge} strokeWidth={SW} />
      <Path d="M4 16 H18 M4.5 11 H17.5 M6.5 6.5 H15.5" stroke={palette.strawEdge} strokeWidth={1} />
      <Ellipse cx={11} cy={18.5} rx={2.4} ry={1.8} fill={palette.woolFace} />
    </G>
  );
}

function Windmill() {
  return (
    <G strokeLinejoin="round">
      <Path d="M9 63 L12 22 H24 L27 63 Z" fill={palette.wool} stroke={palette.woolEdge} strokeWidth={SW} />
      <Path d="M10 40 H26" stroke={palette.woolEdge} strokeWidth={1} />
      <Path d="M8 23 Q18 10 28 23 Z" fill={c.roof} stroke={c.roofEdge} strokeWidth={SW} />
      <Path d="M14 63 V52 Q18 47 22 52 V63 Z" fill={c.wood} stroke={c.woodEdge} strokeWidth={1} />
      <Rect x={15.5} y={30} width={5} height={6} fill={c.woodEdge} />
    </G>
  );
}

/** Kanatlar 36×36 kutuda, göbek ortada; dönen katman bunu çizer */
export function WindmillSails() {
  const sail = 'M16.6 18 L16.6 2 H21 L20 15 Z';
  return (
    <G strokeLinejoin="round">
      {[0, 90, 180, 270].map((angle) => (
        <G key={angle} transform={`rotate(${angle} 18 18)`}>
          <Path d={sail} fill={palette.wool} stroke={c.woodEdge} strokeWidth={1} />
          <Path d="M17 6 H20.6 M17 10 H20.3" stroke={c.woodEdge} strokeWidth={0.7} />
        </G>
      ))}
      <Circle cx={18} cy={18} r={2.6} fill={c.wood} stroke={c.woodEdge} strokeWidth={1} />
    </G>
  );
}

function Shepherd() {
  // Sola bakar; elinde çoban değneği
  return (
    <G strokeLinejoin="round" strokeLinecap="round">
      <Path d="M5 47 V14 Q5 8 10 8" fill="none" stroke={c.wood} strokeWidth={2} />
      <Path d="M10 47 V38 M16 47 V38" stroke={palette.woolFace} strokeWidth={3} />
      <Path d="M7 38 L9 21 Q13 17 17 21 L20 38 Z" fill={c.wood} stroke={c.woodEdge} strokeWidth={SW} />
      <Path d="M10 22 L6 30" stroke={c.wood} strokeWidth={3} />
      <Circle cx={6} cy={30} r={1.7} fill="#E8C29A" />
      <Circle cx={13} cy={15} r={4.6} fill="#E8C29A" stroke="#C99E76" strokeWidth={1} />
      <Path d="M6.5 13 H19.5 M9 13 Q9 7 13 7 Q17 7 17 13" fill={palette.woolFace} stroke={palette.woolFace} strokeWidth={1.6} />
      <Circle cx={11} cy={15.5} r={0.8} fill={palette.woolFace} />
    </G>
  );
}

/** Kaval yatay çizilir; çobanın elindeyken katman eğilir */
function Kaval() {
  return (
    <G strokeLinecap="round">
      <Path d="M1.5 6 H12.5" stroke={c.woodEdge} strokeWidth={3} />
      {/* Açık ağaç rengi: çobanın kahverengi paltosunun önünde seçilsin */}
      <Path d="M1.5 6 H12.5" stroke="#E0B67A" strokeWidth={1.8} />
      <G fill={c.woodEdge}>
        <Circle cx={6} cy={6} r={0.5} />
        <Circle cx={8} cy={6} r={0.5} />
        <Circle cx={10} cy={6} r={0.5} />
      </G>
    </G>
  );
}

function Rainbow() {
  const bands = ['#E58A7A', '#EDB36A', '#EBD77A', '#9CCB86', '#86B7DA', '#AE98D2'];
  return (
    <G fill="none" opacity={0.8}>
      {bands.map((color, i) => {
        // En dış yay kutunun tepesine 3 birim kalır: çizgi kalınlığının yarısı kesilmesin
        const r = 134 - i * 6;
        return <Path key={color} d={`M${140 - r} 140 A${r} ${r} 0 0 1 ${140 + r} 140`} stroke={color} strokeWidth={6} />;
      })}
    </G>
  );
}

/**
 * Yandan koyun, sağa bakar; 28×22 kutuda. Mera koyunları ve kuzular bunu çizer.
 * Kara kuzu için yün koyu renktedir.
 */
export function SheepSide({ dark = false }: { dark?: boolean }) {
  const wool = dark ? '#5A524A' : palette.wool;
  const edge = dark ? palette.woolFace : palette.woolEdge;
  return (
    <G strokeLinejoin="round">
      <Path d="M8 15 V21 M12 15 V21 M17 15 V21 M20 15 V21" stroke={palette.woolFace} strokeWidth={2.2} strokeLinecap="round" />
      <G fill={wool} stroke={edge} strokeWidth={1.2}>
        <Circle cx={7} cy={11} r={5} />
        <Circle cx={12} cy={7} r={5.2} />
        <Circle cx={18} cy={8} r={5} />
        <Circle cx={10} cy={14} r={4.6} />
        <Circle cx={17} cy={14} r={4.6} />
      </G>
      <Ellipse cx={13} cy={11} rx={8} ry={5} fill={wool} />
      <Ellipse cx={23.5} cy={10} rx={3.6} ry={4.4} fill={palette.woolFace} />
      <Path d="M20.5 7 Q18 6 18.5 9 Z" fill={palette.woolFace} />
      <Circle cx={24.6} cy={9} r={0.9} fill={palette.wool} />
    </G>
  );
}

function WhiteLamb() {
  return <SheepSide />;
}

function BlackLamb() {
  return <SheepSide dark />;
}

/** Kuzular ve mera koyunları 28×22 kutuda çizildiği için kendi kutularına sığdırılır */
export const SHEEP_BOX = { w: 28, h: 22 } as const;

export const MEADOW_DRAWINGS: Record<string, () => ReactElement> = {
  fence: Fence,
  'hay-bale': HayBale,
  'water-trough': WaterTrough,
  tree: Tree,
  barn: Barn,
  sheepdog: Sheepdog,
  well: Well,
  'flower-field': FlowerField,
  'lamb-1': WhiteLamb,
  'lamb-2': BlackLamb,
  'stream-bridge': StreamBridge,
  'shepherd-hut': ShepherdHut,
  beehive: Beehive,
  'fruit-tree': FruitTree,
  windmill: Windmill,
  shepherd: Shepherd,
  kaval: Kaval,
  rainbow: Rainbow,
};

/** Kuzular SHEEP_BOX içinde çizilir, ötekiler kendi w×h kutusunda */
export function drawingBox(id: string, w: number, h: number): { w: number; h: number } {
  return id === 'lamb-1' || id === 'lamb-2' ? SHEEP_BOX : { w, h };
}
