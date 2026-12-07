/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { StateStorage } from 'zustand/middleware';
import {
  DEFAULT_SHEEP_SKIN,
  DEFAULT_WOLF_SKIN,
  SHEEP_SKINS,
  WOLF_SKINS,
  seasonOf,
} from '../src/constants/collection';
import type { DailyResults } from '../src/engine/dailyResults';
import type { FreePlayRecord } from '../src/engine/freePlayRecords';
import { COLLECTION_STORE_KEY, createCollectionStore } from '../src/store/collectionStore';
import { collectionFrom } from '../src/store/persistedData';
import type { LevelResult } from '../src/types/game';
import {
  isUnlocked,
  shownLook,
  shownSkins,
  unlockProgress,
  unlockStats,
  unlockedSkins,
  type UnlockStats,
} from '../src/utils/unlocks';
import tr from '../src/i18n/tr.json';
import en from '../src/i18n/en.json';

const level = (stars: 0 | 1 | 2 | 3): LevelResult => ({ stars, time: 60, hintsUsed: 0, score: [0, 4, 8, 12][stars] });
const day = { time: 60, stars: 3 as const, hintsUsed: 0 };
const NONE: UnlockStats = { stars: 0, badges: 0, goldBadges: 0, freePlay: 0, freePlayLevel: 0 };

/** Ayın ilk `days` gününü çözülmüş sayar */
function month(year: number, m: number, days: number): DailyResults {
  const results: DailyResults = {};
  for (let d = 1; d <= days; d++) results[`${year}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`] = day;
  return results;
}

test('mevsim telefonun tarihinden: Aralık-Şubat kış, Mart-Mayıs ilkbahar, Haziran-Ağustos yaz, Eylül-Kasım sonbahar', () => {
  const expected = ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'];
  for (let m = 1; m <= 12; m++) {
    assert.equal(seasonOf(new Date(2026, m - 1, 15)), expected[m - 1], `ay ${m}`);
    assert.equal(seasonOf(`2026-${String(m).padStart(2, '0')}-01`), expected[m - 1], `anahtar ${m}`);
  }
  // Ayın son gününden ertesi aya geçiş
  assert.equal(seasonOf(new Date(2026, 1, 28, 23, 59)), 'winter');
  assert.equal(seasonOf(new Date(2026, 2, 1, 0, 0)), 'spring');
  assert.equal(seasonOf('bozuk'), 'winter');
});

test('görünümler karar kaydındaki gibi: beşer tane, ilki baştan açık', () => {
  assert.deepEqual(SHEEP_SKINS.map((s) => s.id), ['curly', 'merino', 'karaman', 'sakiz', 'black']);
  assert.deepEqual(WOLF_SKINS.map((s) => s.id), ['grey', 'red', 'winter', 'night', 'old']);
  assert.equal(SHEEP_SKINS[0].id, DEFAULT_SHEEP_SKIN);
  assert.equal(WOLF_SKINS[0].id, DEFAULT_WOLF_SKIN);
  assert.deepEqual(
    [...SHEEP_SKINS, ...WOLF_SKINS].map((s) => s.unlock),
    [
      { kind: 'start' },
      { kind: 'stars', count: 100 },
      { kind: 'stars', count: 300 },
      { kind: 'goldBadge' },
      { kind: 'freePlayLevel', level: 30 },
      { kind: 'start' },
      { kind: 'stars', count: 200 },
      { kind: 'badges', count: 3 },
      { kind: 'freePlay', count: 50 },
      { kind: 'stars', count: 900 },
    ],
  );
});

test('yıldızlar yalnızca 1-300 numaralı seviyelerden, bozuk anahtar sayılmaz', () => {
  const completed = { '1': level(3), '2': level(2), '300': level(1), '301': level(3), '05': level(3), '200000': level(3) };
  assert.equal(unlockStats(completed, {}, {}, 1).stars, 6);
});

