import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGE, newGame, withOwned, at, run, spot } from './helpers.js';
import { available } from '../src/game/shop.js';
import { machineTime, MACHINES, catchCount } from '../src/game/stations.js';

const ids = (s) => available(s, STAGE).map((i) => i.id);

test('구매는 20가지', () => assert.equal(STAGE.shop.length, 20));
test('처음에는 두 개가 보인다', () => assert.deepEqual(ids(newGame()), ['carry1', 'fisher']));
test('간판은 전부 산 뒤', () => {
  const s = newGame(); s.owned = STAGE.shop.slice(0, -1).map((i) => i.id);
  assert.deepEqual(ids(s), ['sign']);
});

test('돈이 모자라면 낸 만큼 저장, 마저 내면 구매', () => {
  const s = newGame(); s.money = 20; at(s, spot('carry1')); run(s, 3);
  assert.equal(s.money, 0);
  assert.equal(s.paid.carry1, 20);
  s.money = 1000; const events = run(s, 3);
  assert.ok(events.includes('buy:carry1'));
  assert.equal(s.money, 1000 - (STAGE.shop[0].price - 20));
});

test('날쌘 기계는 1.5배, 쌍작살은 5마리씩', () => {
  const s = newGame(); const before = machineTime(s, STAGE, MACHINES[0]);
  s.owned.push('speed');
  assert.ok(Math.abs(before / machineTime(s, STAGE, MACHINES[0]) - 1.5) < 1e-9);
  assert.equal(catchCount(withOwned('spear')), 5);
});

test('간판을 사면 완료', () => {
  const s = newGame(); s.owned = STAGE.shop.slice(0, -1).map((i) => i.id); s.money = 1e6;
  at(s, spot('sign'));
  assert.ok(run(s, 4).includes('finale')) // 완성은 단체 주문 뒤 (v4.test.js);
  assert.equal(s.done, false);
});

test('칸끼리 넉넉히 떨어져 있다', () => {
  const zones = [];
  for (const [name, place] of Object.entries(STAGE.stations)) {
    for (const [key, z] of Object.entries(place)) if (typeof z === 'object') zones.push({ name: `${name}.${key}`, station: name, z });
  }
  const problems = [];
  for (const a of zones) for (const b of zones) {
    if (a.name < b.name && Math.hypot(a.z.x - b.z.x, a.z.z - b.z.z) < a.z.r + b.z.r + 0.4) problems.push(`${a.name} ↔ ${b.name}`);
  }
  const needs = (e) => (e.name === 'oven.wood' || e.station === 'tree' ? 'wood' : ['season', 'packer'].includes(e.station) ? e.station : null);
  for (const item of STAGE.shop) {
    const before = STAGE.shop.slice(0, STAGE.shop.indexOf(item)).map((i) => i.id);
    for (const e of zones) {
      if (needs(e) && !before.includes(needs(e))) continue;
      const gap = Math.hypot(e.z.x - item.zone.x, e.z.z - item.zone.z) - e.z.r - item.zone.r;
      if (gap < 0.2) problems.push(`${item.id} ↔ ${e.name} (${gap.toFixed(2)})`);
    }
  }
  STAGE.shop.forEach((a, i) => {
    const b = STAGE.shop[i + 1]; // 동시에 보일 수 있는 두 칸
    if (b && Math.hypot(a.zone.x - b.zone.x, a.zone.z - b.zone.z) < a.zone.r * 2 + 0.2) problems.push(`${a.id} ↔ ${b.id}`);
  });
  assert.deepEqual(problems, []);
});

test('컨베이어는 밟는 칸 위를 지나가지 않는다', () => {
  const zones = Object.values(STAGE.stations).flatMap((p) => Object.values(p).filter((v) => typeof v === 'object'))
    .concat(STAGE.shop.map((i) => i.zone));
  for (const [id, path] of Object.entries(STAGE.belts)) {
    for (let i = 0; i + 1 < path.length; i++) {
      const [ax, az] = path[i]; const [bx, bz] = path[i + 1];
      for (const zone of zones) {
        const t = Math.max(0, Math.min(1, ((zone.x - ax) * (bx - ax) + (zone.z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
        const gap = Math.hypot(zone.x - ax - t * (bx - ax), zone.z - az - t * (bz - az)) - zone.r;
        assert.ok(gap > 0.2, `${id} 구간 ${i} ↔ (${zone.x}, ${zone.z}) ${gap.toFixed(2)}`);
      }
    }
  }
});
