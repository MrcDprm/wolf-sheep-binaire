/**
 * Günün bulmacası için metin paylaşımı
 *
 * Görsel kartın yanında, mesajlaşma uygulamalarında tek dokunuşla gönderilecek kısa bir metin.
 * Bulmacanın cevabı metne girmez: hayvan satırı süstür, her gün aynıdır.
 * Örnek:
 *   Koyun & Kurt · 3 Aralık · Zor
 *   ⏱️ 01:23 · 💡 0 · 🔥 12 gün
 *   🐑🐺🐑🐺🐑🐺
 *   https://apps.apple.com/app/id6829908940
 */
import { dailyDifficulty, parseDayKey } from '../engine/daily';
import { formatDays } from './dailyText';
import { formatTime } from './scoring';

type Translate = (key: string, vars?: Record<string, string | number>) => string;

/** Mağaza bağlantısı; dil ve ülke eki yok, App Store telefonun ülkesine yönlendirir */
export const APP_STORE_URL = 'https://apps.apple.com/app/id6829908940';

/** Kronometre; arkasındaki görünmez işaret onu her telefonda renkli emoji olarak çizdirir */
const STOPWATCH = '\u23F1\uFE0F';

/** Cevaptan bağımsız, her gün aynı süs satırı */
export const ANIMAL_ROW = '🐑🐺🐑🐺🐑🐺';

export interface DailyShare {
  /** Gün anahtarı, ör. "2026-12-03" */
  dateKey: string;
  /** Çözüm süresi (saniye) */
  time: number;
  hintsUsed: number;
  /** Bugünle birlikte seri (gün) */
  streak: number;
}

/** Paylaşılacak metin; gün anahtarı bozuksa null */
export function dailyShareText({ dateKey, time, hintsUsed, streak }: DailyShare, t: Translate): string | null {
  const day = parseDayKey(dateKey);
  if (day === null) return null;
  const [, month, date] = dateKey.split('-').map(Number);
  const heading = [
    t('app.name'),
    t('share.textDate', { day: date, month: t(`calendar.months.${month - 1}`) }),
    t(`difficulty.${dailyDifficulty(day)}`),
  ].join(' · ');
  const facts = `${STOPWATCH} ${formatTime(time)} · 💡 ${hintsUsed} · 🔥 ${formatDays(streak, t)}`;
  return [heading, facts, ANIMAL_ROW, APP_STORE_URL].join('\n');
}

/**
 * Günün bulmacası sonucundan paylaşım ekranına giden bağlantı.
 * Ekranı açan her yer bunu kullanır: ipucu sayısı bağlantıdan düşerse ekran onu 0 sayar
 * ve oyuncu kullanmadığı bir sonucu paylaşır.
 */
export function dailyShareHref({ dateKey, time, hintsUsed, streak }: DailyShare, stars: number): `/share-result?${string}` {
  const query = Object.entries({ daily: dateKey, stars, time, hints: hintsUsed, streak })
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join('&');
  return `/share-result?${query}`;
}
