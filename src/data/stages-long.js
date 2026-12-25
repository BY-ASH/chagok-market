// 5~10단계: 테마와 그 가게만의 규칙. 배치와 코스는 stage-long.js
import { makeStage } from './stage-long.js';
import { STAGE as fish } from './stage-fish.js';

const s = (shape, body, belly, more) => ({ shape, body, belly, ...more });
// 특제(섞기·숙성)는 보통 것에 별을 단다
function themeOf({ title, scene = 'hill', unit, gatherName, finaleText, how, orderNames, pads, items, start, premium, night }) {
  const all = { ...items, wood: s('log', 0x8d5b38, 0xe4bd8c), bill: s('bill', 0x3fbf55, 0xe3ffd9) };
  for (const key of ['grill', 'seagrill']) all[`top${key}`] = { ...all[key], star: true };
  return {
    title, scene, night, unit, gatherName, finaleText, how, orderNames, items: all,
    pads: { ...pads, cash: '돈', trash: '버림', chop: '장작' },
    tips: {
      start,
      raw: `[${pads.prep}]에 내려놓아요`,
      cut: '다음 칸에 넣어요. 화살표를 따라가요',
      cooked: `${pads.sell}로 가져가요`,
      cash: '쌓인 돈을 밟아서 주워요',
      takeCooked: premium ?? '다 됐어요! 받아서 팔아요',
      takeCut: `[${pads.prep}]에서 받아요`,
    },
  };
}
const names = (fisher, season, wood, packer, clerk) => ({
  fisher, fisherAbout: '대신 모아 첫 시설에 넣어요',
  season, seasonAbout: '더 거치면 값이 비싸요',
  porter: '운반원', porterAbout: '시설과 판매대를 오가요',
  wood, woodAbout: '장작을 넣으면 2배 빨라요',
  lumber: '장작 일꾼', lumberAbout: '장작을 대신 날라요',
  cashier: '수금원', cashierAbout: '돈 칸의 돈을 걸어가서 걷어 와요',
  packer, packerAbout: '선물 상자와 선물 판매대가 열려요',
  clerk, clerkAbout: '대신 팔아요',
  clerk2: '선물 점원', clerk2About: '선물을 대신 팔아요',
  sign: '황금 간판',
});
const dash = fish.skills.dash;
const call = fish.skills.call;
const volley = (name, icon, about) => ({ name, icon, about, factor: 3 });
const smash = (name, icon, about) => ({ name, icon, about, factor: 1 });
const EIGHT = { grill: 7, seagrill: 12, box: 15, seabox: 26 };
const TEN = { grill: 9, seagrill: 16, box: 20, seabox: 34 };

export const JUICE = makeStage({
  id: 'juice', steps: 8, colors: ['r', 'b'], prices: EIGHT, scale: 1.0,
  theme: themeOf({
    title: '차곡주스', unit: '판 주스', gatherName: '과일나무', finaleText: '유람선 손님이 왔어요!',
    how: '🍓 따기 → 씻기 → 껍질 → 짜기 → 병 → 상자. 두 과일을 번갈아 넣으면 ★섞은 특제(값 1.6배)!',
    orderNames: { grill: '🧃 주스', box: '🎁 선물' }, start: '끌거나 톡 눌러 과일나무로 가요',
    pads: { gather: '따기', prep: '씻기', cutIn: '껍질', seasonIn: '설탕', oven: '짜기', finish: '병', packIn: '상자', sell: '주스', sellBox: '선물' },
    items: {
      fish: s('fruit', 0xffffff, 0x3fae52, { tint: 'body' }), prep: s('fruit', 0xffffff, 0xbfe6ff, { tint: 'body' }),
      cut: s('slice', 0xffffff, 0xfff3d0, { tint: 'body' }), sea: s('slice', 0xffffff, 0xfff9a8, { tint: 'body' }),
      baked: s('pail', 0xd9dee8, 0xffffff, { tint: 'belly' }), seabaked: s('pail', 0xffd76a, 0xffffff, { tint: 'belly' }),
      grill: s('bottle', 0xffffff, 0xfff8ee, { tint: 'body' }), seagrill: s('bottle', 0xffffff, 0xffd76a, { tint: 'body' }),
      box: s('box', 0xffffff, 0xfff0cc, { tint: 'body' }), seabox: s('box', 0xffffff, 0xffd76a, { tint: 'body' }),
    },
  }),
  names: names('과일 일꾼', '설탕대', '큰 압착기', '선물 포장대', '주스 점원'),
  jobNames: { fisher: ['과일 따기', '🍓'], clerk: ['주스 팔기', '🧃'] },
  skills: { smash: smash('단비', '🌧', '나무에서 누르면 그 과일로 가방이 가득'), dash, call },
  rules: { mix: true, premium: 1.6 },
});

