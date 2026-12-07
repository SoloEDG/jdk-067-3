import type { Acoustics, Footstep, Level, Point } from '../../../shared/document';
import { samePoint } from '../../../shared/grid';
import { propagate } from './listener';
import { jointRecognition, recognize } from './recognizer';
import { surfaceRing, surfaceAt } from './surface';

export const emptyAcoustics: Acoustics = {
  footsteps: [],
  arrivals: [],
  recognitions: [],
  unlockedAt: null,
  unlock: null,
};

/** 脚步只在落到实格/玻璃/橡胶格时发生，发声持续时间由材质决定；大门格按石质实格发声。 */
export function makeFootstep(
  level: Level,
  nextId: number,
  actor: number,
  tick: number,
  position: Point,
): Footstep | null {
  const surface = samePoint(level.gate, position) ? 'solid' : surfaceAt(level, position);
  if (!surface) return null;
  return { id: nextId, actor, tick, position, surface, duration: surfaceRing[surface] };
}

export function buildAcoustics(
  level: Level,
  footsteps: readonly Footstep[],
  unlockedAt: number | null,
): Acoustics {
  const arrivals = propagate(level, footsteps);
  const recognitions = recognize(level, arrivals);
  // 一旦门开过就保持开启；只在尚未开启时检查新的双机共同识别。
  const unlock = unlockedAt === null ? jointRecognition(level, recognitions) : null;
  return {
    footsteps,
    arrivals,
    recognitions,
    unlock,
    unlockedAt: unlockedAt ?? unlockTick(unlock),
  };
}

function unlockTick(unlock: Acoustics['unlock']): number | null {
  if (!unlock) return null;
  return Math.max(unlock.listenerA.completedAt, unlock.listenerB.completedAt);
}
