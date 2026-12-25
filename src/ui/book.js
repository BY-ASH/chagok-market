// 가게 장부: 살 것 찜하기, 일꾼, 강화, 장사, 주문, 꾸미기
import { STYLES } from '../data/styles.js';
import { buyable, remaining } from '../game/shop.js';
import { JOBS } from '../game/actions.js';

const TABS = [['shop', '사기'], ['staff', '일꾼'], ['power', '강화'], ['trade', '장사'], ['orders', '주문'], ['deco', '꾸미기']];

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
const css = (color) => `#${color.toString(16).padStart(6, '0')}`;

export function createBook(root, stage, { state, act, look, onLook }) {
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
      const cost = stage.hire[s.hired];
      const jobs = stage.jobs ?? JOBS;
      const list = s.workers.map((worker) => {
        const name = worker.hire.startsWith('extra') ? `일꾼 ${worker.hire.slice(5)}` : nameOf(worker.hire);
        return row(name, '맡길 일을 고르세요', ...jobs.map((job) => button(job.name, () => run({ type: 'assign', hire: worker.hire, role: job.role }), {
          className: worker.role === job.role ? 'on' : '', disabled: Boolean(job.needs) && !s.owned.includes(job.needs),
        })));
      });
      return [...list, list.length ? '' : make('p', { textContent: '아직 일꾼이 없어요.' }),
        row('일꾼 더 뽑기', cost === undefined ? '더 뽑을 수 없어요' : `바로 뽑아요 · $${cost}`,
          button('뽑기', () => run({ type: 'hire' }), { disabled: cost === undefined || s.money < cost }))];
    },
    power(s) {
      const levels = Object.entries(stage.levels).map(([id, level]) => {
        const at = s.levels[id];
        const cost = level.costs[at];
        return row(`${level.name} ${'●'.repeat(at)}${'○'.repeat(5 - at)}`, cost === undefined ? '끝까지 올렸어요' : `한 단계에 ${level.about} · $${cost}`,
          button('올리기', () => run({ type: 'level', id }), { disabled: cost === undefined || s.money < cost }));
      });
      const locked = s.owned.length < stage.forks.at;
      const forks = ['charcoal', 'turbo'].map((id) => row(stage.forks[id].name, stage.forks[id].about,
        button(s.fork === id ? '선택함' : `$${stage.forks.cost}`, () => run({ type: 'fork', id }), {
          className: s.fork === id ? 'on' : '', disabled: Boolean(s.fork) || locked || s.money < stage.forks.cost,
        })));
      return [...levels, head('갈림길: 하나만 고를 수 있어요'), locked ? make('p', { textContent: `물건 ${stage.forks.at}개를 사면 열려요.` }) : '', ...forks];
    },
    trade(s) {
      return [head('판매가'), ...Object.entries(stage.prices_modes).map(([mode, info]) => row(info.name, info.about,
        button(s.price === mode ? '지금' : '바꾸기', () => run({ type: 'price', mode }), { className: s.price === mode ? 'on' : '' }))),
      head('스킬 (하나를 골라요)'), ...Object.entries(stage.skills).map(([id, skill]) => row(`${skill.icon} ${skill.name}`, skill.about,
        button(s.skillId === id ? '지금' : '고르기', () => run({ type: 'skill', id }), {
          className: s.skillId === id ? 'on' : '', disabled: s.skillId !== id && s.skill.cooldown > 0,
        })))];
    },
    orders(s) {
      const list = s.customers.filter((c) => c.qty > 0).map((c) => {
        const tags = c.finale ? '단체' : c.rush ? '큰 주문' : c.vip ? 'VIP' : '';
        return row(`${stage.theme.orderNames[c.want]} ${c.qty}개 ${tags}`, '',
          button('먼저', () => run({ type: 'first', id: c.id })),
          button('거절', () => run({ type: 'refuse', id: c.id }), { disabled: Boolean(c.finale) }));
      });
      return [make('p', { textContent: '위에 있을수록 먼저 받아요. 거절하면 연속 덤이 끊겨요.' }), ...list];
    },
    deco() {
      const choices = look();
      const colors = Object.entries(STYLES).map(([key, { name, colors: list }]) => row(name, '', ...list.map((color, i) => {
        const chip = button(choices[key] === i ? '✓' : '', () => onLook({ [key]: i }), { className: 'chipColor' });
        chip.style.background = css(color);
        chip.setAttribute('aria-label', `${name} ${i + 1}`);
        return chip;
      })));
      return [make('p', { textContent: '바꾸면 화면을 다시 열어요. 게임은 그대로예요.' }), ...colors,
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
  return { get open() { return !panel.hidden; }, close() { panel.hidden = true; } };
}
