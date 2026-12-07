import { roundLimit } from '../shared/clock';
import { AcousticsPanel, ComparisonPanel, Settlement, simulateAcoustics } from '../features/acoustics';
import { DivergencePanel } from '../features/echoes';
import { Mission } from '../features/goals';
import { RelayStatus } from '../features/mechanisms';
import { Timeline } from '../features/recording';
import { Board, station } from '../features/scene';
import { Controls } from './Controls';
import { useAcousticCompare } from './useAcousticCompare';
import { useRelay } from './useRelay';

export function Workspace() {
  const { session, dispatch, turn, divergences, active, running, route } = useRelay();
  const acousticCompare = useAcousticCompare();
  const { review, recording, tapes } = session;
  const { world } = turn;

  const acousticHistory = review && !recording ? simulateAcoustics(station, tapes.slice(0, review.active)) : null;
  const reviewedAcoustics = acousticHistory && acousticHistory.length > 1
    ? acousticHistory[Math.min(review!.tick, acousticHistory.length - 1)]
    : null;

  return <main className="workspace">
    <header className="masthead">
      <div className="brand"><span className="signal-logo" aria-hidden="true"><i /><i /><i /></span><h1>回声接力 · 声响锁</h1></div>
      <div className="mast-controls">
        <div className="round" aria-label={`第 ${active} 轮，共 ${roundLimit} 轮`}>第 <b>{active}</b> / {roundLimit} 轮</div>
        <button type="button" className="secondary reset" onClick={() => {
          if (window.confirm('清空所有录制并重新开局？')) dispatch({ type: 'reset' });
        }} disabled={!recording && !tapes.length}>重新开局</button>
      </div>
    </header>
    <div className="game-layout">
      <section className="game-stage" aria-labelledby="stage-title">
        <header className="stage-head">
          <div><h2 id="stage-title">{station.name}</h2><p>点选地板或用方向键移动 · 在信标旁按 E 互动 · 脚步只在实格/玻璃/橡胶上发声</p></div>
          {recording && <span className={'recording-indicator ' + (running ? 'running' : '')}>
            {recording.paused ? '已暂停' : recording.edit ? '正在重录' : '正在录制'}
          </span>}
          {review && !recording && <span className="recording-indicator review">回放</span>}
        </header>
        <Board level={station} world={world} active={active} route={route} interactive={running}
          onTile={point => dispatch({ type: 'route', point })} />
        <div className="map-legend">
          <span><i className="legend-player" />当前角色</span>
          <span><i className="legend-ghost" />过去分身</span>
          <span><i className="legend-glass" />玻璃（响 2 拍）</span>
          <span><i className="legend-rubber" />橡胶（响 1 拍）</span>
          <span><i className="legend-listener" />监听器</span>
        </div>
        <Controls active={active} world={world} total={tapes.length} recording={recording !== null}
          paused={recording?.paused ?? false} interval={recording?.edit?.interval}
          onStart={() => dispatch({ type: 'start' })} onPause={() => dispatch({ type: 'pause' })}
          onWait={() => dispatch({ type: 'wait-out' })} onInteract={() => dispatch({ type: 'queue', action: 'interact' })}
          onCancel={() => dispatch({ type: 'cancel-edit' })} />
        <p className="message" aria-live="polite">{session.message}</p>
        {!recording && tapes.length > 0 && <div className="compare-tools">
          <button type="button" className="secondary"
            onClick={() => acousticCompare.capture('演奏 ' + (acousticCompare.baselineVersion + 1), tapes)}>
            存为对比基线
          </button>
          <button type="button" className="secondary" disabled={!acousticCompare.hasBaseline}
            onClick={() => acousticCompare.compare(tapes)}>
            与基线比较两次演奏
          </button>
        </div>}
      </section>
      <aside className="console">
        <Mission world={world} active={active} />
        <AcousticsPanel level={station} acoustics={reviewedAcoustics?.acoustics ?? world.acoustics} tick={world.tick} />
        <RelayStatus world={world} active={active} />
        <Settlement world={world} />
        <DivergencePanel divergences={divergences} canSeek={review !== null && recording === null}
          onSeek={tick => dispatch({ type: 'seek', tick })} />
      </aside>
    </div>
    <ComparisonPanel diff={acousticCompare.diff} onDismiss={acousticCompare.dismiss} />
    <Timeline tapes={tapes} live={recording?.turn.recorded ?? null}
      active={active} selected={review?.active ?? null} tick={world.tick} running={recording !== null}
      onSelect={id => dispatch({ type: 'select', id })} onSeek={tick => dispatch({ type: 'seek', tick })}
      onReplace={(id, interval) => dispatch({ type: 'edit', id, interval })} />
  </main>;
}
