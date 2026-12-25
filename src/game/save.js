import { createState } from './state.js';
import { cost, fillPin } from './shop.js';
import { boost } from './boost.js';
import { tinted } from './items.js';
import { machinesOf } from './stations.js';

const WORKERS = ['fisher', 'porter', 'lumber', 'clerk', 'clerk2', 'cashier'];
const pilesOf = (stage) => machinesOf(stage).map((m) => m.id);
const jobsOf = (stage) => ['load', 'unload', 'counter', 'boxCounter', ...pilesOf(stage)];

// 스테이지에서 나올 수 있는 물건 (색, 갓 구움, 특제 포함)
function kinds(stage) {
  const cooked = ['grill', 'seagrill'];
  const extra = (bases) => bases.flatMap((b) => (cooked.includes(b) ? [b, ...(stage.batch ? [`hot${b}`] : []), ...(stage.mix || stage.ripen ? [`top${b}`] : [])] : [b]));
  const of = (bases) => tinted(stage, extra(bases));
  const accepts = {};
  const makes = {};
  for (const m of machinesOf(stage)) {
    accepts[m.id] = of(Object.keys(m.makes));
    makes[m.id] = of(Object.values(m.makes));
  }
  const boxes = of(['box', 'seabox']);
  const sellable = [...of(cooked), ...boxes];
  return { boxes, sellable, accepts, makes, items: [...new Set([...of(['fish']), ...Object.values(makes).flat(), 'wood'])] };
}

export function serialize(state, stage) {
  const { money, cash, wood, burned, owned, paid, customers, nextId, stats, done, rng } = state;
  const stations = { counter: { in: state.stations.counter.in }, boxCounter: { in: state.stations.boxCounter.in } };
  for (const id of pilesOf(stage ?? {})) stations[id] = { in: state.stations[id].in, out: state.stations[id].out };
  // 오븐 속에서 굽던 것은 다시 굽는다
  stations.oven = { ...stations.oven, in: [...state.stations.oven.batch, ...stations.oven.in] };
  const workers = state.workers.map(({ hire, role, x, z, carry, job }) => ({ hire, role, x, z, carry, job }));
  const { pins, price, skillId, levels, hired } = state;
  const tables = state.tables.map((table) => table.dirty);
  return JSON.stringify({ v: 3, tables, pending: state.pending, stage: stage?.id, money, cash, wood, burned, owned, paid, customers, nextId, stats, done, rng, stations, workers, carry: state.player.carry, pins, price, skillId, levels, hired, loyal: state.loyal });
}

const count = (n, max = 1e9) => Number.isInteger(n) && n >= 0 && n <= max;
const pile = (list, allowed, max) => Array.isArray(list) && list.length <= max && list.every((item) => allowed.includes(item));
const worker = (w, most, items, jobs) => WORKERS.includes(w.role) && (w.hire === undefined || WORKERS.includes(w.hire) || /^extra[1-4]$/.test(w.hire)) && jobs.includes(w.job) && Number.isFinite(w.x) && Number.isFinite(w.z) && pile(w.carry, items, most);
const customer = (c, owned, stage) => (c.want === 'grill' || (c.want === 'box' && owned.includes('packer')))
  && (stage.colors ? stage.colors.includes(c.color) : c.color === undefined)
  && [c.hurry, c.loyal, c.custom].every((flag) => flag === undefined || typeof flag === 'boolean')
  && count(c.qty, 99) && (c.qty >= 1 || c.eat !== undefined) && (c.eat === undefined || (Number.isFinite(c.eat) && c.eat >= 0))
  && [c.wait, c.paid, c.ordered].every((n) => n === undefined || (Number.isFinite(n) && n >= 0)) && count(c.id) && count(c.look, 4) && typeof c.vip === 'boolean';

// 식당: 식탁마다 손님은 한 무리, 가진 식탁에만
function seats(d, stage) {
  if (!stage.tables) return true;
  const open = stage.baseTables + ['table4', 'table5', 'table6'].filter((id) => d.owned.includes(id)).length;
  const taken = d.customers.map((c) => c.seat);
  return Array.isArray(d.tables) && d.tables.length === stage.tables.length && d.tables.every((dirty) => typeof dirty === 'boolean')
    && taken.every((seat) => count(seat, open - 1)) && new Set(taken).size === taken.length
    && Array.isArray(d.pending) && d.pending.length <= 8 && d.pending.every((c) => customer(c, d.owned, stage));
}

// 저장해 둔 손님 정보만 골라 담는다
const guest = ({ id, want, qty, vip, look, wait, paid, ordered, finale, rush, seat, eat, color, hurry, loyal, custom }) => JSON.parse(JSON.stringify({ id, want, qty, vip, look, wait, paid, ordered, finale, rush, seat, eat, color, hurry, loyal, custom }));

// 고른 것들. 옛 저장에는 없으면 기본값
function choices(d, stage) {
  const known = (id) => id === null || stage.shop.some((item) => item.id === id);
  const ok = (d.pins === undefined || (Array.isArray(d.pins) && d.pins.length === stage.pads.length && d.pins.every(known)))
    && (d.price === undefined || Object.hasOwn(stage.prices_modes, d.price))
    && (d.skillId === undefined || Object.hasOwn(stage.skills, d.skillId))
    && (d.levels === undefined || Object.entries(d.levels).every(([id, n]) => count(n, d.v === 2 ? 9 : stage.levels[id]?.costs.length)))
    && (d.hired === undefined || count(d.hired, stage.hire.length))
    && (d.stats.rush === undefined || count(d.stats.rush))
    && (d.loyal === undefined || count(d.loyal));
  return ok;
}

