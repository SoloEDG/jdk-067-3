import type { Acoustics, Footstep, Level, Tape } from '../../../shared/document';
import { buildAcoustics, emptyAcoustics, makeFootstep } from '../lib/engine';

export type AcousticSnapshot = Readonly<{
  tick: number;
  acoustics: Acoustics;
  gateOpen: boolean;
}>;

/** 依据全部录像重放脚步与识别，得到每一拍的真实声学状态（回放/结算/对比共用）。 */
export function simulateAcoustics(level: Level, tapes: readonly Tape[]): AcousticSnapshot[] {
  const footsteps: Footstep[] = [];
  const history: AcousticSnapshot[] = [{ tick: 0, acoustics: emptyAcoustics, gateOpen: false }];
  let unlockedAt: number | null = null;
  const totalTicks = Math.max(0, ...tapes.map(tape => tape.frames.length));

  for (let tick = 1; tick <= totalTicks; tick++) {
    for (const tape of tapes) {
      const frame = tape.frames[tick - 1];
      if (!frame || frame.outcome.kind !== 'move') continue;
      const step = makeFootstep(level, footsteps.length + 1, tape.id, tick, frame.position);
      if (step) footsteps.push(step);
    }
    const acoustics = buildAcoustics(level, footsteps, unlockedAt);
    unlockedAt = acoustics.unlockedAt;
    history.push({ tick, acoustics, gateOpen: isOpen(acoustics, tick) });
  }
  return history;
}

/** 大门在双机共同识别完成的那一拍开启并保持。 */
export function isOpen(acoustics: Acoustics, tick: number): boolean {
  return acoustics.unlockedAt !== null && tick >= acoustics.unlockedAt;
}
