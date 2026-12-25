// 스테이지 목록. data가 있는 것만 플레이할 수 있다
import { STAGE as fish } from './stage-fish.js';
import { STAGE as meat } from './stage-meat.js';
import { STAGE as gem } from './stage-gem.js';
import { STAGE as bakery } from './stage-bakery.js';
import { JUICE, CHEESE, HONEY, WOODSHOP, SPA, MARKET } from './stages-long.js';
import { strollTo } from './stroll.js';

const list = [
  ['fish', '생선 가게', '🐟', fish],
  ['meat', '고기 식당', '🍖', meat],
  ['gem', '보석 공방', '💎', gem],
  ['bakery', '빵집', '🍞', bakery],
  ['juice', '과일 주스', '🍊', JUICE],
  ['cheese', '치즈 목장', '🧀', CHEESE],
  ['honey', '꿀 상점', '🍯', HONEY],
  ['wood', '목공방', '🔨', WOODSHOP],
  ['spa', '온천 찻집', '🍵', SPA],
  ['market', '별빛 야시장', '🌟', MARKET],
];

export const STAGES = list.map(([id, name, icon, data], i) => {
  // 두 번째 가게부터는 옆문으로 바로 앞 가게를 구경할 수 있다
  const before = list[i - 1];
  const previous = before?.[3];
  return { id, number: i + 1, name, icon, data: data ? (previous ? { ...data, stroll: strollTo(previous, `${i}단계 ${before[1]}`) } : data) : null };
});
export const stageById = (id) => STAGES.find((stage) => stage.id === id);
