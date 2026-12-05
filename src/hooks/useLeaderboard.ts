/**
 * Sıralama düğmesi (karar kaydı 006)
 *
 * Akışın kendisi services/leaderboardFlow.ts içinde, testli. Uygulamada tek bir açıcı var:
 * kilit bütün düğmeler için ortak, iki ekrandaki düğmeye art arda basılsa da Game Center
 * ekranı bir kez açılır. Game Center yalnızca iOS'ta; başka yerde available false, düğme
 * gösterilmez.
 */
import { gameCenter } from '../services/gameCenter';
import { createLeaderboardOpener } from '../services/leaderboardFlow';
import { submitStoredScores } from '../services/leaderboardSync';
import { useSettingsStore } from '../store/useSettingsStore';

const openLeaderboard = createLeaderboardOpener({
  gameCenter,
  markSignedIn: () => useSettingsStore.getState().markGameCenterSignedIn(),
  submitStoredScores,
  wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
});

export function useLeaderboard() {
  return { available: gameCenter.available, open: openLeaderboard };
}
