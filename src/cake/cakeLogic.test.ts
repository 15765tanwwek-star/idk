import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAKE_TIERS,
  createSeededRng,
  evaluateHandGestureState,
  generateCakeSurfacePosition,
  generateChaosSpherePosition,
  generateOrnamentDatasets,
  generatePolaroidMemories,
  mapHandToCameraOffsets,
  stepWeightedProgress,
} from './cakeLogic';

test('evaluateHandGestureState applies hysteresis cleanly for open and closed hands', () => {
  // Open palm unleashes CHAOS
  assert.equal(evaluateHandGestureState(0.75, 'FORMED'), 'CHAOS');
  assert.equal(evaluateHandGestureState(0.62, 'FORMED'), 'CHAOS');

  // Neutral deadband preserves current state
  assert.equal(evaluateHandGestureState(0.5, 'FORMED'), 'FORMED');
  assert.equal(evaluateHandGestureState(0.5, 'CHAOS'), 'CHAOS');

  // Closed fist forms back into Birthday Cake
  assert.equal(evaluateHandGestureState(0.25, 'CHAOS'), 'FORMED');
  assert.equal(evaluateHandGestureState(0.36, 'CHAOS'), 'FORMED');
});

test('generateChaosSpherePosition places coordinates inside spherical shell bounds', () => {
  const rng = createSeededRng(42);
  for (let i = 0; i < 100; i++) {
    const pos = generateChaosSpherePosition(rng, 6.0, 14.0, 1.2);
    const dy = (pos.y - 1.2) / 0.82;
    const dist = Math.sqrt(pos.x * pos.x + dy * dy + pos.z * pos.z);
    assert.ok(dist >= 5.99 && dist <= 14.01, `Expected distance in [6, 14], got ${dist}`);
  }
});

test('generateCakeSurfacePosition places particles on valid cake tier silhouettes', () => {
  const rng = createSeededRng(101);
  for (let i = 0; i < 120; i++) {
    const { pos, tierIndex } = generateCakeSurfacePosition(rng);
    const tier = CAKE_TIERS[tierIndex];
    const radial = Math.sqrt(pos.x * pos.x + pos.z * pos.z);
    assert.ok(radial <= tier.radius + 0.25, `Radial ${radial} exceeded tier ${tierIndex}`);
    assert.ok(
      pos.y >= tier.baseY - 0.15 && pos.y <= tier.topY + 0.15,
      `Height ${pos.y} out of bounds for tier ${tierIndex}`
    );
  }
});

test('generateOrnamentDatasets assigns distinct physics weights across gifts, orbs, and lights', () => {
  const { gifts, orbs, lights } = generateOrnamentDatasets(2026);
  assert.ok(gifts.length >= 60);
  assert.ok(orbs.length >= 300);
  assert.ok(lights.length >= 300);
  assert.ok(gifts.every((g) => g.weight === 'heavy'));
  assert.ok(orbs.every((o) => o.weight === 'light'));
  assert.ok(lights.every((l) => l.weight === 'ultralight'));
});

test('stepWeightedProgress moves faster for ultralight than light than heavy weights', () => {
  const dt = 0.016;
  const heavyNext = stepWeightedProgress(0, 1, 'heavy', dt);
  const lightNext = stepWeightedProgress(0, 1, 'light', dt);
  const ultraNext = stepWeightedProgress(0, 1, 'ultralight', dt);

  assert.ok(heavyNext > 0 && heavyNext < lightNext);
  assert.ok(lightNext < ultraNext && ultraNext < 1);
});

test('mapHandToCameraOffsets clamps input and maps center hand to zero offset', () => {
  const center = mapHandToCameraOffsets(0.5, 0.5);
  assert.equal(center.azimuthOffset, 0);
  assert.equal(center.polarOffset, 0);

  const clampedHigh = mapHandToCameraOffsets(2.0, -1.0);
  const edge = mapHandToCameraOffsets(1.0, 0.0);
  assert.deepEqual(clampedHigh, edge);
});

test('generatePolaroidMemories builds 8 unique dual-position Polaroid entries sharing the same celebration artwork', () => {
  const memories = generatePolaroidMemories(777);
  assert.equal(memories.length, 8);
  const ids = new Set(memories.map((m) => m.id));
  assert.equal(ids.size, 8);
  assert.ok(memories.every((m) => m.theme === 'cake' && m.title === 'Happy Birthday'));
});
