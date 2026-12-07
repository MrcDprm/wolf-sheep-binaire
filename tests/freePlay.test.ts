/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DAILY_ID_BASE, createDailyLevel, isDailyLevelId } from '../src/engine/daily';
import {
  FREE_PLAY_ID_BASE,
  GENTLE_START_LEVELS,
  MAX_FREE_PLAY_LEVEL,
  RAMP_END_LEVEL,
  chooseLevelSpec,
  createFreePlayLevel,
  difficultyWeights,
  freePlayClues,
  freePlayKey,
  freePlayLevelId,
  freePlayLevelSpec,
  generateLogicPuzzle,
  isFreePlayLevel,
  isFreePlayLevelId,
  largeBoardShare,
  levelSeed,
  parseFreePlayKey,
} from '../src/engine/freePlay';
import {
  EMPTY_FREE_PLAY,
  addFreePlayResult,
  freePlayDataFrom,
  totalSolved,
  withSolvedLevel,
} from '../src/engine/freePlayRecords';
import { countSolutions } from '../src/engine/generator';
import { createRng } from '../src/engine/random';
import { createSnapshot, restoreSnapshot, savedGamesFrom } from '../src/engine/savedGame';
import { buildGridFromRaw } from '../src/engine/validator';
import { solvableByLogic } from '../src/engine/solvable';
import type { FreePlayDifficulty } from '../src/types/game';

const fromDisk = (value: unknown) => JSON.parse(JSON.stringify(value));

/** Tahtayı satır satır "1010/..." biçiminde yazar */
const encode = (grid: number[][]) => grid.map((row) => row.join('')).join('/');

