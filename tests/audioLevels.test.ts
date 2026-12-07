/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_MUSIC_VOLUME,
  MUSIC_GAINS,
  MUSIC_VOLUMES,
  isMusicVolume,
} from '../src/constants/audio';

test('müzik kademeleri karar kaydı 008 ile aynı', () => {
  assert.deepEqual(MUSIC_VOLUMES, [0, 1, 2, 3]);
  assert.deepEqual(
    MUSIC_VOLUMES.map((level) => MUSIC_GAINS[level]),
    [0, 0.15, 0.3, 0.45],
  );
  assert.equal(DEFAULT_MUSIC_VOLUME, 1, 'ilk açılışta müzik kısık başlar');
});

test('kademeler sırayla yükselir, Kapalı sessizdir, en yüksek kademe efektlerin altında kalır', () => {
  assert.equal(MUSIC_GAINS[0], 0);
  for (let i = 1; i < MUSIC_VOLUMES.length; i++) {
    assert.ok(
      MUSIC_GAINS[MUSIC_VOLUMES[i]!] > MUSIC_GAINS[MUSIC_VOLUMES[i - 1]!],
      `${i}. kademe bir öncekinden yüksek olmalı`,
    );
  }
  // Efektler ve notalar tam seste çalar; müzik onların belirgin şekilde altında kalmalı
  assert.ok(MUSIC_GAINS[3] < 0.5);
});

test('yalnızca dört kademe geçerli', () => {
  for (const level of MUSIC_VOLUMES) assert.equal(isMusicVolume(level), true);
  for (const bad of [-1, 4, 1.5, '1', null, undefined, true, Number.NaN]) {
    assert.equal(isMusicVolume(bad), false, String(bad));
  }
});
