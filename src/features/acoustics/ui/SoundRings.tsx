import type { CSSProperties } from 'react';
import type { Acoustics, Point } from '../../../shared/document';
import { key } from '../lib/surface';

/** 棋盘上的声波环：按材质持续拍数渲染，被更响冲击盖掉的拍点用警示色。 */
export function SoundRings({ acoustics, tick, listeners }: {
  acoustics: Acoustics;
  tick: number;
  listeners: readonly [Point, Point];
}) {
  const active = acoustics.footsteps.filter(step => tick >= step.tick && tick < step.tick + step.duration);
  const maskedCells = new Set(
    acoustics.arrivals
      .filter(arrival => arrival.masked && arrival.tick === tick)
      .map(arrival => key(arrival.footstep.position)),
  );
  const listenerCells = new Set(listeners.map(key));
  return <>
    {active.map(step => {
      const point = step.position;
      const masked = maskedCells.has(key(point));
      return <span key={step.id} className={'marker sound-ring surface-ring-' + step.surface + (masked ? ' masked' : '')}
        style={{ '--x': point.x + 1, '--y': point.y + 1 } as CSSProperties}
        data-testid={masked ? 'ring-masked' : undefined} aria-hidden="true"><i /></span>;
    })}
    {[...maskedCells].filter(cell => !active.some(step => key(step.position) === cell)).map(cell => {
      const [y, x] = cell.split(':').map(Number);
      return <span key={'mask-' + cell} className="marker sound-ring masked-flash"
        style={{ '--x': x + 1, '--y': y + 1 } as CSSProperties} aria-hidden="true"><i /></span>;
    })}
    {[...listenerCells].map(cell => {
      const [y, x] = cell.split(':').map(Number);
      return <span key={'pulse-' + cell} className="marker listener-pulse"
        style={{ '--x': x + 1, '--y': y + 1 } as CSSProperties} aria-hidden="true"><i /></span>;
    })}
  </>;
}
