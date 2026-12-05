/**
 * Mera store'unun kurulumu
 *
 * Depolama dışarıdan verilir: uygulama AsyncStorage'ı, testler bellekte duran sahte bir
 * depolamayı verir. Tek alan saklanır: alınan parçaların listesi. Yün bakiyesi saklanmaz,
 * kayıtlardan hesaplanır (utils/wool.ts). Okunurken utils/meadow.ts içinde denetlenir.
 */
import { create } from 'zustand';
import { persist, type StateStorage } from 'zustand/middleware';
import { buyMeadowItem, meadowOwnedFrom } from '../utils/meadow';
import { safeJSONStorage } from './safeStorage';

export interface MeadowState {
  owned: string[];
  /** Parçayı alır; kurallara uymuyorsa (yün yetmiyor, aşama kapalı) false */
  buy: (id: string, balance: number) => boolean;
}

export const MEADOW_STORE_KEY = 'koyun-kurt-meadow';

export function createMeadowStore(getStorage: () => StateStorage) {
  return create<MeadowState>()(
    persist(
      (set, get) => ({
        owned: [],

        buy: (id, balance) => {
          const owned = buyMeadowItem(get().owned, id, balance);
          if (owned === null) return false;
          set({ owned });
          return true;
        },
      }),
      {
        name: MEADOW_STORE_KEY,
        storage: safeJSONStorage<Pick<MeadowState, 'owned'>>(getStorage),
        version: 1,
        partialize: (s) => ({ owned: s.owned }),
        merge: (persisted, current) => ({
          ...current,
          owned: meadowOwnedFrom((persisted as { owned?: unknown } | undefined)?.owned),
        }),
      },
    ),
  );
}
