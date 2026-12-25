import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGES } from '../src/data/stages.js';
import { createState } from '../src/game/state.js';
import { serialize, deserialize } from '../src/game/save.js';
import { carryLimit, catchCount, machineTime, MACHINES } from '../src/game/stations.js';
import { workerStats } from '../src/game/workers.js';
import { cost } from '../src/game/shop.js';

const stages = STAGES.slice(0, 4).map((s) => s.data);
const [fish] = stages;
const GONE = ['carry1', 'carry2', 'carry3', 'shoes', 'speed', 'crew', 'spear'];

test('강화는 셋, 각각 3단계. 겹치는 발판과 둘 중 하나는 없다', () => {
  for (const stage of stages) {
    assert.deepEqual(Object.keys(stage.levels), ['me', 'facility', 'staff'], stage.id);
    for (const level of Object.values(stage.levels)) assert.equal(level.costs.length, 3);
    for (const item of stage.shop) assert.ok(!GONE.includes(item.id), `${stage.id} ${item.id}`);
    assert.equal(stage.forks, undefined);
  }
});

test('강화 한 번이 크게 느껴진다', () => {
  const s = createState(fish, 1);
  const cutter = MACHINES[0];
  const before = [machineTime(s, fish, cutter), workerStats(s, fish).carry];
  assert.deepEqual([carryLimit(s, fish), catchCount(s)], [10, 1]);
  s.levels = { me: 1, facility: 1, staff: 1 };
  assert.equal(carryLimit(s, fish), 20);
  assert.ok(Math.abs(machineTime(s, fish, cutter) - before[0] / 1.5) < 1e-9);
  assert.equal(workerStats(s, fish).carry, 25);
  s.levels.me = 3;
  assert.deepEqual([carryLimit(s, fish), catchCount(s)], [50, 5]);
});

test('물건을 살수록 다음 값이 오른다', () => {
  const s = createState(fish, 1);
  const item = fish.shop.find((i) => i.id === 'porter');
  assert.equal(cost(s, item), item.price);
  s.owned = fish.shop.slice(0, 8).map((i) => i.id).filter((id) => id !== 'porter');
  assert.ok(cost(s, item) >= item.price * 1.8, `${cost(s, item)}`);
});

test('예전 저장을 이어받는다: 지게와 9단계 강화는 3단계로', () => {
  const old = JSON.parse(serialize(createState(fish, 1), fish));
  Object.assign(old, { v: 2, owned: ['carry1', 'carry2', 'season', 'crew'], levels: { me: 0, facility: 7, staff: 0 }, fork: 'turbo', money: 77 });
  const r = deserialize(JSON.stringify(old), fish);
  assert.ok(r);
  assert.deepEqual([r.money, r.owned, r.levels], [77, ['season'], { me: 2, facility: 3, staff: 1 }]);
});
