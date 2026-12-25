import { zone, machine } from './spot.js';

// 강화 값: 처음은 싸서 자주 올리고, 갈수록 비싸진다
const ladder = (base, steps) => [1, 2, 3.5, 5.5, 8, 12, 17, 24].slice(0, steps).map((times) => Math.round(base * times));
const BELT_IDS = ['belt1', 'belt2', 'belt3', 'belt4'];
const WORKER_IDS = ['fisher', 'porter', 'lumber', 'clerk', 'clerk2', 'cashier'];

const theme = {
  title: '차곡상회',
  scene: 'snow',
  unit: '판 생선',
  gatherName: '낚시터',
  finaleText: '단체 손님이 왔어요!',
  how: '🐟 낚고 → 손질 → 굽기 → 판매대. 두 가지를 한 번에 들 수 있어요.',
  orderNames: { grill: '🐟 구이', box: '🎁 도시락' },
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
    gather: '낚시', cutIn: '손질', seasonIn: '양념', oven: '굽기', packIn: '포장',
    sell: '판매', sellBox: '도시락', cash: '돈', trash: '버림', chop: '벌목',
  },
  tips: {
    start: '화면을 끌어 낚시터로 가요',
    raw: '손질대 [손질]에 생선을 내려놓아요',
    cut: '화덕 [굽기]에 넣어요',
    cooked: '판매대로 가져가요',
    cash: '쌓인 돈을 밟아서 주워요',
    takeCooked: '다 구워졌어요! [굽기] 칸에서 받아요',
    takeCut: '[손질] 칸에서 생선을 받아요',
  },
};

// [id, 이름, 가격, 설명, 먼저 사야 하는 것]. 목록 순서는 추천 순서
const shopList = [
  ['carry1', '큰 지게 20', 40, '한 번에 20개를 들어요'],
  ['fisher', '낚시꾼', 60, '대신 낚아 손질대에 놓아요'],
  ['season', '양념대', 100, '양념 생선은 값이 비싸요'],
  ['porter', '운반원', 150, '시설과 판매대를 오가요'],
  ['shoes', '빠른 신발', 180, '걸음이 빨라져요'],
  ['belt1', '컨베이어1', 200, '손질대 → 양념대', ['season']],
  ['wood', '큰 화덕', 250, '장작을 넣으면 2배로 구워요'],
  ['speed', '날쌘 기계', 300, '모든 기계가 1.5배'],
  ['carry2', '큰 지게 35', 400, '한 번에 35개를 들어요', ['carry1']],
  ['lumber', '나무꾼', 500, '장작을 대신 날라요', ['wood']],
  ['packer', '포장대', 650, '도시락과 도시락 판매대가 열려요'],
  ['clerk', '점원', 800, '구이를 대신 팔아요'],
  ['cashier', '수금원', 450, '돈 칸의 돈을 걸어가서 걷어 와요'],
  ['crew', '인부 훈련', 1000, '일꾼이 빨라지고 더 많이 들어요', [], ['fisher', 'porter', 'lumber', 'clerk', 'clerk2']],
  ['belt2', '컨베이어2', 1150, '양념대 → 화덕', ['season']],
  ['spear', '쌍작살', 1400, '5마리씩 낚고 스킬 대기가 짧아져요'],
  ['carry3', '큰 지게 50', 1750, '한 번에 50개를 들어요', ['carry2']],
  ['belt3', '컨베이어3', 2000, '화덕 → 포장대', ['packer']],
  ['clerk2', '도시락 점원', 1200, '도시락을 대신 팔아요', ['packer']],
  ['belt4', '컨베이어4', 1600, '포장대 → 도시락 판매대', ['packer']],
  ['sign', '황금 간판', 4500, '14개를 사면 열려요. 단체 주문을 내면 완성!'],
];

