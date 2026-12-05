/**
 * Girişten sonra kayıtlı skorları Game Center'a gönderir (karar kaydı 006)
 *
 * Oyuncu Sıralama'ya ilk kez bastığında daha önce kazandığı yıldızlar ve bugün çözdüğü
 * bulmacanın süresi henüz gönderilmemiştir; sonraki açılışlardaki sessiz girişten önce
 * çözülenler de öyle. Her girişten sonra bunlar bir kez gönderilir. Game Center her
 * dönemde yalnızca en iyi skoru tutar; aynı skorun yeniden gitmesi bir şey değiştirmez.
 */
import { dayKey } from '../engine/daily';
import { useDailyStore } from '../store/useDailyStore';
import { useUserStore } from '../store/useUserStore';
import { storedScores } from '../utils/leaderboardDay';
import { gameCenter } from './gameCenter';

export async function submitStoredScores(): Promise<void> {
  const today = dayKey(new Date());
  const { stars, daily } = storedScores(
    useUserStore.getState().completedLevels,
    useDailyStore.getState().results,
    today,
  );
  await gameCenter.submitTotalStars(stars);
  if (daily) await gameCenter.submitDailyTime(today, daily);
}
