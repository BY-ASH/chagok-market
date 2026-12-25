// 5~10단계의 모으는 곳과 시설 모양
import * as THREE from '../../vendor/three/three.module.js';
import { part, block, solid } from './shapes.js';
import { GEM } from './models.js';

const group = (build) => {
  const still = new THREE.Group();
  build(still);
  const g = new THREE.Group();
  g.add(solid(still));
  return g;
};

export function fruitTree(color) {
  return group((p) => {
    part(p, 'tube', 0x8a5c39, [0.45, 1.3, 0.45], [0, 0.65, 0]);
    for (const [x, y, z, s] of [[0, 1.9, 0, 2], [-0.7, 1.5, 0.2, 1.3], [0.7, 1.55, 0.1, 1.3]]) part(p, 'ball', 0x4fae5a, [s, s * 0.85, s], [x, y, z]);
    for (const [x, y, z] of [[-0.9, 1.5, 0.8], [-0.3, 2.3, 0.85], [0.4, 1.7, 1], [0.9, 1.45, 0.65], [0.1, 1.3, 0.95]]) part(p, 'ball', GEM[color], [0.34, 0.34, 0.34], [x, y, z]);
  });
}

export function cow() {
  return group((p) => {
    block(p, 0xf8f4ee, [1.7, 0.9, 0.95], [0, 0.85, 0], 0.35);
    for (const [x, z, s] of [[-0.4, 0.46, 0.45], [0.35, 0.46, 0.3], [0.1, -0.46, 0.5]]) part(p, 'ball', 0x3a3236, [s, s * 0.8, 0.08], [x, 0.92, z]);
    for (const x of [-0.6, 0.6]) for (const z of [-0.3, 0.3]) part(p, 'tube', 0xf8f4ee, [0.2, 0.5, 0.2], [x, 0.25, z]);
    block(p, 0xf8f4ee, [0.6, 0.6, 0.6], [1.05, 1.3, 0], 0.22);
    block(p, 0xffb3b8, [0.25, 0.28, 0.45], [1.36, 1.15, 0], 0.1);
    for (const z of [-0.32, 0.32]) part(p, 'cone', 0xe8c27a, [0.14, 0.28, 0.14], [1.0, 1.72, z]);
    part(p, 'tube', 0x9fb0c4, [0.55, 0.45, 0.55], [-1.3, 0.23, 0.55]);
  });
}

export function hive(color) {
  return group((p) => {
    block(p, 0x8a5c39, [1.3, 0.25, 1.1], [0, 0.45, 0], 0.08);
    for (const x of [-0.5, 0.5]) part(p, 'tube', 0x6b4a3a, [0.16, 0.45, 0.16], [x, 0.2, 0]);
    for (const [y, w] of [[0.75, 1.25], [1.12, 1.15], [1.46, 0.95], [1.75, 0.65]]) part(p, 'ball', 0xf2b32e, [w, 0.45, w * 0.9], [0, y, 0]);
    part(p, 'ball', 0x3a2a18, [0.28, 0.28, 0.1], [0, 0.85, 0.6]);
    for (const [x, z] of [[-1, 0.5], [-0.75, 0.85], [0.85, 0.75], [1.1, 0.35]]) {
      part(p, 'tube', 0x3fae52, [0.06, 0.4, 0.06], [x, 0.2, z]);
      part(p, 'ball', GEM[color], [0.32, 0.18, 0.32], [x, 0.46, z]);
    }
  });
}

export function timber() {
  return group((p) => {
    for (const [x, s] of [[-1.1, 1], [0.2, 1.25], [1.3, 0.9]]) {
      part(p, 'tube', 0x8d5b38, [0.3 * s, 0.9 * s, 0.3 * s], [x, 0.45 * s, -0.3]);
      for (const [y, w] of [[1.2, 1.2], [1.75, 0.95], [2.25, 0.65]]) part(p, 'cone', 0x2f7a4a, [w * s, 0.8 * s, w * s], [x, y * s, -0.3]);
    }
    for (const [y, z] of [[0.18, 0.55], [0.18, 0.95], [0.48, 0.75]]) part(p, 'tube', 0x8d5b38, [0.34, 1.4, 0.34], [-0.2, y, z]).rotation.z = Math.PI / 2;
  });
}

