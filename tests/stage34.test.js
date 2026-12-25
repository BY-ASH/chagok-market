import test from 'node:test';
import { buyLevels } from './helpers.js';
import assert from 'node:assert/strict';
import { STAGE as GEM } from '../src/data/stage-gem.js';
import { STAGE as BAKERY } from '../src/data/stage-bakery.js';
import { STAGES } from '../src/data/stages.js';
import { mirrorStage } from '../src/data/mirror.js';
import { createState } from '../src/game/state.js';
import { step } from '../src/game/step.js';
import { act } from '../src/game/actions.js';
import { serialize, deserialize } from '../src/game/save.js';
import { canHold, machineTime, MACHINES } from '../src/game/stations.js';
import { nextHint } from '../src/game/hint.js';
import { buyable } from '../src/game/shop.js';

const game = (stage, ...owned) => { const s = createState(stage, 1); s.owned.push(...owned); s.arrive = -999; return s; };
const at = (s, z) => { s.player.x = z.x; s.player.z = z.z; };
const many = (item, n) => Array(n).fill(item);
const guest = (id, want, qty, extra = {}) => ({ id, want, qty, vip: false, look: 0, wait: 0, ...extra });
const run = (s, stage, seconds, input = { dx: 0, dz: 0 }) => {
  const events = [];
  for (let i = 0; i < Math.round(seconds * 10); i++) { if (s.arrive < -100) s.arrive = -999; events.push(...step(s, stage, input, 0.1)); }
  return events;
};

test('3·4단계를 고를 수 있고 저마다 다른 것이 있다', () => {
  assert.equal(STAGES[2].data.id, 'gem');
  assert.equal(STAGES[3].data.id, 'bakery');
  assert.equal(STAGES[3].data.stroll.previous.id, 'gem');
  assert.deepEqual(GEM.colors, ['r', 'b', 'g']);
  assert.equal(GEM.sources.length, 3);
  assert.ok(GEM.cart && GEM.hurry && !BAKERY.cart && !BAKERY.colors);
  assert.ok(BAKERY.batch && BAKERY.loyal);
  assert.equal(game(GEM).skillId, 'smash');
  assert.equal(game(BAKERY).skillId, 'scent');
  for (const stage of [GEM, BAKERY]) {
    assert.ok(stage.shop.length >= 12 && stage.shop.length <= 16, stage.id);
    for (const base of ['fish', 'cut', 'sea', 'grill', 'seagrill', 'box', 'seabox', 'wood', 'bill']) assert.ok(stage.theme.items[base]?.shape, `${stage.id} ${base}`);
  }
});

test('보석: 색은 시설을 거쳐도 남고, 색이 달라도 함께 든다', () => {
  const s = game(GEM, 'season', 'packer');
  s.stations.cutter.in = ['fish-r', 'fish-g']; s.stations.oven.in = ['cut-b', 'sea-r']; s.stations.packer.in = ['grill-g', 'seagrill-b'];
  run(s, GEM, 3);
  assert.deepEqual(s.stations.cutter.out, ['cut-r', 'cut-g']);
  assert.deepEqual(s.stations.oven.out, ['grill-b', 'seagrill-r']);
  assert.deepEqual(s.stations.packer.out, ['box-g', 'seabox-b']);
  assert.ok(canHold(['fish-r', 'fish-b'], 'fish-g', 10));
  assert.ok(!canHold(['fish-r', 'grill-b'], 'cut-g', 10));
});

test('보석: 앞 손님 색이 없으면 뒤 손님에게 먼저 판다', () => {
  const s = game(GEM);
  s.customers = [guest(1, 'grill', 3, { color: 'r' }), guest(2, 'grill', 3, { color: 'b' })];
  s.stations.counter.in = ['grill-b', 'grill-b', 'grill-b', 'grill-g'];
  at(s, GEM.stations.counter.zone); run(s, GEM, 2);
  assert.deepEqual(s.customers.map((c) => [c.color, c.qty]), [['r', 3]]);
  assert.deepEqual(s.stations.counter.in, ['grill-g']);
});

test('보석: 손님은 색을 시키고, 판매대에는 한 색이 40개까지만', () => {
  const s = createState(GEM, 3); run(s, GEM, 30);
  assert.ok(s.customers.length && s.customers.every((c) => GEM.colors.includes(c.color)));
  const t = game(GEM); t.player.carry = [...many('grill-b', 5), ...many('grill-r', 5)];
  t.stations.counter.in = many('grill-r', 40);
  at(t, GEM.stations.counter.zone); run(t, GEM, 2);
  assert.equal(t.stations.counter.in.filter((i) => i === 'grill-r').length, 40);
  assert.equal(t.stations.counter.in.filter((i) => i === 'grill-b').length, 5);
  assert.equal(t.player.carry.length, 5);
});

