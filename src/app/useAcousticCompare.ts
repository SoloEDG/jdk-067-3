import { useCallback, useMemo, useRef, useState } from 'react';
import type { Tape } from '../shared/document';
import { station } from '../features/scene';
import { comparePerformances, type PerformanceDiff } from '../features/acoustics/model/comparison';

type Baseline = Readonly<{ label: string; tapes: readonly Tape[] }>;

/**
 * 比较仅改前一轮站位的两次演奏：
 * 先把当前录像存为基线，重录前一轮站位后再与基线逐拍对比遮盖点与开门时刻。
 */
export function useAcousticCompare() {
  const baselineRef = useRef<Baseline | null>(null);
  const [version, setVersion] = useState(0);
  const [diff, setDiff] = useState<PerformanceDiff | null>(null);

  const capture = useCallback((label: string, tapes: readonly Tape[]) => {
    baselineRef.current = { label, tapes: tapes.map(tape => ({ ...tape, frames: [...tape.frames] })) };
    setDiff(null);
    setVersion(value => value + 1);
  }, []);

  const compare = useCallback((tapes: readonly Tape[]) => {
    const baseline = baselineRef.current;
    if (!baseline) return;
    setDiff(comparePerformances(station, baseline.label, baseline.tapes, tapes));
  }, []);

  const dismiss = useCallback(() => setDiff(null), []);

  return useMemo(() => ({
    hasBaseline: baselineRef.current !== null,
    baselineVersion: version,
    diff,
    capture,
    compare,
    dismiss,
  }), [version, diff, capture, compare, dismiss]);
}
