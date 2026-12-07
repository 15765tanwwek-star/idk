import { createSeededRng } from './cakeLogic';

export const DRONE_ROWS = 18;
export const DRONE_COLS = 36;
export const DRONE_SHOW_STAR_COUNT = DRONE_ROWS * DRONE_COLS; // 648 crisp discrete aerial star-drones

export interface DroneShowBackdropData {
  basePositions: Float32Array;
  baseColors: Float32Array;
  rowNorms: Float32Array;
  colNorms: Float32Array;
  phases: Float32Array;
  baseSizes: Float32Array;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/**
 * Generates an organized, evenly spaced sky lattice of discrete star-drones
 * arranged in gentle sweeping curved rows like an aerial drone light show.
 */
export function createDroneShowBackdropData(seed = 202688): DroneShowBackdropData {
  const rng = createSeededRng(seed);
  const basePositions = new Float32Array(DRONE_SHOW_STAR_COUNT * 3);
  const baseColors = new Float32Array(DRONE_SHOW_STAR_COUNT * 3);
  const rowNorms = new Float32Array(DRONE_SHOW_STAR_COUNT);
  const colNorms = new Float32Array(DRONE_SHOW_STAR_COUNT);
  const phases = new Float32Array(DRONE_SHOW_STAR_COUNT);
  const baseSizes = new Float32Array(DRONE_SHOW_STAR_COUNT);

  const cGold = hexToRgb('#ffe294');
  const cWhite = hexToRgb('#f5f8ff');
  const cIce = hexToRgb('#9fd4ff');
  const cBlush = hexToRgb('#ffc6da');

  for (let r = 0; r < DRONE_ROWS; r++) {
    const rNorm = r / Math.max(1, DRONE_ROWS - 1); // 0 bottom -> 1 top
    for (let c = 0; c < DRONE_COLS; c++) {
      const idx = r * DRONE_COLS + c;
      const i3 = idx * 3;
      const cNorm = c / Math.max(1, DRONE_COLS - 1); // 0 left -> 1 right

      // Stagger odd rows slightly (hexagonal aerial drone formation spacing)
      const staggerX = r % 2 === 1 ? 0.5 / DRONE_COLS : 0;
      const u = cNorm + staggerX - 0.5;
      const v = rNorm - 0.5;

      // Gentle amphitheater curve wrapping across the wide night sky behind the gift box
      const x = u * 44.0 + (rng() - 0.5) * 0.08;
      const archLift = Math.cos(u * Math.PI) * 1.45;
      const y = v * 25.0 + 1.4 + archLift + (rng() - 0.5) * 0.08;
      const z = -15.5 - Math.abs(u) * 5.0 - (r % 3) * 0.45;

      basePositions[i3] = x;
      basePositions[i3 + 1] = y;
      basePositions[i3 + 2] = z;

      rowNorms[idx] = rNorm;
      colNorms[idx] = cNorm;
      phases[idx] = rng() * Math.PI * 2;
      baseSizes[idx] = 0.96 + (idx % 3) * 0.22;

      const pick = (r + c) % 7;
      const col =
        pick === 0 || pick === 3
          ? cGold
          : pick === 1 || pick === 5
            ? cWhite
            : pick === 2 || pick === 6
              ? cIce
              : cBlush;
      baseColors[i3] = col[0];
      baseColors[i3 + 1] = col[1];
      baseColors[i3 + 2] = col[2];
    }
  }

  return {
    basePositions,
    baseColors,
    rowNorms,
    colNorms,
    phases,
    baseSizes,
  };
}

/**
 * Animates synchronized drone hover bobbing and sweeping LED wave twinkles
 * across the discrete drone-show star grid.
 */
export function updateDroneShowBackdropBuffers(
  data: DroneShowBackdropData,
  timeSec: number,
  outPos: Float32Array,
  outCol: Float32Array,
  outAlpha: Float32Array
): void {
  for (let i = 0; i < DRONE_SHOW_STAR_COUNT; i++) {
    const i3 = i * 3;
    const rn = data.rowNorms[i];
    const cn = data.colNorms[i];
    const ph = data.phases[i];

    // Gentle synchronized aerial hover
    const waveHoverY = Math.sin(timeSec * 1.35 + cn * 7.2 + rn * 3.0) * 0.10;
    const waveHoverX = Math.cos(timeSec * 0.95 + rn * 5.4 + ph * 0.25) * 0.05;

    outPos[i3] = data.basePositions[i3] + waveHoverX;
    outPos[i3 + 1] = data.basePositions[i3 + 1] + waveHoverY;
    outPos[i3 + 2] = data.basePositions[i3 + 2];

    // Sweeping drone-light-show brightness pulse across diagonal waves
    const sweep = 0.5 + 0.5 * Math.sin(timeSec * 2.1 - cn * 9.0 - rn * 4.5);
    const subtleTwinkle = 0.85 + 0.15 * Math.sin(timeSec * 3.6 + ph);
    const glow = (0.76 + 0.24 * sweep) * subtleTwinkle;

    outCol[i3] = data.baseColors[i3] * glow;
    outCol[i3 + 1] = data.baseColors[i3 + 1] * glow;
    outCol[i3 + 2] = data.baseColors[i3 + 2] * glow;
    outAlpha[i] = 0.78 + 0.22 * glow;
  }
}
