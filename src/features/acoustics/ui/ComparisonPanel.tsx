import { seconds } from '../../../shared/clock';
import type { PerformanceDiff } from '../model/comparison';

function describeMask(diff: PerformanceDiff['newlyMasked'][number]) {
  const culprits = diff.sources.map(source => `分身 ${source.actor} 第 ${seconds(source.tick)} 秒的脚步`).join('、');
  return `监听器 ${diff.listener + 1} 在 ${seconds(diff.tick)} 秒：分身 ${diff.victimActor} 的目标拍被 ${culprits} 盖掉`;
}

export function ComparisonPanel({ diff, onDismiss }: {
  diff: PerformanceDiff | null;
  onDismiss: () => void;
}) {
  if (!diff) return null;
  const { base, variant, newlyMasked, cleared, unlockShift } = diff;
  return <section className="comparison-panel" aria-labelledby="compare-title">
    <header className="compare-head">
      <h2 id="compare-title">两次演奏对比（仅改前一轮站位）</h2>
      <button type="button" className="secondary" onClick={onDismiss}>关闭</button>
    </header>
    <div className="compare-columns">
      {[base, variant].map(report => <div className="compare-card" key={report.label}>
        <h3>{report.label}</h3>
        <p className="compare-line">开门时刻：
          <strong className={report.unlockedAt === null ? 'warn' : 'powered'} data-testid="compare-unlock">
            {report.unlockedAt === null ? '未开门' : seconds(report.unlockedAt) + ' 秒'}
          </strong>
        </p>
        <p className="compare-line">遮盖拍点：<strong className={report.masked.length ? 'warn' : 'powered'}>{report.masked.length} 处</strong></p>
        <ul className="mask-list">
          {report.masked.map(beat => <li key={beat.listener + ':' + beat.tick + ':' + beat.victimFootstep}>
            监听器 {beat.listener + 1} · {seconds(beat.tick)} 秒 · 分身 {beat.victimActor} 被盖
          </li>)}
        </ul>
      </div>)}
    </div>
    <div className="compare-findings" data-testid="compare-findings">
      {newlyMasked.length > 0 && <div className="finding bad">
        <strong>改站位后新被盖掉的拍点：</strong>
        {newlyMasked.map(beat => <p key={beat.listener + ':' + beat.tick}>{describeMask(beat)}</p>)}
      </div>}
      {cleared.length > 0 && <div className="finding good">
        <strong>改站位后恢复清晰的拍点：</strong>
        {cleared.map(beat => <p key={beat.listener + ':' + beat.tick}>
          监听器 {beat.listener + 1} 在 {seconds(beat.tick)} 秒的目标拍重新可识别
        </p>)}
      </div>}
      <p className="compare-conclusion">
        开门时刻：{unlockShift.base === null ? '未开门' : seconds(unlockShift.base) + ' 秒'}
        {' → '}
        {unlockShift.variant === null ? '未开门' : seconds(unlockShift.variant) + ' 秒'}
        ，结论取自两台监听器的真实识别结果。
      </p>
    </div>
  </section>;
}
