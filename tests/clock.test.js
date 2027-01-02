import test from 'node:test';
import assert from 'node:assert/strict';
import { frameDt } from '../src/game/clock.js';

test('한 장 사이의 시간은 0초에서 0.1초 사이', () => {
  assert.equal(frameDt(1016, 1000), 0.016);
  assert.equal(frameDt(5000, 1000), 0.1);
});
test('첫 장의 시각이 시작 시각보다 앞서도 시간은 거꾸로 가지 않는다', () => assert.equal(frameDt(694, 1000), 0));
