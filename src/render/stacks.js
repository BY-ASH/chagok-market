// 물건 탑, 사람이 든 짐, 낚시터
import * as THREE from '../../vendor/three/three.module.js';
import * as M from './models.js';
import { part, solid } from './shapes.js';
import { groupOf } from '../game/stations.js';

const matrix = new THREE.Matrix4();

// 물건 탑. 같은 물건은 한 번에 그린다. place(i) → [x, y, z, 돌림]
export function createStack(parent, place, capacity) {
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

export const columns = (count, dx = 0.62, dy = 0.17, dz = 0) => (i) => [((i % count) - (count - 1) / 2) * dx, Math.floor(i / count) * dy, dz];

// 짐은 한 층에 2개씩, 층마다 엇갈려 쌓아 어느 방향에서도 두툼해 보이게 한다
const bundle = (i) => {
  const layer = Math.floor(i / 2);
  const side = (i % 2 ? 1 : -1) * 0.15;
  return layer % 2 ? [side, layer * 0.17, 0, Math.PI / 2] : [0, layer * 0.17, side, 0];
};

// 사람이 든 짐: 먼저 든 종류는 등에, 다른 종류는 가슴 앞에
export function createLoad(model) {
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
export function createPool(stage, place) {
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