/** FNV-1a, 32 bit: uzun bir yazıyı teste sabitlenecek kısa bir değere indirir */
function digest(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

test('açık taş sayısı karar kaydındaki gibi', () => {
  assert.equal(freePlayClues(6, 'hard'), 11);
  assert.equal(freePlayClues(8, 'hard'), 19);
  assert.equal(freePlayClues(6, 'easy'), 18);
  assert.equal(freePlayClues(8, 'medium'), 24);
});

test('seviye numarası: 200000 artı seviye; günlük aralıkla karışmaz', () => {
  assert.equal(freePlayLevelId(1), 200_001);
  assert.equal(freePlayLevelId(412), 200_412);
  assert.equal(isFreePlayLevelId(freePlayLevelId(MAX_FREE_PLAY_LEVEL)), true);
  assert.equal(isDailyLevelId(freePlayLevelId(1)), false);
  assert.equal(isDailyLevelId(FREE_PLAY_ID_BASE - 1), true);
  assert.equal(isFreePlayLevelId(FREE_PLAY_ID_BASE - 1), false);
  assert.equal(isFreePlayLevelId(DAILY_ID_BASE), false);
  assert.equal(isFreePlayLevelId(300), false);
  assert.equal(isFreePlayLevelId(FREE_PLAY_ID_BASE + 0.5), false);
  // Yüzyıllar sonrasının günü de günlük aralıkta kalır
  assert.equal(isDailyLevelId(createDailyLevel('2199-12-31')!.id), true);
});

test('geçerli seviye 1 ile en yüksek seviye arası tam sayı', () => {
  assert.equal(isFreePlayLevel(1), true);
  assert.equal(isFreePlayLevel(MAX_FREE_PLAY_LEVEL), true);
  for (const bad of [0, -1, 1.5, MAX_FREE_PLAY_LEVEL + 1, '5', NaN, null, undefined]) {
    assert.equal(isFreePlayLevel(bad), false, String(bad));
  }
});

test('anahtar yalnızca yazıldığı biçimde okunur, 10×10 anahtarı artık geçersiz', () => {
  assert.equal(freePlayKey(8, 'hard'), '8-hard');
  assert.deepEqual(parseFreePlayKey('6-easy'), { size: 6, difficulty: 'easy' });
  for (const bad of ['10-easy', '10-hard', '08-hard', '7-hard', '8-easiest', '8-hard-1', '8', '', ' 8-hard', 8, null]) {
    assert.equal(parseFreePlayKey(bad), null, String(bad));
  }
});

test('seviye tohumu: her seviyede farklı, her çağrıda aynı, 32 bit', () => {
  const seeds = new Set<number>();
  for (let n = 1; n <= 100_000; n++) {
    const seed = levelSeed(n);
    assert.ok(Number.isInteger(seed) && seed >= 0 && seed <= 0xffff_ffff, String(n));
    seeds.add(seed);
  }
  assert.equal(seeds.size, 100_000);
  assert.equal(levelSeed(412), levelSeed(412));
  assert.notEqual(levelSeed(1), levelSeed(2));
});

test('ağırlıklar: 1. seviyede 45/35/20 ve 8×8 yüzde 30; 200 ve sonrasında 20/35/45 ve yüzde 60', () => {
  const close = (a: number, b: number) => Math.abs(a - b) < 1e-9;
  const w1 = difficultyWeights(1);
  assert.ok(close(w1.easy, 0.45) && close(w1.medium, 0.35) && close(w1.hard, 0.2));
  assert.ok(close(largeBoardShare(1), 0.3));
  for (const level of [RAMP_END_LEVEL, 1000, MAX_FREE_PLAY_LEVEL]) {
    const w = difficultyWeights(level);
    assert.ok(close(w.easy, 0.2) && close(w.medium, 0.35) && close(w.hard, 0.45), String(level));
    assert.ok(close(largeBoardShare(level), 0.6), String(level));
  }
  // Arası doğrusal ve her seviyede toplam 1; Zor ve 8×8 hiç azalmaz
  let previous = difficultyWeights(1);
  for (let level = 1; level <= 250; level++) {
    const w = difficultyWeights(level);
    assert.ok(close(w.easy + w.medium + w.hard, 1), String(level));
    assert.ok(w.hard >= previous.hard && largeBoardShare(level) >= largeBoardShare(Math.max(1, level - 1)));
    previous = w;
  }
  const middle = difficultyWeights(100);
  assert.ok(close(middle.hard, 0.2 + 0.25 * (99 / 199)));
});

test('ilk 5 seviye 6×6 Kolay, 6. seviyeden sonra ağırlıklı rastgele', () => {
  assert.equal(GENTLE_START_LEVELS, 5);
  for (let n = 1; n <= GENTLE_START_LEVELS; n++) {
    const spec = freePlayLevelSpec(n);
    assert.deepEqual([spec.size, spec.difficulty], [6, 'easy'], String(n));
  }
  // Bulmaca tohumu yine her seviyede farklı: ilk beş seviye aynı bulmaca değil
  const seeds = new Set([1, 2, 3, 4, 5].map((n) => freePlayLevelSpec(n).seed));
  assert.equal(seeds.size, 5);
  // Sonrası hep 6×6 Kolay değil
  const later = Array.from({ length: 50 }, (_, i) => freePlayLevelSpec(GENTLE_START_LEVELS + 1 + i));
  assert.ok(later.some((spec) => spec.size === 8 || spec.difficulty !== 'easy'));
});

test('seçilen boyut ve zorluk oranları ağırlıklara uyar: 6., 100. ve 200. seviyede binlerce deneme', () => {
  const runs = 20_000;
  for (const level of [GENTLE_START_LEVELS + 1, 100, 200]) {
    const counts: Record<FreePlayDifficulty, number> = { easy: 0, medium: 0, hard: 0 };
    let large = 0;
    for (let i = 0; i < runs; i++) {
      const spec = chooseLevelSpec(level, createRng(i * 7919 + level));
      counts[spec.difficulty]++;
      if (spec.size === 8) large++;
    }
    const w = difficultyWeights(level);
    for (const d of ['easy', 'medium', 'hard'] as const) {
      assert.ok(Math.abs(counts[d] / runs - w[d]) < 0.015, `${level} ${d}: ${counts[d] / runs}`);
    }
    assert.ok(Math.abs(large / runs - largeBoardShare(level)) < 0.015, `${level} 8×8: ${large / runs}`);
  }
});

test('gerçek seviyelerde de oranlar tutar: 200. seviyeden sonraki 20000 seviye', () => {
  const counts: Record<FreePlayDifficulty, number> = { easy: 0, medium: 0, hard: 0 };
  let large = 0;
  const runs = 20_000;
  for (let n = RAMP_END_LEVEL; n < RAMP_END_LEVEL + runs; n++) {
    const spec = freePlayLevelSpec(n);
    counts[spec.difficulty]++;
    if (spec.size === 8) large++;
  }
  assert.ok(Math.abs(counts.easy / runs - 0.2) < 0.015, `Kolay ${counts.easy / runs}`);
  assert.ok(Math.abs(counts.medium / runs - 0.35) < 0.015, `Orta ${counts.medium / runs}`);
  assert.ok(Math.abs(counts.hard / runs - 0.45) < 0.015, `Zor ${counts.hard / runs}`);
  assert.ok(Math.abs(large / runs - 0.6) < 0.015, `8×8 ${large / runs}`);
});

test('aynı seviye her seferinde aynı bulmaca; seviye bilgisi doğru', () => {
  const a = createFreePlayLevel(412);
  const b = createFreePlayLevel(412);
  assert.deepEqual(a, b);
  const spec = freePlayLevelSpec(412);
  assert.equal(a.id, freePlayLevelId(412));
  assert.equal(a.number, 412);
  assert.equal(a.difficulty, spec.difficulty);
  assert.deepEqual(a.freePlay, { level: 412, size: spec.size, difficulty: spec.difficulty });
  assert.equal(a.puzzle.length, spec.size);
  assert.equal(a.timeLimit, null);
  assert.notDeepEqual(createFreePlayLevel(413).puzzle, a.puzzle);
});

test('seviyeler tek çözümlü ve tahminsiz çözülebilir', () => {
  for (const n of [1, 2, 3, 30, 199, 200, 5000, MAX_FREE_PLAY_LEVEL]) {
    const level = createFreePlayLevel(n);
    const { size, difficulty } = level.freePlay!;
    assert.equal(countSolutions(level.solution, 2), 1, String(n));
    assert.ok(level.solution.flat().every((v) => v !== 0), String(n));
    assert.equal(countSolutions(level.puzzle, 2), 1, String(n));
    assert.equal(solvableByLogic(level.puzzle, level.solution), true, String(n));
    const clues = level.puzzle.flat().filter((v) => v !== 0).length;
    assert.ok(clues >= freePlayClues(size, difficulty), String(n));
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (level.puzzle[r][c] !== 0) assert.equal(level.puzzle[r][c], level.solution[r][c], String(n));
      }
    }
  }
});

