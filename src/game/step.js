import { updateStations } from './stations.js';
import { updateSales } from './sales.js';
import { updateShop } from './shop.js';
import { updateWorkers } from './workers.js';
import { updateSkill } from './skill.js';
import { inZone, skillActive } from './stations.js';
import { boost } from './boost.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const MAX_DT = 0.1;
const WIDE = 13.5;

const CART_SPEED = 14;

// 광산 수레: 정류장에 잠깐 서 있으면 반대편으로 실려 간다
function cart(state, stage, dt) {
  if (!stage.cart) return false;
  const p = state.player;
  if (state.ride) {
    const to = stage.cart[state.ride.to];
    const dx = to.x - p.x;
    const dz = to.z - p.z;
    const far = Math.hypot(dx, dz);
    const move = Math.min(far, CART_SPEED * dt);
    if (far > 0.01) { p.x += (dx / far) * move; p.z += (dz / far) * move; p.dir = Math.atan2(dx, dz); }
    if (far - move <= 0.01) { state.ride = null; state.cartLock = true; }
    return true;
  }
  const stop = stage.cart.findIndex((zone) => inZone(p, zone));
  if (stop < 0) { state.cartLock = false; state.cartWait = 0; return false; }
  if (state.cartLock) return false;
  state.cartWait = (state.cartWait ?? 0) + dt;
  if (state.cartWait >= 0.4) { state.ride = { to: 1 - stop }; state.cartWait = 0; }
  return false;
}

function movePlayer(state, stage, { dx, dz }, dt) {
  const length = Math.hypot(dx, dz);
  if (!length) return;
  const base = state.owned.includes('shoes') ? stage.fastSpeed : stage.speed;
  const speed = base * boost(state).walk * (skillActive(state, 'dash') ? stage.skills.dash.factor : 1);
  const scale = (speed * dt) / Math.max(1, length);
  const { bounds } = stage;
  const p = state.player;
  const x = p.x + dx * scale;
  const z = p.z + dz * scale;
  if (!stage.stroll) {
    p.x = clamp(x, bounds.minX, bounds.maxX);
    p.z = clamp(z, bounds.minZ, bounds.maxZ);
  } else {
    // 마당과 문밖 길을 합친 모양 안에서만. 비스듬히 막히면 한 방향으로 미끄러진다
    const inYard = (px, pz) => px >= bounds.minX && px <= bounds.maxX && pz >= bounds.minZ && pz <= bounds.maxZ;
    const open = (px, pz) => inYard(px, pz) || stage.stroll.walk.some((r) => Math.abs(px - r.x) <= r.hw && Math.abs(pz - r.z) <= r.hd);
    const cx = clamp(x, -WIDE, WIDE);
    const cz = clamp(z, bounds.minZ, bounds.maxZ);
    if (open(cx, cz)) { p.x = cx; p.z = cz; }
    else if (open(cx, p.z)) p.x = cx;
    else if (open(p.x, cz)) p.z = cz;
    else if (inYard(p.x, p.z)) { p.x = clamp(x, bounds.minX, bounds.maxX); p.z = cz; }
  }
  p.dir = Math.atan2(dx, dz);
}

export function step(state, stage, input, dt) {
  dt = Math.min(dt, MAX_DT);
  const events = [];
  if (!cart(state, stage, dt)) movePlayer(state, stage, input, dt);
  // 얼마나 가만히 서 있었는지
  const { x, z } = state.player;
  state.still = state.last && Math.hypot(x - state.last.x, z - state.last.z) > 1e-3 ? 0 : state.still + dt;
  state.last = { x, z };
  updateSkill(state, stage, input, dt, events);
  updateWorkers(state, stage, dt, events);
  updateStations(state, stage, dt, events);
  updateSales(state, stage, dt, events);
  updateShop(state, stage, dt, events);
  state.stats.seconds += dt;
  return events;
}
