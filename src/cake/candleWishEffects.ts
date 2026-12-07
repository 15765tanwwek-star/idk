import { createSeededRng, Vec3Tuple } from './cakeLogic';

export const CANDLE_PARTICLE_COUNT = 1600;
export const FIRE_BALL_LIFETIME_SEC = 2.4;
export const METEOR_COUNT = 2;
export const METEOR_VERTS_PER_STREAK = 4;
export const METEOR_TOTAL_VERTS = METEOR_COUNT * METEOR_VERTS_PER_STREAK; // 8

export interface CandleSourcePoint {
  pos: Vec3Tuple;
  height: number;
  phase: number;
}

export interface CandleParticleDataset {
  basePos: Float32Array;
  driftDir: Float32Array;
  colors: Float32Array;
  phases: Float32Array;
  sizes: Float32Array;
}

/**
 * Generates small glowing fire-ball ember positions at each candle flame tip
 * so blowing out candles turns the fire into small glowing balls that drift up and disappear.
 */
export function createCandleWishParticles(
  sources: CandleSourcePoint[],
  seed = 9182
): CandleParticleDataset {
  const rng = createSeededRng(seed);
  const basePos = new Float32Array(CANDLE_PARTICLE_COUNT * 3);
  const driftDir = new Float32Array(CANDLE_PARTICLE_COUNT * 3);
  const colors = new Float32Array(CANDLE_PARTICLE_COUNT * 3);
  const phases = new Float32Array(CANDLE_PARTICLE_COUNT);
  const sizes = new Float32Array(CANDLE_PARTICLE_COUNT);

  // Warm flame-born ember ball colors: incandescent cream, flame gold, coral-amber, soft rose ember
  const palette: Array<[number, number, number]> = [
    [1.0, 0.90, 0.45], // Warm Flame Gold
    [1.0, 0.62, 0.28], // Glowing Amber Fireball
    [1.0, 0.76, 0.84], // Romantic Rose Ember
    [1.0, 0.97, 0.86], // Ivory Spark Core
  ];

  const count = Math.max(1, sources.length);
  for (let i = 0; i < CANDLE_PARTICLE_COUNT; i++) {
    const i3 = i * 3;
    const src = sources[i % count];
    const flameFrac = rng();
    const ang = rng() * Math.PI * 2;
    const rad = Math.sin(Math.pow(flameFrac, 0.75) * Math.PI) * (0.015 + rng() * 0.055);

    basePos[i3] = src.pos.x + Math.cos(ang) * rad;
    basePos[i3 + 1] = src.pos.y + src.height + 0.06 + flameFrac * 0.32;
    basePos[i3 + 2] = src.pos.z + Math.sin(ang) * rad;

    const swirlAng = ang + (rng() - 0.5) * 0.7;
    driftDir[i3] = Math.cos(swirlAng) * (0.28 + rng() * 0.65);
    driftDir[i3 + 1] = 0.65 + rng() * 1.15;
    driftDir[i3 + 2] = Math.sin(swirlAng) * (0.28 + rng() * 0.65);

    const col = palette[i % palette.length];
    colors[i3] = col[0];
    colors[i3 + 1] = col[1];
    colors[i3 + 2] = col[2];

    phases[i] = rng() * Math.PI * 2;
    sizes[i] = 0.55 + rng() * 0.42;
  }

  return { basePos, driftDir, colors, phases, sizes };
}

/**
 * Animates candle fire turning into small glowing balls that drift gently upward and
 * disappear completely by FIRE_BALL_LIFETIME_SEC (~2.4s).
 */
