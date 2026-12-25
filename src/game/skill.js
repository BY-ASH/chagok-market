// 스킬 버튼. 작살 연사·곡괭이 쾅은 모으는 곳에서만 켜지고, 쓰고 나면 잠시 기다린다
import { canHold, carryLimit, inZone } from './stations.js';
import { boost } from './boost.js';
import { sourcesOf } from './items.js';

const AT_SOURCE = ['volley', 'smash'];
const sourceAt = (state, stage) => sourcesOf(stage).find(({ id }) => inZone(state.player, stage.stations[id].zone));

export const skillReady = (state, stage) => state.skill.cooldown <= 0
  && (!AT_SOURCE.includes(state.skillId) || Boolean(sourceAt(state, stage)));

export function updateSkill(state, stage, input, dt, events) {
  const { skill } = state;
  skill.active = Math.max(0, skill.active - dt);
  skill.cooldown = Math.max(0, skill.cooldown - dt);
  if (!input.skill || !skillReady(state, stage)) return;
  skill.active = stage.skill.duration;
  skill.cooldown = boost(state).shortSkill ? stage.skill.short : stage.skill.cooldown;
  events.push('skill');
  // 곡괭이 쾅: 그 색으로 가방을 바로 채운다
  if (state.skillId === 'smash') {
    const { item } = sourceAt(state, stage);
    const limit = carryLimit(state, stage);
    while (canHold(state.player.carry, item, limit)) state.player.carry.push(item);
  }
  // 고소한 향기: 굽던 것은 바로 완성
  if (state.skillId === 'scent' && state.stations.oven.batch.length) state.stations.oven.timer = 1e6;
}
