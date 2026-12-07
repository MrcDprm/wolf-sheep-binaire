/**
 * Oyun içi Sıralama ekranının verisi (saf fonksiyonlar, karar kaydı 010)
 *
 * Satırlar yerel modülden gelir (GameCenterKit.loadEntries). Dışarıdan gelen veriye körü körüne
 * güvenilmez: her alan tür ve aralık bakımından denetlenir, bozuk satır atılır. Takma adlar düz
 * metin olarak gösterilir; görünmez ve denetim karakterleri silinir, çok uzun ad kısaltılır.
 */
import { formatTime } from './scoring';

export type LeaderboardKind = 'daily' | 'freePlay';

export interface LeaderboardEntry {
  rank: number;
  displayName: string;
  score: number;
  isLocalPlayer: boolean;
}

export interface LeaderboardPage {
  /** Sıraya göre, en fazla istenen sayıda satır */
  entries: LeaderboardEntry[];
  /** Oyuncunun kendi satırı; bu sıralamada skoru yoksa null */
  local: LeaderboardEntry | null;
  /** Sıralamadaki oyuncu sayısı */
  total: number;
}

/** Ekranda gösterilen satır sayısı */
export const LEADERBOARD_PAGE_SIZE = 25;
/** Bundan uzun takma ad kısaltılır; Game Center adları zaten kısa */
export const MAX_NAME_LENGTH = 32;
/** Sıra ve skorun üst sınırı; GameKit'in 64 bit tam sayısı JavaScript'te güvenli aralıkta denetlenir */
const MAX_VALUE = Number.MAX_SAFE_INTEGER;

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isIntIn = (value: unknown, min: number, max: number): value is number =>
  Number.isSafeInteger(value) && (value as number) >= min && (value as number) <= max;

// Denetim karakterleri, yön işaretleri ve sıfır genişlikli karakterler: ad satırı bozmasın,
// başka bir adı taklit etmesin
const INVISIBLE = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g;

/** Gösterilecek takma ad; temizlendikten sonra boş kalırsa null */
export function cleanDisplayName(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  // Satır sonu ve sekme önce boşluğa döner, kalan görünmez karakterler sonra silinir
  const name = value
    .replace(/\s+/g, ' ')
    .replace(INVISIBLE, '')
    .replace(/ {2,}/g, ' ')
    .trim();
  if (name.length === 0) return null;
  // Kod noktasına göre kesilir: emoji ikiye bölünmesin
  const chars = Array.from(name);
  return chars.length > MAX_NAME_LENGTH ? `${chars.slice(0, MAX_NAME_LENGTH - 1).join('')}…` : name;
}

/** Tek satır; bozuksa null */
export function parseLeaderboardEntry(value: unknown): LeaderboardEntry | null {
  if (!isPlainObject(value)) return null;
  const { rank, score, isLocalPlayer } = value;
  const displayName = cleanDisplayName(value.displayName);
  if (!isIntIn(rank, 1, MAX_VALUE) || !isIntIn(score, 0, MAX_VALUE) || displayName === null) return null;
  return { rank, displayName, score, isLocalPlayer: isLocalPlayer === true };
}

/**
 * Yerel modülün döndürdüğü sayfa. Sayfa nesne değilse null: istek başarısız sayılır.
 * Satırlar sıraya dizilir, en fazla `count` satır. Eşit skorlu oyuncular aynı sırayı paylaşabilir.
 * Oyuncu sayısı bozuksa ya da satır sayısından azsa satır sayısı kullanılır.
 */
export function parseLeaderboardPage(value: unknown, count: number = LEADERBOARD_PAGE_SIZE): LeaderboardPage | null {
  if (!isPlainObject(value) || !Array.isArray(value.entries)) return null;

  const entries: LeaderboardEntry[] = [];
  for (const raw of value.entries) {
    const entry = parseLeaderboardEntry(raw);
    if (entry !== null) entries.push(entry);
  }
  entries.sort((a, b) => a.rank - b.rank);
  const shown = entries.slice(0, Math.max(0, count));

  const parsedLocal = value.local === undefined || value.local === null ? null : parseLeaderboardEntry(value.local);
  const local = parsedLocal === null ? null : { ...parsedLocal, isLocalPlayer: true };

  const total = isIntIn(value.total, 0, MAX_VALUE) ? value.total : 0;
  return { entries: shown, local, total: Math.max(total, shown.length, local ? 1 : 0) };
}

/**
 * Oyuncunun kendi satırı ilk satırlarda yoksa listenin altında ayrıca gösterilir. Listede olup
 * olmadığı önce yerel modülün işaretine, işaret yoksa aynı sıra ve aynı ada bakılarak anlaşılır:
 * oyuncu iki kez görünmesin.
 */
export function localRowBelow(page: LeaderboardPage): LeaderboardEntry | null {
  const { local } = page;
  if (local === null) return null;
  const listed = page.entries.some(
    (entry) => entry.isLocalPlayer || (entry.rank === local.rank && entry.displayName === local.displayName),
  );
  return listed ? null : local;
}

/**
 * Skorun oyundaki yazımı; Game Center'ın biçimine güvenilmez, iki dilde aynı görünsün.
 * Günün bulmacası süre, 01:23; serbest oyun seviye, Seviye 412.
 */
export function formatLeaderboardScore(
  kind: LeaderboardKind,
  score: number,
  levelLabel: (level: number) => string,
): string {
  return kind === 'daily' ? formatTime(score) : levelLabel(score);
}

/** Satırın başındaki harf: takma adın ilk harfi, büyük */
export function nameInitial(displayName: string): string {
  const first = Array.from(displayName)[0] ?? '?';
  return first.toLocaleUpperCase();
}
