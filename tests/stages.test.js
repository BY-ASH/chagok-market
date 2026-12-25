import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGE, newGame } from './helpers.js';
import { STAGES, stageById } from '../src/data/stages.js';
import { serialize, deserialize } from '../src/game/save.js';
import { readProgress, finishStage, isUnlocked, starsFor } from '../src/game/progress.js';
import { tip } from '../src/game/hint.js';
import { loadSave, writeSave, loadProgress } from '../src/game/storage.js';

test('스테이지는 10개, 모두 플레이할 수 있다', () => {
  assert.equal(STAGES.length, 10);
  assert.deepEqual(STAGES.map((s) => s.number), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.deepEqual(STAGES.filter((s) => s.data).map((s) => s.id), ['fish', 'meat', 'gem', 'bakery', 'juice', 'cheese', 'honey', 'wood', 'spa', 'market']);
  assert.deepEqual(STAGES.slice(0, 3).map((s) => s.name), ['생선 가게', '고기 식당', '보석 공방']);
  assert.equal(stageById('fish').data, STAGE);
  assert.equal(stageById('meat').data.stroll.previous, STAGE);
  assert.equal(stageById('nothing'), undefined);
});

test('플레이할 수 있는 스테이지는 필요한 테마 정보를 모두 가진다', () => {
  for (const { data } of STAGES.filter((s) => s.data)) {
    for (const item of ['fish', 'cut', 'sea', 'grill', 'seagrill', 'box', 'seabox', 'wood', 'bill']) assert.ok(data.theme.items[item]?.shape, item);
    for (const key of ['gather', 'cutIn', 'seasonIn', 'oven', 'packIn', 'sell', 'cash', 'trash', 'chop']) assert.ok(data.theme.pads[key], key);
    for (const key of ['start', 'raw', 'cut', 'cooked', 'cash', 'takeCooked', 'takeCut']) assert.ok(data.theme.tips[key], key);
  }
});

test('안내 문구는 스테이지 테마에서 온다', () => {
  const s = newGame();
  const other = { ...STAGE, theme: { ...STAGE.theme, tips: { ...STAGE.theme.tips, start: '덫을 보러 가요' } } };
  assert.equal(tip(s, other), '덫을 보러 가요');
});

test('저장은 스테이지별: 다른 스테이지의 저장은 읽지 않는다', () => {
  const text = serialize(newGame(), STAGE);
  assert.ok(deserialize(text, STAGE));
  assert.equal(deserialize(text, { ...STAGE, id: 'meat' }), null);
  const old = JSON.parse(text); delete old.stage; // 스테이지 표시 전의 저장은 생선
  assert.ok(deserialize(JSON.stringify(old), STAGE));
});

test('별점과 최고 기록, 다음 스테이지 열림', () => {
  assert.deepEqual([starsFor(700), starsFor(1000), starsFor(1500)], [3, 2, 1]);
  let p = readProgress(null);
  assert.equal(isUnlocked(p, 1), true);
  assert.equal(isUnlocked(p, 2), false);
  p = finishStage(p, 'fish', 900);
  p = finishStage(p, 'fish', 1200);
  assert.deepEqual(p.fish, { best: 900, stars: 2 });
  assert.equal(isUnlocked(p, 2), true);
  assert.deepEqual(readProgress(JSON.stringify(p)), p);
  for (const bad of ['{', 'null', '[1]', '{"fish":{"best":-1,"stars":9}}']) assert.deepEqual(readProgress(bad), {});
});

const memory = (start = {}) => {
  const data = { ...start };
  return { data, get: (k) => data[k] ?? null, set: (k, v) => { data[k] = v; }, remove: (k) => { delete data[k]; } };
};

test('틀 바꾸기 전의 저장과 최고 기록을 이어받는다', () => {
  const s = newGame(); s.money = 77;
  const store = memory({ 'game3.save': serialize(s), 'game3.best': '800' });
  assert.equal(loadSave(store, STAGE).money, 77);
  assert.deepEqual(loadProgress(store).fish, { best: 800, stars: 2 });
  writeSave(store, s, STAGE);
  assert.equal(store.data['game3.save'], undefined); // 새 자리로 옮김
  assert.equal(loadSave(store, STAGE).money, 77);
  assert.equal(loadSave(memory(), STAGE), null);
  assert.deepEqual(loadProgress(memory()), {});
});
