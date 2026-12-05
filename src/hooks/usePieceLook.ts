/**
 * Taşların görünümü: seçili koyun ve kurt, mevsim şapkası
 *
 * Tahtada yüze yakın taş aynı anda çizilir; her taşın kayıtlardan açılma hesaplaması
 * yapması yerine bu hesap kök layout'ta bir kez yapılır (useSyncPieceLook) ve sonuç küçük,
 * saklanmayan bir store'a yazılır. Taşlar yalnızca bu store'dan okur.
 */
import { useLayoutEffect } from 'react';
import { create } from 'zustand';
import {
  DEFAULT_SHEEP_SKIN,
  DEFAULT_WOLF_SKIN,
  seasonOf,
  type Season,
  type SheepSkinId,
  type WolfSkinId,
} from '../constants/collection';
import { useCollectionStore } from '../store/useCollectionStore';
import { shownLook } from '../utils/unlocks';
import { useHydrated } from './useHydrated';
import { useToday } from './useToday';
import { useUnlockStats } from './useUnlockStats';

export interface PieceLook {
  sheep: SheepSkinId;
  wolf: WolfSkinId;
  /** Takılı mevsim şapkası; kapalıysa null */
  hat: Season | null;
}

export const usePieceLook = create<PieceLook>(() => ({
  sheep: DEFAULT_SHEEP_SKIN,
  wolf: DEFAULT_WOLF_SKIN,
  hat: null,
}));

/**
 * Kök layout'ta bir kez çağrılır; seçim, kayıtlar ya da gün değişince taşları günceller.
 * Seçim telefondan yüklendiyse true döner: layout o zamana kadar ekranı açmaz, yoksa bir an
 * varsayılan görünüm ve şapka görünürdü.
 */
export function useSyncPieceLook(): boolean {
  const collectionReady = useHydrated(useCollectionStore.persist);
  const today = useToday();
  const { ready, stats } = useUnlockStats();
  const selectedSheep = useCollectionStore((s) => s.sheepSkin);
  const selectedWolf = useCollectionStore((s) => s.wolfSkin);
  const seasonalHat = useCollectionStore((s) => s.seasonalHat);

  const shown = shownLook(ready, { sheep: selectedSheep, wolf: selectedWolf }, stats);
  const hat = seasonalHat ? seasonOf(today) : null;

  // Boyamadan önce yazılır: seçim, kayıtlar ya da gün değişince bir kare eski görünüm kalmaz
  useLayoutEffect(() => {
    usePieceLook.setState({ sheep: shown.sheep, wolf: shown.wolf, hat });
  }, [shown.sheep, shown.wolf, hat]);

  return collectionReady;
}
