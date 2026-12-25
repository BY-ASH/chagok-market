// 캐릭터, 물건, 작업대
import * as THREE from '../../vendor/three/three.module.js';
import { G, part, block, merge, solid, painted } from './shapes.js';
import { baseOf, colorOf } from '../game/items.js';

// 보석 색. 색마다 모양도 달라 색을 구분하기 어려워도 알 수 있다
export const GEM = { r: 0xe8434f, b: 0x3f86e8, g: 0x35b866 };

export function instances(geometry, capacity, shadow = false) {
  const mesh = new THREE.InstancedMesh(geometry, painted, capacity);
  mesh.count = 0;
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

// 물건 모양: 테마가 { shape, body, belly, seared } 로 정한다
const SHAPES = {
  // 수십 개씩 쌓이므로 조각 수를 아낀다
  fish(g, { body, belly, seared }) {
    part(g, 'capsule', body, [0.19, 0.19, 0.26], [0.04, 0.1, 0]).rotation.z = Math.PI / 2;
    part(g, 'bead', belly, [0.4, 0.11, 0.27], [0.06, 0.065, 0]);
    part(g, 'cone', body, [0.2, 0.2, 0.09], [-0.28, 0.1, 0]).rotation.z = -Math.PI / 2;
    for (const z of [-0.13, 0.13]) part(g, 'bead', 0x1d1a1a, [0.06, 0.06, 0.04], [0.19, 0.13, z * 0.75]);
    if (seared) for (const x of [-0.07, 0.07]) part(g, 'bead', 0x6e3210, [0.05, 0.04, 0.2], [x, 0.19, 0]);
  },
  fillet(g, { body, belly }) {
    part(g, 'capsule', body, [0.25, 0.22, 0.13], [0, 0.08, 0]).rotation.z = Math.PI / 2;
    for (const x of [-0.11, 0.02, 0.15]) part(g, 'bead', belly, [0.05, 0.04, 0.25], [x, 0.14, 0]).rotation.y = 0.35;
  },
  // 뼈가 붙은 고기 덩어리
  meat(g, { body, belly }) {
    part(g, 'ball', body, [0.4, 0.22, 0.32], [0.05, 0.11, 0]);
    part(g, 'tube', belly, [0.08, 0.3, 0.08], [-0.2, 0.11, 0]).rotation.z = Math.PI / 2;
    for (const z of [-0.05, 0.05]) part(g, 'bead', belly, [0.1, 0.1, 0.1], [-0.35, 0.11, z]);
  },
  // 구운 고기: 석쇠 자국
  steak(g, { body, belly }) {
    block(g, body, [0.48, 0.14, 0.34], [0, 0.08, 0], 0.07);
    for (const x of [-0.11, 0.02, 0.15]) part(g, 'bead', 0x3a1c10, [0.05, 0.04, 0.3], [x, 0.155, 0]).rotation.y = 0.5;
    part(g, 'bead', belly, [0.1, 0.06, 0.34], [-0.22, 0.09, 0]);
  },
  // 한상: 쟁반에 고기와 반찬
  tray(g, { body, belly }) {
    block(g, body, [0.6, 0.07, 0.46], [0, 0.035, 0], 0.03);
    block(g, 0x9a5530, [0.24, 0.09, 0.2], [-0.12, 0.11, 0], 0.04);
    for (const z of [-0.12, 0.12]) part(g, 'bead', belly, [0.15, 0.09, 0.15], [0.15, 0.1, z]);
  },
  box(g, { body, belly }) {
    block(g, body, [0.54, 0.17, 0.4], [0, 0.085, 0], 0.05);
    block(g, belly, [0.11, 0.178, 0.41], [0, 0.089, 0], 0.03);
    part(g, 'ball', belly, [0.12, 0.05, 0.09], [0, 0.185, 0]);
  },
  log(g, { body, belly }) {
    part(g, 'tube', body, [0.17, 0.55, 0.17], [0, 0.085, 0]).rotation.z = Math.PI / 2;
    for (const x of [-0.278, 0.278]) part(g, 'tube', belly, [0.13, 0.012, 0.13], [x, 0.085, 0]).rotation.z = Math.PI / 2;
  },
  // 원석: 돌덩이에 박힌 색 결정
  ore(g, { body, belly }) {
    part(g, 'bead', body, [0.42, 0.24, 0.34], [0, 0.1, 0]);
    for (const [x, z, t] of [[-0.09, 0.04, 0.4], [0.1, -0.03, -0.5]]) part(g, 'cone', belly, [0.13, 0.2, 0.13], [x, 0.2, z]).rotation.z = t;
  },
  rough(g, { body, belly }) {
    part(g, 'bead', body, [0.34, 0.26, 0.3], [0, 0.12, 0]);
    part(g, 'bead', belly, [0.1, 0.07, 0.1], [0.07, 0.23, 0.05]);
  },
  // 깎은 보석: 위아래 뿔
  gem(g, { body, belly }) {
    part(g, 'cone', body, [0.32, 0.14, 0.32], [0, 0.2, 0]);
    part(g, 'cone', body, [0.32, 0.18, 0.32], [0, 0.04, 0]).rotation.x = Math.PI;
    part(g, 'bead', belly, [0.08, 0.04, 0.08], [0, 0.28, 0]);
  },
  ring(g, { body, belly, big }) {
    part(g, 'torus', body, [0.34, 0.34, 0.6], [0, 0.07, 0]).rotation.x = Math.PI / 2;
    const s = big ? 0.22 : 0.16;
    part(g, 'cone', belly, [s, s, s], [0, 0.07 + s * 0.6, -0.16]);
    part(g, 'cone', belly, [s, s * 0.7, s], [0, 0.07 + s * 0.02, -0.16]).rotation.x = Math.PI;
  },
  wheat(g, { body, belly }) {
    for (const [z, t] of [[-0.1, 0.12], [0, -0.05], [0.1, 0.1]]) {
      part(g, 'tube', body, [0.035, 0.44, 0.035], [-0.05, 0.06, z]).rotation.z = Math.PI / 2 + t;
      part(g, 'bead', belly, [0.2, 0.09, 0.09], [0.22, 0.06 + t * 0.2, z]);
    }
    part(g, 'tube', 0xc0563a, [0.11, 0.05, 0.3], [-0.12, 0.07, 0]);
  },
  sack(g, { body, belly }) {
    part(g, 'ball', body, [0.4, 0.3, 0.32], [0, 0.13, 0]);
    part(g, 'tube', belly, [0.14, 0.05, 0.14], [0, 0.29, 0]);
    part(g, 'bead', body, [0.18, 0.09, 0.16], [0, 0.34, 0]);
  },
  dough(g, { body, belly }) {
    part(g, 'ball', body, [0.44, 0.24, 0.38], [0, 0.11, 0]);
    part(g, 'bead', belly, [0.14, 0.05, 0.14], [0.06, 0.23, 0.02]);
  },
  // 식빵 덩어리. 갓 구운 것은 김이 난다
  bread(g, { body, belly, hot, big }) {
    part(g, 'capsule', body, [0.26, 0.22, big ? 0.3 : 0.24], [0, 0.12, 0]).rotation.z = Math.PI / 2;
    for (const x of [-0.11, 0.02, 0.15]) part(g, 'bead', belly, [0.06, 0.05, 0.22], [x, 0.24, 0]).rotation.y = 0.5;
    if (hot) for (const [x, y] of [[-0.14, 0.38], [0.12, 0.44]]) part(g, 'bead', 0xffffff, [0.09, 0.09, 0.09], [x, y, 0]);
  },
  cake(g, { body, belly }) {
    part(g, 'tube', body, [0.48, 0.18, 0.48], [0, 0.09, 0]);
    part(g, 'tube', belly, [0.5, 0.05, 0.5], [0, 0.15, 0]);
    part(g, 'tube', body, [0.3, 0.12, 0.3], [0, 0.24, 0]);
    part(g, 'bead', 0xe8434f, [0.12, 0.12, 0.12], [0, 0.35, 0]);
  },
  fruit(g, { body, belly }) {
    part(g, 'ball', body, [0.36, 0.3, 0.34], [0, 0.16, 0]);
    part(g, 'tube', 0x6b4a3a, [0.04, 0.12, 0.04], [0, 0.33, 0]);
    part(g, 'bead', belly, [0.2, 0.05, 0.12], [0.09, 0.35, 0]);
  },
  slice(g, { body, belly }) {
    for (const [x, z, y] of [[-0.12, -0.04, 0.05], [0.12, 0.05, 0.07], [0.0, 0.0, 0.16]]) {
      part(g, 'tube', body, [0.3, 0.09, 0.3], [x, y, z]);
      part(g, 'tube', belly, [0.14, 0.095, 0.14], [x, y + 0.002, z]);
    }
  },
  pail(g, { body, belly }) {
    part(g, 'tube', body, [0.38, 0.3, 0.38], [0, 0.15, 0]);
    part(g, 'tube', belly, [0.33, 0.03, 0.33], [0, 0.31, 0]);
    part(g, 'torus', 0x6b7482, [0.34, 0.3, 0.5], [0, 0.34, 0]);
  },
  bottle(g, { body, belly }) {
    part(g, 'tube', body, [0.24, 0.32, 0.24], [0, 0.16, 0]);
    part(g, 'tube', body, [0.11, 0.12, 0.11], [0, 0.38, 0]);
    part(g, 'tube', belly, [0.13, 0.05, 0.13], [0, 0.46, 0]);
    part(g, 'tube', 0xfff8ee, [0.25, 0.11, 0.25], [0, 0.16, 0]);
  },
  jar(g, { body, belly }) {
    part(g, 'ball', body, [0.38, 0.32, 0.38], [0, 0.16, 0]);
    part(g, 'tube', belly, [0.24, 0.08, 0.24], [0, 0.34, 0]);
    part(g, 'tube', 0xf2b32e, [0.385, 0.08, 0.385], [0, 0.16, 0]);
  },
  curd(g, { body, belly }) {
    for (const [x, z, y] of [[-0.11, 0, 0.09], [0.12, 0.04, 0.09], [0.0, -0.02, 0.24]]) block(g, body, [0.22, 0.17, 0.22], [x, y, z], 0.05);
    part(g, 'bead', belly, [0.12, 0.08, 0.12], [0.02, 0.35, 0]);
  },
  wheel(g, { body, belly }) {
    part(g, 'tube', body, [0.48, 0.2, 0.48], [0, 0.1, 0]);
    part(g, 'tube', belly, [0.5, 0.06, 0.5], [0, 0.1, 0]);
  },
  cheese(g, { body, belly }) {
    part(g, 'cone', body, [0.5, 0.42, 0.24], [0, 0.12, 0]).rotation.z = -Math.PI / 2;
    for (const [x, y] of [[-0.08, 0.17], [0.04, 0.07], [-0.14, 0.05]]) part(g, 'bead', belly, [0.08, 0.08, 0.14], [x, y, 0.04]);
  },
  comb(g, { body, belly }) {
    block(g, body, [0.46, 0.16, 0.34], [0, 0.08, 0], 0.05);
    for (const [x, z] of [[-0.12, -0.07], [0.02, 0.07], [0.14, -0.05]]) part(g, 'tube', 0xc98a1e, [0.1, 0.02, 0.1], [x, 0.17, z]);
    part(g, 'bead', belly, [0.1, 0.06, 0.1], [0.16, 0.2, 0.09]);
  },
  cookie(g, { body, belly, big }) {
    part(g, 'tube', body, [big ? 0.48 : 0.4, 0.1, big ? 0.48 : 0.4], [0, 0.06, 0]);
    for (const [x, z] of [[-0.08, -0.06], [0.09, 0], [-0.03, 0.1]]) part(g, 'bead', belly, [0.08, 0.05, 0.08], [x, 0.12, z]);
  },
  plank(g, { body, belly }) {
    for (const [y, x] of [[0.045, 0], [0.135, 0.04]]) block(g, body, [0.58, 0.08, 0.26], [x, y, 0], 0.02);
    for (const z of [-0.06, 0.06]) part(g, 'bead', belly, [0.34, 0.02, 0.03], [0.02, 0.18, z]);
  },
  chair(g, { body, belly }) {
    block(g, body, [0.34, 0.06, 0.32], [0, 0.2, 0], 0.02);
    block(g, belly, [0.06, 0.34, 0.32], [-0.15, 0.38, 0], 0.02);
    for (const x of [-0.13, 0.13]) for (const z of [-0.12, 0.12]) part(g, 'tube', belly, [0.05, 0.2, 0.05], [x, 0.09, z]);
  },
  leaf(g, { body, belly }) {
    for (const [x, z, t] of [[-0.1, 0.04, 0.6], [0.1, -0.02, -0.5], [0.0, 0.08, 0.1]]) {
      part(g, 'ball', body, [0.34, 0.07, 0.17], [x, 0.07, z]).rotation.y = t;
      part(g, 'bead', belly, [0.24, 0.03, 0.03], [x, 0.11, z]).rotation.y = t;
    }
  },
  cup(g, { body, belly }) {
    part(g, 'tube', body, [0.34, 0.22, 0.34], [0, 0.11, 0]);
    part(g, 'tube', belly, [0.29, 0.03, 0.29], [0, 0.23, 0]);
    part(g, 'torus', body, [0.14, 0.14, 0.6], [0.2, 0.12, 0]);
  },
  skewer(g, { body, belly }) {
    part(g, 'tube', 0xd9b27a, [0.035, 0.66, 0.035], [0, 0.09, 0]).rotation.z = Math.PI / 2;
    for (const [x, c] of [[-0.13, body], [0.04, belly], [0.21, body]]) part(g, 'ball', c, [0.17, 0.17, 0.2], [x, 0.09, 0]);
  },
  bill(g, { body, belly }) {
    block(g, body, [0.54, 0.09, 0.3], [0, 0.045, 0], 0.03);
    part(g, 'tube', belly, [0.16, 0.096, 0.16], [0, 0.046, 0]);
  },
};

let theme = null;
// 가게마다 물건 모양이 달라서 테마별로 따로 둔다
const byTheme = new WeakMap();
let geometries = new Map();
export function setTheme(next) {
  theme = next;
  if (!byTheme.has(next)) byTheme.set(next, new Map());
  geometries = byTheme.get(next);
}

// 'grill-r'은 grill 모양에 그 색을 입힌다 (tint: 어느 부분에)
export function styleOf(from, type) {
  const style = from.items[baseOf(type)];
  return colorOf(type) && style.tint ? { ...style, [style.tint]: GEM[colorOf(type)] } : style;
}

export function itemGeometry(type) {
  if (!geometries.has(type)) {
    const style = styleOf(theme, type);
    const g = new THREE.Group();
    SHAPES[style.shape](g, style);
    if (style.star) for (const [x, y] of [[-0.2, 0.45], [0.18, 0.52]]) part(g, 'bead', 0xfff27a, [0.11, 0.11, 0.11], [x, y, 0]);
    geometries.set(type, merge(g));
  }
  return geometries.get(type);
}
export const item = (type) => {
  const mesh = new THREE.Mesh(itemGeometry(type), painted);
  mesh.castShadow = true;
  return mesh;
};

const SKIN = 0xffd9bd;
const WHITE = 0xfff8ee;
const flat = (mesh) => { mesh.rotation.x = Math.PI / 2; return mesh; };

// 머리카락: 앞머리와 옆머리. tails는 양갈래, bob은 단발
function drawHair(g, color, style) {
  part(g, 'ball', color, [0.69, 0.56, 0.6], [0, 0.07, -0.08]);
  for (const [x, y, w] of [[-0.17, 0.2, 0.26], [0.02, 0.23, 0.3], [0.19, 0.19, 0.22]]) part(g, 'ball', color, [w, 0.14, 0.16], [x, y, 0.22]);
  if (style === 'short') for (const x of [-0.29, 0.29]) part(g, 'ball', color, [0.13, 0.26, 0.24], [x, 0.04, 0.05]);
  if (style === 'bob') {
    part(g, 'ball', color, [0.66, 0.42, 0.34], [0, -0.1, -0.2]);
    for (const x of [-0.29, 0.29]) part(g, 'ball', color, [0.16, 0.42, 0.28], [x, -0.07, 0.04]);
  }
  if (style === 'tails') for (const x of [-0.39, 0.39]) {
    part(g, 'ball', color, [0.2, 0.34, 0.2], [x, -0.14, -0.04]);
    part(g, 'ball', 0xff6b81, [0.11, 0.11, 0.11], [x * 0.92, 0.03, -0.04]);
  }
}

// 모자와 후드
const HATS = {
  hood(g, look) {
    part(g, 'ball', look.coat, [0.8, 0.76, 0.66], [0, 0.04, -0.12]);
    part(g, 'torus', WHITE, [0.63, 0.62, 1.5], [0, -0.01, 0.17]);
    if (look.pom !== undefined) part(g, 'ball', look.pom, [0.25, 0.25, 0.25], [0, 0.45, -0.1]);
    else for (const x of [-0.25, 0.25]) part(g, 'ball', look.coat, [0.19, 0.21, 0.13], [x, 0.36, -0.1]);
  },
  chef(g, look) {
    part(g, 'tube', WHITE, [0.46, 0.17, 0.46], [0, 0.37, -0.03]);
    part(g, 'tube', look.trim, [0.47, 0.05, 0.47], [0, 0.32, -0.03]);
    for (const [x, z] of [[-0.15, 0], [0.15, 0], [0, 0.12], [0, -0.16]]) part(g, 'ball', 0xffffff, [0.33, 0.3, 0.33], [x, 0.54, z - 0.03]);
  },
  captain(g, look) {
    part(g, 'tube', 0xffffff, [0.62, 0.17, 0.6], [0, 0.37, -0.03]);
    part(g, 'tube', look.coat, [0.57, 0.08, 0.55], [0, 0.28, -0.03]);
    block(g, 0x1f2d4a, [0.42, 0.04, 0.22], [0, 0.26, 0.29], 0.02);
    part(g, 'ball', 0xf2c14e, [0.11, 0.11, 0.06], [0, 0.34, 0.28]);
  },
  bear(g, look) {
    HATS.hood(g, { coat: look.coat });
    for (const x of [-0.25, 0.25]) part(g, 'ball', look.trim, [0.11, 0.13, 0.08], [x, 0.36, -0.03]);
  },
  bunny(g, look) {
    HATS.hood(g, { coat: look.coat, pom: look.coat });
    for (const x of [-0.17, 0.17]) {
      const tilt = -x * 0.9;
      part(g, 'capsule', look.coat, [0.17, 0.27, 0.12], [x * 1.25, 0.6, -0.08]).rotation.z = tilt;
      part(g, 'capsule', look.trim, [0.08, 0.2, 0.05], [x * 1.25, 0.6, -0.02]).rotation.z = tilt;
    }
  },
  straw(g, look) {
    part(g, 'tube', 0xe8c46a, [1.02, 0.05, 1.02], [0, 0.26, -0.03]);
    part(g, 'ball', 0xf0d07a, [0.56, 0.4, 0.56], [0, 0.31, -0.03]);
    part(g, 'tube', look.trim, [0.57, 0.08, 0.57], [0, 0.3, -0.03]);
  },
  goggles(g, look) {
    part(g, 'ball', 0x8a6a42, [0.74, 0.4, 0.66], [0, 0.23, -0.07]);
    part(g, 'tube', 0x4a3524, [0.73, 0.07, 0.66], [0, 0.22, -0.05]);
    for (const x of [-0.14, 0.14]) {
      flat(part(g, 'tube', look.trim, [0.2, 0.08, 0.2], [x, 0.24, 0.29]));
      flat(part(g, 'tube', 0xa8e4ff, [0.13, 0.09, 0.13], [x, 0.24, 0.3]));
    }
  },
  tophat(g, look) {
    part(g, 'tube', 0x26222e, [0.7, 0.05, 0.7], [0, 0.34, -0.03]);
    part(g, 'tube', 0x26222e, [0.44, 0.34, 0.44], [0, 0.53, -0.03]);
    part(g, 'tube', look.trim, [0.45, 0.08, 0.45], [0, 0.41, -0.03]);
  },
  cap(g, look) {
    part(g, 'ball', look.trim, [0.7, 0.38, 0.66], [0, 0.23, -0.06]);
    block(g, look.trim, [0.4, 0.045, 0.28], [0, 0.22, 0.34], 0.02);
    part(g, 'ball', WHITE, [0.08, 0.08, 0.08], [0, 0.43, -0.06]);
  },
  beanie(g, look) {
    part(g, 'ball', look.trim, [0.72, 0.46, 0.66], [0, 0.22, -0.06]);
    part(g, 'tube', WHITE, [0.71, 0.09, 0.65], [0, 0.22, -0.05]);
    part(g, 'ball', WHITE, [0.18, 0.18, 0.18], [0, 0.48, -0.06]);
  },
  bandana(g, look) {
    part(g, 'ball', look.trim, [0.73, 0.4, 0.66], [0, 0.21, -0.07]);
    for (const x of [-0.07, 0.07]) part(g, 'ball', look.trim, [0.13, 0.19, 0.08], [x, 0.14, -0.41]).rotation.z = x * 6;
  },
  crown(g) {
    part(g, 'tube', 0xf2c14e, [0.34, 0.12, 0.34], [0, 0.4, -0.04]);
    for (const [x, z] of [[-0.14, 0], [0.14, 0], [0, 0.14], [0, -0.14]]) part(g, 'cone', 0xf2c14e, [0.11, 0.16, 0.11], [x, 0.52, z - 0.04]);
    part(g, 'ball', 0xe0453a, [0.08, 0.08, 0.05], [0, 0.4, 0.14]);
  },
  none() {},
};

// 옷에 덧붙이는 것들
const EXTRAS = {
  belt(g) {
    flat(part(g, 'torus', 0x5b3d2c, [0.63, 0.53, 0.45], [0, 0.53, 0]));
    block(g, 0xf2c14e, [0.13, 0.1, 0.06], [0, 0.53, 0.28], 0.02);
  },
  buttons(g) { for (const y of [0.66, 0.76]) part(g, 'ball', 0xfff1c2, [0.065, 0.065, 0.04], [-0.07, y, 0.275]); },
  scarf(g, look) {
    flat(part(g, 'torus', look.trim, [0.44, 0.4, 1.3], [0, 0.85, 0]));
    block(g, look.trim, [0.14, 0.3, 0.07], [0.14, 0.72, 0.26], 0.03);
  },
  apron(g, look) {
    block(g, 0xfffdf6, [0.4, 0.38, 0.07], [0, 0.55, 0.255], 0.03);
    block(g, look.trim, [0.42, 0.06, 0.08], [0, 0.72, 0.255], 0.02);
    block(g, look.trim, [0.18, 0.12, 0.08], [0, 0.49, 0.27], 0.02);
  },
  stripes(g, look) { for (const y of [0.52, 0.66, 0.8]) flat(part(g, 'torus', look.trim, [y > 0.75 ? 0.55 : 0.63, y > 0.75 ? 0.47 : 0.53, 0.3], [0, y, 0])); },
  belly(g, look) { part(g, 'ball', look.trim, [0.4, 0.4, 0.14], [0, 0.57, 0.23]); },
  ribbon(g, look) {
    for (const x of [-0.08, 0.08]) part(g, 'ball', look.trim, [0.15, 0.1, 0.07], [x, 0.82, 0.265]).rotation.z = x * 3;
    part(g, 'ball', WHITE, [0.07, 0.07, 0.07], [0, 0.82, 0.29]);
  },
  bowtie(g, look) {
    for (const x of [-0.07, 0.07]) part(g, 'cone', look.trim, [0.11, 0.13, 0.07], [x, 0.82, 0.265]).rotation.z = Math.sign(x) * Math.PI / 2;
    block(g, WHITE, [0.2, 0.2, 0.04], [0, 0.69, 0.255], 0.02);
  },
  overalls(g, look) {
    block(g, look.pants, [0.34, 0.26, 0.07], [0, 0.57, 0.255], 0.03);
    for (const x of [-0.15, 0.15]) {
      block(g, look.pants, [0.07, 0.24, 0.06], [x, 0.77, 0.24], 0.02);
      part(g, 'ball', 0xf2c14e, [0.06, 0.06, 0.04], [x, 0.66, 0.29]);
    }
  },
  backpack(g, look) {
    block(g, look.trim, [0.42, 0.42, 0.23], [0, 0.62, -0.35], 0.09);
    block(g, 0x8a5a3f, [0.3, 0.16, 0.06], [0, 0.55, -0.47], 0.03);
    part(g, 'tube', 0xd9c08a, [0.15, 0.46, 0.15], [0, 0.87, -0.35]).rotation.z = Math.PI / 2;
  },
  mustache(g, look) { for (const x of [-0.06, 0.06]) part(g, 'ball', look.hair, [0.13, 0.055, 0.05], [x, 1.085, 0.335]).rotation.z = -x * 4; },
};

// 머리가 큰 아기자기한 캐릭터. look: { coat, trim, pants, hair, style, hat, pom, extra }
// 팔다리는 어깨·골반에서 움직인다
export function person(look) {
  const { coat, trim = WHITE, pants = 0x5a4236, hair = 0x6b4128, style = 'short', hat = 'none', extra = [] } = look;
  const full = { ...look, coat, trim, pants, hair };
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);
  const joint = (x, y, build) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    const shape = new THREE.Group();
    build(shape);
    pivot.add(solid(shape));
    body.add(pivot);
    return pivot;
  };
  const legs = [-0.15, 0.15].map((x) => joint(x, 0.36, (leg) => {
    part(leg, 'capsule', pants, [0.18, 0.14, 0.18], [0, -0.12, 0]);
    block(leg, 0x7a4f37, [0.23, 0.15, 0.33], [0, -0.27, 0.05], 0.07);
    block(leg, 0xfff4e6, [0.25, 0.05, 0.35], [0, -0.335, 0.05], 0.02); // 신발 밑창
    block(leg, 0xfff4e6, [0.22, 0.055, 0.22], [0, -0.19, 0], 0.025); // 양말목
    part(leg, 'ball', 0xfff4e6, [0.09, 0.04, 0.09], [0, -0.19, 0.16]);
  }));

  const torso = new THREE.Group();
  part(torso, 'capsule', coat, [0.62, 0.25, 0.52], [0, 0.6, 0]);
  part(torso, 'ball', pants, [0.56, 0.24, 0.46], [0, 0.39, 0]);
  flat(part(torso, 'torus', WHITE, [0.55, 0.47, 1.1], [0, 0.4, 0])); // 옷단
  flat(part(torso, 'torus', WHITE, [0.37, 0.33, 0.9], [0, 0.89, 0])); // 깃
  for (const x of [-0.19, 0.19]) block(torso, trim, [0.13, 0.04, 0.05], [x, 0.5, 0.245], 0.015); // 주머니
  for (const name of extra) if (name !== 'mustache') EXTRAS[name](torso, full);
  body.add(solid(torso));

  const head = new THREE.Group();
  head.position.y = 1.18;
  const skull = new THREE.Group();
  part(skull, 'ball', SKIN, [0.66, 0.62, 0.6], [0, -0.01, 0.01]);
  for (const x of [-0.33, 0.33]) part(skull, 'ball', SKIN, [0.11, 0.15, 0.1], [x, -0.03, 0.02]);
  for (const x of [-0.125, 0.125]) {
    part(skull, 'ball', 0x2b2024, [0.09, 0.12, 0.05], [x, -0.01, 0.295]);
    part(skull, 'ball', 0xffffff, [0.035, 0.04, 0.02], [x + 0.018, 0.022, 0.322]);
    part(skull, 'ball', 0xffffff, [0.016, 0.018, 0.012], [x - 0.02, -0.038, 0.322]);
    block(skull, hair, [0.11, 0.028, 0.035], [x, 0.092, 0.296], 0.012).rotation.z = -x * 0.9; // 눈썹
    part(skull, 'ball', 0xff9d93, [0.11, 0.065, 0.045], [x * 1.62, -0.105, 0.258]);
  }
  part(skull, 'ball', 0xf2bd9c, [0.075, 0.06, 0.06], [0, -0.07, 0.31]);
  part(skull, 'smile', 0xb4524a, [0.11, 0.09, 0.12], [0, -0.135, 0.29]);
  // 모자가 머리를 덮어도 앞머리는 보인다
  drawHair(skull, hair, style);
  HATS[hat](skull, full);
  head.add(solid(skull));
  if (extra.includes('mustache')) {
    const face = new THREE.Group();
    EXTRAS.mustache(face, full);
    const mesh = solid(face);
    mesh.position.y = -1.18;
    head.add(mesh);
  }
  body.add(head);

  const arms = [-0.38, 0.38].map((x) => joint(x, 0.8, (arm) => {
    part(arm, 'ball', coat, [0.22, 0.22, 0.22], [0, -0.03, 0]);
    part(arm, 'capsule', coat, [0.18, 0.16, 0.18], [0, -0.16, 0]);
    flat(part(arm, 'torus', WHITE, [0.19, 0.19, 0.5], [0, -0.28, 0]));
    part(arm, 'ball', SKIN, [0.16, 0.16, 0.16], [0, -0.37, 0]);
    part(arm, 'ball', SKIN, [0.07, 0.07, 0.07], [-Math.sign(x) * 0.075, -0.35, 0.04]); // 엄지
  }));
  g.userData = { body, head, legs, arms, phase: Math.random() * 6, walk: 0 };
  return g;
}

