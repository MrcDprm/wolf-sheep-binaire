/**
 * Sıralama ekranının giriş ve Game Center düğmeleri (karar kaydı 006 ve 010)
 *
 * Akışın kendisi services/leaderboardFlow.ts içinde, testli. Uygulamada tek bir akış var:
 * kilit bütün düğmeler için ortak, art arda basılsa da Game Center ekranı bir kez açılır.
 * Game Center yalnızca iOS'ta; başka yerde available false, Sıralama düğmeleri gösterilmez.
 */
import { gameCenter } from '../services/gameCenter';
import { createLeaderboardFlow } from '../services/leaderboardFlow';
import { submitStoredScores } from '../services/leaderboardSync';
import { useSettingsStore } from '../store/useSettingsStore';

const flow = createLeaderboardFlow({
  gameCenter,
  markSignedIn: () => useSettingsStore.getState().markGameCenterSignedIn(),
  submitStoredScores,
  wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
});

export function useLeaderboard() {
  return { available: gameCenter.available, signIn: flow.signIn, openGameCenter: flow.openGameCenter };
}
