const zone = (x, z, r = 1) => ({ x, z, r });

const theme = {
  items: {
    fish: { shape: 'fish', body: 0x5b93c9, belly: 0xdcecf7 },
    cut: { shape: 'fillet', body: 0xf29a92, belly: 0xffd9d2 },
    sea: { shape: 'fillet', body: 0xc9473c, belly: 0xf08a6e },
    grill: { shape: 'fish', body: 0xd9822b, belly: 0xf6c56a, seared: true },
    seagrill: { shape: 'fish', body: 0xa8381f, belly: 0xd9702f, seared: true },
    box: { shape: 'box', body: 0xd2a266, belly: 0xfff0cc },
    seabox: { shape: 'box', body: 0xa8413a, belly: 0xffd76a },
    wood: { shape: 'log', body: 0x8d5b38, belly: 0xe4bd8c },
    bill: { shape: 'bill', body: 0x3fbf55, belly: 0xe3ffd9 },
  },
  pads: {
    gather: '낚시', cutIn: '손질', cutOut: '받기', seasonIn: '양념', oven: '굽기', packIn: '포장',
    take: '받기', sell: '판매', sellBox: '도시락', cash: '돈', trash: '버림', chop: '벌목', fuel: '장작',
  },
  tips: {
    start: '화면을 끌어 낚시터로 가요',
    raw: '손질대 [손질]에 생선을 내려놓아요',
    cut: '화덕 [굽기]에 넣어요',
    cooked: '판매대로 가져가요',
    cash: '쌓인 돈을 밟아서 주워요',
    takeCooked: '다 구워졌어요! [받기]',
    takeCut: '손질 생선을 [받기]',
  },
};

// [id, 이름, 가격, x, z]
const shopList = [
  ['carry1', '큰 지게 20', 40, -2.4, 1.2],
  ['fisher', '낚시꾼', 60, -5, -5],
  ['season', '양념대', 100, 3.4, -9],
  ['porter', '운반원', 150, -2.4, -1.6],
  ['shoes', '빠른 신발', 180, 0.6, 1],
  ['belt1', '컨베이어1', 200, 1.4, -6.4],
  ['wood', '큰 화덕', 250, -5, 1.4],
  ['speed', '날쌘 기계', 300, -0.8, -6.4],
  ['carry2', '큰 지게 35', 400, -2.4, 1.2],
  ['lumber', '나무꾼', 500, -6.4, 4.6],
  ['packer', '포장대', 650, 4, 2],
  ['clerk', '점원', 800, 1.8, 1.4],
  ['crew', '인부 훈련', 1000, -2.4, -4],
  ['belt2', '컨베이어2', 1150, 1.4, -4],
  ['spear', '쌍작살', 1400, -2.8, -6.6],
  ['carry3', '큰 지게 50', 1750, -2.4, 1.2],
  ['belt3', '컨베이어3', 2000, 1.4, -1.6],
  ['clerk2', '도시락 점원', 1200, -0.6, 1.4],
  ['belt4', '컨베이어4', 1600, 1.7, 1.2],
  ['sign', '황금 간판', 4500, -0.6, -3],
];

// 처음 두 개가 함께 보이고, 그 뒤로는 두 칸 앞의 것을 사야 열린다. 간판은 전부 산 뒤
const requiresOf = (i) => {
  if (shopList[i][0] === 'sign') return shopList.slice(0, i).map(([id]) => id);
  return i < 2 ? [] : [shopList[i - 2][0]];
};

export const STAGE = {
  id: 'fish',
  theme,
  bounds: { minX: -7, maxX: 7, minZ: -11, maxZ: 7 },
  start: { x: -0.4, z: -1 },
  speed: 5,
  fastSpeed: 7,
  skill: { name: '작살 연사', icon: '🔱', duration: 8, cooldown: 40, short: 25, factor: 3 },
  // 덤: 빨리 주기(맨 앞에서 기다린 초 ≤ base + 개수*each), 연속 판매
  bonus: { fast: 0.2, base: 8, each: 0.15, comboGap: 8, comboStep: 0.05, comboMax: 5 },
  finale: { grill: 60, box: 40 },
  prices: { grill: 5, seagrill: 9, box: 10, seabox: 18 },
  // 초. 옮기기·팔기는 1개당
  times: { catch: 0.3, cut: 0.15, season: 0.15, grill: 0.25, pack: 0.2, chop: 0.3, serve: 0.05, transfer: 0.04, arrive: 1, belt: 0.12 },
  limits: { pile: 60, queue: 6, carry: [10, 20, 35, 50], worker: [10, 25], workerSpeed: [3, 4.5] },
  // 산 물건 수에 따른 주문 개수
  orders: [{ until: 5, min: 2, max: 5 }, { until: 11, min: 5, max: 12 }, { until: 99, min: 15, max: 40 }],
  stations: {
    fishing: { x: -8.4, z: -8, zone: zone(-5.6, -8, 1.2) },
    cutter: { x: -1, z: -11.2, in: zone(-2.4, -9), out: zone(0.4, -9) },
    season: { x: 5.2, z: -11.2, in: zone(3.4, -9), out: zone(5.8, -9) },
    oven: { x: 6.2, z: -4.4, in: zone(4, -6), out: zone(4, -3), wood: zone(4, -0.4) },
    packer: { x: 6.2, z: 3.6, in: zone(4, 2), out: zone(4, 4.8) },
    tree: { x: -6.8, z: 1.4, zone: zone(-5, 1.4) },
    counter: { x: -3.9, z: 6, zone: zone(-3.9, 4.2, 1.2) },
    boxCounter: { x: 1.3, z: 6, zone: zone(1.3, 4.2, 1.2) },
    cash: { x: -1.3, z: 5.4, zone: zone(-1.3, 4.1) },
    trash: { x: -6.4, z: -2.4, zone: zone(-5, -2.2) },
  },
  // 컨베이어가 지나는 길: 시설 뒤쪽으로만
  belts: {
    belt1: [[0, -11.2], [4.4, -11.2]],
    belt2: [[6, -11.2], [7.3, -11.2], [7.3, -4.4], [6.6, -4.4]],
    belt3: [[6.6, -4.4], [7.3, -4.4], [7.3, 3.6], [6.6, 3.6]],
    belt4: [[6.6, 3.6], [7.3, 3.6], [7.3, 6.7], [2.6, 6.7]],
  },
  shop: shopList.map(([id, name, price, x, z], i) => ({ id, name, price, zone: zone(x, z), requires: requiresOf(i) })),
};
