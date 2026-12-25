import { boost } from './boost.js';
import { COLOR_CAP, baseOf, colorOf, cool, groupOf, isHot, isTop, plain, sourcesOf, tint } from './items.js';

export { groupOf };

const EPS = 1e-9;
const STOP = 0.3 - EPS; // 받기·버리기 전에 멈춰 있어야 하는 초
const PUT_REST = 1; // 다 넣은 뒤 받기까지 쉬는 초

export const MACHINES = [
  { id: 'cutter', time: 'cut', makes: { fish: 'cut' } },
  { id: 'season', needs: 'season', time: 'season', makes: { cut: 'sea' } },
  { id: 'oven', time: 'grill', makes: { cut: 'grill', sea: 'seagrill' } },
  { id: 'packer', needs: 'packer', time: 'pack', makes: { grill: 'box', seagrill: 'seabox' } },
];
// 긴 코스는 스테이지가 시설 목록을 따로 갖는다
export const machinesOf = (stage) => stage.machines ?? MACHINES;
export const openMachines = (state, stage) => machinesOf(stage).filter((m) => !m.needs || state.owned.includes(m.needs));
// 처음 받는 곳과, 팔 수 있는 것이 나오는 마지막 곳
export const firstMachine = (stage) => machinesOf(stage)[0];
export const lastMachine = (stage) => machinesOf(stage).filter((m) => m.id !== 'packer').at(-1);
// 컨베이어가 잇는 두 시설
export const linksOf = (stage) => stage.links ?? { belt1: ['cutter', 'season'], belt2: ['season', 'oven'] };
export const linked = (state, stage, from, to) => Object.entries(linksOf(stage)).some(([id, [a, b]]) => a === from && b === to && state.owned.includes(id));
// 판매대마다 받는 물건. want는 그 판매대 손님이 주문하는 종류
export const COUNTERS = [
  { id: 'counter', want: 'grill', accepts: ['grill', 'seagrill'] },
  { id: 'boxCounter', want: 'box', accepts: ['box', 'seabox'], needs: 'packer' },
];
export const counterOpen = (state, want) => COUNTERS.some((c) => c.want === want && (!c.needs || state.owned.includes(c.needs)));
const accepted = (accepts, item) => accepts.includes(plain(baseOf(item)));
export const counterFor = (item) => COUNTERS.find((c) => accepted(c.accepts, item));
// 시설에서 나오는 것. 색은 그대로 남는다
export const made = ({ makes }, item) => (item === undefined ? undefined : tint(makes[plain(baseOf(item))], colorOf(item)));
export const sameColor = (pile, item) => pile.filter((other) => groupOf(other) === groupOf(item) && colorOf(other) === colorOf(item)).length;
// 색이 있는 것은 판매대에서 한 색이 COLOR_CAP개까지만
export const fits = (pile, item, max) => pile.length < max && (!colorOf(item) || sameColor(pile, item) < COLOR_CAP);
const FISH_PER_WOOD = 10;

export const skillActive = (state, id) => state.skillId === id && state.skill.active > 0;
export const has = (state, id) => state.owned.includes(id);
const bigFire = (state) => has(state, 'wood') && state.wood > 0;

export const carryLimit = (state, stage) => {
  const tiers = stage?.limits.carry ?? [10, 20, 35, 50];
  return tiers[state.levels.me];
};

export const catchCount = (state) => boost(state).catch;

