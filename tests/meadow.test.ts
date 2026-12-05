/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MEADOW_ITEMS, SCENE_HEIGHT, SCENE_WIDTH } from '../src/constants/meadow';
import {
  buyMeadowItem,
  checkBuy,
  currentStage,
  isStageOpen,
  itemsOfStage,
  meadowItem,
  meadowOwnedFrom,
} from '../src/utils/meadow';
import { woolBalance } from '../src/utils/wool';
import { MEADOW_STORE_KEY, createMeadowStore } from '../src/store/meadowStore';
import type { StateStorage } from 'zustand/middleware';
import tr from '../src/i18n/tr.json';
import en from '../src/i18n/en.json';

const ids = (stage: 1 | 2 | 3 | 4) => itemsOfStage(stage).map((item) => item.id);
const upTo = (stage: 1 | 2 | 3 | 4) => [1, 2, 3, 4].filter((s) => s <= stage).flatMap((s) => ids(s as 1 | 2 | 3 | 4));

test('aşamalar: ilki hep açık, sonraki bir öncekinin bütün parçaları alınınca', () => {
  assert.equal(isStageOpen(1, []), true);
  assert.equal(isStageOpen(2, []), false);
  // Bir parça eksikse sonraki aşama kapalı kalır
  assert.equal(isStageOpen(2, ids(1).slice(1)), false);
  assert.equal(isStageOpen(2, ids(1)), true);
  assert.equal(isStageOpen(3, ids(1)), false);
  assert.equal(isStageOpen(4, upTo(3)), true);
});

test('şu anki aşama: eksiği olan ilk aşama, hepsi alınınca null', () => {
  assert.equal(currentStage([]), 1);
  assert.equal(currentStage(ids(1).slice(0, 3)), 1);
  assert.equal(currentStage(ids(1)), 2);
  assert.equal(currentStage(upTo(3)), 4);
  assert.equal(currentStage(upTo(4)), null);
});

test('alım denetimi her nedeni ayrı söyler', () => {
  assert.equal(checkBuy('fence', [], 40), 'ok');
  assert.equal(checkBuy('fence', [], 39), 'notEnough');
  assert.equal(checkBuy('fence', ['fence'], 1000), 'owned');
  assert.equal(checkBuy('barn', [], 1000), 'locked');
  assert.equal(checkBuy('barn', ids(1), 70), 'ok');
  assert.equal(checkBuy('yok', [], 1000), 'unknown');
  assert.equal(checkBuy('', [], 1000), 'unknown');
});

test('alım yeni liste döner, eskisine dokunmaz; kurala uymayan alım null', () => {
  const owned = ['fence'];
  const next = buyMeadowItem(owned, 'tree', 40);
  assert.deepEqual(next, ['fence', 'tree']);
  assert.deepEqual(owned, ['fence']);
  assert.equal(buyMeadowItem(owned, 'fence', 1000), null);
  assert.equal(buyMeadowItem(owned, 'tree', 39), null);
  assert.equal(buyMeadowItem(owned, 'windmill', 1000), null);
});

test('bütün mera sırayla tam 1600 yünle alınır, bakiye her adımda hesaplanır', () => {
  const earned = 1600;
  let owned: string[] = [];
  for (let stage = currentStage(owned); stage !== null; stage = currentStage(owned)) {
    for (const item of itemsOfStage(stage)) {
      const before = woolBalance(earned, owned);
      const next = buyMeadowItem(owned, item.id, before);
      assert.ok(next, item.id);
      owned = next;
      assert.equal(woolBalance(earned, owned), before - item.price, item.id);
    }
  }
  assert.equal(owned.length, 18);
  assert.equal(woolBalance(earned, owned), 0);
  // Bir yün eksikle son parça alınamaz
  assert.equal(buyMeadowItem(owned.slice(0, -1), owned[17], 134), null);
});

test('telefondan okunan liste: bilinmeyen ve tekrar eden kimlik atılır, sıra korunur', () => {
  assert.deepEqual(meadowOwnedFrom(undefined), []);
  assert.deepEqual(meadowOwnedFrom('fence'), []);
  assert.deepEqual(meadowOwnedFrom({ 0: 'fence' }), []);
  assert.deepEqual(meadowOwnedFrom(['tree', 'fence', 'tree', 'yok', 3, null, 'fence']), ['tree', 'fence']);
  // Aşama sırası denetlenmez: alınmış parça geri alınmaz
  assert.deepEqual(meadowOwnedFrom(['rainbow']), ['rainbow']);
});

test('her parça sahnenin içinde ve iki dilde de adı var', () => {
  for (const item of MEADOW_ITEMS) {
    assert.ok(item.x - item.w / 2 >= 0 && item.x + item.w / 2 <= SCENE_WIDTH, item.id);
    assert.ok(item.y - item.h >= 0 && item.y <= SCENE_HEIGHT, item.id);
    assert.equal(meadowItem(item.id), item);
    for (const dict of [tr, en]) {
      const name = (dict.meadow.items as Record<string, string>)[item.id];
      assert.ok(typeof name === 'string' && name.length > 0, `${item.id} adı yok`);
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

test('store: bozuk ya da yabancı kayıt temiz listeyle açılır', async () => {
  for (const raw of ['{"state": {"owned": [', '{"state": {"owned": "fence"}, "version": 1}', 'null']) {
    const { storage } = memoryStorage({ [MEADOW_STORE_KEY]: raw });
    const store = createMeadowStore(() => storage);
    await settle();
    assert.equal(store.persist.hasHydrated(), true, raw);
    assert.deepEqual(store.getState().owned, [], raw);
  }
  const stored = JSON.stringify({ state: { owned: ['tree', 'yok', 'tree', 7, 'fence'] }, version: 1 });
  const { storage } = memoryStorage({ [MEADOW_STORE_KEY]: stored });
  const store = createMeadowStore(() => storage);
  await settle();
  assert.deepEqual(store.getState().owned, ['tree', 'fence']);
});

test('store: kurala uymayan alım false döner ve hiçbir şey yazmaz; uyan alım saklanır', async () => {
  const { data, storage } = memoryStorage();
  const store = createMeadowStore(() => storage);
  await settle();
  assert.equal(store.getState().buy('fence', 39), false);
  assert.equal(store.getState().buy('barn', 1000), false);
  assert.deepEqual(store.getState().owned, []);
  assert.equal(data[MEADOW_STORE_KEY], undefined);

  assert.equal(store.getState().buy('fence', 40), true);
  // Aynı parça ikinci kez alınamaz; çift dokunuş aynı parçayı iki kez almaz
  assert.equal(store.getState().buy('fence', 1000), false);
  await settle();
  assert.deepEqual(JSON.parse(data[MEADOW_STORE_KEY]).state, { owned: ['fence'] });
});
