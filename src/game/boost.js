// 강화 단계가 게임에 주는 효과를 한곳에서 계산한다
export function boost({ levels }) {
  const { me = 0, facility = 0, staff = 0 } = levels;
  return {
    carry: me * 2 + (me >= 3 ? 10 : 0),
    walk: 1 + me * 0.04 + (me >= 6 ? 0.2 : 0),
    gather: me >= 9 ? 2 : 1,
    machine: 1 + facility * 0.1, // 컨베이어 속도도 같이
    load: facility >= 9 ? 3 : facility >= 3 ? 2 : 1,
    value: facility >= 6 ? 1.15 : 1,
    workCarry: staff * 3 + (staff >= 3 ? 10 : 0),
    workSpeed: 1 + staff * 0.06 + (staff >= 6 ? 0.2 : 0),
    arrive: staff >= 9 ? 1.2 : 1,
  };
}
