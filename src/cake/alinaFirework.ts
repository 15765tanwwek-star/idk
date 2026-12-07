import { createSeededRng, generateCakeSurfacePosition } from './cakeLogic';
import {
  ALINA_FIREWORK_ASCEND_SEC,
  ALINA_FIREWORK_BURST_SEC,
  ALINA_FIREWORK_LAUNCH_SEC,
  CAKE_COMBINE_DURATION_SEC,
  CAKE_COMBINE_START_SEC,
} from './introSequence';

export const ALINA_RISER_SPARKS = 520;
export const ALINA_STREAMER_RAYS = 72;
export const ALINA_STREAMER_SEGS = 18;
export const ALINA_STREAMER_SPARKS = ALINA_STREAMER_RAYS * ALINA_STREAMER_SEGS; // 1,296 3D out-of-screen ray sparks
export const ALINA_SHOWER_SPARKS = 2600;
export const ALINA_TOTAL_PARTICLES =
  ALINA_RISER_SPARKS + ALINA_STREAMER_SPARKS + ALINA_SHOWER_SPARKS; // 4,416 3D depth-burst sparks

export const ALINA_APEX_Y = 4.75;
export const ALINA_START_Y = -7.5;
export const ALINA_START_Z = -12.0;
export const ALINA_WORLD_Z = 8.8;

export interface AlinaFireworkData {
  burstDirs: Float32Array;
  burstSpeeds: Float32Array;
  forwardBias: Float32Array;
  sparkColors: Float32Array;
  sizes: Float32Array;
  cakeTargetPos: Float32Array;
  cakeTargetCol: Float32Array;
}

export interface AlinaBannerState {
  visible: boolean;
  opacity: number;
  scale: number;
  yOffset: number;
  zPos: number;
  rotX: number;
  rotY: number;
  shockwaveOpacity: number;
  shockwaveScale: number;
}

function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/**
 * Computes 3D cinematic fly-out trajectory, depth-surge Z motion toward camera (+8.8),
 * subtle 3D parallax tilt showing extrusion depth, shockwave pulse, and dissolve.
 */
export function computeAlinaBannerState(fwElapsedSec: number): AlinaBannerState {
  if (fwElapsedSec < ALINA_FIREWORK_BURST_SEC) {
    return {
      visible: false,
      opacity: 0,
      scale: 0.2,
      yOffset: 0,
      zPos: ALINA_START_Z,
      rotX: -0.38,
      rotY: 0.45,
      shockwaveOpacity: 0,
      shockwaveScale: 0.2,
    };
  }

  const postBurst = fwElapsedSec - ALINA_FIREWORK_BURST_SEC;
  const fadeOutProgress = Math.min(
    1,
    Math.max(0, (fwElapsedSec - CAKE_COMBINE_START_SEC) / 0.75)
  );
  if (fadeOutProgress >= 1) {
    return {
      visible: false,
      opacity: 0,
      scale: 1,
      yOffset: 0,
      zPos: ALINA_WORLD_Z,
      rotX: 0,
      rotY: 0,
      shockwaveOpacity: 0,
      shockwaveScale: 1,
    };
  }

  // Surge boldly from deep sky (-14.0) forward out toward the viewer (+8.8)
  const flyT = Math.min(1, postBurst / 1.1);
  const flyEase = 1 - Math.pow(1 - flyT, 3.0);
  const opacityT = Math.min(1, postBurst / 0.45);
  const opacityEase = 1 - Math.pow(1 - opacityT, 2.2);

  const settleWeight = 1 - flyEase;
  const breatheZ = flyT >= 1 ? Math.sin((postBurst - 1.1) * 1.15) * 0.42 : 0;
  const zPos = -14.0 + (ALINA_WORLD_Z - -14.0) * flyEase + breatheZ - fadeOutProgress * 5.0;

  // Punchy arrival pop that settles cleanly to 1.0
  const arrivalPunch = Math.sin(flyT * Math.PI) * 0.12;
  const scale = (0.24 + 0.76 * flyEase + arrivalPunch) * (1 - fadeOutProgress * 0.22);
  const opacity = opacityEase * (1 - fadeOutProgress);
  const yOffset = Math.sin(postBurst * 1.25) * 0.08 - settleWeight * 0.45;

  // Dramatic 3D arrival tilt that resolves into living 3D parallax showing the extruded side walls
  const rotX = -0.34 * settleWeight - 0.04 + Math.sin(postBurst * 1.0) * 0.04;
  const rotY = 0.44 * settleWeight + Math.sin(postBurst * 0.95) * 0.16;

  // 3D radial shockwave halo right at explosion
  const swT = Math.min(1, postBurst / 1.85);
  const swEase = 1 - Math.pow(1 - swT, 2.3);
  const shockwaveOpacity = Math.max(0, (1 - swT) * 0.78 * (1 - fadeOutProgress));
  const shockwaveScale = 0.45 + swEase * 2.55;

  return {
    visible: opacity > 0.01,
    opacity,
    scale,
    yOffset,
    zPos,
    rotX,
    rotY,
    shockwaveOpacity,
    shockwaveScale,
  };
}

