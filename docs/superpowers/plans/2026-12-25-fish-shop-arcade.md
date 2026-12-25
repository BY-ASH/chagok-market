# 눈마을 생선가게 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 휴대폰 웹에서 하는 3D 스테이지형 생선가게 아케이드 게임(game3)을 만든다.

**Architecture:** 게임 규칙(`src/game/`)은 화면을 모르는 순수 모듈로, `step()`이 상태를 바꾸고 사건 목록을 돌려준다. `src/render/`는 상태를 읽어 Three.js로 그리기만 한다. 가격·시설·위치는 `src/data/stage-fish.js` 한곳에 둔다.

**Tech Stack:** JavaScript ES 모듈(빌드 없음), Three.js(`vendor/three/`에 포함), `node --test`

**Spec:** `docs/superpowers/specs/2026-12-25-fish-shop-arcade-design.md`

## Global Constraints

- 모든 경로는 저장소 최상위 폴더 기준. 화면 글은 한국어.
- 세로 화면, 조작은 이동 하나(끌기, PC는 방향키/WASD). 주고받기는 0.2초에 1개.
- 외부 그림·소리 파일 없음. 실행 중 외부 주소 요청 없음. 광고·결제·서버 없음.
- 시설 입력·출력 더미 각 10개, 손님 최대 6명, 주문 1~3개, 포장대 구매 후 약 40%가 도시락.
- 가격: 구이 5, 양념구이 9, 도시락 10, 양념도시락 18.
- 등에 쌓인 물건은 최대 15개만 그린다. 휴대폰에서 30fps 이상.
- 커밋은 로컬만. push·공개 저장소 만들기는 사용자가 말할 때만.

## 계획에서 정한 값 (기획서에 없는 것)

| 항목 | 값 |
|---|---|
| 1개 처리 시간(초) | 잡기 1.0, 손질 0.8, 양념 0.8, 굽기 2.0, 포장 1.0, 벌목 1.0, 판매 0.3 |
| 손님 도착 | 2초마다 (6명 미만일 때) |
| 이동 속도 | 플레이어 4, 인부 3 (단위/초) |
| 인부가 나르는 양 | 3 |
| 판매대 재고 | 구이류 10, 도시락류 10 **따로** (한쪽이 가득 차도 다른 쪽을 놓을 수 있게) |
| 컨베이어 3 | 구이를 하나 걸러 하나씩 포장대로 |
| **버리는 통** | 서 있으면 등에 든 것을 버린다. 손에 든 것을 놓을 곳이 없어 게임이 멈추는 일을 막는다 |
| 인부 막힘 | 3초 동안 못 내려놓으면 버린다 |

## Review Focus

1. 앱을 전환했다 돌아옴(dt가 수 분): 순간이동·폭증 없이 한 번에 최대 0.1초만 진행 (Task 2)
2. 더미가 가득 찬 상태에서 다른 것을 들고 있음: 버리는 통으로 언제나 빠져나올 수 있음 (Task 3)
3. 돈이 모자란 채 구매 칸에 섬/벗어남: 돈이 음수가 되지 않고 낸 만큼 남음 (Task 6)
4. 깨졌거나 옛 형식인 저장: 새 게임으로 시작 (Task 9)
5. 손가락을 떼거나 터치가 취소됨, 두 번째 손가락: 캐릭터가 멈추거나 첫 손가락만 따름 (Task 4)

## 파일 구조

```
index.html  style.css  package.json  CLAUDE.md
vendor/three/            Three.js와 LICENSE
tools/serve.mjs          로컬 확인용 정적 서버
src/data/stage-fish.js   STAGE
src/game/state.js        createState
src/game/step.js         step
src/game/stations.js     주고받기, 기계
src/game/sales.js        손님, 판매, 돈
src/game/shop.js         구매
src/game/workers.js      인부, 컨베이어
src/game/save.js         serialize, deserialize
src/render/models.js     도형 조합 모델
src/render/view.js       장면, 카메라, 동기화
src/ui/joystick.js  src/ui/hud.js
src/audio.js  src/main.js
tests/*.test.js  tests/helpers.js
```

## 공통 타입

