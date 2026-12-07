/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_FREE_PLAY_LEVEL } from '../src/engine/freePlay';
import {
  LEADERBOARD_IDS,
  SUBMIT_WAIT_MS,
  createGameCenter,
  type GameCenterNative,
} from '../src/services/gameCenterClient';
import { LEADERBOARD_PAGE_SIZE } from '../src/utils/leaderboardPage';

/** Türkiye'de 5 Aralık gece yarısı: UTC 4 Aralık 21:00 */
const DEC_5 = Date.UTC(2026, 11, 4, 21, 0, 0);
const DEC_5_DAY = Date.UTC(2026, 11, 5) / 86_400_000;
const clean = { time: 83, hintsUsed: 0 };
const PAGE = {
  entries: [
    { rank: 1, displayName: 'Ayse', score: 41, isLocalPlayer: false },
    { rank: 2, displayName: 'Mert', score: 52, isLocalPlayer: true },
  ],
  local: { rank: 2, displayName: 'Mert', score: 52, isLocalPlayer: true },
  total: 2,
};

/** Sahte yerel modül: çağrıları kaydeder, cevapları ayarlanır */
function fakeNative(
  options: { signedIn?: boolean; signInResult?: boolean; period?: number | null; fail?: boolean; page?: unknown } = {},
) {
  const calls: string[] = [];
  const scores: [number, number, string][] = [];
  let signedIn = options.signedIn ?? true;
  const fail = () => {
    if (options.fail) throw new Error('GameKit hatası');
  };
  const native: GameCenterNative = {
    isSignedIn: () => {
      fail();
      return signedIn;
    },
    signIn: async (interactive) => {
      calls.push(interactive ? 'signIn' : 'signInSilently');
      fail();
      signedIn = options.signInResult ?? true;
      return signedIn;
    },
    submitScore: async (score, context, id) => {
      fail();
      scores.push([score, context, id]);
      return true;
    },
    currentPeriodStart: async (id) => {
      calls.push(`period:${id}`);
      fail();
      return options.period === undefined ? DEC_5 : options.period;
    },
    loadEntries: async (id, count) => {
      calls.push(`entries:${id}:${count}`);
      fail();
      return options.page === undefined ? PAGE : options.page;
    },
    showLeaderboard: async (id) => {
      calls.push(`show:${id}`);
      fail();
      return true;
    },
  };
  return { native, calls, scores };
}

test('modül yoksa her şey sessizce boş döner', async () => {
  const gc = createGameCenter(null);
  assert.equal(gc.available, false);
  assert.equal(gc.isSignedIn(), false);
  assert.equal(await gc.signIn(), false);
  assert.equal(await gc.showLeaderboard('daily'), false);
  assert.equal(await gc.currentDailyPeriod(), null);
  assert.equal(await gc.submitDailyTime('2026-12-05', clean), false);
  assert.equal(await gc.submitFreePlayLevel(12), false);
  assert.equal(await gc.loadEntries('daily'), null);
});

test('günlük süre doğru sıralamaya, gün numarasıyla gönderilir', async () => {
  const { native, calls, scores } = fakeNative();
  const gc = createGameCenter(native);
  assert.equal(await gc.submitDailyTime('2026-12-05', clean), true);
  assert.deepEqual(scores, [[83, DEC_5_DAY, LEADERBOARD_IDS.daily]]);
  // Gün denetimi dönemi GameKit'ten okur
  assert.deepEqual(calls, [`period:${LEADERBOARD_IDS.daily}`]);
});

test('kurallara uymayan günlük süre gönderilmez', async () => {
  const { native, scores } = fakeNative();
  const gc = createGameCenter(native);
  // Önceki günün bulmacası, ipucu, çok kısa süre, bozuk anahtar
  assert.equal(await gc.submitDailyTime('2026-12-04', clean), false);
  assert.equal(await gc.submitDailyTime('2026-12-05', { time: 83, hintsUsed: 2 }), false);
  assert.equal(await gc.submitDailyTime('2026-12-05', { time: 4, hintsUsed: 0 }), false);
  assert.equal(await gc.submitDailyTime('bozuk', clean), false);
  assert.deepEqual(scores, []);
});

test('girilmemişken ya da dönem okunamazsa gönderilmez, giriş istenmez', async () => {
  const out = fakeNative({ signedIn: false });
  assert.equal(await createGameCenter(out.native).submitDailyTime('2026-12-05', clean), false);
  assert.equal(await createGameCenter(out.native).submitFreePlayLevel(12), false);
  assert.equal(await createGameCenter(out.native).loadEntries('freePlay'), null);
  assert.deepEqual(out.calls, []);
  assert.deepEqual(out.scores, []);

  const noPeriod = fakeNative({ period: null });
  assert.equal(await createGameCenter(noPeriod.native).submitDailyTime('2026-12-05', clean), false);
  assert.deepEqual(noPeriod.scores, []);
});

test('serbest oyun seviyesi: 1 ile son seviye arasındaki tam sayı gönderilir', async () => {
  const { native, scores } = fakeNative();
  const gc = createGameCenter(native);
  assert.equal(await gc.submitFreePlayLevel(412), true);
  assert.equal(await gc.submitFreePlayLevel(MAX_FREE_PLAY_LEVEL), true);
  for (const bad of [0, -3, 1.5, Number.NaN, MAX_FREE_PLAY_LEVEL + 1]) {
    assert.equal(await gc.submitFreePlayLevel(bad), false, String(bad));
  }
  assert.deepEqual(scores, [
    [412, 0, LEADERBOARD_IDS.freePlay],
    [MAX_FREE_PLAY_LEVEL, 0, LEADERBOARD_IDS.freePlay],
  ]);
});

