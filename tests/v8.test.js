import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGE as fish, withOwned, many, order } from './helpers.js';
import { STAGE as meat } from '../src/data/stage-meat.js';
import { createState } from '../src/game/state.js';
import { step } from '../src/game/step.js';
import { serialize, deserialize } from '../src/game/save.js';

const wait = (s, stage, seconds) => { for (let i = 0; i < seconds * 10; i++) step(s, stage, { dx: 0, dz: 0 }, 0.1); };
const diner = (seat, want, qty) => ({ id: seat + 1, seat, want, qty, vip: false, look: 0 });
function restaurant(...owned) {
  const s = createState(meat, 1);
  s.owned = ['packer', 'belt3', ...owned]; s.arrive = -999;
  return s;
}

test('구이 손님이 기다리면 벨트는 모자란 만큼의 구이를 남겨 둔다', () => {
  const s = restaurant();
  s.customers = [diner(0, 'grill', 30), diner(1, 'box', 20)];
  s.stations.oven.out = many('grill', 25);
  wait(s, meat, 5);
  assert.equal(s.stations.oven.out.length, 25);
  assert.equal(s.stations.packer.in.length + s.stations.packer.out.length, 0);
});

test('구이가 넉넉하면 남는 것만, 도시락이 필요한 만큼만 싣는다', () => {
  const s = restaurant();
  s.customers = [diner(0, 'box', 12)];
  s.stations.oven.out = many('grill', 60);
  wait(s, meat, 10);
  const boxes = s.stations.packer.in.length + s.stations.packer.out.length;
  assert.equal(boxes, 22, '기다리는 12개와 여유 10개');
  assert.equal(s.stations.oven.out.length, 38);
});

test('도시락 손님이 없으면 여유분만 만든다', () => {
  const s = restaurant();
  s.stations.oven.out = many('grill', 60);
  wait(s, meat, 10);
  assert.equal(s.stations.packer.in.length + s.stations.packer.out.length, 10);
});

test('구이 판매대가 차 있으면 손님이 있어도 도시락을 만든다', () => {
  const s = withOwned('packer', 'belt3'); s.arrive = -999;
  s.customers = [order('grill', 40), order('box', 40)];
  s.stations.counter.in = many('grill', 60); s.stations.oven.out = many('grill', 40);
  wait(s, fish, 0.5);
  assert.ok(s.stations.packer.in.length + s.stations.packer.out.length > 0);
});

test('벨트가 없을 때 운반원도 도시락이 충분하면 포장대로 나르지 않는다', () => {
  const s = restaurant('porter'); s.owned = s.owned.filter((id) => id !== 'belt3');
  s.stations.boxCounter.in = many('box', 30); s.stations.counter.in = many('grill', 30);
  s.stations.oven.out = many('grill', 30);
  wait(s, meat, 15);
  assert.equal(s.stations.packer.in.length + s.stations.packer.out.length, 0);
});

test('서빙 직원이 돌려놓아도 배식대는 60개를 넘지 않는다', () => {
  const s = restaurant('clerk', 'sign');
  s.stations.boxCounter.in = many('box', 60);
  wait(s, meat, 0.1);
  const waiter = s.workers.find((w) => w.hire === 'clerk');
  waiter.carry = ['box', 'box', 'box'];
  wait(s, meat, 8);
  assert.equal(s.stations.boxCounter.in.length, 60);
  assert.deepEqual(waiter.carry, []);
});

test('넘친 채 저장된 것도 잘라서 읽는다 (가게를 잃지 않는다)', () => {
  const s = restaurant('clerk');
  s.money = 500;
  s.stations.boxCounter.in = many('box', 71); s.stations.counter.in = many('grill', 75);
  const r = deserialize(serialize(s, meat), meat);
  assert.ok(r, '저장을 읽는다');
  assert.deepEqual([r.money, r.stations.boxCounter.in.length, r.stations.counter.in.length], [500, 60, 60]);
});
