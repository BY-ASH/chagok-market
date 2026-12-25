import { available, remaining } from '../game/shop.js';
import { tip } from '../game/hint.js';
import { STAGES } from '../data/stages.js';
import { isUnlocked } from '../game/progress.js';
import { skillReady } from '../game/skill.js';
import { createBook } from './book.js';
import { affordable } from '../game/upgrades.js';

const clock = (seconds) => `${Math.floor(seconds / 60)}분 ${Math.floor(seconds % 60)}초`;

export function createHud(root, stage, { settings, progress, onSettings, onRestart, onFinish, onStage, alreadyDone, state: current, act, look, onLook, skipHome }) {
  const $ = (id) => root.querySelector(id);
  const set = (element, text) => { if (element.textContent !== text) element.textContent = text; };
  $('#howFlow').textContent = stage.stroll ? `${stage.theme.how} 🚪 옆문으로 나가면 ${stage.stroll.name}를 구경해요.` : stage.theme.how;
  const done = $('#done');
  const menu = $('#menu');
  const banner = $('#banner');
  let dismissed = alreadyDone; // 이미 본 완료 화면은 다시 띄우지 않는다
  let bannerTimer = 0;
  function showBanner(text) {
    set(banner, text);
    banner.hidden = false;
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => { banner.hidden = true; }, 2200);
  }

  const toggles = [['#sound', 'sound', '효과음'], ['#music', 'music', '음악'], ['#vibrate', 'vibrate', '진동']];
  const paint = () => { for (const [id, key, label] of toggles) set($(id), `${label} ${settings[key] ? '켬' : '끔'}`); };
  for (const [id, key] of toggles) {
    $(id).addEventListener('click', () => { settings[key] = !settings[key]; paint(); onSettings(settings); });
  }
  paint();

  $('#gear').addEventListener('click', () => { menu.hidden = false; });
  const book = createBook(root, stage, { state: current, act, look, onLook, notify: (text) => showBanner(text) });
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

  // 스테이지 목록: 깬 곳은 별, 다음 곳은 열림, 아직 없는 곳은 준비 중
  const map = $('#stages');
  function showStages() {
    const records = progress();
    $('#stageList').replaceChildren(...STAGES.map((entry) => {
      const open = Boolean(entry.data) && isUnlocked(records, entry.number);
      const record = records[entry.id];
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'stage';
      card.disabled = !open;
      const note = !entry.data ? '준비 중' : !open ? '🔒 앞 스테이지를 깨면 열려요' : record ? `${record.crown ? '👑 ' : ''}${'★'.repeat(record.stars)}${'☆'.repeat(3 - record.stars)}  ${clock(record.best)}` : '▶ 시작하기';
      for (const [tag, value] of [['i', entry.icon], ['b', `${entry.number}. ${entry.name}`], ['small', note]]) {
        const piece = document.createElement(tag);
        piece.textContent = value;
        card.append(piece);
      }
      card.addEventListener('click', () => { map.hidden = true; onStage(entry); });
      const row = document.createElement('li');
      row.append(card);
      return row;
    }));
    home.hidden = true;
    map.hidden = false;
  }

  // 처음 화면
  const home = $('#home');
  const howto = $('#howto');
  function showHome() {
    menu.hidden = done.hidden = map.hidden = true;
    book.close();
    set($('#play'), current().stats.seconds > 1 ? '▶ 이어하기' : '▶ 시작하기');
    home.hidden = false;
  }
  $('#play').addEventListener('click', () => { home.hidden = true; });
  $('#pick').addEventListener('click', showStages);
  $('#back').addEventListener('click', showHome);
  $('#how').addEventListener('click', () => { howto.hidden = false; });
  $('#howClose').addEventListener('click', () => { howto.hidden = true; });
  $('#homeSettings').addEventListener('click', () => { menu.hidden = false; });
  $('#homeSkin').addEventListener('click', () => book.show('deco'));
  $('#map').addEventListener('click', showHome);
  $('#doneMap').addEventListener('click', () => { dismissed = true; showHome(); });
  if (skipHome) home.hidden = true;
  else showHome();

  const skill = $('#skill');
  let pressed = false;
  skill.addEventListener('click', () => { pressed = true; });
  window.addEventListener('keydown', (e) => { if (e.code === 'Space') { e.preventDefault(); pressed = true; } });

  return {
    // 누른 것은 한 번만 전한다
    takeSkill() { const was = pressed; pressed = false; return was; },
    // 화면이 열려 있는 동안에는 시간이 흐르지 않는다
    get choosing() { return book.open || [home, map, howto, menu].some((screen) => !screen.hidden); },
    banner: showBanner,
    // edge: 화살표가 화면 밖일 때 가장자리 위치 {x, y, angle}, 안이면 null
    sync(state, edge) {
      set($('#money'), `$${state.money}`);
      set($('#progress'), `가게 ${state.owned.length}/${stage.shop.length}`);
      // 지금 올릴 수 있는 강화 수
      set($('#bookButton em'), `${affordable(state, stage) || ''}`);
      const goal = available(state, stage).sort((a, b) => remaining(state, a) - remaining(state, b))[0];
      $('#goal').hidden = state.done;
      if (!goal) { set($('#goalText'), '📒 장부에서 살 것을 찜해요'); $('#goalBar').style.width = '0'; }
      if (goal) {
        const left = remaining(state, goal);
        set($('#goalText'), affordable(state, stage) ? '⬆ 장부에서 강화할 수 있어요!' : `다음: ${goal.name} $${left}`);
        $('#goalBar').style.width = `${Math.min(100, (state.money / left) * 100)}%`;
      }
      const { active, cooldown } = state.skill;
      const ready = skillReady(state, stage);
      const chosen = stage.skills[state.skillId];
      set(skill.querySelector('i'), chosen.icon);
      set(skill.querySelector('b'), chosen.name);
      skill.disabled = !ready;
      skill.classList.toggle('ready', ready);
      skill.classList.toggle('on', active > 0);
      set(skill.querySelector('span'), active > 0 ? `${Math.ceil(active)}초` : cooldown > 0 ? `${Math.ceil(cooldown)}초 뒤` : ready ? '눌러요!' : `${stage.theme.gatherName}에서`);

      const words = tip(state, stage);
      $('#tip').hidden = !words;
      set($('#tip'), words);

      const pointer = $('#pointer');
      pointer.hidden = !edge;
      if (edge) Object.assign(pointer.style, { left: `${edge.x}px`, top: `${edge.y}px`, transform: `translate(-50%, -50%) rotate(${edge.angle}rad)` });

      if (state.done && !dismissed && done.hidden) {
        const seconds = state.stats.seconds;
        const { best, stars } = onFinish(seconds);
        const next = STAGES[STAGES.findIndex((s) => s.id === stage.id) + 1];
        set($('#next'), next ? `다음 스테이지: ${next.icon} ${next.name}${next.data ? '' : ' (준비 중)'}` : '모든 스테이지를 깼어요!');
        set($('#stars'), '★'.repeat(stars) + '☆'.repeat(3 - stars));
        set($('#result'), `걸린 시간 ${clock(seconds)} · 최고 ${clock(best)} · ${stage.theme.unit} ${state.stats.sold}개`);
        done.hidden = false;
      }
    },
  };
}
