// 도형 재료: 둥근 상자, 색 입히기, 여러 조각을 하나로 합치기
import * as THREE from '../../vendor/three/three.module.js';

const cache = new Map();
const cached = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };

export const G = {
  ball: new THREE.SphereGeometry(0.5, 12, 9),
  bead: new THREE.SphereGeometry(0.5, 6, 4), // 작은 알갱이는 더 가볍게
  tube: new THREE.CylinderGeometry(0.5, 0.5, 1, 10),
  cone: new THREE.ConeGeometry(0.5, 1, 10),
  capsule: new THREE.CapsuleGeometry(0.5, 1, 3, 8),
  torus: new THREE.TorusGeometry(0.5, 0.09, 5, 14),
  smile: new THREE.TorusGeometry(0.5, 0.16, 5, 10, Math.PI).rotateZ(Math.PI), // 웃는 입
};

// 모서리가 둥근 상자
export function roundedBox(w, h, d, radius = 0.08) {
  return cached(`${w},${h},${d},${radius}`, () => {
    const r = Math.min(radius, w / 2, h / 2, d / 2) - 0.001;
    const geometry = new THREE.BoxGeometry(w, h, d, 3, 3, 3);
    const position = geometry.attributes.position;
    const normal = geometry.attributes.normal;
    const v = new THREE.Vector3();
    const core = new THREE.Vector3();
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i);
      // 가장자리 칸은 둥근 부분에, 안쪽 칸은 평평한 면에 놓는다
      const snap = (value, size) => (Math.abs(value) > size / 6 + 0.001 ? value : Math.sign(value) * (size / 2 - r));
      v.set(snap(v.x, w), snap(v.y, h), snap(v.z, d));
      core.set(
        THREE.MathUtils.clamp(v.x, -w / 2 + r, w / 2 - r),
        THREE.MathUtils.clamp(v.y, -h / 2 + r, h / 2 - r),
        THREE.MathUtils.clamp(v.z, -d / 2 + r, d / 2 - r),
      );
      v.sub(core);
      if (v.lengthSq() < 1e-8) v.fromBufferAttribute(normal, i);
      v.normalize();
      normal.setXYZ(i, v.x, v.y, v.z);
      core.addScaledVector(v, r);
      position.setXYZ(i, core.x, core.y, core.z);
    }
    return geometry;
  });
}

const materials = new Map();
export function mat(color, extra = {}) {
  const key = color + JSON.stringify(extra);
  if (!materials.has(key)) materials.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0, ...extra }));
  return materials.get(key);
}

// 크기가 1인 도형을 늘려 붙인다
export function part(parent, shape, color, [w, h, d], [x, y, z], extra) {
  const small = shape === 'ball' && Math.max(w, h, d) <= 0.2;
  const mesh = new THREE.Mesh(G[small ? 'bead' : shape], mat(color, extra));
  mesh.scale.set(w, h, d);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function block(parent, color, [w, h, d], [x, y, z], radius = 0.08, extra) {
  const mesh = new THREE.Mesh(roundedBox(w, h, d, radius), mat(color, extra));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export const painted = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0 });

// 여러 도형을 색까지 담은 하나의 모양으로 합친다 (그리기 횟수를 줄인다)
export function merge(group) {
  group.updateMatrixWorld(true);
  const position = [];
  const normal = [];
  const color = [];
  group.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    geometry.applyMatrix4(mesh.matrixWorld);
    for (const value of geometry.attributes.position.array) position.push(value);
    for (const value of geometry.attributes.normal.array) normal.push(value);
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

export function solid(group, shadow = true) {
  const mesh = new THREE.Mesh(merge(group), painted);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  return mesh;
}
