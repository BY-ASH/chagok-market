// 3단계 보석 공방, 4단계 빵집의 시설 모양
import * as THREE from '../../vendor/three/three.module.js';
import { part, block, solid } from './shapes.js';
import { item, GEM } from './models.js';

const group = (build) => {
  const still = new THREE.Group();
  build(still);
  const g = new THREE.Group();
  g.add(solid(still));
  return g;
};
const flame = (g, x, y, z, color, size) => {
  const mesh = part(g, 'cone', color, [size, size * 1.3, size], [x, y, z], { emissive: color, emissiveIntensity: 0.9 });
  mesh.castShadow = false;
  return mesh;
};
// 굽는 동안 불꽃과 돌아가는 것, 빛
function cooker(g, spit, flames, color) {
  const light = new THREE.PointLight(color, 5, 6, 1.6);
  light.position.set(1, 1.1, 0.6);
  g.add(spit, light);
  Object.assign(g.userData, { flames, spit, light });
  return g;
}

// 광맥: 검은 바위에 색 결정이 솟아 있다
export function vein(color) {
  return group((p) => {
    for (const [x, y, z, s] of [[0, 0.5, 0, 2], [-1, 0.3, 0.2, 1.3], [1, 0.3, 0.1, 1.4], [0.3, 1.1, -0.3, 1.2]]) part(p, 'bead', 0x5b5566, [s, s * 0.85, s * 0.8], [x, y, z]);
    for (const [x, y, z, h, t] of [[-0.6, 0.9, 0.7, 0.9, 0.5], [0, 1.4, 0.5, 1.2, 0], [0.7, 0.9, 0.7, 0.8, -0.6], [-1.3, 0.6, 0.6, 0.6, 0.8], [1.35, 0.55, 0.6, 0.65, -0.8]]) {
      part(p, 'cone', GEM[color], [0.34, h, 0.34], [x, y, z]).rotation.z = t;
      part(p, 'bead', 0xffffff, [0.08, 0.08, 0.08], [x - Math.sin(t) * h * 0.3, y + Math.cos(t) * h * 0.3, z + 0.12]);
    }
  });
}

// 씻는 곳: 물통과 솔
export function washTrough() {
  const g = group((p) => {
    block(p, 0x6d5c4a, [2.4, 0.5, 1], [0, 0.45, 0], 0.1);
    block(p, 0x5fc0ea, [2.15, 0.12, 0.76], [0, 0.72, 0], 0.05);
    for (const x of [-1.05, 1.05]) block(p, 0x4f4238, [0.18, 0.44, 0.9], [x, 0.22, 0], 0.05);
    part(p, 'tube', 0x8b929e, [0.14, 0.8, 0.14], [-0.95, 1.1, -0.35]);
    block(p, 0x8b929e, [0.5, 0.12, 0.14], [-0.74, 1.48, -0.35], 0.05);
  });
  const brush = new THREE.Group();
  brush.position.set(0.15, 0.95, 0);
  part(brush, 'tube', 0xb9804f, [0.5, 0.1, 0.5], [0, 0, 0]).rotation.x = Math.PI / 2;
  for (let i = 0; i < 8; i++) part(brush, 'bead', 0xfff2c9, [0.12, 0.12, 0.12], [Math.cos((i / 8) * 6.28) * 0.28, Math.sin((i / 8) * 6.28) * 0.28, 0]);
  g.add(brush);
  g.userData.blade = brush;
  return g;
}

// 깎기대: 돌림 숫돌과 돋보기
export function gemCutter() {
  return group((p) => {
    block(p, 0x7b6a9b, [2.1, 0.18, 0.95], [0, 0.68, 0], 0.06);
    for (const x of [-0.9, 0.9]) block(p, 0x5b4d78, [0.2, 0.6, 0.8], [x, 0.3, 0], 0.05);
    part(p, 'tube', 0xcfd8e2, [0.7, 0.1, 0.7], [-0.15, 0.82, 0]);
    part(p, 'torus', 0xf2c14e, [0.45, 0.45, 0.8], [0.55, 1.2, 0]);
    block(p, 0x8a5c39, [0.08, 0.4, 0.08], [0.55, 0.92, 0], 0.02);
    for (const [x, c] of [[-0.75, GEM.r], [0.85, GEM.b]]) part(p, 'cone', c, [0.2, 0.24, 0.2], [x, 0.9, 0.25]);
  });
}

