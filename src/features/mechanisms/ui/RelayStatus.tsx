import type { World } from '../../../shared/document';
import { beaconTelemetry, gateTelemetry } from '../model/telemetry';

export function RelayStatus({ world, active }: { world: World; active: number }) {
  return <section className="relay-status" aria-labelledby="relay-title">
    <h2 id="relay-title">机关状态</h2>
    {gateTelemetry(world).map(gate => <div key={gate.id} className="mechanism-row">
      <span className="circuit-badge circuit-A">门</span>
      <span>声响大门
        <small className="mechanism-detail" data-testid="gate-detail">{gate.detail}</small>
      </span>
      <strong data-testid="gate" className={gate.open ? 'powered' : ''}>{gate.label}</strong>
    </div>)}
    <div className="mechanism-row">
      <span className="circuit-badge beacon-badge">◆</span><span>信标</span>
      <strong data-testid="beacon-status">{beaconTelemetry(world, active)}</strong>
    </div>
  </section>;
}
