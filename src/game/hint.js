import { COUNTERS, MACHINES, canHold, carryLimit, counterFor, fits, groupOf, has, inZone, made } from './stations.js';
import { baseOf, colorOf, cool, plain, sourcesOf } from './items.js';
import { neediest } from './workers.js';
import { available, remaining } from './shop.js';
import { guestAt } from './hall.js';

const pileOf = (state, want) => state.stations[want === 'box' ? 'boxCounter' : 'counter'].in;
const stockOf = (state, want, color) => pileOf(state, want).filter((item) => !color || colorOf(item) === color).length;

const boxShort = (state, stage) => {
  const front = state.customers.find((c) => c.want === 'box');
  if (!has(state, 'packer') || !front) return false;
  // 구이 단체 손님이 기다리면 구이가 먼저
  if (stage.batch && !front.finale && state.customers.find((c) => c.want === 'grill')?.finale) return false;
  const { packer } = state.stations;
  const mine = (list) => list.filter((item) => !front.color || colorOf(item) === front.color).length;
  return stockOf(state, 'box', front.color) + mine(packer.out) + mine(packer.in) < front.qty;
};

const nearest = (from, spots) => spots.sort((a, b) => Math.hypot(a.x - from.x, a.z - from.z) - Math.hypot(b.x - from.x, b.z - from.z))[0] ?? null;

// 식당: 이 종류를 기다리는 손님의 식탁
const tableFor = (state, stage, want) => (stage.tables
  ? nearest(state.player, state.customers.filter((c) => c.want === want && c.eat === undefined).map((c) => stage.tables[c.seat]))
  : null);

// 배식대는 들어올 때 놓기/집기가 정해진다. 반대로 하려면 한 번 나갔다가 온다
const counterSpot = (state, stage, id, drop) => (stage.tables && state.player.visit === id && state.player.dropping !== drop ? stage.start : stage.stations[id].zone);

// 들고 있는 것 하나를 놓을 칸. 놓을 데가 없으면 null
function dropFor(state, stage, item) {
  const { stations } = state;
  const places = stage.stations;
  const max = stage.limits.pile;
  const into = (pile, zone) => (pile.length < max ? zone : null);
  const base = plain(baseOf(item));
  if (base === 'fish') return into(stations.cutter.in, places.cutter.in);
  if (base === 'wood') return state.wood < max ? places.oven.wood : null;
  if (base === 'cut' && has(state, 'season') && stations.season.in.length < max) return places.season.in;
  if (base === 'cut' || base === 'sea') return into(stations.oven.in, places.oven.in);
  const table = tableFor(state, stage, groupOf(item));
  if (table) return table;
  const shelf = stage.limits.counter;
  if (groupOf(item) === 'grill' && boxShort(state, stage) && stations.packer.in.length < max) return places.packer.in;
  return fits(pileOf(state, groupOf(item)), item, shelf) ? counterSpot(state, stage, counterFor(item).id, true) : null;
}

// 안내 화살표가 가리킬 칸
export function nextHint(state, stage) {
  const { player, stations } = state;
  const places = stage.stations;
  const max = stage.limits.pile;
  const limit = carryLimit(state, stage);

  // 살 수 있으면 사러 간다
  const goal = available(state, stage).sort((a, b) => remaining(state, a) - remaining(state, b))[0];
  // 방금 산 칸은 한 번 벗어나야 돈이 다시 나간다
  if (goal && state.money >= remaining(state, goal)) return state.pins.indexOf(goal.id) === state.payLock ? stage.start : goal.zone;

  // 바닥의 돈을 주우면 살 수 있거나, 너무 많이 쌓였으면 먼저 줍는다
  if (goal && !state.workers.some((w) => w.role === 'cashier') && state.cash && (state.money + state.cash >= remaining(state, goal) || state.cash >= 2000)) return places.cash.zone;

  // 식당: 기다리는 손님이 없으면 먼저 치운다 (손에 든 것이 있어도 치울 수 있다)
  const dirty = nearest(player, state.tables.flatMap((table, i) => (table.dirty ? [stage.tables[i]] : [])));
  if (dirty && !state.workers.some((w) => w.role === 'clerk2') && !state.customers.some((c) => c.eat === undefined)) return dirty;

  if (player.carry.length) {
    // 담는 중이면 가득 찰 때까지 머문다
    const sources = [
      ...sourcesOf(stage).map(({ id, item }) => [item, places[id].zone, true]),
      ['wood', places.tree.zone, has(state, 'wood')],
      // 아직 만들고 있으면 조금만 들고 떠나지 않고 기다린다
      ...MACHINES.filter((m) => !m.needs || has(state, m.needs)).map((m) => [stations[m.id].out[0] ?? made(m, stations[m.id].batch?.[0] ?? stations[m.id].in[0]), places[m.id].zone]),
      ...(stage.tables ? COUNTERS.filter(({ id }) => player.visit === id && !player.dropping).map(({ id }) => [stations[id].in[0], places[id].out]) : []),
    ];
    const here = sources.find(([item, zone, open = !!item]) => open && item && player.carry.some((held) => cool(held) === cool(item)) && inZone(player, zone) && canHold(player.carry, item, limit));
    if (here) return here[1];
    for (const item of new Set(player.carry)) {
      const zone = dropFor(state, stage, item);
      if (zone) return zone;
    }
    return places.trash.zone;
  }

  const cashier = state.workers.some((w) => w.role === 'cashier');
  // 손님이 기다리고 물건도 있는 판매대 (점원이 없는 곳)
  const staffed = (c) => (stage.tables ? state.workers.some((w) => w.role === 'clerk') : has(state, c.id === 'counter' ? 'clerk' : 'clerk2'));
  const waiting = COUNTERS.find((c) => !staffed(c)
    && state.customers.some((customer) => customer.want === c.want && customer.eat === undefined && stockOf(state, c.want, customer.color)));
  if (waiting) return counterSpot(state, stage, waiting.id, !stage.tables);
  if (!cashier && state.cash && (!goal || state.money + state.cash >= remaining(state, goal) || state.cash >= 200)) return places.cash.zone;
  if (has(state, 'wood') && !has(state, 'lumber') && state.wood < 5) return places.tree.zone;
  // 놓을 데가 있는 것만 가지러 간다
  const usable = (pile, want) => pile.some((item) => fits(pileOf(state, want), item, stage.limits.counter));
  if (usable(stations.packer.out, 'box')) return places.packer.out;
  if (stations.oven.out.length && (boxShort(state, stage) || usable(stations.oven.out, 'grill'))) return places.oven.out;
  if (stations.season.out.length && !has(state, 'belt2') && stations.oven.in.length < max) return places.season.out;
  if (stations.cutter.out.length && !has(state, 'belt1') && stations.oven.in.length < max) return places.cutter.out;
  if (!cashier && state.cash) return places.cash.zone;
  if (stations.cutter.in.length < max) return places[neediest(state, stage).id].zone;
  return places.counter.zone;
}

// 처음 시작한 사람을 위한 짧은 안내
export function tip(state, stage) {
  const { tips } = stage.theme;
  if (state.owned.length || state.stats.sold >= 10) return '';
  const held = state.player.carry[0];
  if (held === 'fish') return tips.raw;
  if (held === 'cut') return tips.cut;
  if (held) return tips.cooked;
  if (state.cash) return tips.cash;
  if (state.stations.oven.out.length) return tips.takeCooked;
  if (state.stations.cutter.out.length) return tips.takeCut;
  return tips.start;
}