// 걷기: 팔다리가 엇갈려 흔들리고 몸이 통통 튄다. 서 있으면 숨 쉬며 두리번거린다
export function animate(model, dt, moving, holding = false) {
  const u = model.userData;
  u.walk += ((moving ? 1 : 0) - u.walk) * Math.min(1, dt * 12);
  u.phase += dt * (moving ? 13 : 2.5);
  const swing = Math.sin(u.phase) * 0.9 * u.walk;
  u.legs[0].rotation.x = swing;
  u.legs[1].rotation.x = -swing;
  u.arms.forEach((arm, i) => {
    arm.rotation.x = holding ? -1.35 : (i ? swing : -swing) * 0.85;
    arm.rotation.z = (i ? 1 : -1) * (0.18 + (1 - u.walk) * Math.sin(u.phase) * 0.04);
  });
  const hop = Math.abs(Math.cos(u.phase));
  u.body.position.y = hop * 0.11 * u.walk;
  u.body.scale.y = 1 + (hop - 0.5) * 0.07 * u.walk + Math.sin(u.phase) * 0.018 * (1 - u.walk);
  u.body.rotation.x = 0.13 * u.walk;
  u.body.rotation.z = Math.sin(u.phase) * 0.055 * u.walk;
  u.head.rotation.z = -u.body.rotation.z * 0.7;
  u.head.rotation.y = Math.sin(u.phase * 0.33) * 0.3 * (1 - u.walk);
}