export const CHEESE = makeStage({
  id: 'cheese', steps: 8, prices: EIGHT,
  theme: themeOf({
    title: '차곡목장', unit: '판 치즈', gatherName: '젖 짜기', finaleText: '치즈 품평회가 열렸어요!',
    how: '🐄 짜기 → 데우기 → 굳히기 → 누르기 → 자르기 → 포장. 마지막 선반에 두면 ★숙성(값 1.8배)!',
    orderNames: { grill: '🧀 치즈', box: '🎁 선물' }, start: '끌거나 톡 눌러 젖소에게 가요', premium: '★ 숙성 치즈는 더 비싸요. 받아서 팔아요',
    pads: { gather: '젖 짜기', prep: '데우기', cutIn: '굳히기', seasonIn: '허브', oven: '누르기', finish: '자르기', packIn: '포장', sell: '치즈', sellBox: '선물' },
    items: {
      fish: s('pail', 0x9fb0c4, 0xfffdf4), prep: s('pail', 0xc0784a, 0xfff6d8), cut: s('curd', 0xfff4cf, 0xffe9a8),
      sea: s('curd', 0xfff4cf, 0x6fbf5a), baked: s('wheel', 0xffd45c, 0xe8a82e), seabaked: s('wheel', 0xffd45c, 0x5fae4a),
      grill: s('cheese', 0xffc93c, 0xe8981e), seagrill: s('cheese', 0xffc93c, 0x4f9e3a),
      box: s('box', 0xe8c27a, 0xfff0cc), seabox: s('box', 0x6f9e52, 0xffd76a),
    },
  }),
  names: names('목동', '허브대', '장작 솥', '선물 포장대', '치즈 점원'),
  jobNames: { fisher: ['젖 짜기', '🐄'], clerk: ['치즈 팔기', '🧀'] },
  skills: { volley: volley('목동 휘파람', '🎶', '젖소에게서 8초간 3배'), dash, call },
  rules: { ripen: { seconds: 4 }, premium: 1.8 },
});

export const HONEY = makeStage({
  id: 'honey', steps: 8, colors: ['r', 'b', 'g'], prices: EIGHT,
  theme: themeOf({
    title: '차곡꿀집', unit: '판 꿀', gatherName: '벌통', finaleText: '꽃 축제가 열렸어요!',
    how: '🐝 벌통 → 거르기 → 졸이기 → 반죽 → 굽기 → 꿀과자. 반짝이는 꽃밭은 2배로 모여요!',
    orderNames: { grill: '🍪 꿀과자', box: '🎁 선물' }, start: '끌거나 톡 눌러 반짝이는 벌통으로 가요',
    pads: { gather: '벌통', prep: '거르기', cutIn: '졸이기', seasonIn: '견과', oven: '굽기', finish: '장식', packIn: '포장', sell: '꿀과자', sellBox: '선물' },
    items: {
      fish: s('comb', 0xf2b32e, 0xffffff, { tint: 'belly' }), prep: s('pail', 0xd9a066, 0xffffff, { tint: 'belly' }),
      cut: s('jar', 0xffffff, 0x8a5c39, { tint: 'body' }), sea: s('jar', 0xffffff, 0x5a3a22, { tint: 'body' }),
      baked: s('cookie', 0xe0a85a, 0xffffff, { tint: 'belly' }), seabaked: s('cookie', 0xb87838, 0xffffff, { tint: 'belly' }),
      grill: s('cookie', 0xf2c078, 0xffffff, { tint: 'belly', big: true }), seagrill: s('cookie', 0xc98a44, 0xffffff, { tint: 'belly', big: true }),
      box: s('box', 0xffffff, 0xfff0cc, { tint: 'body' }), seabox: s('box', 0xffffff, 0xffd76a, { tint: 'body' }),
    },
  }),
  names: names('양봉 일꾼', '견과대', '큰 화덕', '선물 포장대', '과자 점원'),
  jobNames: { fisher: ['꿀 따기', '🐝'], clerk: ['과자 팔기', '🍪'] },
  skills: { dash: { name: '꿀벌 친구', icon: '🐝', about: '8초간 벌처럼 1.8배 빨라짐', factor: 1.8 }, call, smash: smash('꿀 소나기', '🍯', '벌통에서 누르면 가방이 가득') },
  rules: { bloom: { every: 20 } },
});

