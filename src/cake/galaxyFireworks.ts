import { createSeededRng } from './cakeLogic';

export const GALAXY_SHELL_COUNT = 24;
export const GALAXY_RISER_SPARKS = 32;
export const GALAXY_BURST_RAYS = 44;
export const GALAXY_BEADS_PER_RAY = 11;
export const GALAXY_BURST_SPARKS = GALAXY_BURST_RAYS * GALAXY_BEADS_PER_RAY; // 484
export const GALAXY_SPARKS_PER_SHELL = GALAXY_RISER_SPARKS + GALAXY_BURST_SPARKS; // 516
export const GALAXY_TOTAL_PARTICLES = GALAXY_SHELL_COUNT * GALAXY_SPARKS_PER_SHELL; // 12,384

export interface GalaxyShellSpec {
  id: number;
  /** Normalized horizontal screen coordinate in [-0.9, +0.9] */
  xNorm: number;
  /** Burst altitude in world Y */
  burstY: number;
  /** World depth behind SpongeBob characters */
  burstZ: number;
  /** First launch delay in seconds */
  firstLaunchSec: number;
  /** Rocket ascent duration in seconds */
  ascendSec: number;
  /** Repeat cycle length in seconds so sky constantly fills with shooting rockets + bursts */
  cycleSec: number;
  /** Maximum bloom radius in world units */
  maxRadius: number;
  /** Gentle sideways wind curvature during ascent */
  driftX: number;
  paletteIndex: number;
}

const GALAXY_PALETTES: Array<{ core: [number, number, number]; tip: [number, number, number] }> = [
  // Luminous pearl silver -> mint-teal galaxy (dominant starburst in reference)
  { core: [1.0, 1.0, 1.0], tip: [0.42, 0.96, 0.82] },
  // Electric ice white -> sky cyan
  { core: [0.96, 0.99, 1.0], tip: [0.38, 0.82, 1.0] },
  // Soft orchid white -> pastel lilac-pink
  { core: [1.0, 0.96, 1.0], tip: [0.94, 0.56, 0.96] },
  // Warm starlight cream -> champagne gold
  { core: [1.0, 0.98, 0.9], tip: [1.0, 0.82, 0.42] },
];

export function generateGalaxyShellSpecs(seed = 4040): GalaxyShellSpec[] {
  const rng = createSeededRng(seed);
  const specs: GalaxyShellSpec[] = [];

  for (let i = 0; i < GALAXY_SHELL_COUNT; i++) {
    // Spread evenly across left-to-right sky columns with subtle organic jitter
    const baseNorm = -0.88 + (i / (GALAXY_SHELL_COUNT - 1)) * 1.76;
    const xNorm = Math.max(-0.92, Math.min(0.92, baseNorm + (rng() - 0.5) * 0.14));

    specs.push({
      id: i,
      xNorm,
      burstY: 1.5 + rng() * 4.5,
      burstZ: -2.4 - rng() * 3.8,
      firstLaunchSec: ((i * 7) % GALAXY_SHELL_COUNT) * 0.34 + rng() * 0.18,
      ascendSec: 2.0 + rng() * 0.65,
      cycleSec: 7.6 + rng() * 2.2,
      maxRadius: 2.3 + rng() * 2.4,
      driftX: (rng() - 0.5) * 0.55,
      paletteIndex: i % GALAXY_PALETTES.length,
    });
  }

  return specs;
}

export interface GalaxyFireworkData {
  specs: GalaxyShellSpec[];
  rayDirs: Float32Array;
  rayJitter: Float32Array;
  beadColorCore: Float32Array;
  beadColorTip: Float32Array;
  sizes: Float32Array;
}