function table(g, w, d, color = 0xc98f58) {
  block(g, color, [w, 0.18, d], [0, 0.66, 0], 0.07);
  block(g, 0x8a5c39, [w - 0.2, 0.14, d - 0.16], [0, 0.54, 0], 0.04);
  for (const x of [-w / 2 + 0.17, w / 2 - 0.17]) {
    for (const z of [-d / 2 + 0.14, d / 2 - 0.14]) block(g, 0x7c5433, [0.16, 0.56, 0.16], [x, 0.28, z], 0.05);
  }
}

const group = (still, moving = {}) => {
  const g = new THREE.Group();
  const parts = new THREE.Group();
  still(parts);
  g.add(solid(parts));
  g.userData = moving;
  return g;
};

export function cutterTable() {
  const g = group((p) => {
    table(p, 2.4, 0.95);
    block(p, 0x8fc4d8, [0.76, 0.34, 0.6], [0, 0.91, 0], 0.12);
    block(p, 0xf4e3c1, [0.5, 0.06, 0.55], [-0.75, 0.77, 0], 0.03);
    part(p, 'ball', 0xff6b5e, [0.1, 0.1, 0.06], [-0.18, 0.95, 0.3]);
    part(p, 'ball', 0x7ddc6b, [0.1, 0.1, 0.06], [0.02, 0.95, 0.3]);
  });
  const wheel = new THREE.Group();
  const disc = part(wheel, 'tube', 0xeef3f8, [0.56, 0.05, 0.56], [0, 0, 0], { metalness: 0.6, roughness: 0.3 });
  disc.rotation.x = Math.PI / 2;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    part(wheel, 'cone', 0xeef3f8, [0.1, 0.12, 0.04], [Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0]).rotation.z = a - Math.PI / 2;
  }
  part(wheel, 'ball', 0xf2874a, [0.16, 0.16, 0.12], [0, 0, 0]);
  wheel.position.y = 1.3;
  g.add(wheel);
  g.userData.blade = wheel;
  return g;
}

