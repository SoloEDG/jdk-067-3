import { seconds } from '../../../shared/clock';
import type { World } from '../../../shared/document';
import { relayProgress } from '../../goals/model/objectives';

export function Settlement({ world }: { world: World }) {
  const { acoustics } = world;
  const unlock = acoustics.unlock;
  const maskedCount = new Set(
    acoustics.arrivals.filter(arrival => arrival.masked)
      .map(arrival => arrival.listener + ':' + arrival.tick + ':' + arrival.footstep.id),
  ).size;
  return <section className="settlement" aria-labelledby="settlement-title">
    <h2 id="settlement-title">结算</h2>
    <div className="objective-progress">
      <span>声响大门</span>
      <strong data-testid="settle-gate" className={world.gateOpen ? 'powered' : ''}>
        {acoustics.unlockedAt === null ? '未开启' : `${seconds(acoustics.unlockedAt)} 秒开启`}
      </strong>
    </div>
    <div className="objective-progress">
      <span>双机识别</span>
      <strong data-testid="settle-recognition" className={unlock ? 'powered' : ''}>
        {unlock ? `同组分身 ${unlock.listenerA.actor} · 时差 ${Math.abs(
          unlock.listenerA.completedAt - unlock.listenerB.completedAt)} 拍` : '未达成'}
      </strong>
    </div>
    <div className="objective-progress">
      <span>被盖掉的目标拍点</span>
      <strong data-testid="settle-masked" className={maskedCount ? 'warn' : 'powered'}>{maskedCount} 处</strong>
    </div>
    <div className="objective-progress">
      <span>信标交接</span><strong>{relayProgress(world)} / 2</strong>
    </div>
    <div className="objective-progress">
      <span>撤离</span>
      <strong data-testid="settle-result" className={world.won ? 'powered' : ''}>{world.won ? '通关成功' : '待完成'}</strong>
    </div>
  </section>;
}