test('rozetler: kademesi olan aylar sayılır, altın ayrı sayılır', () => {
  const daily = {
    ...month(2026, 9, 30), // altın: Eylül 30 gün
    ...month(2026, 10, 20), // gümüş
    ...month(2026, 11, 10), // bronz
    ...month(2026, 12, 9), // rozet yok
  };
  const stats = unlockStats({}, daily, {}, 1);
  assert.equal(stats.badges, 3);
  assert.equal(stats.goldBadges, 1);
  // Bir gün eksik ay altın değildir
  assert.equal(unlockStats({}, month(2026, 9, 29), {}, 1).goldBadges, 0);
});

test('serbest oyun: bütün boyutlar toplanır, bozuk anahtar ve kayıt sayılmaz; geçilen seviye sıradakinin bir eksiği', () => {
  const records: Record<string, FreePlayRecord> = {
    '6-easy': { solved: 4, bestTime: 50 },
    '8-hard': { solved: 3, bestTime: 300 },
    '10-easy': { solved: 2, bestTime: 200 },
    '08-hard': { solved: 99, bestTime: 1 },
    '8-medium': { solved: -5, bestTime: 1 },
    '6-hard': { solved: 1.5, bestTime: 1 },
  };
  const stats = unlockStats({}, {}, records, 8);
  assert.equal(stats.freePlay, 7);
  assert.equal(stats.freePlayLevel, 7);
  assert.equal(unlockStats({}, {}, {}, 1).freePlayLevel, 0);
  for (const bad of [0, -4, Number.NaN, 1.5]) assert.equal(unlockStats({}, {}, {}, bad).freePlayLevel, 0, String(bad));
});

test('her koşul eşikte açılır, bir eksikte kapalı kalır', () => {
  const cases: [string, UnlockStats, UnlockStats][] = [
    ['merino', { ...NONE, stars: 99 }, { ...NONE, stars: 100 }],
    ['karaman', { ...NONE, stars: 299 }, { ...NONE, stars: 300 }],
    ['sakiz', { ...NONE, badges: 5 }, { ...NONE, badges: 1, goldBadges: 1 }],
    ['black', { ...NONE, freePlay: 500, freePlayLevel: 29 }, { ...NONE, freePlayLevel: 30 }],
    ['red', { ...NONE, stars: 199 }, { ...NONE, stars: 200 }],
    ['winter', { ...NONE, badges: 2 }, { ...NONE, badges: 3 }],
    ['night', { ...NONE, freePlay: 49 }, { ...NONE, freePlay: 50 }],
    ['old', { ...NONE, stars: 899 }, { ...NONE, stars: 900 }],
  ];
  for (const [id, below, at] of cases) {
    const skin = [...SHEEP_SKINS, ...WOLF_SKINS].find((s) => s.id === id)!;
    assert.equal(isUnlocked(skin.unlock, below), false, `${id} eşiğin altında`);
    assert.equal(isUnlocked(skin.unlock, at), true, `${id} eşikte`);
  }
  // İlerleme: seviye koşulu geçilen seviye sayısına değil en yüksek seviyeye bakar
  assert.deepEqual(unlockProgress({ kind: 'freePlayLevel', level: 30 }, { ...NONE, freePlay: 40, freePlayLevel: 12 }), {
    current: 12,
    target: 30,
  });
});

test('hiç kayıt yokken yalnızca baştan açık görünümler açık', () => {
  const unlocked = unlockedSkins(NONE);
  assert.deepEqual([...unlocked.sheep], ['curly']);
  assert.deepEqual([...unlocked.wolf], ['grey']);
});

test('koşulu artık sağlanmayan seçim yerine varsayılan görünür, seçim değişmez', () => {
  const selected = { sheep: 'merino' as const, wolf: 'night' as const };
  assert.deepEqual(shownSkins(selected, unlockedSkins({ ...NONE, stars: 100, freePlay: 50 })), selected);
  assert.deepEqual(shownSkins(selected, unlockedSkins(NONE)), { sheep: 'curly', wolf: 'grey' });
  assert.deepEqual(selected, { sheep: 'merino', wolf: 'night' });
});

