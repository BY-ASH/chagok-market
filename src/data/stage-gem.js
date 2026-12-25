// 3단계: 보석 공방. 갈래 진 동굴에서 세 가지 색 원석을 캐 반지로 만든다
import { STAGE as fish } from './stage-fish.js';
import { zone, machine } from './spot.js';

const theme = {
  title: '차곡공방',
  scene: 'cave',
  unit: '판 보석',
  gatherName: '광맥',
  finaleText: '왕관 주문이 들어왔어요!',
  how: '💎 광맥에서 캐고 → 씻기 → 깎기 → 금틀. 손님이 시킨 색을 맞춰요. 수레 정류장에 서면 빠르게 가요.',
  orderNames: { grill: '💍 반지', box: '🎁 선물' },
  items: {
    fish: { shape: 'ore', body: 0x8d8a94, belly: 0xbdb8c4, tint: 'belly' },
    cut: { shape: 'rough', body: 0xd8d4e0, belly: 0xffffff, tint: 'body' },
    sea: { shape: 'gem', body: 0xd8d4e0, belly: 0xffffff, tint: 'body' },
    grill: { shape: 'ring', body: 0xf2c14e, belly: 0xffffff, tint: 'belly' },
    seagrill: { shape: 'ring', body: 0xffd76a, belly: 0xffffff, tint: 'belly', big: true },
    box: { shape: 'box', body: 0xfff0cc, belly: 0xd8d4e0, tint: 'belly' },
    seabox: { shape: 'box', body: 0x4a3f6b, belly: 0xffd76a, tint: 'belly' },
    wood: { shape: 'log', body: 0x34302f, belly: 0xff8a3a },
    bill: { shape: 'bill', body: 0x3fbf55, belly: 0xe3ffd9 },
  },
  pads: {
    gather: '광맥', cutIn: '씻기', seasonIn: '깎기', oven: '금틀', packIn: '선물 포장',
    sell: '진열대', sellBox: '선물대', cash: '돈', trash: '버림', chop: '석탄', cart: '수레',
  },
  tips: {
    start: '화면을 끌어 광맥으로 가요. 수레를 타면 빨라요',
    raw: '씻는 곳 [씻기]에 원석을 넣어요',
    cut: '[금틀]에 넣어 반지를 만들어요',
    cooked: '손님이 시킨 색을 진열대에 올려요',
    cash: '쌓인 돈을 밟아서 주워요',
    takeCooked: '반지가 됐어요! [금틀] 칸에서 받아요',
    takeCut: '[씻기] 칸에서 원석을 받아요',
  },
};

const shopList = [
  ['carry1', '큰 자루 20', 50, '한 번에 20개를 들어요'],
  ['fisher', '광부', 80, '모자란 색을 대신 캐요'],
  ['season', '깎기대', 120, '깎은 보석은 값이 1.6배'],
  ['porter', '운반원', 180, '시설과 진열대를 오가요'],
  ['belt1', '컨베이어1', 250, '씻기 → 깎기', ['season']],
  ['wood', '석탄 화로', 300, '석탄을 넣으면 금틀이 2배'],
  ['speed', '날쌘 기계', 380, '모든 기계가 1.5배'],
  ['carry2', '큰 자루 35', 500, '한 번에 35개를 들어요', ['carry1']],
  ['lumber', '석탄 일꾼', 600, '석탄을 대신 날라요', ['wood']],
  ['cashier', '수금원', 700, '돈 칸의 돈을 걸어가서 걷어 와요'],
  ['packer', '선물 포장대', 750, '선물 상자와 선물대가 열려요'],
  ['clerk', '점원', 850, '반지를 대신 팔아요'],
  ['belt2', '컨베이어2', 1200, '깎기 → 금틀', ['season']],
  ['clerk2', '선물 점원', 1300, '선물을 대신 팔아요', ['packer']],
  ['spear', '다이아 곡괭이', 1500, '5개씩 캐고 스킬 대기가 짧아져요'],
  ['belt4', '컨베이어4', 1700, '포장대 → 선물대', ['packer']],
  ['carry3', '큰 자루 50', 1800, '한 번에 50개를 들어요', ['carry2']],
  ['autocart', '자동 수레', 2000, '원석이 저절로 씻기로 와요'],
  ['belt3', '컨베이어3', 2100, '금틀 → 진열대·선물 포장'],
  ['sign', '황금 간판', 4800, '15개를 사면 열려요. 왕관을 만들면 완성!'],
];

