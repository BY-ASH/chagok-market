// QA 지적 사항
import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, STAGE } from './helpers.js';
import { goalView } from '../src/game/goal.js';
import { isUnlocked } from '../src/game/progress.js';
import { JOBS } from '../src/game/actions.js';

test('목표 문구와 막대는 같은 물건(찜한 것)을 가리킨다', () => {
  const s = newGame();
  s.pins = ['fisher', null, null];
  s.money = 25;
  assert.deepEqual(goalView(s, STAGE), { text: '다음: 낚시꾼 $50', ratio: 0.5 });
  s.money = 400; // 강화를 살 돈도 되지만 막대가 가리키는 것을 말한다
  assert.deepEqual(goalView(s, STAGE), { text: '💰 낚시꾼 칸에 서면 사요', ratio: 1 });
});

test('찜한 것이 없으면 강화나 장부를 안내하고 막대는 비운다', () => {
  const s = newGame();
  s.pins = [null, null, null];
  assert.deepEqual(goalView(s, STAGE), { text: '📒 장부에서 살 것을 찜해요', ratio: 0 });
  s.money = 100000;
  assert.deepEqual(goalView(s, STAGE), { text: '⬆ 장부에서 강화할 수 있어요!', ratio: 0 });
});

test('시험용 열기를 켜면 모든 스테이지가 열린다', () => {
  assert.equal(isUnlocked({}, 7), false);
  assert.equal(isUnlocked({}, 7, true), true);
});

test('안내 용어: 손질대, 손질 생선', () => {
  assert.match(JOBS.find((job) => job.role === 'fisher').does, /손질대/);
  assert.match(STAGE.theme.tips.takeCut, /손질 생선/);
});
