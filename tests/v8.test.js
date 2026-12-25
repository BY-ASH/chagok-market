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

test('구이 손님만 더 기다리면 벨트는 구이를 배식대로 보낸다', () => {
  const s = restaurant();
  s.customers = [diner(0, 'grill', 30), diner(1, 'box', 20)];
  s.stations.oven.out = many('grill', 10);
  wait(s, meat, 5);
  assert.ok(s.stations.counter.in.length >= 5, `${s.stations.counter.in.length}`);
});

test('도시락은 필요한 만큼만 싣고, 남는 구이는 배식대로 간다', () => {
  const s = restaurant();
  s.customers = [diner(0, 'box', 12)];
  s.stations.oven.out = many('grill', 60);
  wait(s, meat, 10);
  const boxes = s.stations.packer.in.length + s.stations.packer.out.length;
  assert.equal(boxes, 22, '기다리는 12개와 여유 10개');
  assert.equal(s.stations.counter.in.length, 38);
});

test('도시락 손님이 없으면 여유분만 만든다', () => {
  const s = restaurant();
  s.stations.oven.out = many('grill', 60);
  wait(s, meat, 10);
  assert.equal(s.stations.packer.in.length + s.stations.packer.out.length, 10);
  assert.equal(s.stations.counter.in.length, 50);
});

test('구이 판매대가 차 있으면 손님이 있어도 도시락을 만든다', () => {
  const s = withOwned('packer', 'belt3'); s.arrive = -999;
  s.customers = [order('grill', 40), order('box', 40)];
  s.stations.counter.in = many('grill', 120); s.stations.oven.out = many('grill', 40);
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

test('서빙 직원이 돌려놓아도 배식대는 120개를 넘지 않는다', () => {
  const s = restaurant('clerk', 'sign');
  s.stations.boxCounter.in = many('box', 120);
  wait(s, meat, 0.1);
  const waiter = s.workers.find((w) => w.hire === 'clerk');
  waiter.carry = ['box', 'box', 'box'];
  wait(s, meat, 8);
  assert.equal(s.stations.boxCounter.in.length, 120);
  assert.deepEqual(waiter.carry, []);
});

test('넘친 채 저장된 것도 잘라서 읽는다 (가게를 잃지 않는다)', () => {
  const s = restaurant('clerk');
  s.money = 500;
  s.stations.boxCounter.in = many('box', 131); s.stations.counter.in = many('grill', 135);
  const r = deserialize(serialize(s, meat), meat);
  assert.ok(r, '저장을 읽는다');
  assert.deepEqual([r.money, r.stations.boxCounter.in.length, r.stations.counter.in.length], [500, 120, 120]);
});
