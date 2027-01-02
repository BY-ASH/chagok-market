// 바닥과 마당 둘레의 꾸밈
import { t } from '../i18n.js';
import * as THREE from '../../vendor/three/three.module.js';
import { part, block, merge, solid, painted, mat } from './shapes.js';

// 늘 같은 무늬가 나오는 난수
function seeded(seed) {
  return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
}

function canvasTexture(size, draw, repeatX, repeatY) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d'), size);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.anisotropy = 4;
  return map;
}

function planks(c, size) {
  const random = seeded(7);
  const h = size / 8;
  for (let row = 0; row < 8; row++) {
    // 널 길이의 합을 그림 폭에 맞춰 이음새가 보이지 않게 한다
    const widths = [0.5 + random() * 0.3, 0.5 + random() * 0.3];
    const total = widths[0] + widths[1];
    let x = random() * size;
    for (const part of widths) {
      const w = (part / total) * size;
      const light = 63 + random() * 7;
      const y = row * h;
      const grain = [0, 1, 2].map(() => y + 8 + random() * (h - 16));
      for (const left of [x - size, x, x + size]) { // 가장자리에서 반대편으로 이어진다
        c.fillStyle = `hsl(28, 45%, ${light}%)`;
        c.fillRect(left, y, w, h);
        c.strokeStyle = `hsla(24, 40%, ${light - 16}%, .45)`;
        c.lineWidth = 1.5;
        for (const g of grain) {
          c.beginPath();
          c.moveTo(left + 8, g);
          c.bezierCurveTo(left + w * 0.3, g - 5, left + w * 0.6, g + 5, left + w - 8, g);
          c.stroke();
        }
        c.fillStyle = 'rgba(70,40,20,.45)';
        c.fillRect(left, y, 3, h);
        for (const dx of [10, w - 10]) { c.beginPath(); c.arc(left + dx, y + h / 2, 3, 0, 7); c.fill(); }
      }
      x = (x + w) % size;
    }
    c.fillStyle = 'rgba(70,40,20,.5)';
    c.fillRect(0, row * h, size, 3);
  }
}

function snow(c, size) {
  const random = seeded(11);
  c.fillStyle = '#f2f7fd';
  c.fillRect(0, 0, size, size);
  for (let i = 0; i < 260; i++) {
    const x = random() * size;
    const y = random() * size;
    const r = 2 + random() * 16;
    const shade = c.createRadialGradient(x, y, 0, x, y, r);
    shade.addColorStop(0, random() < 0.5 ? 'rgba(186,210,236,.45)' : 'rgba(255,255,255,.9)');
    shade.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = shade;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

function floor(scene, map, w, d, x, z, y, tint = 0xffffff) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map, color: tint, roughness: 0.95 }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  scene.add(mesh);
}

const at = (parent, child, x, z, scale = 1, turn = 0) => {
  child.position.set(x, 0, z);
  child.scale.setScalar(scale);
  child.rotation.y = turn;
  parent.add(child);
};

export function pine() {
  const g = new THREE.Group();
  part(g, 'tube', 0x7a543a, [0.34, 0.6, 0.34], [0, 0.3, 0]);
  [[1.9, 0.9], [1.5, 1.5], [1.05, 2.1]].forEach(([w, y], i) => {
    part(g, 'cone', [0x3e8f6a, 0x49a077, 0x55ad81][i], [w, 1, w], [0, y, 0]);
    part(g, 'torus', 0xffffff, [w * 0.82, w * 0.82, 0.9], [0, y - 0.43, 0]).rotation.x = Math.PI / 2;
    part(g, 'cone', 0xffffff, [w * 0.48, 0.34, w * 0.48], [0, y + 0.36, 0]);
  });
  part(g, 'ball', 0xffffff, [0.22, 0.22, 0.22], [0, 2.62, 0]);
  return g;
}

function roundTree() {
  const g = new THREE.Group();
  part(g, 'tube', 0x7a543a, [0.32, 1, 0.32], [0, 0.5, 0]);
  for (const [x, y, z, w] of [[0, 1.5, 0, 1.6], [-0.5, 1.2, 0.2, 1], [0.55, 1.25, -0.1, 1.05]]) part(g, 'ball', 0x5c9e4a, [w, w * 0.85, w], [x, y, z]);
  for (const [x, y, z] of [[0.4, 1.8, 0.5], [-0.5, 1.5, 0.6], [0.1, 1.3, 0.75]]) part(g, 'bead', 0xe8574d, [0.18, 0.18, 0.18], [x, y, z]);
  return g;
}

