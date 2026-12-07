/**
 * Ana menü
 *
 * Gökyüzü gün dilimine göre değişir; altta mera tepeleri.
 * Başlığın iki yanında koyun ve kurt taşı durur.
 * Düğmelerin üstünde günün bulmacası kartı (takvim yaprağı ve seri), altında mera kartı
 * (meranın küçük görüntüsü ve yün bakiyesi).
 * "Devam et" en son oynanan zorlukta bitirilmemiş ilk seviyeyi açar.
 * Altında Seviyeler ve Serbest oyun, en altta İstatistikler ve Koleksiyon yan yana.
 * Ayarlar sağ üst köşede dişli simgesi: menü küçük telefonlarda da bir ekrana sığsın.
 */
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Redirect, useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { useDayPhase } from '../../src/hooks/useDayPhase';
import { useTranslation } from '../../src/i18n';
import { useUserStore } from '../../src/store/useUserStore';
import { useSettingsStore } from '../../src/store/useSettingsStore';
import { useSettingsHydrated } from '../../src/hooks/useSettingsHydrated';
import { useDailyHydrated } from '../../src/hooks/useDailyHydrated';
import { useFreePlayHydrated } from '../../src/hooks/useFreePlayHydrated';
import { useFreePlayStore } from '../../src/store/useFreePlayStore';
import { useToday } from '../../src/hooks/useToday';
import { useDailyStore } from '../../src/store/useDailyStore';
import { dailyDifficulty, parseDayKey } from '../../src/engine/daily';
import { currentStreak } from '../../src/engine/dailyResults';
import { getLevelById, nextLevelToPlay } from '../../src/constants/levels';
import { getTitleForPoints, titleName } from '../../src/constants/titles';
import { Piece } from '../../src/components/pieces/Piece';
import { DailyCard } from '../../src/components/daily/DailyCard';
import { MeadowCard } from '../../src/components/meadow/MeadowCard';
import { Button } from '../../src/components/ui/Button';
import { IconButton } from '../../src/components/ui/IconButton';
import { fontSize, fonts } from '../../src/theme';

