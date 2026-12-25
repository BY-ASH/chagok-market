import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGE, newGame, withOwned, at, many, order, run, step, goBuy } from './helpers.js';
import { nextHint } from '../src/game/hint.js';
import { serialize, deserialize } from '../src/game/save.js';

const { fishing, counter, boxCounter, cash, packer } = STAGE.stations;
const quiet = (s) => { s.arrive = -999; return s; };

test('구이는 구이 판매대, 도시락은 도시락 판매대에만 내려놓는다', () => {
  const s = quiet(withOwned('packer')); s.player.carry = ['grill', 'box'];
  at(s, counter.zone); run(s, 1);
  assert.deepEqual([s.stations.counter.in, s.stations.boxCounter.in, s.player.carry], [['grill'], [], ['box']]);
  at(s, boxCounter.zone); run(s, 1);
  assert.deepEqual([s.stations.boxCounter.in, s.player.carry], [['box'], []]);
});

test('판매대마다 자기 손님을 받는다 (줄이 섞여 있어도)', () => {
  const s = quiet(withOwned('packer'));
  s.stations.counter.in = ['grill']; s.stations.boxCounter.in = ['box'];
  s.customers = [order('grill', 5), { ...order('box', 1), id: 2 }];
  at(s, boxCounter.zone); run(s, 0.5);
  assert.deepEqual(s.customers.map((c) => c.want), ['grill']);
  assert.equal(s.stations.counter.in.length, 1);
});

test('도시락 판매대는 포장대를 사기 전에는 닫혀 있고, 줄은 종류마다 6명', () => {
  const s = newGame(); s.player.carry = ['box']; at(s, boxCounter.zone); run(s, 20);
  assert.equal(s.player.carry.length, 1);
  assert.equal(s.customers.length, 6);
  const t = withOwned('packer'); run(t, 40);
  for (const want of ['grill', 'box']) assert.equal(t.customers.filter((c) => c.want === want).length, 6);
});

test('도시락 점원과 컨베이어4', () => {
  const s = quiet(withOwned('packer', 'clerk2', 'belt4'));
  s.stations.packer.out = many('box', 3); s.customers = [order('box', 3)];
  run(s, 12);
  assert.equal(s.customers.length, 0);
  assert.equal(s.stations.packer.out.length, 0);
  assert.ok(s.cash > 0, '판 돈은 돈 칸에 쌓인다');
});

test('빨리 주면 덤 20%, 오래 기다리게 하면 없음', () => {
  const s = quiet(newGame()); s.stations.counter.in = many('grill', 4); s.customers = [order('grill', 4)];
  at(s, counter.zone); const events = run(s, 1);
  assert.equal(s.cash, 24);
  assert.ok(events.includes('served:grill:20:4:1:fast'), events.join());
  const late = quiet(newGame()); late.customers = [order('grill', 4)]; run(late, 30);
  late.stations.counter.in = many('grill', 4); at(late, counter.zone); run(late, 1);
  assert.equal(late.cash, 20);
});

test('연속으로 주면 덤이 5%씩 늘고, 8초가 지나면 끊긴다', () => {
  const s = quiet(newGame()); s.stations.counter.in = many('grill', 30);
  s.customers = [1, 2, 3].map((id) => ({ ...order('grill', 10), id, wait: 99 }));
  s.customers.forEach((c) => { c.wait = 99; });
  at(s, counter.zone);
  const events = run(s, 3).filter((e) => e.startsWith('served'));
  assert.deepEqual(events.map((e) => e.split(':')[4]), ['1', '2', '3']);
  run(s, 9); s.stations.counter.in = ['grill']; s.customers = [order('grill', 1)];
  assert.match(run(s, 1).find((e) => e.startsWith('served')), /^served:grill:5:\d+:1/);
});

test('작살 연사: 낚시터에서 누르면 8초 동안 3배, 그 뒤 40초 대기', () => {
  const a = newGame(); const b = newGame();
  for (const s of [a, b]) { s.levels.me = 1; at(s, fishing.zone); }
  step(b, STAGE, { dx: 0, dz: 0, skill: true }, 0.1); step(a, STAGE, { dx: 0, dz: 0 }, 0.1);
  run(a, 1.4); run(b, 1.4);
  assert.equal(a.player.carry.length, 5);
  assert.equal(b.player.carry.length, 15);
  run(b, 8);
  assert.equal(b.skill.active, 0);
  step(b, STAGE, { dx: 0, dz: 0, skill: true }, 0.1);
  assert.equal(b.skill.active, 0, '대기 중에는 안 켜진다');
  run(b, 31); step(b, STAGE, { dx: 0, dz: 0, skill: true }, 0.1);
  assert.ok(b.skill.active > 0);
});

test('낚시터 밖에서는 스킬이 낭비되지 않고, 달인이 되면 대기가 짧다', () => {
  const s = newGame(); step(s, STAGE, { dx: 0, dz: 0, skill: true }, 0.1);
  assert.equal(s.skill.cooldown, 0);
  const t = newGame(); t.levels.me = 3; at(t, fishing.zone); step(t, STAGE, { dx: 0, dz: 0, skill: true }, 0.1);
  assert.ok(t.skill.cooldown <= 25);
});

test('간판을 사면 단체 주문이 오고, 둘 다 내야 완성', () => {
  const s = quiet(newGame());
  s.owned = STAGE.shop.filter((i) => i.id !== 'sign').map((i) => i.id);
  s.customers = [order('grill', 40)]; s.money = 100000; goBuy(s, 'sign');
  const events = run(s, 3);
  assert.ok(events.includes('buy:sign') && events.includes('finale') && !events.includes('done'));
  assert.equal(s.done, false);
  const big = s.customers.filter((c) => c.finale);
  assert.deepEqual(big.map((c) => c.want).sort(), ['box', 'grill']);
  assert.equal(s.customers.find((c) => c.want === 'grill').finale, true, '단체 손님이 맨 앞');
  const loaded = deserialize(serialize(s, STAGE), STAGE);
  assert.equal(loaded.done, false);
  assert.equal(loaded.customers.filter((c) => c.finale).length, 2);
  for (const c of big) {
    const place = c.want === 'box' ? 'boxCounter' : 'counter';
    loaded.stations[place].in = many(c.want, c.qty);
    at(loaded, STAGE.stations[place].zone);
    loaded.done || run(loaded, 5);
  }
  assert.equal(loaded.done, true);
});

test('이전 저장의 도시락은 도시락 판매대로 옮기고, 깬 게임은 깬 채로', () => {
  const s = withOwned('packer'); const old = JSON.parse(serialize(s, STAGE));
  old.stations.counter.in = ['grill', 'box', 'seabox']; delete old.stations.boxCounter;
  const r = deserialize(JSON.stringify(old), STAGE);
  assert.deepEqual([r.stations.counter.in, r.stations.boxCounter.in], [['grill'], ['box', 'seabox']]);
  old.owned = STAGE.shop.map((i) => i.id); old.done = true;
  assert.equal(deserialize(JSON.stringify(old), STAGE).done, true);
});

test('안내: 도시락은 도시락 판매대, 돈은 가운데', () => {
  const s = quiet(withOwned('packer')); s.player.carry = ['box']; s.customers = [order('box', 3)];
  assert.equal(nextHint(s, STAGE), boxCounter.zone);
  s.player.carry = []; s.stations.boxCounter.in = ['box'];
  assert.equal(nextHint(s, STAGE), boxCounter.zone);
  s.customers = []; s.stations.boxCounter.in = []; s.cash = 500;
  assert.equal(nextHint(s, STAGE), cash.zone);
});
