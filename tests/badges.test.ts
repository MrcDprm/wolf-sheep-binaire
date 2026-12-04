/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { DailyResults } from '../src/engine/dailyResults';
import {
  badgeShelf,
  badgeTier,
  currentShelfMonth,
  daysInMonth,
  monthlyBadges,
  newBadgeTier,
  nextTier,
} from '../src/utils/badges';

const solved = { time: 60, stars: 3 as const, hintsUsed: 0 };

/** Ayın ilk `count` gününü çözülmüş sayan kayıt */
function days(month: string, count: number, from = 1): DailyResults {
  const results: DailyResults = {};
  for (let d = from; d < from + count; d++) results[`${month}-${String(d).padStart(2, '0')}`] = solved;
  return results;
}

test('ayın gün sayısı artık yılları bilir', () => {
  assert.equal(daysInMonth(2026, 2), 28);
  assert.equal(daysInMonth(2028, 2), 29);
  assert.equal(daysInMonth(2026, 12), 31);
  assert.equal(daysInMonth(2026, 11), 30);
});

test('kademe sınırları: 9 gün yok, 10 bronz, 19 bronz, 20 gümüş, bütün günler altın', () => {
  assert.equal(badgeTier(0, 31), null);
  assert.equal(badgeTier(9, 31), null);
  assert.equal(badgeTier(10, 31), 'bronze');
  assert.equal(badgeTier(19, 31), 'bronze');
  assert.equal(badgeTier(20, 31), 'silver');
  assert.equal(badgeTier(30, 31), 'silver');
  assert.equal(badgeTier(31, 31), 'gold');
  assert.equal(badgeTier(28, 28), 'gold');
});

test('sıradaki kademe ve hedef gün', () => {
  assert.deepEqual(nextTier(4, 31, 27), { tier: 'bronze', target: 10 });
  assert.deepEqual(nextTier(10, 31, 21), { tier: 'silver', target: 20 });
  assert.deepEqual(nextTier(20, 30, 10), { tier: 'gold', target: 30 });
  assert.equal(nextTier(31, 31, 0), null);
});

test('kalan günler yetmeyen kademe vaat edilmez', () => {
  // 25 Aralık, bugün çözülmedi: 25-31 arası 7 gün kaldı
  assert.equal(nextTier(22, 31, 7), null);
  assert.equal(nextTier(12, 31, 7), null);
  assert.deepEqual(nextTier(13, 31, 7), { tier: 'silver', target: 20 });
  assert.deepEqual(nextTier(24, 31, 7), { tier: 'gold', target: 31 });
});

test('raf: bu ayın kalan günleri bugünün çözülüp çözülmediğine bakar', () => {
  const notYet = badgeShelf(days('2026-12', 22), '2026-12-25')[0].months[11];
  assert.equal(notYet.daysLeft, 7);
  const solvedToday = badgeShelf({ ...days('2026-12', 22), '2026-12-25': solved }, '2026-12-25')[0].months[11];
  assert.equal(solvedToday.daysLeft, 6);
  const months = badgeShelf({}, '2026-06-15')[0].months;
  assert.equal(months[4].daysLeft, 0);
  assert.equal(months[6].daysLeft, 31);
});

test('raf: sonraki yıla ait bir gün bu ayı gizlemez', () => {
  const shelf = badgeShelf({ '2027-01-01': solved, ...days('2026-12', 5) }, '2026-12-31');
  assert.equal(shelf[0].year, 2027);
  const current = currentShelfMonth(shelf);
  assert.equal(current?.year, 2026);
  assert.equal(current?.month, 12);
  assert.equal(current?.solvedDays, 5);
});

test('aylık rozetler ay ay sayılır, bozuk anahtarlar atılır', () => {
  const results: DailyResults = {
    ...days('2026-11', 12),
    ...days('2026-12', 3),
    '2026-02-30': solved,
    bozuk: solved,
  };
  assert.deepEqual(monthlyBadges(results), [
    { year: 2026, month: 11, solvedDays: 12, monthDays: 30, tier: 'bronze' },
    { year: 2026, month: 12, solvedDays: 3, monthDays: 31, tier: null },
  ]);
});

test('raf: bu yıl her zaman var, önceki yıl yalnızca çözülen gün varsa', () => {
  assert.deepEqual(
    badgeShelf({}, '2026-12-04').map((y) => y.year),
    [2026],
  );
  const shelf = badgeShelf({ ...days('2025-03', 21) }, '2026-12-04');
  assert.deepEqual(
    shelf.map((y) => y.year),
    [2026, 2025],
  );
  assert.equal(shelf[1].months.length, 12);
  assert.equal(shelf[1].months[2].tier, 'silver');
});

test('raf: geçmiş, bu ay ve gelecek aylar ayrılır', () => {
  const months = badgeShelf(days('2026-12', 4), '2026-12-04')[0].months;
  assert.equal(months[10].state, 'past');
  assert.equal(months[11].state, 'current');
  assert.equal(months[11].solvedDays, 4);
  const june = badgeShelf({}, '2026-06-15')[0].months;
  assert.equal(june[6].state, 'future');
});

test('raf: bugün bozuksa boş', () => {
  assert.deepEqual(badgeShelf(days('2026-12', 4), 'bozuk'), []);
});

test('yeni kademe yalnızca dolduğu gün bildirilir', () => {
  const ten = days('2026-12', 10);
  assert.equal(newBadgeTier(ten, '2026-12-10'), 'bronze');
  const eleven = days('2026-12', 11);
  assert.equal(newBadgeTier(eleven, '2026-12-11'), null);
  assert.equal(newBadgeTier(days('2026-12', 20), '2026-12-20'), 'silver');
  assert.equal(newBadgeTier(days('2026-02', 28), '2026-02-28'), 'gold');
});

test('yeni kademe: gün kayıtta değilse ya da anahtar bozuksa bildirilmez', () => {
  assert.equal(newBadgeTier(days('2026-12', 9), '2026-12-10'), null);
  assert.equal(newBadgeTier(days('2026-12', 10), 'bozuk'), null);
});

test('yeni kademe başka ayın günlerini saymaz', () => {
  const results = { ...days('2026-11', 25), ...days('2026-12', 1) };
  assert.equal(newBadgeTier(results, '2026-12-01'), null);
});
