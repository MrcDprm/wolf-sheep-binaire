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
import { submitStoredScores } from '../services/leaderboardSync';
import { useDailyStore } from '../store/useDailyStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { useUserStore } from '../store/useUserStore';
import { useHydrated } from './useHydrated';

export function useGameCenterSignIn() {
  const settingsReady = useHydrated(useSettingsStore.persist);
  const userReady = useHydrated(useUserStore.persist);
  const dailyReady = useHydrated(useDailyStore.persist);
  const ready = settingsReady && userReady && dailyReady;

  useEffect(() => {
    // Ayar burada okunur, bağımlılık değildir: oyuncu bu açılışta Sıralama'dan girince
    // useLeaderboard zaten giriş yapıp skorları gönderdi, burada yeniden denenmez
    if (!ready || !gameCenter.available || !useSettingsStore.getState().gameCenterSignedIn) return;
    void (async () => {
      if (await gameCenter.signInSilently()) await submitStoredScores();
    })();
  }, [ready]);
}
