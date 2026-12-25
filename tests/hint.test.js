import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGE, newGame, many, order, spot } from './helpers.js';
import { nextHint, tip } from '../src/game/hint.js';

const { fishing, cutter, season, oven, packer, tree, counter, cash, trash } = STAGE.stations;
const hint = (change) => { const s = newGame(); change(s); return nextHint(s, STAGE); };
const stand = (s, zone) => Object.assign(s.player, { x: zone.x, z: zone.z });

test('처음에는 낚시터', () => assert.equal(hint(() => {}), fishing.zone));
test('낚는 중에는 가득 찰 때까지 낚시터', () => assert.equal(hint((s) => { s.player.carry = ['fish']; stand(s, fishing.zone); }), fishing.zone));
test('생선 → 손질대, 손질 → 화덕, 구이 → 판매대', () => {
  assert.equal(hint((s) => { s.player.carry = ['fish']; }), cutter.in);
  assert.equal(hint((s) => { s.player.carry = ['cut']; }), oven.in);
  assert.equal(hint((s) => { s.player.carry = ['grill']; }), counter.zone);
});
test('한 종류가 막히면 다른 종류를 먼저', () =>
  assert.equal(hint((s) => { s.player.carry = ['cut', 'grill']; s.stations.oven.in = many('cut', 60); }), counter.zone));
test('놓을 곳이 모두 꽉 차면 버리는 통', () =>
  assert.equal(hint((s) => { s.player.carry = ['cut']; s.stations.oven.in = many('cut', 60); }), trash.zone));
test('구이·손질 생선·도시락이 있으면 받기', () => {
  assert.equal(hint((s) => { s.stations.oven.out = ['grill']; }), oven.out);
  assert.equal(hint((s) => { s.stations.cutter.out = ['cut']; }), cutter.out);
  assert.equal(hint((s) => { s.owned = ['packer']; s.stations.packer.out = ['box']; }), packer.out);
});
test('살 돈이 있으면 구매 칸', () => assert.equal(hint((s) => { s.money = 1000; }), spot('carry1')));
test('돈이 쌓였으면 돈', () => assert.equal(hint((s) => { s.cash = 500; }), cash.zone));
test('양념대·포장대·장작 안내', () => {
  assert.equal(hint((s) => { s.owned = ['season']; s.player.carry = ['cut']; }), season.in);
  assert.equal(hint((s) => { s.owned = ['packer']; s.player.carry = ['grill']; s.customers = [order('box', 3)]; }), packer.in);
  assert.equal(hint((s) => { s.owned = ['wood']; s.player.carry = ['wood']; }), oven.wood);
  assert.equal(hint((s) => { s.owned = ['wood']; }), tree.zone);
});
test('첫 안내 문구는 처음에만', () => {
  const s = newGame();
  assert.match(tip(s, STAGE), /낚시/);
  s.player.carry = ['fish']; assert.match(tip(s, STAGE), /손질/);
  s.stats.sold = 50; assert.equal(tip(s, STAGE), '');
});
