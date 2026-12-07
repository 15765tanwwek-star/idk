import { createSeededRng, Vec3Tuple } from './cakeLogic';
import { SPONGEBOB_CHARACTERS } from './spongebobCharacters';

export type IntroPhase =
  | 'GIFT'
  | 'COUNTDOWN_3'
  | 'COUNTDOWN_2'
  | 'COUNTDOWN_1'
  | 'HAPPY_BIRTHDAY'
  | 'FIREWORKS'
  | 'CAKE';

export const GROUP_FINALE_START_SEC = 30.8;
export const ALINA_FIREWORK_LAUNCH_SEC = 35.4;
export const ALINA_FIREWORK_ASCEND_SEC = 1.65;
export const ALINA_FIREWORK_BURST_SEC =
  ALINA_FIREWORK_LAUNCH_SEC + ALINA_FIREWORK_ASCEND_SEC; // 37.05s
export const CAKE_COMBINE_START_SEC = 44.2;
export const CAKE_COMBINE_DURATION_SEC = 2.0;

export const GIFT_OPEN_TRANSITION_MS = 1500;

export const PHASE_DURATIONS_MS = {
  COUNTDOWN_3: 1500,
  COUNTDOWN_2: 1500,
  COUNTDOWN_1: 1500,
  HAPPY_BIRTHDAY: 3400,
  FIREWORKS: 46200, // 46.2s slow show: 22 solo characters (incl. Mickey fireworks) -> 22 gathered waving -> "Happy Birthday Alina" drones -> combine into cake
} as const;

export const TOTAL_INTRO_SEQUENCE_MS =
  PHASE_DURATIONS_MS.COUNTDOWN_3 +
  PHASE_DURATIONS_MS.COUNTDOWN_2 +
  PHASE_DURATIONS_MS.COUNTDOWN_1 +
  PHASE_DURATIONS_MS.HAPPY_BIRTHDAY +
  PHASE_DURATIONS_MS.FIREWORKS;

/**
 * Deterministic timeline resolver: maps milliseconds elapsed since user clicked "Open Gift"
 * to the active sequence phase.
 */
export function resolveIntroPhaseAtElapsed(elapsedMs: number): IntroPhase {
  if (elapsedMs < 0) return 'GIFT';

  let cursor = PHASE_DURATIONS_MS.COUNTDOWN_3;
  if (elapsedMs < cursor) return 'COUNTDOWN_3';

  cursor += PHASE_DURATIONS_MS.COUNTDOWN_2;
  if (elapsedMs < cursor) return 'COUNTDOWN_2';

  cursor += PHASE_DURATIONS_MS.COUNTDOWN_1;
  if (elapsedMs < cursor) return 'COUNTDOWN_1';

  cursor += PHASE_DURATIONS_MS.HAPPY_BIRTHDAY;
  if (elapsedMs < cursor) return 'HAPPY_BIRTHDAY';

  cursor += PHASE_DURATIONS_MS.FIREWORKS;
  if (elapsedMs < cursor) return 'FIREWORKS';

  return 'CAKE';
}

export function isCakeRevealed(phase: IntroPhase): boolean {
  return phase === 'CAKE';
}

export type FireworkSoundMode = 'single' | 'launch-and-burst';

export interface FireworkRocketSpec {
  id: number;
  launchTimeSec: number;
  ascendDurationSec: number;
  burstDurationSec: number;
  startPos: Vec3Tuple;
  apexPos: Vec3Tuple;
  colorHex: string;
  secondaryColorHex: string;
  burstRadius: number;
  soundMode?: FireworkSoundMode;
}

const FIREWORK_PALETTES: Array<[string, string]> = [
  ['#fff3c4', '#d4af37'], // Champagne Gold
  ['#e0f7fa', '#ffd166'], // Diamond Ice & Gold
  ['#ffe5b4', '#ff9e44'], // Warm Amber Spark
  ['#a7f3d0', '#f7e28b'], // Emerald Mint & Gold
  ['#fde68a', '#f472b6'], // Rose Gold Gala
];

/**
 * Generates staggered rockets that launch from the bottom edge and burst upward
 * across the 10-second FIREWORKS phase before particles combine to form the cake.
 */
