import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGE, newGame, run } from './helpers.js';
import { serialize, deserialize } from '../src/game/save.js';

test('저장 후 불러오면 같다', () => {
  const s = newGame();
  Object.assign(s, { money: 42, cash: 7, wood: 3, owned: ['carry1', 'season'], paid: { fisher: 20 } });
  s.player.carry = ['cut']; s.stations.oven.out = ['grill']; s.stats.sold = 9;
  const r = deserialize(serialize(s), STAGE);
  for (const key of ['money', 'cash', 'wood', 'owned', 'paid', 'done']) assert.deepEqual(r[key], s[key], key);
  assert.deepEqual(r.player.carry, ['cut']);
  assert.deepEqual(r.stations.oven.out, ['grill']);
  assert.equal(r.stats.sold, 9);
  run(r, 5);
});

test('깨진 저장은 null', () => {
  const good = JSON.parse(serialize(newGame()));
  const bad = [null, '', '{', 'null', '{"v":9}', JSON.stringify({ ...good, money: 'x' }), JSON.stringify({ ...good, money: -5 }),
    JSON.stringify({ ...good, stations: null }), JSON.stringify({ ...good, carry: ['dragon'] }), JSON.stringify({ ...good, customers: [{ want: 'x', qty: 1 }] })];
  for (const text of bad) assert.equal(deserialize(text, STAGE), null, String(text));
});

test('모르는 구매 id는 버린다', () => {
  const data = JSON.parse(serialize(newGame())); data.owned = ['carry1', 'rocket']; data.paid = { rocket: 5 };
  const r = deserialize(JSON.stringify(data), STAGE);
  assert.deepEqual(r.owned, ['carry1']);
  assert.deepEqual(r.paid, {});
});

test('말이 안 되는 값이 든 저장은 null', () => {
  const s = newGame();
  const good = JSON.parse(serialize(s));
  const with_ = (change) => { const d = structuredClone(good); change(d); return JSON.stringify(d); };
  const bad = [
    with_((d) => { d.wood = 2.5; }), with_((d) => { d.wood = 61; }), with_((d) => { d.cash = 1.5; }), with_((d) => { d.money = 1e12; }),
    with_((d) => { d.customers = [{ want: 'box', qty: 1 }]; }), with_((d) => { d.customers = [{ want: 'grill', qty: 1.5 }]; }),
    with_((d) => { d.customers = Array(7).fill({ id: 1, want: 'grill', qty: 1, vip: false, look: 0 }); }),
    with_((d) => { d.stations.cutter.in = ['wood']; }), with_((d) => { d.stations.oven.out = ['fish']; }),
    with_((d) => { d.stations.counter.in = Array(121).fill('grill'); }), with_((d) => { d.carry = Array(51).fill('fish'); }),
  ];
  for (const text of bad) assert.equal(deserialize(text, STAGE), null, text);
});

test('겹친 구매는 하나로, 간판이 있으면 완료', () => {
  const data = JSON.parse(serialize(newGame())); data.owned = ['carry1', 'carry1', 'sign']; data.done = false;
  const r = deserialize(JSON.stringify(data), STAGE);
  assert.deepEqual(r.owned, ['carry1', 'sign']);
  assert.equal(r.done, true);
});

test('인부가 들고 있던 것도 남는다', () => {
  const s = newGame(); s.owned = ['fisher', 'porter']; run(s, 0.1);
  Object.assign(s.workers[1], { carry: ['seagrill', 'seagrill'], job: 'counter', x: 1, z: 1 });
  const r = deserialize(serialize(s), STAGE);
  const porter = r.workers.find((w) => w.role === 'porter');
  assert.deepEqual(porter.carry, ['seagrill', 'seagrill']);
  assert.equal(porter.job, 'counter');
  run(r, 0.1);
  assert.equal(r.workers.length, 2);
});

test('인부 정보가 없는 저장도 읽는다', () => {
  const data = JSON.parse(serialize(newGame())); delete data.workers;
  assert.deepEqual(deserialize(JSON.stringify(data), STAGE).workers, []);
});

test('큰 더미와 손님 모습도 남고, 옛 저장(v1)은 새 게임', () => {
  const s = newGame(); run(s, 10);
  s.stations.oven.out = Array(60).fill('grill'); s.player.carry = Array(10).fill('fish');
  const r = deserialize(serialize(s), STAGE);
  assert.equal(r.stations.oven.out.length, 60);
  assert.deepEqual(r.customers, s.customers);
  const old = JSON.parse(serialize(s)); old.v = 1;
  assert.equal(deserialize(JSON.stringify(old), STAGE), null);
});
