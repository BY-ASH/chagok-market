// 스킨 고르기에 보여 줄 캐릭터 그림. 처음 한 번만 그려 둔다
import * as THREE from '../../vendor/three/three.module.js';
import { person } from './models.js';

const cache = new Map();

export function portraits(skins) {
  if (skins.some((skin) => !cache.has(skin.id))) {
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { return cache; }
    renderer.setSize(200, 240, false);
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x9a7a66, 2.1));
    const sun = new THREE.DirectionalLight(0xffffff, 1.4);
    sun.position.set(2, 3, 4);
    scene.add(sun);
    const camera = new THREE.PerspectiveCamera(28, 200 / 240, 0.1, 20);
    camera.position.set(0, 1.45, 4.2);
    camera.lookAt(0, 0.93, 0);
    for (const skin of skins) {
      const model = person(skin.look);
      model.rotation.y = 0.28;
      scene.add(model);
      renderer.render(scene, camera);
      cache.set(skin.id, renderer.domElement.toDataURL());
      scene.remove(model);
    }
    renderer.dispose();
    renderer.forceContextLoss();
  }
  return cache;
}
