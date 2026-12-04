/**
 * Serbest oyun tamamlama penceresi
 *
 * Sonuç kartında (ResultModal) tahta, süre, bu tahtada çözülen bulmaca sayısı ve kazanılan
 * yün; yıldız yok.
 * Altında tek not: süre en iyi süreden kısaysa "Yeni rekor!", değilse en iyi süre.
 * İlk çözülen bulmacada not yoktur, karşılaştırılacak süre yok.
 * Düğmeler: Sonraki bulmaca, Başka tahta seç.
 *
 * Sonuç kayda pencere açılmadan yazılır; bu yüzden karşılaştırma bulmaca başlarken alınan
 * kayıtla (`before`) yapılır, kayıttaki güncel değerle değil.
 */
import { memo } from 'react';
import { useTranslation } from '../../i18n';
import type { FreePlayRecord } from '../../engine/freePlayRecords';
import { formatTime } from '../../utils/scoring';
import { FREE_PLAY_WOOL } from '../../utils/wool';
import { Button } from '../ui/Button';
import { ResultLink, ResultModal } from './ResultModal';
import type { BoardSize, LevelResult } from '../../types/game';

interface FreePlayCompleteModalProps {
  visible: boolean;
  /** "8×8 · Zor" */
  subtitle: string;
  size: BoardSize;
  result: LevelResult;
  /** Bu tahtanın bulmaca başlarken okunan kaydı; ilk bulmacada yok */
  before: FreePlayRecord | undefined;
  onNext: () => void;
  onChoose: () => void;
  onClose: () => void;
}

function FreePlayCompleteModalComponent({
  visible,
  subtitle,
  size,
  result,
  before,
  onNext,
  onChoose,
  onClose,
}: FreePlayCompleteModalProps) {
  const t = useTranslation();
  const solved = (before?.solved ?? 0) + 1;

  const badge =
    before === undefined
      ? undefined
      : result.time < before.bestTime
        ? { text: t('game.newRecord'), highlight: true }
        : { text: t('game.best', { time: formatTime(before.bestTime) }), highlight: false };

  return (
    <ResultModal
      visible={visible}
      title={t('freePlay.complete')}
      subtitle={subtitle}
      facts={[
        { value: formatTime(result.time), label: t('game.time') },
        { value: String(solved), label: t('freePlay.solvedFact') },
        { value: `+${FREE_PLAY_WOOL[size]}`, label: t('meadow.wool') },
      ]}
      badge={badge}
      onClose={onClose}
    >
      <Button title={t('freePlay.next')} onPress={onNext} />
      <ResultLink title={t('freePlay.choose')} onPress={onChoose} />
    </ResultModal>
  );
}

export const FreePlayCompleteModal = memo(FreePlayCompleteModalComponent);
