/**
 * Sıralama akışları (karar kaydı 006 ve 010)
 *
 * Bağımlılıklar dışarıdan verilir, testlerde sahteleri kullanılır; uygulamadaki bağlantı
 * hooks/useLeaderboard.ts ve hooks/useGameCenterSignIn.ts içinde.
 */
import { SUBMIT_WAIT_MS, type GameCenter, type LeaderboardKind } from './gameCenterClient';

/** Girişten sonra skor gönderiminin en fazla beklendiği süre; sonra satırlar yüklenir ya da Game Center açılır */
export { SUBMIT_WAIT_MS };

export interface LeaderboardDeps {
  gameCenter: Pick<GameCenter, 'available' | 'signIn' | 'signInSilently' | 'showLeaderboard'>;
  /** Oyuncu Sıralama ekranından girdi: sonraki açılışlarda sessizce girilsin */
  markSignedIn: () => void;
  submitStoredScores: () => Promise<void>;
  wait: (ms: number) => Promise<void>;
}

/**
 * Sıralama ekranının iki akışı (karar kaydı 010), kilitleri ortak:
 * - signIn: Game Center'a gir düğmesi. Giriş, gerekirse Game Center'ın giriş ekranıyla; giriş
 *   olursa ayara yazılır ve kayıtlı skorlar gönderilir, sonra ekran satırları yükler.
 * - openGameCenter: Game Center'da aç düğmesi. Aynı giriş, ardından Game Center'ın kendi ekranı.
 * Oyuncu girişten vazgeçerse hiçbir şey olmaz. Akış sürerken gelen basış yok sayılır: Game Center
 * ekranı iki kez açılmasın.
 */
export function createLeaderboardFlow(deps: LeaderboardDeps) {
  let busy = false;

  async function signInAndSubmit(): Promise<boolean> {
    if (!(await deps.gameCenter.signIn())) return false;
    deps.markSignedIn();
    // Oyuncunun kendi skoru sıralamada görünsün diye gönderim beklenir, ama yavaş ağda düğme
    // ölü görünmesin diye en fazla birkaç saniye; gönderim arkada sürer
    await Promise.race([deps.submitStoredScores().catch(() => undefined), deps.wait(SUBMIT_WAIT_MS)]);
    return true;
  }

  async function locked(run: () => Promise<boolean>): Promise<boolean> {
    if (busy || !deps.gameCenter.available) return false;
    busy = true;
    try {
      return await run();
    } finally {
      busy = false;
    }
  }

  return {
    signIn: () => locked(signInAndSubmit),
    openGameCenter: (kind: LeaderboardKind) =>
      locked(async () => (await signInAndSubmit()) && (await deps.gameCenter.showLeaderboard(kind))),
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