```js
// Item: 'fish'|'cut'|'sea'|'grill'|'seagrill'|'box'|'seabox'|'wood'
// Zone: { x, z, r }
// STAGE: { id:'fish', prices:{grill:5,seagrill:9,box:10,seabox:18}, times:{catch,cut,season,grill,pack,chop,serve},
//          stations:{ fishing, cutter, season, oven, packer, counter, tree, trash, cash }, shop: ShopItem[] }
// ShopItem: { id, name, price, zone, requires: string[] }
// State: { money, cash, player:{x,z,dir,carry:Item[],timer}, stations:{[id]:{in:Item[],out:Item[],timer}},
//          wood, customers:{want:'grill'|'box',qty}[], owned:string[], paid:{[id]:number},
//          workers:{role,x,z,carry:Item[],timer,stuck}[], stats:{sold,seconds}, done, rng }
// Input: { dx, dz }  (길이 0~1)
// step(state, stage, input, dt): string[]  — 'catch'|'put'|'take'|'sale'|'coin'|'buy'|'done'
```

`tests/helpers.js`는 `newGame()`(rng 고정 1), `at(state, zone)`(플레이어를 칸에 놓음), `run(state, seconds, input={dx:0,dz:0})`(0.1초씩 step)를 제공한다.

---

### Task 1: 뼈대와 Three.js

**Files:** Create `package.json`, `index.html`, `style.css`, `tools/serve.mjs`, `vendor/three/*`, `src/main.js`, `CLAUDE.md`, `.gitignore`

**Interfaces:** Produces `npm test`, `npm run serve` (포트 8083).

- [ ] `git init`
- [ ] Three.js 내려받기 (**사용자 허락 후**): `npm view three version`으로 확인한 버전을 `npm pack three@<버전>`, `build/`의 `three.module.min.js`와 그것이 불러오는 파일, `LICENSE`만 `vendor/three/`에 복사
- [ ] `package.json`: `"type":"module"`, `test: "node --test"`, `serve: "node tools/serve.mjs"`
- [ ] `tools/serve.mjs`: Node `http`만 사용, 저장소 폴더 밖 경로는 403
- [ ] `index.html` + `src/main.js`: 눈 바닥과 상자 하나를 비스듬한 카메라로 그림
- [ ] 확인: `npm run serve` → 브라우저 창 375x812에서 상자가 보이고 콘솔 오류 0
- [ ] 커밋 `chore: game3 뼈대`

### Task 2: 상태, 이동, 스테이지 데이터

**Files:** Create `src/data/stage-fish.js`, `src/game/state.js`, `src/game/step.js`, `tests/helpers.js`, `tests/move.test.js`

**Interfaces:** Produces `STAGE`, `createState(stage, seed=1): State`, `step()`

- [ ] 실패하는 검사

```js
test('1초 이동하면 4만큼 간다', () => { const s = newGame(); const x = s.player.x; run(s, 1, {dx:1,dz:0}); near(s.player.x - x, 4) })
test('긴 dt는 0.1초만 진행', () => { const s = newGame(); const x = s.player.x; step(s, STAGE, {dx:1,dz:0}, 300); near(s.player.x - x, 0.4) })
test('울타리 밖으로 못 나감', () => { const s = newGame(); run(s, 60, {dx:1,dz:0}); assert.ok(s.player.x <= STAGE.bounds.maxX) })
```

- [ ] `npm test` → 실패 확인
- [ ] 구현 (`STAGE.bounds` 포함, 구매 항목 14개는 기획서 표의 순서·가격 그대로, `requires`는 바로 앞 항목)
- [ ] `npm test` → 통과, 커밋 `feat: 상태와 이동`

### Task 3: 기본 4단계 (잡기·손질·굽기·판매)

**Files:** Create `src/game/stations.js`, `src/game/sales.js`, `tests/flow.test.js`; Modify `src/game/step.js`

**Interfaces:** Produces `carryLimit(state): number`, `updateStations(state, stage, dt, events)`, `updateSales(state, stage, dt, events)`, `give(carry, pile, accepts, max): boolean`

- [ ] 실패하는 검사

```js
test('낚시터에서 3마리까지', () => { at(s, fishing); run(s, 10); assert.deepEqual(s.player.carry, ['fish','fish','fish']) })
test('손질대: 생선을 넣으면 손질 생선', () => { /* carry 3 fish, cutter.in 칸에 5초 */ assert.equal(s.stations.cutter.out.length, 3) })
test('출력 10개면 멈춤', () => { /* cutter.in 15개 직접 채움, 60초 */ assert.equal(out.length, 10); assert.equal(in_.length, 5) })
test('판매대에 서 있어야 팔림', () => { /* counter.in=['grill'], customers=[{want:'grill',qty:1}] */ run(s,2); assert.equal(s.cash,0); at(s, counter); run(s,1); assert.equal(s.cash,5) })
test('돈 더미를 밟으면 money', () => { s.cash = 20; at(s, cash); run(s,0.2); assert.equal(s.money,20); assert.equal(s.cash,0) })
test('손님은 최대 6명, 주문 1~3', () => { run(s,60); assert.equal(s.customers.length,6); assert.ok(s.customers.every(c => c.qty>=1 && c.qty<=3 && c.want==='grill')) })
test('손이 차도 버리는 통으로 빠져나옴', () => { s.player.carry=['cut']; /* oven.in·out 10개씩 */ at(s, trash); run(s,1); assert.equal(s.player.carry.length,0) })
```

