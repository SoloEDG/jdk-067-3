export type Point = Readonly<{ x: number; y: number }>;
export type Direction = 'up' | 'down' | 'left' | 'right';
export type Action = 'wait' | 'interact' | Direction;

/** 地板材质：石质实格、玻璃、橡胶。脚步只在落到可通行格（实格/玻璃/橡胶）时发生。 */
export type Surface = 'solid' | 'glass' | 'rubber';
export type Actor = Readonly<{ id: number; position: Point }>;
export type Beacon = { holder: number } | { position: Point };
export type Handoff = Readonly<{ from: number; to: number; tick: number }>;
export type Level = Readonly<{
  name: string;
  map: readonly string[];
  spawn: Point;
  beacon: Point;
  exit: Point;
  /** 声响锁大门：北侧大厅唯一出口，由两台监听器的共同识别结果驱动。 */
  gate: Point;
  listeners: readonly [Point, Point];
  /** 目标拍型（脚步之间的拍数间隔），匹配时每个间隔有一拍容差。 */
  pattern: readonly number[];
  /** 两台监听器完成识别允许的最大拍数差。 */
  syncWindow: number;
}>;

export type Outcome =
  | { kind: 'wait' | 'move' | 'wall' | 'pick' | 'drop' | 'miss' | 'gate' }
  | { kind: 'take'; from: number };

export type Frame = Readonly<{
  action: Action;
  position: Point;
  outcome: Outcome;
}>;

export type Tape = Readonly<{ id: number; frames: readonly Frame[] }>;

/** 一次脚步的发声事件：仅当演员真正落入实格/玻璃/橡胶格时生成。 */
export type Footstep = Readonly<{
  id: number;
  actor: number;
  tick: number;
  position: Point;
  surface: Surface;
  /** 发声持续拍数，玻璃与橡胶地板不同。 */
  duration: number;
}>;

/** 监听器在某一拍接收到的声音。 */
export type Arrival = Readonly<{
  listener: number;
  tick: number;
  footstep: Footstep;
  /** 按可通路径格距算出的传播延迟（拍）。 */
  delay: number;
  /** 该拍与别的脚步（其他组）的更响冲击叠加，目标声暂不可识别。 */
  masked: boolean;
}>;

/** 单台监听器对一组脚步的识别结果。 */
export type Recognition = Readonly<{
  listener: number;
  actor: number;
  matched: readonly number[];
  /** 识别完成的接收拍（最后一拍目标声被听清的时刻）。 */
  completedAt: number;
}>;

export type Acoustics = Readonly<{
  footsteps: readonly Footstep[];
  arrivals: readonly Arrival[];
  recognitions: readonly Recognition[];
  unlockedAt: number | null;
  unlock: { listenerA: Recognition; listenerB: Recognition } | null;
}>;

export type World = Readonly<{
  tick: number;
  actors: readonly Actor[];
  beacon: Beacon;
  gateOpen: boolean;
  handoffs: readonly Handoff[];
  acoustics: Acoustics;
  won: boolean;
}>;
