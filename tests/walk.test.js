import test from 'node:test';
import assert from 'node:assert/strict';
import { isTap, createWalker } from '../src/ui/walk.js';

const still = { dx: 0, dz: 0 };
// 걷는 흉내: 입력 방향으로 초당 5칸
function walk(walker, p, seconds, stick = still, block = () => false) {
  for (let i = 0; i < seconds * 20; i++) {
    const { dx, dz } = walker.read(p, stick, 0.05);
    const x = p.x + dx * 0.25; const z = p.z + dz * 0.25;
    if (!block(x, z)) { p.x = x; p.z = z; }
  }
}

test('짧게 톡 누르면 터치, 끌거나 오래 누르면 조이스틱', () => {
  assert.equal(isTap({ x: 10, y: 10, t: 0 }, { x: 14, y: 12, t: 200 }), true);
  assert.equal(isTap({ x: 10, y: 10, t: 0 }, { x: 60, y: 10, t: 200 }), false);
  assert.equal(isTap({ x: 10, y: 10, t: 0 }, { x: 11, y: 10, t: 900 }), false);
});

test('누른 곳까지 걸어가서 멈춘다', () => {
  const w = createWalker(); const p = { x: 0, z: 0 };
  w.to({ x: 3, z: -4 });
  walk(w, p, 3);
  assert.ok(Math.hypot(p.x - 3, p.z + 4) < 0.3, `${p.x},${p.z}`);
  assert.equal(w.target, null);
  assert.deepEqual(w.read(p, still, 0.05), still);
});

test('조이스틱을 움직이면 그쪽이 우선이고 목적지는 지워진다', () => {
  const w = createWalker(); w.to({ x: 5, z: 0 });
  assert.deepEqual(w.read({ x: 0, z: 0 }, { dx: 0, dz: 1 }, 0.05), { dx: 0, dz: 1 });
  assert.equal(w.target, null);
});

test('벽에 막혀 못 가면 포기한다', () => {
  const w = createWalker(); const p = { x: 0, z: 0 };
  w.to({ x: 9, z: 0 });
  walk(w, p, 3, still, (x) => x > 2);
  assert.equal(w.target, null);
});
