// 스테이지별 최고 기록과 별점. 앞 스테이지를 깨면 다음이 열린다
import { STAGES } from '../data/stages.js';

export const starsFor = (seconds) => (seconds <= 12 * 60 ? 3 : seconds <= 18 * 60 ? 2 : 1);

export function readProgress(text) {
  const progress = {};
  try {
    const data = JSON.parse(text);
    for (const { id } of STAGES) {
      const record = data?.[id];
      if (record && Number.isFinite(record.best) && record.best >= 0 && [1, 2, 3].includes(record.stars)) {
        progress[id] = { best: record.best, stars: record.stars, ...(record.crown === true && { crown: true }) };
      }
    }
  } catch { /* 처음부터 */ }
  return progress;
}

// crown: 물건을 모두 사고 깼다
export function finishStage(progress, id, seconds, crown = false) {
  const before = progress[id];
  return {
    ...progress,
    [id]: {
      best: Math.min(seconds, before?.best ?? Infinity), stars: Math.max(starsFor(seconds), before?.stars ?? 1),
      ...((crown || before?.crown) && { crown: true }),
    },
  };
}

export const isUnlocked = (progress, number, all = false) => all || number === 1 || Boolean(progress[STAGES[number - 2].id]);
