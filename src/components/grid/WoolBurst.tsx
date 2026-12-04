/**
 * Çözüm anının son kısmı: keçeden yün parçacıkları yükselir ve söner
 *
 * Tahtanın üstüne serilen, dokunmayı engellemeyen bir katman. Parçacıkların yeri
 * sabittir (constants/celebration.ts). Hareketi azalt açıksa parçacık yerine tahta
 * bir kez hafifçe parlar.
 */
import { memo, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import {
  REDUCED_CELEBRATION_MS,
  TUFT_ASPECT,
  TUFT_END_SCALE,
  WOOL_RISE_MS,
  WOOL_START_MS,
  woolTufts,
  type WoolTuft,
} from '../../constants/celebration';
import { palette, radius } from '../../theme';

const TUFTS = woolTufts();

/** Parçacığın yükseldiği yol, hücre boyuna oranla */
const RISE = 1.6;

function Tuft({ tuft, cellSize }: { tuft: WoolTuft; cellSize: number }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      WOOL_START_MS + tuft.delay,
      withTiming(1, { duration: WOOL_RISE_MS, easing: Easing.out(Easing.quad) }),
    );
  }, [progress, tuft.delay]);

  const size = Math.max(8, Math.round(cellSize * tuft.scale));
  const style = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      // Başta görünmez, hızla belirir; yolun yüzde 75'ine kadar tam görünür, son çeyrekte söner
      opacity: p === 0 ? 0 : p < 0.75 ? Math.min(1, p * 6) : (1 - p) / 0.25,
      transform: [{ translateY: -p * cellSize * RISE }, { scale: 0.6 + p * (TUFT_END_SCALE - 0.6) }, { rotate: `${p * 40}deg` }],
    };
  });

  // Yün topağı: ortada büyük, iki yanında küçük üç yuvarlak; koyunun yünüyle aynı renk
  const side = Math.round(size * 0.62);
  return (
    <Animated.View
      style={[styles.tuft, { left: `${tuft.left}%`, top: `${tuft.top}%`, width: size * TUFT_ASPECT, height: size }, style]}
    >
      <View style={[styles.puff, { width: side, height: side, borderRadius: side / 2, left: 0, top: size - side }]} />
      <View style={[styles.puff, { width: side, height: side, borderRadius: side / 2, right: 0, top: size - side }]} />
      <View style={[styles.puff, { width: size, height: size, borderRadius: size / 2, left: size * 0.3, top: 0 }]} />
    </Animated.View>
  );
}

function Flash() {
  const opacity = useSharedValue(0);
  useEffect(() => {
    // Reanimated, hareketi azalt açıkken animasyonları kendiliğinden atlar; parlama hareket
    // değil, yalnızca renk değişimi olduğu için bu ayar ona uygulanmaz
    const config = { duration: REDUCED_CELEBRATION_MS / 2, reduceMotion: ReduceMotion.Never };
    opacity.value = withSequence(withTiming(0.22, config), withTiming(0, config));
  }, [opacity]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View style={[styles.flash, style]} />;
}

function WoolBurstComponent({ cellSize }: { cellSize: number }) {
  const reduceMotion = useReducedMotion();
  return (
    <View style={styles.layer}>
      {reduceMotion ? <Flash /> : TUFTS.map((tuft, i) => <Tuft key={i} tuft={tuft} cellSize={cellSize} />)}
    </View>
  );
}

export const WoolBurst = memo(WoolBurstComponent);

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFill,
    zIndex: 2,
    overflow: 'visible',
    pointerEvents: 'none',
  },
  tuft: {
    position: 'absolute',
  },
  puff: {
    position: 'absolute',
    backgroundColor: palette.wool,
    borderWidth: 1,
    borderColor: palette.woolEdge,
  },
  flash: {
    ...StyleSheet.absoluteFill,
    borderRadius: radius.board,
    backgroundColor: palette.wool,
  },
});
