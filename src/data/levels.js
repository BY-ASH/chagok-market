// 강화 세 가지. 3·6·9단계에는 특별 보너스(perk)가 있다. 효과의 크기는 game/boost.js
const ladder = (base) => [1, 2, 3.5, 5.5, 8, 12, 17, 24, 32].map((times) => Math.round(base * times));
const perks = (...list) => list.map(([name, text], i) => ({ at: (i + 1) * 3, name, text }));

export const LEVELS = {
  me: {
    icon: '🏃', name: '캐릭터', does: '내가 빨리 걷고 많이 들어요', costs: ladder(90),
    perks: perks(['큰손', '짐 +10개'], ['바람발', '걸음 +20% 더'], ['달인', '모으기 2배']),
  },
  facility: {
    icon: '⚙', name: '시설', does: '기계와 컨베이어가 빨라져요', costs: ladder(135),
    perks: perks(['쌍벨트', '컨베이어가 2개씩'], ['명품', '음식 값 +15%'], ['폭주 벨트', '컨베이어가 3개씩']),
  },
  staff: {
    icon: '🧑', name: '일꾼', does: '일꾼이 빨리 다니고 많이 들어요', costs: ladder(120),
    needs: ['fisher', 'porter', 'lumber', 'clerk', 'clerk2', 'cashier'],
    perks: perks(['손발척척', '일꾼 짐 +10개'], ['번개 일꾼', '일꾼 걸음 +20% 더'], ['인기 가게', '손님 20% 더 자주']),
  },
};
