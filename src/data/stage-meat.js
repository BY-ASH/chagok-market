// 2단계: 고기 식당. 위쪽은 주방, 아래쪽은 식탁이 있는 홀
import { STAGE as fish } from './stage-fish.js';

import { zone, machine } from './spot.js';

const theme = {
  title: '차곡식당',
  scene: 'lodge',
  unit: '판 음식',
  gatherName: '창고',
  finaleText: '산악회 손님이 왔어요!',
  how: '🍖 창고 → 손질 → 숙성 → 숯불 → 식탁에 나르고, 손님이 가면 치워요.',
  orderNames: { grill: '🍖 구이', box: '🍱 한상' },
  items: {
    fish: { shape: 'meat', body: 0xd9555a, belly: 0xfff2e6 },
    cut: { shape: 'fillet', body: 0xe0676b, belly: 0xffe1dc },
    sea: { shape: 'fillet', body: 0x9c3440, belly: 0xf3c9b4 },
    grill: { shape: 'steak', body: 0x9a5530, belly: 0xf0c98a },
    seagrill: { shape: 'steak', body: 0x6e3320, belly: 0xe9a352 },
    box: { shape: 'tray', body: 0xb07a45, belly: 0x8fd16b },
    seabox: { shape: 'tray', body: 0x5a3426, belly: 0xffd76a },
    wood: { shape: 'log', body: 0x34302f, belly: 0xff8a3a },
    bill: { shape: 'bill', body: 0x3fbf55, belly: 0xe3ffd9 },
  },
  pads: {
    gather: '창고', cutIn: '손질', seasonIn: '숙성', oven: '굽기', packIn: '상차림',
    sell: '배식대', sellBox: '한상 배식', cash: '돈', trash: '버림', chop: '숯가마',
  },
  tips: {
    start: '화면을 끌어 고기 창고로 가요',
    raw: '손질대 [손질]에 고기를 내려놓아요',
    cut: '숯불 [굽기]에 올려요',
    cooked: '손님 식탁으로 가져가요',
    cash: '쌓인 돈을 밟아서 주워요',
    takeCooked: '다 구워졌어요! [굽기] 칸에서 받아요',
    takeCut: '[손질] 칸에서 고기를 받아요',
  },
};

// [id, 이름, 가격, 설명, 먼저 사야 하는 것]. 목록 순서는 추천 순서
const shopList = [
  ['carry1', '큰 지게 20', 60, '한 번에 20개를 들어요'],
  ['fisher', '창고지기', 90, '대신 고기를 꺼내 손질대에 놓아요'],
  ['season', '숙성고', 140, '숙성 고기는 값이 비싸요'],
  ['clerk2', '치우기 직원', 180, '식탁을 대신 치워요'],
  ['table4', '식탁 4', 220, '손님이 더 들어와요'],
  ['porter', '운반원', 260, '주방과 배식대를 오가요'],
  ['shoes', '빠른 신발', 300, '걸음이 빨라져요'],
  ['clerk', '서빙 직원', 420, '배식대에서 식탁으로 날라요'],
  ['cashier', '수금원', 600, '돈 칸의 돈을 걸어가서 걷어 와요'],
  ['belt1', '컨베이어1', 320, '손질대 → 숙성고', ['season']],
  ['wood', '숯 화덕', 400, '숯을 넣으면 2배로 구워요'],
  ['speed', '날쌘 기계', 500, '모든 기계가 1.5배'],
  ['table5', '식탁 5', 600, '손님이 더 들어와요', ['table4']],
  ['carry2', '큰 지게 35', 700, '한 번에 35개를 들어요', ['carry1']],
  ['lumber', '숯장수', 800, '숯을 대신 날라요', ['wood']],
  ['packer', '상차림대', 900, '한상과 한상 배식대가 열려요'],
  ['table6', '식탁 6', 1100, '손님이 더 들어와요', ['table5']],
  ['crew', '직원 훈련', 1200, '직원이 빨라지고 더 많이 들어요', [], ['fisher', 'porter', 'lumber', 'clerk', 'clerk2']],
  ['belt2', '컨베이어2', 1300, '숙성고 → 숯불', ['season']],
  ['spear', '큰 수레', 1500, '5개씩 꺼내고 스킬 대기가 짧아져요'],
  ['carry3', '큰 지게 50', 1800, '한 번에 50개를 들어요', ['carry2']],
  ['belt3', '컨베이어3', 1900, '숯불 → 상차림대', ['packer']],
  ['belt4', '컨베이어4', 1600, '상차림대 → 한상 배식대', ['packer']],
  ['sign', '황금 간판', 4800, '17개를 사면 열려요. 산악회를 대접하면 완성!'],
];

