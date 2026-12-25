// 5~10단계 공용 틀. 8칸·10칸 코스를 같은 마당 배치에 놓는다.
// 마당: 위에 모으는 곳, 오른쪽 줄(손질→…→굽기)을 내려와 왼쪽 줄(마무리)로 건너가고, 오른쪽 아래 포장
import { STAGE as fish } from './stage-fish.js';
import { priced } from './levels.js';
import { zone, machine } from './spot.js';

const right = (z) => machine(6.2, z, zone(4.2, z, 1.2));
const left = (z) => machine(-6.2, z, zone(-4.3, z, 1.2));

// 시설이 받는 물건 → 내놓는 물건
const CHAIN = {
  8: [['prep', { fish: 'prep' }], ['cutter', { prep: 'cut' }], ['season', { cut: 'sea' }],
    ['oven', { cut: 'baked', sea: 'seabaked' }], ['finish', { baked: 'grill', seabaked: 'seagrill' }],
    ['packer', { grill: 'box', seagrill: 'seabox' }]],
  10: [['prep', { fish: 'prep' }], ['cutter', { prep: 'cut' }], ['trim', { cut: 'trim' }], ['season', { trim: 'sea' }],
    ['oven', { trim: 'baked', sea: 'seabaked' }], ['finish', { baked: 'glaze', seabaked: 'seaglaze' }],
    ['polish', { glaze: 'grill', seaglaze: 'seagrill' }], ['packer', { grill: 'box', seagrill: 'seabox' }]],
};
const TIME = { prep: 'cut', cutter: 'cut', trim: 'cut', season: 'season', oven: 'grill', finish: 'season', polish: 'season', packer: 'pack' };
const LINKS = {
  8: { belt5: ['prep', 'cutter'], belt1: ['cutter', 'season'], belt2: ['season', 'oven'], belt6: ['oven', 'finish'] },
  10: { belt5: ['prep', 'cutter'], belt7: ['cutter', 'trim'], belt1: ['trim', 'season'], belt2: ['season', 'oven'], belt6: ['oven', 'finish'], belt8: ['finish', 'polish'] },
};

function beltPaths(steps) {
  const end = steps === 10 ? -6.6 : -2.5; // 마지막 시설
  return {
    belt5: [[-6.2, -12.2], [-6.2, -17.5], [6.2, -17.5], [6.2, -14.7]],
    ...(steps === 10
      ? { belt7: [[6.2, -13.3], [6.2, -10.7]], belt1: [[6.2, -9.3], [6.2, -6.7]], belt8: [[-6.2, -3.2], [-6.2, -5.9]] }
      : { belt1: [[6.2, -13.3], [6.2, -6.7]] }),
    belt2: [[6.2, -5.3], [6.2, -2.7]],
    belt6: [[6.6, -2.8], [6.6, -4.2], [-6.2, -4.2], [-6.2, -3.2]],
    belt3: [[-6.2, end - 0.7], [-6.2, -8.5], [7.4, -8.5], [7.4, 2], [6.9, 2]],
    belt4: [[6.6, 2.7], [6.6, 6.7], [2.6, 6.7]],
    belt3c: [[-6.7, end], [-6.7, -8.2], [7.75, -8.2], [7.75, 6.7], [-2.5, 6.7]],
  };
}

// 값: [id, 기본 값, 먼저 사야 하는 것]
const PRICES = [
  ['fisher', 60], ['season', 110, ['season']], ['porter', 160], ['belt5', 200], ['belt1', 240, ['season']], ['wood', 280], ['belt7', 330],
  ['belt6', 420], ['lumber', 500, ['wood']], ['cashier', 450], ['packer', 620], ['clerk', 750], ['belt8', 850], ['belt2', 1000, ['season']],
  ['clerk2', 1100, ['packer']], ['belt4', 1400, ['packer']], ['belt3', 1700], ['sign', 3800],
];
const round = (n) => Math.round(n / 10) * 10;

