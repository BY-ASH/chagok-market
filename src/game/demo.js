// 구경하는 이전 가게: 다 갖춘 가게를 안내 화살표를 따라 혼자 돌린다
import { createState } from './state.js';
import { step } from './step.js';
import { nextHint } from './hint.js';

export function createDemo(stage) {
  const state = createState(stage, 7);
  state.owned = stage.shop.map((item) => item.id).filter((id) => id !== 'sign');
  state.pins = stage.pads.map(() => null);
  return state;
}

export function stepDemo(state, stage, dt) {
  const target = nextHint(state, stage);
  const dx = target.x - state.player.x;
  const dz = target.z - state.player.z;
  const distance = Math.hypot(dx, dz);
  const input = distance > (target.r ?? 0.4) / 2 ? { dx: dx / distance, dz: dz / distance } : { dx: 0, dz: 0 };
  return step(state, stage, input, dt);
}
