/**
 * Serbest oyun: telefonda üretilen bitmeyen bulmaca
 *
 * 6×6, 8×8 ve 10×10 tahtada Kolay, Orta ve Zor. Bulmaca bir tohumdan üretilir; yarım
 * bulmaca için tahtanın kendisi değil boyut, zorluk ve tohum saklanır, açılışta aynı
 * bulmaca yeniden üretilir.
 *
 * Her bulmaca ipucu motoruyla tahminsiz çözülebilir. Üretici 50 denemede böyle bir bulmaca
 * bulamazsa açık taş sayısını bir artırıp 50 deneme daha yapar. Tam açık tahta da tahminsiz
 * çözüldüğü için döngü her zaman biter; tahmin gerektiren bulmaca hiç verilmez.
 */
import type { BoardSize, FreePlayDifficulty, GameLevel, RawGrid } from '../types/game';
import { carvePuzzle, generateSolution } from './generator';
import { createRng, type Rng } from './random';
import { solvableByLogic } from './solvable';

export const BOARD_SIZES: readonly BoardSize[] = [6, 8, 10];
export const FREE_PLAY_DIFFICULTIES: readonly FreePlayDifficulty[] = ['easy', 'medium', 'hard'];

/** Serbest oyunun seviye numaraları bundan başlar; günün bulmacasının numaraları bunun altında */
export const FREE_PLAY_ID_BASE = 200_000;

export const FREE_PLAY_DIFFICULTY_NUMBER: Record<FreePlayDifficulty, number> = {
  easy: 1,
  medium: 2,
  hard: 3,
};

/** Başta açık verilen taşların tahtadaki hücrelere oranı */
const CLUE_RATIO: Record<FreePlayDifficulty, number> = {
  easy: 0.5,
  medium: 0.38,
  hard: 0.3,
};

/** Bir açık taş sayısında yapılan en fazla deneme */
const ATTEMPTS_PER_CLUE_COUNT = 50;

/** Tohum 32 bitlik işaretsiz tam sayıdır; createRng de tohumu böyle kullanır */
export const MAX_SEED = 4_294_967_295;

/** Açık taş sayısı: 6×6 Zor 11, 8×8 Zor 19, 10×10 Zor 30 */
export function freePlayClues(size: BoardSize, difficulty: FreePlayDifficulty): number {
  return Math.round(size * size * CLUE_RATIO[difficulty]);
}

/** Boyut ve zorluk başına tek numara: her biri için tek yarım bulmaca olur. Örnek: 10×10 Zor 303000 */
export function freePlayLevelId(size: BoardSize, difficulty: FreePlayDifficulty): number {
  return FREE_PLAY_ID_BASE + size * 10_000 + FREE_PLAY_DIFFICULTY_NUMBER[difficulty] * 1_000;
}

export function isFreePlayLevelId(id: number): boolean {
  return Number.isInteger(id) && id >= FREE_PLAY_ID_BASE;
}

/** Kayıt ve bağlantı anahtarı: "8-hard" */
export function freePlayKey(size: BoardSize, difficulty: FreePlayDifficulty): string {
  return `${size}-${difficulty}`;
}

/**
 * Anahtarı okur; bağlantıdan ya da kayıttan gelen bozuk anahtarda null. Yalnızca
 * freePlayKey'in yazdığı biçim kabul edilir: "08-hard" gibi bir anahtar kaydı ikiye bölmesin.
 */
export function parseFreePlayKey(key: unknown): { size: BoardSize; difficulty: FreePlayDifficulty } | null {
  if (typeof key !== 'string') return null;
  for (const size of BOARD_SIZES) {
    for (const difficulty of FREE_PLAY_DIFFICULTIES) {
      if (key === freePlayKey(size, difficulty)) return { size, difficulty };
    }
  }
  return null;
}

export function isValidSeed(seed: unknown): seed is number {
  return Number.isInteger(seed) && (seed as number) >= 0 && (seed as number) <= MAX_SEED;
}

/** Yeni bulmaca için tohum: o anki milisaniyenin 32 bitlik karşılığı */
export function newSeed(now: number = Date.now()): number {
  return now >>> 0;
}

/**
 * Tahminsiz çözülebilen bulmaca ve çözümü. `startClues` açık taşla başlar; bir taş sayısında
 * 50 denemede bulamazsa taşı bir artırır. Tam açık tahta da tahminsiz çözüldüğü için biter.
 * Dışa açık olması test içindir: artırma yolu gerçek zorluklarda neredeyse hiç gerekmiyor.
 */
export function generateLogicPuzzle(
  size: number,
  startClues: number,
  rng: Rng,
): { puzzle: RawGrid; solution: RawGrid; clues: number } {
  const cellCount = size * size;
  for (let clues = Math.min(cellCount, startClues); ; clues = Math.min(cellCount, clues + 1)) {
    for (let attempt = 0; attempt < ATTEMPTS_PER_CLUE_COUNT; attempt++) {
      const solution = generateSolution(size, rng);
      const puzzle = carvePuzzle(solution, clues, rng);
      if (puzzle && solvableByLogic(puzzle, solution)) return { puzzle, solution, clues };
    }
  }
}

/** Tohumdan bulmaca. Aynı boyut, zorluk ve tohum her telefonda aynı bulmacayı verir. */
export function createFreePlayLevel(size: BoardSize, difficulty: FreePlayDifficulty, seed: number): GameLevel {
  const { puzzle, solution } = generateLogicPuzzle(size, freePlayClues(size, difficulty), createRng(seed));

  return {
    id: freePlayLevelId(size, difficulty),
    difficulty,
    number: 0,
    puzzle,
    solution,
    // Serbest oyunda yıldız yok; sonuç penceresi yıldız göstermez
    maxHintsForPerfect: 0,
    timeLimit: null,
    freePlay: { size, difficulty, seed },
  };
}
