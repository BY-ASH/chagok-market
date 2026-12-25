// 바닥을 톡 누르면 그곳까지 걸어간다. 조이스틱·방향키를 쓰면 바로 취소
const TAP_PX = 12;
const TAP_MS = 400;
export const isTap = (start, end) => end.t - start.t <= TAP_MS && Math.hypot(end.x - start.x, end.y - start.y) <= TAP_PX;

const ARRIVE = 0.2;
const SLOW = 0.6; // 이 안에서는 천천히 (지나치지 않게)
const GIVE_UP = 0.4; // 이만큼 제자리면 막힌 것

export function createWalker() {
  let target = null;
  let seen = null;
  let stuck = 0;
  const still = { dx: 0, dz: 0 };
  const stop = () => { target = null; };
  return {
    get target() { return target; },
    to(point) { target = { x: point.x, z: point.z }; seen = null; stuck = 0; },
    stop,
    read(player, stick, dt) {
      if (stick.dx || stick.dz) { stop(); return stick; }
      if (!target) return still;
      const dx = target.x - player.x;
      const dz = target.z - player.z;
      const d = Math.hypot(dx, dz);
      stuck = seen && Math.hypot(player.x - seen.x, player.z - seen.z) < 0.01 ? stuck + dt : 0;
      seen = { x: player.x, z: player.z };
      if (d <= ARRIVE || stuck >= GIVE_UP) { stop(); return still; }
      const push = Math.min(1, d / SLOW) / d;
      return { dx: dx * push, dz: dz * push };
    },
  };
}
