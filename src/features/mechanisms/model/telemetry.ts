import type { World } from '../../../shared/document';
import { seconds } from '../../../shared/clock';

export function gateTelemetry(world: World) {
  const { acoustics, gateOpen } = world;
  const detail = acoustics.unlockedAt === null
    ? '待识别'
    : `${seconds(acoustics.unlockedAt)} 秒开启`;
  return [{ id: 'gate' as const, open: gateOpen, label: gateOpen ? '已开启' : '已关闭', detail }];
}

export function beaconTelemetry(world: World, active: number) {
  if ('position' in world.beacon) return '位于地面';
  return world.beacon.holder === active ? '当前角色持有' : `分身 ${world.beacon.holder} 持有`;
}
