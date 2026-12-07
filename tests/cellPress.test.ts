/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CELL_PRESS_RETENTION, cellPressHandlers } from '../src/utils/cellPress';

test('dokunuş parmak değince işlenir; parmak kalkınca ikinci kez işlenmez', () => {
  let taps = 0;
  const handlers = cellPressHandlers(() => taps++, false);
  assert.deepEqual(Object.keys(handlers).sort(), ['delayPressIn', 'onPressIn', 'pressRetentionOffset']);
  // Beklemesiz: web'de varsayılan 50 ms gecikmede hızlı dokunuş kaybolurdu
  assert.equal(handlers.delayPressIn, 0);
  handlers.onPressIn?.();
  assert.equal(taps, 1);
});

test('parmak hücreden çıkıp geri girse de dokunma alanında kalır', () => {
  const handlers = cellPressHandlers(() => {}, false);
  // Alan ekrandan küçük olsaydı geri giren parmak onPressIn'i ikinci kez çağırırdı
  assert.equal(handlers.pressRetentionOffset, CELL_PRESS_RETENTION);
  assert.ok(CELL_PRESS_RETENTION >= 5000);
});

test('ekran okuyucu açıksa dokunuş onPress ile işlenir', () => {
  let taps = 0;
  const handlers = cellPressHandlers(() => taps++, true);
  assert.deepEqual(Object.keys(handlers), ['onPress']);
  handlers.onPress?.();
  assert.equal(taps, 1);
});