test('altın test: ilk 50 seviye sürümler arasında değişmez', () => {
  // Seviye 412 herkes için aynı bulmaca olmalı; yarım seviye de yalnızca numarasıyla açılıyor.
  // Bu test kırılırsa üretim herkesin seviyelerini değiştirmiş demektir: bilerek mi, karar verilmeli.
  const kinds: string[] = [];
  const boards: string[] = [];
  for (let n = 1; n <= 50; n++) {
    const level = createFreePlayLevel(n);
    const { size, difficulty } = level.freePlay!;
    kinds.push(`${size}${difficulty[0]}`);
    boards.push(`${encode(level.puzzle)}|${encode(level.solution)}`);
  }
  assert.equal(
    kinds.join(' '),
    '6e 6e 6e 6e 6e 6e 8e 8e 6e 8m 8m 8m 6m 6m 6m 6h 6e 6h 8e 8h 6h 6e 6e 6e 6e ' +
      '6m 6m 6h 6e 8e 8m 6e 6e 6e 6e 8m 8m 8h 8m 6m 6m 6h 8e 6e 8m 8e 6e 8m 6m 6m',
  );
  assert.equal(digest(boards.join('\n')), '1e411fe5');
});

test('taş sayısında bulmaca çıkmazsa açık taş artırılır ve döngü biter', () => {
  // 6×6'da 4 açık taşla tek çözümlü bulmaca olmuyor; üretici taşı artırmak zorunda
  for (const seed of [1, 2, 3]) {
    const { puzzle, solution, clues } = generateLogicPuzzle(6, 4, createRng(seed));
    assert.ok(clues > 4, `tohum ${seed}: ${clues}`);
    assert.equal(puzzle.flat().filter((v) => v !== 0).length, clues);
    assert.equal(solvableByLogic(puzzle, solution), true);
  }
  // Tam açık tahtadan başlasa da biter
  assert.equal(generateLogicPuzzle(6, 36, createRng(9)).clues, 36);
});

test('yarım tahta aynı seviyede açılır, başka seviyede açılmaz', () => {
  const level = createFreePlayLevel(77);
  const grid = buildGridFromRaw(level.puzzle);
  const empty = grid.flat().find((cell) => !cell.isLocked)!;
  grid[empty.row][empty.col] = { ...empty, value: level.solution[empty.row][empty.col] };
  const saved = createSnapshot(level, grid, 95, 0);

  const again = restoreSnapshot(createFreePlayLevel(77), saved);
  assert.ok(again);
  assert.equal(again.elapsedSeconds, 95);
  assert.equal(again.grid[empty.row][empty.col].value, level.solution[empty.row][empty.col]);
  assert.equal(restoreSnapshot(createFreePlayLevel(78), saved), null);
});

test('build 5 serbest oyununun yarım tahtaları okunurken atılır, diğerleri kalır', () => {
  const game = { values: '0', elapsed: 1, hinted: [] };
  const games = savedGamesFrom(
    fromDisk({ '12': game, '100001': game, '200005': game, '261000': game, '283000': game, '303000': game }),
  );
  assert.deepEqual(Object.keys(games).sort(), ['100001', '12', '200005']);
  const clean = fromDisk({ '12': game });
  assert.equal(savedGamesFrom(clean), clean);
});

