/**
 * Sıralama düğmesi (karar kaydı 006)
 *
 * Basınca: Game Center girişi, girmemişse Game Center'ın giriş ekranıyla. Giriş olunca ayara
 * yazılır, sonraki açılışlarda ekran açılmadan girilir; kayıtlı skorlar gönderilir ve sıralama
 * açılır. Oyuncu giriş ekranını kapatırsa hiçbir şey olmaz.
 * Game Center yalnızca iOS'ta; başka yerde available false, düğme gösterilmez.
 */
import { useCallback, useRef } from 'react';
import { gameCenter, type LeaderboardKind } from '../services/gameCenter';
import { submitStoredScores } from '../services/leaderboardSync';
import { useSettingsStore } from '../store/useSettingsStore';

export function useLeaderboard() {
  // Giriş ekranı açıkken ya da sıralama yüklenirken gelen ikinci basış yok sayılır:
  // Game Center ekranı iki kez açılmasın
  const busy = useRef(false);

  const open = useCallback(async (kind: LeaderboardKind) => {
    if (busy.current) return;
    busy.current = true;
    try {
      if (!(await gameCenter.signIn())) return;
      useSettingsStore.getState().markGameCenterSignedIn();
      await submitStoredScores();
      await gameCenter.showLeaderboard(kind);
    } finally {
      busy.current = false;
    }
  }, []);

  return { available: gameCenter.available, open };
}
