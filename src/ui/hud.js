import { available, remaining } from '../game/shop.js';
import { tip } from '../game/hint.js';

const clock = (seconds) => `${Math.floor(seconds / 60)}분 ${Math.floor(seconds % 60)}초`;

export function createHud(root, stage, { settings, onSettings, onRestart, onFinish, alreadyDone }) {
  const $ = (id) => root.querySelector(id);
  const set = (element, text) => { if (element.textContent !== text) element.textContent = text; };
  const done = $('#done');
  const menu = $('#menu');
  const banner = $('#banner');
  let dismissed = alreadyDone; // 이미 본 완료 화면은 다시 띄우지 않는다
  let bannerTimer = 0;

  const toggles = [['#sound', 'sound', '효과음'], ['#music', 'music', '음악'], ['#vibrate', 'vibrate', '진동']];
  const paint = () => { for (const [id, key, label] of toggles) set($(id), `${label} ${settings[key] ? '켬' : '끔'}`); };
  for (const [id, key] of toggles) {
    $(id).addEventListener('click', () => { settings[key] = !settings[key]; paint(); onSettings(settings); });
  }
  paint();

  $('#gear').addEventListener('click', () => { menu.hidden = false; });
  $('#close').addEventListener('click', () => { menu.hidden = true; });
  $('#full').addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  });
  $('#full').hidden = !document.documentElement.requestFullscreen;
  const restart = () => { if (confirm('처음부터 다시 할까요? 지금 가게는 사라져요.')) onRestart(); };
  $('#restart').addEventListener('click', restart);
  $('#again').addEventListener('click', restart);
  $('#keep').addEventListener('click', () => { dismissed = true; done.hidden = true; });

  return {
    banner(text) {
      set(banner, text);
      banner.hidden = false;
      clearTimeout(bannerTimer);
      bannerTimer = setTimeout(() => { banner.hidden = true; }, 2200);
    },
    // edge: 화살표가 화면 밖일 때 가장자리 위치 {x, y, angle}, 안이면 null
    sync(state, edge) {
      set($('#money'), `$${state.money}`);
      set($('#progress'), `가게 ${state.owned.length}/${stage.shop.length}`);
      const goal = available(state, stage).sort((a, b) => remaining(state, a) - remaining(state, b))[0];
      $('#goal').hidden = !goal;
      if (goal) {
        const left = remaining(state, goal);
        set($('#goalText'), `다음: ${goal.name} $${left}`);
        $('#goalBar').style.width = `${Math.min(100, (state.money / left) * 100)}%`;
      }
      const words = tip(state);
      $('#tip').hidden = !words;
      set($('#tip'), words);

      const pointer = $('#pointer');
      pointer.hidden = !edge;
      if (edge) Object.assign(pointer.style, { left: `${edge.x}px`, top: `${edge.y}px`, transform: `translate(-50%, -50%) rotate(${edge.angle}rad)` });

      if (state.done && !dismissed && done.hidden) {
        const seconds = state.stats.seconds;
        const stars = seconds <= 20 * 60 ? 3 : seconds <= 30 * 60 ? 2 : 1;
        const best = onFinish(seconds);
        set($('#stars'), '★'.repeat(stars) + '☆'.repeat(3 - stars));
        set($('#result'), `걸린 시간 ${clock(seconds)} · 최고 ${clock(best)} · 판 생선 ${state.stats.sold}개`);
        done.hidden = false;
      }
    },
  };
}
