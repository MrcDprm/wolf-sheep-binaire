/**
 * Mera: alınan parçalar (telefonda, AsyncStorage)
 *
 * Tek alan saklanır: alınan parçaların listesi. Yün bakiyesi saklanmaz, kayıtlardan
 * hesaplanır (utils/wool.ts). Okunurken utils/meadow.ts içinde denetlenir.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { buyMeadowItem, meadowOwnedFrom } from '../utils/meadow';
import { safeJSONStorage } from './safeStorage';

interface MeadowState {
  owned: string[];
  /** Parçayı alır; kurallara uymuyorsa (yün yetmiyor, aşama kapalı) false */
  buy: (id: string, balance: number) => boolean;
}

export const useMeadowStore = create<MeadowState>()(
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
      name: 'koyun-kurt-meadow',
      storage: safeJSONStorage<Pick<MeadowState, 'owned'>>(() => AsyncStorage),
      version: 1,
      partialize: (s) => ({ owned: s.owned }),
      merge: (persisted, current) => ({
        ...current,
        owned: meadowOwnedFrom((persisted as { owned?: unknown } | undefined)?.owned),
      }),
    },
  ),
);
