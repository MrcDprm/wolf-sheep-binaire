/**
 * Sıralama ekranı (karar kaydı 010)
 *
 * Üstte iki sekme: Günün bulmacası ve Serbest oyun. Her sekmede bütün oyuncular arasından ilk
 * 25 satır: sıra, takma adın ilk harfi, takma ad, skor. Oyuncunun kendi satırı vurgulanır; ilk
 * satırlarda yoksa listenin altında ayrıca, kendi sırasıyla görünür. Oyuncu sayısı listenin
 * hemen üstünde yazar. Altta Game Center'da aç düğmesi: arkadaş sıralaması ve geçmiş dönemler orada.
 *
 * Durumlar: yükleniyor, giriş sürerken de; girilmemiş, Game Center'a gir düğmesiyle; yüklenemedi,
 * Tekrar dene ile; sıralamada henüz kimse yok. Takma adlar dışarıdan gelir; yalnızca düz metin olarak gösterilir.
 *
 * Game Center yalnızca iOS'ta. Bu ekrana giden düğmeler başka yerde gösterilmez; bağlantıyla
 * açılırsa giriş durumunda kalır, giriş düğmesi bir şey yapmaz.
 */
import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useDayPhase } from '../../src/hooks/useDayPhase';
import { useLeaderboard } from '../../src/hooks/useLeaderboard';
import { useLeaderboardEntries } from '../../src/hooks/useLeaderboardEntries';
import { useTranslation } from '../../src/i18n';
import {
  formatLeaderboardScore,
  localRowBelow,
  nameInitial,
  type LeaderboardEntry,
  type LeaderboardKind,
} from '../../src/utils/leaderboardPage';
import { Button } from '../../src/components/ui/Button';
import { IconButton } from '../../src/components/ui/IconButton';
import { cardColors, fontSize, fonts, palette, radius } from '../../src/theme';

const TABS: LeaderboardKind[] = ['daily', 'freePlay'];
const TAB_LABEL: Record<LeaderboardKind, string> = {
  daily: 'leaderboard.tabDaily',
  freePlay: 'leaderboard.tabFreePlay',
};

/** Bağlantıdaki sekme; tanınmayan değerde Günün bulmacası */
function tabFrom(param: string | string[] | undefined): LeaderboardKind {
  return param === 'freePlay' ? 'freePlay' : 'daily';
}

