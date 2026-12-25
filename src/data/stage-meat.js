// 2단계: 고기 식당. 위쪽은 주방, 아래쪽은 식탁이 있는 홀
import { priced } from './levels.js';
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
    start: '끌거나 톡 눌러 고기 창고로 가요',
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
  ['fisher', '창고지기', 40, '대신 고기를 꺼내 손질대에 놓아요'],
  ['season', '숙성고', 70, '숙성 고기는 값이 비싸요'],
  ['clerk2', '치우기 직원', 90, '식탁을 대신 치워요'],
  ['table4', '식탁 4', 110, '손님이 더 들어와요'],
  ['porter', '운반원', 130, '주방과 배식대를 오가요'],
  ['clerk', '서빙 직원', 210, '배식대에서 식탁으로 날라요'],
  ['cashier', '수금원', 300, '돈 칸의 돈을 걸어가서 걷어 와요'],
  ['belt1', '컨베이어1', 160, '손질대 → 숙성고', ['season']],
  ['wood', '숯 화덕', 200, '숯을 넣으면 2배로 구워요'],
  ['table5', '식탁 5', 300, '손님이 더 들어와요', ['table4']],
  ['lumber', '숯장수', 400, '숯을 대신 날라요', ['wood']],
  ['packer', '상차림대', 450, '한상과 한상 배식대가 열려요'],
  ['table6', '식탁 6', 550, '손님이 더 들어와요', ['table5']],
  ['belt2', '컨베이어2', 650, '숙성고 → 숯불', ['season']],
  ['belt3', '컨베이어3', 950, '숯불 → 배식대·상차림대'],
  ['belt4', '컨베이어4', 800, '상차림대 → 한상 배식대', ['packer']],
  ['sign', '황금 간판', 2400, '12개를 사면 열려요. 산악회를 대접하면 완성!'],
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
  prices: { grill: 11, seagrill: 19, box: 24, seabox: 40 },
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
    belt3c: [[6.6, -5], [7.75, -5], [7.75, -7.7], [-3.6, -7.7], [-3.6, -1.9]],
  },
  rise: [0, 0.06],
  levels: priced([60, 350, 1200], [150, 600, 1600], [120, 500, 1400]),
  shop: shopList.map(([id, name, price, about, requires = [], any = []]) => ({ id, name, price, about, requires, any, atLeast: id === 'sign' ? 12 : 0 })),
  pads: [zone(-6.3, -0.25), zone(-6.6, 1.95), zone(6.2, -2.4)],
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
};
