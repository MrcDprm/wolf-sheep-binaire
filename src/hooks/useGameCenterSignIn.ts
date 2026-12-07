/**
 * Açılışta Game Center'a sessiz giriş (karar kaydı 006)
 *
 * GameKit girişi her açılışta yeniden ister; giriş olmadan skor gönderilemez. Yalnızca daha
 * önce Sıralama'dan girmiş oyuncu için, ekran açmadan denenir: Game Center'dan çıkmışsa
 * giriş ekranı açılmaz, yalnızca skor gönderilmez. Hiç girmemiş oyuncu için hiçbir şey olmaz.
 * Kök layout'ta bir kez çağrılır; ayar ve kayıtlar telefondan yüklenince çalışır.
 */
import { useEffect } from 'react';
import { gameCenter } from '../services/gameCenter';
import { signInOnLaunch } from '../services/leaderboardFlow';
import { submitStoredScores } from '../services/leaderboardSync';
import { useDailyStore } from '../store/useDailyStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { useFreePlayHydrated } from './useFreePlayHydrated';
import { useHydrated } from './useHydrated';

export function useGameCenterSignIn() {
  const settingsReady = useHydrated(useSettingsStore.persist);
  const dailyReady = useHydrated(useDailyStore.persist);
  // Gönderilecek en yüksek serbest oyun seviyesi bu kayıttan okunur (karar kaydı 010)
  const freePlayReady = useFreePlayHydrated();
  const ready = settingsReady && dailyReady && freePlayReady;

  useEffect(() => {
    // Ayar burada okunur, bağımlılık değildir: oyuncu bu açılışta Sıralama'dan girince
    // Sıralama ekranı zaten giriş yapıp skorları gönderdi, burada yeniden denenmez
    if (!ready) return;
    void signInOnLaunch({ gameCenter, submitStoredScores }, useSettingsStore.getState().gameCenterSignedIn);
  }, [ready]);
}
