/**
 * Çözüm anı zamanlaması
 *
 * Tahta çözülünce sonuç penceresinden önce kısa bir gösteri oynar: satırlar yukarıdan
 * aşağı sırayla zıplar, sonra keçeden yün parçacıkları yükselir. Dalganın toplam süresi
 * tahta boyundan bağımsızdır; 10x10 tahtada satırlar yalnızca daha sık aralıkla başlar.
 * Hareketi azalt açıksa yalnızca kısa bir parlama olur ve pencere daha erken açılır.
 */

/** Gösterinin toplam süresi (ms); bitince sonuç penceresi açılır */
export const CELEBRATION_MS = 1300;

/** Hareketi azalt açıkken parlamanın süresi (ms) */
export const REDUCED_CELEBRATION_MS = 450;

/** İlk satırın zıplaması ile son satırınki arasındaki süre (ms) */
export const ROW_WAVE_MS = 540;

/** Yün parçacıklarının başladığı an (ms) */
export const WOOL_START_MS = 380;

/** Yün parçacıklarının yükselme süresi (ms) */
export const WOOL_RISE_MS = 700;

/**
 * Gösteri şu an oynuyor mu: tahta çözülmüş, bu sonucun gösterisi bitmemiş ya da atlanmamış.
 * Ekran okuyucu açıksa gösteri hiç oynamaz; sonuç penceresi hemen açılır.
 */
export function isCelebrating<T>(result: T | null, celebratedResult: T | null, screenReaderOn: boolean): boolean {
  return !screenReaderOn && result !== null && celebratedResult !== result;
}

/** `row`. satırın zıplamaya başlama gecikmesi (ms); tek satırlık tahtada 0 */
export function rowDelay(row: number, size: number): number {
  if (size <= 1) return 0;
  const clamped = Math.min(Math.max(row, 0), size - 1);
  return Math.round((clamped * ROW_WAVE_MS) / (size - 1));
}

/** Yün topağının genişliğinin yüksekliğine oranı */
export const TUFT_ASPECT = 1.6;

/** Yün topağının yükselişin sonundaki büyüklüğü; başta 0,6 */
export const TUFT_END_SCALE = 1.1;

export interface WoolTuft {
  /** Tahtanın solundan yüzde */
  left: number;
  /** Tahtanın üstünden yüzde */
  top: number;
  /** Başlama gecikmesi (ms), WOOL_START_MS'e eklenir */
  delay: number;
  /** Hücre boyuna oranla parçacık boyu */
  scale: number;
}

/**
 * Yün parçacıklarının yerleri. Rastgele değil sabit: her çözümde aynı desen,
 * ekran görüntüsü ve video çekiminde de aynı görünür.
 */
export function woolTufts(count = 14): WoolTuft[] {
  return Array.from({ length: count }, (_, i) => ({
    // Sağdaki en büyük topak da 6x6 tahtanın sağ kenarından taşmasın diye en fazla yüzde 83
    left: 4 + ((i * 37) % 80),
    top: 30 + ((i * 53) % 62),
    delay: (i % 5) * 50,
    scale: 0.24 + (i % 3) * 0.06,
  }));
}