export function seasonTable() {
  return group((p) => {
    table(p, 2.1, 0.95, 0xb9804f);
    for (const [x, color] of [[-0.22, 0xe0503f], [0.22, 0xf6e6b4]]) {
      part(p, 'ball', 0x9c6b43, [0.4, 0.36, 0.4], [x, 0.9, 0]);
      part(p, 'torus', 0x7a5236, [0.34, 0.34, 0.6], [x, 1.06, 0]).rotation.x = Math.PI / 2;
      part(p, 'ball', color, [0.28, 0.12, 0.28], [x, 1.06, 0]);
    }
    part(p, 'capsule', 0xd9a066, [0.05, 0.3, 0.05], [0.35, 1.2, 0]).rotation.z = -0.5;
  });
}

export function packerTable() {
  return group((p) => {
    table(p, 2.3, 0.95, 0x8fb4d9);
    block(p, 0xd2a266, [0.52, 0.32, 0.5], [0, 0.91, 0], 0.07);
    block(p, 0xff6b81, [0.12, 0.34, 0.52], [0, 0.92, 0], 0.03);
    for (const x of [-0.08, 0.08]) part(p, 'torus', 0xff6b81, [0.16, 0.16, 0.6], [x, 1.14, 0]).rotation.z = x * 6;
  });
}