function hay() {
  const g = new THREE.Group();
  part(g, 'tube', 0xe0b23c, [1, 0.8, 1], [0, 0.45, 0]).rotation.z = Math.PI / 2;
  for (const x of [-0.2, 0.2]) part(g, 'torus', 0xb98a2a, [1.02, 1.02, 0.6], [x, 0.45, 0]).rotation.y = Math.PI / 2;
  return g;
}

function snowman() {
  const g = new THREE.Group();
  part(g, 'ball', 0xffffff, [0.95, 0.85, 0.95], [0, 0.4, 0]);
  part(g, 'ball', 0xffffff, [0.66, 0.62, 0.66], [0, 1, 0]);
  for (const x of [-0.11, 0.11]) part(g, 'ball', 0x2b2024, [0.08, 0.09, 0.05], [x, 1.1, 0.31]);
  part(g, 'cone', 0xff8c2a, [0.12, 0.3, 0.12], [0, 0.99, 0.43]).rotation.x = Math.PI / 2;
  part(g, 'torus', 0xe8574d, [0.56, 0.56, 1.3], [0, 0.75, 0]).rotation.x = Math.PI / 2;
  part(g, 'tube', 0x3b4a63, [0.42, 0.3, 0.42], [0, 1.4, 0]);
  part(g, 'tube', 0x3b4a63, [0.66, 0.05, 0.66], [0, 1.26, 0]);
  return g;
}

function barrel() {
  const g = new THREE.Group();
  part(g, 'ball', 0xa9713f, [0.82, 1.15, 0.82], [0, 0.45, 0]);
  part(g, 'tube', 0x8a5a33, [0.62, 0.1, 0.62], [0, 0.95, 0]);
  for (const y of [0.25, 0.68]) part(g, 'torus', 0x5d6b7a, [0.77, 0.77, 0.6], [0, y, 0]).rotation.x = Math.PI / 2;
  return g;
}

function crate() {
  const g = new THREE.Group();
  block(g, 0xc18a54, [0.8, 0.66, 0.8], [0, 0.33, 0], 0.07);
  for (const y of [0.12, 0.54]) block(g, 0x8a5c39, [0.84, 0.1, 0.84], [0, y, 0], 0.03);
  for (const x of [-0.18, 0.2]) part(g, 'ball', 0x6fa8dc, [0.34, 0.16, 0.22], [x, 0.7, x]);
  return g;
}

function drift() {
  const g = new THREE.Group();
  for (const [x, z, s] of [[0, 0, 1.3], [0.7, 0.2, 0.8], [-0.6, 0.25, 0.7]]) part(g, 'ball', 0xffffff, [s, s * 0.45, s * 0.8], [x, 0, z]);
  return g;
}

function post(color = 0xa7744c) {
  const g = new THREE.Group();
  block(g, color, [0.34, 0.86, 0.34], [0, 0.43, 0], 0.09);
  part(g, 'bead', 0xffffff, [0.42, 0.22, 0.42], [0, 0.88, 0]);
  block(g, 0x8a5c39, [0.56, 0.1, 0.12], [0, 0.55, 0], 0.03);
  return g;
}

function cabin() {
  const g = new THREE.Group();
  block(g, 0xb87a4b, [2.6, 1.5, 1.9], [0, 0.75, 0], 0.1);
  for (const y of [0.3, 0.75, 1.2]) block(g, 0x955f38, [2.66, 0.06, 1.96], [0, y, 0], 0.02);
  for (const side of [-1, 1]) {
    block(g, 0xd9584c, [1.75, 0.18, 2.3], [side * 0.7, 1.95, 0], 0.07).rotation.z = -side * 0.6;
    block(g, 0xffffff, [1.3, 0.12, 2.34], [side * 0.56, 2.15, 0], 0.06).rotation.z = -side * 0.6;
  }
  block(g, 0x6b4128, [0.55, 0.9, 0.08], [-0.5, 0.45, 0.96], 0.05);
  block(g, 0xffe08a, [0.6, 0.5, 0.08], [0.6, 0.85, 0.96], 0.05);
  block(g, 0x8a5c39, [0.05, 0.5, 0.1], [0.6, 0.85, 0.97], 0.01);
  block(g, 0x8b929e, [0.35, 0.8, 0.35], [0.75, 2.35, -0.4], 0.08);
  return g;
}

