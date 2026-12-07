/**
 * Günün bulmacası tamamlama penceresi
 *
 * Sonuç kartında (ResultModal) tarih, yıldızlar, süre, seri ve kazanılan yün. Altında tek not: seri en
 * uzun seriyi geçtiyse "En uzun serin!", geçmediyse en uzun seri, ikisi de değilse
 * "Yeni bulmaca yarın". Ayın rozet kademesi bugün dolduysa rozet de gösterilir.
 * Düğmeler: Sonucu paylaş, Game Center varsa Sıralama, Menüye dön.
 */
import { memo } from 'react';
import { useRouter } from 'expo-router';
import { useTranslation } from '../../i18n';
import { useLeaderboard } from '../../hooks/useLeaderboard';
import { useDailyStore } from '../../store/useDailyStore';
import {
  addDailyResult,
  currentStreak,
  isNewLongestStreak,
  longestStreak,
} from '../../engine/dailyResults';
import { newBadgeTier } from '../../utils/badges';
import { DAILY_WOOL } from '../../utils/wool';
import { formatDayKey, formatDays } from '../../utils/dailyText';
import { formatTime } from '../../utils/scoring';
import { dailyShareHref } from '../../utils/shareText';
import { BadgeAward } from '../badges/BadgeAward';
import { Button } from '../ui/Button';
import { ResultLink, ResultModal } from './ResultModal';
import type { GameLevel, LevelResult } from '../../types/game';

interface DailyCompleteModalProps {
  visible: boolean;
  /** Günün bulmacası (dailyDate dolu) */
  level: GameLevel;
  result: LevelResult;
  onClose: () => void;
}

function DailyCompleteModalComponent({ visible, level, result, onClose }: DailyCompleteModalProps) {
  const router = useRouter();
  const t = useTranslation();
  const date = level.dailyDate ?? '';
  const saved = useDailyStore((s) => s.results);
  const leaderboard = useLeaderboard();
  // Sonuç kayda bir sonraki çizimde geçiyor; seri burada şimdiden bugünle hesaplanır
  const results = addDailyResult(saved, date, result);
  const streak = currentStreak(results, date);
  const longest = longestStreak(results);
  const tier = newBadgeTier(results, date);

  const badge = isNewLongestStreak(results, date)
    ? { text: t('daily.newLongest'), highlight: true }
    : longest > streak
      ? { text: t('daily.longest', { count: longest }), highlight: false }
      : { text: t('daily.comeBack'), highlight: false };

  const goShare = () => {
    onClose();
    router.push(
      dailyShareHref({ dateKey: date, time: result.time, hintsUsed: result.hintsUsed, streak }, result.stars),
    );
  };

  const goLeaderboard = () => {
    onClose();
    router.push('/(game)/leaderboard?tab=daily');
  };

  const goMenu = () => {
    onClose();
    router.dismissTo('/(game)');
  };

  return (
    <ResultModal
      visible={visible}
      title={t('daily.complete')}
      subtitle={t('daily.subtitle', {
        date: formatDayKey(date, t),
        difficulty: t(`difficulty.${level.difficulty}`),
      })}
      stars={result.stars}
      facts={[
        { value: formatTime(result.time), label: t('game.time') },
        { value: formatDays(streak, t), label: t('daily.streak') },
        // Günün bulmacası günde bir kez çözülür; pencere her açıldığında yün yeni kazanılmıştır
        { value: `+${DAILY_WOOL}`, label: t('meadow.wool') },
      ]}
      badge={badge}
      award={tier ? <BadgeAward month={Number(date.slice(5, 7))} tier={tier} /> : null}
      onClose={onClose}
    >
      <Button title={t('game.shareResult')} onPress={goShare} />
      {leaderboard.available ? (
        <ResultLink
          title={t('leaderboard.open')}
          accessibilityLabel={t('leaderboard.daily')}
          onPress={goLeaderboard}
        />
      ) : null}
      <ResultLink title={t('game.backToMenu')} onPress={goMenu} />
    </ResultModal>
  );
}

export const DailyCompleteModal = memo(DailyCompleteModalComponent);
