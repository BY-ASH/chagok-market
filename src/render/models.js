import * as THREE from '../../vendor/three/three.module.js';

const materials = new Map();
export function mat(color, extra = {}) {
  const key = color + JSON.stringify(extra);
  if (!materials.has(key)) materials.set(key, new THREE.MeshLambertMaterial({ color, ...extra }));
  return materials.get(key);
}

const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  ball: new THREE.SphereGeometry(0.5, 14, 10),
  tube: new THREE.CylinderGeometry(0.5, 0.5, 1, 12),
  cone: new THREE.ConeGeometry(0.5, 1, 10),
};

function part(parent, shape, color, [w, h, d], [x, y, z], extra) {
  const mesh = new THREE.Mesh(G[shape], mat(color, extra));
  mesh.scale.set(w, h, d);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

// 여러 도형을 색까지 담은 하나의 모양으로 합친다 (그리기 횟수를 줄인다)
function merge(group) {
  group.updateMatrixWorld(true);
  const position = [];
  const normal = [];
  const color = [];
  group.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const geometry = mesh.geometry.toNonIndexed().applyMatrix4(mesh.matrixWorld);
    position.push(...geometry.attributes.position.array);
    normal.push(...geometry.attributes.normal.array);
    const c = mesh.material.color;
    for (let i = 0; i < geometry.attributes.position.count; i++) color.push(c.r, c.g, c.b);
    geometry.dispose();
  });
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  merged.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  return merged;
}
const painted = new THREE.MeshLambertMaterial({ vertexColors: true });

export function instances(geometry, capacity, shadow = false) {
  const mesh = new THREE.InstancedMesh(geometry, painted, capacity);
  mesh.count = 0;
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

const FISH_COLOR = { fish: 0x6fa8dc, cut: 0xf4a9a0, sea: 0xd9645a, grill: 0xd9822b, seagrill: 0xb8432a };

function itemParts(type) {
  const g = new THREE.Group();
  if (type === 'wood') {
    part(g, 'tube', 0x8a5a3b, [0.17, 0.55, 0.17], [0, 0.085, 0]).rotation.z = Math.PI / 2;
  } else if (type === 'bill') {
    part(g, 'box', 0x4ccf5a, [0.55, 0.09, 0.3], [0, 0.045, 0]);
    part(g, 'box', 0xd9ffd2, [0.14, 0.096, 0.14], [0, 0.046, 0]);
  } else if (type === 'box' || type === 'seabox') {
    part(g, 'box', type === 'box' ? 0xc99a5b : 0x9b3b30, [0.55, 0.16, 0.4], [0, 0.08, 0]);
    part(g, 'box', 0xfff3d6, [0.12, 0.17, 0.42], [0, 0.085, 0]);
  } else {
    const color = FISH_COLOR[type];
    part(g, 'ball', color, [0.6, 0.18, 0.28], [0, 0.09, 0]);
    if (type !== 'cut' && type !== 'sea') {
      part(g, 'cone', color, [0.22, 0.2, 0.1], [-0.36, 0.09, 0]).rotation.z = -Math.PI / 2;
      part(g, 'ball', 0x222222, [0.05, 0.05, 0.05], [0.18, 0.15, 0.1]);
    }
    if (type === 'grill' || type === 'seagrill') {
      for (const x of [-0.08, 0.08]) part(g, 'box', 0x6b3410, [0.04, 0.03, 0.24], [x, 0.175, 0]);
    }
  }
  return g;
}

const geometries = new Map();
export function itemGeometry(type) {
  if (!geometries.has(type)) geometries.set(type, merge(itemParts(type)));
  return geometries.get(type);
}
export const item = (type) => {
  const mesh = new THREE.Mesh(itemGeometry(type), painted);
  mesh.castShadow = true;
  return mesh;
};

// 팔다리가 어깨·골반에서 움직이는 캐릭터
export function person(coat, hood, hat = null) {
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);
  const joint = (x, y) => { const p = new THREE.Group(); p.position.set(x, y, 0); body.add(p); return p; };
  const legs = [-0.15, 0.15].map((x) => {
    const leg = joint(x, 0.38);
    part(leg, 'box', 0x4a3426, [0.18, 0.34, 0.2], [0, -0.17, 0]);
    part(leg, 'ball', 0x2f2119, [0.22, 0.16, 0.34], [0, -0.33, 0.05]);
    return leg;
  });
  part(body, 'tube', coat, [0.6, 0.55, 0.5], [0, 0.62, 0]);
  part(body, 'ball', 0xffffff, [0.66, 0.16, 0.56], [0, 0.37, 0]);
  part(body, 'box', 0x3a2a1e, [0.62, 0.07, 0.52], [0, 0.52, 0]);
  part(body, 'ball', hood, [0.62, 0.6, 0.6], [0, 1.14, -0.03]);
  part(body, 'ball', 0xffffff, [0.48, 0.46, 0.2], [0, 1.12, 0.2]);
  part(body, 'ball', 0xf6c9a4, [0.36, 0.36, 0.2], [0, 1.11, 0.25]);
  for (const x of [-0.08, 0.08]) part(body, 'ball', 0x222222, [0.05, 0.07, 0.04], [x, 1.14, 0.35]);
  for (const x of [-0.12, 0.12]) part(body, 'ball', 0xf29a8a, [0.07, 0.05, 0.03], [x, 1.07, 0.34]);
  if (hat !== null) part(body, 'ball', hat, [0.22, 0.22, 0.22], [0, 1.46, -0.03]);
  const arms = [-0.36, 0.36].map((x) => {
    const arm = joint(x, 0.84);
    part(arm, 'ball', coat, [0.17, 0.44, 0.19], [0, -0.19, 0]);
    part(arm, 'ball', 0x4a3426, [0.15, 0.15, 0.15], [0, -0.42, 0]);
    return arm;
  });
  g.userData = { body, legs, arms, phase: 0, walk: 0 };
  return g;
}

