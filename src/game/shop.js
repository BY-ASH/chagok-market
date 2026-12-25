import { has, inZone, counterOpen } from './stations.js';

const open = (state, item) => !state.owned.includes(item.id)
  && item.requires.every((id) => has(state, id))
  && (!item.any.length || item.any.some((id) => has(state, id)))
  && state.owned.length >= item.atLeast;

// 지금 살 수 있는 것 전부 (추천 순서)
export const buyable = (state, stage) => stage.shop.filter((item) => open(state, item));

// 찜한 것: 마당의 돈 내는 칸에 놓인다
export const available = (state, stage) => state.pins.flatMap((id, slot) => {
  const item = stage.shop.find((i) => i.id === id);
  return item && !state.owned.includes(id) ? [{ ...item, zone: stage.pads[slot] }] : [];
});

// 하나 살 때마다 다음 것들이 비싸진다 (뒤로 갈수록 쉬워지지 않게)
// rise: [개수에 비례, 개수의 제곱에 비례]. 스테이지마다 수입이 느는 속도가 달라 따로 정한다
export const cost = (state, item) => {
  const [step, curve] = state.rise;
  const n = state.owned.length;
  return Math.round((item.price * (1 + n * step + n * n * curve)) / 10) * 10;
};
export const remaining = (state, item) => cost(state, item) - (state.paid[item.id] ?? 0);

// 빈 칸 하나를 추천으로 채운다
export function fillPin(state, stage, slot) {
  const next = buyable(state, stage).find((item) => !state.pins.includes(item.id));
  state.pins[slot] = next?.id ?? null;
}

// 돈 내는 칸에 서 있으면 돈이 조금씩 빨려 들어간다 (약 2초에 다 냄)
export function updateShop(state, stage, dt, events) {
  // 방금 산 칸에 새 물건이 올라와도, 한 번 벗어나기 전에는 돈이 나가지 않는다
  if (state.payLock !== null && !inZone(state.player, stage.pads[state.payLock])) state.payLock = null;
  const item = available(state, stage).find((i) => inZone(state.player, i.zone));
  // 지나가기만 해서는 돈이 안 나간다. 0.5초 멈춰 서야 한다
  if (!item || state.pins.indexOf(item.id) === state.payLock || state.still < 0.5 - 1e-9) { state.payTimer = 0; return; }
  state.payTimer += dt;
  if (state.payTimer < 0.1 - 1e-9 || !state.money) return;
  state.payTimer = 0;
  const amount = Math.min(state.money, remaining(state, item), Math.ceil(cost(state, item) / 20));
  state.money -= amount;
  state.paid[item.id] = (state.paid[item.id] ?? 0) + amount;
  if (remaining(state, item) > 0) return;
  delete state.paid[item.id];
  state.owned.push(item.id);
  events.push(`buy:${item.id}`);
  const slot = state.pins.indexOf(item.id);
  state.payLock = slot;
  fillPin(state, stage, slot);
  if (item.id === 'sign') startFinale(state, events);
  // 간판이 열리면 빈 칸에 올려 준다
  else if (!state.pins.some(Boolean)) fillPin(state, stage, 0);

  // 마지막 이벤트: 열려 있는 판매대마다 단체 손님이 맨 앞에 온다. 다 내면 완성
  function startFinale() {
    if (stage.tables) {
      // 산악회: 두 무리씩 나눠, 식탁이 나는 대로 들어온다
      state.pending = Object.entries(stage.finale).filter(([want]) => counterOpen(state, want))
        .flatMap(([want, qty]) => [Math.ceil(qty / 2), Math.floor(qty / 2)].map((half) => ({ id: state.nextId++, want, qty: half, vip: true, look: 0, wait: 0, finale: true })));
      state.customers = state.customers.filter((c) => c.eat !== undefined);
      events.push('finale');
      return;
    }
    const list = Array.isArray(stage.finale) ? stage.finale : Object.entries(stage.finale).map(([want, qty]) => ({ want, qty }));
    const big = list.filter(({ want }) => counterOpen(state, want))
      .map((entry) => ({ id: state.nextId++, ...entry, vip: true, look: 0, wait: 0, finale: true }));
    state.customers.unshift(...big);
    events.push('finale');
  }
}
