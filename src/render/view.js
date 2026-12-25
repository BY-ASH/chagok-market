import * as THREE from '../../vendor/three/three.module.js';
import * as M from './models.js';
import * as P from './props.js';
import { kitFor } from './kit.js';
import { baseOf, sourcesOf, tinted, colorOf } from '../game/items.js';
import * as S from './signs.js';
import { createStack, createLoad, columns } from './stacks.js';
import { LOOKS, VIP, COATS, OUTFITS } from './outfits.js';
import { createNeighbor } from './neighbor.js';
import { createScenery } from './scenery.js';
import { createEffects } from './effects.js';
import { STYLES, readStyle } from '../data/styles.js';
import { readSkin } from '../data/skins.js';
import { nextHint } from '../game/hint.js';
import { available, remaining } from '../game/shop.js';
import { COUNTERS, MACHINES, bloomOf, linksOf, machinesOf } from '../game/stations.js';
import { feverOf, springOf } from '../game/events.js';
import { boost } from '../game/boost.js';
import { tableCount } from '../game/hall.js';
import { workerStats } from '../game/workers.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function createView(canvas, stage, style = {}) {
  const chosen = readStyle(style);
  const colors = Object.fromEntries(Object.entries(STYLES).map(([key, info]) => [key, info.colors[chosen[key]]]));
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
  if (stage.theme.night) { scene.background.set(0x1d2550); scene.fog.color.set(0x1d2550); }
  const camera = new THREE.PerspectiveCamera(45, 1, 1, 90);
  const offset = new THREE.Vector3(0, 22.5, 15.4);
  // 화면이 마당 밖 빈 땅을 많이 보여 주지 않도록 시선을 가둔다
  const look = (x, z) => [clamp(x, -3.6, 3.6), clamp(z, stage.bounds.minZ + 4, 1.5)];
  const focus = new THREE.Vector3();
  [focus.x, focus.z] = look(stage.start.x, stage.start.z);

  const night = stage.theme.night;
  scene.add(new THREE.HemisphereLight(night ? 0x8fa4ff : 0xeaf4ff, 0xc99a7a, night ? 1.05 : 1.75));
  const sun = new THREE.DirectionalLight(night ? 0xffc48a : 0xffe2bd, night ? 1.35 : 2.1);
  sun.position.set(-10, 16, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.radius = 4;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, far: 55 });
  scene.add(sun, sun.target);

  const add = (object, x = 0, z = 0, y = 0) => { object.position.set(x, y, z); scene.add(object); return object; };
  // 낚시터가 있는 쪽 (좌우를 바꾸면 +1)
  const water = stage.stations.fishing.x > 0 ? 1 : -1;
  createScenery(scene, water, colors, stage.theme, stage.stroll, stage.bounds);
  // 옆문 밖에 보이는 이전 가게
  const neighbor = stage.stroll ? createNeighbor(scene, stage, { colors, skin: readSkin(style.skin) }) : null;
  let zoom = 1;
  const hall = Boolean(stage.tables);
  const effects = createEffects(scene);

  const at = stage.stations;
  const words = stage.theme.pads;
  const owned = []; // 산 뒤에만 보이는 것
  const locked = (id, ...objects) => { for (const object of objects) { object.visible = false; owned.push([id, object]); } };
  const mark = (zone, icon, word) => add(S.floorMark(icon, word, zone.r * 1.85), zone.x, zone.z, 0.02);

  // 2단계는 낚시터 대신 창고, 나무 대신 숯가마
  const kit = kitFor(stage);
  const sources = sourcesOf(stage);
  const pools = sources.map(({ id }, i) => {
    const source = kit.source(stage, at[id], i);
    add(source.group, at[id].x, at[id].z);
    return source;
  });
  const cutter = add(kit.cutter(), at.cutter.x, at.cutter.z);
  // 긴 코스에만 있는 시설
  const extras = machinesOf(stage).filter((m) => !MACHINES.some((base) => base.id === m.id));
  const spinning = [];
  for (const m of extras) {
    const model = add(kit[m.id](), at[m.id].x, at[m.id].z);
    if (model.userData.blade) spinning.push([m.id, model.userData.blade]);
    mark(at[m.id].zone, Object.keys(m.makes)[0], words[m.id]);
  }
  const fire = add(kit.cooker(), at.oven.x, at.oven.z);
  add(kit.counter(), at.counter.x, at.counter.z);
  // 수레 정류장과 선로
  let cart = null;
  if (stage.cart) {
    add(P.rails(stage.cart));
    for (const stop of stage.cart) mark(stop, 'cart', words.cart);
    cart = add(P.minecart(), stage.cart[0].x, stage.cart[0].z);
  }
  add(M.trashBin(), at.trash.x, at.trash.z);
  for (const { id, item } of sources) mark(at[id].zone, item, words.gather);
  const takes = (id) => Object.keys(machinesOf(stage).find((m) => m.id === id).makes)[0];
  mark(at.cutter.zone, takes('cutter'), words.cutIn);
  mark(at.oven.zone, takes('oven'), words.oven);
  mark(at.counter.zone, 'grill', words.sell);
  mark(at.cash.zone, 'money', words.cash);
  mark(at.trash.zone, 'trash', words.trash);
  locked('season', add(kit.season(), at.season.x, at.season.z), mark(at.season.zone, takes('season'), words.seasonIn));
  locked('packer', add(kit.packer(), at.packer.x, at.packer.z), mark(at.packer.zone, 'grill', words.packIn));
  locked('packer', add(kit.box(), at.boxCounter.x, at.boxCounter.z), mark(at.boxCounter.zone, 'box', words.sellBox));
  locked('wood', add(kit.fuel(), at.tree.x, at.tree.z), mark(at.tree.zone, 'wood', words.chop));
  // belt3은 포장대 쪽, belt3c는 판매대 쪽 (같은 것을 사면 함께 생긴다)
  for (const [id, path] of Object.entries(stage.belts)) locked(id === 'belt3c' ? 'belt3' : id, add(M.belt(path)));
  const curves = Object.fromEntries(Object.entries(stage.belts).map(([id, path]) => {
    const curve = new THREE.CurvePath();
    for (let i = 0; i + 1 < path.length; i++) curve.add(new THREE.LineCurve3(new THREE.Vector3(path[i][0], 0.66, path[i][1]), new THREE.Vector3(path[i + 1][0], 0.66, path[i + 1][1])));
    return [id, curve];
  }));
  // [벨트, 보내는 곳, 쪽, 실리는 물건]
  const first = (id) => Object.values(machinesOf(stage).find((m) => m.id === id).makes)[0];
  const finalId = machinesOf(stage).filter((m) => m.id !== 'packer').at(-1).id;
  const riders = [...Object.entries(linksOf(stage)).map(([id, [from]]) => [id, from, 'out', first(from)]),
    ['belt3', finalId, 'out', 'grill'], ['belt3c', finalId, 'out', 'grill'], ['belt4', 'packer', 'out', 'box']]
    .map(([id, station, side, type]) => ({ id, station, side, type, left: 0, items: Array.from({ length: 9 }, () => add(M.item(tinted(stage, [type])[0]))) }));
  function ride(state, dt, time) {
    for (const r of riders) {
      const count = state.stations[r.station][r.side].length;
      // 최근에 물건이 있었으면 잠깐 더 흘려 보낸다
      const bought = r.id === 'belt3c' ? state.owned.includes('belt3') : state.owned.includes(r.id) && (r.id !== 'belt3' || state.owned.includes('packer'));
      r.left = bought && (count || r.before > count) ? 1.2 : r.left - dt;
      r.before = count;
      // 강화한 만큼 더 빨리, 더 많이 실려 간다
      const { load, machine } = boost(state);
      const shown = 2 + load * 2;
      const speed = 0.45 * machine;
      // 실린 것의 색은 그 시설에 남은 것을 따라간다
      const next = state.stations[r.station][r.side][0];
      r.items.forEach((mesh, i) => {
        if (next) mesh.geometry = M.itemGeometry(tinted(stage, [r.type]).find((type) => colorOf(type) === colorOf(next)) ?? r.type);
        mesh.visible = r.left > 0 && i < shown;
        if (mesh.visible) mesh.position.copy(curves[r.id].getPointAt((time * speed + i / shown) % 1));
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
    ...extras.flatMap(({ id }) => [[id, 'in', at[id].x - 0.8, at[id].z, 0.74], [id, 'out', at[id].x + 0.8, at[id].z, 0.74]]),
  ].map(([id, side, x, z, y]) => [id, side, water < 0 ? x : 2 * at[id].x - x, z, y])
    .map(([id, side, x, z, y]) => ({ id, side, x, z, y, draw: stackAt(x, z, y, onTable), label: null, text: '' }));

  const onCounter = (i) => [((i % 5) - 2) * 0.5, Math.floor(i / 15) * 0.16, ((Math.floor(i / 5) % 3) - 1) * 0.3];
  const counters = COUNTERS.map(({ id, want }) => ({ id, want, draw: stackAt(at[id].x, at[id].z, 0.74, onCounter, stage.limits.counter), label: null, text: '' }));
  const woodPile = stackAt(at.oven.x - water * 0.5, at.oven.z + 1.3, 0, columns(3, 0.3, 0.17));
  const cashPile = stackAt(at.cash.x, at.cash.z, 0, tower, 90);

  // 값이 바뀔 때만 표를 바꿔 단다
  function relabel(holder, key, make, x, y, z) {
    if (holder.text === key) return;
    holder.text = key;
    if (holder.label) scene.remove(holder.label);
    holder.label = key ? add(make(), x, z, y) : null;
  }

  // 식탁: 가진 것만 보이고, 그 위에 음식이나 치울 그릇이 놓인다
  const tables = (stage.tables ?? []).map((t) => ({
    t, model: add(M.diningTable(), t.x, t.z), dirty: add(M.dishes(), t.x, t.z),
    note: add(S.note('치우기'), t.x, t.z, 1.6), food: createStack(add(new THREE.Group(), t.x, t.z + 0.15, 0.82), (i) => [((i % 2) - 0.5) * 0.45, Math.floor(i / 2) * 0.14, 0], 6),
  }));
  function syncTables(state) {
    if (!hall) return;
    const count = tableCount(state, stage);
    tables.forEach((table, seat) => {
      table.model.visible = seat < count;
      table.dirty.visible = table.note.visible = state.tables[seat].dirty;
      const guest = state.customers.find((c) => c.seat === seat && c.eat !== undefined);
      table.food(guest ? Array(Math.min(6, guest.ordered ?? 2)).fill(guest.want) : []);
    });
  }

  const player = add(M.person(readSkin(style.skin).look), stage.start.x, stage.start.z);
  const playerLoad = createLoad(player);
  const harpoon = add(M.harpoon());
  harpoon.visible = false;
  const arrow = add(M.arrow());

  const customers = new Map();
  const leaving = [];
  function syncCustomers(state, dt) {
    const present = new Set(state.customers.map((c) => c.id));
    for (const [id, view] of customers) {
      if (present.has(id)) continue;
      // 다 산 손님은 기뻐서 폴짝 뛰고 돌아간다
      if (view.label) view.model.remove(view.label);
      effects.sparkle(view.model.position.x, 1.8, view.model.position.z, 6);
      leaving.push({ model: view.model, age: 0, side: view.side });
      customers.delete(id);
    }
    for (let i = leaving.length - 1; i >= 0; i--) {
      const gone = leaving[i];
      gone.age += dt;
      const p = gone.model.position;
      p.y = gone.age < 0.6 ? Math.abs(Math.sin(gone.age * 10)) * 0.45 : 0;
      if (gone.age > 0.6) { p.z += dt * 3.5; p.x += gone.side * dt * 1.5; gone.model.rotation.y = gone.side * 0.4; }
      M.animate(gone.model, dt, gone.age > 0.6);
      if (gone.age > 2) { scene.remove(gone.model); leaving.splice(i, 1); }
    }
    const places = { grill: 0, box: 0 };
    for (const data of state.customers) {
      const seat = hall ? stage.tables[data.seat] : null;
      const i = seat ? 0 : places[data.want]++;
      const side = (data.want === 'box' ? 1 : -1) * Math.sign(at.boxCounter.x - at.counter.x);
      const counter = at[data.want === 'box' ? 'boxCounter' : 'counter'];
      const x = seat ? seat.x : counter.x + side * i * 0.7;
      const z = seat ? seat.z - 0.95 : counter.z + 1.25 + i * 0.55;
      let view = customers.get(data.id);
      if (!view) {
        const door = seat ? (seat.x > 0 ? 1 : -1) : side;
        view = { model: add(M.person(data.vip ? VIP : LOOKS[data.look % LOOKS.length]), x + door * 3, z + (seat ? 0 : 2)), text: '', label: null, side: door };
        customers.set(data.id, view);
      }
      const p = view.model.position;
      const moving = Math.hypot(x - p.x, z - p.z) > 0.1;
      const ease = 1 - Math.exp(-dt * 7);
      p.x += (x - p.x) * ease;
      p.z += (z - p.z) * ease;
      view.model.rotation.y = moving ? Math.atan2(x - p.x, z - p.z) : seat ? 0 : -side * 0.55; // 얼굴이 보이게
      M.animate(view.model, dt, moving);
      // 줄마다 앞의 두 명까지 주문을 보여 준다
      const key = i < (stage.colors ? 4 : 2) && data.qty > 0 ? `${data.want}${data.color}${data.qty}${i}${data.hurry && (data.wait ?? 0) <= stage.hurry.seconds}${data.loyal}` : '';
      if (key === view.text) continue;
      view.text = key;
      if (view.label) view.model.remove(view.label);
      view.label = null;
      if (!key) continue;
      view.label = S.bubble(data.color ? `${data.want === 'box' ? 'box' : 'grill'}-${data.color}` : data.want, data.qty, data.vip, data.finale,
        data.hurry && (data.wait ?? 0) <= stage.hurry.seconds ? '급해요' : data.loyal ? '단골' : '');
      view.label.position.y = 2.1;
      if (i) view.label.scale.multiplyScalar(0.7);
      view.model.add(view.label);
    }
  }

  // 판 만큼 "+$" 가 떠오르고 돈이 돈 더미로 날아간다
  let earned = 0;
  let earnedAt = 'counter';
  let wait = 0;
  function cheer(state, dt, events) {
    for (const event of events) {
      const [name, want, paid, bonus, combo, fast] = event.split(':');
      if (name !== 'served') continue;
      earnedAt = want === 'box' ? 'boxCounter' : 'counter';
      // 식당은 돈 칸 위에 띄운다
      const place = hall ? at.cash : at[earnedAt];
      if (+bonus > 0) effects.float(S.popup(`${fast ? '빨라요! ' : ''}${+combo > 1 ? `${combo}연속 ` : ''}+$${bonus}`, '#ffe45c'), place.x, 2.9, place.z + 0.4);
      effects.fly('bill', new THREE.Vector3(place.x, 1.2, place.z), new THREE.Vector3(at.cash.x, 0.4, at.cash.z));
      wait = Math.min(wait, 0.05);
    }
    earned += Math.max(0, state.cash - cashSeen);
    cashSeen = state.cash;
    if ((wait -= dt) > 0 || !earned) return;
    const where = hall ? at.cash : at[earnedAt];
    effects.float(S.popup(`+$${earned}`, '#9dff8a'), where.x, 2.2, where.z);
    earned = 0;
    wait = 0.5;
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
      const old = tiles.get(item.id);
      if (old?.left === left && old.x === item.zone.x) continue;
      if (tiles.has(item.id)) dropTile(item.id);
      tiles.set(item.id, { left, x: item.zone.x, mesh: add(S.shopMark(item.name, `$${left}`, item.zone.r * 1.9), item.zone.x, item.zone.z, 0.04) });
    }
  }

  const workers = new Map();
  function syncWorkers(state, dt, time) {
    for (const worker of state.workers) {
      let view = workers.get(worker.hire);
      if (view && view.role !== worker.role) { scene.remove(view.model); view = null; }
      if (!view) {
        const model = add(M.person({ coat: COATS[worker.role], ...OUTFITS[worker.role] }), worker.x, worker.z);
        model.scale.setScalar(0.88);
        workers.set(worker.hire, view = { model, load: createLoad(model), role: worker.role });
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
  let cashSeen = 0;
  let puff = 0;
  const hand = new THREE.Vector3();
  // 플레이어 짐이 늘거나 줄면 가까운 작업대와 손 사이로 물건이 날아간다
  function toss(state) {
    const p = state.player;
    const near = Object.values(stage.stations)
      .flatMap((s) => [s.zone, s.in, s.out, s.wood].filter(Boolean))
      .concat(stage.tables ?? [])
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

  let stockSeen = {};
  function sync(state, dt, events = []) {
    time += dt;
    const p = state.player;
    const moving = p.x !== last.x || p.z !== last.z;
    last.x = p.x;
    last.z = p.z;
    player.position.set(p.x, 0, p.z);
    facing = p.dir;

    const fishing = state.stations.fishing.timer / stage.times.catch;
    harpoon.visible = stage.id === 'fish' && fishing > 0;
    if (harpoon.visible) {
      facing = water * Math.PI / 2;
      const reach = Math.sin(fishing * Math.PI);
      harpoon.position.set(p.x + water * (0.7 + reach * 1.6), 0.9 - reach * 0.7, p.z);
      harpoon.rotation.z = -water * (Math.PI / 2 + reach * 0.5);
    }
    // 방향은 부드럽게 돈다
    const turn = Math.atan2(Math.sin(facing - player.rotation.y), Math.cos(facing - player.rotation.y));
    player.rotation.y += turn * Math.min(1, dt * 14);
    const holding = playerLoad(p.carry, time, moving);
    M.animate(player, dt, moving, holding);
    if (harpoon.visible) player.userData.arms[1].rotation.x = -1.2 - Math.sin(fishing * Math.PI) * 1.1;

    for (const pool of pools) pool.swim?.(time);
    if (cart) {
      // 타고 있으면 따라오고, 아니면 가까운 정류장에서 기다린다
      const near = stage.cart.reduce((a, b) => (Math.hypot(p.x - b.x, p.z - b.z) < Math.hypot(p.x - a.x, p.z - a.z) ? b : a));
      cart.position.set(state.ride ? p.x : near.x, 0, state.ride ? p.z : near.z);
      player.position.y = state.ride ? 0.55 : 0;
    }
    syncTables(state);
    toss(state);
    ride(state, dt, time);
    const limit = stage.limits.pile;
    for (const pile of piles) {
      const items = state.stations[pile.id][pile.side];
      pile.draw(items);
      relabel(pile, items.length ? `${items.length}` : '', () => S.countLabel(items.length, items.length >= limit), pile.x, pile.y + 0.9 + Math.ceil(items.length / 6) * 0.15, pile.z);
    }
    for (const counter of counters) {
      const items = state.stations[counter.id].in;
      counter.draw(items);
      const shown = counter.id === 'counter' || state.owned.includes('packer') ? `${items.length}` : '';
      // 색이 있는 가게는 색마다 몇 개인지 보여 준다
      const counts = stage.colors?.map((color) => items.filter((one) => colorOf(one) === color).length);
      relabel(counter, shown && `${shown}:${counts}`, () => (counts ? S.colorLabel(counter.want, counts) : S.stockLabel(counter.want, items.length)), at[counter.id].x, 1.5, at[counter.id].z);
    }
    woodPile(Array(state.wood).fill('wood'));
    cashPile(Array(Math.min(90, Math.ceil(state.cash / 10))).fill('bill'));

    syncCustomers(state, dt);
    // 방금 팔린 판매대를 기억해 그 위에 글자를 띄운다
    for (const { id } of COUNTERS) {
      const count = state.stations[id].in.length;
      if (count < stockSeen[id]) earnedAt = id;
      stockSeen[id] = count;
    }
    cheer(state, dt, events);
    // 작살 연사 중에는 반짝인다
    if (state.skill.active > 0 && Math.random() < dt * 14) effects.sparkle(p.x, 1.2, p.z, 1);
    for (const [id, object] of owned) object.visible = state.owned.includes(id);
    fire.scale.setScalar(state.owned.includes('wood') ? 1.2 : 1);
    syncShop(state);
    syncWorkers(state, dt, time);

    const cooking = (state.stations.oven.in.length > 0 || state.stations.oven.batch.length > 0) && state.stations.oven.out.length < limit;
    // 갓 구운 빵이 있으면 반짝인다
    if (state.stations.oven.fresh > 0 && Math.random() < dt * 10) effects.sparkle(at.oven.x, 1.2, at.oven.z + 1.3, 1);
    fire.userData.spit.visible = cooking;
    fire.userData.spit.rotation.x = time * 5;
    fire.userData.flames.forEach((flame, i) => { flame.scale.y = flame.scale.x * (1.3 + Math.sin(time * 11 + i * 2) * 0.25); });
    if (state.stations.cutter.in.length && cutter.userData.blade) cutter.userData.blade.rotation.z += dt * (stage.id === 'bakery' ? 2.5 : 18);
    for (const [id, blade] of spinning) if (state.stations[id].in.length) blade.rotation.y += dt * 4;
    // 꽃밭, 온천, 불꽃놀이
    const bloom = bloomOf(state, stage);
    if (bloom && Math.random() < dt * 12) effects.sparkle(at[bloom].zone.x, 0.8, at[bloom].zone.z - 1, 2);
    if (springOf(state, stage, true) && Math.random() < dt * 6) effects.smoke(at.tree.zone.x + (Math.random() - 0.5) * 6, 0.3, at.tree.zone.z);
    if (feverOf(state, stage) && Math.random() < dt * 8) effects.sparkle(p.x + (Math.random() - 0.5) * 10, 3 + Math.random() * 2, p.z - 4 + Math.random() * 4, 8);
    fire.userData.light.intensity = 4.5 + Math.sin(time * 13) * 0.8 + Math.sin(time * 7) * 0.6;
    if ((puff -= dt) <= 0) {
      puff = cooking ? 0.18 : 0.7;
      effects.smoke(at.oven.x, 1.6, at.oven.z);
    }
    // 살 수 있는 칸은 숨 쉬듯 커졌다 작아진다
    for (const item of available(state, stage)) {
      const tile = tiles.get(item.id);
      tile.mesh.scale.setScalar(1 + (state.money >= remaining(state, item) ? 0.09 : 0.02) * Math.sin(time * 4));
    }
    effects.update(dt, focus);

    const hint = nextHint(state, stage);
    arrow.position.set(hint.x, 1.7 + Math.sin(time * 5) * 0.18, hint.z);
    arrow.visible = Math.hypot(p.x - hint.x, p.z - hint.z) > hint.r;

    if (spotlight && (spotlight.left -= dt) <= 0) spotlight = null;
    // 문밖에 나가면 이전 가게가 보이게 물러나서 비춘다
    const side = stage.stroll ? Math.sign(stage.stroll.door.x) : 0;
    const outside = side !== 0 && p.x * side > stage.bounds.maxX + 0.5;
    if (outside) arrow.visible = false;
    neighbor?.update(dt, time, p);
    zoom += ((outside ? 1.55 : 1) - zoom) * (1 - Math.exp(-dt * 3));
    const [x, z] = outside ? [stage.stroll.offset.x * 0.84, 0] : look(spotlight?.x ?? p.x, spotlight?.z ?? p.z);
    const ease = 1 - Math.exp(-dt * (spotlight ? 4 : 6));
    focus.x += (x - focus.x) * ease;
    focus.z += (z - focus.z) * ease;
    camera.position.copy(focus).addScaledVector(offset, zoom);
    camera.lookAt(focus);
    scene.fog.near = 30 * zoom;
    scene.fog.far = 52 * zoom;
    // 해(그림자)는 보는 곳을 따라다닌다
    sun.position.set(focus.x - 10, 16, 8);
    sun.target.position.set(focus.x, 0, 0);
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

  // 화면에서 누른 곳이 마당의 어디인지, 그리고 그 자리에 고리 표시
  const ray = new THREE.Raycaster();
  const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hit = new THREE.Vector3();
  function ground(clientX, clientY) {
    const box = canvas.getBoundingClientRect();
    ray.setFromCamera({ x: ((clientX - box.left) / box.width) * 2 - 1, y: 1 - ((clientY - box.top) / box.height) * 2 }, camera);
    return ray.ray.intersectPlane(floor, hit) ? { x: hit.x, z: hit.z } : null;
  }
  const flag = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.42, 28), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }));
  flag.rotation.x = -Math.PI / 2;
  flag.visible = false;
  scene.add(flag);
  function marker(target) {
    flag.visible = Boolean(target);
    if (!target) return;
    flag.position.set(target.x, 0.06, target.z);
    flag.scale.setScalar(1 + Math.sin(time * 8) * 0.1);
  }

  return { sync, resize, ground, marker, info: () => ({ ...renderer.info.render }), spotlight(x, z) { spotlight = { x, z, left: 1.4 }; } };
}
