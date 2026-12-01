import { test } from 'node:test';
import assert from 'node:assert/strict';
import { engineState } from '../src/lib/engine-monitor.ts';
test('engine confirmation needs consecutive running samples, not cranking or missing data', () => {
  assert.equal(engineState(810, 0).consecutive, 1);
  assert.equal(engineState(805, 1).consecutive, 2);
  for (const rpm of [null, NaN, -1, Infinity, 0, 250]) {
    assert.equal(engineState(rpm, 1).consecutive, 0);
  }
  assert.match(engineState(null, 2).label, /не подтверждён/);
  assert.match(engineState(0, 2).label, /Ожидаем/);
});
