import { random } from './state.js';
import { groupOf, has, inZone } from './stations.js';

const EPS = 1e-9;

export function newOrder(state) {
  const want = has(state, 'packer') && random(state) < 0.4 ? 'box' : 'grill';
  return { want, qty: 1 + Math.floor(random(state) * 3) };
}

function arrive(state, stage, dt) {
  if (state.customers.length >= stage.limits.queue) { state.arrive = 0; return; }
  state.arrive += dt;
  if (state.arrive >= stage.times.arrive - EPS) {
    state.arrive = 0;
    state.customers.push(newOrder(state));
  }
}

const attended = (state, stage) => inZone(state.player, stage.stations.counter.zone)
  || state.workers.some((w) => w.role === 'clerk' && inZone(w, stage.stations.counter.zone));

function serve(state, stage, dt, events) {
  const counter = state.stations.counter;
  const customer = state.customers[0];
  const index = customer ? counter.in.findIndex((item) => groupOf(item) === customer.want) : -1;
  if (index < 0 || !attended(state, stage)) { counter.timer = 0; return; }
  counter.timer += dt;
  if (counter.timer < stage.times.serve - EPS) return;
  counter.timer = 0;
  const [item] = counter.in.splice(index, 1);
  state.cash += stage.prices[item];
  state.stats.sold += 1;
  events.push('sale');
  if (--customer.qty === 0) state.customers.shift();
}

function collect(state, stage, events) {
  if (!state.cash || !inZone(state.player, stage.stations.cash.zone)) return;
  state.money += state.cash;
  state.cash = 0;
  events.push('coin');
}

export function updateSales(state, stage, dt, events) {
  arrive(state, stage, dt);
  serve(state, stage, dt, events);
  collect(state, stage, events);
}
