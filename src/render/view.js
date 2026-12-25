import * as THREE from '../../vendor/three/three.module.js';
import * as M from './models.js';
import * as S from './signs.js';
import { part, solid } from './shapes.js';
import { createScenery, pine } from './scenery.js';
import { createEffects } from './effects.js';
import { nextHint } from '../game/hint.js';
import { available, remaining } from '../game/shop.js';
import { groupOf } from '../game/stations.js';
import { workerStats } from '../game/workers.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const matrix = new THREE.Matrix4();

// 물건 탑. 같은 물건은 한 번에 그린다. place(i) → [x, y, z, 돌림]
function createStack(parent, place, capacity) {
  const meshes = new Map();
  let last = '';
  return (items) => {
    const key = items.join();
    if (key === last) return;
    last = key;
    for (const mesh of meshes.values()) mesh.count = 0;
    items.slice(0, capacity).forEach((type, i) => {
      let mesh = meshes.get(type);
      if (!mesh) { mesh = M.instances(M.itemGeometry(type), capacity); meshes.set(type, mesh); parent.add(mesh); }
      const [x, y, z, turn = 0] = place(i);
      mesh.setMatrixAt(mesh.count++, matrix.makeRotationY(turn).setPosition(x, y, z));
      mesh.instanceMatrix.needsUpdate = true;
    });
  };
}

const columns = (count, dx = 0.62, dy = 0.17, dz = 0) => (i) => [((i % count) - (count - 1) / 2) * dx, Math.floor(i / count) * dy, dz];

// 짐은 한 층에 2개씩, 층마다 엇갈려 쌓아 어느 방향에서도 두툼해 보이게 한다
const bundle = (i) => {
  const layer = Math.floor(i / 2);
  const side = (i % 2 ? 1 : -1) * 0.15;
  return layer % 2 ? [side, layer * 0.17, 0, Math.PI / 2] : [0, layer * 0.17, side, 0];
};

// 사람이 든 짐: 먼저 든 종류는 등에, 다른 종류는 가슴 앞에
function createLoad(model) {
  const back = new THREE.Group();
  const front = new THREE.Group();
  back.position.set(0, 0.6, -0.55);
  front.position.set(0, 0.68, 0.68);
  model.userData.body.add(back, front);
  const backStack = createStack(back, bundle, 50);
  const frontStack = createStack(front, bundle, 50);
  return (carry, time, moving) => {
    const first = carry.length ? groupOf(carry[0]) : null;
    const second = carry.filter((item) => groupOf(item) !== first);
    backStack(carry.filter((item) => groupOf(item) === first));
    frontStack(second);
    const sway = moving ? Math.sin(time * 9) * Math.min(0.09, carry.length * 0.003) : 0;
    back.rotation.z = sway;
    front.rotation.z = -sway * 0.6;
    return second.length > 0;
  };
}

// 낚시터: 눈 둑에 둘러싸인 물. 물고기 그림자가 헤엄친다
function createPool(stage, place) {
  const group = new THREE.Group();
  const still = new THREE.Group();
  part(still, 'ball', 0x2f86c8, [3, 0.12, 4.7], [0, 0, 0]);
  part(still, 'ball', 0x5fc0ea, [2.3, 0.14, 3.8], [0, 0.005, 0]);
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2;
    part(still, 'ball', 0xffffff, [0.55 + (i % 3) * 0.14, 0.3, 0.55], [Math.cos(a) * 1.55, 0.04, Math.sin(a) * 2.4]);
  }
  group.add(solid(still));
  const swimmers = [0, 1, 2, 3].map((i) => {
    const fish = M.item('fish');
    group.add(fish);
    return { fish, radius: 0.35 + i * 0.2, speed: 0.6 + i * 0.13, offset: i * 1.7 };
  });
  return {
    group,
    swim(time) {
      for (const { fish, radius, speed, offset } of swimmers) {
        const a = time * speed + offset;
        fish.position.set(Math.cos(a) * radius, -0.02 + Math.max(0, Math.sin(time * 1.3 + offset * 3) - 0.9) * 3, Math.sin(a) * radius * 1.8);
        fish.rotation.y = Math.atan2(-Math.cos(a) * 1.8, -Math.sin(a));
      }
    },
  };
}