export function counterTable(stripe = 0xe8574d) {
  return group((p) => {
    table(p, 2.7, 0.95);
    // 앞을 두른 줄무늬 천 (판매대마다 색이 다르다)
    for (let i = 0; i < 7; i++) {
      const x = -1.053 + i * 0.351;
      const color = i % 2 ? 0xfff6e8 : stripe;
      block(p, color, [0.352, 0.34, 0.05], [x, 0.45, 0.49], 0.02);
      part(p, 'ball', color, [0.35, 0.22, 0.05], [x, 0.28, 0.49]);
    }
  });
}

export function campfire() {
  const g = group((p) => {
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2;
      part(p, 'ball', i % 2 ? 0x9aa0ab : 0x7d848f, [0.4, 0.3, 0.4], [Math.cos(a) * 0.76, 0.12, Math.sin(a) * 0.76]);
    }
    for (const r of [0.7, -0.7, 0]) part(p, 'capsule', 0x6b4128, [0.18, 0.45, 0.18], [0, 0.14, 0]).rotation.set(0, r, Math.PI / 2);
    for (const x of [-1, 1]) {
      block(p, 0x8a5c39, [0.14, 1.55, 0.14], [x, 0.77, 0], 0.05);
      part(p, 'ball', 0x8a5c39, [0.22, 0.16, 0.22], [x, 1.58, 0]);
    }
  });
  const flames = [[0, 0xff7a1a, 0.7], [0.2, 0xffc02e, 0.46], [-0.22, 0xff4d1a, 0.5]].map(([x, color, size]) => {
    const flame = part(g, 'cone', color, [size, size * 1.3, size], [x, 0.3 + size * 0.5, 0], { emissive: color, emissiveIntensity: 0.9 });
    flame.castShadow = false;
    return flame;
  });
  const spit = new THREE.Group();
  spit.position.y = 1.4;
  part(spit, 'tube', 0x6b4a2e, [0.06, 2.15, 0.06], [0, 0, 0]).rotation.z = Math.PI / 2;
  const roast = item('grill');
  roast.scale.setScalar(1.7);
  roast.position.y = -0.17;
  spit.add(roast);
  g.add(spit);
  const light = new THREE.PointLight(0xff8a2a, 5, 6, 1.6);
  light.position.set(0, 1.1, 0.6);
  g.add(light);
  Object.assign(g.userData, { flames, spit, light });
  return g;
}

