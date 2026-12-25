// 강화: 열렸는지, 지금 값과 다음 값, 살 수 있는 수
import { carryLimit, has } from './stations.js';
import { workerStats } from './workers.js';

const percent = (state, stage, id, at) => `+${at * stage.levels[id].step}%`;
const trial = (state, id, at) => ({ ...state, levels: { ...state.levels, [id]: at } });
const SHOW = {
  carry: (state, stage, id, at) => `${carryLimit(trial(state, id, at), stage)}개`,
  workCarry: (state, stage, id, at) => `${workerStats(trial(state, id, at), stage).carry}개`,
  beltLoad: (state, stage, id, at) => `${1 + at}개씩`,
};

export const levelOpen = (state, stage, id) => {
  const needs = stage.levels[id]?.needs;
  return Boolean(stage.levels[id]) && (!needs || needs.some((item) => has(state, item)));
};

export function levelInfo(state, stage, id) {
  const { costs } = stage.levels[id];
  const at = state.levels[id];
  const max = costs.length;
  const show = SHOW[id] ?? percent;
  return { at, max, now: show(state, stage, id, at), next: at < max ? show(state, stage, id, at + 1) : null, cost: costs[at] };
}

export const affordable = (state, stage) => Object.keys(stage.levels)
  .filter((id) => levelOpen(state, stage, id) && state.money >= stage.levels[id].costs[state.levels[id]]).length;