function signboard(title, color = 0x8a5a35) {
  const g = new THREE.Group();
  for (const x of [-1.7, 1.7]) g.add(solid((() => { const p = new THREE.Group(); block(p, 0x7c5433, [0.22, 1.9, 0.22], [x, 0.95, 0], 0.07); return p; })()));
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const c = canvas.getContext('2d');
  c.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
  c.fillRect(0, 0, 512, 160);
  c.strokeStyle = '#ffd76a';
  c.lineWidth = 12;
  c.strokeRect(12, 12, 488, 136);
  c.fillStyle = '#fff6df';
  c.font = 'bold 86px system-ui';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(t(title), 256, 86, 440);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.1, 0.14), [0, 0, 0, 0, 1, 0].map((front) => (front ? new THREE.MeshStandardMaterial({ map }) : mat(color))));
  board.position.set(0, 1.75, 0);
  board.rotation.x = -0.45; // 위에서 봐도 읽히게 눕힌다
  board.castShadow = true;
  g.add(board);
  return g;
}

// 마당: 가로 ±8, 세로 -12.5 ~ 11.5. 걸어 다니는 곳 밖에만 꾸민다
// 산장: 주방과 홀을 가르는 낮은 벽과 홀의 깔개, 뒤쪽의 산
function lodge(scene, deep = 0) {
  floor(scene, canvasTexture(64, (c, n) => {
    c.fillStyle = '#a8483c';
    c.fillRect(0, 0, n, n);
    c.fillStyle = '#b85a4a';
    c.fillRect(0, 0, n / 2, n / 2);
    c.fillRect(n / 2, n / 2, n / 2, n / 2);
  }, 8, 3.5), 15.4, 7.2, 0, 4.4, 0);
  const g = new THREE.Group();
  // 배식대와 돈 칸 자리는 비워 둔다
  for (const [from, to] of [[-7.9, -5.4], [-1.8, -0.6], [3, 5]]) {
    block(g, 0x8a5c39, [to - from, 0.5, 0.24], [(from + to) / 2, 0.25, -1.3], 0.07);
    block(g, 0xd9a066, [to - from + 0.1, 0.1, 0.34], [(from + to) / 2, 0.54, -1.3], 0.04);
  }
  for (const [x, z, s] of [[-13, -18, 1.4], [-4, -21, 1.9], [7, -19, 1.6], [15, -15, 1.1]]) {
    part(g, 'cone', 0x7d8fb0, [7 * s, 5 * s, 6 * s], [x, 2.5 * s, z - deep]);
    part(g, 'cone', 0xffffff, [2.8 * s, 2 * s, 2.45 * s], [x, 4.03 * s, z - deep]);
  }
  scene.add(solid(g));
}

// 이전 가게의 마당: 바닥, 울타리, 간판. open은 터놓는 쪽(+1 또는 -1)
export function createYard(parent, title, style = {}, open = 1, deep = 0) {
  floor(parent, canvasTexture(512, planks, 3, 4.5), 16, 24 + deep, 0, -0.5 - deep / 2, -0.008, style.floor);
  const deco = new THREE.Group();
  for (let x = -8; x <= 8.01; x += 0.55) at(deco, post(style.fence), x, -12.6 - deep);
  for (let z = -12.05 - deep; z <= 11.5; z += 0.55) at(deco, post(style.fence), -open * 8.05, z);
  parent.add(solid(deco));
  const sign = signboard(title, style.sign);
  sign.position.set(0, 0, -12.9 - deep);
  parent.add(sign);
}