export function createGalaxyFireworkData(seed = 8088): GalaxyFireworkData {
  const specs = generateGalaxyShellSpecs(seed);
  const rng = createSeededRng(seed + 13);

  const rayDirs = new Float32Array(GALAXY_TOTAL_PARTICLES * 3);
  const rayJitter = new Float32Array(GALAXY_TOTAL_PARTICLES);
  const beadColorCore = new Float32Array(GALAXY_TOTAL_PARTICLES * 3);
  const beadColorTip = new Float32Array(GALAXY_TOTAL_PARTICLES * 3);
  const sizes = new Float32Array(GALAXY_TOTAL_PARTICLES);

  for (let sIdx = 0; sIdx < GALAXY_SHELL_COUNT; sIdx++) {
    const spec = specs[sIdx];
    const pal = GALAXY_PALETTES[spec.paletteIndex];

    // Precompute 44 evenly-distributed Fibonacci sphere directions for radial chrysanthemum rays
    const shellRayX: number[] = [];
    const shellRayY: number[] = [];
    const shellRayZ: number[] = [];
    const rotOffset = rng() * Math.PI * 2;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    for (let r = 0; r < GALAXY_BURST_RAYS; r++) {
      const y = 1 - (r / Math.max(1, GALAXY_BURST_RAYS - 1)) * 2;
      const rad = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * r + rotOffset;
      shellRayX.push(Math.cos(theta) * rad + (rng() - 0.5) * 0.08);
      shellRayY.push(y + (rng() - 0.5) * 0.08);
      shellRayZ.push(Math.sin(theta) * rad * 0.45);
    }

    for (let p = 0; p < GALAXY_SPARKS_PER_SHELL; p++) {
      const idx = sIdx * GALAXY_SPARKS_PER_SHELL + p;
      const i3 = idx * 3;

      beadColorCore[i3] = pal.core[0];
      beadColorCore[i3 + 1] = pal.core[1];
      beadColorCore[i3 + 2] = pal.core[2];
      beadColorTip[i3] = pal.tip[0];
      beadColorTip[i3 + 1] = pal.tip[1];
      beadColorTip[i3 + 2] = pal.tip[2];

      if (p < GALAXY_RISER_SPARKS) {
        sizes[idx] = 0.48 + rng() * 0.34;
        rayJitter[idx] = rng();
      } else {
        const bIdx = p - GALAXY_RISER_SPARKS;
        const rayIdx = Math.floor(bIdx / GALAXY_BEADS_PER_RAY);
        const beadIdx = bIdx % GALAXY_BEADS_PER_RAY;
        rayDirs[i3] = shellRayX[rayIdx];
        rayDirs[i3 + 1] = shellRayY[rayIdx];
        rayDirs[i3 + 2] = shellRayZ[rayIdx];
        rayJitter[idx] = 0.86 + rng() * 0.28;
        // Larger bright leading tip bead, crisp fine trailing ray beads
        const isTipBead = beadIdx >= GALAXY_BEADS_PER_RAY - 2;
        sizes[idx] = isTipBead ? 0.62 + rng() * 0.28 : 0.36 + rng() * 0.24;
      }
    }
  }

  return { specs, rayDirs, rayJitter, beadColorCore, beadColorTip, sizes };
}

/**
 * Updates vertex buffers for the wide-sky Galaxy Firework Chorus:
 * multiple rockets streak upward in crisp vertical dotted beams and blossom
 * into radial chrysanthemum & weeping-willow stardust galaxies across the viewport.
 */