test('kayıt: bozuk alanlar atılır, sağlamlar kalır', () => {
  const data = freePlayDataFrom(
    fromDisk({
      nextLevel: 9,
      records: {
        '8-hard': { solved: 3, bestTime: 125 },
        '6-easy': { solved: 0, bestTime: 10 },
        '10-medium': { solved: 2, bestTime: 300 },
        '6-medium': { solved: 2, bestTime: -1 },
        '08-hard': { solved: 1, bestTime: 50 },
        '6-hard': 'bozuk',
      },
    }),
  );
  assert.deepEqual(data, { nextLevel: 9, records: { '8-hard': { solved: 3, bestTime: 125 } } });
  for (const bad of [null, 'bozuk', [], 5]) assert.deepEqual(freePlayDataFrom(bad), EMPTY_FREE_PLAY, String(bad));
  assert.deepEqual(freePlayDataFrom({ records: [] }), { nextLevel: 1, records: {} });
  // Build 5 kaydının biçimi: sıradaki seviye yok, 10×10 sayılmaz
  assert.deepEqual(freePlayDataFrom(fromDisk({ records: { '10-hard': { solved: 4, bestTime: 9 } }, seeds: { '8-hard': 1 } })), {
    nextLevel: 1,
    records: {},
  });
});

test("bozuk sıradaki seviye 1'e değil, çözülen seviyelerin bir fazlasına döner", () => {
  const records = { '6-easy': { solved: 4, bestTime: 50 }, '8-hard': { solved: 3, bestTime: 90 } };
  for (const bad of [0, -3, 1.5, '12', null, MAX_FREE_PLAY_LEVEL + 1, true]) {
    assert.equal(freePlayDataFrom(fromDisk({ nextLevel: bad, records })).nextLevel, 8, String(bad));
  }
  assert.equal(freePlayDataFrom(fromDisk({ records })).nextLevel, 8);
  assert.equal(totalSolved(records), 7);
  // Toplam tavanı aşsa da seviye tavanda kalır
  const huge = { '6-easy': { solved: 999_999, bestTime: 1 }, '8-easy': { solved: 999_999, bestTime: 1 } };
  assert.equal(freePlayDataFrom(fromDisk({ records: huge })).nextLevel, MAX_FREE_PLAY_LEVEL);
});

test('sonuç eklenir: sayı artar, en iyi süre yalnızca kısalınca değişir', () => {
  let records = addFreePlayResult({}, '8-hard', 200);
  assert.deepEqual(records['8-hard'], { solved: 1, bestTime: 200 });
  records = addFreePlayResult(records, '8-hard', 250);
  assert.deepEqual(records['8-hard'], { solved: 2, bestTime: 200 });
  records = addFreePlayResult(records, '8-hard', 150);
  assert.deepEqual(records['8-hard'], { solved: 3, bestTime: 150 });
  // Bozuk anahtar ya da süre kaydı değiştirmez
  assert.equal(addFreePlayResult(records, '10-hard', 10), records);
  assert.equal(addFreePlayResult(records, '8-hard', -5), records);
  assert.equal(addFreePlayResult(records, '8-hard', 1.5), records);
  // Tavanı aşan süre tavanda sayılır: seviye yine geçilmiş olur
  assert.deepEqual(addFreePlayResult({}, '6-easy', 400_000)['6-easy'], { solved: 1, bestTime: 359_999 });
  assert.equal(withSolvedLevel({ nextLevel: 3, records: {} }, 3, '6-easy', 400_000).nextLevel, 4);
});

test('yalnızca sıradaki seviye sayılır: seviye bir artar, ikinci sonuç ve başka seviye bir şey değiştirmez', () => {
  const start = { nextLevel: 5, records: {} };
  const passed = withSolvedLevel(start, 5, '8-hard', 90);
  assert.deepEqual(passed, { nextLevel: 6, records: { '8-hard': { solved: 1, bestTime: 90 } } });
  assert.deepEqual(start, { nextLevel: 5, records: {} }, 'eski kayıt değişmez');
  // Aynı sonuç ikinci kez gelirse yün iki kez verilmez, seviye atlanmaz
  assert.equal(withSolvedLevel(passed, 5, '8-hard', 90), passed);
  assert.equal(withSolvedLevel(passed, 9, '8-hard', 90), passed);
  // Bozuk süre seviyeyi de ilerletmez
  assert.equal(withSolvedLevel(passed, 6, '6-easy', -1), passed);
  // Tavanda kalır
  const top = { nextLevel: MAX_FREE_PLAY_LEVEL, records: {} };
  assert.equal(withSolvedLevel(top, MAX_FREE_PLAY_LEVEL, '6-easy', 30).nextLevel, MAX_FREE_PLAY_LEVEL);
});