/**
 * Draws crisp, smooth, balanced-contrast "Happy Birthday Alina" front face lettering
 * (without discrete particles or over-bright Bloom glare) onto a transparent canvas.
 */
export function drawAlinaGreetingCanvas(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.save();
  ctx.scale(w / 1408, h / 512);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Line 1: "Happy Birthday" — warm luminous champagne gold bevel
  ctx.font = '700 118px "Fredoka", "Plus Jakarta Sans", "Arial Rounded MT Bold", sans-serif';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.78)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.lineWidth = 18;
  ctx.strokeStyle = '#241118';
  ctx.strokeText('Happy Birthday', 704, 174);

  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  const goldGrad = ctx.createLinearGradient(0, 108, 0, 236);
  goldGrad.addColorStop(0, '#faeaac');
  goldGrad.addColorStop(0.5, '#f0ca6c');
  goldGrad.addColorStop(1, '#d6a040');
  ctx.fillStyle = goldGrad;
  ctx.fillText('Happy Birthday', 704, 174);

  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(255, 248, 220, 0.45)';
  ctx.strokeText('Happy Birthday', 704, 173);

  // Line 2: "Alina" — rich 3D rose-pearl gradient
  ctx.font = '700 146px "Fredoka", "Plus Jakarta Sans", "Arial Rounded MT Bold", sans-serif';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.lineWidth = 20;
  ctx.strokeStyle = '#240f1c';
  ctx.strokeText('Alina', 704, 342);

  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  const roseGrad = ctx.createLinearGradient(0, 265, 0, 415);
  roseGrad.addColorStop(0, '#ffd8ea');
  roseGrad.addColorStop(0.52, '#f49ec6');
  roseGrad.addColorStop(1, '#d96e9f');
  ctx.fillStyle = roseGrad;
  ctx.fillText('Alina', 704, 342);

  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(255, 238, 246, 0.42)';
  ctx.strokeText('Alina', 704, 341);

  ctx.restore();
}

/**
 * Draws the solid dark bronze/plum metallic extrusion bevel silhouette for the stepped 3D depth layers
 * stacked behind the front "Happy Birthday Alina" face.
 */
export function drawAlinaExtrusionCanvas(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.save();
  ctx.scale(w / 1408, h / 512);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  ctx.font = '700 118px "Fredoka", "Plus Jakarta Sans", "Arial Rounded MT Bold", sans-serif';
  ctx.lineWidth = 22;
  ctx.strokeStyle = '#3a200c';
  ctx.strokeText('Happy Birthday', 704, 174);
  ctx.fillStyle = '#6c4519';
  ctx.fillText('Happy Birthday', 704, 174);

  ctx.font = '700 146px "Fredoka", "Plus Jakarta Sans", "Arial Rounded MT Bold", sans-serif';
  ctx.lineWidth = 24;
  ctx.strokeStyle = '#310d20';
  ctx.strokeText('Alina', 704, 342);
  ctx.fillStyle = '#662444';
  ctx.fillText('Alina', 704, 342);

  ctx.restore();
}

/**
 * Creates the 3D volumetric particle dataset (comet riser + 72 out-of-screen firework streamer rays
 * + 2,600 foreground volumetric sparks) for the grand finale.
 */
