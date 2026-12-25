import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGE as fish, newGame, at, many, run } from './helpers.js';
import { STAGE as meat } from '../src/data/stage-meat.js';
import { createState } from '../src/game/state.js';
import { step } from '../src/game/step.js';
import { act } from '../src/game/actions.js';
import { SKINS, readSkin } from '../src/data/skins.js';
import { levelInfo } from '../src/game/upgrades.js';
import { JOBS } from '../src/game/actions.js';

test('시설은 칸이 하나: 넣고 받는 칸, 장작 칸이 같다', () => {
  for (const stage of [fish, meat]) {
    for (const id of ['cutter', 'season', 'oven', 'packer']) {
      const { in: put, out, zone } = stage.stations[id];
      assert.ok(put === zone && out === zone, `${stage.id} ${id}`);
    }
    assert.equal(stage.stations.oven.wood, stage.stations.oven.zone);
  }
});

test('한 칸에서: 재료를 들고 있으면 넣고, 다 넣으면 나온 것을 받는다', () => {
  const s = newGame(); s.arrive = -999;
  s.player.carry = many('fish', 3); s.stations.cutter.out = many('cut', 2);
  at(s, fish.stations.cutter.zone);
  run(s, 2);
  assert.equal(s.player.carry.filter((i) => i === 'fish').length, 0);
  assert.equal(s.player.carry.filter((i) => i === 'cut').length, 5);
});

test('화덕 칸 하나로 장작도 넣는다', () => {
  const s = newGame(); s.owned.push('wood'); s.arrive = -999;
  s.player.carry = ['wood', 'wood', 'cut'];
  at(s, fish.stations.oven.zone); run(s, 1);
  assert.ok(s.wood >= 1);
  assert.ok(!s.player.carry.includes('wood') && !s.player.carry.includes('cut'));
});

test('배식대 한 칸: 들고 오면 놓기만 하고, 빈손으로 오면 집는다', () => {
  const s = createState(meat, 1); s.arrive = -999;
  const go = (seconds) => { for (let i = 0; i < seconds * 10; i++) step(s, meat, { dx: 0, dz: 0 }, 0.1); };
  s.player.carry = ['grill', 'grill'];
  at(s, meat.stations.counter.zone); go(2);
  assert.equal(s.stations.counter.in.length, 2);
  assert.deepEqual(s.player.carry, []);
  s.player.x = 0; s.player.z = -8; go(0.5);
  at(s, meat.stations.counter.zone); go(2);
  assert.deepEqual(s.player.carry, ['grill', 'grill']);
});

test('우선 주문과 거절은 없다', () => {
  const s = newGame();
  assert.equal(act(s, fish, { type: 'first', id: 1 }), false);
  assert.equal(act(s, fish, { type: 'refuse', id: 1 }), false);
});

test('스킨: 6가지 이상, 이름과 모양이 다르고, 모르는 값은 기본', () => {
  assert.ok(SKINS.length >= 6);
  assert.equal(new Set(SKINS.map((s) => s.id)).size, SKINS.length);
  assert.equal(new Set(SKINS.map((s) => `${s.look.hat}-${s.look.coat}`)).size, SKINS.length);
  for (const skin of SKINS) assert.ok(skin.name && skin.look.coat !== undefined && skin.look.hat, skin.id);
  assert.equal(readSkin('chef').id, 'chef');
  assert.equal(readSkin('dragon').id, SKINS[0].id);
  assert.equal(readSkin(undefined).id, SKINS[0].id);
});

test('강화 카드: 지금 값과 다음 값, 값', () => {
  const s = newGame(); s.levels.carry = 1; s.levels.value = 2;
  assert.deepEqual(levelInfo(s, fish, 'carry'), { at: 1, max: 5, now: '12개', next: '14개', cost: 200 });
  assert.deepEqual(levelInfo(s, fish, 'value'), { at: 2, max: 5, now: '+12%', next: '+18%', cost: 1200 });
  s.levels.move = 5;
  assert.deepEqual(levelInfo(s, fish, 'move'), { at: 5, max: 5, now: '+25%', next: null, cost: undefined });
});

test('일꾼 일마다 그림과 설명이 있다', () => {
  for (const job of [...JOBS, ...meat.jobs]) assert.ok(job.icon && job.does.length > 8, job.role);
});