// 옆문 밖 통로와 구경 마루
export function createWalk(scene, stroll, style = {}) {
  const side = -Math.sign(stroll.door.x);
  const deco = new THREE.Group();
  for (const r of stroll.walk) floor(scene, canvasTexture(512, planks, r.hw / 2, r.hd / 2), r.hw * 2 + 0.6, r.hd * 2 + 0.6, r.x, r.z, 0, style.floor);
  const [path, deck] = stroll.walk;
  for (let x = Math.abs(path.x) - path.hw + 0.3; x <= Math.abs(deck.x) - deck.hw; x += 0.55) {
    for (const z of [path.z - path.hd - 0.35, path.z + path.hd + 0.35]) at(deco, post(style.fence), -side * x, z);
  }
  // 마루 끝 난간
  for (let z = deck.z - deck.hd - 0.3; z <= deck.z + deck.hd + 0.3; z += 0.55) at(deco, post(style.fence), deck.x - side * (deck.hw + 0.35), z);
  scene.add(solid(deco));
}

// 동굴: 바위 벽과 석순, 빛나는 수정
function cave(scene) {
  floor(scene, canvasTexture(256, (c, n) => {
    const random = seeded(5);
    c.fillStyle = '#6d6478';
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < 90; i++) {
      c.fillStyle = `rgba(${random() < 0.5 ? '40,34,52' : '150,140,165'},.35)`;
      c.beginPath();
      c.ellipse(random() * n, random() * n, 4 + random() * 16, 3 + random() * 9, random() * 3, 0, 7);
      c.fill();
    }
  }, 4, 6), 16, 28, 0, -2.5, -0.004);
  const g = new THREE.Group();
  const random = seeded(9);
  for (let z = -16; z <= 10; z += 1.7) for (const x of [-9.6, 9.6]) {
    const s = 1.4 + random() * 1.6;
    part(g, 'bead', 0x55495f, [s, s * 1.4, s], [x + random() - 0.5, s * 0.4, z]);
    if (random() < 0.3) part(g, 'cone', [0xe8434f, 0x3f86e8, 0x35b866][Math.floor(random() * 3)], [0.35, 1, 0.35], [x * 0.9, 0.5, z + 0.6]);
  }
  for (let x = -9; x <= 9; x += 1.6) { const s = 1.6 + random() * 1.8; part(g, 'bead', 0x4c4256, [s, s * 1.5, s], [x, s * 0.4, -17.6 - random()]); }
  scene.add(solid(g));
}

// 언덕: 풀밭과 꽃, 먼 풍차 언덕
function hill(scene, deep = 0) {
  floor(scene, canvasTexture(256, (c, n) => {
    const random = seeded(13);
    c.fillStyle = '#8fc16a';
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < 220; i++) {
      c.fillStyle = ['#7ab357', '#a3d17c', '#f7f0a0', '#f3a8c0'][Math.floor(random() * random() * 4)];
      c.beginPath();
      c.arc(random() * n, random() * n, 1 + random() * 3, 0, 7);
      c.fill();
    }
  }, 14, 14), 90, 90, 0, 0, -0.025);
  const g = new THREE.Group();
  for (const [x, z, s] of [[-14, -18, 1.5], [-3, -22, 2.1], [10, -20, 1.7], [17, -13, 1.1]]) part(g, 'ball', 0x79b35a, [9 * s, 4 * s, 7 * s], [x, 0, z - deep]);
  scene.add(solid(g));
}

