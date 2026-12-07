export { simulateAcoustics, isOpen, type AcousticSnapshot } from './model/simulation';
export { comparePerformances, type PerformanceDiff, type PerformanceReport, type MaskedBeat } from './model/comparison';
export { AcousticsPanel } from './ui/AcousticsPanel';
export { Settlement } from './ui/Settlement';
export { ComparisonPanel } from './ui/ComparisonPanel';
export { SoundRings } from './ui/SoundRings';
export { surfaceAt, surfaceLabel, surfaceRing, isWalkable, distancesFrom, key as cellKey } from './lib/surface';
