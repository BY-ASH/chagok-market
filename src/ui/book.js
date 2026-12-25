// 가게 장부: 살 것 찜하기, 일꾼, 강화, 장사, 꾸미기
import { STYLES } from '../data/styles.js';
import { buyable, remaining } from '../game/shop.js';
import { JOBS } from '../game/actions.js';
import { workerStats } from '../game/workers.js';
import { levelInfo, levelOpen } from '../game/upgrades.js';
import { SKINS } from '../data/skins.js';
import { portraits } from '../render/portrait.js';

const TABS = [['shop', '사기'], ['staff', '일꾼'], ['power', '강화'], ['trade', '장사'], ['deco', '꾸미기']];

const make = (tag, props = {}, ...children) => {
  const element = Object.assign(document.createElement(tag), props);
  element.append(...children);
  return element;
};
const button = (label, onClick, props = {}) => {
  const element = make('button', { type: 'button', textContent: label, ...props });
  element.addEventListener('click', onClick);
  return element;
};
const row = (title, note, ...buttons) => make('div', { className: 'row' },
  make('div', {}, make('b', { textContent: title }), make('small', { textContent: note })), make('div', { className: 'acts' }, ...buttons));
const head = (text) => make('h3', { textContent: text });
// 그림이 있는 카드: 일꾼과 강화
const card = (icon, title, note, ...rest) => make('div', { className: 'card2' },
  make('span', { className: 'icon', textContent: icon }),
  make('div', { className: 'text' }, make('b', { textContent: title }), make('small', { textContent: note })), ...rest);
const fact = (icon, name, value) => make('div', {}, make('span', { textContent: icon }), make('small', { textContent: name }), make('b', { textContent: value }));
const dots = (at, max) => '●'.repeat(at) + '○'.repeat(max - at);
const iconButton = (icon, label, onClick, props) => {
  const element = button('', onClick, props);
  element.append(make('span', { textContent: icon }), label);
  return element;
};
const payButton = (s, cost, label, onClick) => button(s.money < cost ? `$${cost} · $${cost - s.money} 모자라요` : `$${cost} ${label}`, onClick,
  { className: 'pay', disabled: s.money < cost });
const css = (color) => `#${color.toString(16).padStart(6, '0')}`;

