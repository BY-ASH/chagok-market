// 위쪽 목표 막대: 문구와 막대가 늘 같은 것을 가리키게 한다
import { available, remaining } from './shop.js';
import { affordable } from './upgrades.js';

export function goalView(state, stage) {
  const goal = available(state, stage).sort((a, b) => remaining(state, a) - remaining(state, b))[0];
  if (!goal) return { text: affordable(state, stage) ? '⬆ 장부에서 강화할 수 있어요!' : '📒 장부에서 살 것을 찜해요', ratio: 0 };
  const left = remaining(state, goal);
  return state.money >= left ? { text: `💰 ${goal.name} 칸에 서면 사요`, ratio: 1 } : { text: `다음: ${goal.name} $${left}`, ratio: state.money / left };
}
