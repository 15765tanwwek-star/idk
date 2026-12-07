import { createSeededRng } from './cakeLogic';

export const USER_PORTRAIT_URL = '/assets/aistudio/image_c2e898db.png';

export interface PortraitParticleBuffer {
  positions: Float32Array;
  colors: Float32Array;
  actives: Float32Array;
  sampledCount: number;
}

/**
 * Flood-fills from all 4 image edges through near-white or transparent pixels
 * so only the exterior studio background is masked out while interior highlights
 * (teeth, eye whites, soft skin highlights) are preserved intact.
 */
export function computeExteriorBackgroundMask(
  rgba: Uint8ClampedArray,
  width: number,
  height: number
): Uint8Array {
  const total = width * height;
  const isBg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const isStudioWhite = (pixelIndex: number): boolean => {
    const i4 = pixelIndex * 4;
    const a = rgba[i4 + 3];
    if (a < 80) return true;
    const r = rgba[i4];
    const g = rgba[i4 + 1];
    const b = rgba[i4 + 2];
    return r >= 244 && g >= 244 && b >= 244;
  };

  const tryPush = (idx: number) => {
    if (isBg[idx]) return;
    if (isStudioWhite(idx)) {
      isBg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < width; x++) {
    tryPush(x);
    tryPush((height - 1) * width + x);
  }
  for (let y = 1; y < height - 1; y++) {
    tryPush(y * width);
    tryPush(y * width + (width - 1));
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % width;
    const y = (idx - x) / width;

    if (x > 0) tryPush(idx - 1);
    if (x < width - 1) tryPush(idx + 1);
    if (y > 0) tryPush(idx - width);
    if (y < height - 1) tryPush(idx + width);
  }

  return isBg;
}

/**
 * Samples an RGBA portrait buffer into `particleCount` discrete, well-spaced particles
 * with gentle shadow gamma lift so dark hair remains clearly visible against dark skies
 * while bright highlights stay safely below the Bloom threshold (< 0.80).
 */
export function samplePortraitParticlesFromImageData(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  particleCount: number,
  worldWidth: number,
  worldHeight: number,
  centerY = 1.7,
  zDepth = -2.2,
  seed = 4242,
  gridStep = 2
): PortraitParticleBuffer {
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);
  const actives = new Float32Array(particleCount);
  const rng = createSeededRng(seed);

  if (width <= 0 || height <= 0 || rgba.length < width * height * 4) {
    return { positions, colors, actives, sampledCount: 0 };
  }

  const bgMask = computeExteriorBackgroundMask(rgba, width, height);
  const hits: Array<{ x: number; y: number; r: number; g: number; b: number }> = [];

  for (let py = 0; py < height; py += gridStep) {
    for (let px = 0; px < width; px += gridStep) {
      const pIdx = py * width + px;
      if (bgMask[pIdx]) continue;

      const i4 = pIdx * 4;
      const a = rgba[i4 + 3];
      if (a < 100) continue;

      const rawR = rgba[i4] / 255;
      const rawG = rgba[i4 + 1] / 255;
      const rawB = rgba[i4 + 2] / 255;

      // Preserve facial contrast & skin saturation while keeping dark hair visible on black sky:
      // boost saturation gently, keep dark hair around ~0.16-0.25 and bright skin/smile ~0.68-0.79.
      const lum = 0.299 * rawR + 0.587 * rawG + 0.114 * rawB;
      const curvedLum = Math.pow(Math.max(0.01, lum), 0.78);
      const targetLum = Math.min(0.79, Math.max(0.14, curvedLum * 0.82));
      const lumScale = lum > 0.005 ? targetLum / lum : 1;
      const satBoost = 1.18;

      const r = Math.min(0.79, Math.max(0.06, targetLum + (rawR * lumScale - targetLum) * satBoost));
      const g = Math.min(0.79, Math.max(0.05, targetLum + (rawG * lumScale - targetLum) * satBoost));
      const b = Math.min(0.79, Math.max(0.05, targetLum + (rawB * lumScale - targetLum) * satBoost));

      hits.push({
        x: (px / width - 0.5) * worldWidth,
        y: (0.5 - py / height) * worldHeight + centerY,
        r,
        g,
        b,
      });
    }
  }

  if (hits.length === 0) {
    return { positions, colors, actives, sampledCount: 0 };
  }

  // Deterministic Fisher-Yates shuffle for even dot distribution without grid lines
  for (let i = hits.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = hits[i];
    hits[i] = hits[j];
    hits[j] = tmp;
  }

  const countToFill = Math.min(particleCount, hits.length);
  for (let i = 0; i < particleCount; i++) {
    const pick = hits[i % hits.length];
    const i3 = i * 3;
    positions[i3] = pick.x + (rng() - 0.5) * 0.022;
    positions[i3 + 1] = pick.y + (rng() - 0.5) * 0.022;
    positions[i3 + 2] = zDepth + (rng() - 0.5) * 0.10;
    colors[i3] = pick.r;
    colors[i3 + 1] = pick.g;
    colors[i3 + 2] = pick.b;
    actives[i] = i < countToFill ? 1 : 0;
  }

  return { positions, colors, actives, sampledCount: countToFill };
}

/**
 * Loads an image URL in the browser and extracts discrete portrait particles.
 */
export function loadPortraitParticleBuffer(
  imageUrl: string,
  particleCount: number,
  worldWidth: number,
  worldHeight: number,
  centerY = 1.7,
  zDepth = -2.2
): Promise<PortraitParticleBuffer> {
  return new Promise((resolve) => {
    if (typeof document === 'undefined' || typeof Image === 'undefined') {
      resolve({
        positions: new Float32Array(particleCount * 3),
        colors: new Float32Array(particleCount * 3),
        actives: new Float32Array(particleCount),
        sampledCount: 0,
      });
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const sampleSize = 210;
      const canvas = document.createElement('canvas');
      canvas.width = sampleSize;
      canvas.height = sampleSize;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({
          positions: new Float32Array(particleCount * 3),
          colors: new Float32Array(particleCount * 3),
          actives: new Float32Array(particleCount),
          sampledCount: 0,
        });
        return;
      }

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, sampleSize, sampleSize);

      // Fit portrait cleanly with cover/contain preserving full head & shoulders
      const scale = Math.min(sampleSize / img.width, sampleSize / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      const dx = (sampleSize - dw) * 0.5;
      const dy = (sampleSize - dh) * 0.5;
      ctx.drawImage(img, dx, dy, dw, dh);

      const data = ctx.getImageData(0, 0, sampleSize, sampleSize).data;
      resolve(
        samplePortraitParticlesFromImageData(
          data,
          sampleSize,
          sampleSize,
          particleCount,
          worldWidth,
          worldHeight,
          centerY,
          zDepth,
          4242,
          1
        )
      );
    };
    img.onerror = () => {
      resolve({
        positions: new Float32Array(particleCount * 3),
        colors: new Float32Array(particleCount * 3),
        actives: new Float32Array(particleCount),
        sampledCount: 0,
      });
    };
    img.src = imageUrl;
  });
}
