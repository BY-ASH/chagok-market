import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGE as MEAT } from '../src/data/stage-meat.js';
import { STAGES } from '../src/data/stages.js';
import { createState } from '../src/game/state.js';
import { step } from '../src/game/step.js';
import { act } from '../src/game/actions.js';
import { serialize, deserialize } from '../src/game/save.js';
import { nextHint } from '../src/game/hint.js';
import { buyable } from '../src/game/shop.js';
import { mirrorStage } from '../src/data/mirror.js';

const game = (...owned) => { const s = createState(MEAT, 1); s.owned.push(...owned); return s; };
const at = (s, z) => { s.player.x = z.x; s.player.z = z.z; };
const run = (s, seconds, input = { dx: 0, dz: 0 }) => {
  const events = [];
  for (let i = 0; i < Math.round(seconds * 10); i++) events.push(...step(s, MEAT, input, 0.1));
  return events;
};
const guest = (id, seat, want, qty) => ({ id, seat, want, qty, vip: false, look: 0, wait: 0 });
const full = (s) => { s.arrive = -999; return s; };

test('2단계를 고를 수 있고 새 스킬은 달리기', () => {
  assert.equal(STAGES[1].data, MEAT);
  assert.equal(MEAT.id, 'meat');
  assert.equal(game().skillId, 'dash');
  for (const item of ['fish', 'cut', 'sea', 'grill', 'seagrill', 'box', 'seabox', 'wood', 'bill']) assert.ok(MEAT.theme.items[item]?.shape, item);
});

test('빈 식탁이 있어야 손님이 들어온다', () => {
  const s = game();
  run(s, 20);
  assert.deepEqual(s.customers.map((c) => c.seat).sort(), [0, 1, 2]);
  s.customers = []; s.tables[0].dirty = true; s.tables[1].dirty = true;
  run(s, 20);
  assert.deepEqual(s.customers.map((c) => c.seat), [2]);
  const more = game('table4'); run(more, 20);
  assert.equal(more.customers.length, 4);
});

test('식탁에 음식을 나르면 값을 받고, 먹고 나가면 식탁이 더러워지고, 치우면 다시 온다', () => {
  const s = full(game());
  s.customers = [guest(1, 0, 'grill', 2)];
  s.player.carry = ['grill', 'grill', 'grill'];
  at(s, MEAT.tables[0]);
  const events = run(s, 1);
  assert.equal(s.cash, 2 * MEAT.prices.grill + Math.round(2 * MEAT.prices.grill * MEAT.bonus.fast));
  assert.ok(events.some((e) => e.startsWith('served:grill')));
  assert.deepEqual(s.player.carry, ['grill']);
  assert.equal(s.customers.length, 1, '먹는 중');
  s.player.x = 0; s.player.z = -7;
  run(s, MEAT.times.eat);
  assert.equal(s.customers.length, 0);
  assert.equal(s.tables[0].dirty, true);
  at(s, MEAT.tables[0]);
  assert.ok(run(s, MEAT.times.clean + 0.2).includes('clean'));
  assert.equal(s.tables[0].dirty, false);
});

test('배식대: 놓는 칸과 집는 칸이 따로', () => {
  const s = full(game());
  s.player.carry = ['grill', 'grill'];
  at(s, MEAT.stations.counter.zone); run(s, 1);
  assert.equal(s.stations.counter.in.length, 2);
  at(s, MEAT.stations.counter.out); run(s, 1);
  assert.deepEqual(s.player.carry, ['grill', 'grill']);
  assert.equal(s.stations.counter.in.length, 0);
});

test('서빙 직원은 배식대에서 식탁으로, 치우기 직원은 식탁을 치운다', () => {
  const s = full(game('clerk', 'clerk2'));
  s.customers = [guest(1, 1, 'grill', 14)]; s.stations.counter.in = Array(20).fill('grill');
  s.tables[2].dirty = true;
  run(s, 25);
  assert.equal(s.tables[2].dirty, false);
  assert.equal(s.stations.counter.in.length, 6);
  assert.equal(s.stats.sold, 14);
  assert.ok(s.money > 0, '직원이 돈도 걷는다');
});

