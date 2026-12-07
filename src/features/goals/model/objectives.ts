import type { World } from '../../../shared/document';

export function relayProgress(world: World) {
  let last = 1;
  for (const handoff of world.handoffs) {
    if (handoff.from === last && handoff.to === last + 1) last++;
  }
  return last - 1;
}

const roundHints = [
  '在北侧大厅按 3-4-3 拍间隔踩出四步脚步，让两台监听器认出拍型、打开声响大门；再拾取信标。',
  '等分身 1 拾取信标，在它身旁互动接过信标。注意别让脚步盖住分身的目标拍点。',
  '接过信标后穿过已开启的声响大门，沿东侧通道前往出口。',
];

export function hintForRound(round: number) {
  return roundHints[round - 1];
}
