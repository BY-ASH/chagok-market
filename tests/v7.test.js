import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGE as fish, newGame, withOwned, at, many, run } from './helpers.js';
import { STAGE as meat } from '../src/data/stage-meat.js';
import { STAGES } from '../src/data/stages.js';
import { mirrorStage } from '../src/data/mirror.js';
import { createState } from '../src/game/state.js';
import { step } from '../src/game/step.js';
import { act, JOBS } from '../src/game/actions.js';
import { levelOpen, levelInfo, affordable } from '../src/game/upgrades.js';
import { machineTime, MACHINES, carryLimit } from '../src/game/stations.js';
import { workerStats } from '../src/game/workers.js';
import { serialize, deserialize } from '../src/game/save.js';
import { createDemo, stepDemo } from '../src/game/demo.js';

const spec = (id) => MACHINES.find((m) => m.id === id);
const rich = (s) => { s.money = 1e6; return s; };
const up = (s, id, times = 1, stage = fish) => { for (let i = 0; i < times; i++) act(s, stage, { type: 'level', id }); };

test('강화는 캐릭터·시설·일꾼 3종류, 9단계, 3단계마다 특별 보너스', () => {
  for (const stage of [fish, meat]) {
    assert.deepEqual(Object.values(stage.levels).map((l) => l.name), ['캐릭터', '시설', '일꾼']);
    for (const [id, level] of Object.entries(stage.levels)) {
      assert.equal(level.costs.length, 9, id);
      assert.ok(level.costs[0] <= 100, `${id} 처음 값`);
      assert.ok(level.costs.every((c, i) => !i || c > level.costs[i - 1]), id);
      assert.deepEqual(level.perks.map((p) => p.at), [3, 6, 9], id);
      assert.ok(level.perks.every((p) => p.name && p.text), id);
    }
  }
});

test('캐릭터: 걸음과 짐, 3단계 큰손, 9단계 모으기 2배', () => {
  const s = rich(newGame());
  up(s, 'me', 2); assert.equal(carryLimit(s, fish), 14);
  up(s, 'me'); assert.equal(carryLimit(s, fish), 26);
  const a = rich(newGame()); up(a, 'me', 8); at(a, fish.stations.fishing.zone); run(a, 1.5);
  const b = rich(newGame()); up(b, 'me', 9); at(b, fish.stations.fishing.zone); run(b, 1.5);
  assert.ok(b.player.carry.length >= a.player.carry.length * 1.6);
});

test('시설: 기계와 컨베이어가 함께 빨라지고, 3단계부터 벨트가 더 싣는다', () => {
  const s = rich(newGame());
  const before = machineTime(s, fish, spec('cutter'));
  up(s, 'facility', 2);
  assert.ok(Math.abs(machineTime(s, fish, spec('cutter')) - before / 1.2) < 1e-9);
  const moved = (facility) => {
    const t = withOwned('season', 'belt1'); t.levels.facility = facility; t.arrive = -999;
    t.stations.cutter.out = many('cut', 60); t.stations.season.out = many('sea', 60);
    for (let i = 0; i < 20; i++) step(t, fish, { dx: 0, dz: 0 }, 0.1);
    return 60 - t.stations.cutter.out.length;
  };
  assert.ok(moved(3) >= moved(0) * 2.2);
});

test('일꾼: 걸음과 짐, 일꾼이 있어야 열린다', () => {
  const none = rich(newGame());
  assert.equal(levelOpen(none, fish, 'staff'), false);
  assert.equal(act(none, fish, { type: 'level', id: 'staff' }), false);
  const s = rich(withOwned('porter'));
  const before = workerStats(s, fish);
  up(s, 'staff', 3);
  assert.equal(workerStats(s, fish).carry, before.carry + 19);
  assert.ok(workerStats(s, fish).speed > before.speed * 1.15);
});

