import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGE, newGame, withOwned, at, many, order, run, step, goBuy } from './helpers.js';
import { buyable, available } from '../src/game/shop.js';
import { act } from '../src/game/actions.js';
import { carryLimit } from '../src/game/stations.js';
import { serialize, deserialize } from '../src/game/save.js';
import { mirrorStage } from '../src/data/mirror.js';
import { finishStage, readProgress } from '../src/game/progress.js';

const quiet = (s) => { s.arrive = -999; return s; };
const ids = (s) => buyable(s, STAGE).map((i) => i.id);
const pinned = (s) => available(s, STAGE).map((i) => i.id);

test('원하는 것부터: 꼭 필요한 순서만 남는다', () => {
  const s = newGame();
  for (const id of ['carry1', 'fisher', 'season', 'porter', 'wood', 'packer', 'spear', 'clerk', 'shoes', 'speed']) assert.ok(ids(s).includes(id), id);
  for (const id of ['carry2', 'belt1', 'belt3', 'clerk2', 'lumber', 'crew', 'sign']) assert.ok(!ids(s).includes(id), id);
  s.owned.push('packer', 'porter', 'season');
  for (const id of ['belt1', 'belt3', 'belt4', 'clerk2', 'crew']) assert.ok(ids(s).includes(id), id);
});

test('찜은 3칸, 사면 그 칸에 추천이 채워지고 다른 칸은 그대로', () => {
  const s = newGame();
  assert.equal(pinned(s).length, 3);
  assert.equal(act(s, STAGE, { type: 'pin', id: 'spear' }), false, '빈 칸이 없음');
  act(s, STAGE, { type: 'unpin', id: pinned(s)[1] });
  assert.equal(act(s, STAGE, { type: 'pin', id: 'spear' }), true);
  assert.equal(pinned(s)[1], 'spear');
  assert.equal(act(s, STAGE, { type: 'pin', id: 'spear' }), false);
  s.money = 1e5; at(s, STAGE.pads[1]); run(s, 4);
  assert.ok(s.owned.includes('spear'));
  assert.equal(available(s, STAGE).length, 3);
  assert.equal(available(s, STAGE)[1].zone, STAGE.pads[1]);
  const left = s.money; run(s, 3);
  assert.equal(s.money, left, '새로 올라온 것에는 벗어나기 전까지 돈이 안 나간다');
});

test('간판은 14개만 사도 살 수 있고, 살 수 없는 판매대의 단체 주문은 없다', () => {
  const s = quiet(newGame());
  s.owned = STAGE.shop.filter((i) => !['sign', 'packer', 'belt3', 'belt4', 'clerk2', 'carry3'].includes(i.id)).map((i) => i.id);
  assert.ok(ids(s).includes('sign'));
  s.money = 1e6; goBuy(s, 'sign'); run(s, 4);
  assert.deepEqual(s.customers.filter((c) => c.finale).map((c) => c.want), ['grill']);
});

test('스킬 고르기: 달리기는 빨라지고, 손님 부르기는 값이 1.5배', () => {
  const a = newGame(); const b = newGame(); act(b, STAGE, { type: 'skill', id: 'dash' });
  const x = a.player.x;
  step(b, STAGE, { dx: 0, dz: 0, skill: true }, 0.1); run(a, 0.5, { dx: 1, dz: 0 }); run(b, 0.5, { dx: 1, dz: 0 });
  assert.ok(b.player.x - x > (a.player.x - x) * 1.4);
  const c = quiet(newGame()); act(c, STAGE, { type: 'skill', id: 'call' });
  step(c, STAGE, { dx: 0, dz: 0, skill: true }, 0.1);
  c.stations.counter.in = many('grill', 2); c.customers = [{ ...order('grill', 2), wait: 99 }];
  at(c, STAGE.stations.counter.zone); run(c, 0.5);
  assert.equal(c.cash, 16); // 5 × 1.5 = 7.5 → 8
  assert.equal(act(c, STAGE, { type: 'skill', id: 'volley' }), false, '대기 중에는 못 바꾼다');
});

test('판매가: 싸게 팔면 손님이 자주, 비싸게 팔면 값이 오른다', () => {
  const low = newGame(); act(low, STAGE, { type: 'price', mode: 'low' });
  const high = newGame(); act(high, STAGE, { type: 'price', mode: 'high' });
  run(low, 3); run(high, 3);
  assert.ok(low.customers.length > high.customers.length);
  quiet(high); high.stations.counter.in = many('grill', 4); high.customers = [{ ...order('grill', 4), wait: 99 }];
  at(high, STAGE.stations.counter.zone); run(high, 1);
  assert.equal(high.cash, 24); // 5 × 1.25 ≈ 6
});

test('반복 강화: 값이 점점 비싸지고 5단계까지', () => {
  const s = newGame(); s.money = 1e5; const before = s.money;
  act(s, STAGE, { type: 'level', id: 'carry' }); const first = before - s.money;
  const mid = s.money; act(s, STAGE, { type: 'level', id: 'carry' });
  assert.ok(mid - s.money > first);
  for (let i = 0; i < 9; i++) act(s, STAGE, { type: 'level', id: 'carry' });
  assert.equal(s.levels.carry, 5);
  assert.equal(carryLimit(s, STAGE), 20);
  const poor = newGame(); assert.equal(act(poor, STAGE, { type: 'level', id: 'move' }), false);
});

