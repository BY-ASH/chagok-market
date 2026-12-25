import { random } from './state.js';
import { COUNTERS, has, inZone, repeat, skillActive } from './stations.js';
import { updateHall } from './hall.js';

const EPS = 1e-9;
const LOOKS = 5;
const VIP_RATE = 0.08;

// 판매가, 강화, 화덕, 손님 부르기를 모두 반영한 값
function valueOf(state, stage, item, customer) {
  const rate = stage.prices_modes[state.price].value * (1 + state.levels.value * 0.06)
    * (state.fork === 'charcoal' ? 1.15 : 1) * (skillActive(state, 'call') ? stage.skills.call.factor : 1);
  return Math.round(stage.prices[item] * rate) * (customer.vip ? 2 : 1);
}

export function newOrder(state, stage, want) {
  const tiers = stage?.orders ?? [{ until: 5, min: 2, max: 5 }, { until: 11, min: 5, max: 12 }, { until: 99, min: 15, max: 40 }];
  const { min, max } = tiers.find((tier) => state.owned.length < tier.until);
  want ??= has(state, 'packer') && random(state) < 0.4 ? 'box' : 'grill';
  const scale = stage?.prices_modes[state.price].qty ?? 1;
  const qty = Math.max(1, Math.round((min + Math.floor(random(state) * (max - min + 1))) * scale));
  return { id: state.nextId++, want, qty, vip: random(state) < VIP_RATE, look: Math.floor(random(state) * LOOKS) };
}

function arrive(state, stage, dt) {
  // 줄은 종류마다 따로. 빈자리가 있는 줄에만 온다
  const open = COUNTERS.filter((c) => (!c.needs || has(state, c.needs))
    && state.customers.filter((customer) => customer.want === c.want).length < stage.limits.queue).map((c) => c.want);
  if (!open.length) { state.arrive = 0; return; }
  state.arrive += dt;
  const pace = stage.prices_modes[state.price].arrive * (skillActive(state, 'call') ? 1 / 3 : 1);
  if (state.arrive < stage.times.arrive * pace - EPS) return;
  state.arrive = 0;
  const order = newOrder(state, stage);
  if (!open.includes(order.want)) order.want = open[0];
  state.customers.push(order);
}

const front = (state, want) => state.customers.find((c) => c.want === want);

// 주문을 다 채우면 덤을 준다
// leaves: 바로 떠난다 (식당 손님은 먹고 나서 떠난다)
export function finish(state, stage, customer, events, leaves = true) {
  const rule = stage.bonus;
  state.combo = state.comboLeft > 0 ? state.combo + 1 : 1;
  state.comboLeft = rule.comboGap;
  const fast = (customer.wait ?? 0) <= rule.base + customer.ordered * rule.each;
  const rate = (fast ? rule.fast : 0) + Math.min(state.combo - 1, rule.comboMax) * rule.comboStep;
  const bonus = Math.round(customer.paid * rate);
  state.cash += bonus;
  if (leaves) state.customers.splice(state.customers.indexOf(customer), 1);
  if (customer.rush) state.stats.rush += 1;
  events.push(`served:${customer.want}:${customer.paid}:${bonus}:${state.combo}:${fast ? 'fast' : ''}`);
  if (customer.finale && !state.pending.length && !state.customers.some((c) => c.finale && c.qty > 0)) {
    state.done = true;
    events.push('done');
  }
}

// 다 깬 뒤에는 가끔 아주 큰 주문이 온다
function rush(state, stage, dt, events) {
  if (!state.done || state.customers.some((c) => c.rush)) { state.rushTimer = 0; return; }
  state.rushTimer += dt;
  if (state.rushTimer < stage.rush.every - EPS) return;
  state.rushTimer = 0;
  state.customers.unshift({ id: state.nextId++, want: 'grill', qty: stage.rush.qty, vip: true, look: 1, wait: 0, rush: true });
  events.push('rush');
}

const clerkAt = (state, zone) => state.workers.some((w) => (w.role === 'clerk' || w.role === 'clerk2') && inZone(w, zone));

// 물건 하나를 손님에게 판다
export function sellTo(state, stage, customer, item, events) {
  const value = valueOf(state, stage, item, customer);
  customer.ordered ??= customer.qty;
  customer.paid = (customer.paid ?? 0) + value;
  customer.qty -= 1;
  state.cash += value;
  state.stats.sold += 1;
  events.push('sale');
}

function serve(state, stage, dt, events, { id, want, needs }) {
  if (needs && !has(state, needs)) return;
  const counter = state.stations[id];
  const { zone } = stage.stations[id];
  const first = front(state, want);
  if (first) first.wait = (first.wait ?? 0) + dt;
  if (!clerkAt(state, zone) && !inZone(state.player, zone)) { counter.timer = 0; return; }
  counter.timer = repeat(counter.timer, dt, stage.times.serve, () => {
    const customer = front(state, want);
    if (!customer || !counter.in.length) return false;
    sellTo(state, stage, customer, counter.in.shift(), events);
    if (customer.qty <= 0) finish(state, stage, customer, events);
    return true;
  });
}

// 돈 더미를 밟으면 걷힌다. 점원이 있으면 2초마다 점원이 걷는다
function collect(state, stage, dt, events) {
  const staffed = stage.tables
    ? state.workers.some((w) => w.role === 'clerk' || w.role === 'clerk2')
    : COUNTERS.some(({ id }) => clerkAt(state, stage.stations[id].zone));
  state.collectTimer = staffed ? state.collectTimer + dt : 0;
  if (!state.cash) return;
  const clerk = state.collectTimer >= 2;
  if (!clerk && !inZone(state.player, stage.stations.cash.zone)) return;
  if (clerk) state.collectTimer = 0;
  state.money += state.cash;
  state.cash = 0;
  events.push('coin');
}

export function updateSales(state, stage, dt, events) {
  state.comboLeft = Math.max(0, state.comboLeft - dt);
  if (stage.tables) {
    updateHall(state, stage, dt, events);
  } else {
    arrive(state, stage, dt);
    rush(state, stage, dt, events);
    for (const counter of COUNTERS) serve(state, stage, dt, events, counter);
  }
  collect(state, stage, dt, events);
}
