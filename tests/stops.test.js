import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGES } from '../src/data/stages.js';
import { createState } from '../src/game/state.js';
import { step } from '../src/game/step.js';
import { serialize, deserialize } from '../src/game/save.js';
import { buyable } from '../src/game/shop.js';

const [fish, meat, gem, bakery] = STAGES.slice(0, 4).map((s) => s.data);
const still = { dx: 0, dz: 0 };
const many = (item, n) => Array(n).fill(item);
const guest = (id, want, qty, extra = {}) => ({ id, want, qty, vip: false, look: 0, wait: 0, ...extra });
const run = (s, stage, seconds, input = still) => { for (let i = 0; i < Math.round(seconds * 10); i++) { s.arrive = -999; step(s, stage, input, 0.1); } };
const game = (stage, ...owned) => { const s = createState(stage, 1); s.owned.push(...owned); return s; };
const at = (s, z) => { s.player.x = z.x; s.player.z = z.z; };
// 칸을 왼쪽에서 오른쪽으로 멈추지 않고 지나간다
const pass = (s, stage, zone) => { s.player.x = zone.x - 2.2; s.player.z = zone.z; run(s, stage, 0.9, { dx: 1, dz: 0 }); };
const count = (s, id) => s.stations[id].in.length + s.stations[id].out.length;

test('버림 칸은 지나가면 안 버리고, 멈춰 서면 버린다', () => {
  const s = game(fish, 'carry2'); s.player.carry = many('grill', 30);
  pass(s, fish, fish.stations.trash.zone);
  assert.equal(s.player.carry.length, 30);
  at(s, fish.stations.trash.zone); run(s, fish, 3);
  assert.equal(s.player.carry.length, 0);
});

test('시설 앞을 지나가면 안 집히고, 멈춰 서면 받는다', () => {
  const s = game(fish); s.stations.cutter.out = many('cut', 20);
  pass(s, fish, fish.stations.cutter.zone);
  assert.equal(s.player.carry.length, 0);
  at(s, fish.stations.cutter.zone); run(s, fish, 2);
  assert.equal(s.player.carry.length, 10);
});

test('돈 내는 칸은 지나가면 돈이 안 나가고, 0.5초 멈춰 서면 나간다', () => {
  for (const stage of [fish, meat, gem, bakery]) {
    const s = game(stage); s.money = 10000; s.pins = [stage.shop[0].id, null, null];
    pass(s, stage, stage.pads[0]);
    assert.equal(s.money, 10000, stage.id);
    at(s, stage.pads[0]); run(s, stage, 0.4);
    assert.equal(s.money, 10000, `${stage.id} 바로는 안 나간다`);
    run(s, stage, 3);
    assert.ok(s.money < 10000, stage.id);
  }
});

test('다 넣고 1초가 지나야 받기 시작한다', () => {
  const s = game(fish); s.player.carry = ['fish']; s.stations.cutter.out = many('cut', 10);
  at(s, fish.stations.cutter.zone); run(s, fish, 1);
  assert.deepEqual(s.player.carry, []);
  run(s, fish, 1);
  assert.ok(s.player.carry.includes('cut'));
});

test('판매대는 120개, 색깔은 40개까지 받는다', () => {
  for (const [stage, item, max] of [[fish, 'grill', 120], [meat, 'grill', 120], [gem, 'grill-r', 40], [bakery, 'grill', 120]]) {
    const s = game(stage, 'carry3');
    s.stations.counter.in = many(item, max - 5); s.player.carry = many(item, 20);
    at(s, stage.stations.counter.zone); run(s, stage, 3);
    assert.equal(s.stations.counter.in.length, max, stage.id);
    const r = deserialize(serialize(s, stage), stage);
    assert.equal(r?.stations.counter.in.length, max, `${stage.id} 저장`);
  }
});

