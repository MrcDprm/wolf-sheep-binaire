/**
 * Girişten sonra kayıtlı skorları Game Center'a gönderir (karar kaydı 006 ve 010)
 *
 * Oyuncu Game Center'a ilk kez girdiğinde daha önce geçtiği serbest oyun seviyeleri ve bugün
 * çözdüğü bulmacanın süresi henüz gönderilmemiştir; sonraki açılışlardaki sessiz girişten önce
 * çözülenler de öyle. Her girişten sonra bunlar bir kez gönderilir. Game Center her
 * dönemde yalnızca en iyi skoru tutar; aynı skorun yeniden gitmesi bir şey değiştirmez.
 */
import { dayKey } from '../engine/daily';
import { useDailyStore } from '../store/useDailyStore';
import { useFreePlayStore } from '../store/useFreePlayStore';
import { storedScores } from '../utils/leaderboardDay';
import { gameCenter } from './gameCenter';

export async function submitStoredScores(): Promise<void> {
  const today = dayKey(new Date());
  const { freePlayLevel, daily } = storedScores(
    useFreePlayStore.getState().nextLevel,
    useDailyStore.getState().results,
    today,
  );
  if (freePlayLevel > 0) await gameCenter.submitFreePlayLevel(freePlayLevel);
  if (daily) await gameCenter.submitDailyTime(today, daily);
}