export default function LeaderboardScreen() {
  const router = useRouter();
  const t = useTranslation();
  const dayPhase = useDayPhase();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<LeaderboardKind>(() => tabFrom(params.tab));
  const { state, reload, reloadAll } = useLeaderboardEntries(tab);
  const leaderboard = useLeaderboard();
  // Giriş sürerken: Game Center penceresi kapandıktan sonra skorlar gönderilirken düğme ölü görünmesin
  const [signingIn, setSigningIn] = useState(false);

  // Giriş olursa iki sekme de yeniden yüklenir; hangi sekmenin açık olduğuna bakılmaz
  const signIn = async () => {
    setSigningIn(true);
    try {
      if (await leaderboard.signIn()) reloadAll();
    } finally {
      setSigningIn(false);
    }
  };

  // Game Center'da aç girişi de yapabilir; girilmemiş görünen sekme varsa yeniden yüklenir
  const openGameCenter = async () => {
    const wasSignedOut = state.status === 'signIn';
    if ((await leaderboard.openGameCenter(tab)) && wasSignedOut) reloadAll();
  };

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
          {t('leaderboard.title')}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.tabs} accessibilityRole="tablist">
        {TABS.map((kind) => {
          const active = kind === tab;
          return (
            <Pressable
              key={kind}
              onPress={() => setTab(kind)}
              style={[styles.tab, { backgroundColor: active ? palette.straw : dayPhase.surface }]}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
            >
              <Text style={[styles.tabText, { color: active ? palette.ink : dayPhase.text }]} numberOfLines={1}>
                {t(TAB_LABEL[kind])}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.body}>
        {state.status === 'loading' || signingIn ? (
          <Message text={t('leaderboard.loading')} />
        ) : state.status === 'signIn' ? (
          <Message text={t('leaderboard.signInHint')}>
            <Button title={t('leaderboard.signIn')} onPress={() => void signIn()} />
          </Message>
        ) : state.status === 'loadFailed' ? (
          <Message text={t('leaderboard.loadFailed')}>
            <Button title={t('leaderboard.retry')} onPress={reload} />
          </Message>
        ) : state.page.entries.length === 0 && state.page.local === null ? (
          <Message text={t('leaderboard.empty')} />
        ) : (
          <Rows kind={tab} entries={state.page.entries} below={localRowBelow(state.page)} total={state.page.total} />
        )}
      </View>

      {leaderboard.available ? (
        <View style={styles.footer}>
          <Button
            title={t('leaderboard.openGameCenter')}
            variant="secondary"
            onPress={() => void openGameCenter()}
          />
        </View>
      ) : null}
    </SafeAreaView>
  );
}

/** Ortada açıklama, altında isteğe bağlı düğme */
function Message({ text, children }: { text: string; children?: ReactNode }) {
  const dayPhase = useDayPhase();
  return (
    <View style={styles.message}>
      <Text style={[styles.messageText, { color: dayPhase.textMuted }]} accessibilityLiveRegion="polite">
        {text}
      </Text>
      {children}
    </View>
  );
}

function Rows({
  kind,
  entries,
  below,
  total,
}: {
  kind: LeaderboardKind;
  entries: LeaderboardEntry[];
  below: LeaderboardEntry | null;
  total: number;
}) {
  const t = useTranslation();
  const dayPhase = useDayPhase();
  const card = cardColors(dayPhase.dark);
  return (
    <ScrollView contentContainerStyle={styles.list}>
      <Text style={[styles.players, { color: dayPhase.textMuted }]}>{t(total === 1 ? 'leaderboard.player' : 'leaderboard.players', { count: total })}</Text>
      <View style={[styles.card, { backgroundColor: card.background }]}>
        {entries.map((entry, i) => (
          <Row key={`${entry.rank}-${i}`} kind={kind} entry={entry} />
        ))}
        {below ? (
          <>
            {entries.length > 0 ? (
              <Text style={[styles.gap, { color: card.muted }]} importantForAccessibility="no">
                ···
              </Text>
            ) : null}
            <Row kind={kind} entry={below} />
          </>
        ) : null}
      </View>
    </ScrollView>
  );
}

function Row({ kind, entry }: { kind: LeaderboardKind; entry: LeaderboardEntry }) {
  const t = useTranslation();
  const dayPhase = useDayPhase();
  const card = cardColors(dayPhase.dark);
  const score = formatLeaderboardScore(kind, entry.score, (n) => t('freePlay.level', { n }));
  const you = entry.isLocalPlayer;
  const label = [`${entry.rank}.`, entry.displayName, you ? t('leaderboard.you') : null, score]
    .filter(Boolean)
    .join(', ');

  return (
    <View
      style={[styles.row, you && { backgroundColor: dayPhase.dark ? 'rgba(232,178,58,0.22)' : '#F6E3B4' }]}
      accessible
      accessibilityLabel={label}
    >
      <Text style={[styles.rank, { color: entry.rank <= 3 ? palette.strawEdge : card.muted }]}>{entry.rank}</Text>
      <View style={[styles.initial, { backgroundColor: you ? palette.straw : palette.felt }]}>
        <Text style={[styles.initialText, { color: you ? palette.ink : palette.wool }]}>
          {nameInitial(entry.displayName)}
        </Text>
      </View>
      <View style={styles.nameWrap}>
        <Text style={[styles.name, { color: card.text }]} numberOfLines={1}>
          {entry.displayName}
        </Text>
        {you ? <Text style={[styles.you, { color: card.muted }]}>{t('leaderboard.you')}</Text> : null}
      </View>
      <Text style={[styles.score, { color: card.text }]} numberOfLines={1}>
        {score}
      </Text>
    </View>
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
  tabs: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  tabText: {
    fontFamily: fonts.bold,
    fontSize: fontSize.small,
  },
  body: {
    flex: 1,
  },
  message: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'stretch',
    paddingHorizontal: 32,
    gap: 16,
  },
  messageText: {
    textAlign: 'center',
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
  },
  list: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    gap: 8,
  },
  players: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.caption,
  },
  card: {
    borderRadius: radius.board,
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: radius.cell,
  },
  rank: {
    width: 34,
    textAlign: 'right',
    fontFamily: fonts.extrabold,
    fontSize: fontSize.small,
    fontVariant: ['tabular-nums'],
  },
  initial: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialText: {
    fontFamily: fonts.extrabold,
    fontSize: fontSize.small,
    lineHeight: fontSize.small * 1.3,
  },
  nameWrap: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontFamily: fonts.bold,
    fontSize: fontSize.body,
    lineHeight: fontSize.body * 1.3,
  },
  you: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.caption,
    lineHeight: fontSize.caption * 1.25,
  },
  score: {
    fontFamily: fonts.extrabold,
    fontSize: fontSize.body,
    fontVariant: ['tabular-nums'],
    flexShrink: 0,
  },
  gap: {
    textAlign: 'center',
    fontFamily: fonts.bold,
    fontSize: fontSize.body,
    lineHeight: fontSize.body,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
  },
});