export function createAlinaFireworkData(seed = 202611): AlinaFireworkData {
  const rng = createSeededRng(seed);

  const burstDirs = new Float32Array(ALINA_TOTAL_PARTICLES * 3);
  const burstSpeeds = new Float32Array(ALINA_TOTAL_PARTICLES);
  const forwardBias = new Float32Array(ALINA_TOTAL_PARTICLES);
  const sparkColors = new Float32Array(ALINA_TOTAL_PARTICLES * 3);
  const sizes = new Float32Array(ALINA_TOTAL_PARTICLES);
  const cakeTargetPos = new Float32Array(ALINA_TOTAL_PARTICLES * 3);
  const cakeTargetCol = new Float32Array(ALINA_TOTAL_PARTICLES * 3);

  const cGold = hexToRgbTuple('#ecc260');
  const cWarmIvory = hexToRgbTuple('#efe0ba');
  const cRose = hexToRgbTuple('#ec84b5');
  const cIce = hexToRgbTuple('#96d6ee');
  const cCakeCocoa = hexToRgbTuple('#8a4b29');
  const cCakeCaramel = hexToRgbTuple('#e0b777');

  // Precompute 72 crisp radial ray directions sweeping around the screen perimeter and toward camera
  const rayDirs: Array<[number, number, number, number, [number, number, number]]> = [];
  for (let r = 0; r < ALINA_STREAMER_RAYS; r++) {
    const ang = (r / ALINA_STREAMER_RAYS) * Math.PI * 2 + (rng() - 0.5) * 0.06;
    const ringSpread = 0.65 + (r % 3) * 0.28 + rng() * 0.25;
    const dx = Math.cos(ang) * ringSpread * 1.25;
    const dy = Math.sin(ang) * ringSpread * 0.85;
    const dz = 0.85 + rng() * 0.55; // Strong +Z projection straight toward the camera!
    const speed = 7.5 + rng() * 4.5;
    const col = r % 4 === 0 ? cGold : r % 4 === 1 ? cRose : r % 4 === 2 ? cWarmIvory : cIce;
    rayDirs.push([dx, dy, dz, speed, col]);
  }

  for (let i = 0; i < ALINA_TOTAL_PARTICLES; i++) {
    const i3 = i * 3;

    if (i >= ALINA_RISER_SPARKS && i < ALINA_RISER_SPARKS + ALINA_STREAMER_SPARKS) {
      const sIdx = i - ALINA_RISER_SPARKS;
      const rayIdx = Math.floor(sIdx / ALINA_STREAMER_SEGS);
      const segIdx = sIdx % ALINA_STREAMER_SEGS;
      const ray = rayDirs[rayIdx];

      burstDirs[i3] = ray[0];
      burstDirs[i3 + 1] = ray[1];
      burstDirs[i3 + 2] = ray[2];
      burstSpeeds[i] = ray[3];
      forwardBias[i] = segIdx / (ALINA_STREAMER_SEGS - 1); // 0 = tail, 1 = blazing tip

      const tipGlow = 0.72 + 0.16 * forwardBias[i];
      sparkColors[i3] = ray[4][0] * tipGlow;
      sparkColors[i3 + 1] = ray[4][1] * tipGlow;
      sparkColors[i3 + 2] = ray[4][2] * tipGlow;
      sizes[i] = 0.34 + forwardBias[i] * 0.52;
    } else {
      const theta = rng() * Math.PI * 2;
      const phi = Math.acos(2 * rng() - 1);

      burstDirs[i3] = Math.sin(phi) * Math.cos(theta);
      burstDirs[i3 + 1] = Math.cos(phi);
      burstDirs[i3 + 2] = Math.abs(Math.sin(phi) * Math.sin(theta));
      forwardBias[i] = 0.35 + rng() * 0.95;

      const palPick = rng();
      const baseSpark =
        palPick < 0.42 ? cGold : palPick < 0.70 ? cWarmIvory : palPick < 0.87 ? cRose : cIce;
      sparkColors[i3] = baseSpark[0] * 0.86;
      sparkColors[i3 + 1] = baseSpark[1] * 0.86;
      sparkColors[i3 + 2] = baseSpark[2] * 0.86;

      if (i < ALINA_RISER_SPARKS) {
        burstSpeeds[i] = 1.8 + rng() * 1.5;
        sizes[i] = 0.56 + rng() * 0.28;
      } else {
        burstSpeeds[i] = 4.6 + rng() * 5.2;
        sizes[i] = 0.44 + rng() * 0.28;
      }
    }

    const { pos, isFrostingRim } = generateCakeSurfacePosition(rng);
    cakeTargetPos[i3] = pos.x;
    cakeTargetPos[i3 + 1] = pos.y + 0.72;
    cakeTargetPos[i3 + 2] = pos.z;
    const cCake = isFrostingRim || rng() > 0.5 ? cCakeCaramel : cCakeCocoa;
    cakeTargetCol[i3] = cCake[0];
    cakeTargetCol[i3 + 1] = cCake[1];
    cakeTargetCol[i3 + 2] = cCake[2];
  }

  return {
    burstDirs,
    burstSpeeds,
    forwardBias,
    sparkColors,
    sizes,
    cakeTargetPos,
    cakeTargetCol,
  };
}

export const ALINA_DRONE_COUNT = 3400;
export const ALINA_DRONE_START_SEC = 36.0;
export const ALINA_DRONE_WORLD_Z = 4.8;

export interface AlinaDroneWordData {
  droneCount: number;
  startPos: Float32Array;
  midArcOffset: Float32Array;
  targetLocalPos: Float32Array;
  droneColors: Float32Array;
  sizes: Float32Array;
  launchDelays: Float32Array;
  flightDurations: Float32Array;
  phases: Float32Array;
  cakeTargetPos: Float32Array;
  cakeTargetCol: Float32Array;
}

