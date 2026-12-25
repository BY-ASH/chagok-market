import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGES } from '../src/data/stages.js';
import { createState } from '../src/game/state.js';
import { step } from '../src/game/step.js';
import { machinesOf } from '../src/game/stations.js';
import { nextHint } from '../src/game/hint.js';
import { buyable } from '../src/game/shop.js';
import { serialize, deserialize } from '../src/game/save.js';
import { mirrorStage } from '../src/data/mirror.js';
import { buyLevels } from './helpers.js';

const data = STAGES.map((s) => s.data);
const long = data.slice(4);
// 코스 칸 수: 얻기 + 시설 + 팔기
const steps = (stage) => machinesOf(stage).length + 2;
const still = { dx: 0, dz: 0 };
const run = (s, stage, seconds) => { for (let i = 0; i < seconds * 10; i++) step(s, stage, still, 0.1); };

test('코스는 1~4단계 6칸, 5~8단계 8칸, 9~10단계 10칸', () => {
  assert.deepEqual(data.map((s) => s && steps(s)), [6, 6, 6, 6, 8, 8, 8, 8, 10, 10]);
});

test('앞 시설에서 나온 것은 다음 시설이 받는다. 끝은 판매대에 놓는 것', () => {
  for (const stage of long) {
    const chain = machinesOf(stage).filter((m) => m.id !== 'packer');
    let items = ['fish'];
    for (const m of chain) {
      for (const item of items) if (m.id !== 'season') assert.ok(m.makes[item], `${stage.id} ${m.id} ${item}`);
      items = m.id === 'season' ? [...items, ...items.map((i) => m.makes[i])] : items.map((i) => m.makes[i]);
      for (const item of items) assert.ok(stage.theme.items[item]?.shape, `${stage.id} ${item}`);
    }
    assert.deepEqual([...new Set(items)].sort(), ['grill', 'seagrill'], stage.id);
  }
});

test('일꾼과 컨베이어만으로 긴 코스가 끝까지 흐른다', () => {
  for (const stage of long) {
    const s = createState(stage, 1);
    s.owned = stage.shop.map((i) => i.id).filter((id) => id !== 'sign');
    s.player.x = 0; s.player.z = -9.8 + 100; // 플레이어는 빠진다
    run(s, stage, 120);
    assert.ok(s.stats.sold > 40, `${stage.id} ${s.stats.sold}`);
  }
});

test('컨베이어 없이 운반원만으로도 흐른다', () => {
  for (const stage of long) {
    const s = createState(stage, 1);
    s.owned = ['fisher', 'porter', 'clerk']; s.hired = 2;
    for (const n of [1, 2]) s.workers.push({ hire: `extra${n}`, role: 'porter', x: 0, z: 0, dir: 0, carry: [], timer: 0, stuck: 0, job: 'load', loading: null });
    s.player.x = 100;
    run(s, stage, 180);
    assert.ok(s.stats.sold > 10, `${stage.id} ${s.stats.sold}`);
  }
});

test('긴 코스도 저장하고 다시 읽힌다 (좌우 바꾸기 포함)', () => {
  for (const stage of [...long, ...long.map(mirrorStage)]) {
    const s = createState(stage, 3);
    s.owned = stage.shop.map((i) => i.id).filter((id) => id !== 'sign');
    for (let i = 0; i < 90; i++) {
      run(s, stage, 1);
      const back = deserialize(serialize(s, stage), stage);
      assert.ok(back, `${stage.id} ${i}초`);
    }
  }
});

test('칸과 컨베이어가 겹치지 않는다', () => {
  for (const stage of long) {
    const zones = [...new Set([...Object.values(stage.stations).flatMap((p) => Object.values(p).filter((v) => typeof v === 'object')), ...stage.pads])];
    const problems = [];
    zones.forEach((a, i) => zones.forEach((b, j) => { if (i < j && Math.hypot(a.x - b.x, a.z - b.z) < a.r + b.r + 0.3) problems.push(`(${a.x},${a.z})↔(${b.x},${b.z})`); }));
    for (const [id, path] of Object.entries(stage.belts)) for (let i = 0; i + 1 < path.length; i++) {
      const [ax, az] = path[i]; const [bx, bz] = path[i + 1];
      for (const z of zones) {
        const t = Math.max(0, Math.min(1, ((z.x - ax) * (bx - ax) + (z.z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
        if (Math.hypot(z.x - ax - t * (bx - ax), z.z - az - t * (bz - az)) - z.r <= 0.2) problems.push(`${id}(${i})↔(${z.x},${z.z})`);
      }
    }
    assert.deepEqual(problems, [], stage.id);
  }
});

function play(stage, seed, { hesitate = 0, shuffle = false } = {}) {
  const s = createState(stage, seed);
  let seconds = 0; let wait = 0; let last = null; let idle = 0; let dice = seed * 7919;
  const roll = (n) => { dice = (dice * 16807) % 2147483647; return dice % n; };
  while (!s.done && seconds < 40 * 60) {
    if (shuffle) s.pins.forEach((id, slot) => {
      const rest = buyable(s, stage).filter((i) => !s.pins.includes(i.id) && i.id !== 'sign');
      if ((!id || id === 'sign') && rest.length) s.pins[slot] = rest[roll(rest.length)].id;
    });
    const target = nextHint(s, stage);
    if (target !== last) { last = target; wait = hesitate; }
    const dx = target.x - s.player.x; const dz = target.z - s.player.z; const d = Math.hypot(dx, dz);
    idle += (hesitate ? 0.25 : 0) * 0.1;
    let input = still;
    if (wait > 0) wait -= 0.1;
    else if (idle >= 1) { wait = 1; idle = 0; }
    else if (d > target.r / 2) input = { dx: dx / d, dz: dz / d };
    step(s, stage, input, 0.1);
    buyLevels(s, stage);
    seconds += 0.1;
  }
  return { s, minutes: seconds / 60 };
}

for (const stage of long) {
  for (const [name, seed, how, lo, hi] of [['빠른', 1, {}, 8, 12.5], ['빠른', 7, {}, 8, 12.5], ['머뭇거리는', 1, { hesitate: 1.2 }, 0, 15], ['아무 순서', 5, { hesitate: 1.2, shuffle: true }, 0, 15]]) {
    test(`${stage.id} ${name} 로봇 (seed ${seed})`, (t) => {
      const { s, minutes } = play(stage, seed, how);
      t.diagnostic(`${minutes.toFixed(1)}분, 구매 ${s.owned.length}/${stage.shop.length}`);
      assert.ok(s.done && minutes >= lo && minutes <= hi, `${stage.id} ${minutes.toFixed(1)}분, 산 것 ${s.owned}, 들고 있음 ${s.player.carry}`);
    });
  }
}
