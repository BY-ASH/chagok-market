// 옆문 밖의 이전 가게: 저절로 돌아가는 모습만 보여 준다
import * as THREE from '../../vendor/three/three.module.js';
import * as M from './models.js';
import * as S from './signs.js';
import { part, block, solid } from './shapes.js';
import { createYard, createWalk } from './scenery.js';
import { createStack, createLoad, columns } from './stacks.js';
import { kitFor } from './kit.js';
import * as P from './props.js';
import { sourcesOf } from '../game/items.js';
import { LOOKS, VIP, COATS, OUTFITS } from './outfits.js';
import { createDemo, stepDemo } from '../game/demo.js';
import { COUNTERS, MACHINES, machinesOf } from '../game/stations.js';
import { tableCount } from '../game/hall.js';

// 문틀과 여닫이문. 가까이 가면 열린다
function createDoor(scene, at) {
  const frame = new THREE.Group();
  for (const z of [-1, 1]) block(frame, 0x7c5433, [0.3, 2.1, 0.3], [0, 1.05, z], 0.08);
  block(frame, 0xd9584c, [0.5, 0.28, 2.5], [0, 2.2, 0], 0.1);
  const still = solid(frame);
  still.position.set(at.x, 0, at.z);
  scene.add(still);
  const hinge = new THREE.Group();
  const leaf = new THREE.Group();
  block(leaf, 0xb87a4b, [0.12, 1.6, 1.7], [0, 0.85, 0.85], 0.05);
  part(leaf, 'ball', 0xf2c14e, [0.16, 0.14, 0.14], [0, 0.85, 1.5]);
  hinge.add(solid(leaf));
  hinge.position.set(at.x, 0, at.z - 0.85);
  scene.add(hinge);
  return hinge;
}

