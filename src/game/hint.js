import { COUNTERS, canHold, carryLimit, counterFor, groupOf, has, inZone } from './stations.js';
import { available, remaining } from './shop.js';

const stockOf = (state, want) => state.stations[want === 'box' ? 'boxCounter' : 'counter'].in.length;

const boxShort = (state) => {
  const front = state.customers.find((c) => c.want === 'box');
  if (!has(state, 'packer') || !front) return false;
  const { packer } = state.stations;
  return stockOf(state, 'box') + packer.out.length + packer.in.length < front.qty;
};

// 들고 있는 것 하나를 놓을 칸. 놓을 데가 없으면 null
function dropFor(state, stage, item) {
  const { stations } = state;
  const places = stage.stations;
  const max = stage.limits.pile;
  const into = (pile, zone) => (pile.length < max ? zone : null);
  if (item === 'fish') return into(stations.cutter.in, places.cutter.in);
  if (item === 'wood') return state.wood < max ? places.oven.wood : null;
  if (item === 'cut' && has(state, 'season') && stations.season.in.length < max) return places.season.in;
  if (item === 'cut' || item === 'sea') return into(stations.oven.in, places.oven.in);
  if (groupOf(item) === 'grill' && boxShort(state) && stations.packer.in.length < max) return places.packer.in;
  return stockOf(state, groupOf(item)) < max ? places[counterFor(item).id].zone : null;
}

// 안내 화살표가 가리킬 칸
export function nextHint(state, stage) {
  const { player, stations } = state;
  const places = stage.stations;
  const max = stage.limits.pile;
  const limit = carryLimit(state, stage);

  // 살 수 있으면 사러 간다
  const goal = available(state, stage).sort((a, b) => remaining(state, a) - remaining(state, b))[0];
  if (goal && state.money >= remaining(state, goal)) return goal.zone;

  if (player.carry.length) {
    // 담는 중이면 가득 찰 때까지 머문다
    const sources = [
      ['fish', places.fishing.zone, true],
      ['wood', places.tree.zone, has(state, 'wood')],
      [stations.cutter.out[0], places.cutter.out],
      [stations.season.out[0], places.season.out],
      [stations.oven.out[0], places.oven.out],
      [stations.packer.out[0], places.packer.out],
    ];
    const here = sources.find(([item, zone, open = !!item]) => open && player.carry.includes(item) && inZone(player, zone) && canHold(player.carry, item, limit));
    if (here) return here[1];
    for (const item of new Set(player.carry)) {
      const zone = dropFor(state, stage, item);
      if (zone) return zone;
    }
    return places.trash.zone;
  }

  const clerk = has(state, 'clerk');
  // 손님이 기다리고 물건도 있는 판매대 (점원이 없는 곳)
  const waiting = COUNTERS.find((c) => !has(state, c.id === 'counter' ? 'clerk' : 'clerk2')
    && stockOf(state, c.want) && state.customers.some((customer) => customer.want === c.want));
  if (waiting) return places[waiting.id].zone;
  if (!clerk && state.cash && (!goal || state.money + state.cash >= remaining(state, goal) || state.cash >= 200)) return places.cash.zone;
  if (has(state, 'wood') && !has(state, 'lumber') && state.wood < 5) return places.tree.zone;
  if (stations.packer.out.length && stockOf(state, 'box') < max) return places.packer.out;
  if (stations.oven.out.length && (boxShort(state) || stockOf(state, 'grill') < max)) return places.oven.out;
  if (stations.season.out.length && !has(state, 'belt2') && stations.oven.in.length < max) return places.season.out;
  if (stations.cutter.out.length && !has(state, 'belt1') && stations.oven.in.length < max) return places.cutter.out;
  if (!clerk && state.cash) return places.cash.zone;
  if (stations.cutter.in.length < max) return places.fishing.zone;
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
