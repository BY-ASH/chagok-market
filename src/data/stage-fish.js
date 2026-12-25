const zone = (x, z, r = 0.9) => ({ x, z, r });

// [id, 이름, 가격, x, z]
const shopList = [
  ['carry', '큰 지게', 30, -1.6, 1],
  ['fisher', '낚시꾼', 60, -3.2, -2.8],
  ['season', '양념대', 100, 2.6, -4.5],
  ['porter', '운반원', 120, -1.6, 3.4],
  ['belt1', '컨베이어1', 150, 1.2, -7],
  ['wood', '큰 화덕', 200, -3.2, 2.6],
  ['speed', '날쌘 기계', 200, -1, -3.2],
  ['lumber', '나무꾼', 250, -3.2, 4.6],
  ['packer', '포장대', 350, -0.7, -1.4],
  ['clerk', '점원', 400, 1.9, 4.3],
  ['belt2', '컨베이어2', 450, 4.2, -2.8],
  ['spear', '쌍작살', 500, -3.2, -7],
  ['belt3', '컨베이어3', 600, 0.2, 0.5],
  ['sign', '황금 간판', 1500, -1.6, 1],
];

// 처음 두 개가 함께 보이고, 그 뒤로는 두 칸 앞의 것을 사야 열린다. 간판은 전부 산 뒤
const requiresOf = (i) => {
  if (shopList[i][0] === 'sign') return shopList.slice(0, i).map(([id]) => id);
  return i < 2 ? [] : [shopList[i - 2][0]];
};

export const STAGE = {
  id: 'fish',
  bounds: { minX: -4.3, maxX: 4.3, minZ: -8, maxZ: 4.8 },
  start: { x: -0.6, z: 0.8 },
  speed: 4,
  workerSpeed: 3,
  prices: { grill: 5, seagrill: 9, box: 10, seabox: 18 },
  times: { catch: 1.0, cut: 0.8, season: 0.8, grill: 2.0, pack: 1.0, chop: 1.0, serve: 0.3, transfer: 0.2, arrive: 2, belt: 0.5 },
  limits: { pile: 10, queue: 6, worker: 3 },
  stations: {
    fishing: { x: -5, z: -5, zone: zone(-2.9, -5, 1) },
    cutter: { x: -0.2, z: -6.4, in: zone(-1, -5), out: zone(0.8, -5) },
    season: { x: 3.9, z: -4.5, in: zone(2.6, -5.4), out: zone(2.6, -3.6) },
    oven: { x: 3.4, z: -0.8, in: zone(2, 0.2), out: zone(2, -1.8), wood: zone(3.8, 1.2) },
    packer: { x: -0.7, z: -2.6, in: zone(-1.6, -1.4), out: zone(0.2, -1.4) },
    tree: { x: -4.4, z: 2.8, zone: zone(-3.2, 2.6) },
    counter: { x: 0, z: 3.4, zone: zone(0, 2.4, 1) },
    cash: { x: 2.3, z: 2.4, zone: zone(2.3, 2.4) },
    trash: { x: -3.4, z: -0.6, zone: zone(-3.4, -0.6) },
  },
  shop: shopList.map(([id, name, price, x, z], i) => ({ id, name, price, zone: zone(x, z), requires: requiresOf(i) })),
};
