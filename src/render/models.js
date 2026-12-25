// 캐릭터, 물건, 작업대
import * as THREE from '../../vendor/three/three.module.js';
import { G, part, block, merge, solid, painted } from './shapes.js';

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
  bill(g, { body, belly }) {
    block(g, body, [0.54, 0.09, 0.3], [0, 0.045, 0], 0.03);
    part(g, 'tube', belly, [0.16, 0.096, 0.16], [0, 0.046, 0]);
  },
};

let theme = null;
const geometries = new Map();
export function setTheme(next) { theme = next; geometries.clear(); }

export function itemGeometry(type) {
  if (!geometries.has(type)) {
    const style = theme.items[type];
    const g = new THREE.Group();
    SHAPES[style.shape](g, style);
    geometries.set(type, merge(g));
  }
  return geometries.get(type);
}
export const item = (type) => {
  const mesh = new THREE.Mesh(itemGeometry(type), painted);
  mesh.castShadow = true;
  return mesh;
};

// 머리가 큰 아기자기한 캐릭터. 팔다리는 어깨·골반에서 움직인다
export function person(coat, trim, hat = null) {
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
    part(leg, 'capsule', 0x5a4236, [0.18, 0.14, 0.18], [0, -0.13, 0]);
    block(leg, 0x7a4f37, [0.23, 0.17, 0.33], [0, -0.28, 0.05], 0.08);
    block(leg, 0xfff4e6, [0.24, 0.06, 0.34], [0, -0.21, 0.05], 0.03);
  }));
  const torso = new THREE.Group();
  part(torso, 'capsule', coat, [0.64, 0.25, 0.54], [0, 0.58, 0]);
  part(torso, 'torus', 0xfff8ee, [0.56, 0.48, 1.1], [0, 0.37, 0]).rotation.x = Math.PI / 2;
  part(torso, 'torus', 0x5b3d2c, [0.62, 0.52, 0.45], [0, 0.55, 0]).rotation.x = Math.PI / 2;
  block(torso, 0xf2c14e, [0.13, 0.1, 0.06], [0, 0.55, 0.27], 0.02);
  part(torso, 'torus', trim, [0.44, 0.4, 1.3], [0, 0.85, 0]).rotation.x = Math.PI / 2;
  block(torso, trim, [0.14, 0.3, 0.07], [0.14, 0.73, 0.25], 0.03);
  body.add(solid(torso));

  const head = new THREE.Group();
  head.position.y = 1.18;
  const skull = new THREE.Group();
  part(skull, 'ball', coat, [0.78, 0.74, 0.72], [0, 0, -0.04]);
  part(skull, 'torus', 0xfff8ee, [0.57, 0.55, 1.5], [0, -0.02, 0.22]);
  part(skull, 'ball', 0xffd9bd, [0.55, 0.52, 0.34], [0, -0.03, 0.17]);
  for (const x of [-0.11, 0.11]) {
    part(skull, 'ball', 0x2b2024, [0.085, 0.11, 0.05], [x, -0.01, 0.335]);
    part(skull, 'ball', 0xffffff, [0.03, 0.035, 0.02], [x + 0.018, 0.022, 0.362]);
    part(skull, 'ball', 0xff9d93, [0.1, 0.06, 0.04], [x * 1.65, -0.1, 0.3]);
  }
  part(skull, 'torus', 0xb4524a, [0.08, 0.06, 0.12], [0, -0.115, 0.333]);
  if (hat !== null) {
    part(skull, 'ball', hat, [0.27, 0.27, 0.27], [0, 0.42, -0.05]);
  } else {
    for (const x of [-0.25, 0.25]) part(skull, 'ball', coat, [0.2, 0.22, 0.14], [x, 0.33, -0.05]);
  }
  head.add(solid(skull));
  body.add(head);

  const arms = [-0.38, 0.38].map((x) => joint(x, 0.8, (arm) => {
    part(arm, 'capsule', coat, [0.19, 0.17, 0.19], [0, -0.16, 0]);
    part(arm, 'torus', 0xfff8ee, [0.19, 0.19, 0.5], [0, -0.3, 0]).rotation.x = Math.PI / 2;
    part(arm, 'ball', 0x8a5a3f, [0.18, 0.18, 0.18], [0, -0.38, 0]);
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
