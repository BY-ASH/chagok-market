// 강화 단계(0~3)가 게임에 주는 효과를 한곳에서 계산한다
export function boost({ levels }) {
  const { me = 0, facility = 0, staff = 0 } = levels;
  return {
    walk: 1 + me * 0.15,
    catch: me >= 3 ? 5 : 1,
    shortSkill: me >= 3,
    machine: [1, 1.5, 1.65, 1.8][facility], // 컨베이어 속도도 같이
    load: facility >= 2 ? 2 : 1,
    value: facility >= 3 ? 1.15 : 1,
    worker: staff >= 1 ? 1 : 0, // 일꾼 짐·걸음의 단계
    workCarry: staff >= 2 ? 15 : 0,
    arrive: staff >= 3 ? 1.2 : 1,
  };
}
