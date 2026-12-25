const EPS = 1e-9;

export const groupOf = (item) => (item === 'seagrill' ? 'grill' : item === 'seabox' ? 'box' : item);

export const MACHINES = [
  { id: 'cutter', time: 'cut', makes: { fish: 'cut' } },
  { id: 'season', needs: 'season', time: 'season', makes: { cut: 'sea' } },
  { id: 'oven', time: 'grill', makes: { cut: 'grill', sea: 'seagrill' } },
  { id: 'packer', needs: 'packer', time: 'pack', makes: { grill: 'box', seagrill: 'seabox' } },
];
// 판매대마다 받는 물건. want는 그 판매대 손님이 주문하는 종류
export const COUNTERS = [
  { id: 'counter', want: 'grill', accepts: ['grill', 'seagrill'] },
  { id: 'boxCounter', want: 'box', accepts: ['box', 'seabox'], needs: 'packer' },
];
export const counterOpen = (state, want) => COUNTERS.some((c) => c.want === want && (!c.needs || state.owned.includes(c.needs)));
export const counterFor = (item) => COUNTERS.find((c) => c.accepts.includes(item));
const FISH_PER_WOOD = 10;

export const skillActive = (state, id) => state.skillId === id && state.skill.active > 0;
export const has = (state, id) => state.owned.includes(id);
const bigFire = (state) => has(state, 'wood') && state.wood > 0;

export const carryLimit = (state, stage) => {
  const tiers = stage?.limits.carry ?? [10, 20, 35, 50];
  return tiers[['carry1', 'carry2', 'carry3'].filter((id) => has(state, id)).length] + state.levels.carry * 2;
};

// 강화한 만큼 시간이 준다. 시설 시간 이름과 강화 이름이 같다 (양념·포장·굽기·손질)
export const faster = (state, stage, id, seconds) => seconds / (1 + (state.levels[id] ?? 0) * (stage.levels[id]?.step ?? 0) / 100);

export const catchCount = (state) => (has(state, 'spear') ? 5 : 1);

export function machineTime(state, stage, { id, time }) {
  let seconds = faster(state, stage, time, stage.times[time]);
  if (has(state, 'speed')) seconds /= 1.5;
  if (id === 'oven' && bigFire(state)) seconds /= 2;
  if (id === 'oven' && state.fork === 'turbo') seconds /= 2;
  return seconds;
}

export const inZone = (who, zone) => Math.hypot(who.x - zone.x, who.z - zone.z) <= zone.r;

// 1개당 interval초가 걸리는 일을 지난 시간만큼 한다. 할 일이 없으면 다음 것은 바로 한다
export function repeat(timer, dt, interval, work) {
  let t = timer + dt;
  while (t >= interval - EPS) {
    if (!work()) return interval;
    t -= interval;
  }
  return t;
}

// 등에는 두 종류까지
export function canHold(carry, item, limit) {
  if (carry.length >= limit) return false;
  const groups = new Set(carry.map(groupOf));
  return groups.has(groupOf(item)) || groups.size < 2;
}

// 받는 종류 중 맨 위의 것을 더미로 옮긴다. 자리는 max개 (perGroup이면 종류 묶음마다 max개)
export function give(carry, pile, accepts, max, perGroup = false) {
  for (let i = carry.length - 1; i >= 0; i--) {
    const item = carry[i];
    if (!accepts.includes(item)) continue;
    const used = perGroup ? pile.filter((other) => groupOf(other) === groupOf(item)).length : pile.length;
    if (used >= max) continue;
    carry.splice(i, 1);
    pile.push(item);
    return true;
  }
  return false;
}

export function take(carry, pile, limit) {
  if (!pile.length || !canHold(carry, pile[0], limit)) return false;
  carry.push(pile.shift());
  return true;
}

