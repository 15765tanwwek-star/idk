import { CAKE_TIERS, createSeededRng } from './cakeLogic';

export const SPARKLER_EMITTER_COUNT = 16;
export const SPARKLER_STREAKS_PER_EMITTER = 10;
export const SPARKLER_TRAIL_DOTS = 6;
export const SPARKLER_TOTAL_PARTICLES =
  SPARKLER_EMITTER_COUNT * SPARKLER_STREAKS_PER_EMITTER * SPARKLER_TRAIL_DOTS; // 960

export interface SparklerEmitterSpec {
  originX: number;
  originY: number;
  originZ: number;
  radialX: number;
  radialZ: number;
}

export interface SparklerStreakSpec {
  emitterIdx: number;
  vx: number;
  vy: number;
  vz: number;
  cycleSec: number;
  phaseOffset: number;
  size: number;
  color: [number, number, number];
}

export interface CakeSparklerDataset {
  emitters: SparklerEmitterSpec[];
  streaks: SparklerStreakSpec[];
  trailIndex: Uint8Array;
  baseSizes: Float32Array;
}

const SPARKLER_GOLD_PALETTE: Array<[number, number, number]> = [
  [1.0, 0.94, 0.68], // Blazing Champagne Gold
  [1.0, 0.82, 0.36], // Rich 24k Gold Spark
  [1.0, 0.98, 0.88], // White-Gold Star Tip
  [1.0, 0.72, 0.28], // Warm Amber Ember
];

/**
 * Places dynamic golden sparkler emitters evenly around the outer edges of all 4 cake tier surfaces.
 */
export function createCakeSparklerDataset(seed = 8842): CakeSparklerDataset {
  const rng = createSeededRng(seed);
  const emitters: SparklerEmitterSpec[] = [];

  // Distribute 16 emitters around the rims of tiers 1..4 (6 + 4 + 4 + 2)
  const tierCounts = [6, 4, 4, 2];
  for (let tIdx = 0; tIdx < CAKE_TIERS.length; tIdx++) {
    const tier = CAKE_TIERS[tIdx];
    const count = tierCounts[tIdx] ?? 2;
    const edgeRadius = tier.radius + 0.03;
    const edgeY = tier.topY + 0.01;
    const angleShift = tIdx * 0.52;

    for (let j = 0; j < count; j++) {
      const ang = angleShift + (j / count) * Math.PI * 2;
      const rx = Math.cos(ang);
      const rz = Math.sin(ang);
      emitters.push({
        originX: rx * edgeRadius,
        originY: edgeY,
        originZ: rz * edgeRadius,
        radialX: rx,
        radialZ: rz,
      });
    }
  }

  const streaks: SparklerStreakSpec[] = [];
  const totalStreaks = emitters.length * SPARKLER_STREAKS_PER_EMITTER;
  const trailIndex = new Uint8Array(totalStreaks * SPARKLER_TRAIL_DOTS);
  const baseSizes = new Float32Array(totalStreaks * SPARKLER_TRAIL_DOTS);

  for (let e = 0; e < emitters.length; e++) {
    const em = emitters[e];
    for (let s = 0; s < SPARKLER_STREAKS_PER_EMITTER; s++) {
      const tangentX = -em.radialZ;
      const tangentZ = em.radialX;
      const spreadSide = (rng() - 0.5) * 0.95;
      const outSpeed = 0.75 + rng() * 0.95;
      const upSpeed = 1.05 + rng() * 1.15;

      streaks.push({
        emitterIdx: e,
        vx: em.radialX * outSpeed + tangentX * spreadSide,
        vy: upSpeed,
        vz: em.radialZ * outSpeed + tangentZ * spreadSide,
        cycleSec: 0.85 + rng() * 0.45,
        phaseOffset: rng() * 1.3,
        size: 0.36 + rng() * 0.28,
        color: SPARKLER_GOLD_PALETTE[(e + s) % SPARKLER_GOLD_PALETTE.length],
      });

      const streakGlobalIdx = e * SPARKLER_STREAKS_PER_EMITTER + s;
      for (let d = 0; d < SPARKLER_TRAIL_DOTS; d++) {
        const pIdx = streakGlobalIdx * SPARKLER_TRAIL_DOTS + d;
        trailIndex[pIdx] = d;
        const headWeight = 1 - d / Math.max(1, SPARKLER_TRAIL_DOTS - 1);
        baseSizes[pIdx] = (0.36 + rng() * 0.24) * (0.45 + 0.75 * headWeight);
      }
    }
  }

  return { emitters, streaks, trailIndex, baseSizes };
}

/**
 * Updates arcing golden sparkler trails emitting from cake edges during music playback.
 */
export function updateCakeSparklerBuffers(
  dataset: CakeSparklerDataset,
  elapsedSec: number,
  activeStrength: number,
  outPos: Float32Array,
  outCol: Float32Array,
  outAlpha: Float32Array
): void {
  const gravity = 2.65;
  const clampStrength = Math.min(1, Math.max(0, activeStrength));

  for (let s = 0; s < dataset.streaks.length; s++) {
    const st = dataset.streaks[s];
    const em = dataset.emitters[st.emitterIdx];
    const localTime = (elapsedSec + st.phaseOffset) % st.cycleSec;
    const lifeProg = localTime / st.cycleSec;
    const envelope = Math.sin(Math.min(1, lifeProg) * Math.PI);

    for (let d = 0; d < SPARKLER_TRAIL_DOTS; d++) {
      const pIdx = s * SPARKLER_TRAIL_DOTS + d;
      const i3 = pIdx * 3;

      if (clampStrength <= 0.01) {
        outPos[i3 + 1] = -999;
        outAlpha[pIdx] = 0;
        continue;
      }

      const trailDelay = d * 0.038;
      const t = Math.max(0, localTime - trailDelay);

      outPos[i3] = em.originX + st.vx * t;
      outPos[i3 + 1] = em.originY + st.vy * t - 0.5 * gravity * t * t;
      outPos[i3 + 2] = em.originZ + st.vz * t;

      const tailFade = 1 - d / SPARKLER_TRAIL_DOTS;
      // Head particle shines brighter white-gold; trailing sparks warm to deep 24k gold
      outCol[i3] = d === 0 ? 1.0 : st.color[0];
      outCol[i3 + 1] = d === 0 ? 0.97 : st.color[1] * (0.78 + 0.22 * tailFade);
      outCol[i3 + 2] = d === 0 ? 0.84 : st.color[2] * (0.55 + 0.45 * tailFade);

      const flicker = 0.78 + 0.22 * Math.sin(elapsedSec * 22 + pIdx * 1.7);
      outAlpha[pIdx] = clampStrength * envelope * Math.pow(tailFade, 1.15) * flicker * 0.95;
    }
  }
}