export function createScenery(scene, water = -1, style = {}, theme = {}, stroll = null, bounds = null) {
  const door = stroll ? Math.sign(stroll.door.x) : 0;
  const blocked = (x) => door !== 0 && x * door > 8.5; // 문밖에는 꾸밈을 두지 않는다
  // 마당이 뒤로 더 깊으면 그만큼 늘린다
  const deep = Math.max(0, -11 - (bounds?.minZ ?? -11));
  floor(scene, canvasTexture(512, snow, 14, 14), 90, 90, 0, 0, -0.03, theme.scene === 'cave' ? 0x6a5f78 : 0xffffff);
  floor(scene, canvasTexture(512, planks, 3, 4.5), 16, 24 + deep, 0, -0.5 - deep / 2, -0.01, style.floor);

  const deco = new THREE.Group();
  const back = -12.6 - deep;
  const winter = !['cave', 'hill'].includes(theme.scene); // 눈 꾸밈은 눈 오는 가게만
  const far = (z) => (z < -10.9 ? z - deep : z); // 뒤쪽 꾸밈은 마당이 깊은 만큼 물린다
  for (let x = -8; x <= 8.01; x += 0.55) at(deco, post(style.fence), x, back);
  for (let z = back + 0.55; z <= 11.5; z += 0.55) {
    for (const side of [-water, water]) {
      if (winter && side === water && z >= -10.8 && z <= -5.2) continue; // 낚시터 자리
      if (side === door && Math.abs(z - stroll.door.z) < 1) continue; // 옆문
      at(deco, post(style.fence), side * 8.05, z);
    }
  }
  if (winter) {
    [[-10, -12], [-7.5, -15], [-3.5, -15.5], [3.5, -15.5], [7.5, -14.5], [10.5, -12.5], [10.4, -6], [10.2, 1], [10.8, 8], [-10.6, -1.5], [-10.2, 3.5], [-10.8, 9], [-5, 13.5], [5.5, 13.8], [12.5, -2], [-12.5, -8]]
      .forEach(([x, z], i) => { if (!blocked(x)) at(deco, pine(), x, far(z), 0.9 + (i % 3) * 0.18, i); });
    if (!blocked(-9.3)) at(deco, snowman(), -9.3, 6, 1.2, 1.1);
    if (!blocked(9.2)) at(deco, snowman(), 9.2, -9.5, 0.9, -0.9);
    [[9, -2], [9.2, -0.9], [-9, -0.2], [2.9, -13.3], [-3, -13.3]].forEach(([x, z], i) => { if (!blocked(x)) at(deco, barrel(), x, far(z), 1, i); });
    [[9.1, 4], [9.1, 5], [-9.1, 8], [-3.9, -13.4]].forEach(([x, z], i) => { if (!blocked(x)) at(deco, crate(), x, far(z), 1, i * 0.7); });
    [[-9, -11], [9, 9.5], [-8.9, 2], [5, -13.4], [-6, -13.2], [8.9, -5], [-9.4, 11], [3, 12.8], [-2.5, 13]]
      .forEach(([x, z], i) => { if (!blocked(x)) at(deco, drift(), x, far(z), 0.8 + (i % 3) * 0.25, i); });
    if (!deep) at(deco, cabin(), 6.6, -14.4, 1, -0.15);
    if (!blocked(-10.8)) at(deco, cabin(), -10.8, -5.8, 1, Math.PI / 2 - 0.2);
  }
  // 언덕: 둥근 과일나무와 건초
  if (theme.scene === 'hill') {
    [[-10, -12], [-7.5, -15], [-3.5, -15.5], [3.5, -15.5], [8, -14], [10.5, -10], [10.4, -3], [10.6, 6], [-10.6, -1.5], [-10.4, 6], [-6, 13.5], [6, 13.8]]
      .forEach(([x, z], i) => { if (!blocked(x)) at(deco, roundTree(), x, far(z), 0.9 + (i % 3) * 0.2, i); });
    [[9.2, -5.5], [9.6, 2.5], [-9.4, 1.5], [-9.2, -10]].forEach(([x, z], i) => { if (!blocked(x)) at(deco, hay(), x, far(z), 1, i * 0.8); });
  }
  const still = new THREE.Mesh(merge(deco), painted);
  still.castShadow = still.receiveShadow = true;
  scene.add(still);

  if (theme.scene === 'lodge') lodge(scene, deep);
  if (theme.scene === 'cave') cave(scene);
  if (theme.scene === 'hill') hill(scene, deep);

  const sign = signboard(theme.title ?? '차곡상회', style.sign);
  sign.position.set(0, 0, back - 0.3);
  scene.add(sign);

  // 마당 위를 가로지르는 전등 줄 (뒤쪽 울타리)
  const bulbs = new THREE.Group();
  const colors = [0xffd35a, 0xff7a6b, 0x6bd5ff, 0x9dff85];
  for (let i = 0; i <= 26; i++) {
    const x = -7.8 + i * 0.6;
    part(bulbs, 'ball', colors[i % 4], [0.17, 0.2, 0.17], [x, 1.25 - Math.sin((i % 6.5) / 6.5 * Math.PI) * 0.25, back + 0.15]);
  }
  scene.add(new THREE.Mesh(merge(bulbs), new THREE.MeshBasicMaterial({ vertexColors: true })));
}

