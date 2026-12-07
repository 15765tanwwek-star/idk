import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createCakeSparklerDataset,
  SPARKLER_EMITTER_COUNT,
  SPARKLER_TOTAL_PARTICLES,
  SPARKLER_TRAIL_DOTS,
  updateCakeSparklerBuffers,
} from './sparklerEffects';

test('createCakeSparklerDataset places 16 emitters around cake tier rims and builds spark trails', () => {
  const ds = createCakeSparklerDataset(8842);
  assert.equal(ds.emitters.length, SPARKLER_EMITTER_COUNT);
  assert.equal(ds.baseSizes.length, SPARKLER_TOTAL_PARTICLES);

  for (const em of ds.emitters) {
    assert.ok(Math.hypot(em.originX, em.originZ) > 1.2, 'Emitter sits on cake tier outer edge');
  }
});

test('updateCakeSparklerBuffers emits golden arcing trails only when music playback is active', () => {
  const ds = createCakeSparklerDataset(8842);
  const pos = new Float32Array(SPARKLER_TOTAL_PARTICLES * 3);
  const col = new Float32Array(SPARKLER_TOTAL_PARTICLES * 3);
  const alpha = new Float32Array(SPARKLER_TOTAL_PARTICLES);

  updateCakeSparklerBuffers(ds, 0.3, 0, pos, col, alpha);
  assert.equal(alpha[0], 0, 'Sparklers stay hidden when music is paused or muted');

  updateCakeSparklerBuffers(ds, 0.35, 1, pos, col, alpha);
  const activeHeadAlpha = alpha[0];
  const activeTailAlpha = alpha[SPARKLER_TRAIL_DOTS - 1];
  assert.ok(activeHeadAlpha > 0.1, 'Leading sparkler dot glows brightly during music playback');
  assert.ok(activeHeadAlpha >= activeTailAlpha, 'Sparkler trail tapers from head to tail');
});
