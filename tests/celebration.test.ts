/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CELEBRATION_MS,
  ROW_WAVE_MS,
  TUFT_ASPECT,
  TUFT_END_SCALE,
  WOOL_RISE_MS,
  WOOL_START_MS,
  isCelebrating,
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

test('en sağdaki topak da en büyük haliyle tahtanın sağ kenarını aşmaz', () => {
  // 6x6 en kötü durum: topak tahtaya oranla en büyük. Ölçek ortadan büyüdüğü için sağ kenar
  // sol + genişlik × (1 + son ölçek) / 2
  const boardCells = 6;
  for (const tuft of woolTufts()) {
    const widthPercent = (TUFT_ASPECT * tuft.scale * 100) / boardCells;
    const right = tuft.left + (widthPercent * (1 + TUFT_END_SCALE)) / 2;
    assert.ok(right <= 100, `sol ${tuft.left}, sağ kenar ${right.toFixed(1)}`);
  }
});

test('gösteri yalnızca çözülmüş ve henüz gösterilmemiş sonuç için oynar', () => {
  const result = { stars: 3 };
  assert.equal(isCelebrating(null, null, false), false);
  assert.equal(isCelebrating(result, null, false), true);
  assert.equal(isCelebrating(result, result, false), false);
});

test('yeni sonuç gelince gösteri yeniden oynar', () => {
  const first = { stars: 2 };
  const second = { stars: 3 };
  assert.equal(isCelebrating(second, first, false), true);
});

test('ekran okuyucu açıksa gösteri hiç oynamaz', () => {
  assert.equal(isCelebrating({ stars: 3 }, null, true), false);
});

test('yün deseni her çağrıda aynıdır', () => {
  assert.deepEqual(woolTufts(), woolTufts());
});
