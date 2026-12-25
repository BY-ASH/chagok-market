// 장부에서 하는 일. 성공하면 true, 할 수 없으면 아무것도 바꾸지 않고 false
import { buyable } from './shop.js';
import { has } from './stations.js';

export const JOBS = [
  { role: 'fisher', name: '낚시' },
  { role: 'porter', name: '나르기' },
  { role: 'lumber', name: '장작', needs: 'wood' },
  { role: 'clerk', name: '구이 팔기' },
  { role: 'clerk2', name: '도시락 팔기', needs: 'packer' },
];

function pay(state, cost) {
  if (cost === undefined || state.money < cost) return false;
  state.money -= cost;
  return true;
}

const actions = {
  pin(state, stage, { id }) {
    const slot = state.pins.indexOf(null);
    if (slot < 0 || state.pins.includes(id) || !buyable(state, stage).some((i) => i.id === id)) return false;
    state.pins[slot] = id;
    return true;
  },
  unpin(state, stage, { id }) {
    const slot = state.pins.indexOf(id);
    if (slot < 0) return false;
    state.pins[slot] = null;
    return true;
  },
  skill(state, stage, { id }) {
    if (!stage.skills[id] || state.skill.cooldown > 0) return false;
    state.skillId = id;
    return true;
  },
  price(state, stage, { mode }) {
    if (!stage.prices_modes[mode]) return false;
    state.price = mode;
    return true;
  },
  level(state, stage, { id }) {
    if (!pay(state, stage.levels[id]?.costs[state.levels[id]])) return false;
    state.levels[id] += 1;
    return true;
  },
  fork(state, stage, { id }) {
    if (state.fork || !stage.forks[id]?.name || state.owned.length < stage.forks.at || !pay(state, stage.forks.cost)) return false;
    state.fork = id;
    return true;
  },
  hire(state, stage) {
    if (!pay(state, stage.hire[state.hired])) return false;
    state.hired += 1;
    state.workers.push({ hire: `extra${state.hired}`, role: 'porter', x: stage.start.x, z: stage.start.z, dir: 0, carry: [], timer: 0, stuck: 0, job: 'load', loading: null });
    return true;
  },
  assign(state, stage, { hire, role }) {
    const worker = state.workers.find((w) => w.hire === hire);
    const job = (stage.jobs ?? JOBS).find((j) => j.role === role);
    if (!worker || !job || (job.needs && !has(state, job.needs))) return false;
    // 일을 바꾸면 들고 있던 것은 내려놓는다
    Object.assign(worker, { role, carry: [], job: 'load', loading: null, seat: null, timer: 0, stuck: 0 });
    return true;
  },
  first(state, stage, { id }) {
    const from = state.customers.findIndex((c) => c.id === id);
    if (from < 0) return false;
    const [customer] = state.customers.splice(from, 1);
    const to = state.customers.findIndex((c) => c.want === customer.want);
    state.customers.splice(to < 0 ? state.customers.length : to, 0, customer);
    return true;
  },
  refuse(state, stage, { id }) {
    const index = state.customers.findIndex((c) => c.id === id && !c.finale);
    if (index < 0) return false;
    state.customers.splice(index, 1);
    state.combo = 0;
    state.comboLeft = 0;
    return true;
  },
};

export const act = (state, stage, action) => actions[action.type]?.(state, stage, action) ?? false;