export function generateFireworkRockets(count = 48, seed = 202603): FireworkRocketSpec[] {
  const rng = createSeededRng(seed);
  const rockets: FireworkRocketSpec[] = [];

  for (let i = 0; i < count; i++) {
    const tNorm = i / Math.max(1, count - 1);
    const launchTimeSec = tNorm * 7.4 + (rng() - 0.5) * 0.14;
    const ascendDurationSec = 0.52 + rng() * 0.28;
    const palette = FIREWORK_PALETTES[i % FIREWORK_PALETTES.length];
    const startX = (rng() - 0.5) * 18.0;
    const startZ = (rng() - 0.5) * 5.5 - 1.5;

    rockets.push({
      id: i,
      launchTimeSec: Math.max(0, launchTimeSec),
      ascendDurationSec,
      burstDurationSec: 1.55 + rng() * 0.6,
      startPos: { x: startX, y: -7.2, z: startZ },
      apexPos: {
        x: startX + (rng() - 0.5) * 2.6,
        y: 1.4 + rng() * 5.2,
        z: startZ + (rng() - 0.5) * 2.0,
      },
      colorHex: palette[0],
      secondaryColorHex: palette[1],
      burstRadius: 2.8 + rng() * 2.2,
    });
  }

  return rockets;
}

/**
 * Generates the 45 audio/visual rocket events for the 33.2s firework show:
 * 22 solo character rockets (0.15s..18.63s)
 * + 22 synchronized gather rockets (20.4s..21.135s)
 * + 1 grand finale "Happy Birthday Alina" firework (24.4s) after all characters gather.
 */
export function generateSpongeBobShowRockets(): FireworkRocketSpec[] {
  const rockets: FireworkRocketSpec[] = [];

  for (let i = 0; i < SPONGEBOB_CHARACTERS.length; i++) {
    const c = SPONGEBOB_CHARACTERS[i];
    rockets.push({
      id: i,
      launchTimeSec: c.soloLaunchSec,
      ascendDurationSec: 0.98,
      burstDurationSec: 2.4,
      startPos: { x: c.soloCenter.x * 0.5, y: -7.5, z: 0 },
      apexPos: { ...c.soloCenter },
      colorHex: c.primaryColor,
      secondaryColorHex: c.secondaryColor,
      burstRadius: 3.4,
      soundMode: 'single',
    });
  }

  for (let i = 0; i < SPONGEBOB_CHARACTERS.length; i++) {
    const c = SPONGEBOB_CHARACTERS[i];
    rockets.push({
      id: SPONGEBOB_CHARACTERS.length + i,
      launchTimeSec: GROUP_FINALE_START_SEC + i * 0.055,
      ascendDurationSec: 1.55,
      burstDurationSec: 12.2,
      startPos: { x: c.groupCenter.x * 0.9, y: -7.5, z: 0 },
      apexPos: { ...c.groupCenter },
      colorHex: c.primaryColor,
      secondaryColorHex: c.secondaryColor,
      burstRadius: 2.6,
      soundMode: 'launch-and-burst',
    });
  }

  // Grand finale rocket shooting high above the gathered cast to form "Happy Birthday Alina"
  rockets.push({
    id: SPONGEBOB_CHARACTERS.length * 2,
    launchTimeSec: ALINA_FIREWORK_LAUNCH_SEC,
    ascendDurationSec: ALINA_FIREWORK_ASCEND_SEC,
    burstDurationSec: 6.8,
    startPos: { x: 0, y: -7.8, z: 0.4 },
    apexPos: { x: 0, y: 5.65, z: 0.4 },
    colorHex: '#fff3c4',
    secondaryColorHex: '#f472b6',
    burstRadius: 6.2,
    soundMode: 'launch-and-burst',
  });

  return rockets;
}

const FIREWORK_PALETTES_UPGRADED: Array<[string, string]> = [
  ['#e8fffb', '#9be8ff'], // Icy Mint & Electric Sky
  ['#f5d0fe', '#c084fc'], // Soft Lavender Pink
  ['#fff3c4', '#ffd166'], // Champagne Gold
  ['#a7f3d0', '#38bdf8'], // Aurora Emerald & Cyan
  ['#ffe4e6', '#fde68a'], // Rose Pearl & Gold
];

export { FIREWORK_PALETTES_UPGRADED };

/**
 * Samples text lines onto an offscreen HTML5 2D Canvas and extracts normalized 3D particle coordinates
 * matching the luminous dot-matrix typography style.
 */
