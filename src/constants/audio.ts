/**
 * Müzik ses düzeyi kademeleri, karar kaydı 008
 *
 * Oyuncu müziği kapatmak yerine kısabilsin diye dört kademe: Kapalı, Düşük, Orta, Yüksek.
 * Kazançlar efektlerin ve notaların belirgin şekilde altında kalır; en yüksek kademe de 0,45.
 */

/** Ayarlardaki müzik kademesi: 0 Kapalı, 1 Düşük, 2 Orta, 3 Yüksek */
export type MusicVolume = 0 | 1 | 2 | 3;

export const MUSIC_VOLUMES: readonly MusicVolume[] = [0, 1, 2, 3];

/** İlk açılışta ve eski kayıtta müzik kısık başlar */
export const DEFAULT_MUSIC_VOLUME: MusicVolume = 1;

/** Kademenin ses motoruna giden kazancı */
export const MUSIC_GAINS: Readonly<Record<MusicVolume, number>> = {
  0: 0,
  1: 0.15,
  2: 0.3,
  3: 0.45,
};

export function isMusicVolume(value: unknown): value is MusicVolume {
  return value === 0 || value === 1 || value === 2 || value === 3;
}
