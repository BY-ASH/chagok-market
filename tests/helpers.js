import assert from 'node:assert/strict';
import { STAGE } from '../src/data/stage-fish.js';
import { createState } from '../src/game/state.js';
import { step } from '../src/game/step.js';
import { act } from '../src/game/actions.js';

export { STAGE, step };
export const newGame = () => createState(STAGE, 1);
export const withOwned = (...ids) => { const s = newGame(); s.owned.push(...ids); return s; };
export const at = (state, zone) => { state.player.x = zone.x; state.player.z = zone.z; };
export const many = (item, n) => Array(n).fill(item);
export const order = (want, qty, vip = false) => ({ id: 1, want, qty, vip, look: 0 });
// 첫 칸에 찜하고 그 위에 선다
export const goBuy = (state, id) => { state.pins = [id, null, null]; state.player.x = STAGE.pads[0].x; state.player.z = STAGE.pads[0].z; };
export function run(state, seconds, input = { dx: 0, dz: 0 }) {
  const events = [];
  for (let i = 0; i < Math.round(seconds * 10); i++) events.push(...step(state, STAGE, input, 0.1));
  return events;
}
export const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ≈ ${b}`);
// 로봇도 사람처럼 돈이 되면 장부에서 강화를 산다
export function buyLevels(state, stage) {
  for (const id of ['me', 'facility', 'staff']) act(state, stage, { type: 'level', id });
}