export function updateGalaxyFireworkBuffers(
  data: GalaxyFireworkData,
  fwElapsedSec: number,
  viewportWidth: number,
  viewportHeight: number,
  globalFade: number,
  outPos: Float32Array,
  outCol: Float32Array,
  outAlpha: Float32Array
): void {
  const halfW = Math.max(4.5, viewportWidth * 0.48);
  const bottomY = -Math.max(4.2, viewportHeight * 0.56);

  for (let sIdx = 0; sIdx < GALAXY_SHELL_COUNT; sIdx++) {
    const spec = data.specs[sIdx];
    const activeTime = fwElapsedSec - spec.firstLaunchSec;

    for (let p = 0; p < GALAXY_SPARKS_PER_SHELL; p++) {
      const idx = sIdx * GALAXY_SPARKS_PER_SHELL + p;
      const i3 = idx * 3;

      if (activeTime < 0 || globalFade <= 0.005) {
        outPos[i3 + 1] = -36;
        outAlpha[idx] = 0;
        continue;
      }

      const cycleT = activeTime % spec.cycleSec;
      const cycleNum = Math.floor(activeTime / spec.cycleSec);
      // Slight horizontal wander each cycle so rockets pop up in fresh spots across the sky
      const cycleOffsetX = Math.sin(cycleNum * 2.7 + sIdx * 1.3) * 0.9;
      const burstX = spec.xNorm * halfW + cycleOffsetX;
      const startX = burstX - spec.driftX;

      if (cycleT < spec.ascendSec) {
        // Ascending rocket with crisp vertical dotted spark trail (matches reference screenshot streaks)
        const prog = cycleT / spec.ascendSec;
        const headEase = 1 - Math.pow(1 - prog, 1.5);

        if (p < GALAXY_RISER_SPARKS) {
          const order = p / Math.max(1, GALAXY_RISER_SPARKS - 1); // 0 = lowest tail, 1 = nose
          const beadProg = Math.max(0, prog - (1 - order) * 0.52);
          const beadEase = 1 - Math.pow(1 - beadProg, 1.5);
          const age = Math.max(0, headEase - beadEase);

          outPos[i3] = startX + (burstX - startX) * beadEase + Math.sin(beadEase * Math.PI) * spec.driftX * 0.5;
          outPos[i3 + 1] = bottomY + (spec.burstY - bottomY) * beadEase;
          outPos[i3 + 2] = spec.burstZ;

          const cool = Math.min(1, age * 2.2);
          outCol[i3] = data.beadColorCore[i3] * (1 - cool) + data.beadColorTip[i3] * cool;
          outCol[i3 + 1] = data.beadColorCore[i3 + 1] * (1 - cool) + data.beadColorTip[i3 + 1] * cool;
          outCol[i3 + 2] = data.beadColorCore[i3 + 2] * (1 - cool) + data.beadColorTip[i3 + 2] * cool;

          const twinkle = 0.65 + 0.35 * Math.sin(fwElapsedSec * 10 + idx * 1.9);
          outAlpha[idx] = Math.max(0, 1 - age * 1.95) * twinkle * globalFade * 0.92;
        } else {
          outPos[i3 + 1] = -36;
          outAlpha[idx] = 0;
        }
      } else {
        // Radial Chrysanthemum + Weeping-Willow Galaxy Explosion
        const postT = cycleT - spec.ascendSec;
        const bloomLife = spec.cycleSec - spec.ascendSec;

        if (p < GALAXY_RISER_SPARKS) {
          // Fade out ascending dotted tail smoothly right after explosion
          const tailFade = Math.max(0, 1 - postT / 0.85);
          if (tailFade <= 0.01) {
            outPos[i3 + 1] = -36;
            outAlpha[idx] = 0;
            continue;
          }
          const order = p / Math.max(1, GALAXY_RISER_SPARKS - 1);
          const frac = 0.48 + order * 0.52;
          outPos[i3] = startX + (burstX - startX) * frac;
          outPos[i3 + 1] = bottomY + (spec.burstY - bottomY) * frac - postT * 0.25;
          outPos[i3 + 2] = spec.burstZ;
          outCol[i3] = data.beadColorTip[i3];
          outCol[i3 + 1] = data.beadColorTip[i3 + 1];
          outCol[i3 + 2] = data.beadColorTip[i3 + 2];
          outAlpha[idx] = tailFade * 0.55 * globalFade;
        } else {
          const bIdx = p - GALAXY_RISER_SPARKS;
          const beadIdx = bIdx % GALAXY_BEADS_PER_RAY;
          const stepFrac = 0.14 + (beadIdx / (GALAXY_BEADS_PER_RAY - 1)) * 0.86; // Inner core -> outer ray tip

          const burstProgress = Math.min(1, postT / Math.max(3.0, bloomLife * 0.88));
          const expandEase = 1 - Math.exp(-postT * 0.9);
          const rad = spec.maxRadius * expandEase * stepFrac * data.rayJitter[idx];

          // Weeping-willow gravity bend so rays arc downward gracefully like glowing galaxy waterfalls
          const gravityFall = 0.12 * postT * postT * (0.38 + 0.62 * stepFrac);

          outPos[i3] = burstX + data.rayDirs[i3] * rad;
          outPos[i3 + 1] = spec.burstY + data.rayDirs[i3 + 1] * rad - gravityFall;
          outPos[i3 + 2] = spec.burstZ + data.rayDirs[i3 + 2] * rad;

          // Radiant pearl-white core shading outward into mint, cyan, lilac & champagne tips
          const colorBlend = Math.min(1, stepFrac * 0.92);
          outCol[i3] =
            data.beadColorCore[i3] * (1 - colorBlend) + data.beadColorTip[i3] * colorBlend;
          outCol[i3 + 1] =
            data.beadColorCore[i3 + 1] * (1 - colorBlend) + data.beadColorTip[i3 + 1] * colorBlend;
          outCol[i3 + 2] =
            data.beadColorCore[i3 + 2] * (1 - colorBlend) + data.beadColorTip[i3 + 2] * colorBlend;

          const shimmer = 0.62 + 0.38 * Math.sin(fwElapsedSec * 8 + idx * 1.41);
          const env = Math.max(0, 1 - Math.pow(burstProgress, 1.65));
          outAlpha[idx] = env * shimmer * globalFade * (0.58 + 0.36 * stepFrac);
        }
      }
    }
  }
}