export function sampleTextToParticlePositions(
  lines: Array<{ text: string; font: string; yOffsetPx: number }>,
  particleCount: number,
  worldWidth = 14,
  worldHeight = 7.5,
  centerY = 1.4,
  seed = 321
): Float32Array {
  return sampleDiscreteTextParticles(
    lines,
    particleCount,
    worldWidth,
    worldHeight,
    centerY,
    seed,
    2
  ).positions;
}

/**
 * Samples well-spaced discrete particle coordinates (avoiding overlapping clumps) and marks
 * active glyph particles vs unused ambient particles via `active` (0 or 1).
 */
export function sampleDiscreteTextParticles(
  lines: Array<{ text: string; font: string; yOffsetPx: number }>,
  particleCount: number,
  worldWidth = 14,
  worldHeight = 7.5,
  centerY = 1.4,
  seed = 321,
  gridStep = 5
): { positions: Float32Array; active: Float32Array } {
  const positions = new Float32Array(particleCount * 3);
  const active = new Float32Array(particleCount);
  const rng = createSeededRng(seed);

  const fillAmbient = (startIdx: number) => {
    for (let i = startIdx; i < particleCount; i++) {
      const ang = rng() * Math.PI * 2;
      const rad = 4.5 + rng() * 6.5;
      positions[i * 3] = Math.cos(ang) * rad;
      positions[i * 3 + 1] = centerY + Math.sin(ang) * rad * 0.6;
      positions[i * 3 + 2] = (rng() - 0.5) * 4.5;
      active[i] = 0;
    }
  };

  if (typeof document === 'undefined') {
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (rng() - 0.5) * worldWidth * 0.6;
      positions[i * 3 + 1] = centerY + (rng() - 0.5) * worldHeight * 0.5;
      positions[i * 3 + 2] = (rng() - 0.5) * 0.4;
      active[i] = 1;
    }
    return { positions, active };
  }

  const cw = 900;
  const ch = 460;
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    fillAmbient(0);
    return { positions, active };
  }

  ctx.clearRect(0, 0, cw, ch);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (const line of lines) {
    ctx.font = line.font;
    ctx.fillText(line.text, cw / 2, ch / 2 + line.yOffsetPx);
  }

  const imageData = ctx.getImageData(0, 0, cw, ch).data;
  const hits: Array<{ x: number; y: number }> = [];
  const step = Math.max(2, gridStep);

  for (let py = 0; py < ch; py += step) {
    for (let px = 0; px < cw; px += step) {
      // Subtle organic offset inside each grid cell so particles never form rigid lines
      const jx = Math.min(cw - 1, Math.max(0, Math.round(px + (rng() - 0.5) * step * 0.65)));
      const jy = Math.min(ch - 1, Math.max(0, Math.round(py + (rng() - 0.5) * step * 0.65)));
      const alpha = imageData[(jy * cw + jx) * 4 + 3];
      if (alpha > 110) {
        hits.push({
          x: (jx / cw - 0.5) * worldWidth,
          y: centerY + (0.5 - jy / ch) * worldHeight,
        });
      }
    }
  }

  if (hits.length === 0) {
    fillAmbient(0);
    return { positions, active };
  }

  // Deterministic Fisher-Yates shuffle so active particles distribute evenly across the glyph
  for (let i = hits.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = hits[i];
    hits[i] = hits[j];
    hits[j] = tmp;
  }

  const activeCount = Math.min(particleCount, hits.length);
  for (let i = 0; i < activeCount; i++) {
    const pick = hits[i];
    const i3 = i * 3;
    positions[i3] = pick.x;
    positions[i3 + 1] = pick.y;
    positions[i3 + 2] = (rng() - 0.5) * 0.25;
    active[i] = 1;
  }

  fillAmbient(activeCount);
  return { positions, active };
}

export interface RotatingWordState {
  rotationY: number;
  bobOffsetY: number;
}

/**
 * Computes continuous 360-degree 3D turntable rotation (0 .. 2*PI) and gentle vertical float
 * for the Happy Birthday particle word crowning the 3D cake.
 */
export function computeRotatingBirthdayWordState(
  elapsedSec: number,
  rotationsPerSec = 0.14
): RotatingWordState {
  const twoPi = Math.PI * 2;
  const rawAngle = elapsedSec * rotationsPerSec * twoPi;
  const rotationY = ((rawAngle % twoPi) + twoPi) % twoPi;
  const bobOffsetY = Math.sin(elapsedSec * 1.5) * 0.08;
  return { rotationY, bobOffsetY };
}
