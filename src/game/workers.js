import { COUNTERS, catchCount, firstMachine, fits, give, groupOf, has, lastMachine, linked, linksOf, machinesOf, openMachines, repeat, take } from './stations.js';
import { colorOf, cool, sourcesOf } from './items.js';
import { clean, feed, guestAt } from './hall.js';
import { boost } from './boost.js';

const EPS = 1e-9;
const ROLES = ['fisher', 'porter', 'lumber', 'clerk', 'clerk2', 'cashier'];

export function workerStats(state, stage) {
  const up = boost(state);
  return { carry: stage.limits.worker[up.worker] + up.workCarry, speed: stage.limits.workerSpeed[up.worker] };
}

function walk(worker, target, stats, dt) {
  const distance = Math.hypot(target.x - worker.x, target.z - worker.z);
  if (distance <= 0.15) return true;
  const move = Math.min(distance, stats.speed * dt);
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
  worker.timer = repeat(worker.timer, dt, stage.times.transfer, () => {
    if (!worker.carry.length || !put()) return false;
    worker.stuck = 0;
    return true;
  });
  worker.stuck += dt;
  if (worker.stuck > 3) { worker.carry.length = 0; worker.stuck = 0; }
}

// 낚시꾼, 나무꾼: 모으고 → 가져다 놓기
function gatherer(state, stage, worker, dt, { from, item, time, count, to, put }) {
  const stats = workerStats(state, stage);
  const full = worker.carry.length >= stats.carry;
  if (!worker.carry.length) worker.job = 'load';
  if (full) worker.job = 'unload';
  if (worker.job === 'load') {
    // 인부는 한 번에 더 많이 담는다
    const seconds = stage.times[time];
    if (!walk(worker, from, stats, dt) || !wait(worker, seconds, dt)) return;
    for (let i = 0; i < count * 2 && worker.carry.length < stats.carry; i++) worker.carry.push(item);
  } else if (walk(worker, to, stats, dt)) {
    unload(state, stage, worker, dt, put);
  }
}

// 아직 못 받은 손님이 시킨 수 (자리를 기다리는 단체 손님도). color가 없으면 모두
const waiting = (state, want, color) => [...state.customers, ...state.pending]
  .filter((c) => c.want === want && c.eat === undefined && (!color || c.color === color)).reduce((sum, c) => sum + c.qty, 0);
const count = (list, color) => (color ? list.filter((item) => colorOf(item) === color).length : list.length);
// 선물·도시락은 기다리는 만큼에 여유를 조금 두고 만든다
const boxNeed = (state, color) => {
  const { packer, boxCounter } = state.stations;
  return waiting(state, 'box', color) + (color ? 4 : 10) - count(packer.in, color) - count(packer.out, color) - count(boxCounter.in, color);
};
const boxRoom = (state, stage) => (stage.colors ?? [undefined]).reduce((sum, color) => sum + Math.max(0, boxNeed(state, color)), 0);
// 화덕에서 나온 것 하나가 갈 곳. 손님이 기다리는 쪽으로, 둘 다면 번갈아(toBox)
function destination(state, stage, item, toBox) {
  const { stations } = state;
  const color = colorOf(item);
  const counterOk = fits(stations.counter.in, item, stage.limits.counter);
  const packOk = has(state, 'packer') && stations.packer.in.length < stage.limits.pile && boxNeed(state, color) > 0;
  const stock = count(stations.counter.in, color);
  const wantCounter = counterOk && waiting(state, 'grill', color) > stock;
  const wantPack = packOk && boxNeed(state, color) > (color ? 4 : 10);
  if (wantCounter && wantPack) return { to: toBox ? 'packer' : 'counter', both: true };
  if (wantCounter) return { to: 'counter' };
  if (wantPack) return { to: 'packer' };
  // 급한 손님이 없으면 판매대를 조금 채운 다음, 여유분을 포장한다
  if (counterOk && stock < (color ? 10 : 20)) return { to: 'counter' };
  if (packOk) return { to: 'packer' };
  return counterOk ? { to: 'counter' } : null;
}