// 광맥: 굴 안쪽. 바위는 뒤에, 캐는 칸은 앞에
const vein = (x) => ({ x, z: -15, zone: zone(x, -13.3, 1.3) });

export const STAGE = {
  ...fish,
  id: 'gem',
  theme,
  bounds: { minX: -7, maxX: 7, minZ: -15, maxZ: 7 },
  start: { x: -0.4, z: -3, r: 0.5 },
  defaultSkill: 'smash',
  colors: ['r', 'b', 'g'],
  sources: [{ id: 'fishing', item: 'fish-r' }, { id: 'vein2', item: 'fish-b' }, { id: 'vein3', item: 'fish-g' }],
  // 수레 정류장 두 곳. 서면 반대편으로 실려 간다
  cart: [zone(-6, -4.6, 0.9), zone(-6, -11.6, 0.9)],
  hurry: { rate: 0.25, seconds: 20, bonus: 0.3 },
  finale: ['r', 'b', 'g'].map((color) => ({ want: 'grill', color, qty: 30 })),
  prices: { grill: 9, seagrill: 15, box: 20, seabox: 34 },
  orders: [{ until: 5, min: 2, max: 4 }, { until: 11, min: 4, max: 10 }, { until: 99, min: 8, max: 20 }],
  stations: {
    fishing: vein(-4.6),
    vein2: vein(0),
    vein3: vein(4.6),
    cutter: machine(-2.6, -9.6, zone(-2.6, -7.7, 1.2)),
    season: machine(2.6, -9.6, zone(2.6, -7.7, 1.2)),
    oven: machine(6.2, -5, zone(4.2, -4.8, 1.2), ['wood']),
    packer: machine(6.2, 1.2, zone(4.2, 1.2, 1.2)),
    tree: { x: -7, z: 2.4, zone: zone(-5.4, 2.4) },
    counter: { x: -3.9, z: 6, zone: zone(-3.9, 4.2, 1.2) },
    boxCounter: { x: 1.3, z: 6, zone: zone(1.3, 4.2, 1.2) },
    cash: { x: -1.3, z: 5.4, zone: zone(-1.3, 4.1) },
    trash: { x: -6.8, z: -1, zone: zone(-5.5, -1) },
  },
  belts: {
    belt1: [[-1.4, -9.6], [1.4, -9.6]],
    belt2: [[3.8, -9.6], [7.3, -9.6], [7.3, -5], [6.6, -5]],
    belt3: [[6.6, -5], [7.3, -5], [7.3, 1.2], [6.6, 1.2]],
    belt4: [[6.6, 1.2], [7.3, 1.2], [7.3, 6.7], [2.6, 6.7]],
    belt3c: [[6.6, -5], [7.75, -5], [7.75, 6.7], [-2.5, 6.7]],
  },
  shop: shopList.map(([id, name, price, about, requires = [], any = []]) => ({ id, name, price, about, requires, any, atLeast: id === 'sign' ? 15 : 0 })),
  pads: [zone(5.8, -3), zone(5.8, -0.6), zone(5.8, 3)],
  forks: {
    at: 6, cost: 700,
    charcoal: { name: '황금 틀', about: '모든 보석 값 +15%' },
    turbo: { name: '센불 틀', about: '금틀이 2배 빠름' },
  },
  skills: {
    ...fish.skills,
    smash: { name: '곡괭이 쾅', icon: '⛏', about: '광맥에서 누르면 가방이 그 색으로 가득', factor: 1 },
  },
  jobs: [
    { role: 'fisher', name: '캐기', icon: '⛏', does: '모자란 색을 캐서 씻는 곳에 넣어요' },
    { role: 'porter', name: '나르기', icon: '📦', does: '나온 것을 다음 시설과 진열대로 옮겨요' },
    { role: 'lumber', name: '석탄', icon: '🔥', does: '석탄 더미에서 가져다 화로에 넣어요', needs: 'wood' },
    { role: 'clerk', name: '반지 팔기', icon: '💍', does: '진열대에서 손님에게 팔아요' },
    { role: 'clerk2', name: '선물 팔기', icon: '🎁', does: '선물대에서 손님에게 팔아요', needs: 'packer' },
    { role: 'cashier', name: '수금', icon: '💰', does: '돈 칸의 돈을 걸어가서 걷어 와요' },
  ],
  rush: { every: 45, qty: 30 },
};
delete STAGE.skills.volley;