test('taşlarda ve koleksiyon ekranında seçili görünen: kayıtlar yüklenmeden seçim, yüklenince koşula göre', () => {
  const selected = { sheep: 'merino' as const, wolf: 'night' as const };
  // Kayıtlar yüklenmeden sayılar sıfır görünür; seçim yine de korunur
  assert.deepEqual(shownLook(false, selected, NONE), selected);
  // Kayıt kaybolunca ekranda da varsayılan seçili görünür, tahtadakiyle aynı
  assert.deepEqual(shownLook(true, selected, NONE), { sheep: 'curly', wolf: 'grey' });
  assert.deepEqual(shownLook(true, selected, { ...NONE, stars: 100, freePlay: 50 }), selected);
  // Yalnızca biri kaybolduysa yalnızca o varsayılana döner
  assert.deepEqual(shownLook(true, selected, { ...NONE, stars: 100 }), { sheep: 'merino', wolf: 'grey' });
});

test('telefondan okunan seçim: tanınmayan görünüm ve bozuk alan varsayılana döner', () => {
  const defaults = { sheepSkin: 'curly', wolfSkin: 'grey', seasonalHat: true };
  const broken = [
    null,
    undefined,
    5,
    'yazı',
    [],
    { sheepSkin: 'dragon', wolfSkin: 3, seasonalHat: 'evet' },
    // Doğru ya da yanlış sayılan ama mantıksal olmayan değer de varsayılana döner
    { seasonalHat: 0 },
    { seasonalHat: '' },
    { seasonalHat: null },
  ];
  for (const bad of broken) {
    assert.deepEqual(collectionFrom(bad), defaults);
  }
  assert.deepEqual(collectionFrom({ sheepSkin: 'black', wolfSkin: 'old', seasonalHat: false }), {
    sheepSkin: 'black',
    wolfSkin: 'old',
    seasonalHat: false,
  });
  // Koyun görünümü kurda, kurt görünümü koyuna yazılamaz
  assert.deepEqual(collectionFrom({ sheepSkin: 'grey', wolfSkin: 'curly' }), defaults);
});

test('her görünümün ve şapkanın iki dilde de adı var', () => {
  for (const dict of [tr, en]) {
    for (const skin of [...SHEEP_SKINS, ...WOLF_SKINS]) {
      assert.ok((dict.collection.skins as Record<string, string>)[skin.id], skin.id);
    }
    for (const season of ['winter', 'spring', 'summer', 'autumn']) {
      assert.ok((dict.collection.hats as Record<string, string>)[season], season);
      assert.ok((dict.collection.seasons as Record<string, string>)[season], season);
    }
  }
});

/** Bellekte duran sahte AsyncStorage */
function memoryStorage(initial: Record<string, string> = {}) {
  const data: Record<string, string> = { ...initial };
  const storage: StateStorage = {
    getItem: async (name) => data[name] ?? null,
    setItem: async (name, value) => {
      data[name] = value;
    },
    removeItem: async (name) => {
      delete data[name];
    },
  };
  return { data, storage };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

test('store: bozuk kayıt varsayılanla açılır, seçim saklanır, tanınmayan görünüm yazılmaz', async () => {
  const broken = memoryStorage({ [COLLECTION_STORE_KEY]: '{"state": {"sheepSkin": ' });
  const store = createCollectionStore(() => broken.storage);
  await settle();
  assert.equal(store.persist.hasHydrated(), true);
  assert.equal(store.getState().sheepSkin, 'curly');

  const { data, storage } = memoryStorage();
  const fresh = createCollectionStore(() => storage);
  await settle();
  fresh.getState().setSheepSkin('karaman');
  fresh.getState().setWolfSkin('dragon' as never);
  fresh.getState().toggleSeasonalHat();
  await settle();
  assert.deepEqual(JSON.parse(data[COLLECTION_STORE_KEY]).state, {
    sheepSkin: 'karaman',
    wolfSkin: 'grey',
    seasonalHat: false,
  });
});
