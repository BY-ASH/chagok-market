import * as THREE from '../../vendor/three/three.module.js';

const materials = new Map();
export function mat(color, extra = {}) {
  const key = color + JSON.stringify(extra);
  if (!materials.has(key)) materials.set(key, new THREE.MeshLambertMaterial({ color, ...extra }));
  return materials.get(key);
}

const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  ball: new THREE.SphereGeometry(0.5, 16, 12),
  tube: new THREE.CylinderGeometry(0.5, 0.5, 1, 14),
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

const FISH_COLOR = { fish: 0x6fa8dc, cut: 0xf4a9a0, sea: 0xd9645a, grill: 0xd9822b, seagrill: 0xb8432a };

export function item(type) {
  if (type === 'wood') return log();
  const g = new THREE.Group();
  if (type === 'box' || type === 'seabox') {
    part(g, 'box', type === 'box' ? 0xc99a5b : 0x9b3b30, [0.55, 0.16, 0.4], [0, 0.08, 0]);
    part(g, 'box', 0xfff3d6, [0.12, 0.17, 0.42], [0, 0.085, 0]);
    return g;
  }
  const color = FISH_COLOR[type];
  part(g, 'ball', color, [0.6, 0.18, 0.28], [0, 0.09, 0]);
  if (type !== 'cut' && type !== 'sea') {
    part(g, 'cone', color, [0.22, 0.2, 0.1], [-0.36, 0.09, 0]).rotation.z = -Math.PI / 2;
    part(g, 'ball', 0x222222, [0.05, 0.05, 0.05], [0.18, 0.15, 0.1]);
  }
  if (type === 'grill' || type === 'seagrill') {
    for (const x of [-0.08, 0.08]) part(g, 'box', 0x6b3410, [0.04, 0.03, 0.24], [x, 0.175, 0]);
  }
  return g;
}

export function bill() {
  const g = new THREE.Group();
  part(g, 'box', 0x4ccf5a, [0.55, 0.09, 0.3], [0, 0.045, 0]);
  part(g, 'box', 0xd9ffd2, [0.14, 0.092, 0.14], [0, 0.046, 0]);
  return g;
}

export function person(coat, hood) {
  const g = new THREE.Group();
  const legs = [-0.15, 0.15].map((x) => part(g, 'box', 0x4a3426, [0.18, 0.35, 0.22], [x, 0.175, 0]));
  part(g, 'tube', coat, [0.62, 0.55, 0.52], [0, 0.6, 0]);
  part(g, 'ball', 0xffffff, [0.66, 0.16, 0.56], [0, 0.35, 0]);
  part(g, 'ball', hood, [0.62, 0.6, 0.6], [0, 1.12, -0.03]);
  part(g, 'ball', 0xffffff, [0.48, 0.46, 0.2], [0, 1.1, 0.2]);
  part(g, 'ball', 0xf6c9a4, [0.36, 0.36, 0.2], [0, 1.09, 0.25]);
  for (const x of [-0.08, 0.08]) part(g, 'ball', 0x222222, [0.05, 0.07, 0.04], [x, 1.12, 0.35]);
  for (const x of [-0.37, 0.37]) part(g, 'ball', coat, [0.18, 0.42, 0.2], [x, 0.62, 0]);
  g.userData.legs = legs;
  return g;
}

export function tree() {
  const g = new THREE.Group();
  part(g, 'tube', 0x6b4a2e, [0.35, 0.6, 0.35], [0, 0.3, 0]);
  [[1.9, 0.9], [1.5, 1.5], [1.05, 2.1]].forEach(([w, y]) => {
    part(g, 'cone', 0x3f9d6a, [w, 1, w], [0, y, 0]);
    part(g, 'cone', 0xffffff, [w * 0.45, 0.32, w * 0.45], [0, y + 0.36, 0]);
  });
  return g;
}

export function fencePost() {
  const g = new THREE.Group();
  part(g, 'tube', 0x8a5a3b, [0.34, 0.9, 0.34], [0, 0.45, 0]);
  part(g, 'cone', 0xc9a27a, [0.34, 0.3, 0.34], [0, 1.05, 0]);
  return g;
}

function table(g, w, d, color = 0xb98553) {
  part(g, 'box', color, [w, 0.16, d], [0, 0.65, 0]);
  for (const x of [-w / 2 + 0.15, w / 2 - 0.15]) {
    for (const z of [-d / 2 + 0.12, d / 2 - 0.12]) part(g, 'box', 0x7c5433, [0.14, 0.6, 0.14], [x, 0.3, z]);
  }
}

