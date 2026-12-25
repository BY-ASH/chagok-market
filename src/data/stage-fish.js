const zone = (x, z, r = 1) => ({ x, z, r });

// [id, 이름, 가격, x, z]
const shopList = [
  ['carry1', '큰 지게 20', 80, -2.4, 1.2],
  ['fisher', '낚시꾼', 120, -5, -5],
  ['season', '양념대', 200, 3.4, -9],
  ['porter', '운반원', 300, -2.4, -1.6],
  ['shoes', '빠른 신발', 350, 0.6, 1],
  ['belt1', '컨베이어1', 400, 1.4, -6.4],
  ['wood', '큰 화덕', 500, -5, 1.4],
  ['speed', '날쌘 기계', 600, -0.8, -6.4],
  ['carry2', '큰 지게 35', 800, -2.4, 1.2],
  ['lumber', '나무꾼', 1000, -5.2, 4.7],
  ['packer', '포장대', 1300, 4, 2],
  ['clerk', '점원', 1600, 1.8, 1.4],
  ['crew', '인부 훈련', 2000, -2.4, -4],
  ['belt2', '컨베이어2', 2300, 1.4, -4],
  ['spear', '쌍작살', 2800, -2.8, -6.6],
  ['carry3', '큰 지게 50', 3500, -2.4, 1.2],
  ['belt3', '컨베이어3', 4000, 1.4, -1.6],
  ['sign', '황금 간판', 18000, -0.6, -3],
];

// 처음 두 개가 함께 보이고, 그 뒤로는 두 칸 앞의 것을 사야 열린다. 간판은 전부 산 뒤
const requiresOf = (i) => {
  if (shopList[i][0] === 'sign') return shopList.slice(0, i).map(([id]) => id);
  return i < 2 ? [] : [shopList[i - 2][0]];
};

export const STAGE = {
  id: 'fish',
  bounds: { minX: -7, maxX: 7, minZ: -11, maxZ: 7 },
  start: { x: -0.4, z: -1 },
  speed: 5,
  fastSpeed: 7,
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
    counter: { x: 0, z: 6, zone: zone(0, 4.2, 1.2) },
    cash: { x: -3, z: 5.4, zone: zone(-2.9, 4.1) },
    trash: { x: -6.4, z: -2.4, zone: zone(-5, -2.2) },
  },
  // 컨베이어가 지나는 길: 시설 뒤쪽으로만
  belts: {
    belt1: [[0, -11.2], [4.4, -11.2]],
    belt2: [[6, -11.2], [7.3, -11.2], [7.3, -4.4], [6.6, -4.4]],
    belt3: [[6.6, -4.4], [7.3, -4.4], [7.3, 3.6], [6.6, 3.6]],
  },
  shop: shopList.map(([id, name, price, x, z], i) => ({ id, name, price, zone: zone(x, z), requires: requiresOf(i) })),
};
