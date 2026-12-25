import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGE, newGame, withOwned, at, many, order, run } from './helpers.js';
import { newOrder } from '../src/game/sales.js';

const { season, oven, packer, counter, tree } = STAGE.stations;

test('양념대: 손질 생선 → 양념 생선', () => {
  const s = withOwned('season'); s.player.carry = ['cut']; at(s, season.in); run(s, 2.5);
  assert.deepEqual(s.player.carry, ['sea'], '넣고 조금 뒤에 나온 것을 받는다');
});

test('안 산 시설 칸은 아무 일 없음', () => {
  const s = newGame(); s.player.carry = ['cut']; at(s, season.in); run(s, 1);
  assert.deepEqual(s.player.carry, ['cut']);
  assert.equal(s.stations.season.in.length, 0);
});

test('큰 화덕은 2배 빠르고 생선 10마리에 장작 1개', () => {
  const a = newGame(); a.stations.oven.in = many('cut', 40); run(a, 2);
  const b = withOwned('wood'); b.wood = 5; b.stations.oven.in = many('cut', 40); run(b, 2);
  assert.ok(b.stations.oven.out.length >= a.stations.oven.out.length * 2 - 1);
  assert.equal(b.wood, 5 - Math.floor(b.stations.oven.out.length / 10));
});

test('나무터에서 장작을 해서 화덕에 넣는다', () => {
  const s = withOwned('wood'); at(s, tree.zone); run(s, 4);
  assert.equal(s.player.carry.length, 10);
  at(s, oven.wood); run(s, 1);
  assert.equal(s.wood, 10);
});

test('포장대: 구이 → 도시락', () => {
  const s = withOwned('packer'); s.player.carry = ['seagrill', 'grill']; at(s, packer.in); run(s, 2);
  assert.deepEqual(s.player.carry, ['box', 'seabox']);
});

test('포장대를 사면 약 40%가 도시락, 가끔 VIP', () => {
  const s = withOwned('packer');
  const orders = Array.from({ length: 1000 }, () => newOrder(s));
  const boxes = orders.filter((o) => o.want === 'box').length;
  const vips = orders.filter((o) => o.vip).length;
  assert.ok(boxes > 350 && boxes < 450, `${boxes}`);
  assert.ok(vips > 40 && vips < 130, `${vips}`);
  assert.equal(new Set(orders.map((o) => o.id)).size, 1000);
});

test('양념도시락은 18원', () => {
  const s = withOwned('packer'); s.stations.boxCounter.in = ['seabox']; s.customers = [{ ...order('box', 1), wait: 99 }];
  at(s, STAGE.stations.boxCounter.zone); run(s, 0.5);
  assert.equal(s.cash, 18);
});

test('구이가 60개 차 있어도 도시락을 올릴 수 있다', () => {
  const s = withOwned('packer'); s.stations.counter.in = many('grill', 60); s.player.carry = ['box'];
  s.customers = []; s.arrive = -999; at(s, STAGE.stations.boxCounter.zone); run(s, 1);
  assert.deepEqual([s.stations.counter.in.length, s.stations.boxCounter.in.length], [60, 1]);
});
