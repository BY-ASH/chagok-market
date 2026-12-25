import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGE, step, newGame, run, near } from './helpers.js';

test('1초 이동하면 4만큼 간다', () => {
  const s = newGame(); const x = s.player.x;
  run(s, 1, { dx: 1, dz: 0 });
  near(s.player.x - x, STAGE.speed);
});

test('긴 dt는 0.1초만 진행', () => {
  const s = newGame(); const x = s.player.x;
  step(s, STAGE, { dx: 1, dz: 0 }, 300);
  near(s.player.x - x, STAGE.speed / 10);
});

test('울타리 밖으로 못 나감', () => {
  const s = newGame();
  run(s, 60, { dx: 1, dz: 0 });
  assert.equal(s.player.x, STAGE.bounds.maxX);
});
