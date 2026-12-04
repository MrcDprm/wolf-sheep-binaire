/**
 * Serbest oyun kaydı
 *
 * Boyut ve zorluk başına ("8-hard") çözülen bulmaca sayısı, en iyi süre ve yarım bulmacanın
 * tohumu. Tahtanın kendisi yarım seviyeler kaydında durur
 * (useSavedGamesStore); burada yalnızca o bulmacayı yeniden üreten tohum tutulur.
 *
 * Telefondan okunan kayda körü körüne güvenilmez: anahtarı ya da değeri bozuk alan atılır.
 */
import { isValidSeed, parseFreePlayKey } from './freePlay';

export interface FreePlayRecord {
  solved: number;
  /** En kısa çözüm süresi (saniye) */
  bestTime: number;
}

export interface FreePlayData {
  records: Record<string, FreePlayRecord>;
  /** Yarım bulmacanın tohumu; bulmaca çözülünce silinir, sonraki açılışta yeni tohum alınır */
  seeds: Record<string, number>;
}

/** Seviye kaydıyla aynı süre sınırı: 99:59:59 */
const MAX_TIME = 359_999;
const MAX_SOLVED = 999_999;

const isIntIn = (value: unknown, min: number, max: number) =>
  Number.isInteger(value) && (value as number) >= min && (value as number) <= max;

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const EMPTY_FREE_PLAY: FreePlayData = { records: {}, seeds: {} };

/** Telefondan okunan kayıt; bozuk alanlar atılır, kayıt düz nesne değilse boş */
export function freePlayDataFrom(value: unknown): FreePlayData {
  if (!isPlainObject(value)) return EMPTY_FREE_PLAY;
  const records: Record<string, FreePlayRecord> = {};
  if (isPlainObject(value.records)) {
    for (const [key, entry] of Object.entries(value.records)) {
      if (parseFreePlayKey(key) === null || !isPlainObject(entry)) continue;
      const { solved, bestTime } = entry;
      if (isIntIn(solved, 1, MAX_SOLVED) && isIntIn(bestTime, 0, MAX_TIME)) {
        records[key] = { solved: solved as number, bestTime: bestTime as number };
      }
    }
  }
  const seeds: Record<string, number> = {};
  if (isPlainObject(value.seeds)) {
    for (const [key, seed] of Object.entries(value.seeds)) {
      if (parseFreePlayKey(key) !== null && isValidSeed(seed)) seeds[key] = seed;
    }
  }
  return { records, seeds };
}

/** Çözülen bulmacayı ekler; en iyi süre kısalırsa güncellenir */
export function addFreePlayResult(
  records: Record<string, FreePlayRecord>,
  key: string,
  time: number,
): Record<string, FreePlayRecord> {
  if (parseFreePlayKey(key) === null || !isIntIn(time, 0, MAX_TIME)) return records;
  const previous = records[key];
  return {
    ...records,
    [key]: {
      solved: Math.min(MAX_SOLVED, (previous?.solved ?? 0) + 1),
      bestTime: previous ? Math.min(previous.bestTime, time) : time,
    },
  };
}

/**
 * Bulmaca çözülünce kayıt: sonuç eklenir ve o tahtanın tohumu silinir, böylece bir
 * sonraki açılışta yeni bulmaca gelir. Diğer tahtaların yarım bulmacaları kalır.
 */
export function withSolvedPuzzle(data: FreePlayData, key: string, time: number): FreePlayData {
  const { [key]: _solved, ...seeds } = data.seeds;
  return { records: addFreePlayResult(data.records, key, time), seeds };
}