// 홀의 둥근 식탁과 의자
export function diningTable() {
  return group((p) => {
    part(p, 'tube', 0x8a5c39, [0.3, 0.6, 0.3], [0, 0.3, 0]);
    part(p, 'tube', 0xc98f58, [1.55, 0.14, 1.55], [0, 0.66, 0]);
    part(p, 'torus', 0x8a5c39, [1.55, 1.55, 0.5], [0, 0.66, 0]).rotation.x = Math.PI / 2;
    part(p, 'tube', 0x4a4f57, [0.46, 0.08, 0.46], [0, 0.77, 0.15]); // 불판
    for (const x of [-1, 1]) {
      block(p, 0xb9804f, [0.42, 0.34, 0.46], [x, 0.17, 0.1], 0.08);
      block(p, 0xe8574d, [0.44, 0.08, 0.48], [x, 0.37, 0.1], 0.04);
    }
  });
}

// 먹고 남긴 그릇
export function dishes() {
  return group((p) => {
    for (const [x, z, n] of [[-0.3, 0.1, 3], [0.3, -0.1, 2], [0.1, 0.4, 1]]) {
      for (let i = 0; i < n; i++) part(p, 'tube', i % 2 ? 0xdfe6ee : 0xffffff, [0.4, 0.05, 0.4], [x, 0.76 + i * 0.07, z]);
    }
    part(p, 'capsule', 0xf2e9d8, [0.05, 0.2, 0.05], [-0.1, 0.8, -0.35]).rotation.z = Math.PI / 2.4;
    part(p, 'ball', 0xc27b4a, [0.14, 0.05, 0.12], [-0.3, 0.98, 0.1]);
  });
}

