// 集成：完整三回合，验证声响大门阻挡/开启、脚步识别与通关结算。
import { station } from '../src/features/scene/model/level';
import { routeTo } from '../src/features/scene/lib/route';
import { runActions } from '../src/app/turn';
import type { Action } from '../src/shared/document';
import { makeTape } from '../src/features/recording/model/tracks';

let failures = 0;
function check(name: string, condition: boolean, detail = '') {
  if (condition) console.log('  ✓ ' + name);
  else { failures++; console.error('  ✗ ' + name + (detail ? ' — ' + detail : '')); }
}

const level = station;
function follow(route: Action[], fill = 60): Action[] {
  return [...route, ...Array.from({ length: Math.max(0, fill - route.length) }, () => 'wait' as Action)];
}

console.log('关卡咽喉');
{
  const blocked = routeTo(level, false, level.spawn, level.exit);
  check('门关闭时到出口无可行路线（门是唯一咽喉）', blocked === null, JSON.stringify(blocked?.length));
  const toWest = routeTo(level, false, level.spawn, { x: 5, y: 4 });
  check('门关闭时仍可走到门西侧', toWest !== null);
  const through = routeTo(level, true, level.spawn, level.exit);
  check('门开启后可到出口', through !== null);
}

// 沿门西侧中廊踩出 3-4-3 拍型：返回相对动作序列，四次右移落在序列的
// 第 1、4、8、11 拍（相对间隔 3、4、3），拼接到 approach 之后即对应全局发声拍。
function rhythmPlan(): Action[] {
  const relativeEmits = [1, 4, 8, 11];
  const last = relativeEmits.at(-1)!;
  const plan: Action[] = [];
  for (let tick = 1; tick <= last; tick++) {
    plan.push(relativeEmits.includes(tick) ? 'right' : 'wait');
  }
  return plan;
}

console.log('第 1 轮：踩拍型开门，再拾取信标');
const approachTarget = { x: 1, y: 4 };
const quietBeats = 6; // 与 approach 脚步拉开距离，避免监听器把走路声混入拍型匹配
const round1: Action[] = (() => {
  const approach = routeTo(level, false, level.spawn, approachTarget)!;
  const plan: Action[] = [
    ...approach,
    ...Array.from({ length: quietBeats }, () => 'wait' as Action),
    ...rhythmPlan(),
  ];
  // 拍型结束时位于 (5,4)，门已开；再去拾取信标
  const toBeacon = routeTo(level, true, { x: 5, y: 4 }, level.beacon)!;
  return follow([...plan, ...toBeacon, 'interact']);
})();

const turns1 = runActions([], round1);
const end1 = turns1.at(-1)!;
const tape1 = makeTape(1, end1.recorded);
const approachLen = routeTo(level, false, level.spawn, approachTarget)!.length;
const rhythmEmitTicks = [1, 4, 8, 11].map(offset => approachLen + quietBeats + offset);
const rhythmSteps = end1.world.acoustics.footsteps
  .filter(step => rhythmEmitTicks.includes(step.tick));
console.log('  拍型脚步发声拍:', rhythmSteps.map(step => step.tick).join(','),
  '间隔:', rhythmSteps.slice(1).map((step, i) => step.tick - rhythmSteps[i].tick).join(','),
  '开门拍:', end1.world.acoustics.unlockedAt);
check('在门西侧凑齐四步拍型脚步', rhythmSteps.length === 4, String(rhythmSteps.length));
check('第 1 轮靠双机识别打开声响大门', end1.world.gateOpen === true,
  String(end1.world.acoustics.unlockedAt));
check('第 1 轮拾取信标', 'holder' in end1.world.beacon && end1.world.beacon.holder === 1);

console.log('第 2 轮：识别窗口内静止，门开后从分身 1 接过信标');
const meet2 = { x: level.beacon.x + 1, y: level.beacon.y };
const recognitionWindow = end1.world.acoustics.unlockedAt!; // 第 1 轮开门拍
const walk2 = routeTo(level, true, level.spawn, meet2)!;
const round2 = follow([
  ...Array.from({ length: recognitionWindow }, () => 'wait' as Action),
  ...walk2, 'interact',
]);
const turns2 = runActions([tape1], round2);
const end2 = turns2.at(-1)!;
const tape2 = makeTape(2, end2.recorded);
check('第 2 轮识别窗口零遮盖',
  end2.world.acoustics.arrivals.filter(a => a.masked).length === 0,
  String(end2.world.acoustics.arrivals.filter(a => a.masked).length));
check('第 2 轮大门保持开启', end2.world.gateOpen === true);
check('第 2 轮完成一次信标交接', end2.world.handoffs.some(h => h.from === 1 && h.to === 2),
  JSON.stringify(end2.world.handoffs));
check('第 2 轮信标在分身 2 手中', 'holder' in end2.world.beacon && end2.world.beacon.holder === 2);

console.log('第 3 轮：识别窗口内静止，交接后穿过大门到出口');
const walk3 = routeTo(level, true, level.spawn, meet2)!;
const round3 = follow([
  ...Array.from({ length: recognitionWindow }, () => 'wait' as Action),
  ...walk3, 'interact',
  ...routeTo(level, true, meet2, level.exit)!,
]);
const turns3 = runActions([tape1, tape2], round3);
const end3 = turns3.at(-1)!;
check('第 3 轮大门保持开启', end3.world.gateOpen === true);
check('第 3 轮完成第二次交接', end3.world.handoffs.some(h => h.from === 2 && h.to === 3));
check('第 3 轮穿过门到达出口',
  end3.world.actors[2].position.x === level.exit.x && end3.world.actors[2].position.y === level.exit.y,
  JSON.stringify(end3.world.actors[2].position));
check('通关成功（结算引用真实识别）', end3.world.won === true);
check('结算开门时刻来自声学识别', end3.world.acoustics.unlockedAt !== null && end3.world.gateOpen);

console.log(failures === 0 ? '\n全部通过' : `\n${failures} 项失败`);
process.exit(failures === 0 ? 0 : 1);
