/**
 * Taşların görünümü: seçili koyun ve kurt, mevsim şapkası
 *
 * Tahtada yüze yakın taş aynı anda çizilir; her taşın kayıtlardan açılma hesaplaması
 * yapması yerine bu hesap kök layout'ta bir kez yapılır (useSyncPieceLook) ve sonuç küçük,
 * saklanmayan bir store'a yazılır. Taşlar yalnızca bu store'dan okur.
 */
import { useEffect } from 'react';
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
import { shownSkins, unlockedSkins } from '../utils/unlocks';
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

/** Kök layout'ta bir kez çağrılır; seçim, kayıtlar ya da gün değişince taşları günceller */
export function useSyncPieceLook() {
  const today = useToday();
  const { ready, stats } = useUnlockStats();
  const selectedSheep = useCollectionStore((s) => s.sheepSkin);
  const selectedWolf = useCollectionStore((s) => s.wolfSkin);
  const seasonalHat = useCollectionStore((s) => s.seasonalHat);

  // Kayıtlar yüklenene kadar seçime güvenilir: seçim yalnızca açık görünümden yapılır
  const selected = { sheep: selectedSheep, wolf: selectedWolf };
  const shown = ready ? shownSkins(selected, unlockedSkins(stats)) : selected;
  const hat = seasonalHat ? seasonOf(today) : null;

  useEffect(() => {
    usePieceLook.setState({ sheep: shown.sheep, wolf: shown.wolf, hat });
  }, [shown.sheep, shown.wolf, hat]);
}
