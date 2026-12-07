/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  SUBMIT_WAIT_MS,
  createLeaderboardFlow,
  signInOnLaunch,
  type LeaderboardDeps,
} from '../src/services/leaderboardFlow';

/** Sahte bağımlılıklar: çağrı sırası kaydedilir, cevaplar ayarlanır */
function fakeDeps(options: { available?: boolean; signIn?: boolean; submit?: 'ok' | 'slow' | 'fail' } = {}) {
  const calls: string[] = [];
  let finishSignIn: (value: boolean) => void = () => undefined;
  const deps: LeaderboardDeps & { holdSignIn: () => void; releaseSignIn: (value: boolean) => void } = {
    gameCenter: {
      available: options.available ?? true,
      signIn: async () => {
        calls.push('signIn');
        return options.signIn ?? true;
      },
      signInSilently: async () => {
        calls.push('signInSilently');
        return options.signIn ?? true;
      },
      showLeaderboard: async (kind) => {
        calls.push(`show:${kind}`);
        return true;
      },
    },
    markSignedIn: () => calls.push('mark'),
    submitStoredScores: () => {
      calls.push('submit');
      if (options.submit === 'fail') return Promise.reject(new Error('ağ yok'));
      // Yavaş ağ: gönderim hiç bitmez, sıralama bekleme süresinden sonra yine açılmalı
      if (options.submit === 'slow') return new Promise<void>(() => undefined);
      return Promise.resolve();
    },
    wait: async (ms) => {
      calls.push(`wait:${ms}`);
    },
    // Giriş ekranı açıkken: signIn oyuncu bitirene kadar sonuç vermez
    holdSignIn: () => {
      deps.gameCenter.signIn = () => {
        calls.push('signIn');
        return new Promise<boolean>((resolve) => {
          finishSignIn = resolve;
        });
      };
    },
    releaseSignIn: (value) => finishSignIn(value),
  };
  return { deps, calls };
}

test("Game Center'da aç: giriş, ayara yazma, skorlar, sonra Game Center", async () => {
  const { deps, calls } = fakeDeps();
  assert.equal(await createLeaderboardFlow(deps).openGameCenter('daily'), true);
  assert.deepEqual(calls, ['signIn', 'mark', 'submit', `wait:${SUBMIT_WAIT_MS}`, 'show:daily']);
});

test('oyuncu girişten vazgeçerse ayara yazılmaz, sıralama açılmaz', async () => {
  const { deps, calls } = fakeDeps({ signIn: false });
  assert.equal(await createLeaderboardFlow(deps).openGameCenter('freePlay'), false);
  assert.deepEqual(calls, ['signIn']);
});

test('Game Center yoksa hiçbir şey yapılmaz', async () => {
  const { deps, calls } = fakeDeps({ available: false });
  assert.equal(await createLeaderboardFlow(deps).openGameCenter('daily'), false);
  assert.deepEqual(calls, []);
});

test('yavaş ya da başarısız gönderim sıralamayı engellemez', async () => {
  for (const submit of ['slow', 'fail'] as const) {
    const { deps, calls } = fakeDeps({ submit });
    assert.equal(await createLeaderboardFlow(deps).openGameCenter('freePlay'), true, submit);
    assert.equal(calls.at(-1), 'show:freePlay', submit);
  }
});

test('akış sürerken gelen basış yok sayılır, bitince düğme yeniden çalışır', async () => {
  const { deps, calls } = fakeDeps();
  deps.holdSignIn();
  const open = createLeaderboardFlow(deps).openGameCenter;
  const first = open('daily');
  // Giriş ekranı açıkken ikinci basış: ikinci bir giriş istenmez. Sayı beklemeden önce
  // denetlenir; kilit olmasaydı ikinci giriş de bitmeyecek, test takılacaktı
  const second = open('daily');
  assert.deepEqual(calls, ['signIn']);
  assert.equal(await second, false);
  deps.releaseSignIn(false);
  assert.equal(await first, false);
  assert.deepEqual(calls, ['signIn']);
  // Oyuncu vazgeçtikten sonra düğme kilitli kalmaz
  deps.holdSignIn();
  const again = open('daily');
  deps.releaseSignIn(true);
  assert.equal(await again, true);
  assert.equal(calls.at(-1), 'show:daily');
});

test("Game Center'a gir: giriş, ayara yazma, skorlar; Game Center ekranı açılmaz", async () => {
  const { deps, calls } = fakeDeps();
  assert.equal(await createLeaderboardFlow(deps).signIn(), true);
  assert.deepEqual(calls, ['signIn', 'mark', 'submit', `wait:${SUBMIT_WAIT_MS}`]);

  const refused = fakeDeps({ signIn: false });
  assert.equal(await createLeaderboardFlow(refused.deps).signIn(), false);
  assert.deepEqual(refused.calls, ['signIn']);

  const noModule = fakeDeps({ available: false });
  assert.equal(await createLeaderboardFlow(noModule.deps).signIn(), false);
  assert.deepEqual(noModule.calls, []);
});

test('giriş ve Game Center düğmeleri aynı kilidi paylaşır', async () => {
  const { deps, calls } = fakeDeps();
  deps.holdSignIn();
  const flow = createLeaderboardFlow(deps);
  const first = flow.signIn();
  assert.equal(await flow.openGameCenter('daily'), false);
  assert.deepEqual(calls, ['signIn']);
  deps.releaseSignIn(true);
  assert.equal(await first, true);
  assert.equal(calls.includes('show:daily'), false);
});

test('açılışta sessiz giriş yalnızca daha önce girmiş oyuncu için', async () => {
  const never = fakeDeps();
  assert.equal(await signInOnLaunch(never.deps, false), false);
  assert.deepEqual(never.calls, []);

  const before = fakeDeps();
  assert.equal(await signInOnLaunch(before.deps, true), true);
  assert.deepEqual(before.calls, ['signInSilently', 'submit']);

  // Game Center'dan çıkmış oyuncu: skor gönderilmez, ekran istenmez
  const signedOut = fakeDeps({ signIn: false });
  assert.equal(await signInOnLaunch(signedOut.deps, true), false);
  assert.deepEqual(signedOut.calls, ['signInSilently']);

  const noModule = fakeDeps({ available: false });
  assert.equal(await signInOnLaunch(noModule.deps, true), false);
  assert.deepEqual(noModule.calls, []);

  // Gönderim başarısız olsa da açılış etkilenmez
  assert.equal(await signInOnLaunch(fakeDeps({ submit: 'fail' }).deps, true), true);
});
