/**
 * Game Center istemcisi (karar kaydı 006)
 *
 * Yerel modül dışarıdan verilir: uygulamada modules/game-center, testlerde sahte bir nesne
 * (gameCenter.ts bağlar). Modül yoksa (Android, web, eski derleme) her şey sessizce boş döner.
 * Hiçbir fonksiyon hata fırlatmaz; oyun Game Center olmadan da aynı çalışır.
 */
import type { LevelResult } from '../types/game';
import { canSubmitDaily, dailyContext, dailyScore } from '../utils/leaderboardDay';

/** App Store Connect'teki sıralama kimlikleri; yayından sonra değiştirilemez */
export const LEADERBOARDS = {
  /** Günün bulmacası süresi, saniye, düşük iyi; her gün Türkiye saatiyle gece yarısı yenilenir */
  daily: 'daily_time',
  /** 1-300 numaralı seviyelerdeki toplam yıldız, yüksek iyi */
  stars: 'total_stars',
} as const;

export type LeaderboardKind = keyof typeof LEADERBOARDS;

/** modules/game-center/ios/GameCenterModule.swift */
export interface GameCenterNative {
  isSignedIn(): boolean;
  /** interactive false: GameKit giriş ekranı isterse ekran açılmaz, false döner */
  signIn(interactive: boolean): Promise<boolean>;
  submitScore(score: number, context: number, leaderboardId: string): Promise<boolean>;
  currentPeriodStart(leaderboardId: string): Promise<number | null>;
  showLeaderboard(leaderboardId: string): Promise<boolean>;
}

export interface GameCenter {
  /** Bu telefonda Game Center var mı; yoksa Sıralama düğmesi görünmez */
  available: boolean;
  isSignedIn(): boolean;
  /** Girmemişse Game Center'ın giriş ekranını açar */
  signIn(): Promise<boolean>;
  /** Ekran açmadan giriş; açılışta, daha önce Sıralama'dan girmiş oyuncu için */
  signInSilently(): Promise<boolean>;
  /** Önce girişi ister, sonra sıralamayı açar */
  showLeaderboard(kind: LeaderboardKind): Promise<boolean>;
  /** Günlük sıralamanın şu anki döneminin başlangıcı, milisaniye; GameKit'ten */
  currentDailyPeriod(): Promise<number | null>;
  /** Günün bulmacası süresini gönderir; kurallara uymayan süre gönderilmez */
  submitDailyTime(puzzleDayKey: string, result: Pick<LevelResult, 'time' | 'hintsUsed'>): Promise<boolean>;
  /** Toplam yıldızı gönderir; Game Center yalnızca en iyisini tutar */
  submitTotalStars(stars: number): Promise<boolean>;
}

/** Yerel çağrı hata fırlatırsa ya da tuhaf bir değer dönerse yedek değer */
async function safely<T>(call: () => Promise<T>, check: (value: unknown) => value is T, fallback: T): Promise<T> {
  try {
    const value = await call();
    return check(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

const isBoolean = (value: unknown): value is boolean => typeof value === 'boolean';
const isTime = (value: unknown): value is number | null =>
  value === null || (typeof value === 'number' && Number.isFinite(value));

export function createGameCenter(native: GameCenterNative | null): GameCenter {
  function isSignedIn(): boolean {
    if (!native) return false;
    try {
      return native.isSignedIn() === true;
    } catch {
      return false;
    }
  }

  async function signIn(interactive = true): Promise<boolean> {
    if (!native) return false;
    if (isSignedIn()) return true;
    return safely(() => native.signIn(interactive), isBoolean, false);
  }

  async function currentDailyPeriod(): Promise<number | null> {
    if (!native || !isSignedIn()) return null;
    return safely(() => native.currentPeriodStart(LEADERBOARDS.daily), isTime, null);
  }

  return {
    available: native !== null,
    isSignedIn,
    signIn: () => signIn(true),
    signInSilently: () => signIn(false),
    currentDailyPeriod,

    async showLeaderboard(kind) {
      if (!native || !(await signIn())) return false;
      return safely(() => native.showLeaderboard(LEADERBOARDS[kind]), isBoolean, false);
    },

    async submitDailyTime(puzzleDayKey, result) {
      const score = dailyScore(result);
      const context = dailyContext(puzzleDayKey);
      if (!native || score === null || context === null) return false;
      // Gün denetimi dönemin GameKit'ten gelen başlangıcıyla: telefonun saatine güvenilmez.
      // Girilmemişse dönem null gelir, gönderilmez.
      const periodStart = await currentDailyPeriod();
      if (periodStart === null || !canSubmitDaily(puzzleDayKey, periodStart)) return false;
      return safely(() => native.submitScore(score, context, LEADERBOARDS.daily), isBoolean, false);
    },

    async submitTotalStars(stars) {
      if (!native || !Number.isSafeInteger(stars) || stars <= 0 || !isSignedIn()) return false;
      return safely(() => native.submitScore(stars, 0, LEADERBOARDS.stars), isBoolean, false);
    },
  };
}
