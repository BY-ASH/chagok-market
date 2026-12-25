// 장부의 강화 카드에 보여 줄 지금 값과 다음 값
import { carryLimit } from './stations.js';

const percent = (step) => (state, stage, at) => `+${at * step}%`;
const SHOW = {
  move: percent(5),
  value: percent(6),
  carry: (state, stage, at) => `${carryLimit({ ...state, levels: { ...state.levels, carry: at } }, stage)}개`,
};

export function levelInfo(state, stage, id) {
  const { costs } = stage.levels[id];
  const at = state.levels[id];
  const max = costs.length;
  return { at, max, now: SHOW[id](state, stage, at), next: at < max ? SHOW[id](state, stage, at + 1) : null, cost: costs[at] };
}
