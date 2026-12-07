/**
 * Koleksiyonun açılma koşulları için kayıtlardan sayılar
 *
 * Seviye, günün bulmacası ve serbest oyun kayıtları yüklenmeden `ready` false döner:
 * yüklenmemiş kayıtla her görünüm kilitli görünürdü.
 */
import { useDailyStore } from '../store/useDailyStore';
import { useFreePlayStore } from '../store/useFreePlayStore';
import { useUserStore } from '../store/useUserStore';
import { unlockStats } from '../utils/unlocks';
import { useHydrated } from './useHydrated';

export function useUnlockStats() {
  const userReady = useHydrated(useUserStore.persist);
  const dailyReady = useHydrated(useDailyStore.persist);
  const freePlayReady = useHydrated(useFreePlayStore.persist);

  const completedLevels = useUserStore((s) => s.completedLevels);
  const daily = useDailyStore((s) => s.results);
  const freePlay = useFreePlayStore((s) => s.records);
  const freePlayLevel = useFreePlayStore((s) => s.nextLevel);

  return {
    ready: userReady && dailyReady && freePlayReady,
    stats: unlockStats(completedLevels, daily, freePlay, freePlayLevel),
  };
}