// 걷기: 팔다리가 엇갈려 흔들리고 몸이 들썩인다. 앞에 짐을 들면 팔을 내민다
export function animate(model, dt, moving, holding = false) {
  const u = model.userData;
  u.walk += ((moving ? 1 : 0) - u.walk) * Math.min(1, dt * 12);
  u.phase += dt * (moving ? 13 : 3);
  const swing = Math.sin(u.phase) * 0.85 * u.walk;
  u.legs[0].rotation.x = swing;
  u.legs[1].rotation.x = -swing;
  u.arms.forEach((arm, i) => { arm.rotation.x = holding ? -1.35 : (i ? swing : -swing) * 0.8; });
  u.body.position.y = Math.abs(Math.cos(u.phase)) * 0.09 * u.walk + Math.sin(u.phase) * 0.012 * (1 - u.walk);
  u.body.rotation.x = 0.14 * u.walk;
}

function treeParts() {
  const g = new THREE.Group();
  part(g, 'tube', 0x6b4a2e, [0.35, 0.6, 0.35], [0, 0.3, 0]);
  [[1.9, 0.9], [1.5, 1.5], [1.05, 2.1]].forEach(([w, y]) => {
    part(g, 'cone', 0x3f9d6a, [w, 1, w], [0, y, 0]);
    part(g, 'cone', 0xffffff, [w * 0.45, 0.32, w * 0.45], [0, y + 0.36, 0]);
  });
  return g;
}

function postParts() {
  const g = new THREE.Group();
  part(g, 'tube', 0x8a5a3b, [0.34, 0.9, 0.34], [0, 0.45, 0]);
  part(g, 'cone', 0xc9a27a, [0.34, 0.3, 0.34], [0, 1.05, 0]);
  return g;
}

function scatter(geometry, places) {
  const mesh = instances(geometry, places.length, true);
  const matrix = new THREE.Matrix4();
  places.forEach(([x, z], i) => mesh.setMatrixAt(i, matrix.makeTranslation(x, 0, z)));
  mesh.count = places.length;
  return mesh;
}
export const fence = (places) => scatter(merge(postParts()), places);
export const forest = (places) => scatter(merge(treeParts()), places);

function table(g, w, d, color = 0xb98553) {
  part(g, 'box', color, [w, 0.16, d], [0, 0.65, 0]);
  for (const x of [-w / 2 + 0.15, w / 2 - 0.15]) {
    for (const z of [-d / 2 + 0.12, d / 2 - 0.12]) part(g, 'box', 0x7c5433, [0.14, 0.6, 0.14], [x, 0.3, z]);
  }
}

