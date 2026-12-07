import { seconds } from '../../../shared/clock';
import type { Acoustics, Level } from '../../../shared/document';
import { surfaceLabel } from '../lib/surface';

export function AcousticsPanel({ level, acoustics, tick }: {
  level: Level;
  acoustics: Acoustics;
  tick: number;
}) {
  const matched = new Set(acoustics.recognitions.flatMap(entry => entry.matched));
  return <section className="acoustics-panel" aria-labelledby="acoustics-title">
    <h2 id="acoustics-title">声响监看</h2>
    <p className="pattern-hint">
      目标拍型：{level.pattern.join(' · ')} 拍间隔（每间隔 ±1 拍容差）
      {acoustics.unlockedAt !== null &&
        <strong className="powered" data-testid="unlock-time"> · {seconds(acoustics.unlockedAt)} 秒开门</strong>}
    </p>
    {level.listeners.map((_, listener) => {
      const recognition = acoustics.recognitions.find(entry => entry.listener === listener);
      const heard = acoustics.arrivals.filter(arrival => arrival.listener === listener && arrival.tick <= tick);
      return <div className="listener-card" key={listener} data-testid={`listener-card-${listener + 1}`}>
        <header>
          <span className="listener-name">监听器 {listener + 1}</span>
          <strong className={recognition ? 'powered' : ''}>
            {recognition ? `已识别（第 ${seconds(recognition.completedAt)} 秒）` : '未识别'}
          </strong>
        </header>
        <div className="ear-log">
          {heard.length === 0 && <small className="quiet-log">尚未收到脚步</small>}
          {heard.slice(-7).map(arrival => {
            const step = arrival.footstep;
            const isTarget = matched.has(step.id);
            return <div key={step.id + ':' + arrival.tick}
              className={'ear-row ' + (arrival.masked ? 'masked' : isTarget ? 'matched' : 'plain')}
              data-testid={arrival.masked ? 'masked-row' : undefined}>
              <span className="ear-tick">{seconds(arrival.tick)}s</span>
              <span>分身 {step.actor} · {surfaceLabel[step.surface]}（响 {step.duration} 拍）</span>
              <span className="ear-tag">
                {arrival.masked ? '被更响冲击盖掉' : isTarget ? '拍型命中' : `延迟 ${arrival.delay} 拍`}
              </span>
            </div>;
          })}
        </div>
      </div>;
    })}
  </section>;
}
