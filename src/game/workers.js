import { MACHINES, SELLABLE, catchCount, give, groupOf, has, take } from './stations.js';

const EPS = 1e-9;
const ROLES = ['fisher', 'porter', 'lumber', 'clerk'];

function walk(worker, target, stage, dt) {
  const distance = Math.hypot(target.x - worker.x, target.z - worker.z);
  if (distance <= 0.15) return true;
  const move = Math.min(distance, stage.workerSpeed * dt);
  worker.dir = Math.atan2(target.x - worker.x, target.z - worker.z);
  worker.x += ((target.x - worker.x) / distance) * move;
  worker.z += ((target.z - worker.z) / distance) * move;
  return false;
}

function wait(worker, seconds, dt) {
  worker.timer += dt;
  if (worker.timer < seconds - EPS) return false;
  worker.timer = 0;
  return true;
}

// 더미에 내려놓는다. 3초 동안 못 내려놓으면 버린다
function unload(state, stage, worker, dt, put) {
  if (wait(worker, stage.times.transfer, dt)) {
    if (put()) worker.stuck = 0;
  }
  worker.stuck += dt;
  if (worker.stuck > 3) { worker.carry.length = 0; worker.stuck = 0; }
}

// 낚시꾼, 나무꾼: 모으고 → 가져다 놓기
function gatherer(state, stage, worker, dt, { from, item, time, count, to, put, room }) {
  const full = worker.carry.length >= stage.limits.worker;
  if (!worker.carry.length) worker.job = 'load';
  if (full) worker.job = 'unload';
  if (worker.job === 'load') {
    if (!walk(worker, from, stage, dt) || !wait(worker, stage.times[time], dt)) return;
    for (let i = 0; i < count && worker.carry.length < stage.limits.worker; i++) worker.carry.push(item);
  } else if (walk(worker, to, stage, dt) && room()) {
    unload(state, stage, worker, dt, put);
  }
}

// 운반원이 맡는 길 (위에서부터 급한 순서). 컨베이어가 맡은 길은 건너뛴다
function routes(state, stage) {
  const { stations } = state;
  const places = stage.stations;
  const max = stage.limits.pile;
  const stock = (group) => stations.counter.in.filter((item) => groupOf(item) === group).length;
  const counter = (from, group, limit) => ({ id: `counter-${from}`, job: 'counter', group, from: from === 'oven' ? places.oven.out : places.packer.out, pile: stations[from].out, room: limit - stock(group) });
  const machine = (from, to) => ({ id: `${from}-${to}`, job: to, from: places[from].out, pile: stations[from].out, room: max - stations[to].in.length });

  const list = [];
  if (has(state, 'packer')) list.push(counter('packer', 'box', max));
  list.push(counter('oven', 'grill', has(state, 'packer') ? 4 : max));
  if (has(state, 'packer') && !has(state, 'belt3')) list.push(machine('oven', 'packer'));
  list.push(counter('oven', 'grill', max));
  if (has(state, 'season')) {
    if (!has(state, 'belt2')) list.push(machine('season', 'oven'));
    if (!has(state, 'belt1')) list.push(machine('cutter', 'season'));
  } else {
    list.push(machine('cutter', 'oven'));
  }
  return list;
}

function dropTarget(stage, job) {
  return job === 'counter' ? stage.stations.counter.zone : stage.stations[job].in;
}

function porter(state, stage, worker, dt) {
  const { stations } = state;
  const max = stage.limits.pile;
  if (worker.carry.length && !worker.loading) {
    if (!walk(worker, dropTarget(stage, worker.job), stage, dt)) return;
    const put = worker.job === 'counter'
      ? () => give(worker.carry, stations.counter.in, SELLABLE, max, true)
      : () => give(worker.carry, stations[worker.job].in, Object.keys(MACHINES.find((m) => m.id === worker.job).makes), max);
    unload(state, stage, worker, dt, put);
    return;
  }
  const open = routes(state, stage);
  const route = worker.loading
    ? open.find((r) => r.id === worker.loading)
    : open.find((r) => r.pile.length && r.room > 0);
  if (!route) { worker.loading = null; return; }
  worker.loading = route.id;
  worker.job = route.job;
  if (!walk(worker, route.from, stage, dt)) return;
  const limit = Math.min(stage.limits.worker, route.room);
  if (worker.carry.length < limit && route.pile.length) {
    if (wait(worker, stage.times.transfer, dt) && !take(worker.carry, route.pile, limit)) worker.loading = null;
  } else {
    worker.loading = null;
  }
}

function act(state, stage, worker, dt) {
  const places = stage.stations;
  const max = stage.limits.pile;
  if (worker.role === 'fisher') {
    gatherer(state, stage, worker, dt, {
      from: places.fishing.zone, item: 'fish', time: 'catch', count: catchCount(state), to: places.cutter.in,
      room: () => state.stations.cutter.in.length < max,
      put: () => give(worker.carry, state.stations.cutter.in, ['fish'], max),
    });
  } else if (worker.role === 'lumber') {
    if (!has(state, 'wood')) return;
    gatherer(state, stage, worker, dt, {
      from: places.tree.zone, item: 'wood', time: 'chop', count: 1, to: places.oven.wood,
      room: () => state.wood < max,
      put: () => { worker.carry.pop(); state.wood += 1; return true; },
    });
  } else if (worker.role === 'porter') {
    porter(state, stage, worker, dt);
  } else {
    walk(worker, places.counter.zone, stage, dt);
  }
}

// 컨베이어: 시간마다 하나씩 옮긴다
const BELTS = [
  { id: 'belt1', from: 'cutter', to: 'season', keep: 0 },
  { id: 'belt2', from: 'season', to: 'oven', keep: 0 },
  { id: 'belt3', from: 'oven', to: 'packer', keep: 3 }, // 손님용 구이는 남긴다
];

function belts(state, stage, dt) {
  state.beltTimer += dt;
  if (state.beltTimer < stage.times.belt - EPS) return;
  state.beltTimer = 0;
  for (const { id, from, to, keep } of BELTS) {
    if (!has(state, id)) continue;
    const source = state.stations[from].out;
    const target = state.stations[to].in;
    if (source.length > keep && target.length < stage.limits.pile) target.push(source.shift());
  }
}

export function updateWorkers(state, stage, dt) {
  for (const role of ROLES) {
    if (has(state, role) && !state.workers.some((w) => w.role === role)) {
      const { x, z } = stage.shop.find((item) => item.id === role).zone;
      state.workers.push({ role, x, z, dir: 0, carry: [], timer: 0, stuck: 0, job: 'load', loading: null });
    }
  }
  for (const worker of state.workers) act(state, stage, worker, dt);
  belts(state, stage, dt);
}
