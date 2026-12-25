// 스테이지마다 다른 시설 모양. 본 가게와 구경 가게가 함께 쓴다
import * as M from './models.js';
import * as P from './props.js';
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

export const kitFor = (stage) => KITS[stage.id] ?? plainShop(Boolean(stage.tables));
