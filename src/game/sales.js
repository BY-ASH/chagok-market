import { random } from './state.js';
import { groupOf, has, inZone, repeat } from './stations.js';

const EPS = 1e-9;
const LOOKS = 5;
const VIP_RATE = 0.08;

export function newOrder(state, stage) {
  const tiers = stage?.orders ?? [{ until: 5, min: 2, max: 5 }, { until: 11, min: 5, max: 12 }, { until: 99, min: 15, max: 40 }];
  const { min, max } = tiers.find((tier) => state.owned.length < tier.until);
  const want = has(state, 'packer') && random(state) < 0.4 ? 'box' : 'grill';
  const qty = min + Math.floor(random(state) * (max - min + 1));
  return { id: state.nextId++, want, qty, vip: random(state) < VIP_RATE, look: Math.floor(random(state) * LOOKS) };
}

function arrive(state, stage, dt) {
  if (state.customers.length >= stage.limits.queue) { state.arrive = 0; return; }
  state.arrive += dt;
  if (state.arrive >= stage.times.arrive - EPS) {
    state.arrive = 0;
    state.customers.push(newOrder(state, stage));
  }
}

const clerkAtCounter = (state, stage) => state.workers.some((w) => w.role === 'clerk' && inZone(w, stage.stations.counter.zone));

function serve(state, stage, dt, events) {
  const counter = state.stations.counter;
  const open = clerkAtCounter(state, stage) || inZone(state.player, stage.stations.counter.zone);
  if (!open) { counter.timer = 0; return; }
  counter.timer = repeat(counter.timer, dt, stage.times.serve, () => {
    const customer = state.customers[0];
    const index = customer ? counter.in.findIndex((item) => groupOf(item) === customer.want) : -1;
    if (index < 0) return false;
    const [item] = counter.in.splice(index, 1);
    state.cash += stage.prices[item] * (customer.vip ? 2 : 1);
    state.stats.sold += 1;
    events.push('sale');
    if (--customer.qty <= 0) state.customers.shift();
    return true;
  });
}

// 돈 더미를 밟으면 걷힌다. 점원이 있으면 2초마다 점원이 걷는다
function collect(state, stage, dt, events) {
  state.collectTimer = clerkAtCounter(state, stage) ? state.collectTimer + dt : 0;
  if (!state.cash) return;
  const clerk = state.collectTimer >= 2;
  if (!clerk && !inZone(state.player, stage.stations.cash.zone)) return;
  if (clerk) state.collectTimer = 0;
  state.money += state.cash;
  state.cash = 0;
  events.push('coin');
}

export function updateSales(state, stage, dt, events) {
  arrive(state, stage, dt);
  serve(state, stage, dt, events);
  collect(state, stage, dt, events);
}
