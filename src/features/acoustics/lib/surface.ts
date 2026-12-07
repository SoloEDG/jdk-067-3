import type { Level, Point, Surface } from '../../../shared/document';

/** 各材质的发声持续拍数：玻璃清脆拖两拍，橡胶闷短只持续一拍。 */
export const surfaceRing: Readonly<Record<Surface, number>> = {
  solid: 1,
  glass: 2,
  rubber: 1,
};

export const surfaceLabel: Readonly<Record<Surface, string>> = {
  solid: '石质实格',
  glass: '玻璃地板',
  rubber: '橡胶地板',
};

const glyph: Record<string, Surface | null> = {
  '.': 'solid',
  o: 'glass',
  r: 'rubber',
};

export function surfaceAt(level: Level, point: Point): Surface | null {
  const cell = level.map[point.y]?.[point.x];
  if (cell === undefined) return null;
  return glyph[cell] ?? null;
}

/** 大门格也视为可通行的实格，声音可以穿过尚未开启的门传播。 */
export function isWalkable(level: Level, point: Point): boolean {
  if (point.x === level.gate.x && point.y === level.gate.y) return true;
  return surfaceAt(level, point) !== null;
}

export function key(point: Point): string {
  return point.y + ':' + point.x;
}

function neighbours(point: Point): Point[] {
  return [
    { x: point.x, y: point.y - 1 },
    { x: point.x + 1, y: point.y },
    { x: point.x, y: point.y + 1 },
    { x: point.x - 1, y: point.y },
  ];
}

/**
 * 单台监听器的可通路径格距（BFS）。
 * 声音沿避开墙体的最短路径传播；绕墙的路线格距天然更长，至少多出一拍。
 * 大门不挡声，因此不参与阻挡。
 */
export function distancesFrom(level: Level, listener: Point): Map<string, number> {
  const seen = new Map<string, number>([[key(listener), 0]]);
  const queue: Point[] = [listener];
  for (let head = 0; head < queue.length; head++) {
    const current = queue[head];
    const distance = seen.get(key(current))!;
    for (const neighbour of neighbours(current)) {
      const k = key(neighbour);
      if (seen.has(k) || !isWalkable(level, neighbour)) continue;
      seen.set(k, distance + 1);
      queue.push(neighbour);
    }
  }
  return seen;
}

/** 每台监听器各自的格距表，键为 `监听器序号:格键`。 */
export function listenerDistanceTables(level: Level): Map<string, number> {
  const tables = new Map<string, number>();
  level.listeners.forEach((listener, index) => {
    for (const [cellKey, distance] of distancesFrom(level, listener)) {
      tables.set(index + ':' + cellKey, distance);
    }
  });
  return tables;
}
