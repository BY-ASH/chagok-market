import { carryLimit, groupOf, has, inZone } from './stations.js';
import { available, remaining } from './shop.js';

// 안내 화살표가 가리킬 칸
export function nextHint(state, stage) {
  const { player, stations } = state;
  const places = stage.stations;
  const max = stage.limits.pile;
  const [held] = player.carry;
  const room = player.carry.length < carryLimit(state);
  const front = state.customers[0];
  const stock = (group) => stations.counter.in.filter((item) => groupOf(item) === group).length;
  const boxWanted = has(state, 'packer') && front?.want === 'box' && !stock('box')
    && !stations.packer.out.length && stations.packer.in.length < front.qty;

  // 살 수 있으면 사러 간다
  const goal = available(state, stage).sort((a, b) => remaining(state, a) - remaining(state, b))[0];
  if (goal && state.money >= remaining(state, goal)) return goal.zone;

  // 담는 중이면 가득 찰 때까지 머문다
  if (held && room) {
    const sources = [
      [held === 'fish', places.fishing.zone],
      [held === 'wood' && has(state, 'wood'), places.tree.zone],
      [stations.cutter.out[0] === held, places.cutter.out],
      [stations.season.out[0] === held, places.season.out],
      [stations.oven.out.length && groupOf(stations.oven.out[0]) === groupOf(held), places.oven.out],
      [stations.packer.out.length && groupOf(stations.packer.out[0]) === groupOf(held), places.packer.out],
    ];
    const here = sources.find(([more, zone]) => more && inZone(player, zone));
    if (here) return here[1];
  }

  if (held) {
    const trash = places.trash.zone;
    const into = (pile, zone) => (pile.length < max ? zone : trash);
    if (held === 'fish') return into(stations.cutter.in, places.cutter.in);
    if (held === 'wood') return state.wood < max ? places.oven.wood : trash;
    if (held === 'cut' && has(state, 'season') && stations.season.in.length < max) return places.season.in;
    if (held === 'cut' || held === 'sea') return into(stations.oven.in, places.oven.in);
    if (groupOf(held) === 'grill' && boxWanted) return into(stations.packer.in, places.packer.in);
    return stock(groupOf(held)) < max ? places.counter.zone : trash;
  }

  const clerk = has(state, 'clerk');
  if (!clerk && front && stock(front.want)) return places.counter.zone;
  if (state.cash && (!goal || state.money + state.cash >= remaining(state, goal) || state.cash >= 50)) return places.cash.zone;
  if (has(state, 'wood') && !has(state, 'lumber') && state.wood < 2) return places.tree.zone;
  if (stations.packer.out.length) return places.packer.out;
  if (stations.oven.out.length && (boxWanted || stock('grill') < max)) return places.oven.out;
  if (stations.season.out.length && !has(state, 'belt2') && stations.oven.in.length < max) return places.season.out;
  if (stations.cutter.out.length && !has(state, 'belt1')) return places.cutter.out;
  if (state.cash) return places.cash.zone;
  if (stations.cutter.in.length < max) return places.fishing.zone;
  return places.counter.zone;
}
