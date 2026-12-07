import type { Level, Point } from '../../../shared/document';
import { samePoint } from '../../../shared/grid';
import { surfaceAt, surfaceLabel } from '../../acoustics/lib/surface';

export function Cells({ level, interactive, onTile }: {
  level: Level;
  interactive: boolean;
  onTile: (position: Point) => void;
}) {
  const landmarks: readonly (readonly [string, Point])[] = [
    ['起点', level.spawn],
    ['信标点', level.beacon],
    ['声响大门', level.gate],
    ['出口', level.exit],
    ...level.listeners.map((point, index) => [`监听器 ${index + 1}`, point] as const),
  ];
  return level.map.flatMap((row, y) => [...row].map((glyph, x) => {
    const point = { x, y };
    const id = x + ':' + y;
    const label = landmarks.find(([, position]) => samePoint(position, point))?.[0];
    if (glyph === '#') return <span className="cell wall" key={id} aria-hidden="true" />;
    const surface = surfaceAt(level, point) ?? 'solid';
    const isGate = samePoint(level.gate, point);
    return <button type="button" key={id}
      className={'cell floor surface-' + surface + (isGate ? ' gate-cell' : '')}
      disabled={!interactive}
      tabIndex={label ? undefined : -1}
      aria-label={label ? `前往${label}` : `前往 ${x},${y}，${surfaceLabel[surface]}`}
      data-tile={id} data-surface={surface} onClick={() => onTile(point)} />;
  }));
}
