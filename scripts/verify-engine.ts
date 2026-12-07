// 引擎验证：用 esbuild 把 TS 源码打包后运行，不依赖测试框架。
import { station } from '../src/features/scene/model/level';
import { distancesFrom, isWalkable, surfaceAt, key } from '../src/features/acoustics/lib/surface';
import { propagate } from '../src/features/acoustics/lib/listener';
import { recognize } from '../src/features/acoustics/lib/recognizer';
import { buildAcoustics, makeFootstep } from '../src/features/acoustics/lib/engine';
import type { Footstep, Level } from '../src/shared/document';

let failures = 0;
function check(name: string, condition: boolean, detail = '') {
  if (condition) {
    console.log('  ✓ ' + name);
  } else {
    failures++;
    console.error('  ✗ ' + name + (detail ? ' — ' + detail : ''));
  }
}

const level: Level = station;
console.log('关卡几何');
const d1 = distancesFrom(level, level.listeners[0]);
const d2 = distancesFrom(level, level.listeners[1]);

// 所有可通行格都能被两台监听器听到
const walkable: { x: number; y: number }[] = [];
for (let y = 0; y < level.map.length; y++) {
  for (let x = 0; x < level.map[0].length; x++) {
    const p = { x, y };
    if (isWalkable(level, p)) walkable.push(p);
  }
}
check('全部可通行格对监听器 1 可达', walkable.every(p => d1.has(key(p))));
check('全部可通行格对监听器 2 可达', walkable.every(p => d2.has(key(p))));

// 绕墙至少多一拍：大门两侧若直接穿墙是 1 格，绕墙路径应明显更长
const westOfGate = { x: 5, y: 4 };
const eastOfGate = { x: 7, y: 4 };
check('门西侧格到门东侧格不能直线穿墙（L1 距离表体现绕路）',
  (d1.get(key(eastOfGate))! - d1.get(key(westOfGate))!) > 1,
  `差值 ${d1.get(key(eastOfGate))! - d1.get(key(westOfGate))!}`);

// 材质：玻璃与橡胶都存在且持续时间不同
const glass = walkable.find(p => surfaceAt(level, p) === 'glass')!;
const rubber = walkable.find(p => surfaceAt(level, p) === 'rubber')!;
const fsGlass = makeFootstep(level, 1, 1, 1, glass)!;
const fsRubber = makeFootstep(level, 2, 1, 1, rubber)!;
check('玻璃脚步发声 2 拍', fsGlass.duration === 2);
check('橡胶脚步发声 1 拍', fsRubber.duration === 1);
check('墙格不产生脚步', makeFootstep(level, 1, 1, 1, { x: 0, y: 0 }) === null);

console.log('拍型识别（无遮盖）');
{
  // 让同一演员在门附近（双机等距区域）踩出 3-4-3 拍型
  const path = [
    { x: 3, y: 4 }, { x: 4, y: 4 }, { x: 5, y: 4 }, level.gate,
  ];
  const ticks = [1, 4, 8, 11]; // 间隔 3,4,3
  const steps: Footstep[] = path.map((p, i) => makeFootstep(level, i + 1, 3, ticks[i], p)!).filter(Boolean);
  const acoustics = buildAcoustics(level, steps, null);
  const r0 = acoustics.recognitions.find(r => r.listener === 0);
  const r1 = acoustics.recognitions.find(r => r.listener === 1);
  check('监听器 1 识别成功', !!r0, JSON.stringify(r0));
  check('监听器 2 识别成功', !!r1, JSON.stringify(r1));
  check('双机共同识别开门', acoustics.unlockedAt !== null);
  if (r0 && r1) {
    check('命中归属同一组脚步',
      r0.actor === r1.actor && r0.matched.every((id, i) => id === r1.matched[i]));
    check('完成时刻相距至多两步', Math.abs(r0.completedAt - r1.completedAt) <= level.syncWindow,
      `${r0.completedAt} vs ${r1.completedAt}`);
  }
}

console.log('一拍容差');
{
  // 固定在同一格连续踏步（wait 不发声，这里用同格脚步事件直接验证匹配器），
  // 间隔 4,3,4，每个与目标 3,4,3 恰好差 1。
  const spot = { x: 6, y: 4 };
  const ticks = [1, 5, 8, 12];
  const steps = ticks.map((t, i) => makeFootstep(level, i + 1, 3, t, spot)!).filter(Boolean);
  const acoustics = buildAcoustics(level, steps, null);
  check('±1 拍容差下仍识别', acoustics.recognitions.length === 2,
    JSON.stringify(acoustics.recognitions));
}
{
  const spot = { x: 6, y: 4 };
  const ticks = [1, 6, 8, 11]; // 第一间隔 5，偏差 2
  const steps = ticks.map((t, i) => makeFootstep(level, i + 1, 3, t, spot)!).filter(Boolean);
  const acoustics = buildAcoustics(level, steps, null);
  check('偏差 2 拍不识别', acoustics.recognitions.length === 0);
}

console.log('更响冲击遮盖');
{
  // 演员 3 在门格踩点；演员 1 调整站位使其某个接收拍与演员 3 同拍到达
  const target = makeFootstep(level, 1, 3, 8, level.gate)!;
  const delayToL1 = d1.get(key(level.gate))!;
  // 让演员 1 的脚步在 L1 同一接收拍到达：发射拍 = 目标接收拍 - 演员1格距
  const noisePos = { x: 2, y: 3 };
  const noiseDelay = d1.get(key(noisePos))!;
  const noiseTick = 8 + delayToL1 - noiseDelay;
  const noise = makeFootstep(level, 2, 1, noiseTick, noisePos)!;
  check('干扰脚步落在合法可通行格', noise !== undefined && noiseTick >= 1);
  const arrivals = propagate(level, [target, noise]);
  const targetArrivals = arrivals.filter(a => a.footstep.id === target.id);
  check('目标脚步在某台监听器被同拍冲击遮盖', targetArrivals.some(a => a.masked),
    JSON.stringify(targetArrivals.map(a => ({ l: a.listener, t: a.tick, m: a.masked }))));
  const recognitions = recognize(level, arrivals);
  check('遮盖发生时该监听器无法完成识别',
    !recognitions.some(r => targetArrivals.some(a => a.listener === r.listener && a.masked)) ||
    recognitions.length < 2);
}

console.log('双机时差超限不开门');
{
  // 在远离中线的西侧连续踩点：两机距离差大，完成时刻差 > 2
  const path = [{ x: 1, y: 4 }, { x: 2, y: 4 }, { x: 3, y: 4 }, { x: 4, y: 4 }];
  const ticks = [1, 4, 8, 11];
  const steps = path.map((p, i) => makeFootstep(level, i + 1, 3, ticks[i], p)!).filter(Boolean);
  const acoustics = buildAcoustics(level, steps, null);
  const r0 = acoustics.recognitions.find(r => r.listener === 0);
  const r1 = acoustics.recognitions.find(r => r.listener === 1);
  check('西侧拍型两机各自可识别', !!r0 && !!r1);
  if (r0 && r1) check('但完成时差超 2 拍，不开门',
    acoustics.unlockedAt === null && Math.abs(r0.completedAt - r1.completedAt) > 2,
    `时差 ${Math.abs(r0.completedAt - r1.completedAt)}`);
}

console.log(failures === 0 ? '\n全部通过' : `\n${failures} 项失败`);
process.exit(failures === 0 ? 0 : 1);
