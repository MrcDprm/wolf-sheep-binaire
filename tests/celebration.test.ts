/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CELEBRATION_MS,
  ROW_WAVE_MS,
  WOOL_RISE_MS,
  WOOL_START_MS,
  rowDelay,
  woolTufts,
} from '../src/constants/celebration';

test('ilk satır hemen, son satır dalganın sonunda başlar', () => {
  for (const size of [6, 8, 10]) {
    assert.equal(rowDelay(0, size), 0);
    assert.equal(rowDelay(size - 1, size), ROW_WAVE_MS);
  }
});

test('satır gecikmeleri yukarıdan aşağı artar', () => {
  const delays = Array.from({ length: 6 }, (_, row) => rowDelay(row, 6));
  for (let i = 1; i < delays.length; i++) assert.ok(delays[i] > delays[i - 1]);
});

test('tahta dışındaki satır numarası dalganın dışına taşmaz', () => {
  assert.equal(rowDelay(-3, 6), 0);
  assert.equal(rowDelay(99, 6), ROW_WAVE_MS);
  assert.equal(rowDelay(0, 1), 0);
});

test('yün parçacıkları tahtanın içinde ve gösteri bitmeden yükselir', () => {
  const tufts = woolTufts();
  assert.equal(tufts.length, 14);
  for (const tuft of tufts) {
    assert.ok(tuft.left >= 0 && tuft.left <= 100);
    assert.ok(tuft.top >= 0 && tuft.top <= 100);
    assert.ok(WOOL_START_MS + tuft.delay + WOOL_RISE_MS <= CELEBRATION_MS);
  }
});

test('yün deseni her çağrıda aynıdır', () => {
  assert.deepEqual(woolTufts(), woolTufts());
});