// 가장 모자란 것을 캐는 곳
export function neediest(state, stage) {
  const sources = sourcesOf(stage);
  if (sources.length === 1) return sources[0];
  const held = [state.player.carry, ...state.workers.map((w) => w.carry),
    ...Object.values(state.stations).flatMap((s) => [s.in ?? [], s.out ?? []])].flat();
  const short = ({ item }) => {
    const color = colorOf(item);
    return waiting(state, 'grill', color) + waiting(state, 'box', color) - count(held, color);
  };
  return sources.reduce((best, source) => (short(source) > short(best) ? source : best));
}

// 운반원이 맡는 길 (위에서부터 급한 순서). 컨베이어가 맡은 길은 건너뛴다
// pick: 지금 들 것의 자리, room: 받을 곳에 남은 자리
function routes(state, stage, toBox) {
  const { stations } = state;
  const places = stage.stations;
  const max = stage.limits.pile;
  const shelf = stage.limits.counter;
  const head = () => 0;
  const machine = (from, to) => ({ id: `${from}-${to}`, job: to, from: places[from].out, pile: stations[from].out, room: max - stations[to].in.length, pick: head });
  const final = lastMachine(stage).id;
  const cooked = (to, room) => ({ id: `${final}-${to}`, job: to, from: places[final].out, pile: stations[final].out, room,
    pick: () => stations[final].out.findIndex((item) => destination(state, stage, item, toBox)?.to === to) });

  const list = [];
  if (has(state, 'packer') && !has(state, 'belt4')) {
    list.push({ id: 'packer-boxCounter', job: 'boxCounter', from: places.packer.out, pile: stations.packer.out, room: shelf - stations.boxCounter.in.length,
      pick: () => stations.packer.out.findIndex((item) => fits(stations.boxCounter.in, item, shelf)) });
  }
  if (!has(state, 'belt3')) {
    list.push(cooked('counter', shelf - stations.counter.in.length));
    if (has(state, 'packer')) list.push(cooked('packer', Math.min(boxRoom(state, stage), max - stations.packer.in.length)));
  }
  // 뒤쪽 시설부터: 나온 것을 다음 시설로
  const chain = openMachines(state, stage).filter((m) => m.id !== 'packer').map((m) => m.id);
  for (let i = chain.length - 2; i >= 0; i--) if (!linked(state, stage, chain[i], chain[i + 1])) list.push(machine(chain[i], chain[i + 1]));
  // 긴 코스: 가장 많이 쌓인 곳부터 나른다
  if (stage.machines) list.sort((a, b) => Math.min(b.pile.length, b.room) - Math.min(a.pile.length, a.room));
  return list;
}

const counterJob = (job) => COUNTERS.find((c) => c.id === job);
const dropTarget = (stage, job) => (counterJob(job) ? stage.stations[job].zone : stage.stations[job].in);

function porter(state, stage, worker, dt) {
  const { stations } = state;
  const max = stage.limits.pile;
  const stats = workerStats(state, stage);
  if (worker.carry.length && !worker.loading) {
    const shelf = stage.limits.counter;
    if (!walk(worker, dropTarget(stage, worker.job), stats, dt)) return;
    const put = counterJob(worker.job)
      ? () => give(worker.carry, stations[worker.job].in, counterJob(worker.job).accepts, shelf)
      : () => give(worker.carry, stations[worker.job].in, Object.keys(machinesOf(stage).find((m) => m.id === worker.job).makes), max);
    unload(state, stage, worker, dt, put);
    return;
  }
  // 새로 떠날 때마다 판매대와 포장대 차례를 바꾼다
  const turn = worker.loading ? worker.turn : !worker.turn;
  const open = routes(state, stage, turn);
  const route = worker.loading
    ? open.find((r) => r.id === worker.loading)
    : open.find((r) => r.pile.length && r.room > 0 && r.pick() >= 0);
  if (!route) { worker.loading = null; return; }
  worker.turn = turn;
  worker.loading = route.id;
  worker.job = route.job;
  if (!walk(worker, route.from, stats, dt)) return;
  const limit = Math.min(stats.carry, route.room);
  worker.timer = repeat(worker.timer, dt, stage.times.transfer, () => worker.carry.length < limit && take(worker.carry, route.pile, limit, route.pick(), cool));
  if (worker.carry.length >= limit || !route.pile.length || route.pick() < 0) worker.loading = null;
}

