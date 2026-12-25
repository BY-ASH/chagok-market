import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGE, step, newGame } from './helpers.js';
import { nextHint } from '../src/game/hint.js';

// 안내 화살표만 따라다니는 로봇이 끝까지 갈 수 있어야 한다
for (const seed of [1, 7, 99]) {
  test(`화살표를 따라가면 40분 안에 완료 (seed ${seed})`, (t) => {
    const s = newGame(); s.rng = seed;
    let seconds = 0;
    while (!s.done && seconds < 40 * 60) {
      const target = nextHint(s, STAGE);
      const dx = target.x - s.player.x;
      const dz = target.z - s.player.z;
      const far = Math.hypot(dx, dz) > target.r / 2;
      step(s, STAGE, far ? { dx: dx / Math.hypot(dx, dz), dz: dz / Math.hypot(dx, dz) } : { dx: 0, dz: 0 }, 0.1);
      seconds += 0.1;
    }
    t.diagnostic(`${(seconds / 60).toFixed(1)}분, 판매 ${s.stats.sold}, 구매 ${s.owned.length}/18 ${s.owned.at(-1)}, 돈 ${s.money}+${s.cash}`);
    assert.ok(s.done && seconds > 8 * 60, `멈춤: ${s.owned.length}개, 들고 있음 ${s.player.carry}, 손님 ${JSON.stringify(s.customers[0])}`);
  });
}
