/**
 * Yün bakiyesi ve alınan parçalar
 *
 * Kazanılan yün seviye, günün bulmacası ve serbest oyun kayıtlarından hesaplanır; dört kayıt
 * da telefondan yüklenmeden `ready` false döner. Yüklenmemiş kayıtla hesaplanan bakiye eksik
 * olurdu; mera ekranı satın almayı ve menü bakiyeyi buna göre bekletir.
 */
import { useSyncExternalStore } from 'react';
import { useDailyStore } from '../store/useDailyStore';
import { useFreePlayStore } from '../store/useFreePlayStore';
import { useMeadowStore } from '../store/useMeadowStore';
import { useUserStore } from '../store/useUserStore';
import { earnedWool, woolBalance } from '../utils/wool';

interface PersistApi {
  onFinishHydration: (listener: () => void) => () => void;
  hasHydrated: () => boolean;
}

function useHydrated(api: PersistApi): boolean {
  return useSyncExternalStore(
    (onChange) => api.onFinishHydration(onChange),
    () => api.hasHydrated(),
  );
}

export function useWool() {
  const userReady = useHydrated(useUserStore.persist);
  const dailyReady = useHydrated(useDailyStore.persist);
  const freePlayReady = useHydrated(useFreePlayStore.persist);
  const meadowReady = useHydrated(useMeadowStore.persist);

  const completedLevels = useUserStore((s) => s.completedLevels);
  const daily = useDailyStore((s) => s.results);
  const freePlay = useFreePlayStore((s) => s.records);
  const owned = useMeadowStore((s) => s.owned);

  const earned = earnedWool({ completedLevels }, daily, freePlay);
  return {
    ready: userReady && dailyReady && freePlayReady && meadowReady,
    earned,
    balance: woolBalance(earned, owned),
    owned,
  };
}
