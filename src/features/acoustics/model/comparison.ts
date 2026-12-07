import type { Arrival, Level, Tape } from '../../../shared/document';
import { simulateAcoustics, type AcousticSnapshot } from './simulation';

export type MaskedBeat = Readonly<{
  listener: number;
  tick: number;
  victimActor: number;
  victimFootstep: number;
  sources: readonly { actor: number; footstep: number; tick: number }[];
}>;

export type PerformanceReport = Readonly<{
  label: string;
  snapshots: readonly AcousticSnapshot[];
  unlockedAt: number | null;
  masked: readonly MaskedBeat[];
  matchedByListener: Readonly<Record<number, readonly number[]>>;
}>;

export type PerformanceDiff = Readonly<{
  base: PerformanceReport;
  variant: PerformanceReport;
  newlyMasked: readonly MaskedBeat[];
  cleared: readonly MaskedBeat[];
  unlockShift: { base: number | null; variant: number | null };
}>;

/** 比较仅改前一轮站位的两次演奏：只看被遮盖拍点与开门时刻的变化。 */
export function comparePerformances(
  level: Level,
  label: string,
  baseTapes: readonly Tape[],
  variantTapes: readonly Tape[],
): PerformanceDiff {
  const base = report(level, label + ' · 原站位', baseTapes);
  const variant = report(level, label + ' · 改站位', variantTapes);
  const baseMasked = new Set(base.masked.map(beatKey));
  const variantMasked = new Set(variant.masked.map(beatKey));
  return {
    base,
    variant,
    newlyMasked: variant.masked.filter(beat => !baseMasked.has(beatKey(beat))),
    cleared: base.masked.filter(beat => !variantMasked.has(beatKey(beat))),
    unlockShift: { base: base.unlockedAt, variant: variant.unlockedAt },
  };
}

function report(level: Level, label: string, tapes: readonly Tape[]): PerformanceReport {
  const snapshots = simulateAcoustics(level, tapes);
  const last = snapshots.at(-1)!.acoustics;
  const matchedByListener: Record<number, readonly number[]> = { 0: [], 1: [] };
  for (const recognition of last.recognitions) {
    matchedByListener[recognition.listener] = recognition.matched;
  }
  return {
    label,
    snapshots,
    unlockedAt: last.unlockedAt,
    masked: collectMasked(snapshots),
    matchedByListener,
  };
}

function collectMasked(snapshots: readonly AcousticSnapshot[]): MaskedBeat[] {
  const beats: MaskedBeat[] = [];
  const seen = new Set<string>();
  for (const snapshot of snapshots) {
    for (const arrival of snapshot.acoustics.arrivals.filter(item => item.masked)) {
      const beat = describeMasked(snapshot.acoustics.arrivals, arrival);
      if (!beat || seen.has(beatKey(beat))) continue;
      seen.add(beatKey(beat));
      beats.push(beat);
    }
  }
  return beats.sort((a, b) => a.tick - b.tick || a.listener - b.listener);
}

function describeMasked(all: readonly Arrival[], arrival: Arrival): MaskedBeat | null {
  const overlapping = all.filter(other =>
    other.listener === arrival.listener && other.tick === arrival.tick && other.masked);
  const others = overlapping.filter(other => other.footstep.actor !== arrival.footstep.actor);
  if (!others.length) return null;
  return {
    listener: arrival.listener,
    tick: arrival.tick,
    victimActor: arrival.footstep.actor,
    victimFootstep: arrival.footstep.id,
    sources: others.map(other => ({
      actor: other.footstep.actor,
      footstep: other.footstep.id,
      tick: other.footstep.tick,
    })),
  };
}

function beatKey(beat: MaskedBeat): string {
  return beat.listener + ':' + beat.tick + ':' + beat.victimFootstep;
}