test('보석: 광맥마다 그 색을 캐고, 곡괭이 쾅은 가방을 바로 채운다', () => {
  const s = game(GEM);
  at(s, GEM.stations.vein2.zone); run(s, GEM, 1);
  assert.ok(s.player.carry.length && s.player.carry.every((i) => i === 'fish-b'));
  const t = game(GEM); at(t, GEM.stations.vein3.zone);
  const events = step(t, GEM, { dx: 0, dz: 0, skill: true }, 0.1);
  assert.ok(events.includes('skill'));
  assert.equal(t.player.carry.filter((i) => i === 'fish-g').length, 10);
});

test('보석: 광부는 지금 모자란 색을 캔다', () => {
  const s = game(GEM, 'fisher');
  s.customers = [guest(1, 'grill', 30, { color: 'g' })];
  run(s, GEM, 12);
  const mined = [...s.stations.cutter.in, ...s.stations.cutter.out, ...s.workers[0].carry];
  assert.ok(mined.length && mined.every((i) => i.endsWith('-g')), mined.join());
});

test('보석: 수레 정류장에 서면 반대편으로 실려 간다', () => {
  const s = game(GEM);
  const [low, high] = GEM.cart;
  at(s, low); run(s, GEM, 2.5);
  assert.ok(Math.hypot(s.player.x - high.x, s.player.z - high.z) < 0.3, `${s.player.x},${s.player.z}`);
  run(s, GEM, 2);
  assert.ok(Math.hypot(s.player.x - high.x, s.player.z - high.z) < 0.3, '내리기 전에는 다시 타지 않는다');
});

test('급한 손님을 제때 챙기면 30% 덤', () => {
  const pay = (hurry) => {
    const s = game(GEM);
    s.customers = [guest(1, 'grill', 5, { color: 'r', hurry })]; s.stations.counter.in = many('grill-r', 5);
    at(s, GEM.stations.counter.zone); run(s, GEM, 1.5);
    return s.cash + s.money;
  };
  assert.ok(pay(true) >= pay(false) + Math.round(5 * GEM.prices.grill * 0.3));
});

test('빵집: 오븐은 10개씩 굽고, 갓 구운 것은 6초 안에 꺼내야 비싸게 판다', () => {
  const s = game(BAKERY);
  s.stations.oven.in = many('cut', 15);
  const bake = machineTime(s, BAKERY, MACHINES.find((m) => m.id === 'oven')) * 10;
  run(s, BAKERY, bake - 0.3);
  assert.equal(s.stations.oven.out.length, 0);
  run(s, BAKERY, 0.6);
  assert.equal(s.stations.oven.out.filter((i) => i === 'hotgrill').length, 10);
  run(s, BAKERY, 6.5);
  assert.equal(s.stations.oven.out.filter((i) => i === 'grill').length, 10);
  assert.equal(s.stations.oven.out.filter((i) => i === 'hotgrill').length, 0);
  const sell = (item) => {
    const t = game(BAKERY); t.customers = [guest(1, 'grill', 4)]; t.stations.counter.in = many(item, 4);
    at(t, BAKERY.stations.counter.zone); run(t, BAKERY, 1);
    return t.stats.sold && t.cash + t.money;
  };
  assert.ok(sell('hotgrill') >= sell('grill') * 1.35);
});

test('빵집: 직접 꺼내면 갓 구움이 남고, 일꾼과 벨트가 가져가면 보통이 된다', () => {
  const s = game(BAKERY); s.stations.oven.out = many('hotgrill', 5); s.stations.oven.fresh = 6;
  at(s, BAKERY.stations.oven.zone); run(s, BAKERY, 1);
  assert.deepEqual(s.player.carry, many('hotgrill', 5));
  const t = game(BAKERY, 'porter'); t.stations.oven.out = many('hotgrill', 5); t.stations.oven.fresh = 60;
  run(t, BAKERY, 12);
  assert.deepEqual(t.stations.counter.in, many('grill', 5));
});

test('빵집: 단골을 이어서 맞히면 덤이 커진다', () => {
  const s = game(BAKERY);
  const serve = () => {
    const before = s.cash + s.money;
    s.customers = [guest(s.stats.sold + 1, 'grill', 5, { loyal: true, wait: 99 })]; s.stations.counter.in = many('grill', 5);
    s.comboLeft = 0; at(s, BAKERY.stations.counter.zone); run(s, BAKERY, 1.5);
    return s.cash + s.money - before;
  };
  const first = serve(); const second = serve(); const third = serve();
  assert.ok(second > first && third > second, `${first} ${second} ${third}`);
});

test('왕관 주문: 세 색 반지를 모두 내면 완성', () => {
  const s = game(GEM, ...GEM.shop.map((i) => i.id).filter((id) => id !== 'sign'));
  s.workers = []; s.pins = ['sign', null, null]; s.money = 1e5;
  at(s, GEM.pads[0]); run(s, GEM, 4);
  const crown = s.customers.filter((c) => c.finale);
  assert.deepEqual(crown.map((c) => c.color).sort(), ['b', 'g', 'r']);
  s.stations.counter.in = GEM.colors.flatMap((c) => many(`grill-${c}`, 20));
  at(s, GEM.stations.counter.zone); const events = run(s, GEM, 5);
  s.stations.counter.in.push(...GEM.colors.flatMap((c) => many(`grill-${c}`, 15)));
  events.push(...run(s, GEM, 5));
  assert.ok(s.done && events.includes('done'), JSON.stringify(s.customers.filter((c) => c.finale)));
});

