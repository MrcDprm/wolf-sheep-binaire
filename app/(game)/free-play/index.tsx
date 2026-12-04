/**
 * Serbest oyun: tahta seçimi
 *
 * Her boyut (6×6, 8×8, 10×10) bir satır, satırda Kolay, Orta ve Zor karoları.
 * Karoda o tahtada çözülen bulmaca sayısı ve en iyi süre yazar.
 * Yarım kalan bulmacası olan karo saman sarısıdır, adının yanında devam simgesi durur.
 * Yarım sayılmak için tohum yetmez, tahtada bir hamle de kaydedilmiş olmalı: yalnızca açılıp
 * kapatılan tahta yarım görünmez (aynı bulmaca yine de geri gelir).
 * Kayıtlar yüklenmeden sayılar gösterilmez, ne yazıyla ne ekran okuyucuya (bir an boş
 * görünüp değişmesin).
 */
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useDayPhase } from '../../../src/hooks/useDayPhase';
import { useFreePlayHydrated } from '../../../src/hooks/useFreePlayHydrated';
import { useSavedGamesHydrated } from '../../../src/hooks/useSavedGamesHydrated';
import { useTranslation } from '../../../src/i18n';
import { useFreePlayStore } from '../../../src/store/useFreePlayStore';
import { useSavedGamesStore } from '../../../src/store/useSavedGamesStore';
import {
  BOARD_SIZES,
  FREE_PLAY_DIFFICULTIES,
  freePlayKey,
  freePlayLevelId,
} from '../../../src/engine/freePlay';
import { formatTime } from '../../../src/utils/scoring';
import { IconButton } from '../../../src/components/ui/IconButton';
import { Icon } from '../../../src/components/ui/Icon';
import { fontSize, fonts, palette, radius } from '../../../src/theme';
import type { BoardSize, FreePlayDifficulty } from '../../../src/types/game';

/** Boş satırın yerini tutar; yalnızca boşluk olan yazı web'de yükseklik almıyor */
const BLANK = '\u00A0';

export default function FreePlaySelectScreen() {
  const router = useRouter();
  const t = useTranslation();
  const dayPhase = useDayPhase();

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: dayPhase.sky }]}>
      <View style={styles.header}>
        <IconButton
          name="back"
          color={dayPhase.text}
          onPress={() => router.back()}
          accessibilityLabel={t('game.back')}
        />
        <Text style={[styles.title, { color: dayPhase.text }]} accessibilityRole="header">
          {t('freePlay.title')}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.intro, { color: dayPhase.textMuted }]}>{t('freePlay.intro')}</Text>
        {BOARD_SIZES.map((size) => (
          <View key={size} style={styles.section}>
            <Text style={[styles.sizeLabel, { color: dayPhase.text }]}>
              {t('freePlay.board', { size })}
            </Text>
            <View style={styles.row}>
              {FREE_PLAY_DIFFICULTIES.map((difficulty) => (
                <BoardTile key={difficulty} size={size} difficulty={difficulty} />
              ))}
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

function BoardTile({ size, difficulty }: { size: BoardSize; difficulty: FreePlayDifficulty }) {
  const router = useRouter();
  const t = useTranslation();
  const dayPhase = useDayPhase();
  const freePlayReady = useFreePlayHydrated();
  const savesReady = useSavedGamesHydrated();
  const ready = freePlayReady && savesReady;
  const key = freePlayKey(size, difficulty);
  const record = useFreePlayStore((s) => s.records[key]);
  const hasSeed = useFreePlayStore((s) => s.seeds[key] !== undefined);
  const hasMoves = useSavedGamesStore((s) => s.games[String(freePlayLevelId(size, difficulty))] !== undefined);
  const inProgress = ready && hasSeed && hasMoves;

  const name = t(`difficulty.${difficulty}`);
  const solvedText = record ? t('freePlay.solved', { count: record.solved }) : t('freePlay.notYet');
  const label = [
    t('freePlay.tileLabel', { board: t('freePlay.board', { size }), difficulty: name }),
    ready ? solvedText : null,
    ready && record ? t('freePlay.tileBest', { time: formatTime(record.bestTime) }) : null,
    inProgress ? t('freePlay.tileInProgress') : null,
  ]
    .filter(Boolean)
    .join(', ');

  const highlight = inProgress;
  const face = highlight ? palette.straw : dayPhase.surface;
  const edge = highlight ? palette.strawEdge : dayPhase.surfaceEdge;
  const text = highlight ? palette.ink : dayPhase.text;
  const muted = highlight ? palette.ink : dayPhase.textMuted;

  return (
    <Pressable
      onPress={() => router.push(`/(game)/free-play/${key}`)}
      style={styles.tileWrap}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.tile,
            { backgroundColor: face, borderBottomColor: edge },
            pressed && styles.tilePressed,
          ]}
        >
          <View style={styles.nameRow}>
            {highlight ? <Icon name="play" size={14} color={palette.ink} /> : null}
            <Text style={[styles.tileName, { color: text }]} numberOfLines={1}>
              {name}
            </Text>
          </View>
          {/* Kayıt yüklenmeden sayı yazılmaz; satırların yeri korunur, karo boyu değişmez */}
          <Text style={[styles.tileLine, { color: muted }]} numberOfLines={1}>
            {ready ? solvedText : BLANK}
          </Text>
          <Text style={[styles.tileLine, { color: muted }]} numberOfLines={1}>
            {ready && record ? t('freePlay.best', { time: formatTime(record.bestTime) }) : BLANK}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingTop: 6,
  },
  title: {
    flex: 1,
    textAlign: 'center',
    fontFamily: fonts.extrabold,
    fontSize: fontSize.title,
  },
  headerSpacer: {
    width: 44,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 32,
    gap: 18,
  },
  intro: {
    paddingHorizontal: 4,
    fontFamily: fonts.semibold,
    fontSize: fontSize.small,
  },
  section: {
    gap: 6,
  },
  sizeLabel: {
    paddingHorizontal: 4,
    fontFamily: fonts.extrabold,
    fontSize: fontSize.heading,
    fontVariant: ['tabular-nums'],
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  tileWrap: {
    flex: 1,
  },
  tile: {
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 8,
    borderRadius: radius.tile,
    borderBottomWidth: 4,
  },
  tilePressed: {
    borderBottomWidth: 1,
    marginTop: 3,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  tileName: {
    flexShrink: 1,
    fontFamily: fonts.extrabold,
    fontSize: fontSize.body,
  },
  tileLine: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.caption,
    fontVariant: ['tabular-nums'],
  },
});