export function createBook(root, stage, { state, act, look, onLook, notify }) {
  const $ = (id) => root.querySelector(id);
  const panel = $('#book');
  const body = $('#bookBody');
  let tab = 'shop';
  const nameOf = (id) => stage.shop.find((item) => item.id === id)?.name ?? id;
  const run = (action) => { act(action); render(); };

  const pages = {
    shop(s) {
      const open = buyable(s, stage);
      const recommended = new Set(open.slice(0, 3).map((i) => i.id));
      const full = !s.pins.includes(null);
      const waiting = [];
      const locked = [];
      const owned = [];
      for (const item of stage.shop) {
        const pinned = s.pins.includes(item.id);
        if (s.owned.includes(item.id)) owned.push(item.name);
        else if (open.includes(item) || pinned) {
          waiting.push(row(`${item.name}  $${remaining(s, item)}`, `${recommended.has(item.id) ? '⭐ 추천 · ' : ''}${item.about}`,
            pinned ? button('빼기', () => run({ type: 'unpin', id: item.id }), { className: 'on' }) : button('찜', () => run({ type: 'pin', id: item.id }), { disabled: full })));
        } else {
          const need = item.atLeast ? `물건 ${s.owned.length}/${item.atLeast}개`
            : item.any.length ? '일꾼이 한 명 필요' : `${item.requires.filter((id) => !s.owned.includes(id)).map(nameOf).join(', ')} 먼저`;
          locked.push(row(`🔒 ${item.name}  $${item.price}`, need));
        }
      }
      return [make('p', { textContent: `찜한 것만 마당에 나타나요 (${s.pins.filter(Boolean).length}/3). 그 칸에 서면 돈을 내요.` }),
        ...waiting, head('아직 잠김'), ...locked, head(`산 것 ${owned.length}개`), make('p', { textContent: owned.join(' · ') || '아직 없어요' })];
    },
    staff(s) {
      const jobs = stage.jobs ?? JOBS;
      const stats = workerStats(s, stage);
      const facts = make('div', { className: 'facts' },
        fact('👥', '일꾼', `${s.workers.length}명`), fact('📦', '한 번에', `${stats.carry}개`), fact('👟', '걸음', s.owned.includes('crew') ? '빠름' : '보통'));
      const crew = stage.shop.find((item) => item.id === 'crew');
      const boost = crew && !s.owned.includes('crew')
        ? make('p', { textContent: `'${crew.name}'을 사면 한 번에 ${stage.limits.worker[1]}개, 걸음도 빨라져요.` }) : '';
      const cards = s.workers.map((worker) => {
        const job = jobs.find((j) => j.role === worker.role);
        const name = worker.hire.startsWith('extra') ? `추가 일꾼 ${worker.hire.slice(5)}` : nameOf(worker.hire);
        const choices = jobs.map((other) => {
          const locked = Boolean(other.needs) && !s.owned.includes(other.needs);
          return iconButton(locked ? '🔒' : other.icon, other.name, () => run({ type: 'assign', hire: worker.hire, role: other.role }),
            { className: worker.role === other.role ? 'job on' : 'job', disabled: locked });
        });
        return card(job.icon, `${name} — 지금 ${job.name}`, job.does, make('div', { className: 'jobs' }, ...choices));
      });
      const cost = stage.hire[s.hired];
      const hire = card('➕', `일꾼 더 뽑기 ${dots(s.hired, stage.hire.length)}`,
        cost === undefined ? '더 뽑을 수 없어요' : '바로 와서 나르기를 시작해요. 일은 나중에 바꿀 수 있어요.',
        cost === undefined ? '' : payButton(s, cost, '뽑기', () => run({ type: 'hire' })));
      return [facts, boost, ...cards, cards.length ? '' : make('p', { textContent: '아직 일꾼이 없어요. 장부의 [사기]에서 찜하거나 아래에서 뽑으세요.' }), hire];
    },
    power(s) {
      return Object.entries(stage.levels).map(([id, level]) => {
        if (!levelOpen(s, stage, id)) return card('🔒', level.name, '일꾼을 한 명이라도 뽑으면 열려요');
        const info = levelInfo(s, stage, id);
        const bar = make('div', { className: 'bar' }, ...Array.from({ length: info.max }, (_, i) => make('i', { className: `${i < info.at ? 'full' : ''}${i % 3 === 2 ? ' gift' : ''}` })));
        const values = make('div', { className: 'values' }, make('span', { textContent: info.now }),
          make('b', { textContent: info.next ? `→ ${info.next}` : '끝까지 올렸어요' }));
        const perks = make('div', { className: 'perks' }, ...level.perks.map((p) => make('div', { className: info.at >= p.at ? 'got' : p === info.perk ? 'soon' : '' },
          make('b', { textContent: `${info.at >= p.at ? '✓' : '🎁'} ${p.name}` }), make('small', { textContent: p.text }))));
        return card(level.icon, `${level.name} ${info.at}/${info.max}단계`, level.does, bar, values, perks,
          info.next ? payButton(s, info.cost, '올리기', () => {
            run({ type: 'level', id });
            const won = level.perks.find((p) => p.at === info.at + 1);
            if (won) notify(`${level.name} ${won.name}! ${won.text}`);
          }) : '');
      });
    },
    trade(s) {
      const locked = s.owned.length < stage.forks.at;
      const forks = ['charcoal', 'turbo'].map((id) => card(id === 'turbo' ? '⚡' : '🪵', stage.forks[id].name, stage.forks[id].about,
        s.fork === id ? make('div', { className: 'chosen', textContent: '✓ 고른 것' })
          : s.fork ? make('small', { textContent: '하나만 고를 수 있어요' })
            : locked ? make('small', { textContent: `🔒 물건 ${s.owned.length}/${stage.forks.at}개` })
              : payButton(s, stage.forks.cost, '고르기', () => run({ type: 'fork', id }))));
      return [head(`${stage.theme.pads.oven}: 둘 중 하나만`), ...forks, head('판매가'), ...Object.entries(stage.prices_modes).map(([mode, info]) => row(info.name, info.about,
        button(s.price === mode ? '지금' : '바꾸기', () => run({ type: 'price', mode }), { className: s.price === mode ? 'on' : '' }))),
      head('스킬 (하나를 골라요)'), ...Object.entries(stage.skills).map(([id, skill]) => row(`${skill.icon} ${skill.name}`, skill.about,
        button(s.skillId === id ? '지금' : '고르기', () => run({ type: 'skill', id }), {
          className: s.skillId === id ? 'on' : '', disabled: s.skillId !== id && s.skill.cooldown > 0,
        })))];
    },
    deco() {
      const choices = look();
      const pictures = portraits(SKINS);
      const skins = make('div', { className: 'skins' }, ...SKINS.map((skin) => {
        const chosen = choices.skin === skin.id;
        const element = button('', () => { if (!chosen) onLook({ skin: skin.id }); }, { className: chosen ? 'skin on' : 'skin' });
        element.append(make('img', { src: pictures.get(skin.id) ?? '', alt: '' }), make('b', { textContent: skin.name }),
          make('small', { textContent: chosen ? '✓ 지금 모습' : skin.about }));
        return element;
      }));
      const colors = Object.entries(STYLES).map(([key, { name, colors: list }]) => row(name, '', ...list.map((color, i) => {
        const chip = button(choices[key] === i ? '✓' : '', () => onLook({ [key]: i }), { className: 'chipColor' });
        chip.style.background = css(color);
        chip.setAttribute('aria-label', `${name} ${i + 1}`);
        return chip;
      })));
      return [make('p', { textContent: '바꾸면 화면을 다시 열어요. 게임은 그대로예요.' }), head('내 캐릭터'), skins, head('가게 색'), ...colors,
        row('마당 좌우 바꾸기', `${stage.theme.gatherName}와 시설 자리가 뒤집혀요`, button(choices.mirror ? '뒤집힘' : '기본', () => onLook({ mirror: !choices.mirror })))];
    },
  };

  function render() {
    const s = state();
    $('#bookMoney').textContent = `$${s.money}`;
    $('#tabs').replaceChildren(...TABS.map(([id, label]) => button(label, () => { tab = id; body.scrollTop = 0; render(); }, { className: tab === id ? 'on' : '' })));
    const top = body.scrollTop;
    body.replaceChildren(...pages[tab](s));
    body.scrollTop = top;
  }

  $('#bookButton').addEventListener('click', () => { panel.hidden = false; render(); });
  $('#bookClose').addEventListener('click', () => { panel.hidden = true; });
  return {
    get open() { return !panel.hidden; },
    close() { panel.hidden = true; },
    show(id) { tab = id; panel.hidden = false; body.scrollTop = 0; render(); },
  };
}