export const WOODSHOP = makeStage({
  id: 'wood', steps: 8, prices: EIGHT,
  theme: themeOf({
    title: '차곡목공방', scene: 'snow', unit: '개 의자', gatherName: '숲', finaleText: '놀이터를 만들어 달래요!',
    how: '🌲 벌목 → 켜기 → 말리기 → 다듬기 → 조립 → 칠하기. 📐맞춤 주문은 많이 시키고 1.5배!',
    orderNames: { grill: '🪑 의자', box: '🎁 가구 상자' }, start: '끌거나 톡 눌러 숲으로 가요',
    pads: { gather: '벌목', prep: '켜기', cutIn: '말리기', seasonIn: '무늬', oven: '다듬기', finish: '조립', packIn: '포장', sell: '의자', sellBox: '가구' },
    items: {
      fish: s('log', 0x8d5b38, 0xe4bd8c), prep: s('plank', 0xc99a66, 0xa87848), cut: s('plank', 0xe0b984, 0xc99a66),
      sea: s('plank', 0xe0b984, 0x8a4a2a), baked: s('plank', 0xf3d9ae, 0xe0b984), seabaked: s('plank', 0xf3d9ae, 0x8a4a2a),
      grill: s('chair', 0x4f9be0, 0xe0b984), seagrill: s('chair', 0xb0452e, 0xffd76a),
      box: s('box', 0xc99a66, 0xfff0cc), seabox: s('box', 0x8a4a2a, 0xffd76a),
    },
  }),
  names: names('나무꾼', '무늬대', '큰 난로', '포장대', '가구 점원'),
  jobNames: { fisher: ['벌목', '🌲'], clerk: ['의자 팔기', '🪑'] },
  skills: { smash: smash('자석 장갑', '🧲', '숲에서 누르면 가방이 가득'), dash, call },
  rules: { custom: { rate: 0.18, qty: 1.8, value: 1.5 } },
});

