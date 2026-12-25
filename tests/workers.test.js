import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGE, newGame, run } from './helpers.js';

const with_ = (...ids) => { const s = newGame(); s.owned.push(...ids); s.player.x = 4.3; s.player.z = -8; return s; };

test('낚시꾼이 혼자 손질대를 채운다', () => {
  const s = with_('fisher'); run(s, 30);
  assert.ok(s.stations.cutter.in.length + s.stations.cutter.out.length > 0);
});

test('운반원이 구이를 판매대로 나른다', () => {
  const s = with_('porter'); s.stations.oven.out = ['grill', 'grill']; run(s, 10);
  assert.equal(s.stations.counter.in.length, 2);
});

test('점원이 있으면 플레이어 없이 팔린다', () => {
  const s = with_('clerk'); s.stations.counter.in = ['grill']; s.customers = [{ want: 'grill', qty: 1 }];
  run(s, 10);
  assert.equal(s.cash, 5);
});

test('나무꾼이 장작을 채운다', () => {
  const s = with_('wood', 'lumber'); run(s, 30);
  assert.ok(s.wood > 0);
});

test('컨베이어 1: 손질 생선을 양념대로', () => {
  const s = with_('season', 'belt1'); s.stations.cutter.out = ['cut', 'cut']; run(s, 5);
  assert.equal(s.stations.cutter.out.length, 0);
});

test('컨베이어 3: 손님용 구이 3개는 남긴다', () => {
  const s = with_('packer', 'belt3'); s.stations.oven.out = Array(6).fill('grill'); run(s, 20);
  assert.equal(s.stations.oven.out.length, 3);
  assert.equal(s.stations.packer.in.length + s.stations.packer.out.length, 3);
});

test('꽉 찬 곳 앞의 인부는 3초 뒤 버린다', () => {
  const s = with_('porter'); s.stations.oven.out = ['grill']; run(s, 1);
  s.workers[0].carry = ['grill']; s.workers[0].job = 'counter';
  s.stations.counter.in = Array(10).fill('grill'); s.stations.oven.out = []; s.customers = []; s.arrive = -999;
  run(s, 8);
  assert.equal(s.workers[0].carry.length, 0);
});

test('전부 산 상태로 5분 두어도 계속 팔린다', () => {
  const s = with_(...STAGE.shop.map((i) => i.id).filter((id) => id !== 'sign'));
  run(s, 240);
  const before = s.stats.sold; run(s, 60);
  assert.ok(s.stats.sold - before >= 10, `${s.stats.sold - before}`);
});
