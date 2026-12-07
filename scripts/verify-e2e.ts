// 端到端：构造仅改前一轮站位的两次演奏，验证遮盖拍点与开门差异。
import { station } from '../src/features/scene/model/level';
import { distancesFrom, isWalkable, key } from '../src/features/acoustics/lib/surface';
import { simulateAcoustics } from '../src/features/acoustics/model/simulation';
import { comparePerformances } from '../src/features/acoustics/model/comparison';
import type { Action, Frame, Point, Tape } from '../src/shared/document';

let failures = 0;
function check(name: string, condition: boolean, detail = '') {
  if (condition) console.log('  ✓ ' + name);
  else { failures++; console.error('  ✗ ' + name + (detail ? ' — ' + detail : '')); }
}

const level = station;
const tables = level.listeners.map(listener => distancesFrom(level, listener));

// 演员 3 的目标拍型：发声拍 1/4/8/11，沿西侧走向大门（末步在门格，双机等距）
const targetPath: Point[] = [{ x: 3, y: 4 }, { x: 4, y: 4 }, { x: 5, y: 4 }, level.gate];
const targetTicks = [1, 4, 8, 11];
const targetArrivals = new Set<number>();
targetPath.forEach((p, i) => tables.forEach(table => {
  targetArrivals.add(targetTicks[i] + table.get(key(p))!);
}));

function arrivalsOf(route: Point[]): Set<number> {
  const set = new Set<number>();
  route.forEach((pose, index) => {
    const emit = index + 1;
    tables.forEach(table => {
      const dist = table.get(key(pose));
      if (dist !== undefined) set.add(emit + dist);
    });
  });
  return set;
}

// 在大厅南侧/东侧寻找一条与目标接收拍完全不冲突的短路线
function searchGoodRoute(): Point[] | null {
  const candidates: Point[] = [];
  for (let y = 5; y <= 7; y++) {
    for (let x = 7; x <= 11; x++) {
      const p = { x, y };
      if (isWalkable(level, p)) candidates.push(p);
    }
  }
  for (const end of candidates) {
    const route: Point[] = [end];
    if ([...arrivalsOf(route)].every(t => !targetArrivals.has(t))) return route;
  }
  return null;
}

// 寻找坏路线：单步落在某格，使其在某台监听器与目标首拍（发声 1）同拍到达。
// 首拍被盖后，该监听器在本轮窗口内无法凑齐完整拍型，识别即失败。
function searchBadStep(): { pose: Point; emit: number; listener: number } | null {
  const targetIndex = 0;
  for (let listener = 0; listener < 2; listener++) {
    const table = tables[listener];
    const wanted = targetTicks[targetIndex] + table.get(key(targetPath[targetIndex]))!;
    for (const [cell, dist] of table) {
      const [y, x] = cell.split(':').map(Number);
      const pose = { x, y };
      if (pose.x === targetPath[targetIndex].x && pose.y === targetPath[targetIndex].y) continue;
      for (let emit = 1; emit <= 14; emit++) {
        if (emit + dist === wanted) return { pose, emit, listener };
      }
    }
  }
  return null;
}

const goodRoute = searchGoodRoute();
check('找到不冲突的对照站位', goodRoute !== null, JSON.stringify(goodRoute));
const bad = searchBadStep();
check('找到制造遮盖的前一轮站位', bad !== null, JSON.stringify(bad));

function singleStepTape(id: number, pose: Point, emit: number): Tape {
  const frames: Frame[] = Array.from({ length: 60 }, (_, index) => ({
    action: 'wait' as Action,
    position: index + 1 >= emit ? pose : level.spawn,
    outcome: { kind: 'wait' } as Frame['outcome'],
  }));
  frames[emit - 1] = { action: 'right', position: pose, outcome: { kind: 'move' } };
  return { id, frames };
}

const targetFrames: Frame[] = Array.from({ length: 60 }, (_, index) => ({
  action: 'wait' as Action,
  position: targetPath[Math.max(0, ...targetTicks.map((t, i) => t <= index + 1 ? i : -1))],
  outcome: { kind: 'wait' } as Frame['outcome'],
}));
targetPath.forEach((position, i) => {
  targetFrames[targetTicks[i] - 1] = { action: 'right', position, outcome: { kind: 'move' } };
});
const targetTape: Tape = { id: 3, frames: targetFrames };
const waitingTape = (id: number): Tape => ({
  id,
  frames: Array.from({ length: 60 }, () => ({
    action: 'wait' as Action, position: level.spawn, outcome: { kind: 'wait' } as Frame['outcome'],
  })),
});

const baseTapes: Tape[] = [
  singleStepTape(1, goodRoute![0], 1),
  waitingTape(2),
  targetTape,
];
const variantTapes: Tape[] = [
  singleStepTape(1, bad!.pose, bad!.emit),
  waitingTape(2),
  targetTape,
];

const baseLast = simulateAcoustics(level, baseTapes).at(-1)!.acoustics;
const variantLast = simulateAcoustics(level, variantTapes).at(-1)!.acoustics;
const baseMasked = new Set(baseLast.arrivals.filter(a => a.masked).map(a => a.listener + ':' + a.tick)).size;
const variantMasked = new Set(variantLast.arrivals.filter(a => a.masked).map(a => a.listener + ':' + a.tick)).size;
console.log('\n对照演奏：开门', baseLast.unlockedAt, '遮盖拍', baseMasked);
console.log('改站位：开门', variantLast.unlockedAt, '遮盖拍', variantMasked,
  '识别', JSON.stringify(variantLast.recognitions.map(r => ({ l: r.listener + 1, t: r.completedAt }))));

check('对照演奏成功开门', baseLast.unlockedAt !== null, String(baseLast.unlockedAt));
check('改站位后开门被拖后或无法开门',
  variantLast.unlockedAt === null || variantLast.unlockedAt > baseLast.unlockedAt!,
  `${baseLast.unlockedAt} -> ${variantLast.unlockedAt}`);

const diff = comparePerformances(level, '端到端', baseTapes, variantTapes);
check('对比模型定位到新增遮盖拍点', diff.newlyMasked.length > 0, JSON.stringify(diff.newlyMasked));
const victimBeats = diff.newlyMasked.filter(beat => beat.victimActor === 3);
check('新增遮盖中包含目标组（分身 3）被盖的拍点', victimBeats.length > 0);
check('遮盖元凶来自前一轮分身（分身 1）',
  victimBeats.every(beat => beat.sources.some(s => s.actor === 1)));
console.log('\n被盖拍点：', JSON.stringify(victimBeats.map(b => ({
  监听器: b.listener + 1, 接收拍: b.tick, 受害者: '分身' + b.victimActor,
  元凶: b.sources.map(s => `分身${s.actor}@发声${s.tick}`),
}))));

console.log(failures === 0 ? '\n全部通过' : `\n${failures} 项失败`);
process.exit(failures === 0 ? 0 : 1);
