/**
 * Koleksiyon: koyun ve kurt görünümleri, mevsim şapkası (karar kaydı 005)
 *
 * Üstte mevsim şapkası anahtarı ve bugünkü şapkayla iki taş. Altında koyun ve kurt
 * görünümleri karolar halinde; açık olana dokununca seçilir. Kilitli karoda koşul ve
 * ilerleme yazar, ör. 45/100 yıldız.
 * Açılma kayıtlardan hesaplanır; kayıtlar yüklenmeden yalnızca baştan açık görünümler
 * seçilebilir, ilerleme yazılmaz (bir an kilitli görünüp açılmasın).
 */
import type { ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  SHEEP_SKINS,
  WOLF_SKINS,
  seasonOf,
  type Season,
  type SheepSkinId,
  type Unlock,
  type WolfSkinId,
} from '../../src/constants/collection';
import { useDayPhase } from '../../src/hooks/useDayPhase';
import { useToday } from '../../src/hooks/useToday';
import { useUnlockStats } from '../../src/hooks/useUnlockStats';
import { useTranslation } from '../../src/i18n';
import { useCollectionStore } from '../../src/store/useCollectionStore';
import { isUnlocked, shownLook, unlockProgress, type UnlockStats } from '../../src/utils/unlocks';
import { Piece, type PieceKind } from '../../src/components/pieces/Piece';
import { Icon } from '../../src/components/ui/Icon';
import { IconButton } from '../../src/components/ui/IconButton';
import { Toggle } from '../../src/components/ui/Toggle';
import { fontSize, fonts, palette, radius } from '../../src/theme';

/** Boş satırın yerini tutar; yalnızca boşluk olan yazı web'de yükseklik almıyor */
const BLANK = '\u00A0';
const PADDING = 16;
const GAP = 10;

type T = ReturnType<typeof useTranslation>;

export default function CollectionScreen() {
  const router = useRouter();
  const t = useTranslation();
  const dayPhase = useDayPhase();
  const today = useToday();
  const { width: windowWidth } = useWindowDimensions();
  const contentWidth = Math.min(windowWidth - PADDING * 2, 440);
  // Tam sayıya yuvarlanır: kesirli genişlikte üç karonun toplamı satırı bir parça aşıp
  // sonuncusu alt satıra düşebiliyor
  const tileWidth = Math.floor((contentWidth - GAP * 2) / 3);
  const { ready, stats } = useUnlockStats();

  const sheepSkin = useCollectionStore((s) => s.sheepSkin);
  const wolfSkin = useCollectionStore((s) => s.wolfSkin);
  const seasonalHat = useCollectionStore((s) => s.seasonalHat);
  const setSheepSkin = useCollectionStore((s) => s.setSheepSkin);
  const setWolfSkin = useCollectionStore((s) => s.setWolfSkin);
  const toggleSeasonalHat = useCollectionStore((s) => s.toggleSeasonalHat);
  // Taşlarda görünen seçim: koşulu kalmayan seçim yerine varsayılan seçili görünür
  const shown = shownLook(ready, { sheep: sheepSkin, wolf: wolfSkin }, stats);

  const season = seasonOf(today);
  const hat = seasonalHat ? season : null;
  const hatName = `${t(`collection.seasons.${season}`)}: ${t(`collection.hats.${season}`)}`;

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: dayPhase.sky }]}>
      <View style={styles.header}>
        <IconButton name="back" color={dayPhase.text} onPress={() => router.back()} accessibilityLabel={t('game.back')} />
        <Text style={[styles.title, { color: dayPhase.text }]} accessibilityRole="header">
          {t('collection.title')}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.hatRow, { width: contentWidth, backgroundColor: dayPhase.surface }]}>
          <View style={[styles.patch, { backgroundColor: dayPhase.felt, borderBottomColor: dayPhase.feltEdge }]}>
            <Piece kind="sheep" size={40} hat={hat} />
          </View>
          <View style={styles.hatTexts}>
            <Text style={[styles.hatTitle, { color: dayPhase.text }]}>{t('collection.seasonalHat')}</Text>
            <Text style={[styles.hatNow, { color: dayPhase.textMuted }]}>{hatName}</Text>
          </View>
          <Toggle
            value={seasonalHat}
            onValueChange={toggleSeasonalHat}
            accessibilityLabel={`${t('collection.seasonalHat')}, ${hatName}`}
            onColor={palette.straw}
            offColor={dayPhase.surfaceEdge}
            thumbColor={palette.wool}
          />
        </View>

        <Section title={t('collection.sheep')} width={contentWidth}>
          {SHEEP_SKINS.map((skin) => (
            <SkinTile
              key={skin.id}
              kind="sheep"
              id={skin.id}
              unlock={skin.unlock}
              width={tileWidth}
              hat={hat}
              selected={skin.id === shown.sheep}
              ready={ready}
              stats={stats}
              onSelect={() => setSheepSkin(skin.id)}
            />
          ))}
        </Section>

        <Section title={t('collection.wolves')} width={contentWidth}>
          {WOLF_SKINS.map((skin) => (
            <SkinTile
              key={skin.id}
              kind="wolf"
              id={skin.id}
              unlock={skin.unlock}
              width={tileWidth}
              hat={hat}
              selected={skin.id === shown.wolf}
              ready={ready}
              stats={stats}
              onSelect={() => setWolfSkin(skin.id)}
            />
          ))}
        </Section>
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({ title, width, children }: { title: string; width: number; children: ReactNode }) {
  const dayPhase = useDayPhase();
  return (
    <View style={[styles.section, { width }]}>
      <Text style={[styles.sectionTitle, { color: dayPhase.text }]} accessibilityRole="header">
        {title}
      </Text>
      <View style={styles.tiles}>{children}</View>
    </View>
  );
}

