/**
 * Serbest oyun: numaralı, bitmeyen seviyeler (karar kaydı 009)
 *
 * Seviye n'in bulmacası n'den türetilen tohumdan üretilir: Seviye 412 her telefonda aynı
 * bulmacadır. Aynı tohumdan önce boyut ve zorluk seçilir, sonra bulmacanın tohumu çekilir.
 * İlk 5 seviye 6×6 Kolay. Sonra her seviyede altı türün hepsi çıkabilir; seviye ilerledikçe
 * Zor ve 8×8 olasılığı artar, 200. seviyede tavana ulaşır, sonrası sabit.
 *
 * Her bulmaca ipucu motoruyla tahminsiz çözülebilir. Üretici 50 denemede böyle bir bulmaca
 * bulamazsa açık taş sayısını bir artırıp 50 deneme daha yapar. Tam açık tahta da tahminsiz
 * çözüldüğü için döngü her zaman biter; tahmin gerektiren bulmaca hiç verilmez.
 */
import type { BoardSize, FreePlayDifficulty, GameLevel, RawGrid } from '../types/game';
import { carvePuzzle, generateSolution } from './generator';
import { createRng, type Rng } from './random';
import { solvableByLogic } from './solvable';

export const BOARD_SIZES: readonly BoardSize[] = [6, 8];
export const FREE_PLAY_DIFFICULTIES: readonly FreePlayDifficulty[] = ['easy', 'medium', 'hard'];

/** Serbest oyunun seviye numaraları bundan başlar; günün bulmacasının numaraları bunun altında */
export const FREE_PLAY_ID_BASE = 200_000;

/** En yüksek serbest oyun seviyesi; numara ekranda ve kayıtta makul uzunlukta kalsın */
export const MAX_FREE_PLAY_LEVEL = 999_999;

/** İlk seviyeler 6×6 Kolay: oyuncu yeni moda yumuşak girer, sonrası ağırlıklı rastgele */
export const GENTLE_START_LEVELS = 5;

/** Zorluk ve tahta boyutu olasılıkları bu seviyede tavana ulaşır */
export const RAMP_END_LEVEL = 200;

/** Başta açık verilen taşların tahtadaki hücrelere oranı */
const CLUE_RATIO: Record<FreePlayDifficulty, number> = {
  easy: 0.5,
  medium: 0.38,
  hard: 0.3,
};

/** Bir açık taş sayısında yapılan en fazla deneme */
const ATTEMPTS_PER_CLUE_COUNT = 50;

/** Seviye tohumunun karıştırma sabiti. Değişirse herkesin bütün seviyeleri değişir. */
const LEVEL_SALT = 0x4b4b_0009;

/** Açık taş sayısı: 6×6 Zor 11, 8×8 Zor 19 */
export function freePlayClues(size: BoardSize, difficulty: FreePlayDifficulty): number {
  return Math.round(size * size * CLUE_RATIO[difficulty]);
}

export function isFreePlayLevel(level: unknown): level is number {
  return Number.isInteger(level) && (level as number) >= 1 && (level as number) <= MAX_FREE_PLAY_LEVEL;
}

/** Seviyenin oyun içindeki numarası: Seviye 412 → 200412 */
export function freePlayLevelId(level: number): number {
  return FREE_PLAY_ID_BASE + level;
}

export function isFreePlayLevelId(id: number): boolean {
  return Number.isInteger(id) && id >= FREE_PLAY_ID_BASE;
}

/** Kayıt anahtarı: "8-hard". Yün ve istatistik boyut ve zorluk başına tutulur. */
export function freePlayKey(size: BoardSize, difficulty: FreePlayDifficulty): string {
  return `${size}-${difficulty}`;
}

/**
 * Anahtarı okur; kayıttan gelen bozuk anahtarda null. Yalnızca freePlayKey'in yazdığı biçim
 * kabul edilir: "08-hard" gibi bir anahtar kaydı ikiye bölmesin.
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

/**
 * Seviyenin 32 bitlik tohumu: numara sabitle karıştırılıp murmur3'ün son karıştırma
 * adımından geçirilir. Bu adım birebirdir, iki seviye aynı tohumu alamaz; yan yana
 * seviyelerin tohumları da birbirine benzemez.
 */
export function levelSeed(level: number): number {
  let h = (level ^ LEVEL_SALT) >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/** 1. seviyede 0, 200. seviye ve sonrasında 1, arası doğrusal */
function rampProgress(level: number): number {
  return Math.min(Math.max(level - 1, 0), RAMP_END_LEVEL - 1) / (RAMP_END_LEVEL - 1);
}

/** Zorlukların olasılığı: 1. seviyede 45/35/20, 200. seviyeden sonra 20/35/45 */
export function difficultyWeights(level: number): Record<FreePlayDifficulty, number> {
  const p = rampProgress(level);
  return { easy: 0.45 - 0.25 * p, medium: 0.35, hard: 0.2 + 0.25 * p };
}

/** 8×8 tahtanın olasılığı: 1. seviyede yüzde 30, 200. seviyeden sonra yüzde 60 */
export function largeBoardShare(level: number): number {
  return 0.3 + 0.3 * rampProgress(level);
}

export interface FreePlayLevelSpec {
  size: BoardSize;
  difficulty: FreePlayDifficulty;
  /** Bulmacanın üretileceği tohum */
  seed: number;
}

/** Seviyenin boyutu, zorluğu ve bulmaca tohumu; bulmaca üretmeden, hızlı */
export function freePlayLevelSpec(level: number): FreePlayLevelSpec {
  return chooseLevelSpec(level, createRng(levelSeed(level)));
}

/**
 * Seçimin kendisi. Sayı üreteci dışarıdan alınır: test aynı seviye için binlerce farklı
 * üreteçle oranların ağırlıklara uyduğunu denetler.
 */
export function chooseLevelSpec(level: number, rng: Rng): FreePlayLevelSpec {
  const weights = difficultyWeights(level);
  // Üç sayı her seviyede aynı sırayla çekilir; ilk seviyelerde de bulmaca tohumu üçüncü sayıdır
  const difficultyRoll = rng();
  const sizeRoll = rng();
  const seed = Math.floor(rng() * 4_294_967_296);
  if (level <= GENTLE_START_LEVELS) return { size: 6, difficulty: 'easy', seed };
  const difficulty: FreePlayDifficulty =
    difficultyRoll < weights.easy ? 'easy' : difficultyRoll < weights.easy + weights.medium ? 'medium' : 'hard';
  const size: BoardSize = sizeRoll < largeBoardShare(level) ? 8 : 6;
  return { size, difficulty, seed };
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

/** Seviye numarasından bulmaca. Aynı numara her telefonda aynı bulmacayı verir. */
export function createFreePlayLevel(level: number): GameLevel {
  const { size, difficulty, seed } = freePlayLevelSpec(level);
  const { puzzle, solution } = generateLogicPuzzle(size, freePlayClues(size, difficulty), createRng(seed));

  return {
    id: freePlayLevelId(level),
    difficulty,
    number: level,
    puzzle,
    solution,
    // Serbest oyunda yıldız yok; sonuç penceresi yıldız göstermez
    maxHintsForPerfect: 0,
    timeLimit: null,
    freePlay: { level, size, difficulty },
  };
}