export function machineTime(state, stage, { id, time }) {
  let seconds = stage.times[time] / boost(state).machine;
  if (id === 'oven' && bigFire(state)) seconds /= 2;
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

// 받는 종류 중 맨 위의 것을 더미로 옮긴다
export function give(carry, pile, accepts, max) {
  for (let i = carry.length - 1; i >= 0; i--) {
    const item = carry[i];
    if (!accepted(accepts, item) || !fits(pile, item, max)) continue;
    carry.splice(i, 1);
    pile.push(item);
    return true;
  }
  return false;
}

// index번째를 든다. as로 바꿔 들 수 있다 (일꾼이 들면 갓 구움이 식는다)
export function take(carry, pile, limit, index = 0, as = (item) => item) {
  if (index < 0 || index >= pile.length || !canHold(carry, pile[index], limit)) return false;
  carry.push(as(pile.splice(index, 1)[0]));
  return true;
}

// 빵 오븐: 여러 개를 한꺼번에 굽는다. 막 나온 것은 잠깐 '갓 구움'
function bake(state, stage, spec, dt, events) {
  const oven = state.stations.oven;
  const { size, fresh } = stage.batch;
  oven.fresh = Math.max(0, oven.fresh - dt);
  if (!oven.fresh && oven.out.some(isHot)) oven.out = oven.out.map(cool);
  if (!oven.batch.length) {
    // 갓 구운 것이 남아 있으면 다음 판은 기다린다
    if (oven.out.some(isHot) || !oven.in.length || oven.out.length + size > stage.limits.pile) { oven.timer = 0; return; }
    oven.batch = oven.in.splice(0, size);
  }
  oven.timer += dt;
  if (oven.timer < machineTime(state, stage, spec) * oven.batch.length - EPS) return;
  for (const item of oven.batch) {
    oven.out.push(`hot${made(spec, item)}`);
    burn(state);
  }
  oven.batch = [];
  oven.timer = 0;
  oven.fresh = fresh;
  events.push('ready');
}

// 큰 화덕은 10개에 장작 1개를 쓴다
function burn(state) {
  if (bigFire(state) && ++state.burned >= FISH_PER_WOOD) { state.burned = 0; state.wood -= 1; }
}

function runMachines(state, stage, dt, events) {
  const last = lastMachine(stage).id;
  for (const spec of openMachines(state, stage)) {
    const { id } = spec;
    if (id === 'oven' && stage.batch) { bake(state, stage, spec, dt, events); continue; }
    const machine = state.stations[id];
    const busy = () => machine.in.length && machine.out.length < stage.limits.pile;
    if (!busy()) { machine.timer = 0; continue; }
    machine.timer += dt;
    while (busy() && machine.timer >= machineTime(state, stage, spec) - EPS) {
      machine.timer -= machineTime(state, stage, spec);
      const input = machine.in.shift();
      const output = made(spec, input);
      // 섞기: 앞의 것과 다른 색이면 특제
      const mixed = stage.mix && id === last && machine.prev && machine.prev !== colorOf(input);
      machine.prev = colorOf(input);
      machine.out.push(mixed ? `top${output}` : output);
      if (id === 'oven') burn(state);
    }
  }
  if (stage.ripen) ripen(state, stage, state.stations[last], dt);
}

// 숙성: 마지막 시설에 오래 두면 하나씩 특제가 된다
function ripen(state, stage, machine, dt) {
  const i = machine.out.findIndex((item) => !isTop(item));
  if (i < 0) { machine.age = 0; return; }
  machine.age = (machine.age ?? 0) + dt;
  if (machine.age < stage.ripen.seconds - EPS) return;
  machine.age = 0;
  machine.out[i] = `top${machine.out[i]}`;
}

// 플레이어가 서 있는 칸에서 할 일: 하나 옮기고 'put' 또는 'take'를 돌려주는 함수. 없으면 null
function playerTask(state, stage) {
  const { player, stations } = state;
  const places = stage.stations;
  const max = stage.limits.pile;
  const limit = carryLimit(state, stage);
  // 받기와 버리기는 잠깐 멈춰 서야 한다. 지나가기만 해서는 안 된다
  const stopped = state.still >= STOP;
  const taken = (pile) => stopped && take(player.carry, pile, limit) && 'take';

  // 시설: 넣을 것을 들고 있으면 넣고, 없으면 나온 것을 받는다
  for (const { id, makes } of openMachines(state, stage)) {
    if (!inZone(player, places[id].zone)) continue;
    const put = () => { state.putAt = id; state.putWait = PUT_REST; return 'put'; };
    return () => {
      if (id === 'oven' && has(state, 'wood') && state.wood < max) {
        const i = player.carry.lastIndexOf('wood');
        if (i >= 0) { player.carry.splice(i, 1); state.wood += 1; return put(); }
      }
      if (give(player.carry, stations[id].in, Object.keys(makes), max)) return put();
      // 다 넣자마자 도로 받아지지 않게 조금 쉰다
      return state.putAt === id && state.putWait > 0 ? null : taken(stations[id].out);
    };
  }
  for (const { id, accepts, needs } of COUNTERS) {
    if ((needs && !has(state, needs)) || !inZone(player, places[id].zone)) continue;
    // 식당의 배식대는 집을 수도 있다. 칸에 들어올 때 들고 있었으면 놓기만, 아니면 집기만 한다
    if (player.visit !== id) {
      player.visit = id;
      player.dropping = !places[id].out || player.carry.some((item) => accepted(accepts, item));
    }
    return () => (player.dropping ? give(player.carry, stations[id].in, accepts, stage.limits.counter) && 'put' : taken(stations[id].in));
  }
  player.visit = null;
  if (inZone(player, places.trash.zone)) return () => state.still >= STOP && player.carry.pop() !== undefined && 'put';
  return null;
}

// 낚시터와 나무터: 서 있으면 시간마다 등에 쌓인다
function gather(state, stage, dt, events, { station, item, time, count }) {
  const { player } = state;
  const spot = state.stations[station];
  const limit = carryLimit(state, stage);
  if (!inZone(player, stage.stations[station].zone) || !canHold(player.carry, item, limit)) { spot.timer = 0; return; }
  const seconds = stage.times[time];
  spot.timer += dt;
  while (spot.timer >= seconds - EPS) {
    spot.timer -= seconds;
    for (let i = 0; i < count && canHold(player.carry, item, limit); i++) player.carry.push(item);
    events.push('catch');
  }
}

// 꽃밭: 돌아가며 한 곳이 활짝 피어 두 배로 모인다
export function bloomOf(state, stage) {
  if (!stage.bloom) return null;
  const sources = sourcesOf(stage);
  return sources[Math.floor(state.stats.seconds / stage.bloom.every) % sources.length].id;
}

export function updateStations(state, stage, dt, events) {
  const { player } = state;
  if (state.putAt) {
    if (!inZone(player, stage.stations[state.putAt].zone)) state.putAt = null;
    else state.putWait -= dt;
  }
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
  const blooming = bloomOf(state, stage);
  for (const { id, item } of sourcesOf(stage)) gather(state, stage, dt, events, { station: id, item, time: 'catch', count: catchCount(state) * boost * (id === blooming ? 2 : 1) });
  if (has(state, 'wood')) gather(state, stage, dt, events, { station: 'tree', item: 'wood', time: 'chop', count: 2 });
  runMachines(state, stage, dt, events);
}