test('황금 간판: 산악회가 식탁이 나는 대로 들어오고, 모두 대접하면 완성', () => {
  const s = game('packer');
  s.owned = MEAT.shop.map((i) => i.id).filter((id) => id !== 'sign' && id !== 'clerk' && id !== 'clerk2');
  s.pins = ['sign', null, null]; s.money = 1e6; at(s, MEAT.pads[0]);
  const events = run(s, 4);
  assert.ok(events.includes('finale'));
  const groups = [...s.customers.filter((c) => c.finale), ...s.pending];
  assert.equal(groups.reduce((n, c) => n + (c.want === 'grill' ? c.qty : 0), 0), MEAT.finale.grill);
  assert.equal(groups.reduce((n, c) => n + (c.want === 'box' ? c.qty : 0), 0), MEAT.finale.box);
  assert.equal(s.done, false);
  s.player.x = 0; s.player.z = -7;
  for (let guard = 0; !s.done && guard < 40; guard++) {
    for (const c of s.customers.filter((c) => c.finale && c.qty > 0)) { s.player.carry = Array(c.qty).fill(c.want); at(s, MEAT.tables[c.seat]); run(s, 4); }
    for (let i = 0; i < s.tables.length; i++) if (s.tables[i].dirty) { at(s, MEAT.tables[i]); run(s, 2); }
    s.player.x = 0; s.player.z = -7; run(s, 2);
  }
  assert.equal(s.done, true);
});

test('안내 화살표: 치울 식탁, 음식이 있으면 손님 식탁', () => {
  const s = full(game());
  s.tables[1].dirty = true;
  assert.equal(nextHint(s, MEAT), MEAT.tables[1]);
  s.tables[1].dirty = false;
  s.customers = [guest(1, 2, 'grill', 3)]; s.player.carry = ['grill'];
  assert.equal(nextHint(s, MEAT), MEAT.tables[2]);
  s.customers = [];
  assert.equal(nextHint(s, MEAT), MEAT.stations.counter.zone);
});

test('장부의 일 바꾸기와 갈림길은 2단계 이름을 쓴다', () => {
  assert.ok(MEAT.jobs.some((j) => j.role === 'clerk' && j.name === '서빙'));
  assert.ok(MEAT.jobs.some((j) => j.role === 'clerk2' && !j.needs));
  const s = game('clerk2'); run(s, 0.2);
  assert.equal(act(s, MEAT, { type: 'assign', hire: 'clerk2', role: 'clerk' }), true);
  assert.ok(buyable(game(), MEAT).some((i) => i.id === 'table4'));
  assert.ok(!buyable(game(), MEAT).some((i) => i.id === 'table5'), '식탁은 차례로');
});

test('식탁, 손님 자리, 남은 단체 손님이 저장된다', () => {
  const s = full(game('table4'));
  s.customers = [guest(1, 3, 'grill', 4), { ...guest(2, 0, 'grill', 0), eat: 1.5 }];
  s.tables[2].dirty = true;
  s.pending = [{ id: 3, want: 'grill', qty: 30, vip: true, look: 0, wait: 0, finale: true }];
  const r = deserialize(serialize(s, MEAT), MEAT);
  assert.deepEqual(r.customers.map((c) => [c.seat, c.qty, c.eat]), [[3, 4, undefined], [0, 0, 1.5]]);
  assert.deepEqual(r.tables.map((t) => t.dirty), [false, false, true, false, false, false]);
  assert.equal(r.pending.length, 1);
  assert.equal(r.skillId, 'dash');
  for (const bad of [{ customers: [guest(1, 5, 'grill', 2)] }, { customers: [guest(1, 0, 'grill', 2), guest(2, 0, 'grill', 2)] }, { tables: [true] }, { pending: [{ qty: -1 }] }]) {
    assert.equal(deserialize(JSON.stringify({ ...JSON.parse(serialize(game(), MEAT)), ...bad }), MEAT), null, JSON.stringify(bad));
  }
});

