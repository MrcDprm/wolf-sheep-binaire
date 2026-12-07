/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MEADOW_ITEMS, meadowPrice } from '../src/constants/meadow';
import type { DailyResults } from '../src/engine/dailyResults';
import { STAR_POINTS } from '../src/constants/scoring';
import { createRng } from '../src/engine/random';
import type { LevelResult } from '../src/types/game';
import { mergeLevelResult } from '../src/utils/scoring';
import {
  DAILY_WOOL,
  dailyWool,
  earnedWool,
  freePlayWool,
  isWoolLevel,
  levelWool,
  levelWoolGain,
  woolBalance,
} from '../src/utils/wool';

const level = (stars: 0 | 1 | 2 | 3, time = 60): LevelResult => ({ stars, time, hintsUsed: 0, score: STAR_POINTS[stars] });
const day = { time: 60, stars: 3 as const, hintsUsed: 0 };

test('mera: 18 parça, toplam 1600 yün, aşama toplamları karar kaydındaki gibi', () => {
  assert.equal(MEADOW_ITEMS.length, 18);
  assert.equal(new Set(MEADOW_ITEMS.map((item) => item.id)).size, 18);
  assert.equal(MEADOW_ITEMS.reduce((sum, item) => sum + item.price, 0), 1600);
  const byStage = [1, 2, 3, 4].map((stage) =>
    MEADOW_ITEMS.filter((item) => item.stage === stage).reduce((sum, item) => sum + item.price, 0),
  );
  assert.deepEqual(byStage, [160, 420, 480, 540]);
  assert.equal(meadowPrice('kaval'), 135);
  assert.equal(meadowPrice('yok'), undefined);
});

test('seviye yünü yalnızca 1-300 numaralı seviyelerin en iyi yıldızı', () => {
  assert.equal(levelWool({}), 0);
  assert.equal(levelWool({ '1': level(3), '2': level(1), '300': level(2) }), 6);
  // 300'ün dışı ve bozuk anahtarlar sayılmaz
  assert.equal(levelWool({ '0': level(3), '301': level(3), '01': level(3), abc: level(3), '1.5': level(3), '200000': level(3) }), 0);
  const all: Record<string, LevelResult> = {};
  for (let id = 1; id <= 320; id++) all[String(id)] = level(3);
  assert.equal(levelWool(all), 900);
});

test('günün bulmacası yünü: geçerli gün başına 5', () => {
  const results: DailyResults = { '2026-12-01': day, '2026-12-02': day, bozuk: day, '2026-02-30': day };
  assert.equal(dailyWool(results), 2 * DAILY_WOOL);
  assert.equal(dailyWool({}), 0);
});

test('serbest oyun yünü tahta boyuna göre; 10×10 kaydı sayılmaz', () => {
  assert.equal(
    freePlayWool({
      '6-easy': { solved: 3, bestTime: 40 },
      '8-hard': { solved: 2, bestTime: 90 },
      '10-medium': { solved: 1, bestTime: 300 },
      '08-hard': { solved: 50, bestTime: 1 },
    }),
    3 * 2 + 2 * 4,
  );
});

test('kazanılan yün üç kaynağın toplamı', () => {
  assert.equal(
    earnedWool({ completedLevels: { '1': level(3) } }, { '2026-12-01': day }, { '8-hard': { solved: 1, bestTime: 99 } }),
    3 + 5 + 4,
  );
});

test('bakiye: alınan parçalar düşülür, aynı parça bir kez, bilinmeyen sayılmaz, en az 0', () => {
  assert.equal(woolBalance(500, []), 500);
  assert.equal(woolBalance(500, ['fence', 'barn']), 500 - 40 - 70);
  assert.equal(woolBalance(500, ['fence', 'fence']), 460);
  assert.equal(woolBalance(500, ['yok']), 500);
  assert.equal(woolBalance(30, ['rainbow']), 0);
});

test('seviye sonucu yalnızca en iyi yıldız artınca yün kazandırır', () => {
  assert.equal(levelWoolGain(12, 0, 3), 3);
  assert.equal(levelWoolGain(12, 1, 3), 2);
  assert.equal(levelWoolGain(12, 3, 3), 0);
  assert.equal(levelWoolGain(12, 3, 1), 0);
  assert.equal(levelWoolGain(301, 0, 3), 0);
  assert.equal(levelWoolGain(0, 0, 3), 0);
});

test('yün veren seviye aralığı 1-300', () => {
  for (const id of [1, 150, 300]) assert.equal(isWoolLevel(id), true, String(id));
  for (const id of [0, -1, 301, 1.5, NaN, 100_000, 200_000]) assert.equal(isWoolLevel(id), false, String(id));
});

test('pencerede gösterilen yün ve puan toplama eklenen miktara eşittir', () => {
  // Store'daki kayıt adımı: önceki en iyi sonuçla birleştir, artışı göster
  const rng = createRng(2026);
  let completed: Record<string, LevelResult> = {};
  let shownWool = 0;
  let shownPoints = 0;
  for (let i = 0; i < 5000; i++) {
    const id = 1 + Math.floor(rng() * 12);
    const stars = Math.floor(rng() * 4) as 0 | 1 | 2 | 3;
    const previous = completed[String(id)];
    const merged = mergeLevelResult(previous, level(stars, 10 + Math.floor(rng() * 200)));
    shownWool += levelWoolGain(id, previous?.stars ?? 0, merged.next.stars);
    shownPoints += merged.scoreGain;
    completed = { ...completed, [String(id)]: merged.next };
    assert.equal(levelWool(completed), shownWool, `adım ${i}`);
  }
  const points = Object.values(completed).reduce((sum, result) => sum + result.score, 0);
  assert.equal(shownPoints, points);
});
