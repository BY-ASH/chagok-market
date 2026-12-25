import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGE, newGame, at, run } from './helpers.js';
import { available } from '../src/game/shop.js';
import { carryLimit, machineTime, MACHINES } from '../src/game/stations.js';

const spot = (id) => STAGE.shop.find((i) => i.id === id).zone;
const ids = (s) => available(s, STAGE).map((i) => i.id);

test('가격 합계 4910', () => assert.equal(STAGE.shop.reduce((sum, i) => sum + i.price, 0), 4910));
test('처음에는 두 개가 보인다', () => assert.deepEqual(ids(newGame()), ['carry', 'fisher']));
test('간판은 전부 산 뒤', () => {
  const s = newGame(); s.owned = STAGE.shop.slice(0, -1).map((i) => i.id);
  assert.deepEqual(ids(s), ['sign']);
});

test('돈이 모자라면 낸 만큼 저장', () => {
  const s = newGame(); s.money = 10; at(s, spot('carry')); run(s, 3);
  assert.equal(s.money, 0);
  assert.equal(s.paid.carry, 10);
});

test('마저 내면 구매', () => {
  const s = newGame(); s.money = 10; at(s, spot('carry')); run(s, 3);
  at(s, STAGE.start); run(s, 1);
  s.money = 100; at(s, spot('carry'));
  const events = run(s, 3);
  assert.ok(s.owned.includes('carry'));
  assert.ok(events.includes('buy'));
  assert.equal(s.money, 80);
  assert.equal(carryLimit(s), 6);
});

test('날쌘 기계는 1.5배', () => {
  const s = newGame(); const cutter = MACHINES[0];
  const before = machineTime(s, STAGE, cutter); s.owned.push('speed');
  assert.ok(Math.abs(before / machineTime(s, STAGE, cutter) - 1.5) < 1e-9);
});

test('쌍작살은 2마리씩', () => {
  const s = newGame(); s.owned.push('spear'); at(s, STAGE.stations.fishing.zone); run(s, 1);
  assert.equal(s.player.carry.length, 2);
});

test('간판을 사면 완료', () => {
  const s = newGame(); s.owned = STAGE.shop.slice(0, -1).map((i) => i.id); s.money = 1500;
  at(s, spot('sign'));
  assert.ok(run(s, 4).includes('done'));
  assert.equal(s.done, true);
});

test('구매 칸은 그때 쓰는 시설 칸과 겹치지 않는다', () => {
  const zones = [];
  for (const [name, place] of Object.entries(STAGE.stations)) {
    for (const [key, z] of Object.entries(place)) if (typeof z === 'object') zones.push({ name: `${name}.${key}`, station: name, key, z });
  }
  const needs = (e) => (e.name === 'oven.wood' || e.station === 'tree' ? 'wood' : ['season', 'packer'].includes(e.station) ? e.station : null);
  const problems = [];
  for (const item of STAGE.shop) {
    const have = new Set();
    const add = (id) => STAGE.shop.find((i) => i.id === id).requires.forEach((r) => { have.add(r); add(r); });
    add(item.id);
    // 늦게 살 수도 있으니, 이 물건보다 먼저 살 수 있는 시설은 모두 있다고 본다
    for (const other of STAGE.shop.slice(0, STAGE.shop.indexOf(item))) have.add(other.id);
    for (const e of zones) {
      if (needs(e) && !have.has(needs(e))) continue;
      if (Math.hypot(e.z.x - item.zone.x, e.z.z - item.zone.z) < 1.75) problems.push(`${item.id} ↔ ${e.name}`);
    }
  }
  for (const a of zones) for (const b of zones) {
    if (a.name < b.name && Math.hypot(a.z.x - b.z.x, a.z.z - b.z.z) < 1.75) problems.push(`${a.name} ↔ ${b.name}`);
  }
  assert.deepEqual(problems, []);
});