export function cutterTable() {
  const g = new THREE.Group();
  table(g, 2.4, 0.9);
  part(g, 'box', 0x9fb2c4, [0.7, 0.4, 0.55], [0, 0.93, 0]);
  const blade = part(g, 'tube', 0xe8eef4, [0.55, 0.05, 0.55], [0, 1.25, 0]);
  blade.rotation.x = Math.PI / 2;
  part(blade, 'box', 0x9fb2c4, [0.9, 1.2, 0.12], [0, 0, 0]);
  g.userData.blade = blade;
  return g;
}

export function seasonTable() {
  const g = new THREE.Group();
  table(g, 2, 0.9, 0xa9764a);
  for (const [x, color] of [[-0.2, 0xd9483b], [0.2, 0xf2e3b6]]) {
    part(g, 'tube', 0x7a5236, [0.34, 0.3, 0.34], [x, 0.88, 0]);
    part(g, 'tube', color, [0.28, 0.04, 0.28], [x, 1.04, 0]);
  }
  return g;
}

export function packerTable() {
  const g = new THREE.Group();
  table(g, 2.2, 0.9, 0x8fa5bd);
  part(g, 'box', 0xc99a5b, [0.5, 0.3, 0.5], [0, 0.88, 0]);
  part(g, 'box', 0xfff3d6, [0.12, 0.32, 0.52], [0, 0.89, 0]);
  return g;
}

export function counterTable() {
  const g = new THREE.Group();
  table(g, 4.2, 0.9);
  return g;
}

export function campfire() {
  const g = new THREE.Group();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    part(g, 'ball', 0x777d86, [0.42, 0.28, 0.42], [Math.cos(a) * 0.75, 0.12, Math.sin(a) * 0.75]);
  }
  for (const r of [0.7, -0.7]) part(g, 'box', 0x5a3a22, [1, 0.16, 0.18], [0, 0.12, 0]).rotation.y = r;
  const flames = [[0, 0xff7a1a, 0.7], [0.18, 0xffc02e, 0.45], [-0.2, 0xff4d1a, 0.5]].map(([x, color, size]) =>
    part(g, 'cone', color, [size, size * 1.3, size], [x, 0.3 + size * 0.5, 0], { emissive: color }));
  for (const x of [-1, 1]) part(g, 'box', 0x7c5433, [0.12, 1.5, 0.12], [x, 0.75, 0]);
  part(g, 'box', 0x7c5433, [2.1, 0.07, 0.07], [0, 1.4, 0]);
  const spit = new THREE.Group();
  spit.position.y = 1.4;
  const roast = item('grill');
  roast.scale.setScalar(1.7);
  roast.position.y = -0.15;
  spit.add(roast);
  g.add(spit);
  g.userData = { flames, spit };
  return g;
}

export function trashBin() {
  const g = new THREE.Group();
  part(g, 'tube', 0x66788c, [0.8, 0.75, 0.8], [0, 0.375, 0]);
  part(g, 'tube', 0x39434f, [0.66, 0.02, 0.66], [0, 0.76, 0]);
  return g;
}

export function pool() {
  const g = new THREE.Group();
  part(g, 'box', 0xeaf6ff, [3.3, 0.12, 5], [0, 0, 0]);
  part(g, 'box', 0x4aa8e0, [2.9, 0.14, 4.6], [0, 0.01, 0]);
  return g;
}

export function belt(path) {
  const g = new THREE.Group();
  for (let i = 0; i + 1 < path.length; i++) {
    const [ax, az] = path[i];
    const [bx, bz] = path[i + 1];
    const length = Math.hypot(bx - ax, bz - az);
    const strip = new THREE.Group();
    part(strip, 'box', 0x4c5766, [0.45, 0.1, length + 0.45], [0, 0.55, 0]);
    for (let z = -length / 2; z <= length / 2; z += 0.45) part(strip, 'box', 0xf2c14e, [0.4, 0.02, 0.08], [0, 0.61, z]);
    part(strip, 'box', 0x39434f, [0.12, 0.5, 0.12], [0, 0.25, 0]);
    strip.position.set((ax + bx) / 2, 0, (az + bz) / 2);
    strip.rotation.y = Math.atan2(bx - ax, bz - az);
    g.add(strip);
  }
  return g;
}

export function arrow() {
  const g = new THREE.Group();
  part(g, 'box', 0x3fd34f, [0.28, 0.5, 0.18], [0, 0.55, 0], { emissive: 0x1c6b24 });
  part(g, 'cone', 0x3fd34f, [0.75, 0.5, 0.4], [0, 0.05, 0], { emissive: 0x1c6b24 }).rotation.z = Math.PI;
  return g;
}
