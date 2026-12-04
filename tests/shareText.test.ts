/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ANIMAL_ROW, APP_STORE_URL, dailyShareHref, dailyShareText } from '../src/utils/shareText';

/** Gerçek çeviri dosyasıyla çalışan sade t (uygulamadakiyle aynı iç içe anahtar ve {{yer}} kuralı) */
function translator(language: 'tr' | 'en') {
  const dict = JSON.parse(readFileSync(join(__dirname, '..', 'src', 'i18n', `${language}.json`), 'utf8'));
  return (key: string, vars?: Record<string, string | number>) => {
    const value = key.split('.').reduce<unknown>((node, part) => (node as Record<string, unknown>)?.[part], dict);
    assert.equal(typeof value, 'string', `çeviri yok: ${language} ${key}`);
    return (value as string).replace(/\{\{(\w+)\}\}/g, (_, name) => String(vars?.[name]));
  };
}

const share = { dateKey: '2026-12-03', time: 83, hintsUsed: 0, streak: 12 };

test('metin dört satır: başlık, sonuç, süs ve mağaza bağlantısı', () => {
  assert.equal(
    dailyShareText(share, translator('tr')),
    ['Koyun & Kurt · 3 Aralık · Zor', '\u23F1\uFE0F 01:23 · 💡 0 · 🔥 12 gün', ANIMAL_ROW, APP_STORE_URL].join('\n'),
  );
});

test('İngilizcede ay önce gelir, tek gün tekil yazılır', () => {
  assert.equal(
    dailyShareText({ ...share, dateKey: '2026-12-07', hintsUsed: 2, streak: 1 }, translator('en')),
    ['Sheep & Wolf · December 7 · Easy', '\u23F1\uFE0F 01:23 · 💡 2 · 🔥 1 day', ANIMAL_ROW, APP_STORE_URL].join('\n'),
  );
});

test('zorluk günden gelir, bağlantıdan değil', () => {
  const text = dailyShareText({ ...share, dateKey: '2026-12-06' }, translator('tr'));
  assert.ok(text?.startsWith('Koyun & Kurt · 6 Aralık · İmkansız\n'));
});

test('bozuk gün anahtarında metin üretilmez', () => {
  assert.equal(dailyShareText({ ...share, dateKey: 'bozuk' }, translator('tr')), null);
  assert.equal(dailyShareText({ ...share, dateKey: '2026-13-40' }, translator('tr')), null);
});

test('süs satırı yalnızca koyun ve kurttan oluşur, bulmacayla değişmez', () => {
  const a = dailyShareText(share, translator('tr'))!.split('\n')[2];
  const b = dailyShareText({ ...share, dateKey: '2026-12-07' }, translator('tr'))!.split('\n')[2];
  assert.equal(a, b);
  assert.match(a, /^(?:🐑|🐺)+$/u);
});

test('paylaşım bağlantısı bütün değerleri taşır, ipucu sayısı düşmez', () => {
  const href = dailyShareHref({ ...share, hintsUsed: 3 }, 2);
  assert.ok(href.startsWith('/share-result?'));
  const params = Object.fromEntries(href.split('?')[1].split('&').map((pair) => pair.split('=')));
  assert.deepEqual(params, { daily: '2026-12-03', stars: '2', time: '83', hints: '3', streak: '12' });
});