/** Koşulun kısa yazısı: 100 yıldız, Bir altın rozet, Serbest oyunda 30. seviye */
function unlockText(t: T, unlock: Unlock): string {
  switch (unlock.kind) {
    case 'start':
      return '';
    case 'stars':
      return t('collection.unlock.stars', { count: unlock.count });
    case 'goldBadge':
      return t('collection.unlock.goldBadge');
    case 'badges':
      return t('collection.unlock.badges', { count: unlock.count });
    case 'freePlay':
      return t('collection.unlock.freePlay', { count: unlock.count });
    case 'freePlayLevel':
      return t('collection.unlock.freePlayLevel', { level: unlock.level });
  }
}

interface SkinTileProps {
  kind: PieceKind;
  id: SheepSkinId | WolfSkinId;
  unlock: Unlock;
  width: number;
  hat: Season | null;
  selected: boolean;
  ready: boolean;
  stats: UnlockStats;
  onSelect: () => void;
}

function SkinTile({ kind, id, unlock, width, hat, selected, ready, stats, onSelect }: SkinTileProps) {
  const t = useTranslation();
  const dayPhase = useDayPhase();
  const name = t(`collection.skins.${id}`);
  // Kayıtlar yüklenmeden yalnızca baştan açık olan seçilebilir
  const open = unlock.kind === 'start' || (ready && isUnlocked(unlock, stats));
  const locked = ready && !open;
  const progress = unlockProgress(unlock, stats);

  const status = selected ? t('collection.selected') : locked ? unlockText(t, unlock) : BLANK;
  const progressText = locked ? t('collection.progress', { current: Math.min(progress.current, progress.target), target: progress.target }) : BLANK;
  // Telefonda seçili olduğu durumdan okunur, etikette de olsa iki kez söylenirdi. Web
  // butonlarda seçili durumunu yazmıyor; orada etikette kalır.
  const label = [
    name,
    selected ? (Platform.OS === 'web' ? t('collection.selected') : null) : open ? t('collection.open') : ready ? t('collection.locked') : null,
    locked ? unlockText(t, unlock) : null,
    locked ? progressText : null,
  ]
    .filter(Boolean)
    .join(', ');

  const face = selected ? palette.straw : dayPhase.surface;
  const edge = selected ? palette.strawEdge : dayPhase.surfaceEdge;
  const text = selected ? palette.ink : dayPhase.text;
  const muted = selected ? palette.ink : dayPhase.textMuted;

  return (
    <Pressable
      // Seçili karo devre dışı yapılmaz, ekran okuyucu onu soluk diye okurdu; dokunuş bir şey yapmaz
      onPress={selected ? undefined : onSelect}
      disabled={!open}
      style={{ width }}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled: !open }}
    >
      {({ pressed }) => (
        <View style={[styles.tile, { backgroundColor: face, borderBottomColor: edge }, pressed && styles.tilePressed]}>
          <View>
            <View
              style={[
                styles.patch,
                { backgroundColor: dayPhase.felt, borderBottomColor: dayPhase.feltEdge },
                locked && styles.lockedPatch,
              ]}
            >
              <Piece kind={kind} size={44} skin={id} hat={hat} />
            </View>
            {/* Kilit soluk yamanın dışında: soluklaşmasın */}
            {locked ? (
              <View style={[styles.lockBadge, { backgroundColor: dayPhase.surfaceEdge }]}>
                <Icon name="lock" size={13} color={palette.wool} />
              </View>
            ) : null}
          </View>
          <Text style={[styles.tileName, { color: text }]} numberOfLines={2}>
            {name}
          </Text>
          <Text style={[styles.tileLine, { color: muted }]} numberOfLines={2}>
            {status}
          </Text>
          <Text style={[styles.tileLine, styles.progress, { color: muted }]} numberOfLines={1}>
            {progressText}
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
    alignItems: 'center',
    paddingHorizontal: PADDING,
    paddingTop: 8,
    paddingBottom: 32,
    gap: 18,
  },
  hatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingLeft: 10,
    paddingRight: 14,
    borderRadius: radius.button,
  },
  hatTexts: {
    flex: 1,
  },
  hatTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.body,
  },
  hatNow: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.small,
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    paddingHorizontal: 4,
    fontFamily: fonts.extrabold,
    fontSize: fontSize.heading,
  },
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GAP,
  },
  // Satırdaki karolar en uzununun boyunda: koşul yazısı iki satır olan karo öne çıkmasın
  tile: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingTop: 10,
    paddingBottom: 8,
    borderRadius: radius.tile,
    borderBottomWidth: 4,
  },
  tilePressed: {
    borderBottomWidth: 1,
    marginTop: 3,
  },
  // Taşın durduğu küçük keçe yama, menüdeki gibi
  patch: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderBottomWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockedPatch: {
    opacity: 0.45,
  },
  lockBadge: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileName: {
    alignSelf: 'stretch',
    marginTop: 6,
    textAlign: 'center',
    fontFamily: fonts.bold,
    fontSize: fontSize.caption + 1,
  },
  tileLine: {
    alignSelf: 'stretch',
    textAlign: 'center',
    fontFamily: fonts.semibold,
    fontSize: fontSize.caption,
  },
  progress: {
    fontVariant: ['tabular-nums'],
  },
});