// 고기 창고: 지붕 있는 저장고
export function storeShed() {
  return group((p) => {
    block(p, 0xa86f44, [2.2, 1.6, 3.2], [-0.3, 0.8, 0], 0.12);
    block(p, 0x4f6f8f, [2.5, 0.22, 3.6], [-0.2, 1.75, 0], 0.08).rotation.z = -0.18;
    block(p, 0xf2fbff, [2.3, 0.1, 3.4], [-0.22, 1.9, 0], 0.05).rotation.z = -0.18;
    block(p, 0x39434f, [0.1, 1.2, 1.7], [0.82, 0.62, 0], 0.04);
    for (const z of [-0.5, 0, 0.5]) {
      part(p, 'tube', 0xcfd8e2, [0.04, 0.4, 0.04], [0.95, 1.2, z]);
      part(p, 'ball', 0xd9555a, [0.26, 0.4, 0.3], [0.95, 0.86, z]);
    }
    for (const z of [-1.3, 1.3]) block(p, 0xd9a066, [0.5, 0.42, 0.5], [1.1, 0.21, z], 0.08);
  });
}

// 숯가마
export function kiln() {
  return group((p) => {
    part(p, 'ball', 0xb06a4a, [1.7, 1.9, 1.7], [0, 0.3, 0]);
    for (const y of [0.3, 0.75]) part(p, 'torus', 0x8c4f36, [1.66 - y * 0.35, 1.66 - y * 0.35, 0.5], [0, y, 0]).rotation.x = Math.PI / 2;
    block(p, 0x2b2024, [0.3, 0.5, 0.6], [0.78, 0.3, 0], 0.1);
    part(p, 'ball', 0xff8a3a, [0.16, 0.2, 0.34], [0.9, 0.18, 0]);
    part(p, 'tube', 0x6b4a3a, [0.32, 0.6, 0.32], [-0.2, 1.3, 0]);
  });
}

