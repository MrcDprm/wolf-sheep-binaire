/**
 * Serbest oyun ekranı: numaralı, bitmeyen seviyeler (karar kaydı 009)
 *
 * Menüden açılınca doğrudan sıradaki seviye gelir; boyut ve zorluk seçimi yok. Seviye
 * numarası her zaman kayıttan okunur, bağlantıdan alınmaz: oyuncu sıradaki olmayan bir
 * seviyeyi açamaz, atlama yok.
 *
 * Bulmaca seviye numarasından telefonda üretilir (engine/freePlay.ts). Yarım seviyenin
 * tahtası yarım seviyeler kaydından gelir; aynı numara aynı bulmacayı verdiği için başka bir
 * şey saklanmaz. Kayıtlar yüklenmeden seviye açılmaz: beklemeseydi sıradaki seviye ve yarım
 * tahta bilinmeden 1. seviye açılırdı. Üretim ekran çizildikten sonraki karede yapılır; bu
 * sırada tahtanın yerinde kısa bir yazı durur.
 *
 * Süre sınırı yok, yıldız yok. Bitince sonuç kayda yazılır ve sıradaki seviye bir artar;
 * sonuç penceresindeki Sonraki seviye düğmesi onu açar.
 */
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useGameEngine } from '../../../src/hooks/useGameEngine';
import { useDayPhase } from '../../../src/hooks/useDayPhase';
import { useFreePlayHydrated } from '../../../src/hooks/useFreePlayHydrated';
import { useSavedGamesHydrated } from '../../../src/hooks/useSavedGamesHydrated';
import { useFreePlayStore } from '../../../src/store/useFreePlayStore';
import {
  MAX_FREE_PLAY_LEVEL,
  createFreePlayLevel,
  freePlayKey,
  freePlayLevelSpec,
} from '../../../src/engine/freePlay';
import type { FreePlayRecord } from '../../../src/engine/freePlayRecords';
import { useTranslation } from '../../../src/i18n';
import { GameView } from '../../../src/components/game/GameView';
import { GameHeader, GameTitle } from '../../../src/components/game/GameHeader';
import { FreePlayCompleteModal } from '../../../src/components/modals/FreePlayCompleteModal';
import { fontSize, fonts } from '../../../src/theme';
import type { GameLevel } from '../../../src/types/game';

export default function FreePlayScreen() {
  const router = useRouter();
  const t = useTranslation();
  const dayPhase = useDayPhase();
  const freePlayReady = useFreePlayHydrated();
  const savesReady = useSavedGamesHydrated();

  if (!freePlayReady || !savesReady) {
    return (
      <SafeAreaView style={[styles.screen, { backgroundColor: dayPhase.sky }]}>
        <GameHeader onClose={() => router.back()}>
          <GameTitle>{t('freePlay.title')}</GameTitle>
        </GameHeader>
        <View style={styles.center}>
          <Preparing />
        </View>
      </SafeAreaView>
    );
  }

  return <FreePlayGame />;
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
  /** Bu boyut ve zorluğun seviye başlarken okunan kaydı: rekor bununla karşılaştırılır */
  before: FreePlayRecord | undefined;
}

function FreePlayGame() {
  const router = useRouter();
  const t = useTranslation();

  // Oynanan seviye kayıttan bir kez okunur. Seviye geçilince kayıttaki sıradaki seviye artar,
  // ama sonuç penceresi açıkken ekrandaki seviye değişmez; Sonraki seviye düğmesi onu açar.
  const [levelNumber, setLevelNumber] = useState(() => useFreePlayStore.getState().nextLevel);
  const spec = useMemo(() => freePlayLevelSpec(levelNumber), [levelNumber]);
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [dismissedLevel, setDismissedLevel] = useState<number | null>(null);

  // "Seviye 412 · 8×8 · Zor"
  const subtitle = t('freePlay.subtitle', {
    level: t('freePlay.level', { n: levelNumber }),
    board: t('freePlay.board', { size: spec.size }),
    difficulty: t(`difficulty.${spec.difficulty}`),
  });

  // Üretim bir sonraki karede: önce tahtanın yerindeki yazı çizilsin
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const frame = requestAnimationFrame(() => {
      timer = setTimeout(() => {
        const level = createFreePlayLevel(levelNumber);
        const key = freePlayKey(spec.size, spec.difficulty);
        setPuzzle({ level, before: useFreePlayStore.getState().records[key] });
      }, 0);
    });
    return () => {
      cancelAnimationFrame(frame);
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [levelNumber, spec]);

  // Sonraki seviyeye geçerken eski seviye bir an bile oynanmasın
  const level = puzzle?.level.freePlay?.level === levelNumber ? puzzle.level : undefined;
  const engine = useGameEngine(level);

  const next = () => setLevelNumber(useFreePlayStore.getState().nextLevel);

  return (
    <GameView
      engine={engine}
      onClose={() => router.back()}
      title={<GameTitle subtitle={subtitle}>{t('freePlay.title')}</GameTitle>}
      placeholder={<Preparing />}
    >
      {engine.result && puzzle && level && (
        <FreePlayCompleteModal
          visible={!engine.celebrating && dismissedLevel !== levelNumber}
          subtitle={subtitle}
          size={spec.size}
          nextLevel={levelNumber + 1}
          result={engine.result}
          before={puzzle.before}
          onNext={levelNumber < MAX_FREE_PLAY_LEVEL ? next : undefined}
          onClose={() => setDismissedLevel(levelNumber)}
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
    paddingHorizontal: 32,
  },
  preparing: {
    textAlign: 'center',
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
  },
});
