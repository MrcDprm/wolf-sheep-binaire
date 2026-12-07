/**
 * Yarım kalan seviyenin kaydı
 *
 * Oyuncu seviyeden çıkınca ya da uygulama arka plana geçince tahta, ipucuyla açılan
 * hücreler ve geçen süre telefona yazılır; seviyeye dönünce kaldığı yerden sürer.
 * Başta verilen taşlar seviyenin kendisinden bilindiği için kaydedilmez.
 *
 * Telefondan okunan kayda körü körüne güvenilmez: biçimi, başta verilen taşlarla
 * uyumu ve ipucu hücrelerinin doğruluğu denetlenir. Uymayan kayıt (bozuk dosya,
 * bulmacası değişmiş eski sürüm kaydı) yok sayılır ve seviye baştan açılır.
 */
import type { CellValue, GameLevel, Grid } from '../types/game';
import { buildGridFromRaw, rawFromGrid } from './validator';
import { isBoardComplete } from './solver';

export interface SavedGame {
  /** Hücre değerleri satır satır: "0" boş, "1" kurt, "2" koyun */
  values: string;
  /** İpucuyla açılmış hücrelerin sırası (satır * boyut + sütun) */
  hinted: number[];
  /** O ana kadar geçen süre (saniye) */
  elapsed: number;
  /**
   * Kullanılan ipucu sayısı. Yanlış taşı kaldıran ipucu hücre kilitlemediği için ayrıca tutulur;
   * bu alan olmayan eski kayıtta kilitli ipucu hücresi sayısı kullanılır.
   */
  hintsUsed?: number;
}

export interface RestoredGame {
  grid: Grid;
  elapsedSeconds: number;
  hintsUsed: number;
}

/** Kabul edilen en uzun süre: 99:59:59 (paylaşım ekranındaki sınırla aynı) */
const MAX_ELAPSED = 359_999;
/** Bir seviyede kabul edilen en fazla ipucu (36 hücre için bol bol yeter) */
const MAX_HINTS = 999;

/**
 * Build 5'in boyut ve zorluk seçimli serbest oyun numaraları: 200000 + boyut × 10000 +
 * zorluk × 1000. Numaralı seviyelerde (karar kaydı 009) bu numaralar uzak seviyelere denk
 * gelir; tahtaları o seviyelere uymaz, yer tutmasın diye okunurken atılır.
 */
const OLD_FREE_PLAY_IDS = new Set(
  [6, 8, 10].flatMap((size) => [1, 2, 3].map((difficulty) => String(200_000 + size * 10_000 + difficulty * 1_000))),
);

/**
 * Telefondan okunan kayıt listesi düz bir nesne değilse (bozuk dosya) boş liste.
 * Tek tek kayıtlar seviye açılırken restoreSnapshot ile ayrıca denetlenir.
 */
export function savedGamesFrom(value: unknown): Record<string, SavedGame> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return {};
  const games = value as Record<string, SavedGame>;
  if (!Object.keys(games).some((key) => OLD_FREE_PLAY_IDS.has(key))) return games;
  return Object.fromEntries(Object.entries(games).filter(([key]) => !OLD_FREE_PLAY_IDS.has(key)));
}

/** Tahtanın anlık kaydı */
export function createSnapshot(
  level: GameLevel,
  grid: Grid,
  elapsedSeconds: number,
  hintsUsed?: number,
): SavedGame {
  const size = level.puzzle.length;
  const hinted: number[] = [];
  for (const cell of grid.flat()) {
    if (cell.isLocked && level.puzzle[cell.row][cell.col] === 0) {
      hinted.push(cell.row * size + cell.col);
    }
  }
  return {
    values: grid.flat().map((cell) => cell.value).join(''),
    hinted,
    elapsed: elapsedSeconds,
    hintsUsed: hintsUsed ?? hinted.length,
  };
}

/**
 * Kaydı denetleyip tahtayı geri kurar. Kayıt geçersizse ya da tahta zaten çözülmüşse null.
 * Kullanılan ipucu sayısı kayıttan gelir (en az kilitli ipucu hücresi kadar olmalı).
 */
export function restoreSnapshot(level: GameLevel, saved: unknown): RestoredGame | null {
  if (typeof saved !== 'object' || saved === null) return null;
  const { values, hinted, elapsed, hintsUsed } = saved as Partial<Record<keyof SavedGame, unknown>>;

  const size = level.puzzle.length;
  const cellCount = size * size;
  if (typeof values !== 'string' || !new RegExp(`^[012]{${cellCount}}$`).test(values)) return null;
  if (!Number.isInteger(elapsed) || (elapsed as number) < 0 || (elapsed as number) > MAX_ELAPSED) {
    return null;
  }
  if (!Array.isArray(hinted) || new Set(hinted).size !== hinted.length) return null;

  const valueAt = (index: number) => Number(values[index]) as CellValue;
  const puzzleAt = (index: number) => level.puzzle[Math.floor(index / size)][index % size];
  const solutionAt = (index: number) => level.solution[Math.floor(index / size)][index % size];

  // Başta verilen taşlar yerinde olmalı
  for (let i = 0; i < cellCount; i++) {
    if (puzzleAt(i) !== 0 && valueAt(i) !== puzzleAt(i)) return null;
  }
  // İpucu hücresi: boş verilmiş bir hücre ve içinde çözümdeki değer
  for (const index of hinted) {
    if (!Number.isInteger(index) || index < 0 || index >= cellCount) return null;
    if (puzzleAt(index) !== 0 || valueAt(index) !== solutionAt(index)) return null;
  }

  const hintedSet = new Set(hinted as number[]);
  const grid: Grid = buildGridFromRaw(level.puzzle).map((row) =>
    row.map((cell) => {
      const index = cell.row * size + cell.col;
      return cell.isLocked
        ? cell
        : { ...cell, value: valueAt(index), isLocked: hintedSet.has(index) };
    }),
  );

  // Çözülmüş tahta yarım kalmış sayılmaz (bitince kayıt silinir; buraya gelmemeli)
  if (isBoardComplete(rawFromGrid(grid), level.solution)) return null;

  // Eski kayıtta alan yok: kilitli ipucu hücresi kadar; varsa en az o kadar olmalı
  if (hintsUsed === undefined) return { grid, elapsedSeconds: elapsed as number, hintsUsed: hinted.length };
  if (!Number.isInteger(hintsUsed) || (hintsUsed as number) < hinted.length || (hintsUsed as number) > MAX_HINTS) {
    return null;
  }
  return { grid, elapsedSeconds: elapsed as number, hintsUsed: hintsUsed as number };
}
