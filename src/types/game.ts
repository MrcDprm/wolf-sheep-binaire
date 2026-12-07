// Hücre değeri: 0=Boş, 1=Kurt, 2=Koyun
export type CellValue = 0 | 1 | 2;

export interface Cell {
  row: number;
  col: number;
  value: CellValue;
  isLocked: boolean;   // başta açık verilen ya da ipucuyla açılan hücre — dokunulamaz
  hasError: boolean;   // kural ihlali işaretleyici
}

export type Grid = Cell[][];

// Sayısal grid gösterimi (algoritma içi kullanım)
export type RawGrid = CellValue[][];

export type Difficulty = 'easiest' | 'easy' | 'medium' | 'hard' | 'veryHard' | 'impossible';

/** Serbest oyunun tahta boyutları ve zorlukları; 10×10 build 6'da kalktı (karar kaydı 009) */
export type BoardSize = 6 | 8;
export type FreePlayDifficulty = 'easy' | 'medium' | 'hard';

export interface FreePlayInfo {
  /** Serbest oyun seviyesi, 1'den başlar; aynı numara her telefonda aynı bulmacadır */
  level: number;
  size: BoardSize;
  difficulty: FreePlayDifficulty;
}

export interface GameLevel {
  /**
   * 1-300 arası genel seviye numarası; günün bulmacasında 100000 + gün numarası;
   * serbest oyunda 200000 + serbest oyun seviyesi
   */
  id: number;
  difficulty: Difficulty;
  /** Zorluk içindeki sıra (1-50); günün bulmacasında 0, serbest oyunda seviye numarası */
  number: number;
  /** Başlangıç tahtası */
  puzzle: RawGrid;
  /** Tek çözüm */
  solution: RawGrid;
  /** 2 yıldız için izin verilen en fazla ipucu */
  maxHintsForPerfect: number;
  /** Seviyeyi bitirmek için süre (saniye), zorluğa göre sabit; ısınma seviyelerinde null */
  timeLimit: number | null;
  /** Günün bulmacasıysa tarihi ("2026-11-09"); seviyelerde yok */
  dailyDate?: string;
  /** Serbest oyunsa seviye, boyut ve zorluk; sonuç seviye kaydına yazılmaz */
  freePlay?: FreePlayInfo;
}

export interface LevelResult {
  stars: 0 | 1 | 2 | 3;
  time: number;       // saniye cinsinden süre
  score: number;      // yıldıza göre puan
  hintsUsed: number;
  /** Bu seviyedeki en iyi (en kısa) çözüm süresi; eski kayıtlarda yok, `time` kullanılır */
  bestTime?: number;
}

export type DayPhase = 'morning' | 'afternoon' | 'evening' | 'night';
