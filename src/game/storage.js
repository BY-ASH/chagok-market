// 저장 자리: 스테이지마다 따로. storage는 { get, set, remove }
import { serialize, deserialize } from './save.js';
import { readProgress, finishStage } from './progress.js';

export const PROGRESS = 'game3.progress';
const slot = (stage) => `game3.save.${stage.id}`;
const OLD_SAVE = 'game3.save'; // 스테이지가 하나뿐이던 때의 자리 (생선)
const OLD_BEST = 'game3.best';

export function loadSave(storage, stage) {
  const text = storage.get(slot(stage)) ?? (stage.id === 'fish' ? storage.get(OLD_SAVE) : null);
  return deserialize(text, stage);
}

export function writeSave(storage, state, stage) {
  storage.set(slot(stage), serialize(state, stage));
  if (stage.id === 'fish') storage.remove(OLD_SAVE);
}

export function clearSave(storage, stage) {
  storage.remove(slot(stage));
  if (stage.id === 'fish') storage.remove(OLD_SAVE);
}

export function loadProgress(storage) {
  const progress = readProgress(storage.get(PROGRESS));
  const old = Number(storage.get(OLD_BEST));
  return old > 0 && !progress.fish ? finishStage(progress, 'fish', old) : progress;
}
