/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LEADERBOARD_PAGE_SIZE,
  MAX_NAME_LENGTH,
  cleanDisplayName,
  formatLeaderboardScore,
  localRowBelow,
  nameInitial,
  parseLeaderboardEntry,
  parseLeaderboardPage,
} from '../src/utils/leaderboardPage';

const row = (rank: number, displayName = `Oyuncu ${rank}`, score = 100 - rank, isLocalPlayer = false) => ({
  rank,
  displayName,
  score,
  isLocalPlayer,
});

test('sağlam sayfa olduğu gibi okunur', () => {
  const page = parseLeaderboardPage({ entries: [row(1), row(2)], local: row(2), total: 40 });
  assert.deepEqual(page, {
    entries: [row(1), row(2)],
    local: { ...row(2), isLocalPlayer: true },
    total: 40,
  });
});

test('sayfa nesne değilse ya da satır dizisi yoksa istek başarısız sayılır', () => {
  for (const bad of [null, undefined, 'liste', 42, [], { entries: 'yok' }, { total: 3 }]) {
    assert.equal(parseLeaderboardPage(bad), null, JSON.stringify(bad));
  }
});

test('bozuk satırlar atılır, sağlamlar kalır', () => {
  const page = parseLeaderboardPage({
    entries: [
      row(1),
      null,
      'satır',
      { ...row(2), rank: 0 },
      { ...row(3), rank: 2.5 },
      { ...row(4), rank: '4' },
      { ...row(5), score: -1 },
      { ...row(6), score: Number.NaN },
      { ...row(7), score: 2 ** 60 },
      { ...row(8), displayName: 42 },
      { ...row(9), displayName: '   ' },
      { ...row(10), isLocalPlayer: 'evet' },
    ],
    total: 12,
  });
  // isLocalPlayer yalnızca true ise doğru sayılır; başka değerde satır atılmaz, işaret düşer
  assert.deepEqual(page?.entries, [row(1), row(10)]);
});

test('satırlar sıraya dizilir ve sayfa boyutunda kesilir; eşit sıralar kalır', () => {
  const many = Array.from({ length: 40 }, (_, i) => row(40 - i));
  const page = parseLeaderboardPage({ entries: many, total: 40 });
  assert.equal(page?.entries.length, LEADERBOARD_PAGE_SIZE);
  assert.deepEqual(
    page?.entries.map((e) => e.rank),
    Array.from({ length: LEADERBOARD_PAGE_SIZE }, (_, i) => i + 1),
  );
  const tied = parseLeaderboardPage({ entries: [row(1, 'A'), row(1, 'B'), row(3, 'C')], total: 3 });
  assert.deepEqual(tied?.entries.map((e) => e.displayName), ['A', 'B', 'C']);
});

test('oyuncu sayısı bozuksa ya da satırlardan azsa satır sayısı kullanılır', () => {
  assert.equal(parseLeaderboardPage({ entries: [row(1), row(2)], total: 'çok' })?.total, 2);
  assert.equal(parseLeaderboardPage({ entries: [row(1), row(2)], total: 1 })?.total, 2);
  assert.equal(parseLeaderboardPage({ entries: [], total: -4 })?.total, 0);
  // Yalnızca kendi satırı olan sayfada en az bir oyuncu var
  assert.equal(parseLeaderboardPage({ entries: [], local: row(30) })?.total, 1);
});

test('kendi satırı bozuksa yok sayılır, varsa her zaman oyuncunun kendisi', () => {
  assert.equal(parseLeaderboardPage({ entries: [], local: { rank: 'bir' }, total: 0 })?.local, null);
  assert.equal(parseLeaderboardPage({ entries: [], local: null, total: 0 })?.local, null);
  assert.equal(parseLeaderboardPage({ entries: [], local: row(7), total: 9 })?.local?.isLocalPlayer, true);
});

test('takma ad: görünmez karakterler silinir, boşluklar sadeleşir, uzun ad kısalır', () => {
  // Yön işareti ve sıfır genişlikli boşluk başka bir adı taklit etmesin
  const rlo = String.fromCharCode(0x202e);
  const zwsp = String.fromCharCode(0x200b);
  const newline = String.fromCharCode(10);
  assert.equal(cleanDisplayName(`  Ay${zwsp}se${rlo}  `), 'Ayse');
  assert.equal(cleanDisplayName(`Kuzu${newline}${newline}Kurt`), 'Kuzu Kurt');
  assert.equal(cleanDisplayName(zwsp), null);
  assert.equal(cleanDisplayName(undefined), null);

  const long = cleanDisplayName('a'.repeat(80));
  assert.equal(Array.from(long ?? '').length, MAX_NAME_LENGTH);
  assert.ok(long?.endsWith('…'));
  // Emoji ikiye bölünmez: kesme kod noktasına göre
  const sheep = String.fromCodePoint(0x1f411);
  const emoji = cleanDisplayName(sheep.repeat(40)) ?? '';
  assert.equal(Array.from(emoji).length, MAX_NAME_LENGTH);
  assert.equal(Array.from(emoji)[0], sheep);
});

test('HTML gibi görünen ad düz metin olarak kalır', () => {
  assert.equal(parseLeaderboardEntry(row(1, '<b>Kurt</b>'))?.displayName, '<b>Kurt</b>');
});

test('kendi satırı listede yoksa altta gösterilir, varsa ikinci kez gösterilmez', () => {
  const me = { ...row(40, 'Mert'), isLocalPlayer: true };
  assert.deepEqual(localRowBelow({ entries: [row(1), row(2)], local: me, total: 50 }), me);
  assert.equal(localRowBelow({ entries: [row(1), me], local: me, total: 50 }), null);
  // Modül işareti koymasa da aynı sıra ve aynı ad listede ise
  assert.equal(localRowBelow({ entries: [row(1), row(40, 'Mert')], local: me, total: 50 }), null);
  // Aynı sırada başka bir oyuncu: eşitlik, kendi satırı yine gösterilir
  assert.deepEqual(localRowBelow({ entries: [row(40, 'Ayse')], local: me, total: 50 }), me);
  assert.equal(localRowBelow({ entries: [row(1)], local: null, total: 1 }), null);
});

test('skor oyunun biçimiyle yazılır', () => {
  const level = (n: number) => `Seviye ${n}`;
  assert.equal(formatLeaderboardScore('daily', 83, level), '01:23');
  assert.equal(formatLeaderboardScore('daily', 3725, level), '62:05');
  assert.equal(formatLeaderboardScore('freePlay', 412, level), 'Seviye 412');
});

test('satır başındaki harf takma adın ilk harfi', () => {
  assert.equal(nameInitial('ışık'), 'I');
  assert.equal(nameInitial('mert'), 'M');
  const sheep = String.fromCodePoint(0x1f411);
  assert.equal(nameInitial(`${sheep}kuzu`), sheep);
});
