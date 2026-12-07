/**
 * Serbest oyun kaydı telefondan (AsyncStorage) yüklendi mi?
 *
 * Yükleme bitmeden sıradaki seviye bilinmez; ekran beklemezse 1. seviyeyi açardı, menü de
 * bir an yanlış seviye numarası gösterirdi.
 */
import { useSyncExternalStore } from 'react';
import { useFreePlayStore } from '../store/useFreePlayStore';

export function useFreePlayHydrated(): boolean {
  return useSyncExternalStore(
    (onChange) => useFreePlayStore.persist.onFinishHydration(onChange),
    () => useFreePlayStore.persist.hasHydrated(),
  );
}