export function cutterTable() {
  const g = new THREE.Group();
  table(g, 1.9, 0.9);
  part(g, 'box', 0x9fb2c4, [0.7, 0.4, 0.55], [0, 0.93, 0]);
  const blade = part(g, 'tube', 0xe8eef4, [0.55, 0.05, 0.55], [0, 1.25, 0]);
  blade.rotation.x = Math.PI / 2;
  g.userData.blade = blade;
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

export function seasonTable() {
  const g = new THREE.Group();
  table(g, 1.5, 0.9, 0xa9764a);
  for (const [x, color] of [[-0.25, 0xd9483b], [0.25, 0xf2e3b6]]) {
    part(g, 'tube', 0x7a5236, [0.4, 0.3, 0.4], [x, 0.88, 0]);
    part(g, 'tube', color, [0.32, 0.04, 0.32], [x, 1.04, 0]);
  }
  return g;
}

export function packerTable() {
  const g = new THREE.Group();
  table(g, 1.6, 0.9, 0x8fa5bd);
  part(g, 'box', 0xc99a5b, [0.6, 0.3, 0.5], [0, 0.88, 0]);
  part(g, 'box', 0xfff3d6, [0.14, 0.32, 0.52], [0, 0.89, 0]);
  return g;
}

export function log() {
  const g = new THREE.Group();
  const trunk = part(g, 'tube', 0x8a5a3b, [0.17, 0.55, 0.17], [0, 0.09, 0]);
  trunk.rotation.z = Math.PI / 2;
  return g;
}

export function belt(length) {
  const g = new THREE.Group();
  part(g, 'box', 0x4c5766, [0.45, 0.08, length], [0, 0.04, 0]);
  for (let z = -length / 2 + 0.2; z < length / 2; z += 0.4) part(g, 'box', 0xf2c14e, [0.4, 0.02, 0.08], [0, 0.09, z]);
  return g;
}

export function counterTable() {
  const g = new THREE.Group();
  table(g, 2.8, 0.85);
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
  part(g, 'box', 0xeaf6ff, [2.9, 0.12, 4.4], [0, 0.0, 0]);
  part(g, 'box', 0x4aa8e0, [2.5, 0.14, 4], [0, 0.01, 0]);
  return g;
}

export function arrow() {
  const g = new THREE.Group();
  part(g, 'box', 0x3fd34f, [0.28, 0.5, 0.18], [0, 0.55, 0], { emissive: 0x1c6b24 });
  const tip = part(g, 'cone', 0x3fd34f, [0.75, 0.5, 0.4], [0, 0.05, 0], { emissive: 0x1c6b24 });
  tip.rotation.z = Math.PI;
  return g;
}

// 글자를 그린 그림: 말풍선(sprite)과 바닥 칸에 쓴다
function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function bubble(text) {
  const texture = canvasTexture(192, 112, (c) => {
    c.fillStyle = '#fff';
    c.strokeStyle = '#33404f';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(34, 4);
    c.arcTo(188, 4, 188, 92, 30);
    c.arcTo(188, 92, 4, 92, 30);
    c.arcTo(4, 92, 4, 4, 30);
    c.arcTo(4, 4, 188, 4, 30);
    c.closePath();
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(80, 92);
    c.lineTo(96, 110);
    c.lineTo(112, 92);
    c.fill();
    c.fillStyle = '#223';
    c.font = 'bold 46px system-ui';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, 96, 50);
  });
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: false }));
  sprite.scale.set(1.2, 0.7, 1);
  return sprite;
}

export function shopMark(name, price, size) {
  const texture = canvasTexture(256, 256, (c) => {
    c.fillStyle = 'rgba(30, 70, 45, .72)';
    c.fillRect(0, 0, 256, 256);
    c.strokeStyle = '#7dff8c';
    c.lineWidth = 12;
    c.setLineDash([34, 18]);
    c.strokeRect(8, 8, 240, 240);
    c.fillStyle = '#fff';
    c.textAlign = 'center';
    c.font = 'bold 46px system-ui';
    c.fillText(name, 128, 108, 224);
    c.fillStyle = '#9dff9d';
    c.font = 'bold 62px system-ui';
    c.fillText(price, 128, 190, 224);
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }));
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

export function floorMark(text, size) {
  const texture = canvasTexture(128, 128, (c) => {
    c.strokeStyle = '#fff';
    c.lineWidth = 8;
    c.setLineDash([20, 12]);
    c.strokeRect(6, 6, 116, 116);
    c.fillStyle = '#fff';
    c.font = 'bold 36px system-ui';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, 64, 66);
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.02;
  return mesh;
}