test('칸끼리 떨어져 있고 컨베이어는 칸을 지나지 않는다. 좌우 바꾸기도 된다', () => {
  const zones = [...Object.entries(MEAT.stations).flatMap(([id, p]) => Object.entries(p).filter(([, v]) => typeof v === 'object').map(([k, z]) => [`${id}.${k}`, z])),
    ...MEAT.tables.map((z, i) => [`table${i}`, z]), ...MEAT.pads.map((z, i) => [`pad${i}`, z])];
  const problems = [];
  zones.forEach(([a, z], i) => zones.slice(i + 1).forEach(([b, o]) => { if (Math.hypot(z.x - o.x, z.z - o.z) < z.r + o.r + 0.1) problems.push(`${a} ↔ ${b}`); }));
  for (const [a, z] of zones) {
    const { bounds } = MEAT;
    if (z.x < bounds.minX || z.x > bounds.maxX || z.z < bounds.minZ || z.z > bounds.maxZ) problems.push(`${a} 밖`);
    for (const [id, path] of Object.entries(MEAT.belts)) {
      for (let i = 0; i + 1 < path.length; i++) {
        const [ax, az] = path[i]; const [bx, bz] = path[i + 1];
        const t = Math.max(0, Math.min(1, ((z.x - ax) * (bx - ax) + (z.z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
        if (Math.hypot(z.x - ax - t * (bx - ax), z.z - az - t * (bz - az)) - z.r < 0.2) problems.push(`${id} ↔ ${a}`);
      }
    }
  }
  assert.deepEqual(problems, []);
  assert.equal(mirrorStage(MEAT).tables[0].x, -MEAT.tables[0].x);
});

// 로봇: 화살표를 따라가며 끝까지
function play(seed, { hesitate = 0, slack = 0, shuffle = false } = {}) {
  const s = createState(MEAT, seed);
  let dice = seed * 7919;
  const roll = (n) => { dice = (dice * 16807) % 2147483647; return dice % n; };
  let seconds = 0; let wait = 0; let last = null; let idle = 0;
  while (!s.done && seconds < 40 * 60) {
    if (shuffle) {
      s.pins.forEach((id, slot) => {
        const rest = buyable(s, MEAT).filter((i) => !s.pins.includes(i.id) && i.id !== 'sign');
        if ((!id || id === 'sign') && rest.length) s.pins[slot] = rest[roll(rest.length)].id;
      });
    }
    const target = nextHint(s, MEAT);
    if (target !== last) { last = target; wait = hesitate; }
    const dx = target.x - s.player.x; const dz = target.z - s.player.z;
    idle += slack * 0.1;
    let input = { dx: 0, dz: 0 };
    if (wait > 0) wait -= 0.1;
    else if (idle >= 1) { wait = 1; idle = 0; }
    else if (Math.hypot(dx, dz) > target.r / 2) input = { dx: dx / Math.hypot(dx, dz), dz: dz / Math.hypot(dx, dz) };
    step(s, MEAT, input, 0.1);
    seconds += 0.1;
  }
  return { s, minutes: seconds / 60 };
}
const stuck = (s) => `산 것 ${s.owned.length}개 $${s.money}, 들고 ${s.player.carry.length} ${s.player.carry[0]}, 손님 ${JSON.stringify(s.customers.map((c) => [c.seat, c.want, c.qty]))}, 더러움 ${s.tables.map((t) => +t.dirty)}`;

for (const seed of [1, 7, 99]) {
  test(`2단계: 완벽한 로봇 6~11분 (seed ${seed})`, (t) => {
    const { s, minutes } = play(seed);
    t.diagnostic(`${minutes.toFixed(1)}분, ${s.owned.length}/${MEAT.shop.length}`);
    assert.ok(s.done, stuck(s));
    assert.ok(minutes >= 6 && minutes <= 11, `${minutes.toFixed(1)}분`);
  });
  test(`2단계: 머뭇거려도 15분 안 (seed ${seed})`, (t) => {
    const { s, minutes } = play(seed, { hesitate: 1.2, slack: 0.25 });
    t.diagnostic(`${minutes.toFixed(1)}분`);
    assert.ok(s.done && minutes <= 15, `${minutes.toFixed(1)}분 ${stuck(s)}`);
  });
}

for (const seed of [2, 3, 5, 11, 13]) {
  test(`2단계: 아무 순서로 사도 머뭇거리며 15분 안 (seed ${seed})`, (t) => {
    const { s, minutes } = play(seed, { hesitate: 1.2, slack: 0.25, shuffle: true });
    t.diagnostic(`${minutes.toFixed(1)}분, ${s.owned.length}/${MEAT.shop.length}`);
    assert.ok(s.done && minutes <= 15, `${minutes.toFixed(1)}분 ${stuck(s)}`);
  });
}
