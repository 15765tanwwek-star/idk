import { createSeededRng, generateCakeSurfacePosition } from './cakeLogic';
import {
  CAKE_COMBINE_DURATION_SEC,
  CAKE_COMBINE_START_SEC,
  GROUP_FINALE_START_SEC,
} from './introSequence';

export interface MickeyFireworkShell {
  id: number;
  burstX: number;
  burstY: number;
  burstZ: number;
  scale: number;
  launchSec: number;
  ascendSec: number;
  durationSec: number;
  repeatPeriodSec: number; // 0 = one-shot
  paletteIndex: number;
}

export const MICKEY_RISER_SPARKS = 64;
export const MICKEY_HEAD_SPARKS = 340;
export const MICKEY_EAR_SPARKS = 180; // per ear (x2 = 360)
export const MICKEY_INNER_RAY_SPARKS = 136;
export const MICKEY_SPARKS_PER_SHELL =
  MICKEY_RISER_SPARKS +
  MICKEY_HEAD_SPARKS +
  MICKEY_EAR_SPARKS * 2 +
  MICKEY_INNER_RAY_SPARKS; // 900 sparks per Mickey firework

export const MICKEY_SHELL_COUNT = 4;
export const MICKEY_TOTAL_PARTICLES = MICKEY_SHELL_COUNT * MICKEY_SPARKS_PER_SHELL; // 3,600

export const MICKEY_SOLO_LAUNCH_SEC = 27.5;

const MICKEY_FIREWORK_PALETTES: Array<{
  core: [number, number, number];
  rim: [number, number, number];
  ear: [number, number, number];
}> = [
  // Classic Magical Disney Gold & Ruby Red
  { core: [1.0, 0.96, 0.78], rim: [1.0, 0.84, 0.34], ear: [1.0, 0.42, 0.54] },
  // Royal Diamond White & Starlight Cyan
  { core: [0.98, 0.99, 1.0], rim: [0.60, 0.92, 1.0], ear: [1.0, 0.88, 0.44] },
  // Rose Gold & Champagne Magic
  { core: [1.0, 0.94, 0.97], rim: [1.0, 0.58, 0.80], ear: [1.0, 0.88, 0.48] },
  // Radiant Gold & Emerald Mint Sparkle
  { core: [1.0, 0.98, 0.86], rim: [1.0, 0.86, 0.38], ear: [0.48, 0.96, 0.84] },
];

export function getMickeyFireworkShells(): MickeyFireworkShell[] {
  return [
    // 0: Hero solo Mickey-shaped firework bursting behind/above Mickey during his solo reveal
    {
      id: 0,
      burstX: 0,
      burstY: 3.9,
      burstZ: -0.9,
      scale: 2.1,
      launchSec: MICKEY_SOLO_LAUNCH_SEC - 0.1,
      ascendSec: 0.98,
      durationSec: 2.8,
      repeatPeriodSec: 0,
      paletteIndex: 0,
    },
    // 1: Center Mickey-shaped firework celebration right as the 22-character finale gathers
    {
      id: 1,
      burstX: 0,
      burstY: 4.65,
      burstZ: -1.1,
      scale: 1.9,
      launchSec: GROUP_FINALE_START_SEC + 0.4,
      ascendSec: 1.45,
      durationSec: 5.0,
      repeatPeriodSec: 0,
      paletteIndex: 2,
    },
    // 2: Repeating Left Sky Mickey-shaped firework framing "Happy Birthday Alina" cleanly outside text
    {
      id: 2,
      burstX: -7.9,
      burstY: 4.75,
      burstZ: -1.6,
      scale: 1.42,
      launchSec: GROUP_FINALE_START_SEC + 1.1,
      ascendSec: 1.4,
      durationSec: 4.8,
      repeatPeriodSec: 5.6,
      paletteIndex: 1,
    },
    // 3: Repeating Right Sky Mickey-shaped firework framing "Happy Birthday Alina" cleanly outside text
    {
      id: 3,
      burstX: 7.9,
      burstY: 4.75,
      burstZ: -1.6,
      scale: 1.42,
      launchSec: GROUP_FINALE_START_SEC + 1.4,
      ascendSec: 1.4,
      durationSec: 4.8,
      repeatPeriodSec: 5.6,
      paletteIndex: 3,
    },
  ];
}