function fillTextWithSpacing(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  y: number,
  extraSpacingPx: number
): void {
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    widths.reduce((acc, w) => acc + w, 0) + Math.max(0, chars.length - 1) * extraSpacingPx;
  let cursorX = centerX - totalWidth / 2;
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cursorX, y);
    cursorX += widths[i] + extraSpacingPx;
  }
}

/**
 * Generates pure borderless glowing-drone positions & curved aerial trajectories for
 * "Happy Birthday Alina" with wide letter tracking, clean hollow counters, and zero overlap.
 */
export function createAlinaDroneWordData(seed = 202633): AlinaDroneWordData {
  const rng = createSeededRng(seed);
  const startPos = new Float32Array(ALINA_DRONE_COUNT * 3);
  const midArcOffset = new Float32Array(ALINA_DRONE_COUNT * 3);
  const targetLocalPos = new Float32Array(ALINA_DRONE_COUNT * 3);
  const droneColors = new Float32Array(ALINA_DRONE_COUNT * 3);
  const sizes = new Float32Array(ALINA_DRONE_COUNT);
  const launchDelays = new Float32Array(ALINA_DRONE_COUNT);
  const flightDurations = new Float32Array(ALINA_DRONE_COUNT);
  const phases = new Float32Array(ALINA_DRONE_COUNT);
  const cakeTargetPos = new Float32Array(ALINA_DRONE_COUNT * 3);
  const cakeTargetCol = new Float32Array(ALINA_DRONE_COUNT * 3);

  const worldW = 11.4;
  const worldH = 4.56;
  const cGoldLight = hexToRgbTuple('#fff3b4');
  const cGoldDeep = hexToRgbTuple('#ffd052');
  const cRoseLight = hexToRgbTuple('#ffe2f2');
  const cRoseDeep = hexToRgbTuple('#ff84c4');
  const cCakeCocoa = hexToRgbTuple('#8a4b29');
  const cCakeCaramel = hexToRgbTuple('#e0b777');

  interface DroneTarget {
    x: number;
    y: number;
    r: number;
    g: number;
    b: number;
  }

  const hits: DroneTarget[] = [];

  if (typeof document !== 'undefined') {
    const cw = 1600;
    const ch = 640;
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      ctx.clearRect(0, 0, cw, ch);
      ctx.textBaseline = 'middle';

      // Pure borderless wide-tracked fillText ONLY (zero strokes, zero outlines)
      ctx.font = '600 112px "Fredoka", "Plus Jakarta Sans", "Arial Rounded MT Bold", sans-serif';
      const goldGrad = ctx.createLinearGradient(0, 128, 0, 272);
      goldGrad.addColorStop(0, '#fff5bf');
      goldGrad.addColorStop(0.55, '#ffe074');
      goldGrad.addColorStop(1, '#f4bc3f');
      ctx.fillStyle = goldGrad;
      fillTextWithSpacing(ctx, 'Happy Birthday', cw / 2, 200, 11);

      ctx.font = '700 156px "Fredoka", "Plus Jakarta Sans", "Arial Rounded MT Bold", sans-serif';
      const roseGrad = ctx.createLinearGradient(0, 340, 0, 520);
      roseGrad.addColorStop(0, '#ffe8f5');
      roseGrad.addColorStop(0.55, '#ffa6d4');
      roseGrad.addColorStop(1, '#f472b6');
      ctx.fillStyle = roseGrad;
      fillTextWithSpacing(ctx, 'Alina', cw / 2, 430, 16);

      const imgData = ctx.getImageData(0, 0, cw, ch).data;
      const step = 4;
      for (let py = 0; py < ch; py += step) {
        for (let px = 0; px < cw; px += step) {
          const jx = Math.min(cw - 1, Math.max(0, Math.round(px + (rng() - 0.5) * 0.5)));
          const jy = Math.min(ch - 1, Math.max(0, Math.round(py + (rng() - 0.5) * 0.5)));
          const p4 = (jy * cw + jx) * 4;
          const a = imgData[p4 + 3];
          if (a > 140) {
            hits.push({
              x: (jx / cw - 0.5) * worldW,
              y: (0.5 - jy / ch) * worldH,
              r: (imgData[p4] / 255) * 0.96,
              g: (imgData[p4 + 1] / 255) * 0.96,
              b: (imgData[p4 + 2] / 255) * 0.96,
            });
          }
        }
      }
    }
  }

  if (hits.length === 0) {
    // Deterministic procedural word layout fallback for headless Node unit tests / no-DOM envs
    for (let i = 0; i < ALINA_DRONE_COUNT; i++) {
      const topLine = i < ALINA_DRONE_COUNT * 0.62;
      const u = rng();
      const baseCol = topLine
        ? [
            cGoldLight[0] * (1 - u) + cGoldDeep[0] * u,
            cGoldLight[1] * (1 - u) + cGoldDeep[1] * u,
            cGoldLight[2] * (1 - u) + cGoldDeep[2] * u,
          ]
        : [
            cRoseLight[0] * (1 - u) + cRoseDeep[0] * u,
            cRoseLight[1] * (1 - u) + cRoseDeep[1] * u,
            cRoseLight[2] * (1 - u) + cRoseDeep[2] * u,
          ];
      hits.push({
        x: (rng() - 0.5) * (topLine ? worldW * 0.84 : worldW * 0.42),
        y: topLine ? 0.72 + (rng() - 0.5) * 0.72 : -0.78 + (rng() - 0.5) * 0.82,
        r: baseCol[0] * 0.96,
        g: baseCol[1] * 0.96,
        b: baseCol[2] * 0.96,
      });
    }
  }

  // Deterministic shuffle + even spatial stride so every letter stays crisp without clumping
  for (let i = hits.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = hits[i];
    hits[i] = hits[j];
    hits[j] = tmp;
  }

  for (let i = 0; i < ALINA_DRONE_COUNT; i++) {
    const i3 = i * 3;
    const hitIdx =
      hits.length >= ALINA_DRONE_COUNT
        ? Math.floor((i * hits.length) / ALINA_DRONE_COUNT)
        : i % hits.length;
    const hit = hits[hitIdx];

    targetLocalPos[i3] = hit.x;
    targetLocalPos[i3 + 1] = hit.y;
    targetLocalPos[i3 + 2] = (rng() - 0.5) * 0.05;

    droneColors[i3] = hit.r;
    droneColors[i3 + 1] = hit.g;
    droneColors[i3 + 2] = hit.b;
    sizes[i] = 0.28 + rng() * 0.11;
    phases[i] = rng() * Math.PI * 2;

    // Stage drones wide around the dark starry sky and deep background so flocks visibly stream in
    const ang = rng() * Math.PI * 2;
    const rad = 7.2 + rng() * 9.5;
    startPos[i3] = Math.cos(ang) * rad * 1.15;
    startPos[i3 + 1] = ALINA_APEX_Y + Math.sin(ang) * rad * 0.58 + (rng() - 0.5) * 2.8;
    startPos[i3 + 2] = -13.0 + rng() * 8.5;

    // Sweeping aerial banking curves in flight
    const swirlDir = rng() > 0.5 ? 1 : -1;
    midArcOffset[i3] = swirlDir * (1.2 + rng() * 2.8);
    midArcOffset[i3 + 1] = 1.0 + rng() * 2.8;
    midArcOffset[i3 + 2] = 0.8 + rng() * 2.6;

    // Staggered drone swarm departures + calm ~3.1s..3.95s flight duration
    launchDelays[i] = rng() * 1.4;
    flightDurations[i] = 3.1 + rng() * 0.85;

    const { pos, isFrostingRim } = generateCakeSurfacePosition(rng);
    cakeTargetPos[i3] = pos.x;
    cakeTargetPos[i3 + 1] = pos.y + 0.72;
    cakeTargetPos[i3 + 2] = pos.z;
    const cCake = isFrostingRim || rng() > 0.5 ? cCakeCaramel : cCakeCocoa;
    cakeTargetCol[i3] = cCake[0];
    cakeTargetCol[i3 + 1] = cCake[1];
    cakeTargetCol[i3 + 2] = cCake[2];
  }

  return {
    droneCount: ALINA_DRONE_COUNT,
    startPos,
    midArcOffset,
    targetLocalPos,
    droneColors,
    sizes,
    launchDelays,
    flightDurations,
    phases,
    cakeTargetPos,
    cakeTargetCol,
  };
}