test('화덕 컨베이어는 포장대 없이도 살 수 있고 판매대로 보낸다', () => {
  for (const stage of [fish, meat, gem, bakery]) {
    assert.ok(buyable(game(stage), stage).some((i) => i.id === 'belt3'), stage.id);
    assert.ok(stage.belts.belt3c, stage.id);
  }
  const s = game(fish, 'belt3'); s.stations.oven.out = many('grill', 30);
  run(s, fish, 10);
  assert.equal(s.stations.counter.in.length, 30);
  assert.equal(count(s, 'packer'), 0);
});

test('화덕 컨베이어는 기다리는 손님 쪽으로 나눠 보낸다', () => {
  const both = game(fish, 'belt3', 'packer'); both.customers = [guest(1, 'grill', 40), guest(2, 'box', 40)];
  both.stations.oven.out = many('grill', 20);
  run(both, fish, 6);
  const sold = (w) => 40 - (both.customers.find((c) => c.want === w)?.qty ?? 0);
  const toCounter = both.stations.counter.in.length + sold('grill');
  assert.ok(toCounter >= 8 && toCounter <= 12, `판매대 ${toCounter}`);
  assert.equal(20 - toCounter, count(both, 'packer') + both.stations.boxCounter.in.length + sold('box'));

  const boxOnly = game(fish, 'belt3', 'packer'); boxOnly.customers = [guest(1, 'box', 30)];
  boxOnly.stations.oven.out = many('grill', 20);
  run(boxOnly, fish, 6);
  assert.equal(boxOnly.stations.counter.in.length, 0);
});

test('운반원도 판매대와 포장대 양쪽에 나른다', () => {
  for (const stage of [fish, bakery, gem]) {
    const s = game(stage, 'porter', 'packer', 'belt4', 'clerk', 'clerk2');
    const c = stage.colors ? { color: 'r' } : {};
    const item = stage.colors ? 'grill-r' : 'grill';
    s.customers = [guest(1, 'grill', 90, c), guest(2, 'box', 90, c)];
    let packed = 0;
    for (let i = 0; i < 600; i++) {
      if (s.stations.oven.out.length < 20) s.stations.oven.out.push(item);
      run(s, stage, 0.1);
      packed = Math.max(packed, count(s, 'packer') + s.stations.boxCounter.in.length);
    }
    assert.ok(s.customers.every((guest_) => guest_.qty < 90) && packed > 0, `${stage.id} ${s.customers.map((x) => x.want + x.qty)}`);
  }
});

test('손님이 없으면 운반원이 판매대를 20개 넘게 채운다', () => {
  const s = game(fish, 'porter', 'packer', 'belt4'); s.stations.boxCounter.in = many('box', 30);
  for (let i = 0; i < 600; i++) { if (s.stations.oven.out.length < 20) s.stations.oven.out.push('grill'); run(s, fish, 0.1); }
  assert.ok(s.stations.counter.in.length > 20, `${s.stations.counter.in.length}`);
});

test('돈 내는 칸은 일하러 다니는 길에서 비켜 있다', () => {
  const off = (a, b, c) => { const dx = b.x - a.x, dz = b.z - a.z; const k = Math.max(0, Math.min(1, ((c.x - a.x) * dx + (c.z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a.x + dx * k - c.x, a.z + dz * k - c.z); };
  for (const stage of [fish, meat, gem, bakery]) {
    const P = stage.stations;
    const work = [P.fishing, P.vein2, P.vein3, P.cutter, P.season, P.oven, P.packer, P.counter, P.boxCounter, P.cash].filter(Boolean).map((s) => s.zone).concat(stage.tables ?? []);
    let crossed = 0;
    for (const pad of stage.pads) for (let i = 0; i < work.length; i++) for (let j = i + 1; j < work.length; j++) if (off(work[i], work[j], pad) < 0.9) crossed++;
    assert.ok(crossed <= (stage.tables ? 3 : 0), `${stage.id} ${crossed}`);
  }
});
