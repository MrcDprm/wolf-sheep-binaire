/**
 * Serbest oyun kaydı (telefonda, AsyncStorage)
 *
 * Ayrı anahtarla tutulur, eski kayıtlara dokunmaz. Okunurken engine/freePlayRecords.ts
 * içinde alan alan denetlenir.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  EMPTY_FREE_PLAY,
  freePlayDataFrom,
  withSolvedPuzzle,
  type FreePlayData,
} from '../engine/freePlayRecords';
import { safeJSONStorage } from './safeStorage';

interface FreePlayState extends FreePlayData {
  /** Çözülen bulmacayı sayar ve yarım bulmacanın tohumunu siler */
  recordResult: (key: string, time: number) => void;
  /** Açılan bulmacanın tohumunu saklar: yarım kalırsa aynı bulmaca yeniden üretilir */
  startPuzzle: (key: string, seed: number) => void;
}

export const useFreePlayStore = create<FreePlayState>()(
  persist(
    (set) => ({
      ...EMPTY_FREE_PLAY,

      recordResult: (key, time) => set((s) => withSolvedPuzzle(s, key, time)),

      // Değişiklik yoksa aynı durum döner: zustand güncellemez, telefona boşuna yazılmaz
      startPuzzle: (key, seed) =>
        set((s) => (s.seeds[key] === seed ? s : { seeds: { ...s.seeds, [key]: seed } })),
    }),
    {
      name: 'koyun-kurt-free-play',
      // Bozuk dosya yüklemeyi kilitlemesin: serbest oyun ekranı bu yüklemeyi bekliyor
      storage: safeJSONStorage<FreePlayData>(() => AsyncStorage),
      version: 1,
      partialize: (s) => ({ records: s.records, seeds: s.seeds }),
      merge: (persisted, current) => ({ ...current, ...freePlayDataFrom(persisted) }),
    },
  ),
);