function act(state, stage, worker, dt, events) {
  const places = stage.stations;
  const max = stage.limits.pile;
  if (worker.role === 'fisher') {
    // 빈손이 되면 지금 가장 모자란 곳을 고른다
    const sources = sourcesOf(stage);
    if (!worker.carry.length && (worker.source === undefined || worker.job !== 'load')) worker.source = sources.indexOf(neediest(state, stage));
    const { id, item } = sources[worker.source ?? 0];
    const first = firstMachine(stage).id;
    gatherer(state, stage, worker, dt, {
      from: places[id].zone, item, time: 'catch', count: catchCount(state), to: places[first].in,
      put: () => give(worker.carry, state.stations[first].in, ['fish'], max),
    });
  } else if (worker.role === 'lumber') {
    if (!has(state, 'wood')) return;
    gatherer(state, stage, worker, dt, {
      from: places.tree.zone, item: 'wood', time: 'chop', count: 1, to: places.oven.wood,
      put: () => { if (state.wood >= max) return false; worker.carry.pop(); state.wood += 1; return true; },
    });
  } else if (worker.role === 'cashier') {
    // 돈이 있으면 걷으러 가고, 없으면 돈 칸 옆에서 기다린다
    const { zone } = places.cash;
    walk(worker, state.cash ? zone : { x: zone.x, z: zone.z - 1.8 }, workerStats(state, stage), dt);
  } else if (worker.role === 'porter') {
    porter(state, stage, worker, dt);
  } else if (stage.tables) {
    (worker.role === 'clerk' ? waiter : cleaner)(state, stage, worker, dt, events);
  } else {
    walk(worker, places[worker.role === 'clerk2' ? 'boxCounter' : 'counter'].zone, workerStats(state, stage), dt);
  }
}

// 다른 직원이 맡지 않은 식탁
const free = (state, worker, seat) => !state.workers.some((w) => w !== worker && w.role === worker.role && w.seat === seat);
const counterOf = (want) => COUNTERS.find((c) => c.want === want).id;

// 서빙 직원: 배식대에서 집어 손님 식탁에 건넨다
function waiter(state, stage, worker, dt, events) {
  const stats = workerStats(state, stage);
  const waiting = (c) => c && c.eat === undefined && c.qty > 0;
  const has_ = (want) => worker.carry.some((item) => groupOf(item) === want);
  let guest = guestAt(state, worker.seat);
  if (!waiting(guest) || (!has_(guest.want) && !state.stations[counterOf(guest.want)].in.length)) {
    guest = state.customers.find((c) => waiting(c) && free(state, worker, c.seat) && (has_(c.want) || state.stations[counterOf(c.want)].in.length));
    worker.seat = guest?.seat ?? null;
    worker.job = 'load';
  }
  // 시킨 것과 다른 것을 들고 있으면 배식대에 돌려놓는다
  const spare = worker.carry.find((item) => !guest || groupOf(item) !== guest.want);
  if (spare) {
    const id = counterOf(groupOf(spare));
    if (walk(worker, stage.stations[id].out, stats, dt)) {
      // 배식대가 꽉 찼으면 버린다
      const [item] = worker.carry.splice(worker.carry.indexOf(spare), 1);
      if (state.stations[id].in.length < stage.limits.counter) state.stations[id].in.push(item);
    }
    return;
  }
  if (!guest) { walk(worker, stage.stations.counter.out, stats, dt); return; }
  const pile = state.stations[counterOf(guest.want)].in;
  const goal = Math.min(stats.carry, guest.qty);
  if (worker.job === 'load') {
    if (worker.carry.length >= goal || (!pile.length && worker.carry.length)) { worker.job = 'unload'; return; }
    if (!walk(worker, stage.stations[counterOf(guest.want)].out, stats, dt)) return;
    worker.timer = repeat(worker.timer, dt, stage.times.transfer, () => worker.carry.length < goal && take(worker.carry, pile, goal));
  } else {
    if (!worker.carry.length) { worker.job = 'load'; return; }
    if (!walk(worker, stage.tables[guest.seat], stats, dt)) return;
    worker.timer = repeat(worker.timer, dt, stage.times.transfer, () => guest.eat === undefined && feed(state, stage, worker.carry, guest, events));
  }
}

