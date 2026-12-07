import type { Level, Outcome, Point } from '../../../shared/document';
import { samePoint } from '../../../shared/grid';
import { isWalkable } from '../../acoustics/lib/surface';

export function obstruction(level: Level, gateOpen: boolean, target: Point): Outcome | undefined {
  if (!isWalkable(level, target)) return { kind: 'wall' };
  if (samePoint(level.gate, target) && !gateOpen) return { kind: 'gate' };
}
