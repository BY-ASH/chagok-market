import { STAGE } from './data/stage-fish.js';
import { createState } from './game/state.js';
import { step } from './game/step.js';
import { serialize, deserialize } from './game/save.js';
import { createView } from './render/view.js';
import { createJoystick } from './ui/joystick.js';
import { createHud } from './ui/hud.js';
import { createAudio } from './audio.js';

const KEY = 'game3.save';
// 저장 공간을 못 쓰는 환경에서도 게임은 계속된다
const storage = {
  get() { try { return localStorage.getItem(KEY); } catch { return null; } },
  set(value) { try { localStorage.setItem(KEY, value); } catch { /* 저장 불가 */ } },
  clear() { try { localStorage.removeItem(KEY); } catch { /* 저장 불가 */ } },
};

let state = deserialize(storage.get(), STAGE) ?? createState(STAGE, Date.now());
let restarting = false;
const save = () => { if (!restarting) storage.set(serialize(state)); };

const view = createView(document.getElementById('scene'), STAGE);
const pad = document.getElementById('pad');
const stick = createJoystick(pad);
const audio = createAudio();
const hud = createHud(document.getElementById('hud'), STAGE, {
  onMute: audio.setMuted,
  alreadyDone: state.done,
  onRestart: () => { restarting = true; storage.clear(); location.reload(); },
});

for (const type of ['pointerdown', 'pointerup', 'keydown']) window.addEventListener(type, audio.unlock);
window.addEventListener('resize', view.resize);
window.addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
setInterval(save, 2000);

function tick(dt, input) {
  for (const event of new Set(step(state, STAGE, input, dt))) audio.play(event);
  hud.sync(state, view.sync(state, dt));
}

// 확인용: 화면이 가려져 그리기가 멈춘 상태에서도 시간을 진행시킨다
window.game3 = {
  get state() { return state; },
  advance(seconds, input = { dx: 0, dz: 0 }) {
    for (let i = 0; i < seconds * 10; i++) tick(0.1, input);
  },
};

let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  requestAnimationFrame(frame); // 먼저 예약해 두면 한 번 오류가 나도 멈추지 않는다
  tick(dt, stick.read());
}
requestAnimationFrame(frame);