test('강화 카드: 지금 값, 다음 값, 다음 특별 보너스', () => {
  const s = newGame();
  assert.equal(affordable(s, fish), 0);
  s.money = 100;
  assert.ok(affordable(s, fish) >= 1);
  const info = levelInfo(s, fish, 'me');
  assert.deepEqual([info.now, info.next, info.perk.name], ['걸음 +0% · 짐 10개', '걸음 +4% · 짐 12개', '큰손']);
  s.levels.me = 9;
  assert.equal(levelInfo(s, fish, 'me').perk, undefined);
});

test('예전 저장의 강화는 새 3가지로 옮겨지고 가게는 그대로다', () => {
  const s = rich(withOwned('porter'));
  const old = JSON.parse(serialize(s, fish));
  old.levels = { move: 2, carry: 5, value: 4, catch: 3, beltLoad: 6, workCarry: 8 };
  old.carry = many('fish', 22);
  const r = deserialize(JSON.stringify(old), fish);
  assert.deepEqual(r.levels, { me: 5, facility: 6, staff: 8 });
  assert.equal(r.player.carry.length, 22);
});

test('점원이 있어도 돈은 밟거나 수금원이 걷는다', () => {
  const s = withOwned('clerk'); s.cash = 30; run(s, 12);
  assert.equal(s.money, 0);
  assert.equal(s.cash >= 30, true);
  const t = withOwned('cashier'); t.cash = 30; t.arrive = -999; run(t, 12);
  assert.ok(t.money >= 30);
  assert.equal(t.cash, 0);
});

test('수금원은 돈 칸까지 걸어가야 걷는다', () => {
  const s = withOwned('cashier'); s.arrive = -999; run(s, 0.2);
  const worker = s.workers.find((w) => w.hire === 'cashier');
  Object.assign(worker, { x: -6, z: -8 }); s.cash = 50; run(s, 0.3);
  assert.equal(s.money, 0);
  run(s, 6);
  assert.equal(s.money, 50);
  for (const stage of [fish, meat]) assert.ok(stage.shop.some((i) => i.id === 'cashier'), stage.id);
  assert.ok(JOBS.some((j) => j.role === 'cashier') && meat.jobs.some((j) => j.role === 'cashier'));
});

test('2단계에만 가게 밖 구경길이 있고 좌우 바꾸기도 따라간다', () => {
  const [one, two] = STAGES;
  assert.equal(one.data.stroll, undefined);
  const stroll = two.data.stroll;
  assert.equal(stroll.previous.id, 'fish');
  const flipped = mirrorStage(two.data).stroll;
  assert.equal(flipped.door.x, -stroll.door.x);
  assert.equal(flipped.offset.x, -stroll.offset.x);
});

test('문으로 나가면 구경 자리까지 걸어갈 수 있고 담장은 못 넘는다', () => {
  for (const stage of [STAGES[1].data, mirrorStage(STAGES[1].data)]) {
    const s = createState(stage, 1);
    const { door, look } = stage.stroll;
    const side = Math.sign(door.x);
    const go = (dx, dz, seconds) => { for (let i = 0; i < seconds * 10; i++) step(s, stage, { dx, dz }, 0.1); };
    Object.assign(s.player, { x: 0, z: -4 }); go(side, 0, 6);
    assert.ok(Math.abs(s.player.x) <= stage.bounds.maxX + 1e-9, '문이 아닌 곳');
    Object.assign(s.player, { x: 0, z: door.z }); go(side, 0, 6);
    assert.ok(Math.abs(s.player.x - look.x) < 1.5, `${s.player.x}`);
    go(-side, 0, 8);
    assert.ok(Math.abs(s.player.x) <= stage.bounds.maxX, '돌아올 수 있다');
  }
});

test('구경하는 이전 가게는 저절로 돌아간다', () => {
  const demo = createDemo(fish);
  assert.ok(!demo.owned.includes('sign'));
  for (let i = 0; i < 1200; i++) stepDemo(demo, fish, 0.1);
  assert.ok(demo.stats.sold > 100, `${demo.stats.sold}`);
  assert.equal(demo.done, false);
});
