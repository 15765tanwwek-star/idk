import { CAKE_PEDESTAL_TOP_Y, createSeededRng, generateChaosSpherePosition, Vec3Tuple } from './cakeLogic';

export interface CakeBalloonSpec {
  id: number;
  targetPos: Vec3Tuple;
  anchorPos: Vec3Tuple;
  chaosPos: Vec3Tuple;
  scale: number;
  colorHex: string;
  phase: number;
  floatSpeed: number;
  swayAmp: number;
  tiltDir: number;
}

const BALLOON_PALETTE = [
  '#f472b6', // Rose Pink
  '#f5d061', // Champagne Gold
  '#38bdf8', // Sky Cerulean
  '#fef3c7', // Warm Pearl Cream
  '#34d399', // Emerald Mint
  '#fb7185', // Coral Rose
  '#c084fc', // Lavender Pearl
];

/**
 * Generates 16 festive 3D floating celebration balloons framing the cake on both sides
 * and arching gracefully behind the upper tiers without blocking Polaroid photos or candles.
 */
export function generateCakeBalloons(seed = 20261212): CakeBalloonSpec[] {
  const rng = createSeededRng(seed);

  // Curated clusters: left side (4), right side (4), upper-left halo (4), upper-right halo (4)
  const anchorsAndTargets: Array<{
    target: Vec3Tuple;
    anchor: Vec3Tuple;
    scale: number;
  }> = [
    // Left side cluster (visible on desktop & flanks lower/mid tiers)
    { target: { x: -4.95, y: 2.35, z: 1.05 }, anchor: { x: -4.45, y: CAKE_PEDESTAL_TOP_Y + 0.06, z: 0.95 }, scale: 0.56 },
    { target: { x: -5.45, y: 3.15, z: 0.15 }, anchor: { x: -4.65, y: CAKE_PEDESTAL_TOP_Y + 0.06, z: 0.15 }, scale: 0.62 },
    { target: { x: -4.55, y: 3.85, z: -0.65 }, anchor: { x: -4.25, y: CAKE_PEDESTAL_TOP_Y + 0.06, z: -0.55 }, scale: 0.54 },
    { target: { x: -5.15, y: 1.45, z: -1.15 }, anchor: { x: -4.55, y: CAKE_PEDESTAL_TOP_Y + 0.06, z: -0.95 }, scale: 0.50 },

    // Right side cluster
    { target: { x: 4.95, y: 2.45, z: 1.0 }, anchor: { x: 4.45, y: CAKE_PEDESTAL_TOP_Y + 0.06, z: 0.9 }, scale: 0.58 },
    { target: { x: 5.45, y: 3.25, z: 0.1 }, anchor: { x: 4.65, y: CAKE_PEDESTAL_TOP_Y + 0.06, z: 0.1 }, scale: 0.62 },
    { target: { x: 4.55, y: 3.95, z: -0.7 }, anchor: { x: 4.25, y: CAKE_PEDESTAL_TOP_Y + 0.06, z: -0.6 }, scale: 0.54 },
    { target: { x: 5.15, y: 1.5, z: -1.15 }, anchor: { x: 4.55, y: CAKE_PEDESTAL_TOP_Y + 0.06, z: -0.95 }, scale: 0.50 },

    // Upper-left arching cluster (visible even on narrow mobile screens framing top tiers!)
    { target: { x: -3.05, y: 4.75, z: -1.85 }, anchor: { x: -3.25, y: -0.45, z: -1.45 }, scale: 0.54 },
    { target: { x: -2.25, y: 5.45, z: -2.35 }, anchor: { x: -2.65, y: -0.45, z: -1.85 }, scale: 0.58 },
    { target: { x: -3.65, y: 5.25, z: -1.15 }, anchor: { x: -3.45, y: -0.45, z: -0.95 }, scale: 0.50 },
    { target: { x: -1.35, y: 5.85, z: -2.65 }, anchor: { x: -2.0, y: 1.32, z: -1.95 }, scale: 0.52 },

    // Upper-right arching cluster
    { target: { x: 3.05, y: 4.8, z: -1.85 }, anchor: { x: 3.25, y: -0.45, z: -1.45 }, scale: 0.54 },
    { target: { x: 2.25, y: 5.5, z: -2.35 }, anchor: { x: 2.65, y: -0.45, z: -1.85 }, scale: 0.58 },
    { target: { x: 3.65, y: 5.2, z: -1.15 }, anchor: { x: 3.45, y: -0.45, z: -0.95 }, scale: 0.50 },
    { target: { x: 1.35, y: 5.9, z: -2.65 }, anchor: { x: 2.0, y: 1.32, z: -1.95 }, scale: 0.52 },
  ];

  return anchorsAndTargets.map((item, idx) => ({
    id: idx,
    targetPos: item.target,
    anchorPos: item.anchor,
    chaosPos: generateChaosSpherePosition(rng, 7.2, 15.2, 3.2),
    scale: item.scale,
    colorHex: BALLOON_PALETTE[idx % BALLOON_PALETTE.length],
    phase: rng() * Math.PI * 2,
    floatSpeed: 1.05 + rng() * 0.55,
    swayAmp: 0.08 + rng() * 0.06,
    tiltDir: idx % 2 === 0 ? 1 : -1,
  }));
}

