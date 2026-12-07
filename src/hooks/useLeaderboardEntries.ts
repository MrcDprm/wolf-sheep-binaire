/**
 * Sıralama ekranının satırları (karar kaydı 010)
 *
 * Her sekme ilk açıldığında bir kez yüklenir; ekran açıkken kendiliğinden yeniden yüklenmez,
 * sekmeler arasında gidip gelince saklanan sonuç gösterilir. Tekrar dene yalnızca açık sekmeyi,
 * giriş iki sekmeyi birden yeniden yükler.
 *
 * Durumlar: loading; signIn, Game Center'a girilmemiş; loadFailed, internet yok ya da GameKit
 * hata verdi; ready, sayfa geldi. Sayfada kimse yoksa ekran boş durumu gösterir.
 *
 * Giriş başka yoldan da olabilir: Game Center'da aç düğmesi ya da açılıştaki sessiz giriş ekran
 * açıkken biter. Bu yüzden girilmemiş durumdaki sekme girişi kısa aralıklarla yoklar; giriş
 * olunca sekme kendiliğinden yüklenir. Girilmemiş diye saklanan öbür sekme açılınca da önce
 * giriş sorulur.
 */
import { useCallback, useEffect, useState } from 'react';
import { gameCenter } from '../services/gameCenter';
import type { LeaderboardKind, LeaderboardPage } from '../utils/leaderboardPage';

export type LeaderboardState =
  | { status: 'loading' }
  | { status: 'signIn' }
  | { status: 'loadFailed' }
  | { status: 'ready'; page: LeaderboardPage };

type Loaded = Partial<Record<LeaderboardKind, LeaderboardState>>;

const LOADING: LeaderboardState = { status: 'loading' };
/** Girilmemiş sekmede girişin yoklanma aralığı; isSignedIn yerel bir özellik okur, ağa gitmez */
export const SIGN_IN_POLL_MS = 1500;

export function useLeaderboardEntries(kind: LeaderboardKind) {
  const [loaded, setLoaded] = useState<Loaded>({});
  // Yeniden yükleme sayacı: Tekrar dene ya da giriş artırır, açık sekme yeniden istenir
  const [generation, setGeneration] = useState(0);
  const saved = loaded[kind];
  // Girilmemiş diye saklanan sekmeye dönülünce oyuncu bu arada girmişse beklemeden yüklenir
  const current = saved?.status === 'signIn' && gameCenter.isSignedIn() ? LOADING : saved;
  const needsLoad = current === undefined || current.status === 'loading';

  useEffect(() => {
    if (!needsLoad) return;
    let active = true;
    const set = (state: LeaderboardState) => {
      if (active) setLoaded((all) => ({ ...all, [kind]: state }));
    };
    if (!gameCenter.isSignedIn()) {
      set({ status: 'signIn' });
      return;
    }
    void gameCenter.loadEntries(kind).then((page) => set(page ? { status: 'ready', page } : { status: 'loadFailed' }));
    // Sekme değişir ya da ekran kapanırsa geç gelen cevap yazılmaz; sekmeye dönünce yeniden istenir
    return () => {
      active = false;
    };
  }, [kind, generation, needsLoad]);

  // Girilmemiş sekme: giriş başka yoldan olursa sekme yüklenmeye geçer
  const waitingForSignIn = current?.status === 'signIn';
  useEffect(() => {
    if (!waitingForSignIn) return;
    const timer = setInterval(() => {
      if (gameCenter.isSignedIn()) setLoaded((all) => ({ ...all, [kind]: LOADING }));
    }, SIGN_IN_POLL_MS);
    return () => clearInterval(timer);
  }, [kind, waitingForSignIn]);

  /** Tekrar dene: yalnızca açık sekme */
  const reload = useCallback(() => {
    setLoaded((all) => ({ ...all, [kind]: LOADING }));
    setGeneration((n) => n + 1);
  }, [kind]);

  /** Girişten sonra: iki sekmenin saklanan sonucu da silinir */
  const reloadAll = useCallback(() => {
    setLoaded({});
    setGeneration((n) => n + 1);
  }, []);

  return { state: current ?? LOADING, reload, reloadAll };
}