/**
 * Animates thousands of glowing drones flying smoothly along sweeping 3D arcs from around the
 * night sky to slowly form crisp, borderless "Happy Birthday Alina" lettering, then merging into the cake.
 */
export function updateAlinaDroneWordBuffers(
  data: AlinaDroneWordData,
  fwElapsedSec: number,
  textFitScale: number,
  outPos: Float32Array,
  outCol: Float32Array,
  outAlpha: Float32Array
): void {
  const swarmElapsed = fwElapsedSec - ALINA_DRONE_START_SEC;
  const rawCombine = Math.min(
    1,
    Math.max(0, (fwElapsedSec - CAKE_COMBINE_START_SEC) / CAKE_COMBINE_DURATION_SEC)
  );
  const combineEase = rawCombine * rawCombine * (3 - 2 * rawCombine);

  for (let i = 0; i < data.droneCount; i++) {
    const i3 = i * 3;
    const localT = swarmElapsed - data.launchDelays[i];

    if (localT <= 0 && combineEase <= 0.001) {
      outPos[i3] = data.startPos[i3];
      outPos[i3 + 1] = -36;
      outPos[i3 + 2] = ALINA_START_Z;
      outCol[i3] = data.droneColors[i3];
      outCol[i3 + 1] = data.droneColors[i3 + 1];
      outCol[i3 + 2] = data.droneColors[i3 + 2];
      outAlpha[i] = 0;
      continue;
    }

    const dur = data.flightDurations[i];
    const p = Math.min(1, Math.max(0, localT / dur));
    // Smooth ease-in-out cubic curve so drones accelerate gracefully and brake softly into position
    const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    const arcWeight = Math.sin(ease * Math.PI);

    const tx = data.targetLocalPos[i3] * textFitScale;
    const ty = ALINA_APEX_Y + data.targetLocalPos[i3 + 1] * textFitScale;
    const tz = ALINA_DRONE_WORLD_Z + data.targetLocalPos[i3 + 2];

    const sx = data.startPos[i3] * Math.max(0.55, textFitScale);
    const sy = data.startPos[i3 + 1];
    const sz = data.startPos[i3 + 2];

    // Ultra-clean micro-hover once docked so letters stay razor-sharp
    const settledWeight = Math.max(0, (p - 0.85) / 0.15);
    const hoverX = Math.sin(fwElapsedSec * 1.45 + data.phases[i]) * 0.005 * settledWeight;
    const hoverY = Math.cos(fwElapsedSec * 1.75 + data.phases[i] * 0.7) * 0.011 * settledWeight;
    const hoverZ = Math.sin(fwElapsedSec * 1.2 + data.phases[i] * 1.3) * 0.012 * settledWeight;

    const fx = sx + (tx - sx) * ease + data.midArcOffset[i3] * arcWeight * Math.max(0.5, textFitScale) + hoverX;
    const fy = sy + (ty - sy) * ease + data.midArcOffset[i3 + 1] * arcWeight + hoverY;
    const fz = sz + (tz - sz) * ease + data.midArcOffset[i3 + 2] * arcWeight + hoverZ;

    // Warm navigation gleam while in flight, settling into crisp bright LED letter colors
    const flightGleam = arcWeight * 0.42;
    const twinkle = 0.93 + 0.07 * Math.sin(fwElapsedSec * 4.5 + data.phases[i] * 3.0);
    const cr = Math.min(1.0, data.droneColors[i3] * (1 - flightGleam) + 0.96 * flightGleam) * twinkle;
    const cg = Math.min(1.0, data.droneColors[i3 + 1] * (1 - flightGleam) + 0.90 * flightGleam) * twinkle;
    const cb = Math.min(1.0, data.droneColors[i3 + 2] * (1 - flightGleam) + 0.76 * flightGleam) * twinkle;

    const fadeIn = Math.min(1, localT / 0.35);
    const fAlpha = fadeIn * (0.78 + 0.22 * Math.min(1, p * 1.25));

    if (combineEase > 0.001) {
      const swirl = Math.sin(combineEase * Math.PI) * 1.3;
      const c = Math.cos(swirl);
      const s = Math.sin(swirl);
      const swx = fx * c - fz * s;
      const swz = fx * s + fz * c;

      outPos[i3] = swx + (data.cakeTargetPos[i3] - swx) * combineEase;
      outPos[i3 + 1] = fy + (data.cakeTargetPos[i3 + 1] - fy) * combineEase;
      outPos[i3 + 2] = swz + (data.cakeTargetPos[i3 + 2] - swz) * combineEase;

      outCol[i3] = cr + (data.cakeTargetCol[i3] - cr) * combineEase;
      outCol[i3 + 1] = cg + (data.cakeTargetCol[i3 + 1] - cg) * combineEase;
      outCol[i3 + 2] = cb + (data.cakeTargetCol[i3 + 2] - cb) * combineEase;
      outAlpha[i] = Math.max(fAlpha * (1 - combineEase * 0.15), combineEase * 0.85);
    } else {
      outPos[i3] = fx;
      outPos[i3 + 1] = fy;
      outPos[i3 + 2] = fz;
      outCol[i3] = cr;
      outCol[i3 + 1] = cg;
      outCol[i3 + 2] = cb;
      outAlpha[i] = fAlpha;
    }
  }
}

