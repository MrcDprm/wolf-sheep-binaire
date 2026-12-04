/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DAILY_ID_BASE, createDailyLevel, isDailyLevelId } from '../src/engine/daily';
import {
  BOARD_SIZES,
  FREE_PLAY_DIFFICULTIES,
  FREE_PLAY_ID_BASE,
  MAX_SEED,
  createFreePlayLevel,
  freePlayClues,
  freePlayKey,
  freePlayLevelId,
  isFreePlayLevelId,
  isValidSeed,
  newSeed,
  parseFreePlayKey,
} from '../src/engine/freePlay';
import { addFreePlayResult, freePlayDataFrom, withSolvedPuzzle } from '../src/engine/freePlayRecords';
import { countSolutions } from '../src/engine/generator';
import { solvableByLogic } from '../src/engine/solvable';

const fromDisk = (value: unknown) => JSON.parse(JSON.stringify(value));

test('açık taş sayısı karar kaydındaki gibi', () => {
  assert.equal(freePlayClues(6, 'hard'), 11);
  assert.equal(freePlayClues(8, 'hard'), 19);
  assert.equal(freePlayClues(10, 'hard'), 30);
  assert.equal(freePlayClues(6, 'easy'), 18);
  assert.equal(freePlayClues(10, 'medium'), 38);
});

test('seviye numarası: boyut ve zorluk başına tek numara', () => {
  assert.equal(freePlayLevelId(10, 'hard'), 303_000);
  assert.equal(freePlayLevelId(6, 'easy'), 261_000);
  const ids = BOARD_SIZES.flatMap((size) => FREE_PLAY_DIFFICULTIES.map((d) => freePlayLevelId(size, d)));
  assert.equal(new Set(ids).size, 9);
  for (const id of ids) {
    assert.equal(isFreePlayLevelId(id), true);
    assert.equal(isDailyLevelId(id), false);
  }
});

test('günlük ve serbest oyun numara aralıkları birbirine karışmaz', () => {
  assert.equal(isDailyLevelId(FREE_PLAY_ID_BASE - 1), true);
  assert.equal(isDailyLevelId(FREE_PLAY_ID_BASE), false);
  assert.equal(isFreePlayLevelId(FREE_PLAY_ID_BASE - 1), false);
  assert.equal(isFreePlayLevelId(FREE_PLAY_ID_BASE), true);
  assert.equal(isFreePlayLevelId(DAILY_ID_BASE), false);
  assert.equal(isFreePlayLevelId(300), false);
  assert.equal(isFreePlayLevelId(FREE_PLAY_ID_BASE + 0.5), false);
  // Yüzyıllar sonrasının günü de günlük aralıkta kalır
  assert.equal(isDailyLevelId(createDailyLevel('2199-12-31')!.id), true);
});

test('anahtar yalnızca yazıldığı biçimde okunur', () => {
  assert.equal(freePlayKey(8, 'hard'), '8-hard');
  assert.deepEqual(parseFreePlayKey('8-hard'), { size: 8, difficulty: 'hard' });
  assert.deepEqual(parseFreePlayKey('10-easy'), { size: 10, difficulty: 'easy' });
  for (const bad of ['08-hard', '7-hard', '8-easiest', '8-hard-1', '8', '', 'hard-8', ' 8-hard', 8, null, undefined]) {
    assert.equal(parseFreePlayKey(bad), null, String(bad));
  }
});

test('tohum 32 bitlik işaretsiz tam sayıdır', () => {
  assert.equal(isValidSeed(0), true);
  assert.equal(isValidSeed(MAX_SEED), true);
  for (const bad of [-1, MAX_SEED + 1, 1.5, '12', NaN, null]) assert.equal(isValidSeed(bad), false, String(bad));
  assert.equal(newSeed(2 ** 32 + 5), 5);
  assert.equal(isValidSeed(newSeed(Date.UTC(2026, 11, 4))), true);
});

test('aynı tohum aynı bulmacayı verir, farklı tohum farklı', () => {
  const a = createFreePlayLevel(8, 'medium', 12345);
  const b = createFreePlayLevel(8, 'medium', 12345);
  const c = createFreePlayLevel(8, 'medium', 12346);
  assert.deepEqual(a.puzzle, b.puzzle);
  assert.deepEqual(a.solution, b.solution);
  assert.notDeepEqual(a.puzzle, c.puzzle);
  assert.deepEqual(a.freePlay, { size: 8, difficulty: 'medium', seed: 12345 });
  assert.equal(a.id, freePlayLevelId(8, 'medium'));
  assert.equal(a.timeLimit, null);
});

