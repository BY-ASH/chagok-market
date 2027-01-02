import test from 'node:test';
import assert from 'node:assert/strict';
import { koreanStrings } from '../tools/korean_strings.mjs';
import { t, setLang, pickLang } from '../src/i18n.js';

const HANGUL = /[가-힣]/;

for (const lang of ['en', 'zh']) {
  test(`${lang}: 게임의 모든 문장이 번역돼 있다`, () => {
    setLang(lang);
    const left = koreanStrings().filter((s) => s !== '한국어' && HANGUL.test(t(s.split('{}').join('7'))));
    assert.deepEqual(left, []);
  });
  test(`${lang}: 이름·숫자를 끼워 만든 문장도 번역된다`, () => {
    setLang(lang);
    for (const s of ['⭐ 추천 · 대신 낚아 손질대에 놓아요', '1. 생선 가게', '다음: 낚시꾼 $50', '가게 3/14', '생선 가게 2단계 · 빵집', '방아 → 반죽', '  낚시  ']) assert.doesNotMatch(t(s), HANGUL, s);
  });
}
test('처음에는 휴대폰 언어를 따르고, 고른 언어가 먼저다', () => {
  assert.equal(pickLang(null, 'ko-KR'), 'ko');
  assert.equal(pickLang(null, 'zh-TW'), 'zh');
  assert.equal(pickLang(null, 'ja-JP'), 'en');
  assert.equal(pickLang('ko', 'en-US'), 'ko');
  setLang('ko');
  assert.equal(t('가게 3/14'), '가게 3/14');
});
