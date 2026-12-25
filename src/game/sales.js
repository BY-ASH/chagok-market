import { random } from './state.js';
import { COUNTERS, has, inZone, repeat, skillActive } from './stations.js';
import { updateHall } from './hall.js';
import { boost } from './boost.js';
import { baseOf, isHot, isTop, matches, plain } from './items.js';
import { feverOf, springOf } from './events.js';

const EPS = 1e-9;
const LOOKS = 5;
const VIP_RATE = 0.08;

// 손님이 몰리는 스킬 (손님 부르기, 고소한 향기)
const flocking = (state, stage) => state.skill.active > 0 && (state.skillId === 'call' || Boolean(stage.skills[state.skillId]?.flock));
const pick = (state, list) => list[Math.floor(random(state) * list.length)];

// 판매가, 강화, 화덕, 갓 구움, 손님 부르기를 모두 반영한 값
function valueOf(state, stage, item, customer) {
  const rate = stage.prices_modes[state.price].value * boost(state).value
    * (flocking(state, stage) ? stage.skills[state.skillId].factor : 1) * (isHot(item) ? stage.batch.value : 1)
    * (isTop(item) ? stage.premium : 1) * springOf(state, stage) * (feverOf(state, stage) ? stage.festival.value : 1)
    * (customer.custom ? stage.custom.value : 1);
  return Math.round(stage.prices[plain(baseOf(item))] * rate) * (customer.vip ? 2 : 1);
}

export function newOrder(state, stage, want) {
  const tiers = stage?.orders ?? [{ until: 5, min: 2, max: 5 }, { until: 11, min: 5, max: 12 }, { until: 99, min: 15, max: 40 }];
  const { min, max } = tiers.find((tier) => state.owned.length < tier.until);
  want ??= has(state, 'packer') && random(state) < 0.4 ? 'box' : 'grill';
  const custom = Boolean(stage?.custom) && random(state) < stage.custom.rate;
  const scale = (stage?.prices_modes[state.price].qty ?? 1) * (custom ? stage.custom.qty : 1);
  const qty = Math.max(1, Math.round((min + Math.floor(random(state) * (max - min + 1))) * scale));
  const order = { id: state.nextId++, want, qty, vip: random(state) < VIP_RATE, look: Math.floor(random(state) * LOOKS) };
  // 색 주문. 맨 첫 손님은 빨강
  if (stage?.colors) order.color = !state.stats.sold && !state.customers.length ? stage.colors[0] : pick(state, stage.colors);
  if (stage?.hurry && random(state) < stage.hurry.rate) order.hurry = true;
  if (stage?.loyal && random(state) < stage.loyal.rate) order.loyal = true;
  if (custom) order.custom = true;
  return order;
}

function arrive(state, stage, dt) {
  // 줄은 종류마다 따로. 빈자리가 있는 줄에만 온다
  const open = COUNTERS.filter((c) => (!c.needs || has(state, c.needs))
    && state.customers.filter((customer) => customer.want === c.want).length < stage.limits.queue).map((c) => c.want);
  if (!open.length) { state.arrive = 0; return; }
  state.arrive += dt;
  const pace = stage.prices_modes[state.price].arrive * (flocking(state, stage) || feverOf(state, stage) ? 1 / 3 : 1) / boost(state).arrive;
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
  let rate = (fast ? rule.fast : 0) + Math.min(state.combo - 1, rule.comboMax) * rule.comboStep;
  if (customer.hurry && (customer.wait ?? 0) <= stage.hurry.seconds) rate += stage.hurry.bonus;
  if (customer.loyal) { rate += Math.min(state.loyal, stage.loyal.max) * stage.loyal.bonus; state.loyal += 1; }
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
  const color = stage.colors && { color: pick(state, stage.colors) };
  state.customers.unshift({ id: state.nextId++, want: 'grill', qty: stage.rush.qty, vip: true, look: 1, wait: 0, rush: true, ...color });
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

// 온천: 장작이 있으면 따뜻하고, 시간마다 하나씩 탄다
function soak(state, stage, dt) {
  if (!stage.spring || !springOf(state, stage, true)) return;
  state.springTimer = (state.springTimer ?? 0) + dt;
  if (state.springTimer < stage.spring.seconds - EPS) return;
  state.springTimer = 0;
  state.wood -= 1;
}

function serve(state, stage, dt, events, { id, want, needs }) {
  if (needs && !has(state, needs)) return;
  const counter = state.stations[id];
  const { zone } = stage.stations[id];
  const first = front(state, want);
  for (const c of state.customers) if (c.want === want && (c === first || c.hurry)) c.wait = (c.wait ?? 0) + dt;
  if (!clerkAt(state, zone) && !inZone(state.player, zone)) { counter.timer = 0; return; }
  counter.timer = repeat(counter.timer, dt, stage.times.serve, () => {
    // 줄에서 살 수 있는 것이 있는 손님부터
    const customer = state.customers.find((c) => c.want === want && counter.in.some((item) => matches(item, c)));
    if (!customer) return false;
    const [item] = counter.in.splice(counter.in.findIndex((one) => matches(one, customer)), 1);
    sellTo(state, stage, customer, item, events);
    if (customer.qty <= 0) finish(state, stage, customer, events);
    return true;
  });
}

// 돈 더미는 밟거나, 수금원이 그 칸까지 와야 걷힌다
function collect(state, stage, events) {
  const { zone } = stage.stations.cash;
  if (!state.cash || !(inZone(state.player, zone) || state.workers.some((w) => w.role === 'cashier' && inZone(w, zone)))) return;
  state.money += state.cash;
  state.cash = 0;
  events.push('coin');
}

export function updateSales(state, stage, dt, events) {
  state.comboLeft = Math.max(0, state.comboLeft - dt);
  const fever = feverOf(state, stage);
  if (fever && !state.fever) events.push('festival');
  state.fever = fever;
  if (stage.tables) {
    updateHall(state, stage, dt, events);
  } else {
    soak(state, stage, dt);
    arrive(state, stage, dt);
    rush(state, stage, dt, events);
    for (const counter of COUNTERS) serve(state, stage, dt, events, counter);
  }
  collect(state, stage, events);
}
