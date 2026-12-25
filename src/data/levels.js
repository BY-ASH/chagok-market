// 강화 세 가지, 각각 3단계. 한 번 올릴 때마다 눈에 띄게 달라진다. 효과의 크기는 game/boost.js
const steps = (...list) => list.map(([name, text], i) => ({ at: i + 1, name, text }));

export const LEVELS = {
  me: {
    icon: '🏃', name: '캐릭터', does: '내가 더 많이 들고 빨라져요', costs: [120, 700, 2400],
    perks: steps(['큰 지게', '짐 20개, 걸음 +15%'], ['바람발', '짐 35개, 걸음 +30%'], ['달인', '짐 50개, 5개씩 모으기']),
  },
  facility: {
    icon: '⚙', name: '시설', does: '기계와 컨베이어가 빨라져요', costs: [300, 1200, 3200],
    perks: steps(['날쌘 기계', '기계 1.5배'], ['쌍벨트', '컨베이어 2개씩'], ['명품', '음식 값 +15%']),
  },
  staff: {
    icon: '🧑', name: '일꾼', does: '일꾼이 빨라지고 더 들어요', costs: [250, 1000, 2800],
    needs: ['fisher', 'porter', 'lumber', 'clerk', 'clerk2', 'cashier'],
    perks: steps(['훈련', '일꾼 짐 25개, 걸음 +50%'], ['베테랑', '일꾼 짐 40개'], ['인기 가게', '손님 20% 더 자주']),
  },
};

// 값은 스테이지마다 다르다
export const priced = (me, facility, staff) => ({
  me: { ...LEVELS.me, costs: me }, facility: { ...LEVELS.facility, costs: facility }, staff: { ...LEVELS.staff, costs: staff },
});