// 예전 저장은 강화가 9단계(그전에는 더 잘게)였고, 지게·날쌘 기계·직원 훈련을 마당에서 샀다
const OLD_LEVELS = { me: ['move', 'carry'], facility: ['machine', 'belt', 'catch', 'cut', 'season', 'grill', 'pack', 'beltSpeed', 'beltLoad'], staff: ['workSpeed', 'workCarry'] };
const OLD_ITEMS = { me: ['carry1', 'carry2', 'carry3'], facility: ['speed'], staff: ['crew'] };
function levelsFrom(fresh, d) {
  const saved = d.levels ?? {};
  return Object.fromEntries(Object.keys(fresh).map((id) => {
    if (d.v === 3) return [id, saved[id] ?? 0];
    const old = saved[id] ?? Math.max(0, ...OLD_LEVELS[id].map((key) => saved[key] ?? 0));
    return [id, Math.max(Math.ceil(old / 3), OLD_ITEMS[id].filter((item) => d.owned.includes(item)).length)];
  }));
}

// 저장이 없거나 깨졌으면 null (새 게임으로 시작)
export function deserialize(text, stage) {
  try {
    const d = JSON.parse(text);
    const max = stage.limits.pile;
    const shelf = stage.limits.counter;
    const workers = d.workers ?? [];
    const { items, boxes, sellable, accepts, makes } = kinds(stage);
    const extra = (id) => (id === 'oven' ? stage.batch?.size ?? 0 : 0);
    const carried = stage.limits.carry.at(-1) + (d.v === 2 ? 28 : 0); // 예전 캐릭터 강화는 더 들었다
    const ok = (d.v === 2 || d.v === 3) && (d.stage ?? 'fish') === stage.id && choices(d, stage)
      && [d.money, d.cash, d.stats.sold].every((n) => count(n)) && count(d.wood, max) && count(d.burned, 9) && count(d.nextId)
      && Number.isFinite(d.stats.seconds) && d.stats.seconds >= 0 && Number.isInteger(d.rng) && d.rng >= 0
      && Array.isArray(d.owned) && pile(d.carry, items, carried)
      && pile(d.stations.counter.in, sellable, shelf * 2) && pile(d.stations.boxCounter?.in ?? [], boxes, shelf * 2)
      && pilesOf(stage).every((id) => pile(d.stations[id].in, accepts[id], max + extra(id)) && pile(d.stations[id].out, makes[id], max))
      && Array.isArray(d.customers) && seats(d, stage) && (Boolean(stage.tables) || ['grill', 'box'].every((want) => d.customers.filter((c) => c.want === want && !c.finale && !c.rush).length <= stage.limits.queue
        && d.customers.filter((c) => c.want === want && c.finale).length <= (stage.colors?.length ?? 1)))
      && d.customers.every((c) => customer(c, d.owned, stage))
      && workers.every((w) => worker(w, carried + 30, items, jobsOf(stage)));
    if (!ok) return null;
    const state = createState(stage, d.rng);
    const known = stage.shop.map((item) => item.id);
    const owned = [...new Set(d.owned.filter((id) => known.includes(id)))];
    Object.assign(state, {
      money: d.money, cash: d.cash, wood: d.wood, burned: d.burned, owned, // 단체 주문이 남아 있을 때만 아직 안 끝난 것
      done: owned.includes('sign') && !(d.done === false && [...d.customers, ...(d.pending ?? [])].some((c) => c.finale)),
      customers: d.customers.map(guest),
      pending: (d.pending ?? []).map(guest),
      tables: state.tables.map((table, i) => ({ ...table, dirty: d.tables?.[i] === true })),
      nextId: d.nextId,
      stats: { sold: d.stats.sold, seconds: d.stats.seconds, rush: d.stats.rush ?? 0 },
      price: d.price ?? 'normal', skillId: d.skillId ?? state.skillId, hired: d.hired ?? 0,
      levels: levelsFrom(state.levels, d),
      loyal: d.loyal ?? 0,
    });
    if (d.pins) state.pins = d.pins.map((id) => (owned.includes(id) ? null : id));
    if (!d.pins) state.pins.forEach((_, slot) => { state.pins[slot] = null; });
    if (!d.pins) state.pins.forEach((_, slot) => fillPin(state, stage, slot));
    for (const item of stage.shop) {
      const paid = d.paid[item.id];
      if (count(paid, item.price * 10) && !owned.includes(item.id)) state.paid[item.id] = Math.min(paid, cost(state, item) - 1);
    }
    state.workers = workers
      .filter((w) => owned.includes(w.hire ?? w.role) || /^extra/.test(w.hire))
      .map(({ hire, role, x, z, carry, job }) => ({ hire: hire ?? role, role, x, z, dir: 0, carry: [...carry], timer: 0, stuck: 0, job, loading: null }));
    state.player.carry = [...d.carry];
    // 예전 저장은 판매대가 하나라 도시락이 섞여 있다
    const stock = d.stations.counter.in;
    state.stations.counter.in = stock.filter((item) => !boxes.includes(item)).slice(0, shelf);
    state.stations.boxCounter.in = [...(d.stations.boxCounter?.in ?? []), ...stock.filter((item) => boxes.includes(item))].slice(0, shelf);
    for (const id of pilesOf(stage)) Object.assign(state.stations[id], { in: [...d.stations[id].in], out: [...d.stations[id].out] });
    return state;
  } catch {
    return null;
  }
}
