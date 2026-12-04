/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_NOTE_STATE,
  NOTE_COUNT,
  NOTE_RESET_MS,
  nextNote,
  shouldPlayNote,
} from '../src/utils/tapNotes';

test('ilk dokunuş ilk notayı çalar', () => {
  assert.equal(nextNote(INITIAL_NOTE_STATE, 5000).index, 0);
});

test('hızlı dokunuşlarda notalar sırayla yükselir', () => {
  let state = INITIAL_NOTE_STATE;
  const played: number[] = [];
  for (let i = 0; i < 4; i++) {
    state = nextNote(state, 1000 + i * 300);
    played.push(state.index);
  }
  assert.deepEqual(played, [0, 1, 2, 3]);
});

test('ara 1,5 saniyeye ulaşınca sıra başa döner, hemen öncesinde dönmez', () => {
  const after = { index: 4, at: 10000 };
  assert.equal(nextNote(after, 10000 + NOTE_RESET_MS - 1).index, 5);
  assert.equal(nextNote(after, 10000 + NOTE_RESET_MS).index, 0);
});

test('dizinin tepesinden sonra ilk notaya geçer', () => {
  assert.equal(nextNote({ index: NOTE_COUNT - 1, at: 0 }, 100).index, 0);
});

test('saat geri alınırsa sıra başa döner', () => {
  assert.equal(nextNote({ index: 3, at: 9000 }, 2000).index, 0);
});

const tap = { before: 0, after: 1, soundEnabled: true, solved: false };

test('boş hücreye taş konunca nota çalar, kurt koyuna dönünce de çalar', () => {
  assert.equal(shouldPlayNote(tap), true);
  assert.equal(shouldPlayNote({ ...tap, before: 1, after: 2 }), true);
});

test('taş kaldırılınca nota çalmaz', () => {
  assert.equal(shouldPlayNote({ ...tap, before: 2, after: 0 }), false);
});

test('hücre değişmediyse, ör. kilitli hücre ya da duraklatılmış oyun, nota çalmaz', () => {
  assert.equal(shouldPlayNote({ ...tap, before: 1, after: 1 }), false);
  assert.equal(shouldPlayNote({ ...tap, before: undefined, after: undefined }), false);
});

test('tahtayı çözen dokunuşta nota çalmaz, tamamlama sesi çalar', () => {
  assert.equal(shouldPlayNote({ ...tap, solved: true }), false);
});

test('ses efektleri kapalıyken nota çalmaz', () => {
  assert.equal(shouldPlayNote({ ...tap, soundEnabled: false }), false);
});
