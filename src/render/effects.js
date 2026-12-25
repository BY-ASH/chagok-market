// 눈 내림, 연기, 날아가는 물건, 반짝임
import * as THREE from '../../vendor/three/three.module.js';
import { item } from './models.js';

function dot(color) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const c = canvas.getContext('2d');
  const shade = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  shade.addColorStop(0, `rgba(${color},1)`);
  shade.addColorStop(0.55, `rgba(${color},.7)`);
  shade.addColorStop(1, `rgba(${color},0)`);
  c.fillStyle = shade;
  c.fillRect(0, 0, 64, 64);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

export function createEffects(scene) {
  // 눈: 카메라 시선 둘레에서 계속 떨어진다
  const COUNT = 260;
  const flakes = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i++) flakes.set([Math.random() * 24 - 12, Math.random() * 12, Math.random() * 26 - 13], i * 3);
  const snowGeometry = new THREE.BufferGeometry();
  snowGeometry.setAttribute('position', new THREE.BufferAttribute(flakes, 3));
  const snow = new THREE.Points(snowGeometry, new THREE.PointsMaterial({ size: 0.16, map: dot('255,255,255'), transparent: true, depthWrite: false }));
  snow.frustumCulled = false;
  scene.add(snow);

  const smokeMap = dot('214,218,226');
  const puffs = [];
  const flights = [];
  const sparks = [];
  const sparkMap = dot('255,221,90');
  const texts = [];

  const sprite = (map, x, y, z, size) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false }));
    s.position.set(x, y, z);
    s.scale.setScalar(size);
    scene.add(s);
    return s;
  };
  const drop = (list, i) => {
    scene.remove(list[i].object);
    list[i].object.material?.dispose?.();
    list.splice(i, 1);
  };

  return {
    // 글자가 떠올랐다 사라진다
    float(object, x, y, z) {
      if (texts.length >= 10) { scene.remove(texts[0].object); texts[0].object.material.map.dispose(); texts[0].object.material.dispose(); texts.shift(); }
      object.position.set(x, y, z);
      scene.add(object);
      texts.push({ object, age: 0 });
    },
    smoke(x, y, z) { if (puffs.length < 24) puffs.push({ object: sprite(smokeMap, x, y, z, 0.3), age: 0 }); },
    sparkle(x, y, z, count = 8) {
      for (let i = 0; i < count && sparks.length < 60; i++) {
        const a = Math.random() * 6.28;
        sparks.push({ object: sprite(sparkMap, x, y, z, 0.22), age: 0, v: [Math.cos(a) * 1.8, 2 + Math.random() * 2, Math.sin(a) * 1.8] });
      }
    },
    // 물건 하나가 포물선을 그리며 날아간다
    fly(type, from, to) {
      if (flights.length >= 24) return;
      const object = item(type);
      object.position.copy(from);
      scene.add(object);
      flights.push({ object, age: 0, from: from.clone(), to: to.clone() });
    },
    update(dt, focus) {
      for (let i = 0; i < COUNT; i++) {
        flakes[i * 3 + 1] -= dt * (0.7 + (i % 5) * 0.12);
        flakes[i * 3] += Math.sin(flakes[i * 3 + 1] * 1.7 + i) * dt * 0.25;
        if (flakes[i * 3 + 1] < 0) flakes[i * 3 + 1] += 12;
      }
      snow.position.set(focus.x, 0, focus.z);
      snowGeometry.attributes.position.needsUpdate = true;
      for (let i = texts.length - 1; i >= 0; i--) {
        const t = texts[i];
        t.age += dt;
        t.object.position.y += dt * (1.4 - t.age);
        t.object.material.opacity = Math.min(1, (1.3 - t.age) * 3);
        if (t.age > 1.3) { t.object.material.map.dispose(); drop(texts, i); }
      }
      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i];
        p.age += dt;
        p.object.position.y += dt * 0.8;
        p.object.position.x += dt * 0.25;
        p.object.scale.setScalar(0.3 + p.age * 0.55);
        p.object.material.opacity = Math.max(0, 0.6 - p.age * 0.3);
        if (p.age > 2) drop(puffs, i);
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.age += dt;
        s.v[1] -= dt * 7;
        s.object.position.x += s.v[0] * dt;
        s.object.position.y += s.v[1] * dt;
        s.object.position.z += s.v[2] * dt;
        s.object.material.opacity = Math.max(0, 1 - s.age / 0.7);
        if (s.age > 0.7) drop(sparks, i);
      }
      for (let i = flights.length - 1; i >= 0; i--) {
        const f = flights[i];
        f.age += dt;
        const t = Math.min(1, f.age / 0.28);
        f.object.position.lerpVectors(f.from, f.to, t);
        f.object.position.y += Math.sin(t * Math.PI) * 1.1;
        f.object.rotation.y += dt * 12;
        if (t >= 1) { scene.remove(f.object); flights.splice(i, 1); }
      }
    },
  };
}
