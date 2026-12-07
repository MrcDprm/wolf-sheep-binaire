/**
 * Koleksiyonun açılma koşulları (saf fonksiyonlar, karar kaydı 005)
 *
 * Açılan görünümler saklanmaz, her seferinde kayıtlardan hesaplanır: yıldızlar seviye
 * sonuçlarından, rozetler günün bulmacası sonuçlarından, serbest oyun sayıları ve geçilen
 * seviye serbest oyun kaydından. Yün ve rozetle aynı ilke; ayrı bir sayaç kayıtlarla çelişemez.
 */
import {
  DEFAULT_SHEEP_SKIN,
  DEFAULT_WOLF_SKIN,
  SHEEP_SKINS,
  WOLF_SKINS,
  type SheepSkinId,
  type Unlock,
  type WolfSkinId,
} from '../constants/collection';
import type { DailyResults } from '../engine/dailyResults';
import { totalSolved, type FreePlayRecord } from '../engine/freePlayRecords';
import type { LevelResult } from '../types/game';
import { monthlyBadges } from './badges';
import { levelWool } from './wool';

export interface UnlockStats {
  /** 1-300 numaralı seviyelerin en iyi yıldızları */
  stars: number;
  /** Herhangi kademede rozet kazanılan ay sayısı */
  badges: number;
  goldBadges: number;
  /** Geçilen serbest oyun seviyeleri, bütün boyutlar */
  freePlay: number;
  /** Serbest oyunda geçilen en yüksek seviye: sıradaki seviyenin bir eksiği */
  freePlayLevel: number;
}

export function unlockStats(
  completedLevels: Record<string, LevelResult>,
  daily: DailyResults,
  freePlay: Record<string, FreePlayRecord>,
  nextFreePlayLevel: number,
): UnlockStats {
  const months = monthlyBadges(daily);
  return {
    // Seviye yünü tanımı gereği bu yıldızların toplamıdır
    stars: levelWool(completedLevels),
    badges: months.filter((month) => month.tier !== null).length,
    goldBadges: months.filter((month) => month.tier === 'gold').length,
    freePlay: totalSolved(freePlay),
    freePlayLevel: Number.isSafeInteger(nextFreePlayLevel) ? Math.max(0, nextFreePlayLevel - 1) : 0,
  };
}

/** Koşulun ilerlemesi: şu an kaç, hedef kaç. Baştan açık görünümde 0/0. */
export function unlockProgress(unlock: Unlock, stats: UnlockStats): { current: number; target: number } {
  switch (unlock.kind) {
    case 'start':
      return { current: 0, target: 0 };
    case 'stars':
      return { current: stats.stars, target: unlock.count };
    case 'goldBadge':
      return { current: stats.goldBadges, target: 1 };
    case 'badges':
      return { current: stats.badges, target: unlock.count };
    case 'freePlay':
      return { current: stats.freePlay, target: unlock.count };
    case 'freePlayLevel':
      return { current: stats.freePlayLevel, target: unlock.level };
  }
}

export function isUnlocked(unlock: Unlock, stats: UnlockStats): boolean {
  const { current, target } = unlockProgress(unlock, stats);
  return current >= target;
}

export interface UnlockedSkins {
  sheep: Set<SheepSkinId>;
  wolf: Set<WolfSkinId>;
}

export function unlockedSkins(stats: UnlockStats): UnlockedSkins {
  return {
    sheep: new Set(SHEEP_SKINS.filter((skin) => isUnlocked(skin.unlock, stats)).map((skin) => skin.id)),
    wolf: new Set(WOLF_SKINS.filter((skin) => isUnlocked(skin.unlock, stats)).map((skin) => skin.id)),
  };
}

/**
 * Taşlarda görünecek görünüm. Seçim yalnızca açık görünümden yapılır; ama kayıtlar sonradan
 * kaybolursa seçili görünümün koşulu artık sağlanmayabilir. O zaman varsayılan görünür,
 * seçim silinmez: kayıtlar geri gelirse seçim de geri gelir.
 */
export function shownSkins(
  selected: { sheep: SheepSkinId; wolf: WolfSkinId },
  unlocked: UnlockedSkins,
): { sheep: SheepSkinId; wolf: WolfSkinId } {
  return {
    sheep: unlocked.sheep.has(selected.sheep) ? selected.sheep : DEFAULT_SHEEP_SKIN,
    wolf: unlocked.wolf.has(selected.wolf) ? selected.wolf : DEFAULT_WOLF_SKIN,
  };
}

/**
 * Taşlarda ve koleksiyon ekranında seçili görünen görünüm. Kayıtlar yüklenene kadar seçime
 * güvenilir: seçim yalnızca açık görünümden yapılır, yüklenmeden varsayılana dönmek bir an
 * yanlış görünüm gösterirdi.
 */
export function shownLook(
  ready: boolean,
  selected: { sheep: SheepSkinId; wolf: WolfSkinId },
  stats: UnlockStats,
): { sheep: SheepSkinId; wolf: WolfSkinId } {
  return ready ? shownSkins(selected, unlockedSkins(stats)) : selected;
}