export interface BalloonFrameTransform {
  x: number;
  y: number;
  z: number;
  tiltX: number;
  tiltZ: number;
  stringLen: number;
  stringMidX: number;
  stringMidY: number;
  stringMidZ: number;
  stringDirX: number;
  stringDirY: number;
  stringDirZ: number;
}

/**
 * Computes per-frame gentle helium bobbing, sway, tether string geometry,
 * and FORMED <-> CHAOS morph interpolation for a single balloon.
 */
export function computeBalloonFrameTransform(
  spec: CakeBalloonSpec,
  progress: number,
  timeSec: number
): BalloonFrameTransform {
  const easeP = progress * progress * (3 - 2 * progress);

  const bobY = Math.sin(timeSec * spec.floatSpeed + spec.phase) * 0.13;
  const swayX = Math.cos(timeSec * spec.floatSpeed * 0.72 + spec.phase) * spec.swayAmp;
  const swayZ = Math.sin(timeSec * spec.floatSpeed * 0.64 + spec.phase * 1.3) * spec.swayAmp;

  const baseX = spec.targetPos.x + swayX;
  const baseY = spec.targetPos.y + bobY;
  const baseZ = spec.targetPos.z + swayZ;

  const x = baseX + (spec.chaosPos.x - baseX) * easeP;
  const y = baseY + (spec.chaosPos.y - baseY) * easeP;
  const z = baseZ + (spec.chaosPos.z - baseZ) * easeP;

  const tiltZ = -swayX * 0.9 + Math.sin(timeSec * 1.1 + spec.phase) * 0.05 * spec.tiltDir;
  const tiltX = swayZ * 0.85;

  // Tether runs from knot below balloon (y - scale * 0.88) down to anchor
  const knotY = y - spec.scale * 0.88;
  const dx = spec.anchorPos.x - x;
  const dy = spec.anchorPos.y - knotY;
  const dz = spec.anchorPos.z - z;
  const dist = Math.max(0.05, Math.hypot(dx, dy, dz));

  return {
    x,
    y,
    z,
    tiltX,
    tiltZ,
    stringLen: dist,
    stringMidX: (x + spec.anchorPos.x) * 0.5,
    stringMidY: (knotY + spec.anchorPos.y) * 0.5,
    stringMidZ: (z + spec.anchorPos.z) * 0.5,
    stringDirX: dx / dist,
    stringDirY: dy / dist,
    stringDirZ: dz / dist,
  };
}