test('갈림길: 6개를 산 뒤 하나만 고른다', () => {
  const s = newGame(); s.money = 1e4;
  assert.equal(act(s, STAGE, { type: 'fork', id: 'charcoal' }), false);
  s.owned = ['carry1', 'fisher', 'season', 'porter', 'shoes', 'clerk'];
  assert.equal(act(s, STAGE, { type: 'fork', id: 'charcoal' }), true);
  assert.equal(act(s, STAGE, { type: 'fork', id: 'turbo' }), false);
});

test('일꾼 추가 고용과 일 바꾸기', () => {
  const s = newGame(); s.money = 1e4;
  act(s, STAGE, { type: 'hire' }); act(s, STAGE, { type: 'hire' }); run(s, 0.2);
  assert.equal(s.workers.length, 2);
  assert.equal(s.money, 1e4 - 300 - 600);
  assert.equal(act(s, STAGE, { type: 'assign', hire: 'extra1', role: 'lumber' }), false, '화덕이 없음');
  assert.equal(act(s, STAGE, { type: 'assign', hire: 'extra1', role: 'fisher' }), true);
  run(s, 8);
  assert.ok(s.stations.cutter.out.length + s.stations.cutter.in.length > 0);
  act(s, STAGE, { type: 'hire' }); act(s, STAGE, { type: 'hire' });
  assert.equal(act(s, STAGE, { type: 'hire' }), false, '4명까지');
});

test('주문 골라 받기: 먼저 받기와 거절', () => {
  const s = quiet(newGame());
  s.customers = [1, 2, 3].map((id) => ({ ...order('grill', 2), id }));
  act(s, STAGE, { type: 'first', id: 3 });
  assert.deepEqual(s.customers.map((c) => c.id), [3, 1, 2]);
  s.combo = 4; s.comboLeft = 5; act(s, STAGE, { type: 'refuse', id: 1 });
  assert.deepEqual(s.customers.map((c) => c.id), [3, 2]);
  assert.equal(s.comboLeft, 0);
});

test('다 깬 뒤 자유 모드: 큰 주문이 계속 온다', () => {
  const s = quiet(withOwned('sign')); s.done = true; s.customers = [];
  run(s, 46);
  const rush = s.customers.find((c) => c.rush);
  assert.ok(rush && rush.qty >= 40);
  s.stations.counter.in = many('grill', rush.qty); at(s, STAGE.stations.counter.zone); run(s, 6);
  assert.equal(s.stats.rush, 1);
});

test('고른 것들이 저장된다. 옛 저장도 읽는다', () => {
  const s = newGame(); s.money = 1e5; s.owned = ['porter', 'carry1', 'fisher', 'season', 'shoes', 'clerk'];
  for (const a of [{ type: 'fork', id: 'turbo' }, { type: 'price', mode: 'high' }, { type: 'skill', id: 'dash' }, { type: 'level', id: 'value' }, { type: 'hire' }]) act(s, STAGE, a);
  s.pins = ['spear', null, 'packer']; run(s, 0.2); act(s, STAGE, { type: 'assign', hire: 'porter', role: 'fisher' });
  const r = deserialize(serialize(s, STAGE), STAGE);
  assert.deepEqual([r.fork, r.price, r.skillId, r.levels.value, r.pins], ['turbo', 'high', 'dash', 1, ['spear', null, 'packer']]);
  assert.deepEqual(r.workers.map((w) => [w.hire, w.role]).sort(), s.workers.map((w) => [w.hire, w.role]).sort());
  const old = JSON.parse(serialize(withOwned('carry1', 'fisher'), STAGE));
  for (const key of ['pins', 'fork', 'price', 'skillId', 'levels', 'hired']) delete old[key];
  old.workers = [{ role: 'fisher', x: 0, z: 0, carry: [], job: 'load' }];
  const o = deserialize(JSON.stringify(old), STAGE);
  assert.equal(o.pins.filter(Boolean).length, 3);
  assert.deepEqual(o.workers.map((w) => [w.hire, w.role]), [['fisher', 'fisher']]);
  for (const bad of [{ pins: ['dragon'] }, { fork: 'x' }, { price: 'free' }, { levels: { move: 9 } }, { hired: 99 }]) {
    assert.equal(deserialize(JSON.stringify({ ...JSON.parse(serialize(newGame(), STAGE)), ...bad }), STAGE), null, JSON.stringify(bad));
  }
});

test('좌우 바꾸기: 모든 자리가 뒤집힌다', () => {
  const m = mirrorStage(STAGE);
  assert.equal(m.stations.fishing.zone.x, -STAGE.stations.fishing.zone.x);
  assert.equal(m.pads[0].x, -STAGE.pads[0].x);
  assert.equal(m.belts.belt2[1][0], -STAGE.belts.belt2[1][0]);
  assert.equal(m.id, STAGE.id);
});

test('모든 물건을 사면 왕관이 남는다', () => {
  let p = finishStage({}, 'fish', 900, true);
  p = finishStage(p, 'fish', 800, false);
  assert.deepEqual(p.fish, { best: 800, stars: 2, crown: true });
  assert.deepEqual(readProgress(JSON.stringify(p)), p);
});