// 금틀: 쇳물이 끓는 화로
export function goldMold() {
  const g = group((p) => {
    block(p, 0x595f6e, [1.5, 0.9, 1.3], [0, 0.45, 0], 0.18);
    block(p, 0x2b2024, [0.2, 0.45, 0.6], [-0.72, 0.35, 0], 0.08);
    part(p, 'tube', 0x3a3f4a, [1.05, 0.28, 1.05], [0, 1, 0]);
    part(p, 'tube', 0xffc53a, [0.85, 0.06, 0.85], [0, 1.14, 0], { emissive: 0xff9a1a, emissiveIntensity: 0.8 });
    block(p, 0x595f6e, [0.34, 1.3, 0.34], [0.55, 1.4, -0.45], 0.08);
  });
  const flames = [[-0.8, 0.3, 0, 0xff7a1a, 0.3], [-0.82, 0.25, 0.18, 0xffc02e, 0.2], [-0.82, 0.25, -0.18, 0xff4d1a, 0.2]].map((f) => flame(g, ...f));
  const spit = new THREE.Group();
  spit.position.y = 1.65;
  const ring = item('grill-r');
  ring.scale.setScalar(2);
  spit.add(ring);
  return cooker(g, spit, flames, 0xffb030);
}

// 선물 포장대와 진열대
export function giftTable() {
  return group((p) => {
    block(p, 0x6a4c93, [2.3, 0.16, 0.95], [0, 0.66, 0], 0.06);
    for (const x of [-1, 1]) block(p, 0x503a70, [0.2, 0.6, 0.8], [x, 0.3, 0], 0.05);
    for (const [x, c, s] of [[-0.2, 0xfff0cc, 0.42], [0.25, 0xff6b81, 0.32]]) {
      block(p, c, [s, s * 0.7, s], [x, 0.74 + s * 0.35, 0], 0.05);
      block(p, 0xf2c14e, [0.08, s * 0.72, s + 0.02], [x, 0.74 + s * 0.35, 0], 0.02);
    }
  });
}
export function showcase(cloth) {
  return group((p) => {
    block(p, 0x8a6a4a, [2.7, 0.55, 0.95], [0, 0.36, 0], 0.1);
    block(p, cloth, [2.75, 0.12, 1], [0, 0.68, 0], 0.04);
    for (const x of [-1.3, 1.3]) for (const z of [-0.42, 0.42]) block(p, 0xf2c14e, [0.09, 0.55, 0.09], [x, 0.98, z], 0.03);
    for (let i = 0; i < 6; i++) part(p, 'ball', 0xfff3b0, [0.12, 0.12, 0.12], [-1.1 + i * 0.44, 1.26, -0.42]);
  });
}

export function coalHeap() {
  return group((p) => {
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4;
      const r = 0.15 + (i % 5) * 0.14;
      part(p, 'bead', i % 6 ? 0x34302f : 0x55504e, [0.5, 0.4, 0.45], [Math.cos(a) * r, 0.2 + (i < 4 ? 0.3 : 0), Math.sin(a) * r]);
    }
    block(p, 0x8a5c39, [0.1, 1.1, 0.1], [0.75, 0.55, 0], 0.03).rotation.z = -0.3;
    block(p, 0x8b929e, [0.36, 0.3, 0.06], [0.95, 1.1, 0], 0.03).rotation.z = -0.3;
  });
}

// 수레와 정류장
export function minecart() {
  return group((p) => {
    block(p, 0x8b929e, [1.1, 0.5, 0.85], [0, 0.45, 0], 0.12);
    block(p, 0x39434f, [0.92, 0.1, 0.68], [0, 0.72, 0], 0.04);
    for (const x of [-0.38, 0.38]) for (const z of [-0.45, 0.45]) part(p, 'tube', 0x2b2f36, [0.34, 0.12, 0.34], [x, 0.18, z]).rotation.x = Math.PI / 2;
  });
}
export function rails([a, b]) {
  return group((p) => {
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    const turn = Math.atan2(b.x - a.x, b.z - a.z);
    for (let i = 0; i * 0.5 <= length; i++) {
      const t = (i * 0.5) / length;
      block(p, 0x6b4128, [0.9, 0.06, 0.2], [a.x + (b.x - a.x) * t, 0.05, a.z + (b.z - a.z) * t], 0.02).rotation.y = turn;
    }
    for (const side of [-0.3, 0.3]) block(p, 0xb8c0cc, [0.09, 0.09, length], [(a.x + b.x) / 2 + side, 0.11, (a.z + b.z) / 2], 0.02).rotation.y = turn;
  });
}

