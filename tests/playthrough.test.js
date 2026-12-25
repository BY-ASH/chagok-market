import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGE, step, newGame, buyLevels } from './helpers.js';
import { nextHint } from '../src/game/hint.js';
import { buyable } from '../src/game/shop.js';

// 안내 화살표를 따라다니는 로봇. hesitate: 목표가 바뀔 때마다 멈칫하는 초,
// slack: 그 밖에 딴짓하며 서 있는 시간의 비율 (사람 흉내)
function play(seed, { hesitate = 0, slack = 0, shuffle = false } = {}) {
  const s = newGame(); s.rng = seed;
  let seconds = 0; let wait = 0; let last = null; let idle = 0;
  let dice = seed * 7919;
  const roll = (n) => { dice = (dice * 16807) % 2147483647; return dice % n; };
  while (!s.done && seconds < 40 * 60) {
    // 섞기: 빈 칸을 살 수 있는 것 중 아무거나로 채우고, 간판이 열려도 마저 산다
    if (shuffle) {
      s.pins.forEach((id, slot) => {
        const rest = buyable(s, STAGE).filter((i) => !s.pins.includes(i.id) && i.id !== 'sign');
        if ((!id || id === 'sign') && rest.length) s.pins[slot] = rest[roll(rest.length)].id;
      });
    }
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
    buyLevels(s, STAGE);
    seconds += 0.1;
  }
  return { s, minutes: seconds / 60 };
}

for (const seed of [1, 7, 99]) {
  test(`완벽한 로봇은 8~12분 (seed ${seed})`, (t) => {
    const { s, minutes } = play(seed);
    t.diagnostic(`${minutes.toFixed(1)}분, 구매 ${s.owned.length}/${STAGE.shop.length}`);
    assert.ok(s.done, `멈춤: ${s.owned.length}개, 들고 있음 ${s.player.carry}`);
    assert.ok(minutes >= 8 && minutes <= 12, `${minutes.toFixed(1)}분`);
  });
  test(`머뭇거리는 로봇도 15분 안 (seed ${seed})`, (t) => {
    const { s, minutes } = play(seed, { hesitate: 1.2, slack: 0.25 });
    t.diagnostic(`${minutes.toFixed(1)}분`);
    assert.ok(s.done && minutes <= 15, `${minutes.toFixed(1)}분, 구매 ${s.owned.length}`);
  });
}

for (const seed of [2, 3, 5, 11, 13]) {
  test(`아무 순서로 사도 머뭇거리며 15분 안 (seed ${seed})`, (t) => {
    const { s, minutes } = play(seed, { hesitate: 1.2, slack: 0.25, shuffle: true });
    t.diagnostic(`${minutes.toFixed(1)}분, 구매 ${s.owned.length}/${STAGE.shop.length}, ${s.owned.slice(0, 5)}`);
    assert.ok(s.done && minutes <= 15, `${minutes.toFixed(1)}분, 산 것 ${s.owned}, 들고 있음 ${s.player.carry}`);
  });
}
