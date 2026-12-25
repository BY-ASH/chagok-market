// 스킬 버튼. 작살 연사는 낚시터에서만 켜지고, 쓰고 나면 잠시 기다린다
import { has, inZone } from './stations.js';

export const skillReady = (state, stage) => state.skill.cooldown <= 0
  && (state.skillId !== 'volley' || inZone(state.player, stage.stations.fishing.zone));

export function updateSkill(state, stage, input, dt, events) {
  const { skill } = state;
  skill.active = Math.max(0, skill.active - dt);
  skill.cooldown = Math.max(0, skill.cooldown - dt);
  if (!input.skill || !skillReady(state, stage)) return;
  skill.active = stage.skill.duration;
  skill.cooldown = has(state, 'spear') ? stage.skill.short : stage.skill.cooldown;
  events.push('skill');
}