test('저장: 색, 갓 구운 빵, 오븐 속 반죽까지 다시 읽는다', () => {
  const g = game(GEM, 'porter');
  g.customers = [guest(1, 'grill', 5, { color: 'b', hurry: true }), ...GEM.colors.map((color, i) => guest(i + 2, 'grill', 30, { color, finale: true, vip: true }))];
  g.player.carry = ['fish-r', 'grill-g']; g.stations.counter.in = ['grill-r']; g.stations.cutter.in = ['fish-b'];
  const r = deserialize(serialize(g, GEM), GEM);
  assert.ok(r, 'gem');
  assert.deepEqual([r.player.carry, r.customers.map((c) => c.color), r.stations.cutter.in], [g.player.carry, g.customers.map((c) => c.color), ['fish-b']]);
  const b = game(BAKERY, 'porter');
  b.stations.oven.in = many('cut', 12); run(b, BAKERY, 0.3);
  assert.ok(b.stations.oven.batch.length === 10);
  b.stations.oven.out = ['hotgrill']; b.player.carry = ['hotgrill']; b.customers = [guest(1, 'grill', 5, { loyal: true })]; b.loyal = 3;
  const q = deserialize(serialize(b, BAKERY), BAKERY);
  assert.ok(q, 'bakery');
  assert.equal(q.stations.oven.in.length, 12);
  assert.equal(q.loyal, 3);
  assert.equal(deserialize(serialize(g, GEM), BAKERY), null);
});

test('좌우를 바꾸면 광맥과 수레도 뒤집힌다', () => {
  const m = mirrorStage(GEM);
  assert.equal(m.stations.vein3.zone.x, -GEM.stations.vein3.zone.x);
  assert.equal(m.cart[0].x, -GEM.cart[0].x);
});

// 안내 화살표를 따라다니는 로봇
function play(stage, seed, { hesitate = 0, slack = 0, shuffle = false } = {}) {
  const s = createState(stage, seed);
  let seconds = 0; let wait = 0; let last = null; let idle = 0;
  let dice = seed * 7919;
  const roll = (n) => { dice = (dice * 16807) % 2147483647; return dice % n; };
  while (!s.done && seconds < 40 * 60) {
    if (shuffle) {
      s.pins.forEach((id, slot) => {
        const rest = buyable(s, stage).filter((i) => !s.pins.includes(i.id) && i.id !== 'sign');
        if ((!id || id === 'sign') && rest.length) s.pins[slot] = rest[roll(rest.length)].id;
      });
    }
    const target = nextHint(s, stage);
    if (target !== last) { last = target; wait = hesitate; }
    const dx = target.x - s.player.x;
    const dz = target.z - s.player.z;
    const far = Math.hypot(dx, dz) > target.r / 2;
    idle += slack * 0.1;
    let input = { dx: 0, dz: 0 };
    if (wait > 0) wait -= 0.1;
    else if (idle >= 1) { wait = 1; idle = 0; }
    else if (far) input = { dx: dx / Math.hypot(dx, dz), dz: dz / Math.hypot(dx, dz) };
    step(s, stage, input, 0.1);
    buyLevels(s, stage);
    seconds += 0.1;
  }
  return { s, minutes: seconds / 60 };
}

for (const stage of [GEM, BAKERY]) {
  for (const seed of [1, 7, 99]) {
    test(`${stage.id} 빠른 로봇 7.5~12분 (seed ${seed})`, (t) => {
      const { s, minutes } = play(stage, seed);
      t.diagnostic(`${minutes.toFixed(1)}분, 구매 ${s.owned.length}/${stage.shop.length}`);
      assert.ok(s.done, `멈춤: ${s.owned.length}개 ${s.owned}, 돈 ${s.money}, 들고 있음 ${s.player.carry}`);
      assert.ok(minutes >= 7.5 && minutes <= 12, `${minutes.toFixed(1)}분`);
    });
    test(`${stage.id} 머뭇거리는 로봇 15분 안 (seed ${seed})`, (t) => {
      const { s, minutes } = play(stage, seed, { hesitate: 1.2, slack: 0.25 });
      t.diagnostic(`${minutes.toFixed(1)}분`);
      assert.ok(s.done && minutes <= 15, `${minutes.toFixed(1)}분, 구매 ${s.owned.length}`);
    });
  }
  for (const seed of [2, 5, 11]) {
    test(`${stage.id} 아무 순서로 사도 15분 안 (seed ${seed})`, (t) => {
      const { s, minutes } = play(stage, seed, { hesitate: 1.2, slack: 0.25, shuffle: true });
      t.diagnostic(`${minutes.toFixed(1)}분`);
      assert.ok(s.done && minutes <= 15, `${minutes.toFixed(1)}분, 산 것 ${s.owned}, 들고 있음 ${s.player.carry}`);
    });
  }
}
