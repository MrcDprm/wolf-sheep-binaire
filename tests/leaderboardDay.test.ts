/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MIN_DAILY_SECONDS,
  canSubmitDaily,
  dailyContext,
  dailyScore,
  periodDayKey,
  highestFreePlayLevel,
  storedScores,
} from '../src/utils/leaderboardDay';

/** Türkiye'de 5 Aralık gece yarısı: UTC 4 Aralık 21:00 */
const DEC_5 = Date.UTC(2026, 11, 4, 21, 0, 0);

test('dönemin günü Türkiye saatiyle: UTC 21:00 ertesi günün başlangıcı', () => {
  assert.equal(periodDayKey(DEC_5), '2026-12-05');
  // Türkiye'de gece yarısından bir saniye önce hala önceki gün
  assert.equal(periodDayKey(DEC_5 - 1000), '2026-12-04');
  // Yılbaşı: UTC 31 Aralık 21:00 Türkiye'de 1 Ocak
  assert.equal(periodDayKey(Date.UTC(2026, 11, 31, 21, 0, 0)), '2027-01-01');
  assert.equal(periodDayKey(Number.NaN), null);
  assert.equal(periodDayKey(Number.POSITIVE_INFINITY), null);
});

test('süre yalnızca bulmacanın günü dönemin günüyle aynıysa gönderilir', () => {
  assert.equal(canSubmitDaily('2026-12-05', DEC_5), true);
  // Dönem bitmeden önceki günün bulmacası ya da saati ileri alınmış telefonda ertesi günün bulmacası
  assert.equal(canSubmitDaily('2026-12-04', DEC_5), false);
  assert.equal(canSubmitDaily('2026-12-06', DEC_5), false);
});

test('bozuk gün anahtarı ya da dönem gönderilmez', () => {
  assert.equal(canSubmitDaily('bozuk', DEC_5), false);
  assert.equal(canSubmitDaily('2026-02-30', Date.UTC(2026, 1, 29, 21)), false);
  assert.equal(canSubmitDaily('2026-12-05', Number.NaN), false);
});

test('günlük skor: ipucusuz, en az on saniye, tam sayı', () => {
  assert.equal(dailyScore({ time: 83, hintsUsed: 0 }), 83);
  assert.equal(dailyScore({ time: MIN_DAILY_SECONDS, hintsUsed: 0 }), MIN_DAILY_SECONDS);
  assert.equal(dailyScore({ time: MIN_DAILY_SECONDS - 1, hintsUsed: 0 }), null);
  assert.equal(dailyScore({ time: 83, hintsUsed: 1 }), null);
  assert.equal(dailyScore({ time: 83.5, hintsUsed: 0 }), null);
  assert.equal(dailyScore({ time: Number.NaN, hintsUsed: 0 }), null);
});

test('skorun context alanı bulmacanın gün numarası', () => {
  assert.equal(dailyContext('1970-01-02'), 1);
  assert.equal(dailyContext('2026-12-05'), Date.UTC(2026, 11, 5) / 86_400_000);
  assert.equal(dailyContext('bozuk'), null);
});

test('girişten sonra gönderilecekler: en yüksek serbest oyun seviyesi ve yalnızca bugünün sonucu', () => {
  const today = { time: 83, stars: 3 as const, hintsUsed: 0 };
  const results = { '2026-12-04': { time: 40, stars: 3 as const, hintsUsed: 0 }, '2026-12-05': today };
  // Sıradaki seviye 413: geçilen en yüksek seviye 412
  assert.deepEqual(storedScores(413, results, '2026-12-05'), { freePlayLevel: 412, daily: today });
  // Bugün çözülmediyse dünkü sonuç gönderilmez; hiç seviye geçilmediyse seviye 0
  assert.deepEqual(storedScores(1, results, '2026-12-06'), { freePlayLevel: 0, daily: null });
});

test('en yüksek geçilen seviye sıradakinin bir eksiği; bozuk değerde 0', () => {
  assert.equal(highestFreePlayLevel(2), 1);
  assert.equal(highestFreePlayLevel(1), 0);
  for (const broken of [0, -5, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.equal(highestFreePlayLevel(broken), 0, String(broken));
  }
});