- [ ] 실패 확인 → 구현 → 통과, 커밋 `feat: 기본 4단계`

### Task 4: 3D 화면과 조작 — 첫 확인 지점

**Files:** Create `src/render/models.js`, `src/render/view.js`, `src/ui/joystick.js`, `src/ui/hud.js`, `tests/joystick.test.js`; Modify `src/main.js`, `index.html`, `style.css`

**Interfaces:** Produces `createView(canvas, stage): { sync(state, dt), resize() }`, `joystickVector(start:{x,y}, now:{x,y}, radius=60): Input`, `createJoystick(element): { read(): Input }`, `createHud(root, stage): { sync(state) }`

- [ ] 실패하는 검사

```js
test('반지름 밖은 길이 1', () => assert.deepEqual(joystickVector({x:0,y:0},{x:600,y:0}), {dx:1,dz:0}))
test('5px 이하는 정지', () => assert.deepEqual(joystickVector({x:0,y:0},{x:3,y:0}), {dx:0,dz:0}))
```

- [ ] 실패 확인 → 구현 → 통과. 조이스틱은 첫 `pointerId`만 따르고 `pointerup`/`pointercancel`/`blur`에서 정지
- [ ] 모델: 캐릭터(털모자·외투), 손님, 나무, 울타리, 물가, 손질대, 모닥불 꼬치, 판매대, 생선, 돈 다발. 등 더미, 손님 말풍선 `🐟 x2`, 바닥 안내 화살표
- [ ] 확인: 브라우저 375x812에서 잡기→손질→굽기→판매를 직접 조작, 콘솔 오류 0, 화면 캡처
- [ ] 커밋 `feat: 3D 화면과 조작`
- [ ] **멈추고 사용자 확인.** 폰에서 보는 방법(같은 와이파이 또는 GitHub Pages 공개)을 물어본다

### Task 5: 양념·장작·포장

**Files:** Create `tests/chain.test.js`; Modify `stations.js`, `sales.js`, `view.js`, `models.js`

**Interfaces:** Consumes `state.owned`의 id `'season'`, `'wood'`, `'packer'`

- [ ] 실패하는 검사

```js
test('양념대: cut → sea', ...)                     // out이 'sea'
test('화덕은 cut과 sea 둘 다', ...)                // out에 'grill', 'seagrill'
test('큰 화덕+장작: 1초에 1마리, 3마리에 장작 1', ...)  // wood=1, cut 3개, 3.1초 → grill 3, wood 0
test('장작 없으면 작은 불 속도', ...)               // wood=0, 2.1초 → grill 1
test('포장: grill → box, seagrill → seabox', ...)
test('도시락 비율', ...)                            // packer 보유, 주문 1000개 중 box 350~450
test('양념도시락 값 18', ...)
test('구이 10개가 차 있어도 도시락을 놓을 수 있음', ...)
test('안 산 시설 칸은 아무 일 없음', ...)
```

- [ ] 실패 확인 → 구현 → 통과. 화면에 양념대·나무·장작 더미·포장대 추가
- [ ] 커밋 `feat: 6단계 흐름`

### Task 6: 구매 칸과 업그레이드

**Files:** Create `src/game/shop.js`, `tests/shop.test.js`; Modify `step.js`, `stations.js`, `view.js`, `hud.js`

**Interfaces:** Produces `available(state, stage): ShopItem[]` (안 샀고 requires를 채운 것, 최대 2개), `updateShop(state, stage, dt, events)`. 효과: `carry`(3→6), `speed`(기계 처리 시간 ÷1.5), `spear`(한 번에 2마리), `sign`(`done=true`)

- [ ] 실패하는 검사