export function createView(canvas, stage) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  M.setTheme(stage.theme);
  S.setTheme(stage.theme);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xcfe3f7);
  scene.fog = new THREE.Fog(0xcfe3f7, 30, 52);
  const camera = new THREE.PerspectiveCamera(45, 1, 1, 90);
  const offset = new THREE.Vector3(0, 20.5, 14);
  // 화면이 마당 밖 빈 땅을 많이 보여 주지 않도록 시선을 가둔다
  const look = (x, z) => [clamp(x, -3.6, 3.6), clamp(z, -7, 1.5)];
  const focus = new THREE.Vector3();
  [focus.x, focus.z] = look(stage.start.x, stage.start.z);

  scene.add(new THREE.HemisphereLight(0xeaf4ff, 0xc99a7a, 1.75));
  const sun = new THREE.DirectionalLight(0xffe2bd, 2.1);
  sun.position.set(-10, 16, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.radius = 4;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, far: 55 });
  scene.add(sun, sun.target);

  const add = (object, x = 0, z = 0, y = 0) => { object.position.set(x, y, z); scene.add(object); return object; };
  createScenery(scene);
  const effects = createEffects(scene);

  const at = stage.stations;
  const owned = []; // 산 뒤에만 보이는 것
  const locked = (id, ...objects) => { for (const object of objects) { object.visible = false; owned.push([id, object]); } };
  const mark = (zone, icon, word) => add(S.floorMark(icon, word, zone.r * 1.85), zone.x, zone.z, 0.02);

  const pool = createPool(stage, at.fishing);
  add(pool.group, at.fishing.x, at.fishing.z);
  const cutter = add(M.cutterTable(), at.cutter.x, at.cutter.z);
  const fire = add(M.campfire(), at.oven.x, at.oven.z);
  add(M.counterTable(), at.counter.x, at.counter.z);
  add(M.trashBin(), at.trash.x, at.trash.z);
  mark(at.fishing.zone, 'fish', '낚시');
  mark(at.cutter.in, 'fish', '넣기'); mark(at.cutter.out, 'cut', '받기');
  mark(at.oven.in, 'cut', '굽기'); mark(at.oven.out, 'grill', '받기');
  mark(at.counter.zone, 'grill', '판매');
  mark(at.cash.zone, 'money', '돈');
  mark(at.trash.zone, 'trash', '버림');
  locked('season', add(M.seasonTable(), at.season.x, at.season.z), mark(at.season.in, 'cut', '양념'), mark(at.season.out, 'sea', '받기'));
  locked('packer', add(M.packerTable(), at.packer.x, at.packer.z), mark(at.packer.in, 'grill', '포장'), mark(at.packer.out, 'box', '받기'));
  locked('wood', add(pine(), at.tree.x, at.tree.z), mark(at.tree.zone, 'wood', '벌목'), mark(at.oven.wood, 'wood', '장작'));
  for (const [id, path] of Object.entries(stage.belts)) locked(id, add(M.belt(path)));
  const curves = Object.fromEntries(Object.entries(stage.belts).map(([id, path]) => {
    const curve = new THREE.CurvePath();
    for (let i = 0; i + 1 < path.length; i++) curve.add(new THREE.LineCurve3(new THREE.Vector3(path[i][0], 0.66, path[i][1]), new THREE.Vector3(path[i + 1][0], 0.66, path[i + 1][1])));
    return [id, curve];
  }));
  // [벨트, 보내는 곳, 쪽, 실리는 물건]
  const riders = [['belt1', 'cutter', 'out', 'cut'], ['belt2', 'season', 'out', 'sea'], ['belt3', 'oven', 'out', 'grill']]
    .map(([id, station, side, type]) => ({ id, station, side, type, left: 0, items: [0, 1, 2].map(() => add(M.item(type))) }));
  function ride(state, dt, time) {
    for (const r of riders) {
      const count = state.stations[r.station][r.side].length;
      // 최근에 물건이 있었으면 잠깐 더 흘려 보낸다
      r.left = state.owned.includes(r.id) && (count || r.before > count) ? 1.2 : r.left - dt;
      r.before = count;
      r.items.forEach((mesh, i) => {
        mesh.visible = r.left > 0;
        if (mesh.visible) mesh.position.copy(curves[r.id].getPointAt((time * 0.45 + i / 3) % 1));
      });
    }
  }

  const stackAt = (x, z, y, place, capacity = 60) => createStack(add(new THREE.Group(), x, z, y), place, capacity);
  const tower = columns(3, 0.36, 0.1);
  const onTable = (i) => [((i % 2) - 0.5) * 0.28, Math.floor(i / 6) * 0.15, (Math.floor((i % 6) / 2) - 1) * 0.29];
  const piles = [
    // [더미를 읽는 곳, 그리기, 숫자 표 위치]
    ['cutter', 'in', at.cutter.x - 0.85, at.cutter.z, 0.74],
    ['cutter', 'out', at.cutter.x + 0.85, at.cutter.z, 0.74],
    ['season', 'in', at.season.x - 0.7, at.season.z, 0.74],
    ['season', 'out', at.season.x + 0.7, at.season.z, 0.74],
    ['oven', 'in', at.oven.x - 0.4, at.oven.z - 1.3, 0],
    ['oven', 'out', at.oven.x - 0.4, at.oven.z + 1.3, 0],
    ['packer', 'in', at.packer.x - 0.75, at.packer.z, 0.74],
    ['packer', 'out', at.packer.x + 0.75, at.packer.z, 0.74],
  ].map(([id, side, x, z, y]) => ({ id, side, x, z, y, draw: stackAt(x, z, y, onTable), label: null, text: '' }));

  const counterPile = stackAt(at.counter.x, at.counter.z, 0.74, (i) => [((i % 8) - 3.5) * 0.5, Math.floor(i / 16) * 0.17, ((Math.floor(i / 8) % 2) - 0.5) * 0.4], 120);
  const woodPile = stackAt(at.oven.x + 0.5, at.oven.z + 1.3, 0, columns(3, 0.3, 0.17));
  const cashPile = stackAt(at.cash.x, at.cash.z, 0, tower, 90);

  // 값이 바뀔 때만 표를 바꿔 단다
  function relabel(holder, key, make, x, y, z) {
    if (holder.text === key) return;
    holder.text = key;
    if (holder.label) scene.remove(holder.label);
    holder.label = key ? add(make(), x, z, y) : null;
  }
  const stock = { label: null, text: '' };

  const player = add(M.person(0xe8504a, 0x3fa7c9, 0xffffff), stage.start.x, stage.start.z);
  const playerLoad = createLoad(player);
  const harpoon = add(M.harpoon());
  harpoon.visible = false;
  const arrow = add(M.arrow());

  const LOOKS = [[0x4f9be0, 0xffd35a], [0x6fbf7a, 0xff8a6b], [0xa983d9, 0x7fe0d0], [0xf29ac0, 0x6bb8ff], [0x8f9cad, 0xf2874a]];
  const customers = new Map();
  function syncCustomers(state, dt) {
    const present = new Set(state.customers.map((c) => c.id));
    for (const [id, view] of customers) if (!present.has(id)) { scene.remove(view.model); customers.delete(id); }
    state.customers.forEach((data, i) => {
      const x = -i * 0.95;
      const z = at.counter.z + 1.2 + i * 0.5;
      let view = customers.get(data.id);
      if (!view) {
        const [coat, hood] = data.vip ? [0xf2b632, 0xc0392b] : LOOKS[data.look];
        view = { model: add(M.person(coat, hood, data.look % 2 ? 0xffffff : null), x - 3, z + 2), text: '', label: null };
        customers.set(data.id, view);
      }
      const p = view.model.position;
      const moving = Math.hypot(x - p.x, z - p.z) > 0.1;
      const ease = 1 - Math.exp(-dt * 7);
      p.x += (x - p.x) * ease;
      p.z += (z - p.z) * ease;
      view.model.rotation.y = moving ? Math.atan2(x - p.x, z - p.z) : 0.55; // 줄 선 손님은 얼굴이 보이게 옆으로
      M.animate(view.model, dt, moving);
      // 앞의 세 명까지 주문을 보여 준다
      const key = i < 3 ? `${data.want}${data.qty}${i}` : '';
      if (key === view.text) return;
      view.text = key;
      if (view.label) view.model.remove(view.label);
      view.label = null;
      if (!key) return;
      view.label = S.bubble(data.want, data.qty, data.vip);
      view.label.position.y = 2.1;
      if (i) view.label.scale.multiplyScalar(0.7);
      view.model.add(view.label);
    });
  }

  const tiles = new Map();
  function dropTile(id) {
    const { mesh } = tiles.get(id);
    scene.remove(mesh);
    mesh.material.map.dispose();
    mesh.material.dispose();
    mesh.geometry.dispose();
    tiles.delete(id);
  }
  function syncShop(state) {
    const open = available(state, stage);
    for (const id of [...tiles.keys()]) if (!open.some((item) => item.id === id)) dropTile(id);
    for (const item of open) {
      const left = remaining(state, item);
      if (tiles.get(item.id)?.left === left) continue;
      if (tiles.has(item.id)) dropTile(item.id);
      tiles.set(item.id, { left, mesh: add(S.shopMark(item.name, `$${left}`, item.zone.r * 1.9), item.zone.x, item.zone.z, 0.04) });
    }
  }

  const COATS = { fisher: 0x34b3a0, porter: 0xf2a03d, lumber: 0x7ea84a, clerk: 0x9d6fd1 };
  const workers = new Map();
  function syncWorkers(state, dt, time) {
    for (const worker of state.workers) {
      let view = workers.get(worker.role);
      if (!view) {
        const model = add(M.person(COATS[worker.role], 0xfff1d6), worker.x, worker.z);
        model.scale.setScalar(0.88);
        workers.set(worker.role, view = { model, load: createLoad(model) });
      }
      const moving = view.model.position.x !== worker.x || view.model.position.z !== worker.z;
      view.model.position.set(worker.x, 0, worker.z);
      view.model.rotation.y = worker.dir;
      view.load(worker.carry, time * workerStats(state, stage).speed / 3, moving);
      M.animate(view.model, dt, moving);
    }
  }

  let time = 0;
  let facing = 0;
  let spotlight = null; // 새로 연 시설을 잠깐 비춘다
  const last = { x: stage.start.x, z: stage.start.z };
  let carried = [];
  let money = 0;
  let puff = 0;
  const hand = new THREE.Vector3();
  // 플레이어 짐이 늘거나 줄면 가까운 작업대와 손 사이로 물건이 날아간다
  function toss(state) {
    const p = state.player;
    const near = Object.values(stage.stations)
      .flatMap((s) => [s.zone, s.in, s.out, s.wood].filter(Boolean))
      .find((z) => Math.hypot(p.x - z.x, p.z - z.z) <= z.r);
    if (near && p.carry.length !== carried.length) {
      const got = p.carry.length > carried.length;
      const type = got ? p.carry.at(-1) : carried.at(-1);
      const spot = new THREE.Vector3(near.x, 0.3, near.z - 1);
      hand.set(p.x, 1 + Math.min(p.carry.length, 20) * 0.09, p.z);
      if (type) effects.fly(type, got ? spot : hand, got ? hand : spot);
    }
    carried = [...p.carry];
    if (state.money > money && Math.hypot(p.x - stage.stations.cash.zone.x, p.z - stage.stations.cash.zone.z) < 2) effects.sparkle(p.x, 1.4, p.z, 5);
    money = state.money;
  }

  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  resize();

  function sync(state, dt) {
    time += dt;
    const p = state.player;
    const moving = p.x !== last.x || p.z !== last.z;
    last.x = p.x;
    last.z = p.z;
    player.position.set(p.x, 0, p.z);
    facing = p.dir;

    const fishing = state.stations.fishing.timer / stage.times.catch;
    harpoon.visible = fishing > 0;
    if (harpoon.visible) {
      facing = -Math.PI / 2;
      const reach = Math.sin(fishing * Math.PI);
      harpoon.position.set(p.x - 0.7 - reach * 1.6, 0.9 - reach * 0.7, p.z);
      harpoon.rotation.z = Math.PI / 2 + reach * 0.5;
    }
    // 방향은 부드럽게 돈다
    const turn = Math.atan2(Math.sin(facing - player.rotation.y), Math.cos(facing - player.rotation.y));
    player.rotation.y += turn * Math.min(1, dt * 14);
    const holding = playerLoad(p.carry, time, moving);
    M.animate(player, dt, moving, holding);
    if (harpoon.visible) player.userData.arms[1].rotation.x = -1.2 - Math.sin(fishing * Math.PI) * 1.1;

    pool.swim(time);
    toss(state);
    ride(state, dt, time);
    const limit = stage.limits.pile;
    for (const pile of piles) {
      const items = state.stations[pile.id][pile.side];
      pile.draw(items);
      relabel(pile, items.length ? `${items.length}` : '', () => S.countLabel(items.length, items.length >= limit), pile.x, pile.y + 0.9 + Math.ceil(items.length / 6) * 0.15, pile.z);
    }
    const counter = state.stations.counter.in;
    counterPile(counter);
    const grill = counter.filter((item) => groupOf(item) === 'grill').length;
    relabel(stock, `${grill},${counter.length - grill}`, () => S.stockLabel(grill, counter.length - grill), at.counter.x + 1.5, 1.45, at.counter.z);
    woodPile(Array(state.wood).fill('wood'));
    cashPile(Array(Math.min(90, Math.ceil(state.cash / 10))).fill('bill'));

    syncCustomers(state, dt);
    for (const [id, object] of owned) object.visible = state.owned.includes(id);
    fire.scale.setScalar(state.owned.includes('wood') ? 1.2 : 1);
    syncShop(state);
    syncWorkers(state, dt, time);

    const cooking = state.stations.oven.in.length > 0 && state.stations.oven.out.length < limit;
    fire.userData.spit.visible = cooking;
    fire.userData.spit.rotation.x = time * 5;
    fire.userData.flames.forEach((flame, i) => { flame.scale.y = flame.scale.x * (1.3 + Math.sin(time * 11 + i * 2) * 0.25); });
    if (state.stations.cutter.in.length) cutter.userData.blade.rotation.z += dt * 18;
    fire.userData.light.intensity = 4.5 + Math.sin(time * 13) * 0.8 + Math.sin(time * 7) * 0.6;
    if ((puff -= dt) <= 0) {
      puff = cooking ? 0.18 : 0.7;
      effects.smoke(at.oven.x, 1.6, at.oven.z);
    }
    // 살 수 있는 칸은 숨 쉬듯 커졌다 작아진다
    for (const [id, tile] of tiles) {
      const item = stage.shop.find((i) => i.id === id);
      tile.mesh.scale.setScalar(1 + (state.money >= remaining(state, item) ? 0.09 : 0.02) * Math.sin(time * 4));
    }
    effects.update(dt, focus);

    const hint = nextHint(state, stage);
    arrow.position.set(hint.x, 1.7 + Math.sin(time * 5) * 0.18, hint.z);
    arrow.visible = Math.hypot(p.x - hint.x, p.z - hint.z) > hint.r;

    if (spotlight && (spotlight.left -= dt) <= 0) spotlight = null;
    const [x, z] = look(spotlight?.x ?? p.x, spotlight?.z ?? p.z);
    const ease = 1 - Math.exp(-dt * (spotlight ? 4 : 6));
    focus.x += (x - focus.x) * ease;
    focus.z += (z - focus.z) * ease;
    camera.position.copy(focus).add(offset);
    camera.lookAt(focus);
    renderer.render(scene, camera);
    return edgeOf(hint);
  }

  // 화살표가 화면 밖이면 가장자리에 방향을 알려 줄 위치
  const point = new THREE.Vector3();
  function edgeOf(target) {
    point.set(target.x, 0, target.z).project(camera);
    if (Math.abs(point.x) < 0.95 && Math.abs(point.y) < 0.9) return null;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const dx = (point.x * width) / 2;
    const dy = (-point.y * height) / 2;
    const scale = Math.min((width / 2 - 28) / Math.abs(dx || 1), (height / 2 - 130) / Math.abs(dy || 1));
    return { x: width / 2 + dx * scale, y: height / 2 + dy * scale, angle: Math.atan2(dy, dx) };
  }

  return { sync, resize, info: () => ({ ...renderer.info.render }), spotlight(x, z) { spotlight = { x, z, left: 1.4 }; } };
}