/**
 * Animates the grand finale rocket streaking from deep sky toward the viewer, exploding into
 * 72 3D firework streamer rays + volumetric embers rushing OUT of the screen past the camera,
 * and finally swirling into the birthday cake.
 */
export function updateAlinaFireworkBuffers(
  data: AlinaFireworkData,
  fwElapsedSec: number,
  textFitScale: number,
  outPos: Float32Array,
  outCol: Float32Array,
  outAlpha: Float32Array
): void {
  const localT = fwElapsedSec - ALINA_FIREWORK_LAUNCH_SEC;
  const rawCombine = Math.min(
    1,
    Math.max(0, (fwElapsedSec - CAKE_COMBINE_START_SEC) / CAKE_COMBINE_DURATION_SEC)
  );
  const combineEase = rawCombine * rawCombine * (3 - 2 * rawCombine);
  const streamerEnd = ALINA_RISER_SPARKS + ALINA_STREAMER_SPARKS;

  for (let i = 0; i < ALINA_TOTAL_PARTICLES; i++) {
    const i3 = i * 3;
    const isRiser = i < ALINA_RISER_SPARKS;
    const isStreamer = i >= ALINA_RISER_SPARKS && i < streamerEnd;

    let fx = 0;
    let fy = -32;
    let fz = ALINA_START_Z;
    let cr = data.sparkColors[i3];
    let cg = data.sparkColors[i3 + 1];
    let cb = data.sparkColors[i3 + 2];
    let fAlpha = 0;

    if (localT >= 0) {
      if (localT < ALINA_FIREWORK_ASCEND_SEC) {
        const prog = localT / ALINA_FIREWORK_ASCEND_SEC;
        const headEase = 1 - Math.pow(1 - prog, 1.55);
        const arcSwing = 0.45;

        const ord = isRiser
          ? i / ALINA_RISER_SPARKS
          : (i - ALINA_RISER_SPARKS) / (ALINA_TOTAL_PARTICLES - ALINA_RISER_SPARKS);
        const tailSpan = isRiser ? 0.68 : 0.42;
        const trailFrac = Math.max(0, prog - (1 - ord) * tailSpan);
        const easedFrac = 1 - Math.pow(1 - trailFrac, 1.55);
        const trailAge = Math.max(0, headEase - easedFrac);

        const flutterAngle = i * 2.39996 + fwElapsedSec * 3.6;
        const flutterRad = (0.025 + trailAge * 0.72) * (0.35 + 0.65 * (((i * 29) % 11) / 11));

        fx = Math.sin(easedFrac * Math.PI) * arcSwing + Math.cos(flutterAngle) * flutterRad;
        fy =
          ALINA_START_Y +
          (ALINA_APEX_Y - ALINA_START_Y) * easedFrac -
          trailAge * trailAge * 1.9 +
          Math.sin(flutterAngle) * flutterRad * 0.5;
        fz =
          ALINA_START_Z +
          (ALINA_WORLD_Z - 3.5 - ALINA_START_Z) * easedFrac +
          Math.sin(flutterAngle * 1.5) * flutterRad * 0.4;

        const cool = Math.min(1, trailAge * 1.8);
        cr = 0.94 * (1 - cool) + data.sparkColors[i3] * cool;
        cg = 0.84 * (1 - cool) + data.sparkColors[i3 + 1] * cool;
        cb = 0.56 * (1 - cool) + data.sparkColors[i3 + 2] * cool;

        const twinkle = 0.58 + 0.42 * Math.sin(fwElapsedSec * 22 + i * 1.3);
        fAlpha = Math.max(0, 1 - trailAge * 1.45) * twinkle * 0.88;
      } else {
        const postT = localT - ALINA_FIREWORK_ASCEND_SEC;
        // Soften foreground firework sparks once drones form the greeting so words read clearly
        const readabilityTrim = postT > 1.2 ? Math.max(0.32, 1 - (postT - 1.2) * 0.35) : 1.0;

        if (isRiser) {
          const tailFade = Math.max(0, 1 - postT / 0.55);
          if (tailFade > 0.01) {
            const ord = i / ALINA_RISER_SPARKS;
            const frac = 0.35 + ord * 0.65;
            fx = Math.sin(frac * Math.PI) * 0.45 + data.burstDirs[i3] * postT * 1.1;
            fy =
              ALINA_START_Y +
              (ALINA_APEX_Y - ALINA_START_Y) * frac -
              postT * 0.5 +
              data.burstDirs[i3 + 1] * postT * 0.75;
            fz = ALINA_START_Z + (ALINA_WORLD_Z - 3.5 - ALINA_START_Z) * frac + postT * 1.4;
            fAlpha = tailFade * 0.58;
          }
        } else if (isStreamer) {
          // 72 continuous 3D firework streamer rays bursting radially in a perimeter halo around the words
          const cycleLen = 4.2;
          const rayIdx = Math.floor((i - ALINA_RISER_SPARKS) / ALINA_STREAMER_SEGS);
          const rayAge = (postT + (rayIdx % 4) * 0.24) % cycleLen;
          const headT = 1 - Math.exp(-rayAge * 0.92);
          const segFrac = data.forwardBias[i]; // 0 = trailing tail, 1 = leading comet head
          const lagOffset = (1 - segFrac) * 0.36;
          const segProg = Math.max(0.02, headT - lagOffset * Math.min(1, rayAge * 1.2));
          const dist = data.burstSpeeds[i] * segProg;
          const gravityDrop = 0.09 * rayAge * rayAge * (0.4 + 0.6 * segFrac);

          // Rays originate outside the central word zone so they frame rather than cross the letters
          const ringScale = 1.25 + 0.55 * textFitScale;
          fx = data.burstDirs[i3] * (2.6 + dist * ringScale);
          fy = ALINA_APEX_Y + data.burstDirs[i3 + 1] * (1.2 + dist * 0.85) - gravityDrop;
          fz = 1.2 + data.burstDirs[i3 + 2] * dist * 1.35;

          const rayFade = Math.max(0, 1 - Math.pow(rayAge / cycleLen, 1.35));
          fAlpha = rayFade * (0.35 + 0.65 * segFrac) * 0.62 * readabilityTrim;
        } else {
          // Volumetric foreground sparks drifting out past the viewport edges toward camera
          const cycleLen = 4.6;
          const showerAge = (postT + (i % 6) * 0.1) % cycleLen;
          const spreadFrac = 1 - Math.exp(-showerAge * 0.88);
          const radialMag = Math.hypot(data.burstDirs[i3], data.burstDirs[i3 + 1]);
          const radialBoost = radialMag < 0.44 ? 1.85 : 1.15;

          const spreadRadius =
            (3.4 + data.burstSpeeds[i] * 0.78) * spreadFrac * textFitScale * radialBoost;
          const gravityDrop = 0.1 * showerAge * showerAge;
          const zComeOut =
            (2.8 + data.burstSpeeds[i] * 1.15 * data.forwardBias[i]) * spreadFrac;

          fx = data.burstDirs[i3] * spreadRadius * 1.48;
          fy = ALINA_APEX_Y + data.burstDirs[i3 + 1] * spreadRadius * 0.92 - gravityDrop;
          fz = 3.2 + zComeOut;

          const inTextZone =
            Math.abs(fx) < 5.4 * textFitScale && Math.abs(fy - ALINA_APEX_Y) < 2.2 * textFitScale;
          const zoneMask = inTextZone ? 0.22 : 1.0;

          const fade = Math.max(0, 1 - Math.pow(showerAge / cycleLen, 1.45));
          const twinkle = 0.64 + 0.36 * Math.sin(fwElapsedSec * 9 + i * 1.2);
          fAlpha = fade * twinkle * 0.58 * readabilityTrim * zoneMask;
        }
      }
    }

    if (combineEase > 0.001 && fAlpha > 0.005) {
      const swirl = Math.sin(combineEase * Math.PI) * 1.3;
      const c = Math.cos(swirl);
      const s = Math.sin(swirl);
      const sx = fx * c - fz * s;
      const sz = fx * s + fz * c;

      outPos[i3] = sx + (data.cakeTargetPos[i3] - sx) * combineEase;
      outPos[i3 + 1] = fy + (data.cakeTargetPos[i3 + 1] - fy) * combineEase;
      outPos[i3 + 2] = sz + (data.cakeTargetPos[i3 + 2] - sz) * combineEase;

      outCol[i3] = cr + (data.cakeTargetCol[i3] - cr) * combineEase;
      outCol[i3 + 1] = cg + (data.cakeTargetCol[i3 + 1] - cg) * combineEase;
      outCol[i3 + 2] = cb + (data.cakeTargetCol[i3 + 2] - cb) * combineEase;
      outAlpha[i] = Math.max(fAlpha * (1 - combineEase * 0.15), combineEase * 0.85);
    } else if (fAlpha <= 0.005) {
      outPos[i3] = 0;
      outPos[i3 + 1] = -36;
      outPos[i3 + 2] = ALINA_START_Z;
      outAlpha[i] = 0;
    } else {
      outPos[i3] = fx;
      outPos[i3 + 1] = fy;
      outPos[i3 + 2] = fz;
      outCol[i3] = cr;
      outCol[i3 + 1] = cg;
      outCol[i3 + 2] = cb;
      outAlpha[i] = fAlpha;
    }
  }
}

