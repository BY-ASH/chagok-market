import test from 'node:test';
import assert from 'node:assert/strict';
import { joystickVector } from '../src/ui/joystick.js';

test('반지름 밖은 길이 1', () => assert.deepEqual(joystickVector({ x: 0, y: 0 }, { x: 600, y: 0 }), { dx: 1, dz: 0 }));
test('반지름 안은 비례', () => assert.deepEqual(joystickVector({ x: 0, y: 0 }, { x: 0, y: 30 }), { dx: 0, dz: 0.5 }));
test('5px 이하는 정지', () => assert.deepEqual(joystickVector({ x: 0, y: 0 }, { x: 3, y: 0 }), { dx: 0, dz: 0 }));
