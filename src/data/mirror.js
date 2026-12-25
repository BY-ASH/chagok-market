// 좌우를 바꾼 마당
const flip = (value) => {
  if (Array.isArray(value)) return value.map(flip);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).map(([key, v]) => [key, key === 'x' ? -v : flip(v)]));
};

export const mirrorStage = (stage) => ({
  ...stage,
  start: flip(stage.start),
  stations: flip(stage.stations),
  pads: flip(stage.pads),
  ...(stage.cart && { cart: flip(stage.cart) }),
  ...(stage.tables && { tables: flip(stage.tables) }),
  // 구경하는 이전 가게도 같이 뒤집는다
  ...(stage.stroll && { stroll: { ...flip({ ...stage.stroll, previous: null }), previous: mirrorStage(stage.stroll.previous) } }),
  belts: Object.fromEntries(Object.entries(stage.belts).map(([id, path]) => [id, path.map(([x, z]) => [-x, z])])),
});
