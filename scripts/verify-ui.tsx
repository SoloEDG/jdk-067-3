// 渲染冒烟测试：确认主工作区与各面板能在无浏览器环境下无错挂载。
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { Workspace } from '../src/app/Workspace';
import { AcousticsPanel } from '../src/features/acoustics/ui/AcousticsPanel';
import { Settlement } from '../src/features/acoustics/ui/Settlement';
import { ComparisonPanel } from '../src/features/acoustics/ui/ComparisonPanel';
import { emptyAcoustics } from '../src/features/acoustics/lib/engine';
import { station } from '../src/features/scene/model/level';
import { comparePerformances } from '../src/features/acoustics/model/comparison';

let failures = 0;
function check(name: string, fn: () => string) {
  try {
    const html = fn();
    if (html.length > 0) console.log('  ✓ ' + name, '(' + html.length + ' chars)');
    else { failures++; console.error('  ✗ ' + name + ' 空输出'); }
  } catch (error) {
    failures++;
    console.error('  ✗ ' + name, error);
  }
}

check('Workspace 整体挂载', () => renderToStaticMarkup(createElement(Workspace)));
check('AcousticsPanel 渲染', () => renderToStaticMarkup(
  createElement(AcousticsPanel, { level: station, acoustics: emptyAcoustics, tick: 0 })));

const worldLike = {
  tick: 0,
  actors: [{ id: 1, position: station.spawn }],
  beacon: { position: station.beacon },
  gateOpen: false,
  handoffs: [],
  acoustics: emptyAcoustics,
  won: false,
} as never;
check('Settlement 渲染', () => renderToStaticMarkup(createElement(Settlement, { world: worldLike })));

const diff = comparePerformances(station, '冒烟', [], []);
check('ComparisonPanel 渲染', () => renderToStaticMarkup(
  createElement(ComparisonPanel, { diff, onDismiss: () => {} })));

console.log(failures === 0 ? '\n全部通过' : `\n${failures} 项失败`);
process.exit(failures === 0 ? 0 : 1);