// 배식대: 칸 하나에서 놓고 집는다
const counter = (x) => machine(x, -1.3, zone(x, 0.2, 1.1));

export const STAGE = {
  ...fish,
  id: 'meat',
  theme,
  start: { x: -0.4, z: -4, r: 0.5 },
  defaultSkill: 'dash',
  finale: { grill: 60, box: 40 },
  prices: { grill: 9, seagrill: 16, box: 20, seabox: 34 },
  times: { ...fish.times, eat: 3, clean: 1 },
  orders: [{ until: 5, min: 2, max: 5 }, { until: 11, min: 5, max: 10 }, { until: 99, min: 12, max: 30 }],
  stations: {
    fishing: { x: -8.4, z: -8, zone: zone(-5.6, -8, 1.2) },
    cutter: machine(-1, -11.2, zone(-1, -9.3, 1.2)),
    season: machine(5.2, -11.2, zone(4.6, -9.3, 1.2)),
    oven: machine(6.2, -5, zone(4.2, -4.8, 1.2), ['wood']),
    packer: machine(-0.4, -6.6, zone(-2, -5.5, 1.2)),
    tree: { x: -7.4, z: -4.7, zone: zone(-5.7, -4.7) },
    counter: counter(-3.6),
    boxCounter: counter(1.2),
    cash: { x: 6.3, z: 2.4, zone: zone(6.1, 1.2) },
    trash: { x: -6.6, z: -2.6, zone: zone(-5.9, -2.4) },
  },
  // 홀의 식탁. 처음 3개, 나머지는 산다
  tables: [zone(-4.6, 3.2, 1.1), zone(0, 3.2, 1.1), zone(4.6, 3.2, 1.1), zone(-4.6, 6, 1.1), zone(0, 6, 1.1), zone(4.6, 6, 1.1)],
  baseTables: 3,
  belts: {
    belt1: [[0, -11.2], [4.4, -11.2]],
    belt2: [[6, -11.2], [7.3, -11.2], [7.3, -5], [6.6, -5]],
    belt3: [[6.6, -5], [7.3, -5], [7.3, -7.7], [-0.4, -7.7], [-0.4, -6.9]],
    belt4: [[-0.4, -6.2], [-0.4, -1.3], [-0.2, -1.3]],
  },
  shop: shopList.map(([id, name, price, about, requires = [], any = []]) => ({ id, name, price, about, requires, any, atLeast: id === 'sign' ? 17 : 0 })),
  pads: [zone(-6, 1.1), zone(-1.2, 0.8), zone(3.6, 0.8)],
  forks: {
    at: 6, cost: 700,
    charcoal: { name: '참숯', about: '모든 음식 값 +15%' },
    turbo: { name: '센불', about: '굽기가 2배 빠름' },
  },
  skills: {
    ...fish.skills,
    volley: { name: '손 빠르게', icon: '🔪', about: '창고에서 8초간 3배로 꺼내요', factor: 3 },
  },
  jobs: [
    { role: 'fisher', name: '고기', icon: '🍖', does: '창고에서 고기를 꺼내 손질대에 넣어요' },
    { role: 'porter', name: '나르기', icon: '📦', does: '나온 것을 다음 시설과 배식대로 옮겨요' },
    { role: 'lumber', name: '숯', icon: '🔥', does: '숯가마에서 숯을 가져다 화덕에 넣어요', needs: 'wood' },
    { role: 'clerk', name: '서빙', icon: '🍽', does: '배식대 음식을 식탁으로 날라요' },
    { role: 'clerk2', name: '치우기', icon: '🧽', does: '손님이 떠난 식탁을 치워요' },
    { role: 'cashier', name: '수금', icon: '💰', does: '돈 칸의 돈을 걸어가서 걷어 와요' },
  ],
  rush: { every: 45, qty: 40 },
  levels: {
    ...fish.levels,
    catch: { ...fish.levels.catch, icon: '🍖', name: '창고 솜씨', does: '창고에서 더 빨리 꺼내요' },
    cut: { ...fish.levels.cut, name: '손질대', does: '고기를 더 빨리 손질해요' },
    season: { ...fish.levels.season, name: '숙성고', does: '더 빨리 숙성해요' },
    grill: { ...fish.levels.grill, name: '숯불', does: '더 빨리 구워요' },
    pack: { ...fish.levels.pack, icon: '🍱', name: '상차림대', does: '한상을 더 빨리 차려요' },
  },
};
