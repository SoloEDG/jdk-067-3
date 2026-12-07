import type { Level } from '../../../shared/document';

// 地图图例：# 墙，. 石质实格，o 玻璃地板，r 橡胶地板，G 声响大门（占墙洞）
// 隔墙位于第 6 列（索引 6），纵向贯通，仅第 4 行门格 G 是东西之间唯一可通行洞。
// 第 7 行南侧走廊贯通，供出生与汇合；东西两厢之间的穿越仍只能借门格。
const width = 13;
const height = 9;
const divider = 6;
const gateRow = 4;

function buildMap(): string[] {
  const rows: string[] = [];
  for (let y = 0; y < height; y++) {
    if (y === 0 || y === height - 1) {
      rows.push('#'.repeat(width));
      continue;
    }
    const row: string[] = [];
    for (let x = 0; x < width; x++) {
      if (x === 0 || x === width - 1) { row.push('#'); continue; }
      if (x === divider) { row.push(y === gateRow ? 'G' : '#'); continue; }
      row.push(interior(x, y));
    }
    rows.push(row.join(''));
  }
  return rows;
}

function interior(x: number, y: number): string {
  const west = x < divider;
  // 玻璃：西北两列；橡胶：东北两列与西南四列
  if (west && x <= 2 && y <= 2) return 'o';
  if (!west && x >= 10 && y <= 2) return 'r';
  if (west && x <= 4 && y === 6) return 'r';
  if (!west && x >= 8 && y === 6) return 'o';
  return '.';
}

export const station: Level = {
  name: '北侧大厅 · 声响锁',
  map: buildMap(),
  spawn: { x: 1, y: 7 },
  beacon: { x: 2, y: 1 },
  exit: { x: 11, y: 7 },
  gate: { x: divider, y: gateRow },
  listeners: [{ x: 1, y: 3 }, { x: 11, y: 3 }],
  // 拍型间隔（拍）：3、4、3，每个间隔允许 ±1 拍。
  pattern: [3, 4, 3],
  syncWindow: 2,
};
