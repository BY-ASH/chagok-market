export function createHud(root, stage, { onMute, onRestart, alreadyDone }) {
  const $ = (id) => root.querySelector(id);
  const money = $('#money');
  const progress = $('#progress');
  const mute = $('#mute');
  const done = $('#done');
  const pointer = $('#pointer');
  let muted = false;
  let dismissed = alreadyDone; // 이미 본 완료 화면은 다시 띄우지 않는다

  mute.addEventListener('click', () => {
    muted = !muted;
    mute.textContent = muted ? '🔇' : '🔊';
    onMute(muted);
  });
  $('#keep').addEventListener('click', () => { dismissed = true; done.hidden = true; });
  $('#restart').addEventListener('click', () => { if (confirm('처음부터 다시 할까요? 지금 가게는 사라져요.')) onRestart(); });
  $('#reset').addEventListener('click', () => { if (confirm('처음부터 다시 할까요? 지금 가게는 사라져요.')) onRestart(); });

  const set = (element, text) => { if (element.textContent !== text) element.textContent = text; };

  return {
    // edge: 화살표가 화면 밖일 때 가장자리 위치 {x, y, angle}, 안이면 null
    sync(state, edge) {
      set(money, `$${state.money}`);
      set(progress, `가게 ${state.owned.length}/${stage.shop.length}`);
      pointer.hidden = !edge;
      if (edge) Object.assign(pointer.style, { left: `${edge.x}px`, top: `${edge.y}px`, transform: `translate(-50%, -50%) rotate(${edge.angle}rad)` });
      if (state.done && !dismissed && done.hidden) {
        const minutes = Math.floor(state.stats.seconds / 60);
        set($('#result'), `걸린 시간 ${minutes}분 ${Math.floor(state.stats.seconds % 60)}초 · 판 생선 ${state.stats.sold}개`);
        done.hidden = false;
      }
    },
  };
}
