/**
 * Serbest oyun kaydı (karar kaydı 009)
 *
 * Sıradaki seviye ile boyut ve zorluk başına ("8-hard") çözülen seviye sayısı ve en iyi süre.
 * Yarım seviyenin tahtası yarım seviyeler kaydında durur (useSavedGamesStore); seviye numarası
 * bulmacayı yeniden ürettiği için burada başka bir şey saklanmaz.
 *
 * Telefondan okunan kayda körü körüne güvenilmez: anahtarı ya da değeri bozuk alan atılır.
 * Sıradaki seviye bozuksa 1'e değil, çözülen seviyelerin toplamının bir fazlasına döner:
 * bozulan kayıt oyuncunun ilerlemesini sıfırlamaz.
 */
import { MAX_FREE_PLAY_LEVEL, isFreePlayLevel, parseFreePlayKey } from './freePlay';

export interface FreePlayRecord {
  solved: number;
  /** En kısa çözüm süresi (saniye) */
  bestTime: number;
}

export interface FreePlayData {
  /** Oyuncunun oynayacağı seviye; geçilince bir artar, atlama yok */
  nextLevel: number;
  records: Record<string, FreePlayRecord>;
}

/** Seviye kaydıyla aynı süre sınırı: 99:59:59 */
const MAX_TIME = 359_999;
const MAX_SOLVED = 999_999;

const isIntIn = (value: unknown, min: number, max: number) =>
  Number.isInteger(value) && (value as number) >= min && (value as number) <= max;

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const EMPTY_FREE_PLAY: FreePlayData = { nextLevel: 1, records: {} };

/** Bütün boyut ve zorluklarda çözülen seviyelerin toplamı */
export function totalSolved(records: Record<string, FreePlayRecord>): number {
  let total = 0;
  for (const [key, record] of Object.entries(records)) {
    if (parseFreePlayKey(key) !== null && isIntIn(record?.solved, 0, MAX_SOLVED)) total += record.solved;
  }
  return total;
}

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
  const nextLevel = isFreePlayLevel(value.nextLevel)
    ? value.nextLevel
    : Math.min(MAX_FREE_PLAY_LEVEL, totalSolved(records) + 1);
  return { nextLevel, records };
}

/**
 * Çözülen seviyeyi ekler; en iyi süre kısalırsa güncellenir. Süre tavanı aşarsa tavanda
 * sayılır: çok uzun süren bir seviye de geçilmiş olur, seviye ilerlemesi süreye takılmaz.
 */
export function addFreePlayResult(
  records: Record<string, FreePlayRecord>,
  key: string,
  rawTime: number,
): Record<string, FreePlayRecord> {
  if (parseFreePlayKey(key) === null || !Number.isInteger(rawTime) || rawTime < 0) return records;
  const time = Math.min(rawTime, MAX_TIME);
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
 * Seviye geçilince kayıt: sonuç eklenir ve sıradaki seviye bir artar. Yalnızca sıradaki
 * seviye sayılır; aynı sonuç ikinci kez gelirse ya da başka bir seviyeden gelirse kayıt
 * değişmez, seviye atlanmaz ve yün iki kez verilmez.
 */
export function withSolvedLevel(data: FreePlayData, level: number, key: string, time: number): FreePlayData {
  if (level !== data.nextLevel) return data;
  const records = addFreePlayResult(data.records, key, time);
  if (records === data.records) return data;
  return { nextLevel: Math.min(MAX_FREE_PLAY_LEVEL, level + 1), records };
}
