// 식당: 빈 식탁에 손님이 앉고, 음식을 나르면 먹고 가며, 치워야 다음 손님이 온다
import { COUNTERS, groupOf, has, inZone, repeat, skillActive } from './stations.js';
import { newOrder, finish, sellTo } from './sales.js';

const EPS = 1e-9;

export const tableCount = (state, stage) => stage.baseTables + ['table4', 'table5', 'table6'].filter((id) => has(state, id)).length;
export const guestAt = (state, seat) => state.customers.find((c) => c.seat === seat);

export function freeSeat(state, stage) {
  for (let seat = 0; seat < tableCount(state, stage); seat++) {
    if (!state.tables[seat].dirty && !guestAt(state, seat)) return seat;
  }
  return null;
}

// 단체 손님이 기다리면 먼저 앉히고, 단체가 있는 동안에는 다른 손님을 받지 않는다
function seatGuests(state, stage, dt, events) {
  const seat = freeSeat(state, stage);
  if (state.pending.length) {
    if (seat !== null) state.customers.push({ ...state.pending.shift(), seat });
    return;
  }
  if (seat === null || state.customers.some((c) => c.finale)) { state.arrive = 0; return; }
  state.arrive += dt;
  const pace = stage.prices_modes[state.price].arrive * (skillActive(state, 'call') ? 1 / 3 : 1);
  if (state.arrive < stage.times.arrive * pace - EPS) return;
  state.arrive = 0;
  const open = COUNTERS.filter((c) => !c.needs || has(state, c.needs)).map((c) => c.want);
  const order = newOrder(state, stage);
  if (!open.includes(order.want)) order.want = open[0];
  state.customers.push({ ...order, seat, wait: 0 });
}

// 다 깬 뒤의 큰 주문
function rush(state, stage, dt, events) {
  if (!state.done || state.pending.length || state.customers.some((c) => c.rush)) { state.rushTimer = 0; return; }
  state.rushTimer += dt;
  if (state.rushTimer < stage.rush.every - EPS) return;
  state.rushTimer = 0;
  state.pending.push({ id: state.nextId++, want: 'grill', qty: stage.rush.qty, vip: true, look: 1, wait: 0, rush: true });
  events.push('rush');
}

// 들고 있는 것 가운데 손님이 시킨 종류를 하나 건넨다
export function feed(state, stage, carry, customer, events) {
  for (let i = carry.length - 1; i >= 0; i--) {
    if (groupOf(carry[i]) !== customer.want) continue;
    const [item] = carry.splice(i, 1);
    sellTo(state, stage, customer, item, events);
    if (customer.qty <= 0) { customer.eat = stage.times.eat; finish(state, stage, customer, events, false); }
    return true;
  }
  return false;
}

export function clean(state, table, events) {
  table.dirty = false;
  table.timer = 0;
  events.push('clean');
}

export function updateHall(state, stage, dt, events) {
  for (const customer of [...state.customers]) {
    if (customer.eat === undefined) { customer.wait = (customer.wait ?? 0) + dt; continue; }
    customer.eat -= dt;
    if (customer.eat > EPS) continue;
    state.customers.splice(state.customers.indexOf(customer), 1);
    state.tables[customer.seat].dirty = true;
  }
  seatGuests(state, stage, dt, events);
  rush(state, stage, dt, events);

  state.tables.forEach((table, seat) => {
    if (!inZone(state.player, stage.tables[seat])) { table.timer = 0; return; }
    if (table.dirty) {
      table.timer += dt;
      if (table.timer >= stage.times.clean - EPS) clean(state, table, events);
      return;
    }
    const customer = guestAt(state, seat);
    if (!customer || customer.eat !== undefined) { table.timer = 0; return; }
    table.timer = repeat(table.timer, dt, stage.times.serve, () => customer.eat === undefined && feed(state, stage, state.player.carry, customer, events));
  });
}
