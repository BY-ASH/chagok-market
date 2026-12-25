export function createState(stage, seed = 1) {
  const state = {
    money: 0,
    cash: 0,
    player: { x: stage.start.x, z: stage.start.z, dir: 0, carry: [], timer: 0, visit: null, dropping: false },
    stations: {
      fishing: { timer: 0 },
      cutter: { in: [], out: [], timer: 0 },
      season: { in: [], out: [], timer: 0 },
      oven: { in: [], out: [], timer: 0, batch: [], fresh: 0 },
      packer: { in: [], out: [], timer: 0 },
      tree: { timer: 0 },
      counter: { in: [], timer: 0 },
      boxCounter: { in: [], timer: 0 },
    },
    rise: stage.rise ?? [0.12, 0],
    wood: 0,
    still: 0,
    last: null,
    putAt: null,
    putWait: 0,
    beltTurn: false,
    burned: 0,
    customers: [],
    nextId: 1,
    workers: [],
    beltTimer: 0,
    arrive: 0,
    skill: { active: 0, cooldown: 0 },
    skillId: stage.defaultSkill ?? 'volley',
    tables: (stage.tables ?? []).map(() => ({ dirty: false, timer: 0 })),
    pending: [], // 자리가 나기를 기다리는 단체 손님
    pins: stage.shop.slice(0, stage.pads.length).map((item) => item.id),
    price: 'normal',
    levels: Object.fromEntries(Object.keys(stage.levels).map((id) => [id, 0])),
    hired: 0,
    payLock: null,
    rushTimer: 0,
    combo: 0,
    loyal: 0, // 이어서 챙긴 단골 수
    ride: null, // 수레를 타고 가는 곳
    cartLock: false,
    comboLeft: 0,
    owned: [],
    paid: {},
    payTimer: 0,
    stats: { sold: 0, seconds: 0, rush: 0 },
    done: false,
    rng: seed >>> 0,
  };
  for (const { id } of stage.sources ?? []) state.stations[id] ??= { timer: 0 };
  for (const { id } of stage.machines ?? []) state.stations[id] ??= { in: [], out: [], timer: 0 };
  return state;
}

// 저장에 함께 담기도록 난수 상태를 state에 둔다 (mulberry32)
export function random(state) {
  let t = (state.rng = (state.rng + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
