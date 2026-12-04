/**
 * Serbest oyun ekranı: tek tahta, bitmeyen bulmaca
 *
 * Anahtar boyut ve zorluktur ("8-hard"). Bulmaca telefonda bir tohumdan üretilir
 * (engine/freePlay.ts). Yarım bulmaca varsa onun tohumu kullanılır, aynı bulmaca yeniden
 * üretilir ve tahta yarım seviyeler kaydından gelir; yoksa yeni tohum alınır.
 *
 * Serbest oyun kaydı ve yarım seviyeler yüklenmeden bulmaca seçilmez: beklemeseydi yarım
 * bulmacanın tohumu bilinmeden yeni bulmaca açılırdı. Üretim ekran çizildikten sonraki karede
 * yapılır; 10×10 yavaş telefonda biraz sürebilir, bu sırada tahtanın yerinde kısa bir yazı durur.
 *
 * Süre sınırı yok, yıldız yok. Bitince sonuç serbest oyun kaydına yazılır; Sonraki bulmaca
 * yeni tohum alır.
 */
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useGameEngine } from '../../../src/hooks/useGameEngine';
import { useDayPhase } from '../../../src/hooks/useDayPhase';
import { useFreePlayHydrated } from '../../../src/hooks/useFreePlayHydrated';
import { useSavedGamesHydrated } from '../../../src/hooks/useSavedGamesHydrated';
import { useFreePlayStore } from '../../../src/store/useFreePlayStore';
import { useSavedGamesStore } from '../../../src/store/useSavedGamesStore';
import {
  createFreePlayLevel,
  freePlayLevelId,
  newSeed,
  parseFreePlayKey,
} from '../../../src/engine/freePlay';
import type { FreePlayRecord } from '../../../src/engine/freePlayRecords';
import { useTranslation } from '../../../src/i18n';
import { GameView } from '../../../src/components/game/GameView';
import { GameHeader, GameTitle } from '../../../src/components/game/GameHeader';
import { FreePlayCompleteModal } from '../../../src/components/modals/FreePlayCompleteModal';
import { Button } from '../../../src/components/ui/Button';
import { fontSize, fonts } from '../../../src/theme';
import type { BoardSize, FreePlayDifficulty, GameLevel } from '../../../src/types/game';

/** "8×8 · Zor" */
function useBoardName(size: BoardSize, difficulty: FreePlayDifficulty): string {
  const t = useTranslation();
  return t('freePlay.subtitle', {
    board: t('freePlay.board', { size }),
    difficulty: t(`difficulty.${difficulty}`),
  });
}

export default function FreePlayScreen() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const router = useRouter();
  const t = useTranslation();
  const dayPhase = useDayPhase();
  const board = parseFreePlayKey(key);
  const freePlayReady = useFreePlayHydrated();
  const savesReady = useSavedGamesHydrated();

  // --- Bağlantıdan gelen bozuk anahtar ---
  if (!board) {
    return (
      <SafeAreaView style={[styles.screen, { backgroundColor: dayPhase.sky }]}>
        <View style={styles.center}>
          <Text style={[styles.message, { color: dayPhase.text }]}>{t('freePlay.notFound')}</Text>
          <Button title={t('freePlay.title')} onPress={() => router.replace('/(game)/free-play')} />
        </View>
      </SafeAreaView>
    );
  }

  if (!freePlayReady || !savesReady) {
    return <Waiting size={board.size} difficulty={board.difficulty} onClose={() => router.back()} />;
  }

  // Anahtar değişirse oyun baştan kurulur: tohum ve bulmaca bir tahtadan ötekine geçmesin
  return <FreePlayGame key={key} boardKey={key} size={board.size} difficulty={board.difficulty} />;
}

/** Kayıtlar yüklenirken: üst çubuk ve tahtanın yerinde kısa yazı */
function Waiting({
  size,
  difficulty,
  onClose,
}: {
  size: BoardSize;
  difficulty: FreePlayDifficulty;
  onClose: () => void;
}) {
  const t = useTranslation();
  const dayPhase = useDayPhase();
  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: dayPhase.sky }]}>
      <GameHeader onClose={onClose}>
        <GameTitle subtitle={useBoardName(size, difficulty)}>{t('freePlay.title')}</GameTitle>
      </GameHeader>
      <View style={styles.center}>
        <Preparing />
      </View>
    </SafeAreaView>
  );
}

function Preparing() {
  const t = useTranslation();
  const dayPhase = useDayPhase();
  return (
    <Text style={[styles.preparing, { color: dayPhase.textMuted }]} accessibilityLiveRegion="polite">
      {t('freePlay.preparing')}
    </Text>
  );
}

interface Puzzle {
  level: GameLevel;
  /** Bu tahtanın bulmaca başlarken okunan kaydı: rekor bununla karşılaştırılır */
  before: FreePlayRecord | undefined;
}

function FreePlayGame({
  boardKey,
  size,
  difficulty,
}: {
  boardKey: string;
  size: BoardSize;
  difficulty: FreePlayDifficulty;
}) {
  const router = useRouter();
  const t = useTranslation();
  const boardName = useBoardName(size, difficulty);
  const levelId = freePlayLevelId(size, difficulty);

  // Yarım bulmaca varsa onun tohumu, yoksa yeni tohum. Bu bileşen kayıtlar yüklendikten
  // sonra açıldığı için kayıttaki tohum burada bilinir.
  const [seed, setSeed] = useState(() => useFreePlayStore.getState().seeds[boardKey] ?? newSeed());
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [dismissedSeed, setDismissedSeed] = useState<number | null>(null);

  // Tohum saklanır: oyuncu çıkıp dönerse aynı bulmaca açılır
  useEffect(() => {
    const store = useFreePlayStore.getState();
    // Yeni tohumla açılan bulmacada başka bir bulmacanın yarım tahtası kalmasın
    if (store.seeds[boardKey] !== seed) useSavedGamesStore.getState().clearGame(levelId);
    store.startPuzzle(boardKey, seed);
  }, [boardKey, seed, levelId]);

  // Üretim bir sonraki karede: önce tahtanın yerindeki yazı çizilsin
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const frame = requestAnimationFrame(() => {
      timer = setTimeout(() => {
        setPuzzle({
          level: createFreePlayLevel(size, difficulty, seed),
          before: useFreePlayStore.getState().records[boardKey],
        });
      }, 0);
    });
    return () => {
      cancelAnimationFrame(frame);
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [size, difficulty, seed, boardKey]);

  // Sonraki bulmacaya geçerken eski bulmaca bir an bile oynanmasın
  const level = puzzle?.level.freePlay?.seed === seed ? puzzle.level : undefined;
  const engine = useGameEngine(level);

  const next = () => setSeed(newSeed());
  const choose = () => router.dismissTo('/(game)/free-play');

  return (
    <GameView
      engine={engine}
      onClose={() => router.back()}
      title={<GameTitle subtitle={boardName}>{t('freePlay.title')}</GameTitle>}
      placeholder={<Preparing />}
    >
      {engine.result && puzzle && level && (
        <FreePlayCompleteModal
          visible={!engine.celebrating && dismissedSeed !== seed}
          subtitle={boardName}
          size={size}
          result={engine.result}
          before={puzzle.before}
          onNext={next}
          onChoose={choose}
          onClose={() => setDismissedSeed(seed)}
        />
      )}
    </GameView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'stretch',
    justifyContent: 'center',
    gap: 20,
    paddingHorizontal: 32,
  },
  message: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    textAlign: 'center',
  },
  preparing: {
    textAlign: 'center',
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
  },
});
