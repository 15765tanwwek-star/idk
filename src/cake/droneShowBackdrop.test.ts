import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createDroneShowBackdropData,
  DRONE_COLS,
  DRONE_SHOW_STAR_COUNT,
  updateDroneShowBackdropBuffers,
} from './droneShowBackdrop';

test('createDroneShowBackdropData creates evenly spaced discrete drone star lattice', () => {
  const ds = createDroneShowBackdropData(202688);
  assert.equal(ds.basePositions.length, DRONE_SHOW_STAR_COUNT * 3);

  // Adjacent columns in row 0 maintain clean discrete horizontal spacing
  const dx = ds.basePositions[3] - ds.basePositions[0];
  assert.ok(dx > 0.8 && dx < 1.8, `Expected crisp discrete drone spacing, got dx=${dx}`);

  // Neighboring rows maintain clean discrete vertical spacing
  const dy = ds.basePositions[DRONE_COLS * 3 + 1] - ds.basePositions[1];
  assert.ok(dy > 0.8 && dy < 2.2, `Expected crisp row spacing, got dy=${dy}`);
});

test('updateDroneShowBackdropBuffers animates synchronized aerial hover and LED shimmer waves', () => {
  const ds = createDroneShowBackdropData(202688);
  const posA = new Float32Array(DRONE_SHOW_STAR_COUNT * 3);
  const colA = new Float32Array(DRONE_SHOW_STAR_COUNT * 3);
  const alphaA = new Float32Array(DRONE_SHOW_STAR_COUNT);

  const posB = new Float32Array(DRONE_SHOW_STAR_COUNT * 3);
  const colB = new Float32Array(DRONE_SHOW_STAR_COUNT * 3);
  const alphaB = new Float32Array(DRONE_SHOW_STAR_COUNT);

  updateDroneShowBackdropBuffers(ds, 0.5, posA, colA, alphaA);
  updateDroneShowBackdropBuffers(ds, 1.8, posB, colB, alphaB);

  assert.notEqual(posA[1], posB[1]);
  assert.notEqual(alphaA[5], alphaB[5]);
  assert.ok(alphaA.every((a) => a >= 0.45 && a <= 1.05));
});
