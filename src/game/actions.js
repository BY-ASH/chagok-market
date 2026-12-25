import { levelOpen } from './upgrades.js';
// 장부에서 하는 일. 성공하면 true, 할 수 없으면 아무것도 바꾸지 않고 false
import { buyable } from './shop.js';
import { has } from './stations.js';

export const JOBS = [
  { role: 'fisher', name: '낚시', icon: '🎣', does: '낚시터에서 잡아 손질기에 넣어요' },
  { role: 'porter', name: '나르기', icon: '📦', does: '나온 것을 다음 시설과 판매대로 옮겨요' },
  { role: 'lumber', name: '장작', icon: '🌳', does: '나무터에서 장작을 해 화덕에 넣어요', needs: 'wood' },
  { role: 'clerk', name: '구이 팔기', icon: '🐟', does: '구이 판매대에서 손님에게 팔아요' },
  { role: 'clerk2', name: '도시락 팔기', icon: '🍱', does: '도시락 판매대에서 손님에게 팔아요', needs: 'packer' },
  { role: 'cashier', name: '수금', icon: '💰', does: '돈 칸의 돈을 걸어가서 걷어 와요' },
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
    if (!levelOpen(state, stage, id) || !pay(state, stage.levels[id]?.costs[state.levels[id]])) return false;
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
};

export const act = (state, stage, action) => actions[action.type]?.(state, stage, action) ?? false;
