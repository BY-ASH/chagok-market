// 스테이지마다 다른 손님 쪽 규칙
// 온천: 장작이 남아 있으면 값이 오른다
export const springOf = (state, stage, warm = false) => {
  const on = Boolean(stage.spring) && state.wood > 0;
  return warm ? on : on ? stage.spring.value : 1;
};
// 축제: every초마다 마지막 length초 동안
export const feverOf = (state, stage) => Boolean(stage.festival) && state.stats.seconds % stage.festival.every >= stage.festival.every - stage.festival.length;