export const STAGE = {
  id: 'fish',
  theme,
  bounds: { minX: -7, maxX: 7, minZ: -11, maxZ: 7 },
  start: { x: -0.4, z: -1, r: 0.5 },
  speed: 5,
  fastSpeed: 7,
  skill: { duration: 8, cooldown: 40, short: 25 },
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
    cutter: machine(-1, -11.2, zone(-1, -9.3, 1.2)),
    season: machine(5.2, -11.2, zone(4.6, -9.3, 1.2)),
    oven: machine(6.2, -4.4, zone(4.2, -4.4, 1.2), ['wood']),
    packer: machine(6.2, 3.6, zone(4.2, 3.4, 1.2)),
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
  shop: shopList.map(([id, name, price, about, requires = [], any = []]) => ({ id, name, price, about, requires, any, atLeast: id === 'sign' ? 14 : 0 })),
  // 찜한 물건의 돈을 내는 칸
  pads: [zone(-2.8, 0.8), zone(-0.4, 0.9), zone(2, 0.8)],
  // 반복 강화: 값은 단계마다 오른다
  // group: 장부에서 묶어 보여 주는 갈래. step: 한 단계에 오르는 %. needs: 이 중 하나를 사야 열린다
  levels: {
    move: { group: '나', icon: '👟', name: '걸음 빠르기', does: '내가 더 빨리 걸어요', step: 5, costs: ladder(60, 8) },
    carry: { group: '나', icon: '🎒', name: '짐 주머니', does: '내가 한 번에 더 많이 들어요', costs: ladder(50, 8) },
    catch: { group: '시설', icon: '🎣', name: '낚시 솜씨', does: '낚시터에서 더 빨리 잡아요', step: 15, costs: ladder(40, 8) },
    cut: { group: '시설', icon: '🔪', name: '손질기', does: '생선을 더 빨리 손질해요', step: 15, costs: ladder(40, 8) },
    season: { group: '시설', icon: '🧂', name: '양념대', does: '양념을 더 빨리 해요', step: 15, costs: ladder(80, 8), needs: ['season'] },
    grill: { group: '시설', icon: '🔥', name: '화덕', does: '더 빨리 구워요', step: 12, costs: ladder(60, 8) },
    pack: { group: '시설', icon: '🎁', name: '포장대', does: '도시락을 더 빨리 싸요', step: 15, costs: ladder(150, 8), needs: ['packer'] },
    beltSpeed: { group: '컨베이어', icon: '⏩', name: '컨베이어 속도', does: '벨트가 더 빨리 흘러요', step: 25, costs: ladder(100, 8), needs: BELT_IDS },
    beltLoad: { group: '컨베이어', icon: '📦', name: '컨베이어 양', does: '한 번에 더 많이 실어요', costs: ladder(200, 6), needs: BELT_IDS },
    workSpeed: { group: '일꾼', icon: '🏃', name: '일꾼 걸음', does: '일꾼이 더 빨리 다녀요', step: 8, costs: ladder(80, 8), needs: WORKER_IDS },
    workCarry: { group: '일꾼', icon: '🧺', name: '일꾼 짐', does: '일꾼이 한 번에 더 많이 들어요', costs: ladder(100, 8), needs: WORKER_IDS },
    value: { group: '가게', icon: '💰', name: '음식 값', does: '파는 음식 값이 올라요', step: 6, costs: ladder(120, 8) },
    arrive: { group: '가게', icon: '📣', name: '가게 홍보', does: '손님이 더 자주 와요', step: 8, costs: ladder(100, 6) },
  },
  forks: {
    at: 6, cost: 500,
    charcoal: { name: '참숯 화덕', about: '모든 음식 값 +15%' },
    turbo: { name: '센불 화덕', about: '굽기가 2배 빠름' },
  },
  hire: [300, 600, 1200, 2400],
  prices_modes: {
    low: { name: '싸게', about: '손님이 자주, 많이 주문 · 값 -15%', value: 0.85, arrive: 0.6, qty: 1.3 },
    normal: { name: '보통', about: '기본', value: 1, arrive: 1, qty: 1 },
    high: { name: '비싸게', about: '손님이 드물게 · 값 +25%', value: 1.25, arrive: 2, qty: 0.8 },
  },
  skills: {
    volley: { name: '작살 연사', icon: '🔱', about: '낚시터에서 8초간 낚시 3배', factor: 3 },
    dash: { name: '와다다 달리기', icon: '💨', about: '8초간 1.6배 빨라짐', factor: 1.6 },
    call: { name: '손님 부르기', icon: '📣', about: '8초간 손님이 몰리고 값 1.5배', factor: 1.5 },
  },
  rush: { every: 45, qty: 50 },
};
