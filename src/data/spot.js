export const zone = (x, z, r = 1) => ({ x, z, r });

// 시설: 칸 하나에서 넣고 받는다 (in, out, wood는 같은 칸)
export function machine(x, z, spot, extra = []) {
  const place = { x, z, zone: spot, in: spot, out: spot };
  for (const name of extra) place[name] = spot;
  return place;
}
