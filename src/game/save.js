import { createState } from './state.js';

const PILES = ['cutter', 'season', 'oven', 'packer'];
const ACCEPTS = { cutter: ['fish'], season: ['cut'], oven: ['cut', 'sea'], packer: ['grill', 'seagrill'] };
const MAKES = { cutter: ['cut'], season: ['sea'], oven: ['grill', 'seagrill'], packer: ['box', 'seabox'] };
const SELLABLE = ['grill', 'seagrill', 'box', 'seabox'];
const ITEMS = ['fish', 'cut', 'sea', ...SELLABLE, 'wood'];
const WORKERS = ['fisher', 'porter', 'lumber', 'clerk', 'clerk2'];
const JOBS = ['load', 'unload', 'counter', 'boxCounter', 'oven', 'packer', 'season'];
const BOXES = ['box', 'seabox'];

export function serialize(state, stage) {
  const { money, cash, wood, burned, owned, paid, customers, nextId, stats, done, rng } = state;
  const stations = { counter: { in: state.stations.counter.in }, boxCounter: { in: state.stations.boxCounter.in } };
  for (const id of PILES) stations[id] = { in: state.stations[id].in, out: state.stations[id].out };
  const workers = state.workers.map(({ role, x, z, carry, job }) => ({ role, x, z, carry, job }));
  return JSON.stringify({ v: 2, stage: stage?.id, money, cash, wood, burned, owned, paid, customers, nextId, stats, done, rng, stations, workers, carry: state.player.carry });
}

const count = (n, max = 1e9) => Number.isInteger(n) && n >= 0 && n <= max;
const pile = (list, allowed, max) => Array.isArray(list) && list.length <= max && list.every((item) => allowed.includes(item));
const worker = (w, most) => WORKERS.includes(w.role) && JOBS.includes(w.job) && Number.isFinite(w.x) && Number.isFinite(w.z) && pile(w.carry, ITEMS, most);
const customer = (c, owned, stage) => (c.want === 'grill' || (c.want === 'box' && owned.includes('packer')))
  && count(c.qty, c.finale ? stage.finale[c.want] : stage.orders.at(-1).max) && c.qty >= 1
  && [c.wait, c.paid, c.ordered].every((n) => n === undefined || (Number.isFinite(n) && n >= 0)) && count(c.id) && count(c.look, 4) && typeof c.vip === 'boolean';

// 저장이 없거나 깨졌으면 null (새 게임으로 시작)
export function deserialize(text, stage) {
  try {
    const d = JSON.parse(text);
    const max = stage.limits.pile;
    const workers = d.workers ?? [];
    const carried = stage.limits.carry.at(-1);
    const ok = d.v === 2 && (d.stage ?? 'fish') === stage.id
      && [d.money, d.cash, d.stats.sold].every((n) => count(n)) && count(d.wood, max) && count(d.burned, 9) && count(d.nextId)
      && Number.isFinite(d.stats.seconds) && d.stats.seconds >= 0 && Number.isInteger(d.rng) && d.rng >= 0
      && Array.isArray(d.owned) && pile(d.carry, ITEMS, carried)
      && pile(d.stations.counter.in, SELLABLE, max * 2) && pile(d.stations.boxCounter?.in ?? [], BOXES, max)
      && PILES.every((id) => pile(d.stations[id].in, ACCEPTS[id], max) && pile(d.stations[id].out, MAKES[id], max))
      && Array.isArray(d.customers) && ['grill', 'box'].every((want) => d.customers.filter((c) => c.want === want && !c.finale).length <= stage.limits.queue
        && d.customers.filter((c) => c.want === want && c.finale).length <= 1)
      && d.customers.every((c) => customer(c, d.owned, stage))
      && workers.every((w) => worker(w, carried));
    if (!ok) return null;
    const state = createState(stage, d.rng);
    const known = stage.shop.map((item) => item.id);
    const owned = [...new Set(d.owned.filter((id) => known.includes(id)))];
    Object.assign(state, {
      money: d.money, cash: d.cash, wood: d.wood, burned: d.burned, owned, // 단체 주문이 남아 있을 때만 아직 안 끝난 것
      done: owned.includes('sign') && !(d.done === false && d.customers.some((c) => c.finale)),
      customers: d.customers.map(({ id, want, qty, vip, look, wait, paid, ordered, finale }) => JSON.parse(JSON.stringify({ id, want, qty, vip, look, wait, paid, ordered, finale }))),
      nextId: d.nextId,
      stats: { sold: d.stats.sold, seconds: d.stats.seconds },
    });
    for (const item of stage.shop) {
      const paid = d.paid[item.id];
      if (count(paid, item.price - 1) && !owned.includes(item.id)) state.paid[item.id] = paid;
    }
    state.workers = workers
      .filter((w) => owned.includes(w.role))
      .map(({ role, x, z, carry, job }) => ({ role, x, z, dir: 0, carry: [...carry], timer: 0, stuck: 0, job, loading: null }));
    state.player.carry = [...d.carry];
    // 예전 저장은 판매대가 하나라 도시락이 섞여 있다
    const stock = d.stations.counter.in;
    state.stations.counter.in = stock.filter((item) => !BOXES.includes(item)).slice(0, max);
    state.stations.boxCounter.in = [...(d.stations.boxCounter?.in ?? []), ...stock.filter((item) => BOXES.includes(item))].slice(0, max);
    for (const id of PILES) Object.assign(state.stations[id], { in: [...d.stations[id].in], out: [...d.stations[id].out] });
    return state;
  } catch {
    return null;
  }
}
