/**
 * Yün (saf fonksiyonlar, karar kaydı 004)
 *
 * Yün saklanmaz, her seferinde kayıtlardan hesaplanır:
 * - Seviye: en iyi sonucun yıldız sayısı, yalnızca 1-300 numaralı seviyeler; en fazla 900
 * - Günün bulmacası: çözülen gün başına 5
 * - Serbest oyun: çözülen bulmaca başına 6×6'da 2, 8×8'de 4, 10×10'da 6
 *
 * Ayrı bir bakiye sayacı kayıtla çelişebilirdi; böyle 1.2'den önceki ilerleme de sayılır.
 * Bakiye, kazanılan yünden alınan mera parçalarının fiyatı düşülerek bulunur.
 */
import { meadowPrice } from '../constants/meadow';
import { parseDayKey } from '../engine/daily';
import type { DailyResults } from '../engine/dailyResults';
import { parseFreePlayKey } from '../engine/freePlay';
import type { FreePlayRecord } from '../engine/freePlayRecords';
import type { BoardSize, LevelResult } from '../types/game';

/** Yün veren son sabit seviye */
export const LAST_WOOL_LEVEL = 300;
export const DAILY_WOOL = 5;
export const FREE_PLAY_WOOL: Record<BoardSize, number> = { 6: 2, 8: 4, 10: 6 };

/** Yün veren seviye mi: 1-300 arası tam sayı */
export function isWoolLevel(id: number): boolean {
  return Number.isInteger(id) && id >= 1 && id <= LAST_WOOL_LEVEL;
}

/** Seviye yünü: 1-300 arası seviyelerin en iyi yıldızları. Başka anahtar sayılmaz. */
export function levelWool(completedLevels: Record<string, LevelResult>): number {
  let wool = 0;
  for (const [key, result] of Object.entries(completedLevels)) {
    // "05" gibi anahtar sayılmaz: kayıt anahtarları seviye numarasının kendisidir
    if (String(Number(key)) === key && isWoolLevel(Number(key))) wool += result.stars;
  }
  return wool;
}

/** Günün bulmacası yünü: kayıttaki her geçerli gün için 5 */
export function dailyWool(results: DailyResults): number {
  return Object.keys(results).filter((key) => parseDayKey(key) !== null).length * DAILY_WOOL;
}

/** Serbest oyun yünü: tahta boyuna göre çözülen bulmaca başına */
export function freePlayWool(records: Record<string, FreePlayRecord>): number {
  let wool = 0;
  for (const [key, record] of Object.entries(records)) {
    const board = parseFreePlayKey(key);
    if (board) wool += record.solved * FREE_PLAY_WOOL[board.size];
  }
  return wool;
}

/** Bugüne kadar kazanılan bütün yün */
export function earnedWool(
  user: { completedLevels: Record<string, LevelResult> },
  daily: DailyResults,
  freePlay: Record<string, FreePlayRecord>,
): number {
  return levelWool(user.completedLevels) + dailyWool(daily) + freePlayWool(freePlay);
}

/**
 * Harcanabilir yün: kazanılan eksi alınan parçaların fiyatı. Aynı parça iki kez sayılmaz,
 * listede olmayan parça düşülmez. Fiyatlar değişirse bakiye eksiye düşebilir; en az 0 gösterilir.
 */
export function woolBalance(earned: number, ownedIds: readonly string[]): number {
  let spent = 0;
  for (const id of new Set(ownedIds)) spent += meadowPrice(id) ?? 0;
  return Math.max(0, earned - spent);
}

/** Bir seviye sonucunun kazandırdığı yün: yalnızca en iyi yıldızın artışı */
export function levelWoolGain(levelId: number, previousStars: number, stars: number): number {
  if (!isWoolLevel(levelId)) return 0;
  return Math.max(0, stars - previousStars);
}