export interface MickeyFireworkData {
  shells: MickeyFireworkShell[];
  localTargets: Float32Array;
  sparkColors: Float32Array;
  sizes: Float32Array;
  partKinds: Uint8Array; // 0 = riser, 1 = head ring, 2 = ears, 3 = inner sparkle rays
  cakeTargetPos: Float32Array;
  cakeTargetCol: Float32Array;
}

/**
 * Generates normalized Mickey Mouse three-circle firework geometry (central head ring +
 * symmetrical left & right circular ears + interior radial comet streaks) for every shell.
 */
export function createMickeyFireworkData(seed = 202677): MickeyFireworkData {
  const rng = createSeededRng(seed);
  const shells = getMickeyFireworkShells();

  const localTargets = new Float32Array(MICKEY_TOTAL_PARTICLES * 3);
  const sparkColors = new Float32Array(MICKEY_TOTAL_PARTICLES * 3);
  const sizes = new Float32Array(MICKEY_TOTAL_PARTICLES);
  const partKinds = new Uint8Array(MICKEY_TOTAL_PARTICLES);
  const cakeTargetPos = new Float32Array(MICKEY_TOTAL_PARTICLES * 3);
  const cakeTargetCol = new Float32Array(MICKEY_TOTAL_PARTICLES * 3);

  const earOffsetX = 0.96;
  const earOffsetY = 1.04;
  const earRadius = 0.58;
  const headRadius = 1.0;

  for (let sIdx = 0; sIdx < MICKEY_SHELL_COUNT; sIdx++) {
    const shell = shells[sIdx];
    const pal = MICKEY_FIREWORK_PALETTES[shell.paletteIndex % MICKEY_FIREWORK_PALETTES.length];

    for (let p = 0; p < MICKEY_SPARKS_PER_SHELL; p++) {
      const idx = sIdx * MICKEY_SPARKS_PER_SHELL + p;
      const i3 = idx * 3;

      if (p < MICKEY_RISER_SPARKS) {
        partKinds[idx] = 0;
        localTargets[i3] = (rng() - 0.5) * 0.08;
        localTargets[i3 + 1] = 0;
        localTargets[i3 + 2] = 0;
        sparkColors[i3] = pal.core[0];
        sparkColors[i3 + 1] = pal.core[1];
        sparkColors[i3 + 2] = pal.core[2];
        sizes[idx] = 0.44 + rng() * 0.25;
      } else if (p < MICKEY_RISER_SPARKS + MICKEY_HEAD_SPARKS) {
        // Central Mickey head ring + crisp double outline beads
        partKinds[idx] = 1;
        const hIdx = p - MICKEY_RISER_SPARKS;
        const ang = (hIdx / MICKEY_HEAD_SPARKS) * Math.PI * 2 + (rng() - 0.5) * 0.04;
        const radialBand = hIdx % 3 === 0 ? 0.88 + rng() * 0.10 : 0.97 + rng() * 0.07;
        const r = headRadius * radialBand;
        localTargets[i3] = Math.cos(ang) * r;
        localTargets[i3 + 1] = Math.sin(ang) * r - 0.14;
        localTargets[i3 + 2] = (rng() - 0.5) * 0.12;
        sparkColors[i3] = hIdx % 2 === 0 ? pal.rim[0] : pal.core[0];
        sparkColors[i3 + 1] = hIdx % 2 === 0 ? pal.rim[1] : pal.core[1];
        sparkColors[i3 + 2] = hIdx % 2 === 0 ? pal.rim[2] : pal.core[2];
        sizes[idx] = hIdx % 2 === 0 ? 0.80 + rng() * 0.28 : 0.56 + rng() * 0.22;
      } else if (p < MICKEY_RISER_SPARKS + MICKEY_HEAD_SPARKS + MICKEY_EAR_SPARKS * 2) {
        // Iconic round left & right Mickey Mouse ear circles
        partKinds[idx] = 2;
        const eOffset = p - MICKEY_RISER_SPARKS - MICKEY_HEAD_SPARKS;
        const isLeftEar = eOffset < MICKEY_EAR_SPARKS;
        const localEarIdx = isLeftEar ? eOffset : eOffset - MICKEY_EAR_SPARKS;
        const ang = (localEarIdx / MICKEY_EAR_SPARKS) * Math.PI * 2 + (rng() - 0.5) * 0.05;
        const r = earRadius * (localEarIdx % 3 === 0 ? 0.84 + rng() * 0.12 : 0.96 + rng() * 0.07);
        const cx = isLeftEar ? -earOffsetX : earOffsetX;
        localTargets[i3] = cx + Math.cos(ang) * r;
        localTargets[i3 + 1] = earOffsetY - 0.14 + Math.sin(ang) * r;
        localTargets[i3 + 2] = (rng() - 0.5) * 0.12;
        sparkColors[i3] = localEarIdx % 3 === 0 ? pal.core[0] : pal.ear[0];
        sparkColors[i3 + 1] = localEarIdx % 3 === 0 ? pal.core[1] : pal.ear[1];
        sparkColors[i3 + 2] = localEarIdx % 3 === 0 ? pal.core[2] : pal.ear[2];
        sizes[idx] = 0.72 + rng() * 0.28;
      } else {
        // Interior celebratory sunburst streaks inside head + ears
        partKinds[idx] = 3;
        const rIdx = p - MICKEY_RISER_SPARKS - MICKEY_HEAD_SPARKS - MICKEY_EAR_SPARKS * 2;
        const inEar = rIdx % 3 !== 0;
        const ang = rng() * Math.PI * 2;
        if (!inEar) {
          const dist = 0.18 + rng() * 0.70;
          localTargets[i3] = Math.cos(ang) * dist;
          localTargets[i3 + 1] = Math.sin(ang) * dist - 0.14;
        } else {
          const leftSide = rIdx % 2 === 0;
          const dist = 0.1 + rng() * (earRadius * 0.78);
          localTargets[i3] = (leftSide ? -earOffsetX : earOffsetX) + Math.cos(ang) * dist;
          localTargets[i3 + 1] = earOffsetY - 0.14 + Math.sin(ang) * dist;
        }
        localTargets[i3 + 2] = (rng() - 0.5) * 0.14;
        sparkColors[i3] = pal.core[0];
        sparkColors[i3 + 1] = pal.core[1];
        sparkColors[i3 + 2] = pal.core[2];
        sizes[idx] = 0.42 + rng() * 0.20;
      }

      const { pos, isFrostingRim } = generateCakeSurfacePosition(rng);
      cakeTargetPos[i3] = pos.x;
      cakeTargetPos[i3 + 1] = pos.y + 0.72;
      cakeTargetPos[i3 + 2] = pos.z;
      cakeTargetCol[i3] = isFrostingRim ? 0.92 : 0.55;
      cakeTargetCol[i3 + 1] = isFrostingRim ? 0.76 : 0.30;
      cakeTargetCol[i3 + 2] = isFrostingRim ? 0.46 : 0.16;
    }
  }

  return {
    shells,
    localTargets,
    sparkColors,
    sizes,
    partKinds,
    cakeTargetPos,
    cakeTargetCol,
  };
}