function runMachines(state, stage, dt) {
  for (const spec of MACHINES) {
    const { id, needs, makes } = spec;
    if (needs && !has(state, needs)) continue;
    const machine = state.stations[id];
    const busy = () => machine.in.length && machine.out.length < stage.limits.pile;
    if (!busy()) { machine.timer = 0; continue; }
    machine.timer += dt;
    while (busy() && machine.timer >= machineTime(state, stage, spec) - EPS) {
      machine.timer -= machineTime(state, stage, spec);
      machine.out.push(makes[machine.in.shift()]);
      // 큰 화덕은 생선 10마리에 장작 1개를 쓴다
      if (id === 'oven' && bigFire(state) && ++state.burned >= FISH_PER_WOOD) { state.burned = 0; state.wood -= 1; }
    }
  }
}

// 플레이어가 서 있는 칸에서 할 일: 하나 옮기고 'put' 또는 'take'를 돌려주는 함수. 없으면 null
function playerTask(state, stage) {
  const { player, stations } = state;
  const places = stage.stations;
  const max = stage.limits.pile;
  const limit = carryLimit(state, stage);
  const taken = (pile) => take(player.carry, pile, limit) && 'take';

  // 시설: 넣을 것을 들고 있으면 넣고, 없으면 나온 것을 받는다
  for (const { id, needs, makes } of MACHINES) {
    if ((needs && !has(state, needs)) || !inZone(player, places[id].zone)) continue;
    return () => {
      if (id === 'oven' && has(state, 'wood') && state.wood < max) {
        const i = player.carry.lastIndexOf('wood');
        if (i >= 0) { player.carry.splice(i, 1); state.wood += 1; return 'put'; }
      }
      return give(player.carry, stations[id].in, Object.keys(makes), max) ? 'put' : taken(stations[id].out);
    };
  }
  for (const { id, accepts, needs } of COUNTERS) {
    if ((needs && !has(state, needs)) || !inZone(player, places[id].zone)) continue;
    // 식당의 배식대는 집을 수도 있다. 칸에 들어올 때 들고 있었으면 놓기만, 아니면 집기만 한다
    if (player.visit !== id) {
      player.visit = id;
      player.dropping = !places[id].out || player.carry.some((item) => accepts.includes(item));
    }
    return () => (player.dropping ? give(player.carry, stations[id].in, accepts, max) && 'put' : taken(stations[id].in));
  }
  player.visit = null;
  if (inZone(player, places.trash.zone)) return () => player.carry.pop() !== undefined && 'put';
  return null;
}

// 낚시터와 나무터: 서 있으면 시간마다 등에 쌓인다
function gather(state, stage, dt, events, { station, item, time, count }) {
  const { player } = state;
  const spot = state.stations[station];
  const limit = carryLimit(state, stage);
  if (!inZone(player, stage.stations[station].zone) || !canHold(player.carry, item, limit)) { spot.timer = 0; return; }
  const seconds = time === 'catch' ? faster(state, stage, 'catch', stage.times[time]) : stage.times[time];
  spot.timer += dt;
  while (spot.timer >= seconds - EPS) {
    spot.timer -= seconds;
    for (let i = 0; i < count && canHold(player.carry, item, limit); i++) player.carry.push(item);
    events.push('catch');
  }
}

export function updateStations(state, stage, dt, events) {
  const { player } = state;
  const task = playerTask(state, stage);
  if (task) {
    player.timer = repeat(player.timer, dt, stage.times.transfer, () => {
      const done = task();
      if (done) events.push(done);
      return Boolean(done);
    });
  } else {
    player.timer = stage.times.transfer;
  }
  const boost = skillActive(state, 'volley') ? stage.skills.volley.factor : 1;
  gather(state, stage, dt, events, { station: 'fishing', item: 'fish', time: 'catch', count: catchCount(state) * boost });
  if (has(state, 'wood')) gather(state, stage, dt, events, { station: 'tree', item: 'wood', time: 'chop', count: 2 });
  runMachines(state, stage, dt);
}
