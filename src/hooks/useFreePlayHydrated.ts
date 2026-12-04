/**
 * Serbest oyun kaydı telefondan (AsyncStorage) yüklendi mi?
 *
 * Yükleme bitmeden yarım bulmacanın tohumu bilinmez; ekran beklemezse yeni bir bulmaca
 * üretip yarım kalanı kaybettirirdi.
 */
import { useSyncExternalStore } from 'react';
import { useFreePlayStore } from '../store/useFreePlayStore';

export function useFreePlayHydrated(): boolean {
  return useSyncExternalStore(
    (onChange) => useFreePlayStore.persist.onFinishHydration(onChange),
    () => useFreePlayStore.persist.hasHydrated(),
  );
}
