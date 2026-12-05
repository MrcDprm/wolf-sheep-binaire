/**
 * Koleksiyon store'unun kurulumu (karar kaydı 005)
 *
 * Depolama dışarıdan verilir: uygulama AsyncStorage'ı, testler bellekte duran sahte bir
 * depolamayı verir. Saklanan yalnızca seçimdir: seçili koyun, seçili kurt, mevsim şapkası
 * açık mı. Hangi görünümün açık olduğu saklanmaz, kayıtlardan hesaplanır (utils/unlocks.ts).
 */
import { create } from 'zustand';
import { persist, type StateStorage } from 'zustand/middleware';
import {
  DEFAULT_SHEEP_SKIN,
  DEFAULT_WOLF_SKIN,
  isSheepSkinId,
  isWolfSkinId,
  type SheepSkinId,
  type WolfSkinId,
} from '../constants/collection';
import { collectionFrom, type CollectionData } from './persistedData';
import { safeJSONStorage } from './safeStorage';

export interface CollectionState extends CollectionData {
  /** Açık olup olmadığını ekran denetler; burada yalnızca tanınan görünüm kabul edilir */
  setSheepSkin: (id: SheepSkinId) => void;
  setWolfSkin: (id: WolfSkinId) => void;
  toggleSeasonalHat: () => void;
}

export const COLLECTION_STORE_KEY = 'koyun-kurt-collection';

export function createCollectionStore(getStorage: () => StateStorage) {
  return create<CollectionState>()(
    persist(
      (set) => ({
        sheepSkin: DEFAULT_SHEEP_SKIN,
        wolfSkin: DEFAULT_WOLF_SKIN,
        seasonalHat: true,

        setSheepSkin: (id) => {
          if (isSheepSkinId(id)) set({ sheepSkin: id });
        },
        setWolfSkin: (id) => {
          if (isWolfSkinId(id)) set({ wolfSkin: id });
        },
        toggleSeasonalHat: () => set((s) => ({ seasonalHat: !s.seasonalHat })),
      }),
      {
        name: COLLECTION_STORE_KEY,
        storage: safeJSONStorage<CollectionData>(getStorage),
        version: 1,
        partialize: ({ sheepSkin, wolfSkin, seasonalHat }) => ({ sheepSkin, wolfSkin, seasonalHat }),
        merge: (persisted, current) => ({ ...current, ...collectionFrom(persisted) }),
      },
    ),
  );
}
