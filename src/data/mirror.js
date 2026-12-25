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
  ...(stage.tables && { tables: flip(stage.tables) }),
  belts: Object.fromEntries(Object.entries(stage.belts).map(([id, path]) => [id, path.map(([x, z]) => [-x, z])])),
});
