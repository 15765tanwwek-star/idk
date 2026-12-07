import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeExteriorBackgroundMask,
  samplePortraitParticlesFromImageData,
} from './portraitParticles';

test('computeExteriorBackgroundMask removes white border while preserving interior white highlights', () => {
  // 5x5 image: border is white, middle 3x3 ring is dark brown hair, center pixel (2,2) is white smile
  const w = 5;
  const h = 5;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const isBorder = x === 0 || x === w - 1 || y === 0 || y === h - 1;
      const isCenterSmile = x === 2 && y === 2;
      if (isBorder || isCenterSmile) {
        rgba[idx] = 255;
        rgba[idx + 1] = 255;
        rgba[idx + 2] = 255;
      } else {
        rgba[idx] = 60;
        rgba[idx + 1] = 40;
        rgba[idx + 2] = 35;
      }
      rgba[idx + 3] = 255;
    }
  }

  const mask = computeExteriorBackgroundMask(rgba, w, h);
  // Corner border is background (1)
  assert.equal(mask[0], 1);
  // Center white smile surrounded by dark ring is foreground (0)
  assert.equal(mask[2 * w + 2], 0);
  // Hair pixel is foreground (0)
  assert.equal(mask[1 * w + 1], 0);
});

test('samplePortraitParticlesFromImageData lifts dark tones and caps brightness below Bloom threshold', () => {
  const w = 4;
  const h = 4;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const isBorder = x === 0 || x === w - 1 || y === 0 || y === h - 1;
      rgba[idx] = isBorder ? 255 : 50;
      rgba[idx + 1] = isBorder ? 255 : 38;
      rgba[idx + 2] = isBorder ? 255 : 32;
      rgba[idx + 3] = 255;
    }
  }

  const buf = samplePortraitParticlesFromImageData(rgba, w, h, 20, 10, 10, 1.5, -2.0, 99, 1);
  assert.equal(buf.sampledCount, 4); // inner 2x2 foreground pixels
  for (let i = 0; i < buf.sampledCount; i++) {
    const r = buf.colors[i * 3];
    assert.ok(r >= 0.14 && r <= 0.79, `Expected lifted non-blooming channel, got ${r}`);
    assert.equal(buf.actives[i], 1);
  }
});
