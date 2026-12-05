/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEADERBOARDS, createGameCenter, type GameCenterNative } from '../src/services/gameCenterClient';

/** Türkiye'de 5 Aralık gece yarısı: UTC 4 Aralık 21:00 */
const DEC_5 = Date.UTC(2026, 11, 4, 21, 0, 0);
const DEC_5_DAY = Date.UTC(2026, 11, 5) / 86_400_000;
const clean = { time: 83, hintsUsed: 0 };

/** Sahte yerel modül: çağrıları kaydeder, cevapları ayarlanır */
function fakeNative(options: { signedIn?: boolean; signInResult?: boolean; period?: number | null; fail?: boolean } = {}) {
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
  assert.equal(await gc.submitTotalStars(120), false);
});

test('günlük süre doğru sıralamaya, gün numarasıyla gönderilir', async () => {
  const { native, calls, scores } = fakeNative();
  const gc = createGameCenter(native);
  assert.equal(await gc.submitDailyTime('2026-12-05', clean), true);
  assert.deepEqual(scores, [[83, DEC_5_DAY, LEADERBOARDS.daily]]);
  // Gün denetimi dönemi GameKit'ten okur
  assert.deepEqual(calls, [`period:${LEADERBOARDS.daily}`]);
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
  assert.equal(await createGameCenter(out.native).submitTotalStars(120), false);
  assert.deepEqual(out.calls, []);
  assert.deepEqual(out.scores, []);

  const noPeriod = fakeNative({ period: null });
  assert.equal(await createGameCenter(noPeriod.native).submitDailyTime('2026-12-05', clean), false);
  assert.deepEqual(noPeriod.scores, []);
});

test('toplam yıldız: pozitif tam sayı gönderilir', async () => {
  const { native, scores } = fakeNative();
  const gc = createGameCenter(native);
  assert.equal(await gc.submitTotalStars(120), true);
  assert.equal(await gc.submitTotalStars(0), false);
  assert.equal(await gc.submitTotalStars(-3), false);
  assert.equal(await gc.submitTotalStars(1.5), false);
  assert.deepEqual(scores, [[120, 0, LEADERBOARDS.stars]]);
});

test('sıralama önce girişi ister; giriş reddedilirse açılmaz', async () => {
  const yes = fakeNative({ signedIn: false });
  assert.equal(await createGameCenter(yes.native).showLeaderboard('stars'), true);
  assert.deepEqual(yes.calls, ['signIn', `show:${LEADERBOARDS.stars}`]);

  const no = fakeNative({ signedIn: false, signInResult: false });
  assert.equal(await createGameCenter(no.native).showLeaderboard('daily'), false);
  assert.deepEqual(no.calls, ['signIn']);

  // Girmiş oyuncuya giriş yeniden sorulmaz
  const already = fakeNative();
  assert.equal(await createGameCenter(already.native).showLeaderboard('daily'), true);
  assert.deepEqual(already.calls, [`show:${LEADERBOARDS.daily}`]);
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
