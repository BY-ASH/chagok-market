import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGE, newGame, at, run } from './helpers.js';

const { fishing, cutter, oven, counter, cash, trash } = STAGE.stations;

test('낚시터에서 3마리까지', () => {
  const s = newGame(); at(s, fishing.zone); run(s, 10);
  assert.deepEqual(s.player.carry, ['fish', 'fish', 'fish']);
});

test('손질대: 생선을 넣으면 손질 생선', () => {
  const s = newGame(); s.player.carry = ['fish', 'fish', 'fish'];
  at(s, cutter.in); run(s, 5);
  assert.equal(s.player.carry.length, 0);
  assert.deepEqual(s.stations.cutter.out, ['cut', 'cut', 'cut']);
});

test('출력 10개면 멈춤', () => {
  const s = newGame(); s.stations.cutter.in = Array(15).fill('fish'); run(s, 60);
  assert.equal(s.stations.cutter.out.length, 10);
  assert.equal(s.stations.cutter.in.length, 5);
});

test('화덕: 손질 생선을 구이로', () => {
  const s = newGame(); s.stations.oven.in = ['cut', 'sea']; run(s, 4.2);
  assert.deepEqual(s.stations.oven.out, ['grill', 'seagrill']);
});

test('출력 칸에 서면 등에 쌓는다', () => {
  const s = newGame(); s.stations.oven.out = Array(5).fill('grill');
  at(s, oven.out); run(s, 3);
  assert.equal(s.player.carry.length, 3);
  assert.equal(s.stations.oven.out.length, 2);
});

test('한 번에 한 종류만 나른다', () => {
  const s = newGame(); s.player.carry = ['fish']; s.stations.oven.out = ['grill'];
  at(s, oven.out); run(s, 1);
  assert.deepEqual(s.player.carry, ['fish']);
});

test('판매대에 서 있어야 팔린다', () => {
  const s = newGame(); s.stations.counter.in = ['grill']; s.customers = [{ want: 'grill', qty: 1 }];
  run(s, 2);
  assert.equal(s.cash, 0);
  at(s, counter.zone);
  const events = run(s, 1);
  assert.equal(s.cash, 5);
  assert.equal(s.stats.sold, 1);
  assert.ok(events.includes('sale'));
});

test('들고 온 구이를 판매대에 올려 바로 판다', () => {
  const s = newGame(); s.player.carry = ['grill', 'grill']; s.customers = [{ want: 'grill', qty: 2 }];
  at(s, counter.zone); run(s, 3);
  assert.equal(s.cash, 10);
  assert.equal(s.player.carry.length, 0);
});

test('판매대 재고는 10개까지', () => {
  const s = newGame(); s.stations.counter.in = Array(10).fill('grill'); s.player.carry = ['grill'];
  s.customers = [{ want: 'box', qty: 1 }]; s.arrive = -999;
  at(s, counter.zone); run(s, 2);
  assert.equal(s.player.carry.length, 1);
});

test('돈 더미를 밟으면 money', () => {
  const s = newGame(); s.cash = 20; at(s, cash.zone); run(s, 0.2);
  assert.equal(s.money, 20);
  assert.equal(s.cash, 0);
});

test('손님은 최대 6명, 주문 1~3개', () => {
  const s = newGame(); run(s, 60);
  assert.equal(s.customers.length, 6);
  assert.ok(s.customers.every((c) => c.want === 'grill' && c.qty >= 1 && c.qty <= 3));
});

test('손이 차도 버리는 통으로 빠져나온다', () => {
  const s = newGame(); s.player.carry = ['cut'];
  s.stations.oven.in = Array(10).fill('cut'); s.stations.oven.out = Array(10).fill('grill');
  at(s, trash.zone); run(s, 1);
  assert.equal(s.player.carry.length, 0);
});

test('화덕 입력은 손질·양념을 합쳐 10개까지', () => {
  const s = newGame(); s.stations.oven.in = Array(10).fill('sea'); s.stations.oven.out = Array(10).fill('grill');
  s.player.carry = ['cut']; at(s, oven.in); run(s, 1);
  assert.equal(s.stations.oven.in.length, 10);
});
