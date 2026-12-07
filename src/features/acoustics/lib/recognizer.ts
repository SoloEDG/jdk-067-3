import type { Acoustics, Arrival, Level, Recognition } from '../../../shared/document';

type Match = Readonly<{
  actor: number;
  matched: readonly number[];
  completedAt: number;
}>;

/**
 * 单台监听器识别指定拍型。
 * - 只接收听清晰（未与更响冲击同拍）的脚步；
 * - 脚步按来源演员分组，命中必须归属同一组脚步；
 * - 目标拍型给出相邻脚步的间隔，每个间隔允许一拍容差（±1）；
 * - 取最早完成的一次识别。
 */
export function recognize(level: Level, arrivals: readonly Arrival[]): Recognition[] {
  const results: Recognition[] = [];
  level.listeners.forEach((_, listener) => {
    const heard = arrivals
      .filter(arrival => arrival.listener === listener && !arrival.masked)
      .sort((a, b) => a.tick - b.tick || a.footstep.id - b.footstep.id);
    const byActor = new Map<number, Arrival[]>();
    for (const arrival of heard) {
      const list = byActor.get(arrival.footstep.actor) ?? [];
      list.push(arrival);
      byActor.set(arrival.footstep.actor, list);
    }
    const matches: Match[] = [];
    for (const [actor, sequence] of byActor) {
      const match = earliestMatch(level.pattern, actor, sequence);
      if (match) matches.push(match);
    }
    matches.sort((a, b) => a.completedAt - b.completedAt);
    const best = matches[0];
    if (best) {
      results.push({ listener, actor: best.actor, matched: best.matched, completedAt: best.completedAt });
    }
  });
  return results;
}

function earliestMatch(pattern: readonly number[], actor: number, sequence: readonly Arrival[]): Match | null {
  let best: Match | null = null;
  for (let start = 0; start < sequence.length; start++) {
    const matchedArrivals = [sequence[start]];
    let cursor = start;
    let ok = true;
    for (const gap of pattern) {
      const anchor = sequence[cursor].tick;
      const nextIndex = sequence.findIndex((candidate, index) =>
        index > cursor && Math.abs(candidate.tick - anchor - gap) <= 1);
      if (nextIndex < 0) {
        ok = false;
        break;
      }
      cursor = nextIndex;
      matchedArrivals.push(sequence[cursor]);
    }
    if (ok) {
      const candidate: Match = {
        actor,
        matched: matchedArrivals.map(arrival => arrival.footstep.id),
        completedAt: matchedArrivals[matchedArrivals.length - 1].tick,
      };
      if (!best || candidate.completedAt < best.completedAt) best = candidate;
    }
  }
  return best;
}

/**
 * 两台监听器须在相距至多 syncWindow 拍的时刻完成识别，
 * 且命中归属同一组脚步（同一演员、同一串脚步事件）。
 */
export function jointRecognition(level: Level, recognitions: readonly Recognition[]): Acoustics['unlock'] {
  const a = recognitions.find(entry => entry.listener === 0);
  const b = recognitions.find(entry => entry.listener === 1);
  if (!a || !b) return null;
  if (a.actor !== b.actor || Math.abs(a.completedAt - b.completedAt) > level.syncWindow) return null;
  if (a.matched.length !== b.matched.length || a.matched.some((id, index) => id !== b.matched[index])) return null;
  return { listenerA: a, listenerB: b };
}