export const SPA = makeStage({
  id: 'spa', steps: 10, prices: TEN,
  theme: themeOf({
    title: '차곡찻집', scene: 'snow', unit: '잔 차', gatherName: '차밭', finaleText: '달맞이 손님이 왔어요!',
    how: '🍃 따기부터 다과까지 열 칸. ♨️ 장작이 남아 있으면 온천이 따뜻해 값이 1.3배!',
    orderNames: { grill: '🍵 차', box: '🎁 다과 상자' }, start: '끌거나 톡 눌러 차밭으로 가요',
    pads: { gather: '찻잎', prep: '씻기', cutIn: '덖기', trim: '비비기', seasonIn: '꽃잎', oven: '말리기', finish: '우리기', polish: '다과', packIn: '상자', sell: '찻상', sellBox: '다과' },
    items: {
      fish: s('leaf', 0x4fae5a, 0x2f7a3a), prep: s('leaf', 0x6fd07a, 0xbfe6ff), cut: s('leaf', 0x8a9a3a, 0x5a6a22),
      trim: s('curd', 0x5a6a32, 0x3a4a1a), sea: s('curd', 0x5a6a32, 0xff9fc0), baked: s('sack', 0xd9b27a, 0x5a6a32), seabaked: s('sack', 0xd9b27a, 0xff7aa8),
      glaze: s('cup', 0xf2f6fa, 0x9ac24a), seaglaze: s('cup', 0xf2f6fa, 0xff9fc0),
      grill: s('tray', 0x8a5c39, 0x9ac24a), seagrill: s('tray', 0x6a3a5a, 0xff9fc0),
      box: s('box', 0x7fae6a, 0xfff0cc), seabox: s('box', 0xc96a8a, 0xffd76a),
    },
  }),
  names: names('찻잎 일꾼', '꽃잎대', '온천 화덕', '다과 상자대', '찻집 점원'),
  jobNames: { fisher: ['찻잎 따기', '🍃'], clerk: ['차 내기', '🍵'] },
  skills: { dash: { name: '눈썰매', icon: '🛷', about: '8초간 2배 빨라짐', factor: 2 }, call, volley: volley('바람결', '🍃', '차밭에서 8초간 3배') },
  rules: { spring: { value: 1.3, seconds: 12 } },
});

export const MARKET = makeStage({
  id: 'market', steps: 10, colors: ['r', 'b', 'g'], prices: TEN,
  theme: themeOf({
    title: '별빛야시장', scene: 'snow', night: true, unit: '개 꼬치', gatherName: '도매상', finaleText: '불꽃놀이 손님이 몰려와요!',
    how: '🏮 열 칸 꼬치 코스. 색 주문·급한 손님·단골, 그리고 1분마다 🎆 불꽃놀이(값 1.5배)!',
    orderNames: { grill: '🍢 꼬치', box: '🎁 모둠' }, start: '끌거나 톡 눌러 도매상으로 가요',
    pads: { gather: '재료', prep: '씻기', cutIn: '썰기', trim: '꽂기', seasonIn: '양념', oven: '굽기', finish: '소스', polish: '담기', packIn: '포장', sell: '꼬치', sellBox: '모둠' },
    items: {
      fish: s('sack', 0xffffff, 0x8a5c39, { tint: 'body' }), prep: s('fruit', 0xffffff, 0xbfe6ff, { tint: 'body' }),
      cut: s('slice', 0xffffff, 0xfff3d0, { tint: 'body' }), trim: s('skewer', 0xffffff, 0xd9b27a, { tint: 'body' }), sea: s('skewer', 0xffffff, 0xc0563a, { tint: 'body' }),
      baked: s('skewer', 0xffffff, 0x8a4a2a, { tint: 'body' }), seabaked: s('skewer', 0xffffff, 0x6a2a1a, { tint: 'body' }),
      glaze: s('skewer', 0xffffff, 0xffb02e, { tint: 'body' }), seaglaze: s('skewer', 0xffffff, 0xff6a2e, { tint: 'body' }),
      grill: s('tray', 0xffffff, 0xfff0cc, { tint: 'body' }), seagrill: s('tray', 0xffffff, 0xffd76a, { tint: 'body' }),
      box: s('box', 0xffffff, 0xfff0cc, { tint: 'body' }), seabox: s('box', 0xffffff, 0xffd76a, { tint: 'body' }),
    },
  }),
  names: names('장보기 일꾼', '비법 양념', '숯불 화덕', '모둠 포장대', '꼬치 점원'),
  jobNames: { fisher: ['장보기', '🛒'], clerk: ['꼬치 팔기', '🍢'] },
  skills: { smash: smash('통 큰 장보기', '🛒', '도매상에서 누르면 가방이 가득'), dash, call },
  rules: { hurry: { rate: 0.15, seconds: 25, bonus: 0.3 }, loyal: { rate: 0.2, bonus: 0.2, max: 5 }, festival: { every: 60, length: 15, value: 1.5 } },
});
