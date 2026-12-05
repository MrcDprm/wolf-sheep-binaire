/**
 * Sıralama akışları (karar kaydı 006)
 *
 * Bağımlılıklar dışarıdan verilir, testlerde sahteleri kullanılır; uygulamadaki bağlantı
 * hooks/useLeaderboard.ts ve hooks/useGameCenterSignIn.ts içinde.
 */
import type { GameCenter, LeaderboardKind } from './gameCenterClient';

/** Sıralama açılmadan önce skor gönderiminin en fazla beklendiği süre */
export const SUBMIT_WAIT_MS = 3000;

export interface LeaderboardDeps {
  gameCenter: Pick<GameCenter, 'available' | 'signIn' | 'signInSilently' | 'showLeaderboard'>;
  /** Oyuncu Sıralama'dan girdi: sonraki açılışlarda sessizce girilsin */
  markSignedIn: () => void;
  submitStoredScores: () => Promise<void>;
  wait: (ms: number) => Promise<void>;
}

/**
 * Sıralama düğmesi: giriş, gerekirse Game Center'ın giriş ekranıyla; giriş olursa ayara
 * yazılır, kayıtlı skorlar gönderilir, sıralama açılır. Oyuncu girişten vazgeçerse hiçbir şey
 * olmaz. Akış sürerken gelen basış yok sayılır: Game Center ekranı iki kez açılmasın.
 */
export function createLeaderboardOpener(deps: LeaderboardDeps) {
  let busy = false;

  return async function openLeaderboard(kind: LeaderboardKind): Promise<boolean> {
    if (busy || !deps.gameCenter.available) return false;
    busy = true;
    try {
      if (!(await deps.gameCenter.signIn())) return false;
      deps.markSignedIn();
      // Oyuncunun kendi skoru sıralamada görünsün diye gönderim beklenir, ama yavaş ağda düğme
      // ölü görünmesin diye en fazla birkaç saniye; gönderim arkada sürer
      await Promise.race([deps.submitStoredScores().catch(() => undefined), deps.wait(SUBMIT_WAIT_MS)]);
      return await deps.gameCenter.showLeaderboard(kind);
    } finally {
      busy = false;
    }
  };
}

/**
 * Açılışta sessiz giriş: yalnızca daha önce Sıralama'dan girmiş oyuncu için, ekran açılmadan.
 * Giriş olursa kayıtlı skorlar gönderilir. Hiç girmemiş oyuncu için hiçbir şey yapılmaz.
 */
export async function signInOnLaunch(
  deps: Pick<LeaderboardDeps, 'gameCenter' | 'submitStoredScores'>,
  signedInBefore: boolean,
): Promise<boolean> {
  if (!signedInBefore || !deps.gameCenter.available) return false;
  if (!(await deps.gameCenter.signInSilently())) return false;
  await deps.submitStoredScores().catch(() => undefined);
  return true;
}
