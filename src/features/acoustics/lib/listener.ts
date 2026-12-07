import type { Arrival, Footstep, Level } from '../../../shared/document';
import { key, listenerDistanceTables } from './surface';

/**
 * 把每一步脚步沿两台监听器的可通路径传播。
 * 接收拍 = 发声拍 + 格距延迟；若同一接收拍上叠了其他脚步组（别的演员）的冲击，
 * 该拍声音更响，目标声暂不可识别。同一组脚步自身的叠音不算遮盖。
 */
export function propagate(level: Level, footsteps: readonly Footstep[]): Arrival[] {
  const tables = listenerDistanceTables(level);
  const arrivals: Arrival[] = [];
  level.listeners.forEach((_, listener) => {
    for (const footstep of footsteps) {
      const delay = tables.get(listener + ':' + key(footstep.position));
      if (delay === undefined) continue;
      arrivals.push({ listener, tick: footstep.tick + delay, delay, footstep, masked: false });
    }
  });

  const groups = new Map<string, Set<number>>();
  for (const arrival of arrivals) {
    const groupKey = arrival.listener + ':' + arrival.tick;
    const actors = groups.get(groupKey) ?? new Set<number>();
    actors.add(arrival.footstep.actor);
    groups.set(groupKey, actors);
  }
  return arrivals.map(arrival => {
    const actors = groups.get(arrival.listener + ':' + arrival.tick)!;
    return actors.size > 1 ? { ...arrival, masked: true } : arrival;
  });
}