test('her boyut ve zorlukta bulmaca tek çözümlü ve tahminsiz çözülebilir', () => {
  for (const size of BOARD_SIZES) {
    for (const difficulty of FREE_PLAY_DIFFICULTIES) {
      for (const seed of [1, 777, MAX_SEED]) {
        const level = createFreePlayLevel(size, difficulty, seed);
        const name = `${size}-${difficulty}-${seed}`;
        assert.equal(level.puzzle.length, size, name);
        // Çözüm kurallara uyan dolu bir tahta
        assert.equal(countSolutions(level.solution, 2), 1, name);
        assert.ok(level.solution.flat().every((v) => v !== 0), name);
        assert.equal(countSolutions(level.puzzle, 2), 1, name);
        assert.equal(solvableByLogic(level.puzzle, level.solution), true, name);
        // Açık taş sayısı en az karar kaydındaki kadar; ancak tahminsiz bulmaca çıkmazsa artar
        const clues = level.puzzle.flat().filter((v) => v !== 0).length;
        assert.ok(clues >= freePlayClues(size, difficulty), name);
        for (let r = 0; r < size; r++) {
          for (let c = 0; c < size; c++) {
            if (level.puzzle[r][c] !== 0) assert.equal(level.puzzle[r][c], level.solution[r][c], name);
          }
        }
      }
    }
  }
});

test('ilk denemesi tahmin gerektiren tohumda da tahminsiz bulmaca verilir', () => {
  // Bu tohumlarda ilk üretilen bulmaca ya tek çözümlü değil ya da tahmin istiyor (2026-12-04 ölçümü)
  const cases = [
    [6, 13],
    [6, 106],
    [8, 3],
    [8, 9],
    [10, 4],
    [10, 6],
  ] as const;
  for (const [size, seed] of cases) {
    const level = createFreePlayLevel(size, 'hard', seed);
    assert.equal(solvableByLogic(level.puzzle, level.solution), true, `${size}-hard-${seed}`);
  }
});

test('kayıt: bozuk alanlar atılır, sağlamlar kalır', () => {
  const data = freePlayDataFrom(
    fromDisk({
      records: {
        '8-hard': { solved: 3, bestTime: 125 },
        '6-easy': { solved: 0, bestTime: 10 },
        '10-medium': { solved: 2, bestTime: -1 },
        '08-hard': { solved: 1, bestTime: 50 },
        '6-hard': 'bozuk',
      },
      seeds: { '8-hard': 42, '6-easy': -1, '10-hard': 1.5, '9-hard': 7, '6-medium': MAX_SEED },
    }),
  );
  assert.deepEqual(data.records, { '8-hard': { solved: 3, bestTime: 125 } });
  assert.deepEqual(data.seeds, { '8-hard': 42, '6-medium': MAX_SEED });
  for (const bad of [null, 'bozuk', [], 5]) {
    assert.deepEqual(freePlayDataFrom(bad), { records: {}, seeds: {} }, String(bad));
  }
  assert.deepEqual(freePlayDataFrom({ records: [], seeds: null }), { records: {}, seeds: {} });
});

test('sonuç eklenir: sayı artar, en iyi süre yalnızca kısalınca değişir', () => {
  let records = addFreePlayResult({}, '8-hard', 200);
  assert.deepEqual(records['8-hard'], { solved: 1, bestTime: 200 });
  records = addFreePlayResult(records, '8-hard', 250);
  assert.deepEqual(records['8-hard'], { solved: 2, bestTime: 200 });
  records = addFreePlayResult(records, '8-hard', 150);
  assert.deepEqual(records['8-hard'], { solved: 3, bestTime: 150 });
  // Bozuk anahtar ya da süre kaydı değiştirmez
  assert.equal(addFreePlayResult(records, '8-easiest', 10), records);
  assert.equal(addFreePlayResult(records, '8-hard', -5), records);
});

test('çözülen bulmacanın tohumu silinir, diğer tahtalarınki kalır', () => {
  const data = { records: {}, seeds: { '8-hard': 11, '6-easy': 22 } };
  const next = withSolvedPuzzle(data, '8-hard', 90);
  assert.deepEqual(next.seeds, { '6-easy': 22 });
  assert.deepEqual(next.records, { '8-hard': { solved: 1, bestTime: 90 } });
  assert.deepEqual(data.seeds, { '8-hard': 11, '6-easy': 22 }, 'eski kayıt değişmez');
});