export function updateMickeyFireworkBuffers(
  data: MickeyFireworkData,
  fwElapsedSec: number,
  viewportWidth: number,
  outPos: Float32Array,
  outCol: Float32Array,
  outAlpha: Float32Array
): void {
  const fitX = Math.min(1.0, Math.max(0.42, viewportWidth / 16.5));
  const rawCombine = Math.min(
    1,
    Math.max(0, (fwElapsedSec - CAKE_COMBINE_START_SEC) / CAKE_COMBINE_DURATION_SEC)
  );
  const combineEase = rawCombine * rawCombine * (3 - 2 * rawCombine);

  for (let sIdx = 0; sIdx < MICKEY_SHELL_COUNT; sIdx++) {
    const shell = data.shells[sIdx];
    const activeTime = fwElapsedSec - shell.launchSec;

    const isFlank = sIdx >= 2;
    const isNarrow = viewportWidth < 12.5;
    const shellScale = shell.scale * (isFlank ? Math.max(0.46, fitX) : Math.max(0.62, fitX));
    const maxCenterX = Math.max(1.6, viewportWidth * 0.46 - shellScale * 1.58);
    const burstX = isFlank
      ? Math.sign(shell.burstX) * Math.min(Math.abs(shell.burstX) * fitX, maxCenterX)
      : shell.burstX * fitX;
    const burstY = isFlank && isNarrow ? shell.burstY + 2.35 : shell.burstY;
    const burstZ = shell.burstZ;

    for (let p = 0; p < MICKEY_SPARKS_PER_SHELL; p++) {
      const idx = sIdx * MICKEY_SPARKS_PER_SHELL + p;
      const i3 = idx * 3;

      let fx = burstX;
      let fy = -36;
      let fz = burstZ;
      let fAlpha = 0;

      if (activeTime >= 0) {
        const localCycle =
          shell.repeatPeriodSec > 0 ? activeTime % shell.repeatPeriodSec : activeTime;

        if (localCycle < shell.durationSec) {
          if (localCycle < shell.ascendSec) {
            if (p < MICKEY_RISER_SPARKS) {
              const prog = localCycle / shell.ascendSec;
              const ord = p / Math.max(1, MICKEY_RISER_SPARKS - 1);
              const beadProg = Math.max(0, prog - (1 - ord) * 0.45);
              const beadEase = 1 - Math.pow(1 - beadProg, 1.55);
              const age = Math.max(0, prog - beadProg);

              fx = burstX + Math.sin(beadEase * Math.PI) * (sIdx % 2 === 0 ? 0.35 : -0.35);
              fy = -6.8 + (burstY - -6.8) * beadEase;
              fz = burstZ;
              const twinkle = 0.65 + 0.35 * Math.sin(fwElapsedSec * 22 + idx);
              fAlpha = Math.max(0, 1 - age * 2.1) * twinkle * 0.94;
            }
          } else if (p >= MICKEY_RISER_SPARKS) {
            const postT = localCycle - shell.ascendSec;
            const postLife = Math.max(0.4, shell.durationSec - shell.ascendSec);
            const prog = Math.min(1, postT / postLife);

            // Crisp elastic pop into unmistakable 3-circle Mickey silhouette, then gentle outward bloom
            const bloomExpand = (1 - Math.exp(-postT * 1.35)) * (1.0 + prog * 0.14);
            const gravityDrop = 0.025 * postT * postT;

            fx = burstX + data.localTargets[i3] * shellScale * bloomExpand;
            fy = burstY + data.localTargets[i3 + 1] * shellScale * bloomExpand - gravityDrop;
            fz = burstZ + data.localTargets[i3 + 2] * shellScale * bloomExpand;

            const env = Math.max(0, 1 - Math.pow(prog, 2.8));
            const twinkle = 0.78 + 0.22 * Math.sin(fwElapsedSec * 9 + idx * 1.13);
            fAlpha = env * twinkle * (1 - combineEase * 0.9);
          }
        }
      }

      if (combineEase > 0.001 && fAlpha > 0.005) {
        outPos[i3] = fx + (data.cakeTargetPos[i3] - fx) * combineEase;
        outPos[i3 + 1] = fy + (data.cakeTargetPos[i3 + 1] - fy) * combineEase;
        outPos[i3 + 2] = fz + (data.cakeTargetPos[i3 + 2] - fz) * combineEase;
        outCol[i3] = data.sparkColors[i3] + (data.cakeTargetCol[i3] - data.sparkColors[i3]) * combineEase;
        outCol[i3 + 1] = data.sparkColors[i3 + 1] + (data.cakeTargetCol[i3 + 1] - data.sparkColors[i3 + 1]) * combineEase;
        outCol[i3 + 2] = data.sparkColors[i3 + 2] + (data.cakeTargetCol[i3 + 2] - data.sparkColors[i3 + 2]) * combineEase;
        outAlpha[idx] = Math.max(fAlpha, combineEase * 0.85);
      } else if (fAlpha <= 0.005) {
        outPos[i3] = 0;
        outPos[i3 + 1] = -36;
        outPos[i3 + 2] = burstZ;
        outAlpha[idx] = 0;
      } else {
        outPos[i3] = fx;
        outPos[i3 + 1] = fy;
        outPos[i3 + 2] = fz;
        outCol[i3] = data.sparkColors[i3];
        outCol[i3 + 1] = data.sparkColors[i3 + 1];
        outCol[i3 + 2] = data.sparkColors[i3 + 2];
        outAlpha[idx] = fAlpha;
      }
    }
  }
}
