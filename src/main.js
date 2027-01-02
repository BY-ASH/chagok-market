import { getLang, setLang, translatePage } from './i18n.js';
import { frameDt } from './game/clock.js';
import { STAGES, stageById } from './data/stages.js';
import { createState } from './game/state.js';
import { step } from './game/step.js';
import { loadSave, writeSave, clearSave, loadProgress, PROGRESS } from './game/storage.js';
import { finishStage } from './game/progress.js';
import { act } from './game/actions.js';
import { mirrorStage } from './data/mirror.js';
import { readStyle } from './data/styles.js';
import { readSkin } from './data/skins.js';
import { createView } from './render/view.js';
import { createJoystick } from './ui/joystick.js';
import { createWalker } from './ui/walk.js';
import { createHud } from './ui/hud.js';
import { createAudio } from './audio.js';

// 저장 공간을 못 쓰는 환경에서도 게임은 계속된다
const storage = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* 저장 불가 */ } },
  remove(key) { try { localStorage.removeItem(key); } catch { /* 저장 불가 */ } },
};
const SETTINGS = 'game3.settings';
const CURRENT = 'game3.stage';
const LOOK = 'game3.look';
const SKIP = 'game3.skipHome';
let look = {};
try { look = JSON.parse(storage.get(LOOK)) ?? {}; } catch { /* 기본 모습 */ }
look = { ...readStyle(look), skin: readSkin(look.skin).id, mirror: look.mirror === true };
const base = (stageById(storage.get(CURRENT)) ?? STAGES[0]).data ?? STAGES[0].data;
const STAGE = look.mirror ? mirrorStage(base) : base;
let progress = loadProgress(storage);

const settings = { sound: true, music: true, vibrate: true };
try {
  const saved = JSON.parse(storage.get(SETTINGS));
  for (const key of Object.keys(settings)) if (typeof saved?.[key] === 'boolean') settings[key] = saved[key];
} catch { /* 처음 값 사용 */ }

let state = loadSave(storage, STAGE) ?? createState(STAGE, Date.now());
let restarting = false;
const save = () => { if (!restarting) writeSave(storage, state, STAGE); };

function start() {
  const view = createView(document.getElementById('scene'), STAGE, look);
  // 꾸미기를 바꾸고 다시 열었으면 처음 화면은 건너뛴다
  let skipHome = false;
  try { skipHome = sessionStorage.getItem(SKIP) === '1'; sessionStorage.removeItem(SKIP); } catch { /* 처음 화면 */ }
  const walker = createWalker();
  const stick = createJoystick(document.getElementById('pad'), ({ x, y }) => {
    const point = view.ground(x, y);
    if (point) walker.to(point);
  });
  const audio = createAudio(settings);
  const hud = createHud(document.getElementById('hud'), STAGE, {
    settings,
    alreadyDone: state.done,
    onSettings: () => storage.set(SETTINGS, JSON.stringify(settings)),
    progress: () => progress,
    state: () => state,
    act: (action) => { act(state, STAGE, action); save(); },
    look: () => look,
    onLook: (change) => {
      save();
      storage.set(LOOK, JSON.stringify({ ...look, ...change }));
      // 처음 화면에서 바꿨으면 처음 화면으로 돌아온다
      if (document.getElementById('home').hidden) {
        try { sessionStorage.setItem(SKIP, '1'); } catch { /* 처음 화면이 다시 보일 뿐 */ }
      }
      location.reload();
    },
    skipHome,
    onRestart: () => { restarting = true; clearSave(storage, STAGE); location.reload(); },
    onFinish: (seconds) => {
      progress = finishStage(progress, STAGE.id, seconds, state.owned.length === STAGE.shop.length);
      storage.set(PROGRESS, JSON.stringify(progress));
      return progress[STAGE.id];
    },
    // 다른 스테이지를 고르면 저장하고 다시 연다
    onStage: ({ id }) => {
      if (id === STAGE.id) return;
      save();
      storage.set(CURRENT, id);
      location.reload();
    },
  });
  const buzz = (pattern) => { if (settings.vibrate && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(pattern); };

  // 산 것을 알려 주고 그쪽을 잠깐 비춘다
  function celebrate(id) {
    const item = STAGE.shop.find((i) => i.id === id);
    hud.banner(`${item.name} 오픈!`);
    const path = STAGE.belts[id];
    const where = STAGE.stations[{ season: 'season', packer: 'packer', wood: 'tree' }[id]] ?? (id.startsWith('table') ? STAGE.tables[Number(id.slice(5)) - 1] : undefined);
    if (where) view.spotlight(where.x, where.z);
    else if (path) view.spotlight(...path[1]);
    buzz(60);
  }

  for (const type of ['pointerdown', 'pointerup', 'keydown']) window.addEventListener(type, audio.unlock);
  window.addEventListener('resize', view.resize);
  window.addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  setInterval(save, 2000);

  function tick(dt, input) {
    // 스테이지를 고르는 동안에는 시간이 흐르지 않는다
    const events = hud.choosing ? [] : step(state, STAGE, { ...input, skill: hud.takeSkill() }, dt);
    for (const event of new Set(events)) {
      const [name, id] = event.split(':');
      audio.play(name);
      if (name === 'buy') celebrate(id);
      if (name === 'finale') { hud.banner(STAGE.theme.finaleText); view.spotlight((STAGE.tables?.[1] ?? STAGE.stations.counter).x, (STAGE.tables?.[1] ?? STAGE.stations.counter).z); }
      if (name === 'skill') buzz(30);
      if (name === 'rush') hud.banner('큰 주문이 들어왔어요!');
      if (name === 'festival') hud.banner('🎆 불꽃놀이! 지금은 값 1.5배');
      if (name === 'done') buzz([80, 60, 120]);
    }
    hud.sync(state, view.sync(state, dt, events));
  }

  // 확인용: 화면이 가려져 그리기가 멈춘 상태에서도 시간을 진행시킨다
  window.game3 = {
    get state() { return state; },
    get draw() { return view.info(); },
    advance(seconds, input = { dx: 0, dz: 0 }) {
      for (let i = 0; i < seconds * 10; i++) tick(0.1, input);
    },
  };

  let last = performance.now();
  function frame(now) {
    const dt = frameDt(now, last);
    last = now;
    requestAnimationFrame(frame); // 먼저 예약해 두면 한 번 오류가 나도 멈추지 않는다
    tick(dt, walker.read(state.player, stick.read(), dt));
    view.marker(walker.target);
  }
  requestAnimationFrame(frame);
}

try {
  start();
} catch (error) {
  console.error(error);
  document.body.insertAdjacentHTML('beforeend', '<p style="position:fixed;top:40%;left:16px;right:16px;text-align:center">이 기기에서는 3D 화면을 열 수 없어요. 브라우저를 최신 버전으로 바꿔 주세요.</p>');
}

// 첫 화면의 언어 버튼. 간판(3D)까지 한 번에 바뀌도록 화면을 다시 열어요
for (const b of document.querySelectorAll('.langs button')) {
  b.classList.toggle('on', b.dataset.lang === getLang());
  b.addEventListener('click', () => { if (b.dataset.lang !== getLang()) { setLang(b.dataset.lang); location.reload(); } });
}
translatePage();
