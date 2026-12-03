/**
 * Izgaranın tek hücresi
 *
 * Keçe tahtada hafif çukur bir yuva; içinde koyun ya da kurt taşı durur.
 * - Başta açık verilen ve ipucuyla açılan hücreler daha koyu yuvadadır, dokunulamaz.
 * - Taş konunca küçük bir zıplama, kural ihlalinde kırmızı halka ve sallanma.
 * - İpucu: hedef hücre saman sarısı halkayla, gerekçe taşları açık saman zeminle vurgulanır.
 * - Çözüm anı: koyun zıplar, kurt zıplarken başını kaldırır gibi geriye yatar.
 * - Hareketi azalt ayarı açıksa animasyon yapılmaz.
 */
import { memo, useEffect, useRef } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Piece } from '../pieces/Piece';
import { useTranslation } from '../../i18n';
import { palette, radius } from '../../theme';
import type { Cell } from '../../types/game';

interface GridCellProps {
  cell: Cell;
  /** Yuva dahil hücrenin kapladığı alan (px) */
  cellSize: number;
  /** Hücreler arası boşluk (px) */
  gap: number;
  onTap: (row: number, col: number) => void;
  /** Son ipucundaki rolü: hedef hücre ya da gerekçe taşı */
  highlight?: 'target' | 'reason';
  /** Verilirse çözüm anı: taş bu kadar ms sonra zıplar */
  celebrateDelay?: number;
}

/** Çözüm anında taşın yükseldiği yükseklik, hücre boyuna oranla */
const HOP_HEIGHT = 0.3;
/** Kurdun zıplarken geriye yattığı açı (derece) */
const WOLF_TILT = -14;

const VALUE_KEY = { 0: 'cell.empty', 1: 'cell.wolf', 2: 'cell.sheep' } as const;

function GridCellComponent({ cell, cellSize, gap, onTap, highlight, celebrateDelay }: GridCellProps) {
  const t = useTranslation();
  const reduceMotion = useReducedMotion();
  const offsetX = useSharedValue(0);
  const scale = useSharedValue(1);
  const lift = useSharedValue(0);
  const tilt = useSharedValue(0);
  const size = cellSize - gap;

  // Taş değişince zıpla (ilk çizimde değil)
  const previousValue = useRef(cell.value);
  useEffect(() => {
    if (previousValue.current === cell.value) return;
    previousValue.current = cell.value;
    if (cell.value !== 0 && !reduceMotion) {
      scale.value = 0.55;
      scale.value = withSpring(1, { damping: 11, stiffness: 260 });
    }
  }, [cell.value, reduceMotion, scale]);

  // Hata çıkınca salla
  useEffect(() => {
    if (cell.hasError && !reduceMotion) {
      offsetX.value = withSequence(
        withTiming(-6, { duration: 45 }),
        withTiming(6, { duration: 45 }),
        withTiming(-4, { duration: 38 }),
        withTiming(4, { duration: 38 }),
        withTiming(0, { duration: 30 }),
      );
    } else {
      offsetX.value = 0;
    }
  }, [cell.hasError, reduceMotion, offsetX]);

  // Çözüm anı: satırın sırası gelince bir kez zıpla, yere yaylanarak in
  const celebrating = celebrateDelay !== undefined;
  const isWolf = cell.value === 1;
  useEffect(() => {
    if (!celebrating || cell.value === 0 || reduceMotion) return;
    const delay = celebrateDelay ?? 0;
    lift.value = withDelay(
      delay,
      withSequence(
        withTiming(-size * HOP_HEIGHT, { duration: 170 }),
        withSpring(0, { damping: 9, stiffness: 240 }),
      ),
    );
    if (isWolf) {
      tilt.value = withDelay(
        delay,
        withSequence(withTiming(WOLF_TILT, { duration: 170 }), withSpring(0, { damping: 8, stiffness: 200 })),
      );
    }
    // Yalnızca çözüm anı başladığında; boyut ya da taş değişince yeniden oynamasın
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [celebrating]);

  const slotStyle = useAnimatedStyle(() => ({ transform: [{ translateX: offsetX.value }] }));
  const pieceStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: lift.value }, { rotate: `${tilt.value}deg` }, { scale: scale.value }],
  }));

  const label = t('cell.label', {
    row: cell.row + 1,
    col: cell.col + 1,
    value: t(VALUE_KEY[cell.value]),
  });

  return (
    <Pressable
      onPress={() => onTap(cell.row, cell.col)}
      disabled={cell.isLocked}
      accessibilityRole="button"
      accessibilityLabel={cell.isLocked ? `${label}, ${t('cell.fixed')}` : label}
      accessibilityState={{ disabled: cell.isLocked }}
      style={{ margin: gap / 2 }}
    >
      <Animated.View
        style={[
          styles.slot,
          { width: size, height: size, borderRadius: Math.min(radius.cell, size * 0.28) },
          cell.isLocked && styles.slotGiven,
          highlight === 'reason' && styles.slotReason,
          highlight === 'target' && styles.slotTarget,
          cell.hasError && styles.slotError,
          slotStyle,
        ]}
      >
        {cell.value !== 0 && (
          <Animated.View style={pieceStyle}>
            <Piece kind={cell.value === 1 ? 'wolf' : 'sheep'} size={size * 0.82} />
          </Animated.View>
        )}
      </Animated.View>
    </Pressable>
  );
}

export const GridCell = memo(GridCellComponent);

const styles = StyleSheet.create({
  slot: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.slot,
  },
  slotGiven: {
    backgroundColor: palette.slotGiven,
  },
  slotReason: {
    backgroundColor: 'rgba(232,178,58,0.32)',
  },
  slotTarget: {
    borderWidth: 3,
    borderColor: palette.straw,
  },
  slotError: {
    backgroundColor: palette.slotError,
    borderWidth: 3,
    borderColor: palette.error,
  },
});