export default function MainMenu() {
  const router = useRouter();
  const dayPhase = useDayPhase();
  const t = useTranslation();
  const totalPoints = useUserStore((s) => s.totalPoints);
  const availableHints = useUserStore((s) => s.availableHints);
  const completedLevels = useUserStore((s) => s.completedLevels);
  const lastLevelId = useUserStore((s) => s.lastLevelId);
  const language = useSettingsStore((s) => s.language);
  const tutorialCompleted = useSettingsStore((s) => s.tutorialCompleted);
  const settingsReady = useSettingsHydrated();
  const today = useToday();
  const dailyResults = useDailyStore((s) => s.results);
  const freePlayLevel = useFreePlayStore((s) => s.nextLevel);
  const freePlayReady = useFreePlayHydrated();
  // Sonuçlar yüklenmeden seri ve "çözüldü" gösterilmez (bir an 0 görünüp değişmesin)
  const dailyReady = useDailyHydrated();
  const insets = useSafeAreaInsets();

  const title = getTitleForPoints(totalPoints);
  const nextId = nextLevelToPlay(completedLevels, lastLevelId);
  const nextLevel = getLevelById(nextId);
  const started = lastLevelId !== null || Object.keys(completedLevels).length > 0;
  // "Koyun & Kurt" iki satıra bölünür, iki yanında taşlar
  const [nameTop, nameBottom] = t('app.name').split(' & ');

  // İlk açılışta önce eğitim
  if (settingsReady && !tutorialCompleted) return <Redirect href="/tutorial" />;

  return (
    <View style={[styles.screen, { backgroundColor: dayPhase.sky }]}>
      <Hills far={dayPhase.hillFar} near={dayPhase.hillNear} />

      <View style={[styles.corner, { top: insets.top + 6, right: insets.right + 10 }]}>
        <IconButton
          name="gear"
          color={dayPhase.text}
          onPress={() => router.push('/settings')}
          accessibilityLabel={t('menu.settings')}
        />
      </View>

      <SafeAreaView style={styles.content}>
        <Text style={[styles.greeting, { color: dayPhase.textMuted }]}>
          {t(`greetings.${dayPhase.phase}`)}
        </Text>

        <View
          style={styles.lockup}
          accessible
          accessibilityRole="header"
          accessibilityLabel={t('app.name')}
        >
          <View
            style={[
              styles.patch,
              { backgroundColor: dayPhase.felt, borderBottomColor: dayPhase.feltEdge },
            ]}
          >
            <Piece kind="sheep" size={46} />
          </View>
          {/* İki satır ayrı yazılır: tek Text'te sıkı lineHeight, iOS'ta üst satırın tepesini kesiyordu */}
          <View accessible accessibilityLabel={`${nameTop} ${nameBottom}`}>
            <Text style={[styles.name, { color: dayPhase.text }]}>{nameTop}</Text>
            <Text style={[styles.name, styles.nameBottom, { color: dayPhase.text }]}>{nameBottom}</Text>
          </View>
          <View
            style={[
              styles.patch,
              { backgroundColor: dayPhase.felt, borderBottomColor: dayPhase.feltEdge },
            ]}
          >
            <Piece kind="wolf" size={46} />
          </View>
        </View>

        <Text style={[styles.stats, { color: dayPhase.textMuted }]}>
          {titleName(title, language)}, {t('menu.points', { count: totalPoints })},{' '}
          {t('hints.available', { count: availableHints })}
        </Text>

        <View style={styles.buttons}>
          <DailyCard
            date={today}
            difficulty={dailyDifficulty(parseDayKey(today) ?? 0)}
            solved={dailyReady ? dailyResults[today] : undefined}
            streak={dailyReady ? currentStreak(dailyResults, today) : 0}
            onPress={() => router.push('/(game)/daily')}
          />
          <MeadowCard onPress={() => router.push('/(game)/meadow')} />
          <Button
            title={started ? t('menu.continueLevel') : t('menu.play')}
            subtitle={
              nextLevel
                ? t('game.level', {
                    difficulty: t(`difficulty.${nextLevel.difficulty}`),
                    number: nextLevel.number,
                  })
                : undefined
            }
            onPress={() => router.push(`/(game)/level/${nextId}`)}
          />
          {/* İkişer düğme yan yana: menü küçük telefonlarda da sığsın */}
          <View style={styles.pair}>
            <Button
              title={t('menu.levels')}
              variant="secondary"
              onPress={() => router.push('/(game)/levels')}
              style={styles.half}
            />
            <Button
              title={t('menu.freePlay')}
              subtitle={freePlayReady ? t('freePlay.level', { n: freePlayLevel }) : undefined}
              variant="secondary"
              onPress={() => router.push('/(game)/free-play')}
              style={styles.half}
            />
          </View>
          <View style={styles.pair}>
            <Button
              title={t('menu.stats')}
              variant="secondary"
              onPress={() => router.push('/(game)/stats')}
              style={styles.half}
            />
            <Button
              title={t('menu.collection')}
              variant="secondary"
              onPress={() => router.push('/(game)/collection')}
              style={styles.half}
            />
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

/** Ekranın altındaki iki katlı mera tepesi */
function Hills({ far, near }: { far: string; near: string }) {
  return (
    <Svg style={styles.hills} viewBox="0 0 360 150" preserveAspectRatio="none" pointerEvents="none">
      <Path d="M0 90 Q90 40 190 80 T360 60 V150 H0 Z" fill={far} />
      <Path d="M0 120 Q120 80 230 112 T360 104 V150 H0 Z" fill={near} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  hills: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: 170,
  },
  // Ayarlar dişlisi: ortalanmış içeriğin üstünde, köşede
  corner: {
    position: 'absolute',
    zIndex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingBottom: 60,
  },
  greeting: {
    textAlign: 'center',
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
  },
  lockup: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginTop: 10,
    marginBottom: 8,
  },
  // Taşların durduğu küçük keçe yama
  patch: {
    width: 62,
    height: 62,
    borderRadius: 31,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    fontFamily: fonts.extrabold,
    fontSize: fontSize.display,
    letterSpacing: -0.5,
  },
  // Baloo 2'nin doğal satır yüksekliği yazı boyutunun ~1.6 katı; alt satır yukarı çekilerek
  // eski sıkı görünüm (satır aralığı ~1.02) korunur
  nameBottom: {
    marginTop: -fontSize.display * 0.58,
  },
  stats: {
    textAlign: 'center',
    fontFamily: fonts.semibold,
    fontSize: fontSize.small,
    marginBottom: 20,
  },
  buttons: {
    gap: 10,
  },
  pair: {
    flexDirection: 'row',
    gap: 10,
  },
  half: {
    flex: 1,
  },
});
