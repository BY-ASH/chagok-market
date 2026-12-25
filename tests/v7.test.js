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

test('강화는 종류가 많고 여러 단계: 처음은 싸고 점점 비싸진다', () => {
  for (const stage of [fish, meat]) {
    const list = Object.entries(stage.levels);
    assert.ok(list.length >= 12, `${list.length}`);
    for (const [id, level] of list) {
      assert.ok(level.costs.length >= 6, id);
      assert.ok(level.costs[0] <= 200, `${id} 처음 값`);
      assert.ok(level.costs.every((c, i) => !i || c > level.costs[i - 1]), id);
      assert.ok(level.name && level.icon && level.does, id);
    }
  }
});

test('시설 강화: 손질·굽기·낚시가 단계마다 빨라진다', () => {
  const s = rich(newGame());
  const cut = machineTime(s, fish, spec('cutter'));
  up(s, 'cut', 2);
  assert.ok(Math.abs(machineTime(s, fish, spec('cutter')) - cut / 1.3) < 1e-9);
  const grill = machineTime(s, fish, spec('oven'));
  up(s, 'grill');
  assert.ok(machineTime(s, fish, spec('oven')) < grill);
  const a = newGame(); at(a, fish.stations.fishing.zone); run(a, 1.5);
  const b = rich(newGame()); up(b, 'catch', 6); at(b, fish.stations.fishing.zone); run(b, 1.5);
  assert.ok(b.player.carry.length > a.player.carry.length);
});

test('일꾼 강화: 걸음과 짐이 늘어난다', () => {
  const s = rich(withOwned('porter'));
  const before = workerStats(s, fish);
  up(s, 'workSpeed', 2); up(s, 'workCarry', 2);
  const after = workerStats(s, fish);
  assert.equal(after.carry, before.carry + 6);
  assert.ok(after.speed > before.speed * 1.15);
});

test('컨베이어는 속도와 양을 더 올린다', () => {
  const moved = (levels) => {
    const s = withOwned('season', 'belt1'); Object.assign(s.levels, levels); s.arrive = -999;
    s.stations.cutter.out = many('cut', 60); s.stations.season.out = many('sea', 60);
    for (let i = 0; i < 20; i++) step(s, fish, { dx: 0, dz: 0 }, 0.1);
    return 60 - s.stations.cutter.out.length;
  };
  const base = moved({});
  assert.ok(moved({ beltSpeed: 4 }) >= base * 1.8);
  assert.ok(moved({ beltLoad: 2 }) >= base * 2.5);
});

test('아직 없는 시설의 강화는 잠겨 있다', () => {
  const s = rich(newGame());
  for (const id of ['season', 'pack', 'beltSpeed', 'beltLoad', 'workSpeed', 'workCarry']) {
    assert.equal(levelOpen(s, fish, id), false, id);
    assert.equal(act(s, fish, { type: 'level', id }), false, id);
  }
  s.owned = ['season', 'belt1', 'porter'];
  for (const id of ['season', 'beltSpeed', 'workCarry']) assert.equal(levelOpen(s, fish, id), true, id);
});

test('지금 올릴 수 있는 강화 수를 센다', () => {
  const s = newGame();
  assert.equal(affordable(s, fish), 0);
  s.money = 45;
  assert.ok(affordable(s, fish) >= 1);
  assert.equal(levelInfo(s, fish, 'cut').next, '+15%');
});

test('높은 강화 단계도 저장된다', () => {
  const s = rich(withOwned('porter'));
  up(s, 'move', 8); up(s, 'workCarry', 8); up(s, 'carry', 8);
  s.player.carry = many('fish', carryLimit(s, fish));
  const r = deserialize(serialize(s, fish), fish);
  assert.deepEqual([r.levels.move, r.levels.workCarry, r.player.carry.length], [8, 8, s.player.carry.length]);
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