export function trashBin() {
  return group((p) => {
    part(p, 'tube', 0x7f9ab5, [0.82, 0.74, 0.82], [0, 0.37, 0]);
    for (const y of [0.14, 0.62]) part(p, 'torus', 0x5d738c, [0.83, 0.83, 0.5], [0, y, 0]).rotation.x = Math.PI / 2;
    part(p, 'tube', 0x39434f, [0.68, 0.02, 0.68], [0, 0.75, 0]);
  });
}

export function belt(path) {
  return group((p) => {
    for (let i = 0; i + 1 < path.length; i++) {
      const [ax, az] = path[i];
      const [bx, bz] = path[i + 1];
      const length = Math.hypot(bx - ax, bz - az);
      const strip = new THREE.Group();
      block(strip, 0x55606f, [0.46, 0.1, length + 0.46], [0, 0.55, 0], 0.05);
      for (const x of [-0.27, 0.27]) block(strip, 0xf4b942, [0.09, 0.16, length + 0.5], [x, 0.56, 0], 0.04);
      for (let z = -length / 2; z <= length / 2; z += 0.4) part(strip, 'tube', 0x8b97a8, [0.07, 0.4, 0.07], [0, 0.595, z]).rotation.z = Math.PI / 2;
      for (let z = -length / 2 + 0.2; z <= length / 2; z += 1.4) {
        for (const x of [-0.18, 0.18]) block(strip, 0x39434f, [0.11, 0.5, 0.11], [x, 0.25, z], 0.04);
      }
      strip.position.set((ax + bx) / 2, 0, (az + bz) / 2);
      strip.rotation.y = Math.atan2(bx - ax, bz - az);
      p.add(strip);
    }
  });
}

export function arrow() {
  const g = new THREE.Group();
  const glow = { emissive: 0x2a9a3c, emissiveIntensity: 0.6 };
  block(g, 0x4be05c, [0.28, 0.46, 0.2], [0, 0.55, 0], 0.09, glow);
  part(g, 'cone', 0x4be05c, [0.74, 0.5, 0.42], [0, 0.1, 0], glow).rotation.z = Math.PI;
  return g;
}

export function harpoon() {
  return group((p) => {
    part(p, 'capsule', 0x9c6b43, [0.08, 0.6, 0.08], [0, 0, 0]);
    part(p, 'cone', 0xdfe6ee, [0.18, 0.34, 0.1], [0, -0.82, 0]).rotation.z = Math.PI;
    part(p, 'torus', 0xe8574d, [0.12, 0.12, 0.6], [0, 0.55, 0]).rotation.x = Math.PI / 2;
  });
}