test('sıralama kimlikleri App Store Connect ile aynı', () => {
  assert.deepEqual(LEADERBOARD_IDS, { daily: 'daily_time', freePlay: 'free_play_level' });
});

test('satırlar doğru sıralamadan, sayfa boyutuyla istenir ve denetlenir', async () => {
  const { native, calls } = fakeNative();
  const page = await createGameCenter(native).loadEntries('freePlay');
  assert.deepEqual(calls, [`entries:${LEADERBOARD_IDS.freePlay}:${LEADERBOARD_PAGE_SIZE}`]);
  assert.deepEqual(page, PAGE);
});

test('satırlar: modül null, bozuk sayfa ya da hata dönerse null; girilmemişken istenmez', async () => {
  assert.equal(await createGameCenter(fakeNative({ page: null }).native).loadEntries('daily'), null);
  assert.equal(await createGameCenter(fakeNative({ page: 'liste' }).native).loadEntries('daily'), null);
  const failing = fakeNative();
  failing.native.loadEntries = async () => {
    throw new Error('GameKit hatası');
  };
  assert.equal(await createGameCenter(failing.native).loadEntries('daily'), null);
  const out = fakeNative({ signedIn: false });
  assert.equal(await createGameCenter(out.native).loadEntries('daily'), null);
  assert.deepEqual(out.calls, []);
});

test('sıralama önce girişi ister; giriş reddedilirse açılmaz', async () => {
  const yes = fakeNative({ signedIn: false });
  assert.equal(await createGameCenter(yes.native).showLeaderboard('freePlay'), true);
  assert.deepEqual(yes.calls, ['signIn', `show:${LEADERBOARD_IDS.freePlay}`]);

  const no = fakeNative({ signedIn: false, signInResult: false });
  assert.equal(await createGameCenter(no.native).showLeaderboard('daily'), false);
  assert.deepEqual(no.calls, ['signIn']);

  // Girmiş oyuncuya giriş yeniden sorulmaz
  const already = fakeNative();
  assert.equal(await createGameCenter(already.native).showLeaderboard('daily'), true);
  assert.deepEqual(already.calls, [`show:${LEADERBOARD_IDS.daily}`]);
});

test('sessiz giriş ekran açmadan dener; girmiş oyuncuda modüle hiç gitmez', async () => {
  const out = fakeNative({ signedIn: false });
  assert.equal(await createGameCenter(out.native).signInSilently(), true);
  assert.deepEqual(out.calls, ['signInSilently']);

  const refused = fakeNative({ signedIn: false, signInResult: false });
  assert.equal(await createGameCenter(refused.native).signInSilently(), false);

  const already = fakeNative();
  assert.equal(await createGameCenter(already.native).signInSilently(), true);
  assert.deepEqual(already.calls, []);
  assert.equal(await createGameCenter(null).signInSilently(), false);
});

test('yerel modül hata fırlatırsa uygulama etkilenmez', async () => {
  const gc = createGameCenter(fakeNative({ fail: true }).native);
  assert.equal(gc.isSignedIn(), false);
  assert.equal(await gc.signIn(), false);
  assert.equal(await gc.signInSilently(), false);
  assert.equal(await gc.showLeaderboard('daily'), false);
  assert.equal(await gc.submitDailyTime('2026-12-05', clean), false);
});

test('yerel modül tuhaf değer dönerse güvenilmez', async () => {
  const { native } = fakeNative();
  native.currentPeriodStart = async () => 'dün' as unknown as number;
  native.signIn = async () => 'evet' as unknown as boolean;
  native.isSignedIn = () => false;
  const gc = createGameCenter(native);
  assert.equal(await gc.signIn(), false);
  native.isSignedIn = () => true;
  assert.equal(await gc.currentDailyPeriod(), null);
  assert.equal(await gc.submitDailyTime('2026-12-05', clean), false);
});

test('satırlar istenmeden önce süren skor gönderimi beklenir', async () => {
  const { native, calls } = fakeNative();
  let finish: (value: boolean) => void = () => undefined;
  native.submitScore = (score) => {
    calls.push(`submit:${score}`);
    return new Promise<boolean>((resolve) => {
      finish = resolve;
    });
  };
  // Bekleme süresi hiç dolmasın: satırlar yalnızca gönderim bitince istenmeli
  const gc = createGameCenter(native, () => new Promise<void>(() => undefined));
  const sent = gc.submitFreePlayLevel(412);
  const page = gc.loadEntries('freePlay');
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.deepEqual(calls, ['submit:412']);
  finish(true);
  assert.equal(await sent, true);
  assert.deepEqual(await page, PAGE);
  assert.equal(calls.at(-1), `entries:${LEADERBOARD_IDS.freePlay}:${LEADERBOARD_PAGE_SIZE}`);
});

test('bitmeyen gönderim en fazla bekleme süresi kadar bekletir', async () => {
  const { native, calls } = fakeNative();
  native.submitScore = () => new Promise<boolean>(() => undefined);
  const waits: number[] = [];
  const gc = createGameCenter(native, async (ms) => {
    waits.push(ms);
  });
  void gc.submitFreePlayLevel(412);
  assert.deepEqual(await gc.loadEntries('daily'), PAGE);
  assert.deepEqual(waits, [SUBMIT_WAIT_MS]);
  assert.equal(calls.at(-1), `entries:${LEADERBOARD_IDS.daily}:${LEADERBOARD_PAGE_SIZE}`);

  // Gönderim yoksa beklenmez
  const idle: number[] = [];
  await createGameCenter(fakeNative().native, async (ms) => {
    idle.push(ms);
  }).loadEntries('daily');
  assert.deepEqual(idle, []);
});
