/**
 * Serbest oyun seviye sonu penceresi
 *
 * Sonuç kartında (ResultModal) seviye, tahta, süre ve kazanılan yün; yıldız yok.
 * Altında tek not: süre bu boyut ve zorluktaki en iyi süreden kısaysa "Yeni rekor!", değilse
 * en iyi süre. Bu boyut ve zorlukta ilk geçilen seviyede not yoktur, karşılaştırılacak süre yok.
 * Düğmeler: Sonraki seviye, Game Center varsa Sıralama, Menüye dön. Son seviyede Sonraki seviye yok.
 *
 * Sonuç kayda pencere açılmadan yazılır; bu yüzden karşılaştırma seviye başlarken alınan
 * kayıtla (`before`) yapılır, kayıttaki güncel değerle değil.
 */
import { memo } from 'react';
import { useRouter } from 'expo-router';
import { useLeaderboard } from '../../hooks/useLeaderboard';
import { useTranslation } from '../../i18n';
import type { FreePlayRecord } from '../../engine/freePlayRecords';
import { formatTime } from '../../utils/scoring';
import { FREE_PLAY_WOOL } from '../../utils/wool';
import { Button } from '../ui/Button';
import { ResultLink, ResultModal } from './ResultModal';
import type { BoardSize, LevelResult } from '../../types/game';

interface FreePlayCompleteModalProps {
  visible: boolean;
  /** "Seviye 412 · 8×8 · Zor" */
  subtitle: string;
  size: BoardSize;
  /** Düğmenin altında yazan seviye */
  nextLevel: number;
  result: LevelResult;
  /** Bu boyut ve zorluğun seviye başlarken okunan kaydı; ilk seviyede yok */
  before: FreePlayRecord | undefined;
  /** Sonraki seviyeye geçiş; son seviyede yok, düğme de gösterilmez */
  onNext: (() => void) | undefined;
  onClose: () => void;
}

function FreePlayCompleteModalComponent({
  visible,
  subtitle,
  size,
  nextLevel,
  result,
  before,
  onNext,
  onClose,
}: FreePlayCompleteModalProps) {
  const t = useTranslation();
  const router = useRouter();
  const leaderboard = useLeaderboard();

  const badge =
    before === undefined
      ? undefined
      : result.time < before.bestTime
        ? { text: t('game.newRecord'), highlight: true }
        : { text: t('game.best', { time: formatTime(before.bestTime) }), highlight: false };

  const goLeaderboard = () => {
    onClose();
    router.push('/(game)/leaderboard?tab=freePlay');
  };

  const goMenu = () => {
    onClose();
    router.dismissTo('/(game)');
  };

  return (
    <ResultModal
      visible={visible}
      title={t('freePlay.complete')}
      subtitle={subtitle}
      facts={[
        { value: formatTime(result.time), label: t('game.time') },
        { value: `+${FREE_PLAY_WOOL[size]}`, label: t('meadow.wool') },
      ]}
      badge={badge}
      onClose={onClose}
    >
      {/* Numara alt satırda: Türkçede ek numaraya göre değişirdi, Seviye 413'e, 410'a */}
      {onNext ? (
        <Button title={t('freePlay.next')} subtitle={t('freePlay.level', { n: nextLevel })} onPress={onNext} />
      ) : null}
      {leaderboard.available ? (
        <ResultLink
          title={t('leaderboard.open')}
          accessibilityLabel={t('leaderboard.freePlay')}
          onPress={goLeaderboard}
        />
      ) : null}
      <ResultLink title={t('game.backToMenu')} onPress={goMenu} />
    </ResultModal>
  );
}

export const FreePlayCompleteModal = memo(FreePlayCompleteModalComponent);