export function teaBush() {
  return group((p) => {
    for (const z of [-0.3, 0.55]) {
      for (let i = 0; i < 5; i++) {
        const x = -1.4 + i * 0.7;
        part(p, 'ball', i % 2 ? 0x4fae5a : 0x3f9a4a, [0.85, 0.65, 0.7], [x, 0.32, z]);
        part(p, 'ball', 0x9ae07a, [0.2, 0.14, 0.2], [x + 0.12, 0.66, z]);
      }
    }
  });
}

export function marketStall(color) {
  return group((p) => {
    block(p, 0x8a5c39, [1.9, 0.6, 1], [0, 0.3, 0], 0.08);
    for (const x of [-0.85, 0.85]) part(p, 'tube', 0x6b4a3a, [0.12, 1.9, 0.12], [x, 0.95, -0.35]);
    for (let i = 0; i < 5; i++) block(p, i % 2 ? 0xfff6e8 : GEM[color], [0.42, 0.12, 1.3], [-0.84 + i * 0.42, 1.92, -0.05], 0.04);
    for (let i = 0; i < 8; i++) part(p, 'ball', GEM[color], [0.3, 0.26, 0.3], [-0.7 + (i % 4) * 0.46, 0.72 + Math.floor(i / 4) * 0.12, 0.15 - Math.floor(i / 4) * 0.2]);
    part(p, 'ball', 0xff5a4a, [0.34, 0.42, 0.34], [1.05, 1.5, 0.45]);
  });
}

// 큰 통: 젓개가 돈다
export function vat(color, inside) {
  const g = group((p) => {
    part(p, 'tube', color, [1.7, 0.85, 1.4], [0, 0.55, 0]);
    part(p, 'tube', inside, [1.5, 0.05, 1.22], [0, 0.99, 0]);
    for (const y of [0.3, 0.85]) part(p, 'torus', 0x6b7482, [1.72, 1.42, 0.6], [0, y, 0]).rotation.x = Math.PI / 2;
    for (const x of [-0.65, 0.65]) block(p, 0x4f4238, [0.22, 0.2, 1], [x, 0.1, 0], 0.05);
  });
  const paddle = new THREE.Group();
  paddle.position.set(0, 1.45, 0);
  block(paddle, 0xb9804f, [0.95, 0.12, 0.12], [0, 0, 0], 0.04);
  block(paddle, 0xb9804f, [0.12, 0.95, 0.12], [0, 0, 0], 0.04);
  g.add(paddle);
  g.userData.blade = paddle;
  return g;
}

// 누름틀: 나사와 손잡이가 돈다
export function press(color) {
  const g = group((p) => {
    block(p, 0x8a5c39, [1.9, 0.5, 1.1], [0, 0.35, 0], 0.08);
    part(p, 'tube', color, [1.1, 0.45, 1.1], [0, 0.82, 0]);
    for (const x of [-0.8, 0.8]) block(p, 0x6b4a3a, [0.18, 1.6, 0.24], [x, 1.2, 0], 0.05);
    block(p, 0x6b4a3a, [1.9, 0.22, 0.34], [0, 2.02, 0], 0.07);
  });
  const screw = new THREE.Group();
  screw.position.set(0, 1.55, 0);
  part(screw, 'tube', 0x8b929e, [0.18, 0.9, 0.18], [0, 0, 0]);
  part(screw, 'tube', 0xaab3c0, [0.85, 0.16, 0.85], [0, -0.45, 0]);
  block(screw, 0xd9584c, [1.0, 0.1, 0.12], [0, 0.72, 0], 0.04);
  g.add(screw);
  g.userData.blade = screw;
  return g;
}

// 진열 선반: 칸마다 동그란 것이 얹혀 있다
export function rack(color) {
  return group((p) => {
    for (const x of [-1, 1]) block(p, 0x8a5c39, [0.16, 1.5, 0.8], [x, 0.75, -0.1], 0.05);
    for (const y of [0.45, 0.95, 1.45]) {
      block(p, 0xb9804f, [2.2, 0.1, 0.85], [0, y, -0.1], 0.03);
      if (y > 0.9) for (let i = 0; i < 4; i++) part(p, 'tube', color, [0.36, 0.2, 0.36], [-0.66 + i * 0.44, y + 0.15, -0.25]);
    }
  });
}
