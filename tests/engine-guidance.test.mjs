import { test } from 'node:test'
import assert from 'node:assert/strict'
import { engineGuidance } from '../src/lib/engine-guidance.ts'

test('zero RPM asks for start only for running-engine diagnostics', () => {
  const message = engineGuidance(0)
  assert.match(message.title, /запустите двигатель/)
  assert.match(message.detail, /Для VIN и кодов запуск не нужен/)
})
test('missing or invalid RPM never implies the engine is off', () => {
  for (const value of [null, NaN, -1, Infinity]) assert.match(engineGuidance(value).title, /не определено/)
})
test('positive RPM is described as historical, not a live connection', () => {
  assert.match(engineGuidance(812).title, /последнем снимке/)
  assert.match(engineGuidance(812).detail, /Повторный запуск не требуется/)
})