// 밀밭: 넓게 일렁이는 밀
export function wheatField() {
  return group((p) => {
    block(p, 0x9a6b3c, [7.2, 0.08, 1.5], [0, 0.04, 0.4], 0.03);
    for (let i = 0; i < 52; i++) {
      const x = -3.4 + (i % 13) * 0.56 + (i % 2) * 0.12;
      const z = -0.15 + Math.floor(i / 13) * 0.37;
      part(p, 'tube', 0xd9a93a, [0.06, 0.62, 0.06], [x, 0.35, z]).rotation.z = Math.sin(i * 1.7) * 0.18;
      part(p, 'bead', 0xf6d86a, [0.16, 0.3, 0.16], [x - Math.sin(i * 1.7) * 0.1, 0.74, z]);
    }
  });
}

// 방아: 작은 풍차. 날개가 돈다
export function windmill() {
  const g = group((p) => {
    part(p, 'cone', 0xf3e3c3, [2.2, 3.4, 2.2], [0, 1.4, 0]);
    part(p, 'cone', 0xc0563a, [1.35, 1, 1.35], [0, 2.95, 0]);
    block(p, 0x7c5433, [0.12, 0.8, 0.55], [1, 0.4, 0], 0.04);
    block(p, 0xb9804f, [0.6, 0.45, 1.6], [1.25, 0.23, 0], 0.08);
  });
  const sails = new THREE.Group();
  sails.position.set(0.3, 2.35, 0.95);
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    block(arm, 0x8a5c39, [0.08, 1.35, 0.06], [0, 0.68, 0], 0.02);
    block(arm, 0xfff8ee, [0.34, 0.9, 0.04], [0.2, 0.85, 0], 0.02);
    arm.rotation.z = (i * Math.PI) / 2;
    sails.add(arm);
  }
  g.add(sails);
  g.userData.blade = sails;
  return g;
}

export function doughTable() {
  return group((p) => {
    block(p, 0xd9b27a, [2.1, 0.16, 0.95], [0, 0.66, 0], 0.06);
    for (const x of [-0.9, 0.9]) block(p, 0xa87c4f, [0.2, 0.6, 0.8], [x, 0.3, 0], 0.05);
    part(p, 'ball', 0xf6dfae, [0.6, 0.34, 0.5], [-0.3, 0.86, 0]);
    part(p, 'tube', 0x8a5c39, [0.16, 0.8, 0.16], [0.45, 0.83, 0]).rotation.x = Math.PI / 2;
    part(p, 'tube', 0xffcf5a, [0.3, 0.3, 0.3], [0.8, 0.9, -0.2]);
  });
}

// 벽돌 오븐: 둥근 지붕과 불 켜진 입구
export function brickOven() {
  const g = group((p) => {
    block(p, 0xa8553c, [2.2, 0.8, 1.6], [0, 0.4, 0], 0.12);
    part(p, 'ball', 0xc96a48, [2.1, 2, 1.55], [0, 0.85, -0.05]);
    for (const x of [-0.6, 0, 0.6]) block(p, 0xe39a74, [0.5, 0.08, 0.06], [x, 0.55, 0.81], 0.02);
    block(p, 0x2b2024, [0.85, 0.55, 0.3], [0, 1.02, 0.66], 0.2);
    part(p, 'tube', 0x8c4f36, [0.34, 1, 0.34], [0.6, 2, -0.3]);
  });
  const flames = [[0, 0.98, 0.8, 0xff7a1a, 0.34], [0.22, 0.94, 0.8, 0xffc02e, 0.24], [-0.22, 0.94, 0.8, 0xff4d1a, 0.24]].map((f) => flame(g, ...f));
  const spit = new THREE.Group();
  spit.position.y = 2.25;
  const loaf = item('grill');
  loaf.scale.setScalar(1.8);
  spit.add(loaf);
  return cooker(g, spit, flames, 0xff8a2a);
}

export function cakeTable() {
  return group((p) => {
    block(p, 0xf7b7c3, [2.3, 0.16, 0.95], [0, 0.66, 0], 0.06);
    for (const x of [-1, 1]) block(p, 0xd98a9c, [0.2, 0.6, 0.8], [x, 0.3, 0], 0.05);
    part(p, 'tube', 0xfff3e6, [0.75, 0.24, 0.75], [0, 0.86, 0]);
    part(p, 'tube', 0xff7a8a, [0.77, 0.07, 0.77], [0, 0.94, 0]);
    part(p, 'tube', 0xfff3e6, [0.46, 0.2, 0.46], [0, 1.08, 0]);
    part(p, 'bead', 0xe8434f, [0.16, 0.16, 0.16], [0, 1.24, 0]);
  });
}
