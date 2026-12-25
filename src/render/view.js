import * as THREE from '../../vendor/three/three.module.js';
import * as M from './models.js';
import { nextHint } from '../game/hint.js';
import { available, remaining } from '../game/shop.js';

const SHOWN = 15;

// 물건 목록이 바뀔 때만 더미를 다시 만든다
function stack(group, items, { columns = 1, dx = 0.62, dy = 0.19, make = M.item } = {}) {
  const shown = items.slice(0, SHOWN);
  const key = shown.join();
  if (group.userData.key === key) return;
  group.userData.key = key;
  group.clear();
  shown.forEach((type, i) => {
    const mesh = make(type);
    mesh.position.set((i % columns) * dx - ((columns - 1) * dx) / 2, Math.floor(i / columns) * dy, 0);
    group.add(mesh);
  });
}

export function createView(canvas, stage) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xdfeaf2);
  const camera = new THREE.PerspectiveCamera(45, 1, 1, 80);
  const offset = new THREE.Vector3(0, 18.5, 13);
  const focus = new THREE.Vector3(stage.start.x, 0, stage.start.z);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xa89078, 1.9));
  const sun = new THREE.DirectionalLight(0xfff1dd, 1.6);
  sun.position.set(-8, 16, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, far: 50 });
  scene.add(sun);

  const add = (object, x, z, y = 0) => { object.position.set(x, y, z); scene.add(object); return object; };
  const ground = (w, d, color, x, z, y) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M.mat(color));
    mesh.rotation.x = -Math.PI / 2;
    mesh.receiveShadow = true;
    add(mesh, x, z, y);
  };
  ground(60, 60, 0xf3f8fc, 0, 0, -0.02);
  ground(9.6, 18, 0xc99b77, 0, 0, -0.01);

  for (let x = -4.8; x <= 4.8; x += 0.4) add(M.fencePost(), x, -9);
  for (let z = -8.6; z <= 8.6; z += 0.4) {
    add(M.fencePost(), 4.8, z);
    if (z < -7.2 || z > -2.8) add(M.fencePost(), -4.8, z);
  }
  for (const [x, z] of [[-6.5, -9], [-4, -10.8], [-0.8, -10.5], [2.4, -11], [5.8, -9.5], [6.4, -4], [6.2, 2], [-6.6, 1], [-6.8, 5], [6.4, 7]]) add(M.tree(), x, z);

  const at = stage.stations;
  const owned = []; // 산 뒤에만 보이는 것
  const locked = (id, ...objects) => { for (const object of objects) { object.visible = false; owned.push([id, object]); } };
  const mark = (zone, text) => add(M.floorMark(text, zone.r * 1.8), zone.x, zone.z, 0.02);

  add(M.pool(), at.fishing.x - 0.2, at.fishing.z);
  const cutter = add(M.cutterTable(), at.cutter.x, at.cutter.z);
  const fire = add(M.campfire(), at.oven.x, at.oven.z);
  add(M.counterTable(), at.counter.x, at.counter.z);
  add(M.trashBin(), at.trash.x - 0.6, at.trash.z - 0.6);
  mark(at.fishing.zone, '낚시');
  mark(at.cutter.in, '넣기'); mark(at.cutter.out, '받기');
  mark(at.oven.in, '넣기'); mark(at.oven.out, '받기');
  mark(at.counter.zone, '판매');
  mark(at.cash.zone, '돈');
  mark(at.trash.zone, '버림');

  locked('season', add(M.seasonTable(), at.season.x, at.season.z), mark(at.season.in, '양념'), mark(at.season.out, '받기'));
  locked('packer', add(M.packerTable(), at.packer.x, at.packer.z), mark(at.packer.in, '포장'), mark(at.packer.out, '받기'));
  locked('wood', add(M.tree(), at.tree.x, at.tree.z), mark(at.tree.zone, '벌목'), mark(at.oven.wood, '장작'));

  // 컨베이어는 두 칸을 잇는 띠
  for (const [id, from, to] of [['belt1', at.cutter.out, at.season.in], ['belt2', at.season.out, at.oven.in], ['belt3', at.oven.out, at.packer.in]]) {
    const strip = add(M.belt(Math.hypot(to.x - from.x, to.z - from.z)), (from.x + to.x) / 2, (from.z + to.z) / 2, 0.03);
    strip.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
    locked(id, strip);
  }

  const pile = (x, z, y = 0) => add(new THREE.Group(), x, z, y);
  const piles = {
    cutterIn: pile(at.cutter.x - 0.65, at.cutter.z, 0.74),
    cutterOut: pile(at.cutter.x + 0.65, at.cutter.z, 0.74),
    seasonIn: pile(at.season.x - 0.5, at.season.z - 0.2, 0.74),
    seasonOut: pile(at.season.x - 0.5, at.season.z + 0.25, 0.74),
    ovenIn: pile(at.oven.x - 0.4, at.oven.z + 1.2),
    ovenOut: pile(at.oven.x - 0.4, at.oven.z - 1.2),
    packerIn: pile(at.packer.x - 0.6, at.packer.z, 0.74),
    packerOut: pile(at.packer.x + 0.6, at.packer.z, 0.74),
    wood: pile(at.oven.x + 0.5, at.oven.z + 1.2),
    counter: pile(at.counter.x, at.counter.z, 0.74),
    cash: pile(at.cash.x, at.cash.z),
  };

  const player = add(M.person(0xc0392b, 0xa82c22), stage.start.x, stage.start.z);
  const back = new THREE.Group();
  back.position.set(0, 0.55, -0.5);
  player.add(back);

  const harpoon = add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1, 6), M.mat(0x6b4a2e)), 0, 0);
  harpoon.visible = false;
  const arrow = add(M.arrow(), 0, 0);

  // 구매 칸: 이름과 남은 금액
  const tiles = new Map();
  function syncShop(state) {
    const open = available(state, stage);
    for (const [id, tile] of tiles) {
      if (open.some((item) => item.id === id)) continue;
      scene.remove(tile.mesh);
      tiles.delete(id);
    }
    for (const item of open) {
      const left = remaining(state, item);
      let tile = tiles.get(item.id);
      if (tile?.left === left) continue;
      if (tile) { scene.remove(tile.mesh); tile.mesh.material.map.dispose(); tile.mesh.material.dispose(); tile.mesh.geometry.dispose(); }
      tiles.set(item.id, { left, mesh: add(M.shopMark(item.name, `$${left}`, item.zone.r * 1.9), item.zone.x, item.zone.z, 0.04) });
    }
  }

  const COATS = { fisher: 0x2e8b7a, porter: 0xd98b2b, lumber: 0x5d7a3a, clerk: 0x8a5ab5 };
  const workers = new Map();
  function syncWorkers(state) {
    for (const worker of state.workers) {
      let view = workers.get(worker.role);
      if (!view) {
        const model = add(M.person(COATS[worker.role], COATS[worker.role]), worker.x, worker.z);
        model.scale.setScalar(0.85);
        const load = new THREE.Group();
        load.position.set(0, 0.55, -0.5);
        model.add(load);
        workers.set(worker.role, view = { model, load });
      }
      const moving = view.model.position.x !== worker.x || view.model.position.z !== worker.z;
      view.model.position.set(worker.x, 0, worker.z);
      view.model.rotation.y = worker.dir;
      view.model.userData.legs.forEach((leg, i) => { leg.rotation.x = moving ? Math.sin(time * 12 + i * Math.PI) * 0.6 : 0; });
      stack(view.load, worker.carry, { dy: 0.2 });
    }
  }

  const customers = [];
  const bubbles = new Map();
  function syncCustomers(state, dt) {
    while (customers.length > state.customers.length) scene.remove(customers.shift().model);
    state.customers.forEach((data, i) => {
      const x = -i * 0.7;
      const z = at.counter.z + 1.1 + i * 0.45;
      let view = customers[i];
      if (!view) customers[i] = view = { model: add(M.person(0x3c7fc4, 0x2f6aa8), x - 3, z + 2), label: '', bubble: null };
      const p = view.model.position;
      const ease = 1 - Math.exp(-dt * 8);
      p.x += (x - p.x) * ease;
      p.z += (z - p.z) * ease;
      view.model.rotation.y = Math.PI;
      const qty = i === 0 ? data.qty : 0; // 말풍선은 맨 앞 손님만
      const label = qty ? `${data.want === 'box' ? '🍱' : '🐟'} x${qty}` : '';
      if (label === view.label) return;
      view.label = label;
      if (view.bubble) view.model.remove(view.bubble);
      view.bubble = null;
      if (!label) return;
      if (!bubbles.has(label)) bubbles.set(label, M.bubble(label));
      view.bubble = bubbles.get(label).clone();
      view.bubble.position.y = 2;
      view.model.add(view.bubble);
    });
  }

  let time = 0;
  const last = { x: stage.start.x, z: stage.start.z };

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
    player.rotation.y = p.dir;
    player.userData.legs.forEach((leg, i) => { leg.rotation.x = moving ? Math.sin(time * 14 + i * Math.PI) * 0.6 : 0; });

    const fishing = state.stations.fishing.timer / stage.times.catch;
    harpoon.visible = fishing > 0;
    if (harpoon.visible) {
      player.rotation.y = -Math.PI / 2;
      const reach = Math.sin(fishing * Math.PI);
      harpoon.position.set(p.x - 0.6 - reach * 1.4, 0.8 - reach * 0.6, p.z);
      harpoon.rotation.z = Math.PI / 2 + reach * 0.4;
    }

    stack(back, p.carry, { dy: 0.2 });
    stack(piles.cutterIn, state.stations.cutter.in, { dy: 0.17 });
    stack(piles.cutterOut, state.stations.cutter.out, { dy: 0.17 });
    stack(piles.ovenIn, state.stations.oven.in, { columns: 2 });
    stack(piles.ovenOut, state.stations.oven.out, { columns: 2 });
    stack(piles.counter, state.stations.counter.in, { columns: 4 });
    stack(piles.cash, Array(Math.min(SHOWN, Math.ceil(state.cash / 5))).fill('bill'), { dy: 0.1, make: M.bill });
    syncCustomers(state, dt);
    stack(piles.seasonIn, state.stations.season.in, { dy: 0.17 });
    stack(piles.seasonOut, state.stations.season.out, { dy: 0.17 });
    stack(piles.packerIn, state.stations.packer.in, { dy: 0.17 });
    stack(piles.packerOut, state.stations.packer.out, { dy: 0.17 });
    stack(piles.wood, Array(state.wood).fill('wood'), { columns: 2 });
    for (const [id, object] of owned) object.visible = state.owned.includes(id);
    fire.scale.setScalar(state.owned.includes('wood') ? 1.2 : 1);
    syncShop(state);
    syncWorkers(state);

    const cooking = state.stations.oven.in.length > 0 && state.stations.oven.out.length < stage.limits.pile;
    fire.userData.spit.visible = cooking;
    fire.userData.spit.rotation.x = time * 3;
    fire.userData.flames.forEach((flame, i) => { flame.scale.y = flame.scale.x * (1.3 + Math.sin(time * 11 + i * 2) * 0.25); });
    if (state.stations.cutter.in.length) cutter.userData.blade.rotation.y += dt * 12;

    const hint = nextHint(state, stage);
    arrow.position.set(hint.x, 1.7 + Math.sin(time * 5) * 0.18, hint.z);
    arrow.visible = Math.hypot(p.x - hint.x, p.z - hint.z) > hint.r;

    focus.x += (p.x - focus.x) * (1 - Math.exp(-dt * 6));
    focus.z += (p.z - focus.z) * (1 - Math.exp(-dt * 6));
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
    const scale = Math.min((width / 2 - 28) / Math.abs(dx || 1), (height / 2 - 90) / Math.abs(dy || 1));
    return { x: width / 2 + dx * scale, y: height / 2 + dy * scale, angle: Math.atan2(dy, dx) };
  }

  return { sync, resize };
}
