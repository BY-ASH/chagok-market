// 스테이지마다 다른 시설 모양. 본 가게와 구경 가게가 함께 쓴다
import * as M from './models.js';
import * as P from './props.js';
import * as L from './props-long.js';
import { createPool } from './stacks.js';
import { pine } from './scenery.js';
import { sourcesOf, colorOf } from '../game/items.js';

const plainShop = (hall) => ({
  source: (stage, place) => (hall ? { group: M.storeShed() } : createPool(stage, place)),
  cutter: M.cutterTable, season: M.seasonTable, cooker: M.campfire, packer: M.packerTable,
  counter: () => M.counterTable(), box: () => M.counterTable(0x4f9be0), fuel: hall ? M.kiln : pine,
});

const KITS = {
  gem: {
    source: (stage, place, i) => ({ group: P.vein(colorOf(sourcesOf(stage)[i].item)) }),
    cutter: P.washTrough, season: P.gemCutter, cooker: P.goldMold, packer: P.giftTable,
    counter: () => P.showcase(0x6a2f55), box: () => P.showcase(0x2f4a7a), fuel: P.coalHeap,
  },
  bakery: {
    source: () => ({ group: P.wheatField() }),
    cutter: P.windmill, season: P.doughTable, cooker: P.brickOven, packer: P.cakeTable,
    counter: () => M.counterTable(0xd9822b), box: () => M.counterTable(0xe86a92), fuel: pine,
  },
};

// 긴 코스: 시설 여덟 곳까지. source는 색이 있으면 색마다 다르다
const colored = (make) => (stage, place, i) => ({ group: make(colorOf(sourcesOf(stage)[i].item)) });
const still = (make) => () => ({ group: make() });
const long = (source, parts, counterA, counterB, fuel = pine) => ({ source, ...parts, counter: () => M.counterTable(counterA), box: () => M.counterTable(counterB), fuel });
Object.assign(KITS, {
  juice: long(colored(L.fruitTree), {
    prep: P.washTrough, cutter: M.cutterTable, season: M.seasonTable, cooker: () => M.campfire(), finish: () => L.press(0xe86a92), packer: M.packerTable,
  }, 0xe86a92, 0x8a6ae0),
  cheese: long(still(L.cow), {
    prep: () => L.vat(0xaab3c0, 0xfffdf4), cutter: () => L.vat(0xb9804f, 0xfff4cf), season: M.seasonTable, cooker: () => M.campfire(), finish: M.cutterTable, packer: M.packerTable,
  }, 0xf2b32e, 0x6fae5a),
  honey: long(colored(L.hive), {
    prep: () => L.press(0xf2b32e), cutter: () => L.vat(0x8a5c39, 0xf2b32e), season: M.seasonTable, cooker: P.brickOven, finish: P.cakeTable, packer: M.packerTable,
  }, 0xf2b32e, 0xd9584c),
  wood: long(still(L.timber), {
    prep: M.cutterTable, cutter: () => L.rack(0xe0b984), season: M.seasonTable, cooker: () => M.campfire(), finish: () => L.press(0x8a5c39), packer: M.packerTable,
  }, 0x4f9be0, 0x8a5c39),
  spa: long(still(L.teaBush), {
    prep: P.washTrough, cutter: () => L.vat(0x4f4238, 0x8a9a3a), trim: () => L.press(0x6a8a3a), season: M.seasonTable, cooker: () => M.campfire(),
    finish: () => L.vat(0x8a5c39, 0x9ac24a), polish: P.cakeTable, packer: M.packerTable,
  }, 0x7fae6a, 0xc96a8a, M.kiln),
  market: long(colored(L.marketStall), {
    prep: P.washTrough, cutter: M.cutterTable, trim: () => L.rack(0xd9b27a), season: M.seasonTable, cooker: () => M.campfire(),
    finish: () => L.vat(0x39434f, 0xc0563a), polish: P.cakeTable, packer: M.packerTable,
  }, 0xd9584c, 0x3f6fb0),
});

export const kitFor = (stage) => KITS[stage.kit ?? stage.id] ?? plainShop(Boolean(stage.tables));
