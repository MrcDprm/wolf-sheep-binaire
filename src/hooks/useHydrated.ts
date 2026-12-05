/**
 * Bir persist store'un telefondan yüklenip yüklenmediği
 */
import { useSyncExternalStore } from 'react';

interface PersistApi {
  onFinishHydration: (listener: () => void) => () => void;
  hasHydrated: () => boolean;
}

export function useHydrated(api: PersistApi): boolean {
  return useSyncExternalStore(
    (onChange) => api.onFinishHydration(onChange),
    () => api.hasHydrated(),
  );
}
