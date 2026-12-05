/**
 * Mera sahnesi
 *
 * Sahne 360×300 birimdir, `width` ile ölçeklenir. Katmanlar arkadan öne:
 * gökyüzü (gün dilimine göre güneş, ay ve yıldızlar), gökkuşağı, tepeler, yere serili
 * parçalar (dere, çiçek tarlası), sonra öteki parçalar ve hayvanlar. Önde duran sonra çizilir.
 * Her parça kendi Svg'si içinde ayrı bir görünümdür: düşme, gezinme ve dönme hareketi
 * görünümün kendisine uygulanır, web'de ve telefonda aynı çalışır.
 *
 * Üç mera koyunu baştan vardır; kuzular alınınca sürüye katılır. Hareketi azalt açıksa
 * ya da `animate` false ise (menüdeki küçük sahne) hiçbir şey kıpırdamaz.
 */
import { memo, useEffect, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { MEADOW_ITEMS, SCENE_HEIGHT, SCENE_WIDTH, type MeadowItem } from '../../constants/meadow';
import type { DayPhaseConfig } from '../../constants/dayPhase';
import { useDayPhase } from '../../hooks/useDayPhase';
import { palette } from '../../theme';
import { MEADOW_DRAWINGS, SHEEP_BOX, SheepSide, WindmillSails, drawingBox } from './drawings';

interface MeadowSceneProps {
  /** Piksel genişlik; yükseklik oranla gelir */
  width: number;
  owned: readonly string[];
  /** Seçili, henüz alınmamış parça: yerinde soluk görünür */
  preview?: string | null;
  /** Az önce alınan parça: yukarıdan düşer, yere değince toz kalkar */
  dropped?: string | null;
  animate?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/** Bir hayvanın gezindiği yol: y'de durur, from ile to arasında gider gelir */
interface Wander {
  key: string;
  y: number;
  from: number;
  to: number;
  w: number;
  h: number;
  /** Bir tur (ms); saatin bir dakikasına tam bölünür, saat başa dönünce hayvan sıçramasın */
  period: number;
  /** Turun neresinden başlar (0-1); hayvanlar aynı anda dönmesin */
  phase: number;
  dark?: boolean;
}

const FLOCK: Wander[] = [
  { key: 'sheep-a', y: 222, from: 148, to: 212, w: 28, h: 22, period: 20000, phase: 0.1 },
  { key: 'sheep-b', y: 266, from: 34, to: 104, w: 28, h: 22, period: 30000, phase: 0.45 },
  { key: 'sheep-c', y: 202, from: 262, to: 294, w: 28, h: 22, period: 15000, phase: 0.75 },
];

const LAMBS: Record<string, Wander> = {
  'lamb-1': { key: 'lamb-1', y: 236, from: 158, to: 196, w: 22, h: 18, period: 12000, phase: 0.3 },
  'lamb-2': { key: 'lamb-2', y: 252, from: 192, to: 238, w: 22, h: 18, period: 15000, phase: 0.6, dark: true },
};

/** Parçanın sahnedeki yeri; kaval çoban varken onun elindedir */
interface Placement {
  x: number;
  y: number;
  w: number;
  h: number;
  rotate?: number;
  /** Çizim sırası için y; yoksa y. Eldeki kaval çobanın önünde çizilsin diye ondan büyüktür. */
  sortY?: number;
}

const SHEPHERD = MEADOW_ITEMS.find((item) => item.id === 'shepherd');

function placementOf(item: MeadowItem, owned: readonly string[]): Placement {
  // Çobanın elinden ağzına eğik tutulur: çoban kutusuna göre sabit bir yer
  if (item.id === 'kaval' && SHEPHERD && owned.includes('shepherd')) {
    return { x: SHEPHERD.x - 7.5, y: SHEPHERD.y - 19.5, w: item.w, h: item.h, rotate: -65, sortY: SHEPHERD.y + 0.1 };
  }
  return { x: item.x, y: item.y, w: item.w, h: item.h };
}

type Entry =
  | { kind: 'item'; item: MeadowItem; place: Placement; ghost: boolean }
  | { kind: 'animal'; wander: Wander; ghost: boolean; id?: string };

function MeadowSceneComponent({
  width,
  owned,
  preview = null,
  dropped = null,
  animate = true,
  style,
  accessibilityLabel,
}: MeadowSceneProps) {
  const dayPhase = useDayPhase();
  const reduceMotion = useReducedMotion();
  const moving = animate && !reduceMotion;
  const scale = width / SCENE_WIDTH;
  const height = SCENE_HEIGHT * scale;

  // Gezinme ve hayalet nabzı için ortak saat (0-1)
  const clock = useSharedValue(0);
  useEffect(() => {
    if (!moving) return;
    clock.value = withRepeat(withTiming(1, { duration: 60000, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(clock);
  }, [moving, clock]);

  const have = new Set(owned);
  const sky: Entry[] = [];
  const flat: Entry[] = [];
  const standing: Entry[] = FLOCK.map((wander) => ({ kind: 'animal', wander, ghost: false }));

  for (const item of MEADOW_ITEMS) {
    const isOwned = have.has(item.id);
    const ghost = !isOwned && item.id === preview;
    if (!isOwned && !ghost) continue;
    const lamb = LAMBS[item.id];
    if (lamb) {
      standing.push({ kind: 'animal', wander: lamb, ghost, id: item.id });
      continue;
    }
    const entry: Entry = { kind: 'item', item, place: placementOf(item, owned), ghost };
    if (item.layer === 'sky') sky.push(entry);
    else if (item.layer === 'flat') flat.push(entry);
    else standing.push(entry);
  }
  standing.sort((a, b) => entryY(a) - entryY(b));

  const render = (entry: Entry) => {
    const id = entry.kind === 'item' ? entry.item.id : (entry.id ?? entry.wander.key);
    const drop = moving && !entry.ghost && id === dropped;
    // Düşen parça ayrı anahtarla yeniden kurulur: soluk önizlemenin görünümü sürerse parça
    // düşüş başlamadan bir kare yerinde tam görünürdü
    return (
      <SceneEntry key={drop ? `${id}:drop` : id} entry={entry} scale={scale} clock={clock} moving={moving} drop={drop} />
    );
  };

  return (
    <View
      style={[{ width, height, backgroundColor: dayPhase.sky }, styles.scene, style]}
      accessible={accessibilityLabel !== undefined}
      accessibilityRole={accessibilityLabel !== undefined ? 'image' : undefined}
      accessibilityLabel={accessibilityLabel}
    >
      <SkyLights dayPhase={dayPhase} width={width} height={height} />
      {sky.map(render)}
      <Ground dayPhase={dayPhase} width={width} height={height} />
      {flat.map(render)}
      {standing.map(render)}
      {dayPhase.dark ? <View style={styles.night} pointerEvents="none" /> : null}
    </View>
  );
}

export const MeadowScene = memo(MeadowSceneComponent);

function entryY(entry: Entry): number {
  return entry.kind === 'item' ? (entry.place.sortY ?? entry.place.y) : entry.wander.y;
}

interface SceneEntryProps {
  entry: Entry;
  scale: number;
  clock: SharedValue<number>;
  moving: boolean;
  drop: boolean;
}

function SceneEntry({ entry, scale, clock, moving, drop }: SceneEntryProps) {
  if (entry.kind === 'animal') {
    return <Animal wander={entry.wander} scale={scale} clock={clock} ghost={entry.ghost} drop={drop} />;
  }
  const { item, place, ghost } = entry;
  const Drawing = MEADOW_DRAWINGS[item.id];
  if (!Drawing) return null;
  const box = drawingBox(item.id, place.w, place.h);
  const boxStyle: ViewStyle = {
    position: 'absolute',
    left: (place.x - place.w / 2) * scale,
    top: (place.y - place.h) * scale,
    width: place.w * scale,
    height: place.h * scale,
  };
  return (
    <Placed style={boxStyle} scale={scale} drop={drop} ghost={ghost} clock={clock} base={place} rotate={place.rotate ?? 0}>
      <Svg width={place.w * scale} height={place.h * scale} viewBox={`0 0 ${box.w} ${box.h}`}>
        <Drawing />
      </Svg>
      {item.id === 'windmill' ? <Sails scale={scale} moving={moving && !ghost} /> : null}
    </Placed>
  );
}

/** Parçanın yere değdiği an (ms); toz bu anda kalkar */
const LAND_MS = 360;

/**
 * Düşüş: 1 yukarıda, 0 yerinde. Hızlanarak düşer, yere değince bir kez hafifçe seker;
 * yay hareketi parçayı yerin altına indirip geri çekiyordu. Düşen parça ayrı anahtarla
 * yeniden kurulduğu için ilk karede de yukarıdadır.
 */
function useFall(drop: boolean): SharedValue<number> {
  const fall = useSharedValue(drop ? 1 : 0);
  useEffect(() => {
    if (!drop) return;
    fall.value = withSequence(
      withTiming(0, { duration: LAND_MS, easing: Easing.in(Easing.quad) }),
      withTiming(0.07, { duration: 110, easing: Easing.out(Easing.quad) }),
      withTiming(0, { duration: 110, easing: Easing.in(Easing.quad) }),
    );
  }, [drop, fall]);
  return fall;
}

interface PlacedProps {
  style: ViewStyle;
  scale: number;
  drop: boolean;
  ghost: boolean;
  clock: SharedValue<number>;
  /** Toz bulutunun kalkacağı yer: parçanın alt ortası */
  base: { x: number; y: number; w: number };
  /** Derece; çobanın elindeki kaval eğik durur */
  rotate: number;
  children: ReactNode;
}

/** Parçanın kutusu: hayaletken nabız gibi solup belirir, alınınca düşer */
function Placed({ style, scale, drop, ghost, clock, base, rotate, children }: PlacedProps) {
  const fall = useFall(drop);

  const animated = useAnimatedStyle(() => {
    const pulse = ghost ? 0.42 + 0.16 * Math.sin(clock.value * Math.PI * 2 * 30) : 1;
    return {
      opacity: ghost ? pulse : 1 - Math.max(0, fall.value - 0.6) * 2.5,
      transform: [{ translateY: -fall.value * 40 * scale }, { rotate: `${rotate}deg` }],
    };
  });

  return (
    <>
      <Animated.View style={[style, animated]} pointerEvents="none">
        {children}
      </Animated.View>
      {drop ? <Dust x={base.x} y={base.y} spread={base.w} scale={scale} /> : null}
    </>
  );
}

/** Yel değirmeninin kanatları: göbek kutunun 18, 20 noktasında, 36×36 kare döner */
function Sails({ scale, moving }: { scale: number; moving: boolean }) {
  const turn = useSharedValue(0);
  useEffect(() => {
    if (!moving) return;
    turn.value = withRepeat(withTiming(360, { duration: 9000, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(turn);
  }, [moving, turn]);
  const animated = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value}deg` }] }));
  const size = 36 * scale;
  return (
    <Animated.View
      style={[{ position: 'absolute', left: 0, top: 2 * scale, width: size, height: size }, animated]}
    >
      <Svg width={size} height={size} viewBox="0 0 36 36">
        <WindmillSails />
      </Svg>
    </Animated.View>
  );
}

interface AnimalProps {
  wander: Wander;
  scale: number;
  clock: SharedValue<number>;
  ghost: boolean;
  drop: boolean;
}

/**
 * Gezinen koyun ya da kuzu. Bir turda sağa yürür, otlar, sola yürür, otlar.
 * Saat bir dakikada bir döner; hayvanın turu bunun içinde period'a göre sayılır.
 */
function Animal({ wander, scale, clock, ghost, drop }: AnimalProps) {
  const { from, to, y, w, h, period, phase } = wander;
  const fall = useFall(drop);

  const animated = useAnimatedStyle(() => {
    const turns = (clock.value * 60000) / period;
    const q = (turns + phase) % 1;
    let pos: number;
    let facing: number;
    let walking: boolean;
    if (q < 0.42) {
      pos = q / 0.42;
      facing = 1;
      walking = true;
    } else if (q < 0.5) {
      pos = 1;
      facing = 1;
      walking = false;
    } else if (q < 0.92) {
      pos = 1 - (q - 0.5) / 0.42;
      facing = -1;
      walking = true;
    } else {
      pos = 0;
      facing = -1;
      walking = false;
    }
    // Yürürken adım adım hafifçe zıplar, otlarken başını eğer gibi durur
    const bob = walking ? -Math.abs(Math.sin(turns * Math.PI * 2 * 14)) * 1.2 * scale : 0;
    const pulse = ghost ? 0.42 + 0.16 * Math.sin(clock.value * Math.PI * 2 * 30) : 1;
    return {
      opacity: ghost ? pulse : 1 - Math.max(0, fall.value - 0.6) * 2.5,
      transform: [
        { translateX: pos * (to - from) * scale },
        { translateY: bob - fall.value * 40 * scale },
        { scaleX: facing },
      ],
    };
  });

  return (
    <>
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: 'absolute',
            left: (from - w / 2) * scale,
            top: (y - h) * scale,
            width: w * scale,
            height: h * scale,
          },
          animated,
        ]}
      >
        <Svg width={w * scale} height={h * scale} viewBox={`0 0 ${SHEEP_BOX.w} ${SHEEP_BOX.h}`}>
          <SheepSide dark={wander.dark} />
        </Svg>
      </Animated.View>
      {/* Kuzu, düştüğü an yolunun neresindeyse orada; toz yolun ortasından kalkar */}
      {drop ? <Dust x={(from + to) / 2} y={y} spread={to - from} scale={scale} /> : null}
    </>
  );
}

const PUFFS = [-0.5, -0.3, -0.1, 0.1, 0.3, 0.5];

/** Parça yere değince altından yana açılıp sönen yün rengi toz */
function Dust({ x, y, spread, scale }: { x: number; y: number; spread: number; scale: number }) {
  const width = Math.min(spread, 80);
  return (
    <>
      {PUFFS.map((offset, i) => (
        <Puff key={offset} x={x + offset * width * 0.6} y={y} dir={offset} delay={LAND_MS - 20 + i * 15} scale={scale} />
      ))}
    </>
  );
}

function Puff({ x, y, dir, delay, scale }: { x: number; y: number; dir: number; delay: number; scale: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(delay, withSequence(withTiming(0.01, { duration: 0 }), withTiming(1, { duration: 650, easing: Easing.out(Easing.quad) })));
  }, [t, delay]);
  const size = 7 * scale;
  const animated = useAnimatedStyle(() => ({
    opacity: t.value === 0 ? 0 : 0.85 * (1 - t.value),
    transform: [
      { translateX: dir * 26 * t.value * scale },
      { translateY: -6 * t.value * scale },
      { scale: 0.6 + t.value * 1.2 },
    ],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          left: x * scale - size / 2,
          top: y * scale - size,
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: palette.wool,
        },
        animated,
      ]}
    />
  );
}

const STARS: [number, number, number][] = [
  [30, 28, 1.3],
  [74, 52, 1],
  [118, 18, 1.5],
  [160, 44, 1],
  [206, 22, 1.2],
  [246, 58, 1],
  [262, 14, 1.4],
  [342, 76, 1],
  [96, 84, 0.9],
  [188, 74, 0.9],
];

/** Güneş gün dilimine göre yükselir ve alçalır; gece ay ve yıldızlar */
function SkyLights({ dayPhase, width, height }: { dayPhase: DayPhaseConfig; width: number; height: number }) {
  return (
    <Svg style={StyleSheet.absoluteFill} width={width} height={height} viewBox={`0 0 ${SCENE_WIDTH} ${SCENE_HEIGHT}`}>
      {dayPhase.phase === 'night' ? (
        <>
          {STARS.map(([cx, cy, r]) => (
            <Circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} fill={palette.wool} opacity={0.85} />
          ))}
          <Path d="M312 30 A16 16 0 1 0 330 58 A13 13 0 1 1 312 30 Z" fill={palette.wool} />
        </>
      ) : dayPhase.phase === 'evening' ? (
        <Circle cx={300} cy={100} r={20} fill="#F0A35E" />
      ) : (
        <>
          <Circle cx={316} cy={dayPhase.phase === 'morning' ? 66 : 40} r={22} fill={palette.straw} opacity={0.25} />
          <Circle cx={316} cy={dayPhase.phase === 'morning' ? 66 : 40} r={15} fill={palette.straw} />
        </>
      )}
    </Svg>
  );
}

const TUFTS: [number, number][] = [
  [20, 214],
  [96, 202],
  [140, 236],
  [228, 214],
  [318, 244],
  [46, 252],
  [170, 186],
  [276, 176],
  [250, 268],
  [120, 282],
];

/** Uzak tepe, yakın mera ve birkaç ot öbeği */
function Ground({ dayPhase, width, height }: { dayPhase: DayPhaseConfig; width: number; height: number }) {
  return (
    <Svg
      style={StyleSheet.absoluteFill}
      width={width}
      height={height}
      viewBox={`0 0 ${SCENE_WIDTH} ${SCENE_HEIGHT}`}
      pointerEvents="none"
    >
      <Path d="M0 118 Q70 92 150 110 T300 98 Q330 96 360 104 V300 H0 Z" fill={dayPhase.hillFar} />
      <Path d="M0 156 Q100 132 200 148 T360 142 V300 H0 Z" fill={dayPhase.hillNear} />
      {TUFTS.map(([x, y]) => (
        <Path
          key={`${x}-${y}`}
          d={`M${x - 4} ${y} L${x - 2} ${y - 5} M${x} ${y} V${y - 6} M${x + 4} ${y} L${x + 2} ${y - 5}`}
          stroke={dayPhase.feltEdge}
          strokeWidth={1.3}
          strokeLinecap="round"
        />
      ))}
    </Svg>
  );
}

const styles = StyleSheet.create({
  scene: {
    overflow: 'hidden',
  },
  night: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(16,22,52,0.3)',
  },
});