export function makeStage({ id, steps, theme, colors, names, scale = 1, rise = [0.12, 0.01], prices, finale = { grill: 60, box: 40 }, skills, rules = {}, jobNames }) {
  const links = LINKS[steps];
  const words = theme.pads;
  const spots = { prep: left(-11.5), cutter: right(-14), trim: right(-10), season: right(-6), oven: machine(6.2, -2, zone(4.2, -2, 1.2), ['wood']), finish: left(-2.5), polish: left(-6.6), packer: right(2) };
  const chain = CHAIN[steps];
  const stations = Object.fromEntries(chain.map(([name]) => [name, spots[name]]));
  const source = (x) => ({ x, z: -18.8, zone: zone(x, -16, 1.2) });
  const sources = colors && colors.map((color, i) => ({ id: `src_${color}`, item: `fish-${color}` }));
  if (sources) sources.forEach(({ id: key }, i) => { stations[key] = source(-4.5 + i * 3.3); });
  Object.assign(stations, {
    fishing: sources ? stations[sources[0].id] : source(-4.5),
    tree: { x: -6.8, z: 1.4, zone: zone(-5, 1.4) },
    counter: fish.stations.counter,
    boxCounter: fish.stations.boxCounter,
    cash: fish.stations.cash,
    trash: { x: 0, z: -11.4, zone: zone(0, -10.8) },
  });

  const wordOf = (station) => words[{ cutter: 'cutIn', season: 'seasonIn', packer: 'packIn' }[station] ?? station];
  const items = chain.map(([name]) => name);
  const shop = PRICES.filter(([key]) => !key.startsWith('belt') || links[key] || key === 'belt3' || key === 'belt4').map(([key, base, requires = []]) => {
    let name = names[key];
    let about = names[`${key}About`];
    if (links[key]) { name = `벨트 ${wordOf(links[key][0])}→${wordOf(links[key][1])}`; about = '컨베이어가 대신 날라요'; }
    if (key === 'belt3') { name = '마지막 벨트'; about = `${wordOf(items.at(-2))} → ${words.sell}·${words.packIn}`; }
    if (key === 'belt4') { name = `벨트 ${words.packIn}→${words.sellBox}`; about = '컨베이어가 대신 날라요'; }
    return { id: key, name, about, price: round(base * scale), requires: key === 'season' ? [] : requires, any: [] };
  });
  const atLeast = Math.round(shop.length * 0.72);
  Object.assign(shop.find((item) => item.id === 'sign'), { atLeast, about: `${atLeast}개를 사면 열려요. 큰 주문을 내면 완성!` });
  for (const item of shop) item.atLeast ??= 0;

  const levels = (list) => list.map((n) => round(n * scale));
  const jobs = [
    { role: 'fisher', icon: jobNames.fisher[1], name: jobNames.fisher[0], does: `${theme.gatherName}에서 모아 ${words.prep}에 넣어요` },
    { role: 'porter', icon: '📦', name: '나르기', does: '나온 것을 다음 시설과 판매대로 옮겨요' },
    { role: 'lumber', icon: '🌳', name: '장작', does: `장작을 해 ${words.oven}에 넣어요`, needs: 'wood' },
    { role: 'clerk', icon: jobNames.clerk[1], name: jobNames.clerk[0], does: `${words.sell}에서 손님에게 팔아요` },
    { role: 'clerk2', icon: '🎁', name: `${words.sellBox} 팔기`, does: `${words.sellBox}에서 손님에게 팔아요`, needs: 'packer' },
    { role: 'cashier', icon: '💰', name: '수금', does: '돈 칸의 돈을 걸어가서 걷어 와요' },
  ];

  return {
    ...fish,
    id,
    kit: id,
    theme,
    bounds: { minX: -7, maxX: 7, minZ: -18.5, maxZ: 7 },
    start: { x: 0, z: -3, r: 0.5 },
    defaultSkill: Object.keys(skills)[0],
    skills,
    machines: chain.map(([name, makes]) => ({ id: name, time: TIME[name], makes, ...(['season', 'packer'].includes(name) && { needs: name }) })),
    links,
    stations,
    ...(sources && { colors, sources }),
    belts: beltPaths(steps),
    pads: [zone(0, -13.4), zone(0, -6.5), zone(0, -0.5)],
    prices,
    finale: colors ? colors.map((color) => ({ want: 'grill', color, qty: Math.ceil(finale.grill / colors.length) })) : finale,
    // 긴 코스는 모으는 수레가 더 크다
    limits: { ...fish.limits, pile: 60, worker: [15, 30], workerSpeed: [3.6, 5] },
    shop,
    rise,
    levels: priced(levels([150, 800, 2400]), levels([350, 1300, 3200]), levels([300, 1100, 2800])),
    jobs,
    rush: { every: 45, qty: 40 },
    ...rules,
  };
}
