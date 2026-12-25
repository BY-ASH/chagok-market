import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGE, newGame, at, run } from './helpers.js';
import { newOrder } from '../src/game/sales.js';

const { season, oven, packer, counter, tree } = STAGE.stations;
const with_ = (...ids) => { const s = newGame(); s.owned.push(...ids); return s; };

test('양념대: 손질 생선 → 양념 생선', () => {
  const s = with_('season'); s.player.carry = ['cut']; at(s, season.in); run(s, 2);
  assert.deepEqual(s.stations.season.out, ['sea']);
});

test('안 산 시설 칸은 아무 일 없음', () => {
  const s = newGame(); s.player.carry = ['cut']; at(s, season.in); run(s, 2);
  assert.deepEqual(s.player.carry, ['cut']);
  assert.equal(s.stations.season.in.length, 0);
});

test('큰 화덕+장작: 1초에 1마리, 3마리에 장작 1개', () => {
  const s = with_('wood'); s.wood = 1; s.stations.oven.in = ['cut', 'cut', 'cut']; run(s, 3.1);
  assert.equal(s.stations.oven.out.length, 3);
  assert.equal(s.wood, 0);
});

test('장작이 없으면 작은 불 속도', () => {
  const s = with_('wood'); s.stations.oven.in = ['cut', 'cut', 'cut']; run(s, 2.1);
  assert.equal(s.stations.oven.out.length, 1);
});

test('나무터에서 장작을 해서 화덕에 넣는다', () => {
  const s = with_('wood'); at(s, tree.zone); run(s, 5);
  assert.deepEqual(s.player.carry, ['wood', 'wood', 'wood']);
  at(s, oven.wood); run(s, 1);
  assert.equal(s.wood, 3);
});

test('포장대: 구이 → 도시락', () => {
  const s = with_('packer'); s.player.carry = ['seagrill', 'grill']; at(s, packer.in); run(s, 4);
  assert.deepEqual(s.stations.packer.out, ['box', 'seabox']);
});

test('포장대를 사면 약 40%가 도시락 주문', () => {
  const s = with_('packer');
  const boxes = Array.from({ length: 1000 }, () => newOrder(s)).filter((o) => o.want === 'box').length;
  assert.ok(boxes > 350 && boxes < 450, `${boxes}`);
});

test('양념도시락은 18원', () => {
  const s = with_('packer'); s.stations.counter.in = ['seabox']; s.customers = [{ want: 'box', qty: 1 }];
  at(s, counter.zone); run(s, 1);
  assert.equal(s.cash, 18);
});

test('구이가 10개 차 있어도 도시락을 올릴 수 있다', () => {
  const s = with_('packer'); s.stations.counter.in = Array(10).fill('grill'); s.player.carry = ['box'];
  s.customers = []; s.arrive = -999; at(s, counter.zone); run(s, 1);
  assert.equal(s.stations.counter.in.length, 11);
});
