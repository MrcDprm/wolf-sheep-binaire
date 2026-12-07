/**
 * Serbest oyun kaydı (telefonda, AsyncStorage)
 *
 * Ayrı anahtarla tutulur, eski kayıtlara dokunmaz. Okunurken engine/freePlayRecords.ts
 * içinde alan alan denetlenir.
 *
 * Build 6'da numaralı seviyelerle anahtar değişti (karar kaydı 009). Eski boyut ve zorluk
 * seçimli kayıt yalnızca TestFlight cihazlarında vardı; okunmaz, ilk yüklemeden sonra silinir.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  EMPTY_FREE_PLAY,
  freePlayDataFrom,
  withSolvedLevel,
  type FreePlayData,
} from '../engine/freePlayRecords';
import { safeJSONStorage } from './safeStorage';

/** Build 5'in seçimli serbest oyun kaydı */
const OLD_KEY = 'koyun-kurt-free-play';

interface FreePlayState extends FreePlayData {
  /** Geçilen seviyeyi sayar ve sıradakini bir artırır; sıradaki seviye değilse bir şey olmaz */
  recordResult: (level: number, key: string, time: number) => void;
}

export const useFreePlayStore = create<FreePlayState>()(
  persist(
    (set) => ({
      ...EMPTY_FREE_PLAY,

      // Değişiklik yoksa aynı durum döner: zustand güncellemez, telefona boşuna yazılmaz
      recordResult: (level, key, time) => set((s) => withSolvedLevel(s, level, key, time)),
    }),
    {
      name: 'koyun-kurt-free-play-v2',
      // Bozuk dosya yüklemeyi kilitlemesin: serbest oyun ekranı bu yüklemeyi bekliyor
      storage: safeJSONStorage<FreePlayData>(() => AsyncStorage),
      version: 1,
      partialize: (s) => ({ nextLevel: s.nextLevel, records: s.records }),
      merge: (persisted, current) => ({ ...current, ...freePlayDataFrom(persisted) }),
      onRehydrateStorage: () => () => {
        AsyncStorage.removeItem(OLD_KEY).catch(() => {});
      },
    },
  ),
);