```js
test('돈이 모자라면 낸 만큼 저장', () => { s.money=10; at(s, item1); run(s,3); assert.equal(s.money,0); assert.equal(s.paid.carry,10) })
test('벗어났다 돌아와 마저 내면 구매', ...)        // owned에 'carry', 'buy' 사건, carryLimit 6
test('돈은 음수가 안 됨', ...)
test('속도·쌍작살 효과', ...)
test('간판을 사면 done', ...)
test('가격 합계 4910', () => assert.equal(STAGE.shop.reduce((a,i)=>a+i.price,0), 4910))
```

- [ ] 실패 확인 → 구현 → 통과. 점선 칸(이름·남은 금액), 화면 밖 화살표, 진행도 `n/14`
- [ ] 커밋 `feat: 구매와 업그레이드`

### Task 7: 인부와 컨베이어

**Files:** Create `src/game/workers.js`, `tests/workers.test.js`; Modify `step.js`, `view.js`

**Interfaces:** Produces `updateWorkers(state, stage, dt, events)`. id: `'fisher'|'porter'|'lumber'|'clerk'|'belt1'|'belt2'|'belt3'`

- [ ] 실패하는 검사

```js
test('낚시꾼이 혼자 손질대를 채움', ...)          // 30초 뒤 cutter.in+out > 0
test('운반원이 구이를 판매대로', ...)
test('점원이 있으면 플레이어 없이 팔림', ...)
test('나무꾼이 장작 공급', ...)
test('컨베이어 3: 절반만 포장대로', ...)          // oven.out 6개 → packer 3, oven.out 3
test('꽉 찬 곳 앞의 인부는 3초 뒤 버림', ...)
test('전부 산 상태 5분 방치: 계속 팔림', ...)      // 마지막 60초에도 sold 증가
```

- [ ] 실패 확인 → 구현 → 통과. 운반 우선순위: 도시락→판매대, 구이→판매대, 구이→포장대, 양념→화덕, 손질→양념대(없으면 화덕). 컨베이어가 맡은 구간은 건너뛰고, 목적지에 자리가 있는 만큼만 집는다
- [ ] 커밋 `feat: 인부와 컨베이어`

### Task 8: 처음부터 끝까지 자동 플레이

**Files:** Create `tests/playthrough.test.js`

- [ ] 검사 작성: 로봇 플레이어가 입력만으로 조작(다음 구매를 살 수 있으면 그 칸, 아니면 버리는 통 규칙을 포함해 비어 있는 일 중 판매에 가까운 것부터). `done===true`가 40분(게임 시간) 안, 걸린 분을 출력
- [ ] 실행해 막히는 곳을 고치고, 결과가 15~25분에서 크게 벗어나면 `stage-fish.js`의 처리 시간만 조정 (가격을 바꾸려면 사용자에게 묻는다)
- [ ] 커밋 `test: 전체 플레이`

### Task 9: 저장, 소리, 완료 화면

**Files:** Create `src/game/save.js`, `src/audio.js`, `tests/save.test.js`; Modify `main.js`, `hud.js`

**Interfaces:** Produces `serialize(state): string` (`{v:1, ...}`), `deserialize(text, stage): State|null`, `createAudio(): { unlock(), play(event), setMuted(boolean) }`

- [ ] 실패하는 검사

```js
test('저장 후 불러오면 같음', ...)   // money, cash, owned, paid, stations, carry, stats
test('깨진 저장은 null', () => { for (const t of [null,'','{','{"v":9}','{"v":1,"money":"x"}','{"v":1,"money":-5}']) assert.equal(deserialize(t, STAGE), null) })
test('모르는 구매 id는 버림', ...)
```

- [ ] 실패 확인 → 구현 → 통과. 2초마다·화면을 벗어날 때 `localStorage['game3.save']`에 저장, 저장이 막혀도 게임은 계속
- [ ] 효과음은 WebAudio 합성, 첫 터치에 `unlock()`, 소리 끄기 버튼
- [ ] 완료 화면: 걸린 시간, 판 개수, "계속 구경하기 / 처음부터"(확인 한 번)
- [ ] 커밋 `feat: 저장·소리·완료`

### Task 10: 최종 확인

- [ ] `npm test` 전부 통과
- [ ] 브라우저 375x812: 새 게임, 새로고침 후 이어 하기, 완료 화면, 콘솔 오류 0, 외부 요청 0, 시설 전부 산 상태의 fps
- [ ] `CLAUDE.md`에 실행·검사 방법 기록, 커밋
- [ ] 사용자에게 보고. 폰 실기 확인 여부는 사용자 확인 전까지 "미확인"
