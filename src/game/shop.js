import { inZone } from './stations.js';

export function available(state, stage) {
  return stage.shop
    .filter((item) => !state.owned.includes(item.id) && item.requires.every((id) => state.owned.includes(id)))
    .slice(0, 2);
}

export const remaining = (state, item) => item.price - (state.paid[item.id] ?? 0);

// 구매 칸에 서 있으면 돈이 조금씩 빨려 들어간다 (약 2초에 다 냄)
export function updateShop(state, stage, dt, events) {
  const item = available(state, stage).find((i) => inZone(state.player, i.zone));
  if (!item) { state.payTimer = 0; return; }
  state.payTimer += dt;
  if (state.payTimer < 0.1 - 1e-9 || !state.money) return;
  state.payTimer = 0;
  const amount = Math.min(state.money, remaining(state, item), Math.ceil(item.price / 20));
  state.money -= amount;
  state.paid[item.id] = (state.paid[item.id] ?? 0) + amount;
  if (remaining(state, item) > 0) return;
  delete state.paid[item.id];
  state.owned.push(item.id);
  events.push(`buy:${item.id}`);
  if (item.id === 'sign') startFinale(state, stage, events);
}

// 마지막 이벤트: 단체 손님이 맨 앞에 온다. 다 내면 완성
function startFinale(state, stage, events) {
  const big = Object.entries(stage.finale).map(([want, qty]) => ({ id: state.nextId++, want, qty, vip: true, look: 0, wait: 0, finale: true }));
  state.customers.unshift(...big);
  events.push('finale');
}
