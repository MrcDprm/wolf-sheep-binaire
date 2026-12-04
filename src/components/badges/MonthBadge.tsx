/**
 * Ay rozeti: madalyon
 *
 * Kademe dış halkanın rengidir: bronz, gümüş, altın aynı çizimin çerçevesi.
 * Kazanılmamış rozet gri silüettir; çizim aynı kalır, her şekli tek renge döner.
 * Rozet süstür, ekran okuyucuya açıklamayı onu içeren satır verir.
 * Gün dilimi (`dark`) dışarıdan gelir: rafta onlarca rozet her biri kendi saatini kurmasın.
 */
import { memo } from 'react';
import Svg, { Circle, ClipPath, Defs, G } from 'react-native-svg';
import { cardColors, palette } from '../../theme';
import type { BadgeTier } from '../../utils/badges';
import { MONTH_DRAWINGS, type Paint } from './monthDrawings';

export const TIER_COLORS: Record<BadgeTier, { face: string; edge: string }> = {
  bronze: { face: '#C98A4B', edge: '#9C6331' },
  silver: { face: '#BAC2CC', edge: '#8D97A3' },
  gold: { face: palette.straw, edge: palette.strawEdge },
};

/**
 * Silüet renkleri: gündüz kremin koyuları, gece lacivert kartın açıkları.
 * Saydam renk kullanılmaz: üst üste binen şekiller koyulaşır, silüet düz kalmaz.
 */
const SILHOUETTE = {
  light: { rim: '#E6DCC8', face: '#F3ECDD', shape: '#D6CAB3' },
  dark: { rim: '#3A4369', face: '#30395F', shape: '#4D577D' },
} as const;

const asIs: Paint = (color) => color;

interface MonthBadgeProps {
  /** 1-12 */
  month: number;
  /** Kazanılmadıysa null: gri silüet */
  tier: BadgeTier | null;
  size: number;
  /** Gece renkleri: yalnızca silüeti etkiler */
  dark: boolean;
}

function MonthBadgeComponent({ month, tier, size, dark }: MonthBadgeProps) {
  const drawing = MONTH_DRAWINGS[month - 1];
  if (!drawing) return null;

  const silhouette = dark ? SILHOUETTE.dark : SILHOUETTE.light;
  // Aynı aydaki rozetlerin kırpma dairesi aynıdır; kimliğin tekrarlanması sorun olmaz
  const clipId = `badge-face-${month}`;
  const rim = tier ? TIER_COLORS[tier] : { face: silhouette.rim, edge: silhouette.rim };
  const face = tier ? cardColors(false).background : silhouette.face;
  const paint: Paint = tier ? asIs : () => silhouette.shape;

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Circle cx={50} cy={50} r={47} fill={rim.face} stroke={rim.edge} strokeWidth={3} />
      <Defs>
        <ClipPath id={clipId}>
          <Circle cx={50} cy={50} r={38} />
        </ClipPath>
      </Defs>
      <Circle cx={50} cy={50} r={38} fill={face} />
      {/* Çizim 100x100'den iç yüze 0.8 katıyla ölçeklenir ve iç yüzle kırpılır */}
      <G clipPath={`url(#${clipId})`}>
        <G transform="translate(10 10) scale(0.8)">{drawing(paint)}</G>
      </G>
    </Svg>
  );
}

export const MonthBadge = memo(MonthBadgeComponent);
