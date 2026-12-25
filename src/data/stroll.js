// 가게 옆문으로 나가 이전 가게를 구경하는 길. x가 -인 쪽이 기본 (좌우 바꾸기는 x를 뒤집는다)
const rect = (x, z, w, d) => ({ x, z, hw: w / 2, hd: d / 2 });

export const strollTo = (previous, name) => ({
  previous,
  name,
  door: { x: -8, z: 4.5 },
  walk: [rect(-9.25, 4.5, 6.5, 1.6), rect(-12.2, 3.6, 2.6, 6)], // 통로, 구경 마루
  look: { x: -12.6, z: 3.6 },
  offset: { x: -22, z: 0 }, // 이전 가게를 놓는 자리
});