export function updateCandleWishParticleBuffers(
  dataset: CandleParticleDataset,
  blowElapsedSec: number,
  outPos: Float32Array,
  outAlpha: Float32Array
): number {
  const disperse = Math.min(1, Math.max(0, blowElapsedSec / 0.45));
  const disperseEase = disperse * disperse * (3 - 2 * disperse);

  for (let i = 0; i < CANDLE_PARTICLE_COUNT; i++) {
    const i3 = i * 3;
    const stagger = (i % 9) * 0.015;
    const t = Math.max(0, blowElapsedSec - stagger);
    const lifeDuration = FIRE_BALL_LIFETIME_SEC - (i % 7) * 0.08;

    if (t >= lifeDuration) {
      outPos[i3] = dataset.basePos[i3];
      outPos[i3 + 1] = -999;
      outPos[i3 + 2] = dataset.basePos[i3 + 2];
      outAlpha[i] = 0;
      continue;
    }

    const lifeProg = t / lifeDuration;
    const spiral = t * 1.1 + dataset.phases[i];
    const spread = 1 - Math.exp(-t * 1.5);

    const bx = dataset.basePos[i3];
    const by = dataset.basePos[i3 + 1];
    const bz = dataset.basePos[i3 + 2];

    const rise = dataset.driftDir[i3 + 1] * t * 0.95;
    const helixRadius = 0.04 + spread * 0.28;
    outPos[i3] = bx + dataset.driftDir[i3] * spread * 1.15 + Math.cos(spiral) * helixRadius;
    outPos[i3 + 1] = by + rise;
    outPos[i3 + 2] = bz + dataset.driftDir[i3 + 2] * spread * 1.15 + Math.sin(spiral) * helixRadius;

    const fadeIn = Math.min(1, t / 0.08);
    // Shrink & fade smoothly away until completely gone
    const fadeOut = Math.pow(Math.max(0, 1 - lifeProg), 1.45);
    const shimmer = 0.78 + 0.22 * Math.sin(blowElapsedSec * 6.0 + dataset.phases[i] * 2.5);
    outAlpha[i] = fadeIn * fadeOut * shimmer * 0.96;
  }

  return disperseEase;
}

export interface MeteorSpec {
  id: number;
  startPos: Vec3Tuple;
  vel: Vec3Tuple;
  delaySec: number;
  durationSec: number;
  cycleSec: number;
  tailSeconds: number;
  halfWidthHead: number;
  halfWidthTail: number;
  color: [number, number, number];
}

export interface MeteorShowerDataset {
  specs: MeteorSpec[];
  indices: Uint16Array;
}

const METEOR_TINTS: Array<[number, number, number]> = [
  [0.94, 0.98, 1.0], // Crisp Starlight Ice-Silver
  [0.86, 0.94, 1.0], // Celestial Blue-White
  [1.0, 0.94, 0.86], // Warm Champagne Pearl
  [1.0, 0.88, 0.95], // Romantic Rose-Silver
];

export function createMeteorShowerDataset(seed = 7744): MeteorShowerDataset {
  const rng = createSeededRng(seed);
  const specs: MeteorSpec[] = [];

  for (let m = 0; m < METEOR_COUNT; m++) {
    // Strictly ONE direction only (upper-right -> lower-left), 1 or 2 hero meteorites in clear sky
    const startX = m === 0 ? 22.5 : -10.5;
    const startY = m === 0 ? 13.2 : 13.8;
    const startZ = m === 0 ? -24 : -25;
    const speedScale = 0.92 + rng() * 0.12;

    specs.push({
      id: m,
      startPos: { x: startX, y: startY, z: startZ },
      // Slow dreamy upper-right -> lower-left diagonal glide
      vel: {
        x: -(3.5 + rng() * 0.35) * speedScale,
        y: -(4.2 + rng() * 0.4) * speedScale,
        z: 0,
      },
      // Starts after candle fire balls appear; second meteor overlaps gently so only 1 or 2 appear
      delaySec: m === 0 ? 0.55 : 1.25,
      durationSec: 3.8 + rng() * 0.4,
      cycleSec: 5.4 + m * 0.4,
      tailSeconds: 1.45 + rng() * 0.2,
      halfWidthHead: 0.13,
      halfWidthTail: 0.028,
      color: METEOR_TINTS[m % METEOR_TINTS.length],
    });
  }

  const indices = new Uint16Array(METEOR_COUNT * 6);
  for (let m = 0; m < METEOR_COUNT; m++) {
    const base = m * 4;
    const i6 = m * 6;
    indices[i6] = base;
    indices[i6 + 1] = base + 1;
    indices[i6 + 2] = base + 2;
    indices[i6 + 3] = base;
    indices[i6 + 4] = base + 2;
    indices[i6 + 5] = base + 3;
  }

  return { specs, indices };
}

/**
 * Updates tapered billboarded straight-line quad buffers for every falling meteorite
 * gliding slowly in one unified diagonal direction across the starry galaxy sky.
 */
