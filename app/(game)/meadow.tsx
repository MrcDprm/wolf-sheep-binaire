/**
 * Mera: yünle parça alınan ekran (karar kaydı 004)
 *
 * Üstte mera sahnesi, altında o anki aşamanın parçaları. Bir parça seçilince sahnede yerinde
 * soluk görünür; Al düğmesiyle alınır, yukarıdan düşer ve yere değince toz kalkar.
 * Seçim yoksa aşamanın alınmamış ilk parçası seçili sayılır. Al düğmesi altta sabit durur.
 * Dört kayıt da yüklenmeden bakiye eksik hesaplanır; o zamana kadar bakiye yazılmaz,
 * önizleme görünmez ve hiçbir şey alınamaz.
 * Alımdan sonra düğme kısa bir süre dokunuşu yok sayar: seçim sıradaki parçaya geçtiği için
 * hızlı bir çift dokunuş oyuncunun seçmediği ikinci parçayı alırdı.
 */
import { useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Svg from 'react-native-svg';
import { useDayPhase } from '../../src/hooks/useDayPhase';
import { useHaptics } from '../../src/hooks/useHaptics';
import { useWool } from '../../src/hooks/useWool';
import { useTranslation } from '../../src/i18n';
import { useMeadowStore } from '../../src/store/useMeadowStore';
import { checkBuy, currentStage, itemsOfStage } from '../../src/utils/meadow';
import { MEADOW_ITEMS, type MeadowItem } from '../../src/constants/meadow';
import { MeadowScene } from '../../src/components/meadow/MeadowScene';
import { MEADOW_DRAWINGS, drawingBox } from '../../src/components/meadow/drawings';
import { YarnIcon } from '../../src/components/meadow/YarnIcon';
import { Button } from '../../src/components/ui/Button';
import { Icon } from '../../src/components/ui/Icon';
import { IconButton } from '../../src/components/ui/IconButton';
import { fontSize, fonts, palette, radius } from '../../src/theme';

/** Boş satırın yerini tutar; yalnızca boşluk olan yazı web'de yükseklik almıyor */
const BLANK = '\u00A0';
const PADDING = 16;
const GAP = 10;
/** Alımdan sonra Al düğmesinin dokunuşu yok saydığı süre (ms): düşme animasyonu kadar */
const BUY_LOCK_MS = 600;

export default function MeadowScreen() {
  const router = useRouter();
  const t = useTranslation();
  const dayPhase = useDayPhase();
  const { trigger: haptics } = useHaptics();
  const { width: windowWidth } = useWindowDimensions();
  const sceneWidth = Math.min(windowWidth - PADDING * 2, 440);
  const { ready, balance, owned } = useWool();
  const buy = useMeadowStore((s) => s.buy);

  const [selected, setSelected] = useState<string | null>(null);
  const [dropped, setDropped] = useState<string | null>(null);
  /** Son alınan parçanın duyurusu; oyuncu başka karoya dokununca yerini yün uyarısına bırakır */
  const [notice, setNotice] = useState<string | null>(null);
  const buyLocked = useRef(false);

  const stage = currentStage(owned);
  const items = stage ? itemsOfStage(stage) : [];
  const firstFree = items.find((item) => !owned.includes(item.id))?.id ?? null;
  const active = selected !== null && items.some((item) => item.id === selected) && !owned.includes(selected) ? selected : firstFree;
  const activeItem = items.find((item) => item.id === active);
  const check = activeItem ? checkBuy(activeItem.id, owned, balance) : null;
  const canBuy = ready && check === 'ok';

  const ownedNames = MEADOW_ITEMS.filter((item) => owned.includes(item.id)).map((item) => itemName(t, item.id));
  const sceneLabel = ownedNames.length > 0 ? `${t('meadow.title')}: ${ownedNames.join(', ')}` : t('meadow.empty');

  const onBuy = () => {
    if (!activeItem || !canBuy) return;
    if (buyLocked.current) return;
    if (!buy(activeItem.id, balance)) return;
    // Kilit yalnızca bir işaret; ekran kapanmış olsa da zamanlayıcı yalnızca onu geri açar
    buyLocked.current = true;
    setTimeout(() => {
      buyLocked.current = false;
    }, BUY_LOCK_MS);
    const message = t('meadow.bought', { name: itemName(t, activeItem.id) });
    setDropped(activeItem.id);
    setSelected(null);
    setNotice(message);
    void haptics('success');
    // Android ve web alttaki canlı bölgeyi okur; iOS'ta canlı bölge olmadığı için ayrıca duyurulur
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(message);
  };

  const onSelect = (id: string) => {
    setSelected(id);
    setNotice(null);
  };

  const note = notice ?? (ready && activeItem && check === 'notEnough' ? t('meadow.need', { count: activeItem.price - balance }) : null);

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: dayPhase.sky }]}>
      <View style={styles.header}>
        <IconButton name="back" color={dayPhase.text} onPress={() => router.back()} accessibilityLabel={t('game.back')} />
        <Text style={[styles.title, { color: dayPhase.text }]} accessibilityRole="header">
          {t('meadow.title')}
        </Text>
        <View
          style={[styles.chip, { backgroundColor: dayPhase.surface }]}
          accessible
          accessibilityLabel={ready ? t('meadow.balanceLabel', { count: balance }) : t('meadow.wool')}
        >
          <YarnIcon size={20} />
          <Text style={[styles.chipText, { color: dayPhase.text }]}>{ready ? balance : BLANK}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <MeadowScene
          width={sceneWidth}
          owned={owned}
          preview={ready && (check === 'ok' || check === 'notEnough') ? active : null}
          dropped={dropped}
          style={styles.scene}
          accessibilityLabel={sceneLabel}
        />

        {stage ? (
          <View style={[styles.shop, { width: sceneWidth }]}>
            <Text style={[styles.stage, { color: dayPhase.text }]}>{t('meadow.stage', { stage })}</Text>
            <View style={styles.tiles}>
              {items.map((item) => (
                <ItemTile
                  key={item.id}
                  item={item}
                  width={Math.floor((sceneWidth - GAP * 2) / 3)}
                  owned={owned.includes(item.id)}
                  selected={item.id === active}
                  onPress={() => onSelect(item.id)}
                />
              ))}
            </View>
          </View>
        ) : (
          <Text style={[styles.complete, { color: dayPhase.text, width: sceneWidth }]}>{t('meadow.complete')}</Text>
        )}

        <Text style={[styles.how, { color: dayPhase.textMuted, width: sceneWidth }]}>{t('meadow.how')}</Text>
      </ScrollView>

      {/* Al düğmesi ekranın altında sabit: aşamada çok parça olunca da görünür kalır */}
      {activeItem ? (
        <View style={[styles.footer, { width: sceneWidth }]}>
          <Button
            title={t('meadow.buy', { price: activeItem.price })}
            accessibilityLabel={t('meadow.buyLabel', { name: itemName(t, activeItem.id), price: activeItem.price })}
            onPress={onBuy}
            disabled={!canBuy}
          />
          <Text style={[styles.note, { color: dayPhase.textMuted }]} accessibilityLiveRegion="polite">
            {note ?? BLANK}
          </Text>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

type T = ReturnType<typeof useTranslation>;

function itemName(t: T, id: string): string {
  return t(`meadow.items.${id}`);
}

/** Karodaki küçük çizim: dere ve köprünün yalnızca köprüsü görünür */
const ICON_VIEWBOX: Record<string, string> = {
  'stream-bridge': '138 0 84 40',
};

interface ItemTileProps {
  item: MeadowItem;
  width: number;
  owned: boolean;
  selected: boolean;
  onPress: () => void;
}

function ItemTile({ item, width, owned, selected, onPress }: ItemTileProps) {
  const t = useTranslation();
  const dayPhase = useDayPhase();
  const Drawing = MEADOW_DRAWINGS[item.id];
  const box = drawingBox(item.id, item.w, item.h);
  const name = itemName(t, item.id);

  const face = selected ? palette.straw : dayPhase.surface;
  const edge = selected ? palette.strawEdge : dayPhase.surfaceEdge;
  const text = selected ? palette.ink : dayPhase.text;
  const muted = selected ? palette.ink : dayPhase.textMuted;
  const label = owned ? `${name}, ${t('meadow.owned')}` : t('meadow.tileLabel', { name, price: item.price });

  return (
    <Pressable
      onPress={onPress}
      disabled={owned}
      style={{ width }}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled: owned }}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.tile,
            { backgroundColor: face, borderBottomColor: edge },
            owned && styles.tileOwned,
            pressed && styles.tilePressed,
          ]}
        >
          <View style={styles.tileIcon}>
            {Drawing ? (
              <Svg width={52} height={34} viewBox={ICON_VIEWBOX[item.id] ?? `0 0 ${box.w} ${box.h}`}>
                <Drawing />
              </Svg>
            ) : null}
          </View>
          <Text style={[styles.tileName, { color: text }]} numberOfLines={2}>
            {name}
          </Text>
          <View style={styles.price}>
            {owned ? (
              <Icon name="check" size={15} color={muted} />
            ) : (
              <>
                <YarnIcon size={14} />
                <Text style={[styles.priceText, { color: muted }]}>{item.price}</Text>
              </>
            )}
          </View>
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
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minWidth: 64,
    height: 34,
    paddingHorizontal: 10,
    borderRadius: 17,
  },
  chipText: {
    fontFamily: fonts.extrabold,
    fontSize: fontSize.body,
    fontVariant: ['tabular-nums'],
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: PADDING,
    paddingTop: 8,
    paddingBottom: 28,
    gap: 12,
  },
  scene: {
    borderRadius: radius.board,
  },
  shop: {
    gap: 10,
  },
  stage: {
    paddingHorizontal: 4,
    fontFamily: fonts.extrabold,
    fontSize: fontSize.heading,
  },
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GAP,
  },
  tile: {
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingTop: 6,
    paddingBottom: 4,
    borderRadius: radius.tile,
    borderBottomWidth: 4,
  },
  tileOwned: {
    opacity: 0.55,
  },
  tilePressed: {
    borderBottomWidth: 1,
    marginTop: 3,
  },
  tileIcon: {
    height: 34,
    justifyContent: 'center',
  },
  tileName: {
    alignSelf: 'stretch',
    textAlign: 'center',
    fontFamily: fonts.bold,
    fontSize: fontSize.caption,
  },
  price: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    minHeight: 20,
  },
  priceText: {
    fontFamily: fonts.extrabold,
    fontSize: fontSize.caption,
    fontVariant: ['tabular-nums'],
  },
  footer: {
    alignSelf: 'center',
    gap: 4,
    paddingTop: 8,
  },
  note: {
    textAlign: 'center',
    fontFamily: fonts.semibold,
    fontSize: fontSize.small,
  },
  complete: {
    textAlign: 'center',
    fontFamily: fonts.bold,
    fontSize: fontSize.body,
  },
  how: {
    textAlign: 'center',
    fontFamily: fonts.semibold,
    fontSize: fontSize.caption,
  },
});
