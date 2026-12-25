const EPS = 1e-9;

export const groupOf = (item) =>
  item === 'seagrill' ? 'grill' : item === 'seabox' ? 'box' : item;

export const carryLimit = (state) => (state.owned.includes('carry') ? 6 : 3);

export const inZone = (who, zone) => Math.hypot(who.x - zone.x, who.z - zone.z) <= zone.r;

// 등의 맨 위 물건을 더미로 옮긴다. 자리는 max개 (perGroup이면 종류 묶음마다 max개)
export function give(carry, pile, accepts, max, perGroup = false) {
  const item = carry.at(-1);
  if (!item || !accepts.includes(item)) return false;
  const used = perGroup ? pile.filter((other) => groupOf(other) === groupOf(item)).length : pile.length;
  if (used >= max) return false;
  pile.push(carry.pop());
  return true;
}

export function take(carry, pile, limit) {
  const item = pile[0];
  if (!item || carry.length >= limit) return false;
  if (carry.length && groupOf(carry[0]) !== groupOf(item)) return false;
  carry.push(pile.shift());
  return true;
}

export const MACHINES = [
  { id: 'cutter', time: 'cut', makes: { fish: 'cut' } },
  { id: 'season', needs: 'season', time: 'season', makes: { cut: 'sea' } },
  { id: 'oven', time: 'grill', makes: { cut: 'grill', sea: 'seagrill' } },
  { id: 'packer', needs: 'packer', time: 'pack', makes: { grill: 'box', seagrill: 'seabox' } },
];
export const SELLABLE = ['grill', 'seagrill', 'box', 'seabox'];

export const has = (state, id) => state.owned.includes(id);
const bigFire = (state) => has(state, 'wood') && state.wood > 0;

export function machineTime(state, stage, { id, time }) {
  let seconds = stage.times[time];
  if (has(state, 'speed')) seconds /= 1.5;
  if (id === 'oven' && bigFire(state)) seconds /= 2;
  return seconds;
}

export const catchCount = (state) => (has(state, 'spear') ? 2 : 1);

function runMachines(state, stage, dt) {
  for (const spec of MACHINES) {
    const { id, needs, makes } = spec;
    if (needs && !has(state, needs)) continue;
    const machine = state.stations[id];
    if (!machine.in.length || machine.out.length >= stage.limits.pile) { machine.timer = 0; continue; }
    machine.timer += dt;
    if (machine.timer >= machineTime(state, stage, spec) - EPS) {
      machine.timer = 0;
      machine.out.push(makes[machine.in.shift()]);
      // 큰 화덕은 생선 3마리에 장작 1개를 쓴다
      if (id === 'oven' && bigFire(state) && ++state.burned >= 3) { state.burned = 0; state.wood -= 1; }
    }
  }
}

// 플레이어가 서 있는 칸에서 일 하나를 한다. 한 일이 없으면 null
function playerAction(state, stage) {
  const { player, stations } = state;
  const places = stage.stations;
  const max = stage.limits.pile;
  if (has(state, 'wood')) {
    if (inZone(player, places.tree.zone)) return null; // 벌목은 gather에서
    if (inZone(player, places.oven.wood)) {
      if (player.carry.at(-1) !== 'wood' || state.wood >= max) return null;
      player.carry.pop();
      state.wood += 1;
      return 'put';
    }
  }
  for (const { id, needs, makes } of MACHINES) {
    if (needs && !has(state, needs)) continue;
    if (inZone(player, places[id].in)) return give(player.carry, stations[id].in, Object.keys(makes), max) ? 'put' : null;
    if (inZone(player, places[id].out)) return take(player.carry, stations[id].out, carryLimit(state)) ? 'take' : null;
  }
  if (inZone(player, places.counter.zone)) {
    return give(player.carry, stations.counter.in, SELLABLE, max, true) ? 'put' : null;
  }
  if (inZone(player, places.trash.zone)) return player.carry.pop() ? 'put' : null;
  return null;
}

// 낚시터와 나무터: 서 있으면 시간마다 등에 쌓인다
function gather(state, stage, dt, events, { station, item, time, count }) {
  const { player } = state;
  const spot = state.stations[station];
  const limit = carryLimit(state);
  const open = player.carry.length < limit && player.carry.every((held) => held === item);
  if (!inZone(player, stage.stations[station].zone) || !open) { spot.timer = 0; return; }
  spot.timer += dt;
  if (spot.timer >= stage.times[time] - EPS) {
    spot.timer = 0;
    for (let i = 0; i < count && player.carry.length < limit; i++) player.carry.push(item);
    events.push('catch');
  }
}

export function updateStations(state, stage, dt, events) {
  const { player } = state;
  player.timer += dt;
  if (player.timer >= stage.times.transfer - EPS) {
    const event = playerAction(state, stage);
    if (event) { player.timer = 0; events.push(event); }
    else player.timer = stage.times.transfer;
  }
  gather(state, stage, dt, events, { station: 'fishing', item: 'fish', time: 'catch', count: catchCount(state) });
  if (has(state, 'wood')) gather(state, stage, dt, events, { station: 'tree', item: 'wood', time: 'chop', count: 1 });
  runMachines(state, stage, dt);
}