export function updateMeteorShowerQuadBuffers(
  dataset: MeteorShowerDataset,
  showerElapsedSec: number,
  cameraPos: Vec3Tuple,
  outPos: Float32Array,
  outUv: Float32Array,
  outCol: Float32Array,
  outAlpha: Float32Array
): void {
  for (let m = 0; m < METEOR_COUNT; m++) {
    const spec = dataset.specs[m];
    const activeT = showerElapsedSec - spec.delaySec;
    const vBase = m * 4;

    let visible = false;
    let hx = 0;
    let hy = -999;
    let hz = 0;
    let tx = 0;
    let ty = -999;
    let tz = 0;
    let alpha = 0;

    if (activeT >= 0) {
      const cycleT = activeT % spec.cycleSec;
      const cycleNum = Math.floor(activeT / spec.cycleSec);
      if (cycleT <= spec.durationSec) {
        visible = true;
        const cycleShiftX = Math.sin(cycleNum * 2.1 + m) * 2.2;
        const cycleShiftY = Math.cos(cycleNum * 1.7 + m) * 1.2;

        const tailT = Math.max(0, cycleT - spec.tailSeconds);
        hx = spec.startPos.x + cycleShiftX + spec.vel.x * cycleT;
        hy = spec.startPos.y + cycleShiftY + spec.vel.y * cycleT;
        hz = spec.startPos.z + spec.vel.z * cycleT;

        tx = spec.startPos.x + cycleShiftX + spec.vel.x * tailT;
        ty = spec.startPos.y + cycleShiftY + spec.vel.y * tailT;
        tz = spec.startPos.z + spec.vel.z * tailT;

        const lifeProg = cycleT / spec.durationSec;
        const fadeEnv = Math.sin(Math.min(1, lifeProg) * Math.PI);
        const growStreak = Math.min(1, cycleT / 0.35);
        alpha = fadeEnv * growStreak * 0.95;
      }
    }

    if (!visible || Math.hypot(hx - tx, hy - ty, hz - tz) < 0.001) {
      for (let k = 0; k < 4; k++) {
        const vi = vBase + k;
        outPos[vi * 3] = 0;
        outPos[vi * 3 + 1] = -999;
        outPos[vi * 3 + 2] = -40;
        outAlpha[vi] = 0;
      }
      continue;
    }

    const dx = hx - tx;
    const dy = hy - ty;
    const dz = hz - tz;
    const dLen = Math.hypot(dx, dy, dz) || 1;
    const ux = dx / dLen;
    const uy = dy / dLen;
    const uz = dz / dLen;

    const mx = (hx + tx) * 0.5;
    const my = (hy + ty) * 0.5;
    const mz = (hz + tz) * 0.5;
    const cx = cameraPos.x - mx;
    const cy = cameraPos.y - my;
    const cz = cameraPos.z - mz;
    const cLen = Math.hypot(cx, cy, cz) || 1;
    const vx = cx / cLen;
    const vy = cy / cLen;
    const vz = cz / cLen;

    let sx = uy * vz - uz * vy;
    let sy = uz * vx - ux * vz;
    let sz = ux * vy - uy * vx;
    const sLen = Math.hypot(sx, sy, sz) || 1;
    sx /= sLen;
    sy /= sLen;
    sz /= sLen;

    const wt = spec.halfWidthTail;
    const wh = spec.halfWidthHead;

    const i0 = (vBase + 0) * 3;
    outPos[i0] = tx - sx * wt;
    outPos[i0 + 1] = ty - sy * wt;
    outPos[i0 + 2] = tz - sz * wt;

    const i1 = (vBase + 1) * 3;
    outPos[i1] = tx + sx * wt;
    outPos[i1 + 1] = ty + sy * wt;
    outPos[i1 + 2] = tz + sz * wt;

    const i2 = (vBase + 2) * 3;
    outPos[i2] = hx + sx * wh;
    outPos[i2 + 1] = hy + sy * wh;
    outPos[i2 + 2] = hz + sz * wh;

    const i3 = (vBase + 3) * 3;
    outPos[i3] = hx - sx * wh;
    outPos[i3 + 1] = hy - sy * wh;
    outPos[i3 + 2] = hz - sz * wh;

    const uv0 = (vBase + 0) * 2;
    outUv[uv0] = 0;
    outUv[uv0 + 1] = -1;
    const uv1 = (vBase + 1) * 2;
    outUv[uv1] = 0;
    outUv[uv1 + 1] = 1;
    const uv2 = (vBase + 2) * 2;
    outUv[uv2] = 1;
    outUv[uv2 + 1] = 1;
    const uv3 = (vBase + 3) * 2;
    outUv[uv3] = 1;
    outUv[uv3 + 1] = -1;

    for (let k = 0; k < 4; k++) {
      const vi = vBase + k;
      const vi3 = vi * 3;
      outCol[vi3] = spec.color[0];
      outCol[vi3 + 1] = spec.color[1];
      outCol[vi3 + 2] = spec.color[2];
      outAlpha[vi] = alpha;
    }
  }
}
