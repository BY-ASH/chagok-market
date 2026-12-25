import { updateStations } from './stations.js';
import { updateSales } from './sales.js';
import { updateShop } from './shop.js';
import { updateWorkers } from './workers.js';
import { updateSkill } from './skill.js';
import { skillActive } from './stations.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const MAX_DT = 0.1;

function movePlayer(state, stage, { dx, dz }, dt) {
  const length = Math.hypot(dx, dz);
  if (!length) return;
  const base = state.owned.includes('shoes') ? stage.fastSpeed : stage.speed;
  const speed = base * (1 + state.levels.move * 0.05) * (skillActive(state, 'dash') ? stage.skills.dash.factor : 1);
  const scale = (speed * dt) / Math.max(1, length);
  const { bounds } = stage;
  const p = state.player;
  p.x = clamp(p.x + dx * scale, bounds.minX, bounds.maxX);
  p.z = clamp(p.z + dz * scale, bounds.minZ, bounds.maxZ);
  p.dir = Math.atan2(dx, dz);
}

export function step(state, stage, input, dt) {
  dt = Math.min(dt, MAX_DT);
  const events = [];
  movePlayer(state, stage, input, dt);
  updateSkill(state, stage, input, dt, events);
  updateWorkers(state, stage, dt, events);
  updateStations(state, stage, dt, events);
  updateSales(state, stage, dt, events);
  updateShop(state, stage, dt, events);
  state.stats.seconds += dt;
  return events;
}
