import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGE, newGame } from './helpers.js';
import { nextHint } from '../src/game/hint.js';

const { fishing, cutter, season, oven, packer, tree, counter, cash, trash } = STAGE.stations;
const hint = (change) => { const s = newGame(); change(s); return nextHint(s, STAGE); };

test('처음에는 낚시터', () => assert.equal(hint(() => {}), fishing.zone));
test('생선을 들면 손질대', () => assert.equal(hint((s) => { s.player.carry = ['fish']; }), cutter.in));
test('손질 생선을 들면 화덕', () => assert.equal(hint((s) => { s.player.carry = ['cut']; }), oven.in));
test('구이를 들면 판매대', () => assert.equal(hint((s) => { s.player.carry = ['grill']; }), counter.zone));
test('놓을 곳이 꽉 차면 버리는 통', () =>
  assert.equal(hint((s) => { s.player.carry = ['cut']; s.stations.oven.in = Array(10).fill('cut'); }), trash.zone));
test('구이가 익었으면 받기', () => assert.equal(hint((s) => { s.stations.oven.out = ['grill']; }), oven.out));
test('손질 생선이 있으면 받기', () => assert.equal(hint((s) => { s.stations.cutter.out = ['cut']; }), cutter.out));
test('판매대에 재고가 있고 손님이 있으면 판매대', () =>
  assert.equal(hint((s) => { s.stations.counter.in = ['grill']; s.customers = [{ want: 'grill', qty: 1 }]; }), counter.zone));
test('돈이 쌓였으면 돈', () => assert.equal(hint((s) => { s.cash = 5; }), cash.zone));

const spot = (id) => STAGE.shop.find((i) => i.id === id).zone;
test('낚는 중에는 가득 찰 때까지 낚시터', () =>
  assert.equal(hint((s) => { s.player.carry = ['fish']; Object.assign(s.player, { x: fishing.zone.x, z: fishing.zone.z }); }), fishing.zone));
test('살 돈이 있으면 구매 칸', () => assert.equal(hint((s) => { s.money = 30; }), spot('carry')));
test('양념대가 있으면 손질 생선은 양념대', () =>
  assert.equal(hint((s) => { s.owned = ['season']; s.player.carry = ['cut']; }), season.in));
test('도시락 손님이면 구이를 포장대로', () =>
  assert.equal(hint((s) => { s.owned = ['packer']; s.player.carry = ['grill']; s.customers = [{ want: 'box', qty: 1 }]; }), packer.in));
test('장작을 들면 화덕의 장작 칸', () => assert.equal(hint((s) => { s.owned = ['wood']; s.player.carry = ['wood']; }), oven.wood));
test('장작이 모자라면 나무터', () => assert.equal(hint((s) => { s.owned = ['wood']; }), tree.zone));
test('도시락이 되었으면 받기', () => assert.equal(hint((s) => { s.owned = ['packer']; s.stations.packer.out = ['box']; }), packer.out));
