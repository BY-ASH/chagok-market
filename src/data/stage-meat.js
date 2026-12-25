// 2단계: 고기 식당. 위쪽은 주방, 아래쪽은 식탁이 있는 홀
import { STAGE as fish } from './stage-fish.js';

const zone = (x, z, r = 1) => ({ x, z, r });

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
    gather: '창고', cutIn: '손질', cutOut: '받기', seasonIn: '숙성', oven: '굽기', packIn: '상차림',
    take: '받기', sell: '내놓기', sellBox: '내놓기', pick: '집기', cash: '돈', trash: '버림', chop: '숯가마', fuel: '숯 넣기',
  },
  tips: {
    start: '화면을 끌어 고기 창고로 가요',
    raw: '손질대 [손질]에 고기를 내려놓아요',
    cut: '숯불 [굽기]에 올려요',
    cooked: '손님 식탁으로 가져가요',
    cash: '쌓인 돈을 밟아서 주워요',
    takeCooked: '다 구워졌어요! [받기]',
    takeCut: '손질 고기를 [받기]',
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

const counter = (x) => ({ x, z: -1.3, zone: zone(x, -3, 1), out: zone(x, 0.4, 1) });

export const STAGE = {
  ...fish,
  id: 'meat',
  theme,
  start: { x: -0.4, z: -4 },
  defaultSkill: 'dash',
  finale: { grill: 60, box: 40 },
  prices: { grill: 7, seagrill: 12, box: 15, seabox: 26 },
  times: { ...fish.times, eat: 3, clean: 1 },
  orders: [{ until: 5, min: 2, max: 5 }, { until: 11, min: 5, max: 10 }, { until: 99, min: 12, max: 30 }],
  stations: {
    fishing: { x: -8.4, z: -8, zone: zone(-5.6, -8, 1.2) },
    cutter: { x: -1, z: -11.2, in: zone(-2.4, -9), out: zone(0.4, -9) },
    season: { x: 5.2, z: -11.2, in: zone(3.4, -9), out: zone(5.8, -9) },
    oven: { x: 6.2, z: -5, in: zone(4.2, -6.4), out: zone(4.2, -4), wood: zone(6.3, -2) },
    packer: { x: -0.4, z: -6.6, in: zone(-2, -5.6), out: zone(1.2, -5.6) },
    tree: { x: -7.4, z: -4.7, zone: zone(-5.7, -4.7) },
    counter: counter(-3.6),
    boxCounter: counter(1.2),
    cash: { x: 6.3, z: 2.4, zone: zone(6.1, 1.2) },
    trash: { x: -6.6, z: -2.6, zone: zone(-5.7, -2.5) },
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
    { role: 'fisher', name: '고기' },
    { role: 'porter', name: '나르기' },
    { role: 'lumber', name: '숯', needs: 'wood' },
    { role: 'clerk', name: '서빙' },
    { role: 'clerk2', name: '치우기' },
  ],
  rush: { every: 45, qty: 40 },
};