function cleaner(state, stage, worker, dt, events) {
  const stats = workerStats(state, stage);
  if (!state.tables[worker.seat]?.dirty) {
    const next = state.tables.findIndex((table, seat) => table.dirty && free(state, worker, seat));
    worker.seat = next < 0 ? null : next;
    worker.timer = 0;
  }
  if (worker.seat === null) { walk(worker, stage.stations.counter.out, stats, dt); return; }
  if (walk(worker, stage.tables[worker.seat], stats, dt) && wait(worker, stage.times.clean, dt)) clean(state, state.tables[worker.seat], events);
}

// 컨베이어: 시간마다 하나씩 옮긴다. 마지막 시설에서는 판매대와 포장대 양쪽으로 갈라진다
function fork(state, stage) {
  const source = state.stations[lastMachine(stage).id].out;
  for (let i = 0; i < source.length; i++) {
    const next = destination(state, stage, source[i], state.beltTurn);
    if (!next) continue;
    if (next.both) state.beltTurn = !state.beltTurn;
    state.stations[next.to].in.push(cool(source.splice(i, 1)[0]));
    return true;
  }
  return false;
}

function belts(state, stage, dt) {
  const { load, machine: speed } = boost(state);
  const interval = stage.times.belt / speed;
  const { stations } = state;
  state.beltTimer = repeat(state.beltTimer, dt, interval, () => {
    let moved = false;
    for (const [id, [from, to]] of [...Object.entries(linksOf(stage)), ['belt4', ['packer', 'boxCounter']]]) {
      if (!has(state, id)) continue;
      const source = stations[from].out;
      const target = stations[to].in;
      const max = to === 'boxCounter' ? stage.limits.counter : stage.limits.pile;
      for (let i = 0; i < load && target.length < max; i++) {
        const index = to === 'boxCounter' ? source.findIndex((item) => fits(target, item, max)) : 0;
        if (index < 0 || index >= source.length) break;
        target.push(cool(source.splice(index, 1)[0]));
        moved = true;
      }
    }
    if (has(state, 'belt3')) for (let i = 0; i < load; i++) moved = fork(state, stage) || moved;
    // 자동 수레: 모자란 원석이 저절로 씻는 곳에 온다
    if (has(state, 'autocart') && stations.cutter.in.length < 12) {
      for (let i = 0; i < load; i++) stations.cutter.in.push(neediest(state, stage).item);
      moved = true;
    }
    return moved;
  });
}

export function updateWorkers(state, stage, dt, events = []) {
  // hire는 누구를 뽑았는지, role은 지금 맡은 일 (장부에서 바꿀 수 있다)
  for (const role of ROLES) {
    if (has(state, role) && !state.workers.some((w) => w.hire === role)) {
      const { x, z } = stage.start;
      state.workers.push({ hire: role, role, x, z, dir: 0, carry: [], timer: 0, stuck: 0, job: 'load', loading: null });
    }
  }
  for (const worker of state.workers) act(state, stage, worker, dt, events);
  belts(state, stage, dt);
}
