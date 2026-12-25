import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGE, withOwned, many, order, run } from './helpers.js';
import { workerStats } from '../src/game/workers.js';

const alone = (...ids) => { const s = withOwned(...ids); s.player.x = STAGE.bounds.maxX; s.player.z = STAGE.bounds.minZ; return s; };

test('인부는 10개, 업그레이드하면 25개에 더 빠르다', () => {
  assert.deepEqual(workerStats(withOwned(), STAGE), { carry: 10, speed: 3 });
  assert.deepEqual(workerStats({ ...withOwned(), levels: { me: 0, facility: 0, staff: 1 } }, STAGE), { carry: 25, speed: 4.5 });
});

test('낚시꾼이 혼자 손질대를 채운다', () => {
  const s = alone('fisher'); run(s, 30);
  assert.ok(s.stations.cutter.in.length + s.stations.cutter.out.length > 0);
});

test('운반원이 구이를 판매대로 나른다', () => {
  const s = alone('porter'); s.stations.oven.out = many('grill', 8); run(s, 20);
  assert.equal(s.stations.counter.in.length, 8);
});

test('점원이 있으면 플레이어 없이 팔린다', () => {
  const s = alone('clerk'); s.stations.counter.in = ['grill']; s.customers = [order('grill', 1)];
  run(s, 12);
  assert.equal(s.stats.sold, 1);
});

test('나무꾼이 장작을 채운다', () => {
  const s = alone('wood', 'lumber'); run(s, 30);
  assert.ok(s.wood > 0);
});

test('컨베이어 1과 3', () => {
  const s = alone('season', 'belt1'); s.stations.cutter.out = many('cut', 12); run(s, 5);
  assert.equal(s.stations.cutter.out.length, 0);
  const t = alone('packer', 'belt3'); t.stations.oven.out = many('grill', 40); t.customers = []; t.arrive = -999; run(t, 20);
  assert.equal(t.stations.oven.out.length, 0);
  assert.equal(t.stations.counter.in.length, 30, '도시락 손님이 없으면 여유분 10개만 포장하고 나머지는 판매대로');
});

test('꽉 찬 곳 앞의 인부는 3초 뒤 버린다', () => {
  const s = alone('porter'); run(s, 1);
  Object.assign(s.workers[0], { carry: ['grill'], job: 'counter' });
  s.stations.counter.in = many('grill', 120); s.customers = []; s.arrive = -999;
  run(s, 15);
  assert.equal(s.workers[0].carry.length, 0);
});

test('전부 산 상태로 5분 두어도 계속 팔린다', () => {
  const s = alone(...STAGE.shop.map((i) => i.id).filter((id) => id !== 'sign'));
  run(s, 240);
  const before = s.stats.sold; run(s, 60);
  assert.ok(s.stats.sold - before >= 100, `${s.stats.sold - before}`);
});
