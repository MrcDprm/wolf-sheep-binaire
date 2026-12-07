/**
 * Game Center istemcisi (karar kaydı 006, sıralamalar 010)
 *
 * Yerel modül dışarıdan verilir: uygulamada modules/game-center, testlerde sahte bir nesne
 * (gameCenter.ts bağlar). Modül yoksa (Android, web, eski derleme) her şey sessizce boş döner.
 * Hiçbir fonksiyon hata fırlatmaz; oyun Game Center olmadan da aynı çalışır.
 */
import { MAX_FREE_PLAY_LEVEL } from '../engine/freePlay';
import type { LevelResult } from '../types/game';
import { canSubmitDaily, dailyContext, dailyScore } from '../utils/leaderboardDay';
import {
  LEADERBOARD_PAGE_SIZE,
  parseLeaderboardPage,
  type LeaderboardKind,
  type LeaderboardPage,
} from '../utils/leaderboardPage';

export type { LeaderboardKind } from '../utils/leaderboardPage';

/** App Store Connect'teki sıralama kimlikleri; yayından sonra değiştirilemez */
export const LEADERBOARD_IDS: Record<LeaderboardKind, string> = {
  /** Günün bulmacası süresi, saniye, düşük iyi; her gün Türkiye saatiyle gece yarısı yenilenir */
  daily: 'daily_time',
  /** Geçilen en yüksek serbest oyun seviyesi, kalıcı, yüksek iyi */
  freePlay: 'free_play_level',
};

/**
 * Satırlar istenmeden önce süren skor gönderiminin en fazla beklendiği süre. Sonuç penceresinden
 * Sıralama'ya basan oyuncunun yeni skoru listede görünsün; yavaş ağda ekran da boş beklemesin.
 */
export const SUBMIT_WAIT_MS = 3000;

const defaultWait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** modules/game-center/ios/GameCenterModule.swift */
export interface GameCenterNative {
  isSignedIn(): boolean;
  /** interactive false: GameKit giriş ekranı isterse ekran açılmaz, false döner */
  signIn(interactive: boolean): Promise<boolean>;
  submitScore(score: number, context: number, leaderboardId: string): Promise<boolean>;
  currentPeriodStart(leaderboardId: string): Promise<number | null>;
  /** İlk `count` satır, oyuncunun kendi satırı ve oyuncu sayısı; hata olursa null */
  loadEntries(leaderboardId: string, count: number): Promise<unknown>;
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
  /** Önce girişi ister, sonra sıralamayı Game Center'ın kendi ekranında açar */
  showLeaderboard(kind: LeaderboardKind): Promise<boolean>;
  /**
   * Oyun içi Sıralama ekranının satırları; girilmemişse, hata olursa ya da veri bozuksa null.
   * Süren skor gönderimi varsa önce o, en fazla SUBMIT_WAIT_MS beklenir.
   */
  loadEntries(kind: LeaderboardKind): Promise<LeaderboardPage | null>;
  /** Günlük sıralamanın şu anki döneminin başlangıcı, milisaniye; GameKit'ten */
  currentDailyPeriod(): Promise<number | null>;
  /** Günün bulmacası süresini gönderir; kurallara uymayan süre gönderilmez */
  submitDailyTime(puzzleDayKey: string, result: Pick<LevelResult, 'time' | 'hintsUsed'>): Promise<boolean>;
  /** Geçilen en yüksek serbest oyun seviyesini gönderir; Game Center yalnızca en yükseğini tutar */
  submitFreePlayLevel(level: number): Promise<boolean>;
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

export function createGameCenter(
  native: GameCenterNative | null,
  wait: (ms: number) => Promise<void> = defaultWait,
): GameCenter {
  // Süren skor gönderimleri; satırlar istenmeden önce beklenir
  const submitting = new Set<Promise<boolean>>();

  function track(submit: Promise<boolean>): Promise<boolean> {
    submitting.add(submit);
    void submit.finally(() => submitting.delete(submit));
    return submit;
  }

  async function submissionsSettled(): Promise<void> {
    if (submitting.size === 0) return;
    await Promise.race([Promise.allSettled([...submitting]), wait(SUBMIT_WAIT_MS)]);
  }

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
    return safely(() => native.currentPeriodStart(LEADERBOARD_IDS.daily), isTime, null);
  }

  return {
    available: native !== null,
    isSignedIn,
    signIn: () => signIn(true),
    signInSilently: () => signIn(false),
    currentDailyPeriod,

    async showLeaderboard(kind) {
      if (!native || !(await signIn())) return false;
      return safely(() => native.showLeaderboard(LEADERBOARD_IDS[kind]), isBoolean, false);
    },

    async loadEntries(kind) {
      if (!native || !isSignedIn()) return null;
      await submissionsSettled();
      try {
        return parseLeaderboardPage(await native.loadEntries(LEADERBOARD_IDS[kind], LEADERBOARD_PAGE_SIZE));
      } catch {
        return null;
      }
    },

    submitDailyTime(puzzleDayKey, result) {
      const score = dailyScore(result);
      const context = dailyContext(puzzleDayKey);
      if (!native || score === null || context === null) return Promise.resolve(false);
      return track(
        (async () => {
          // Gün denetimi dönemin GameKit'ten gelen başlangıcıyla: telefonun saatine güvenilmez.
          // Girilmemişse dönem null gelir, gönderilmez.
          const periodStart = await currentDailyPeriod();
          if (periodStart === null || !canSubmitDaily(puzzleDayKey, periodStart)) return false;
          return safely(() => native.submitScore(score, context, LEADERBOARD_IDS.daily), isBoolean, false);
        })(),
      );
    },

    submitFreePlayLevel(level) {
      if (!native || !Number.isSafeInteger(level) || level < 1 || level > MAX_FREE_PLAY_LEVEL || !isSignedIn()) {
        return Promise.resolve(false);
      }
      return track(safely(() => native.submitScore(level, 0, LEADERBOARD_IDS.freePlay), isBoolean, false));
    },
  };
}
