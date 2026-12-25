import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGE, newGame, withOwned, at, many, order, run } from './helpers.js';
import { carryLimit } from '../src/game/stations.js';

const { fishing, cutter, oven, counter, cash, trash } = STAGE.stations;

test('처음에는 10개, 지게 업그레이드로 20 → 35 → 50', () => {
  assert.equal(carryLimit(newGame()), 10);
  assert.equal(carryLimit(withOwned('carry1')), 20);
  assert.equal(carryLimit(withOwned('carry1', 'carry2')), 35);
  assert.equal(carryLimit(withOwned('carry1', 'carry2', 'carry3')), 50);
});

test('3초면 10마리를 낚는다', () => {
  const s = newGame(); at(s, fishing.zone); run(s, 3.1);
  assert.equal(s.player.carry.length, 10);
});

test('50마리를 2초 남짓에 옮긴다', () => {
  const s = withOwned('carry1', 'carry2', 'carry3'); s.player.carry = many('fish', 50);
  at(s, cutter.in); run(s, 2.1);
  assert.ok(!s.player.carry.includes('fish'));
});

test('두 종류를 동시에, 합쳐서 한도까지', () => {
  const s = newGame(); s.player.carry = many('fish', 4); s.stations.oven.out = many('grill', 20);
  at(s, oven.out); run(s, 2);
  assert.equal(s.player.carry.length, 10);
  assert.equal(s.player.carry.filter((i) => i === 'grill').length, 6);
});

test('세 번째 종류는 못 든다', () => {
  const s = newGame(); s.player.carry = ['fish', 'wood']; s.stations.oven.out = ['grill'];
  at(s, oven.out); run(s, 1);
  assert.deepEqual(s.player.carry, ['fish', 'wood']);
});

test('아래에 깔린 종류도 내려놓는다', () => {
  const s = newGame(); s.player.carry = ['fish', 'fish', 'cut'];
  at(s, cutter.in); run(s, 0.2);
  assert.ok(!s.player.carry.includes('fish') && s.player.carry.includes('cut'));
});

test('시설 더미는 60개에서 멈춘다', () => {
  const s = newGame(); s.stations.cutter.in = many('fish', 70); run(s, 60);
  assert.equal(s.stations.cutter.out.length, 60);
  assert.equal(s.stations.cutter.in.length, 10);
});

test('화덕 입력은 손질·양념을 합쳐 60개까지', () => {
  const s = newGame(); s.stations.oven.in = many('sea', 60); s.stations.oven.out = many('grill', 60);
  s.player.carry = ['cut']; at(s, oven.in); run(s, 0.1);
  assert.equal(s.stations.oven.in.length, 60);
  assert.ok(s.player.carry.includes('cut'), '자리가 없으면 못 넣는다');
});

test('판매대에 서 있어야 팔리고, 큰 주문도 금방 낸다', () => {
  const s = newGame(); s.stations.counter.in = many('grill', 40); s.customers = [order('grill', 30)]; s.arrive = -999;
  run(s, 2);
  assert.equal(s.cash, 0);
  at(s, counter.zone); run(s, 2);
  assert.equal(s.cash, 180); // 빨리 줘서 덤 20%
  assert.equal(s.stats.sold, 30);
});

test('VIP 손님은 값이 2배', () => {
  const s = newGame(); s.stations.counter.in = ['grill']; s.customers = [{ ...order('grill', 1, true), wait: 99 }];
  at(s, counter.zone); run(s, 0.5);
  assert.equal(s.cash, 10);
});

test('주문은 가게가 커질수록 많아진다', () => {
  for (const [count, min, max] of [[0, 2, 5], [6, 5, 12], [12, 15, 40]]) {
    const s = newGame(); s.owned = STAGE.shop.slice(0, count).map((i) => i.id);
    run(s, 30);
    assert.ok(s.customers.length >= (s.owned.includes('packer') ? 10 : 6)); // 줄마다 6명 (일꾼이 팔면 잠깐 빌 수 있다)
    assert.ok(s.customers.every((c) => (c.ordered ?? c.qty) >= min && (c.ordered ?? c.qty) <= max), `${count}: ${s.customers.map((c) => c.ordered ?? c.qty)}`);
  }
});

test('돈 더미를 밟으면 money, 수금원이 있으면 알아서 걷는다', () => {
  const s = newGame(); s.cash = 20; at(s, cash.zone); run(s, 0.2);
  assert.equal(s.money, 20);
  const t = withOwned('cashier'); t.cash = 30; run(t, 12);
  assert.ok(t.money >= 30);
});

test('손이 차도 버리는 통으로 빠져나온다', () => {
  const s = newGame(); s.player.carry = many('cut', 5).concat(many('grill', 5));
  at(s, trash.zone); run(s, 1);
  assert.equal(s.player.carry.length, 0);
});

test('신발을 사면 빨라진다', () => {
  const a = newGame(); const b = withOwned('shoes'); const x = a.player.x;
  run(a, 0.5, { dx: 1, dz: 0 }); run(b, 0.5, { dx: 1, dz: 0 });
  assert.ok(b.player.x - x > (a.player.x - x) * 1.2);
});
