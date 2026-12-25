import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGE, step, newGame } from './helpers.js';
import { nextHint } from '../src/game/hint.js';

// 안내 화살표를 따라다니는 로봇. hesitate: 목표가 바뀔 때마다 멈칫하는 초,
// slack: 그 밖에 딴짓하며 서 있는 시간의 비율 (사람 흉내)
function play(seed, { hesitate = 0, slack = 0 } = {}) {
  const s = newGame(); s.rng = seed;
  let seconds = 0; let wait = 0; let last = null; let idle = 0;
  while (!s.done && seconds < 40 * 60) {
    const target = nextHint(s, STAGE);
    if (target !== last) { last = target; wait = hesitate; }
    const dx = target.x - s.player.x;
    const dz = target.z - s.player.z;
    const far = Math.hypot(dx, dz) > target.r / 2;
    idle += slack * 0.1;
    let input = { dx: 0, dz: 0 };
    if (wait > 0) wait -= 0.1;
    else if (idle >= 1) { wait = 1; idle = 0; }
    else if (far) input = { dx: dx / Math.hypot(dx, dz), dz: dz / Math.hypot(dx, dz) };
    step(s, STAGE, input, 0.1);
    seconds += 0.1;
  }
  return { s, minutes: seconds / 60 };
}

for (const seed of [1, 7, 99]) {
  test(`완벽한 로봇은 5~10분 (seed ${seed})`, (t) => {
    const { s, minutes } = play(seed);
    t.diagnostic(`${minutes.toFixed(1)}분, 구매 ${s.owned.length}/${STAGE.shop.length}`);
    assert.ok(s.done, `멈춤: ${s.owned.length}개, 들고 있음 ${s.player.carry}`);
    assert.ok(minutes >= 5 && minutes <= 10, `${minutes.toFixed(1)}분`);
  });
  test(`머뭇거리는 로봇도 15분 안 (seed ${seed})`, (t) => {
    const { s, minutes } = play(seed, { hesitate: 1.2, slack: 0.25 });
    t.diagnostic(`${minutes.toFixed(1)}분`);
    assert.ok(s.done && minutes <= 15, `${minutes.toFixed(1)}분, 구매 ${s.owned.length}`);
  });
}
