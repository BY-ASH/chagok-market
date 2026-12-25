export function joystickVector(start, now, radius = 60) {
  const x = now.x - start.x;
  const y = now.y - start.y;
  const length = Math.hypot(x, y);
  if (length <= 5) return { dx: 0, dz: 0 };
  const scale = 1 / Math.max(radius, length);
  return { dx: x * scale, dz: y * scale };
}

import { isTap } from './walk.js';

const KEYS = {
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
  ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
};

export function createJoystick(element, onTap = () => {}) {
  const ring = document.createElement('div');
  ring.className = 'stick';
  ring.append(document.createElement('i'));
  element.append(ring);

  const held = new Set();
  let id = null;
  let start = null;
  let drag = { dx: 0, dz: 0 };

  const stop = () => {
    id = null;
    drag = { dx: 0, dz: 0 };
    ring.style.display = 'none';
  };

  element.addEventListener('pointerdown', (e) => {
    if (id !== null || !e.isPrimary || e.button > 0) return; // 첫 손가락만 따른다
    id = e.pointerId;
    start = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    element.setPointerCapture(id);
    Object.assign(ring.style, { display: 'block', left: `${start.x}px`, top: `${start.y}px` });
    ring.firstChild.style.transform = 'translate(0, 0)';
  });
  element.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    drag = joystickVector(start, { x: e.clientX, y: e.clientY });
    ring.firstChild.style.transform = `translate(${drag.dx * 40}px, ${drag.dz * 40}px)`;
  });
  element.addEventListener('pointerup', (e) => {
    if (e.pointerId !== id) return;
    const end = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    if (isTap(start, end)) onTap(end);
    stop();
  });
  for (const type of ['pointercancel', 'lostpointercapture']) {
    element.addEventListener(type, (e) => { if (e.pointerId === id) stop(); });
  }
  window.addEventListener('keydown', (e) => { if (KEYS[e.code] && !e.ctrlKey && !e.metaKey && !e.altKey) { held.add(e.code); e.preventDefault(); } });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  const release = () => { held.clear(); stop(); };
  window.addEventListener('blur', release);
  document.addEventListener('visibilitychange', release);

  return {
    read() {
      if (!held.size) return drag;
      let dx = 0;
      let dz = 0;
      for (const code of held) { dx += KEYS[code][0]; dz += KEYS[code][1]; }
      return { dx, dz };
    },
  };
}