export function createNeighbor(scene, stage, { colors, skin }) {
  const { stroll } = stage;
  const shop = stroll.previous;
  const hall = Boolean(shop.tables);
  const side = Math.sign(stroll.door.x);
  createWalk(scene, stroll, colors);
  const door = createDoor(scene, stroll.door);
  const sign = S.note(`${stroll.name} 구경`);
  sign.position.set(stroll.look.x - side * 0.2, 2.6, stroll.look.z - 2.6);
  sign.scale.multiplyScalar(2.2);
  scene.add(sign);

  const group = new THREE.Group();
  group.position.set(stroll.offset.x, 0, stroll.offset.z);
  group.visible = false;
  scene.add(group);
  const add = (object, x = 0, z = 0, y = 0) => { object.position.set(x, y, z); group.add(object); return object; };
  const at = shop.stations;
  const demo = createDemo(shop);
  for (let i = 0; i < 600; i++) stepDemo(demo, shop, 0.1); // 구경할 때 이미 북적이게

  // 이전 가게의 테마로 만들고, 끝나면 지금 테마로 돌려놓는다
  function withTheme(work) {
    M.setTheme(shop.theme);
    S.setTheme(shop.theme);
    work();
    M.setTheme(stage.theme);
    S.setTheme(stage.theme);
  }

  let pools = []; let player; let playerLoad; let tables;
  const piles = [];
  const workers = new Map();
  const customers = new Map();
  withTheme(() => {
    createYard(group, stroll.name, colors, -side, Math.max(0, -11 - shop.bounds.minZ));
    const kit = kitFor(shop);
    pools = sourcesOf(shop).map(({ id }, i) => {
      const source = kit.source(shop, at[id], i);
      add(source.group, at[id].x, at[id].z);
      return source;
    });
    for (const [id, make] of [['cutter', kit.cutter], ['season', kit.season], ['oven', kit.cooker], ['packer', kit.packer], ['counter', kit.counter], ['boxCounter', kit.box], ['tree', kit.fuel]]) add(make(), at[id].x, at[id].z);
    const extras = machinesOf(shop).filter((m) => !MACHINES.some((base) => base.id === m.id));
    for (const { id } of extras) add(kit[id](), at[id].x, at[id].z);
    add(M.trashBin(), at.trash.x, at.trash.z);
    if (shop.cart) add(P.rails(shop.cart));
    for (const path of Object.values(shop.belts)) add(M.belt(path));
    const tower = columns(3, 0.36, 0.1);
    const stack = (x, z, y, read) => piles.push({ read, draw: createStack(add(new THREE.Group(), x, z, y), y ? (i) => [((i % 2) - 0.5) * 0.28, Math.floor(i / 6) * 0.15, (Math.floor((i % 6) / 2) - 1) * 0.29] : tower, 60) });
    for (const id of ['cutter', 'season', 'packer', ...extras.map((m) => m.id)]) {
      stack(at[id].x - 0.8, at[id].z, 0.74, (s) => s.stations[id].in);
      stack(at[id].x + 0.8, at[id].z, 0.74, (s) => s.stations[id].out);
    }
    stack(at.oven.x - 0.4, at.oven.z - 1.3, 0, (s) => s.stations.oven.in);
    stack(at.oven.x - 0.4, at.oven.z + 1.3, 0, (s) => s.stations.oven.out);
    for (const { id } of COUNTERS) stack(at[id].x, at[id].z, 0.74, (s) => s.stations[id].in);
    stack(at.cash.x, at.cash.z, 0, (s) => Array(Math.min(60, Math.ceil(s.cash / 10))).fill('bill'));
    tables = (shop.tables ?? []).map((t) => add(M.diningTable(), t.x, t.z));
    player = add(M.person(skin.look), shop.start.x, shop.start.z);
    playerLoad = createLoad(player);
  });

  function move(model, x, z, dt, speed = 10) {
    const p = model.position;
    const dx = x - p.x;
    const dz = z - p.z;
    const moving = Math.hypot(dx, dz) > 0.02;
    const ease = 1 - Math.exp(-dt * speed);
    p.x += dx * ease;
    p.z += dz * ease;
    if (moving) model.rotation.y = Math.atan2(dx, dz);
    return moving;
  }

  function draw(dt, time) {
    const p = demo.player;
    const moving = move(player, p.x, p.z, dt, 20);
    M.animate(player, dt, moving, playerLoad(p.carry, time, moving));
    for (const pool of pools) pool.swim?.(time);
    for (const pile of piles) pile.draw(pile.read(demo));
    const open = hall ? tableCount(demo, shop) : 0;
    tables.forEach((table, seat) => { table.visible = seat < open; });

    for (const worker of demo.workers) {
      let view = workers.get(worker.hire);
      if (!view) {
        const model = add(M.person({ coat: COATS[worker.role], ...OUTFITS[worker.role] }), worker.x, worker.z);
        model.scale.setScalar(0.88);
        workers.set(worker.hire, view = { model, load: createLoad(model) });
      }
      const walking = move(view.model, worker.x, worker.z, dt, 20);
      view.load(worker.carry, time, walking);
      M.animate(view.model, dt, walking);
    }

    const present = new Set(demo.customers.map((c) => c.id));
    for (const [id, model] of customers) if (!present.has(id)) { group.remove(model); customers.delete(id); }
    const line = { grill: 0, box: 0 };
    for (const data of demo.customers) {
      const seat = hall ? shop.tables[data.seat] : null;
      const i = seat ? 0 : line[data.want]++;
      const counter = at[data.want === 'box' ? 'boxCounter' : 'counter'];
      const toward = (data.want === 'box' ? 1 : -1) * Math.sign(at.boxCounter.x - at.counter.x);
      const x = seat ? seat.x : counter.x + toward * i * 0.7;
      const z = seat ? seat.z - 0.95 : counter.z + 1.25 + i * 0.55;
      let model = customers.get(data.id);
      if (!model) customers.set(data.id, model = add(M.person(data.vip ? VIP : LOOKS[data.look % LOOKS.length]), x, z + (seat ? 0 : 2)));
      M.animate(model, dt, move(model, x, z, dt, 7));
    }
  }

  let time = 0;
  return {
    update(dt, now, me) {
      time = now;
      // 문 근처로 갈 때만 돌리고 그린다
      const near = me.x * side > stage.bounds.maxX - 3;
      const open = near && Math.abs(me.z - stroll.door.z) < 2.5 ? -side * 1.7 : 0;
      door.rotation.y += (open - door.rotation.y) * (1 - Math.exp(-dt * 8));
      group.visible = near;
      if (!near) return;
      stepDemo(demo, shop, Math.min(dt, 0.1));
      withTheme(() => draw(dt, time));
    },
  };
}
