// 강화: 열렸는지, 지금 값과 다음 값, 살 수 있는 수
import { carryLimit, has } from './stations.js';
import { workerStats } from './workers.js';
import { boost } from './boost.js';

const percent = (times) => `+${Math.round((times - 1) * 100)}%`;
const SHOW = {
  me: (s, stage) => `걸음 ${percent(boost(s).walk)} · 짐 ${carryLimit(s, stage)}개`,
  facility: (s) => `기계 ${percent(boost(s).machine)} · 벨트 ${boost(s).load}개씩`,
  staff: (s, stage) => `걸음 ${percent(workerStats(s, stage).speed / stage.limits.workerSpeed[0])} · 짐 ${workerStats(s, stage).carry}개`,
};

export const levelOpen = (state, stage, id) => {
  const needs = stage.levels[id]?.needs;
  return Boolean(stage.levels[id]) && (!needs || needs.some((item) => has(state, item)));
};

export function levelInfo(state, stage, id) {
  const { costs } = stage.levels[id];
  const at = state.levels[id];
  const max = costs.length;
  const show = (level) => SHOW[id]({ ...state, levels: { ...state.levels, [id]: level } }, stage);
  return { at, max, now: show(at), next: at < max ? show(at + 1) : null, cost: costs[at], perk: stage.levels[id].perks.find((p) => p.at > at) };
}

export const affordable = (state, stage) => Object.keys(stage.levels)
  .filter((id) => levelOpen(state, stage, id) && state.money >= stage.levels[id].costs[state.levels[id]]).length;
