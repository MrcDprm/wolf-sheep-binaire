/**
 * Game Center'a hangi skorların gönderileceği (saf fonksiyonlar, karar kaydı 006)
 *
 * Günün bulmacası telefonun yerel tarihiyle değişir; Game Center'ın günlük sıralaması ise
 * dünyanın her yerinde aynı anda yenilenir. Sıralamanın dönemi Türkiye saatiyle gece yarısı,
 * yani UTC 21:00'de başlar. Bir süre yalnızca bulmacanın günü, dönemin Türkiye saatine göre
 * günüyle aynıysa gönderilir; böylece aynı dönemde herkes aynı bulmacanın süresiyle yarışır.
 * Dönemin başlangıcı telefonun saatinden değil GameKit'ten gelir: saati ileri alıp ertesi
 * günün bulmacasını önceden çözen oyuncunun süresi gönderilmez.
 */
import { dayKeyOf, parseDayKey } from '../engine/daily';
import type { DailyResult, DailyResults } from '../engine/dailyResults';
import type { LevelResult } from '../types/game';

const DAY_MS = 86_400_000;
/** Türkiye saati yaz kış UTC+3 */
const TURKEY_OFFSET_MS = 3 * 3_600_000;
/** Bundan kısa günlük süreler gönderilmez; elle çözülemeyecek kadar kısa bir süre değiştirilmiş uygulama izidir */
export const MIN_DAILY_SECONDS = 10;

/** Dönemin başladığı an Türkiye saatiyle hangi gün; geçersiz anda null */
export function periodDayKey(periodStart: number): string | null {
  if (!Number.isFinite(periodStart)) return null;
  return dayKeyOf(Math.floor((periodStart + TURKEY_OFFSET_MS) / DAY_MS));
}

/**
 * Bulmacanın süresi şu anki sıralama dönemine gönderilebilir mi. periodDayKey her zaman
 * geçerli bir anahtar verir; bozuk anahtar ona eşit olamayacağı için ayrıca denetlenmez.
 */
export function canSubmitDaily(puzzleDayKey: string, periodStart: number): boolean {
  return periodDayKey(periodStart) === puzzleDayKey;
}

/**
 * Günlük sıralamaya gidecek skor: saniye, düşük iyi. İpucu kullanılan, çok kısa ya da
 * bozuk süreli çözüm gönderilmez, null döner.
 */
export function dailyScore(result: Pick<LevelResult, 'time' | 'hintsUsed'>): number | null {
  if (result.hintsUsed !== 0) return null;
  if (!Number.isSafeInteger(result.time) || result.time < MIN_DAILY_SECONDS) return null;
  return result.time;
}

/** Skorun context alanı: bulmacanın gün numarası; sıralamada yanlış güne ait skor ayırt edilir */
export function dailyContext(puzzleDayKey: string): number | null {
  return parseDayKey(puzzleDayKey);
}

/**
 * Girişten sonra bir kez gönderilecek kayıtlı skorlar (karar kaydı 010): geçilen en yüksek
 * serbest oyun seviyesi ve bugünün günlük sonucu. Seviyeler sırayla oynandığı için en yüksek
 * geçilen seviye sıradakinin bir eksiği; hiç geçilmediyse 0, gönderilmez. Bugünün sonucu
 * gönderilirken yine dailyScore ve gün denetiminden geçer.
 */
export function storedScores(
  nextFreePlayLevel: number,
  dailyResults: DailyResults,
  today: string,
): { freePlayLevel: number; daily: DailyResult | null } {
  return { freePlayLevel: highestFreePlayLevel(nextFreePlayLevel), daily: dailyResults[today] ?? null };
}

/** Sıradaki seviyeden geçilen en yüksek seviye; bozuk değerde 0 */
export function highestFreePlayLevel(nextFreePlayLevel: number): number {
  return Number.isSafeInteger(nextFreePlayLevel) && nextFreePlayLevel > 1 ? nextFreePlayLevel - 1 : 0;
}
