/**
 * Aylık rozetler (saf fonksiyonlar)
 *
 * Bir ayda günün bulmacası 10 gün çözülünce bronz, 20 gün gümüş, ayın bütün günleri
 * çözülünce altın rozet. Rozet saklanmaz, her seferinde günün bulmacası kayıtlarından
 * hesaplanır: ayrı bir sayaç kayıtla çelişemez, 1.2'den önce çözülen günler de sayılır.
 */
import { parseDayKey } from '../engine/daily';
import type { DailyResults } from '../engine/dailyResults';

export type BadgeTier = 'bronze' | 'silver' | 'gold';

/** Bronz ve gümüş için gereken gün sayısı; altın ayın gün sayısıdır */
export const BRONZE_DAYS = 10;
export const SILVER_DAYS = 20;

/** Ayın gün sayısı; month 1-12 */
export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** Çözülen gün sayısına göre kazanılan en yüksek kademe; henüz yoksa null */
export function badgeTier(solvedDays: number, monthDays: number): BadgeTier | null {
  if (solvedDays >= monthDays) return 'gold';
  if (solvedDays >= SILVER_DAYS) return 'silver';
  if (solvedDays >= BRONZE_DAYS) return 'bronze';
  return null;
}

/**
 * Sıradaki kademe ve onun için gereken gün. Geçmiş günler oynanamadığı için ayın kalan
 * günleri yetmiyorsa null: ulaşılamayacak bir kademe vaat edilmez. Altın alındıysa da null.
 * Sıradaki kademeye yetmeyen gün ondan yüksek kademelere de yetmez.
 */
export function nextTier(
  solvedDays: number,
  monthDays: number,
  daysLeft: number,
): { tier: BadgeTier; target: number } | null {
  const next =
    solvedDays < BRONZE_DAYS
      ? { tier: 'bronze' as const, target: BRONZE_DAYS }
      : solvedDays < SILVER_DAYS
        ? { tier: 'silver' as const, target: SILVER_DAYS }
        : solvedDays < monthDays
          ? { tier: 'gold' as const, target: monthDays }
          : null;
  return next && solvedDays + daysLeft >= next.target ? next : null;
}

/** "2026-12" biçiminde ay anahtarı; gün anahtarı bozuksa null */
function monthKeyOf(dayKey: string): string | null {
  return parseDayKey(dayKey) === null ? null : dayKey.slice(0, 7);
}

/** Ay başına çözülen gün sayısı: { "2026-12": 4 }; bozuk anahtarlar sayılmaz */
function solvedByMonth(results: DailyResults): Map<string, number> {
  const counts = new Map<string, number>();
  for (const key of Object.keys(results)) {
    const month = monthKeyOf(key);
    if (month !== null) counts.set(month, (counts.get(month) ?? 0) + 1);
  }
  return counts;
}

export interface MonthBadge {
  year: number;
  /** 1-12 */
  month: number;
  solvedDays: number;
  monthDays: number;
  tier: BadgeTier | null;
}

/** En az bir gün çözülen ayların rozet durumu, eskiden yeniye */
export function monthlyBadges(results: DailyResults): MonthBadge[] {
  return [...solvedByMonth(results)]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, solvedDays]) => {
      const [year, month] = key.split('-').map(Number);
      const monthDays = daysInMonth(year, month);
      return { year, month, solvedDays, monthDays, tier: badgeTier(solvedDays, monthDays) };
    });
}

export type MonthState = 'past' | 'current' | 'future';

export interface ShelfMonth extends MonthBadge {
  state: MonthState;
  /** Bu ay içinde daha çözülebilecek gün: bugün çözülmediyse bugün de sayılır; geçmiş ayda 0 */
  daysLeft: number;
}

export interface ShelfYear {
  year: number;
  months: ShelfMonth[];
}

/**
 * İstatistikler'deki rozet rafı: yeniden eskiye yıllar, her yılda on iki ay.
 * Bu yıl her zaman vardır; önceki yıllar ancak o yıl çözülen bir gün varsa görünür.
 * Bugün bozuk bir anahtarsa raf boş döner.
 */
export function badgeShelf(results: DailyResults, today: string): ShelfYear[] {
  const todayMonth = monthKeyOf(today);
  if (todayMonth === null) return [];
  const currentYear = Number(today.slice(0, 4));
  const counts = solvedByMonth(results);
  const years = new Set<number>([currentYear]);
  for (const key of counts.keys()) years.add(Number(key.slice(0, 4)));

  return [...years]
    .sort((a, b) => b - a)
    .map((year) => ({
      year,
      months: Array.from({ length: 12 }, (_, i) => {
        const month = i + 1;
        const key = `${year}-${String(month).padStart(2, '0')}`;
        const solvedDays = counts.get(key) ?? 0;
        const monthDays = daysInMonth(year, month);
        const state: MonthState = key < todayMonth ? 'past' : key === todayMonth ? 'current' : 'future';
        const daysLeft =
          state === 'past'
            ? 0
            : state === 'future'
              ? monthDays
              : monthDays - Number(today.slice(8, 10)) + (results[today] === undefined ? 1 : 0);
        return { year, month, solvedDays, monthDays, tier: badgeTier(solvedDays, monthDays), state, daysLeft };
      }),
    }));
}

/**
 * Raftaki bu ay. İlk yıl her zaman bu yıl değildir: saat ileri alınıp sonraki yılın bir günü
 * çözüldüyse o yıl en üstte durur; bu ay bütün raf içinde aranır.
 */
export function currentShelfMonth(shelf: ShelfYear[]): ShelfMonth | undefined {
  return shelf.flatMap((year) => year.months).find((month) => month.state === 'current');
}

/**
 * Bu gün çözülünce ayın rozeti bir kademe yükseldiyse yeni kademe, yükselmediyse null.
 * `results` o günü içermelidir; sonuç penceresi rozeti yalnızca kademenin dolduğu gün gösterir.
 */
export function newBadgeTier(results: DailyResults, dayKey: string): BadgeTier | null {
  const month = monthKeyOf(dayKey);
  if (month === null || results[dayKey] === undefined) return null;
  const solved = solvedByMonth(results).get(month) ?? 0;
  const [year, monthNumber] = month.split('-').map(Number);
  const monthDays = daysInMonth(year, monthNumber);
  const after = badgeTier(solved, monthDays);
  return after !== badgeTier(solved - 1, monthDays) ? after : null;
}
