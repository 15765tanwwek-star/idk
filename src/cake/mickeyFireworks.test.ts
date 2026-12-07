import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createMickeyFireworkData,
  getMickeyFireworkShells,
  MICKEY_EAR_SPARKS,
  MICKEY_HEAD_SPARKS,
  MICKEY_RISER_SPARKS,
  MICKEY_SOLO_LAUNCH_SEC,
  MICKEY_SPARKS_PER_SHELL,
  MICKEY_TOTAL_PARTICLES,
  updateMickeyFireworkBuffers,
} from './mickeyFireworks';
import { GROUP_FINALE_START_SEC } from './introSequence';

test('createMickeyFireworkData builds central head + symmetrical left & right ear rings', () => {
  const data = createMickeyFireworkData(202677);
  assert.equal(data.sizes.length, MICKEY_TOTAL_PARTICLES);

  let leftEarCount = 0;
  let rightEarCount = 0;
  let headCount = 0;

  for (let p = MICKEY_RISER_SPARKS; p < MICKEY_RISER_SPARKS + MICKEY_HEAD_SPARKS + MICKEY_EAR_SPARKS * 2; p++) {
    const x = data.localTargets[p * 3];
    const y = data.localTargets[p * 3 + 1];
    if (data.partKinds[p] === 1) {
      headCount++;
    } else if (data.partKinds[p] === 2) {
      assert.ok(y > 0.25, 'Mickey ears sit above the central head ring');
      if (x < 0) leftEarCount++;
      else rightEarCount++;
    }
  }

  assert.equal(headCount, MICKEY_HEAD_SPARKS);
  assert.equal(leftEarCount, MICKEY_EAR_SPARKS);
  assert.equal(rightEarCount, MICKEY_EAR_SPARKS);
});

test('updateMickeyFireworkBuffers bursts Mickey-shaped fireworks during solo and flanking finale', () => {
  const data = createMickeyFireworkData(202677);
  const shells = getMickeyFireworkShells();
  assert.equal(shells.length, 4);

  const pos = new Float32Array(MICKEY_TOTAL_PARTICLES * 3);
  const col = new Float32Array(MICKEY_TOTAL_PARTICLES * 3);
  const alpha = new Float32Array(MICKEY_TOTAL_PARTICLES);

  // During Mickey solo burst (after 0.98s ascent)
  updateMickeyFireworkBuffers(data, MICKEY_SOLO_LAUNCH_SEC + 1.35, 26, pos, col, alpha);
  let soloActive = 0;
  for (let p = MICKEY_RISER_SPARKS; p < MICKEY_SPARKS_PER_SHELL; p++) {
    if (alpha[p] > 0.25) soloActive++;
  }
  assert.ok(soloActive > 400, 'Hero solo Mickey firework blooms into bright Mickey silhouette');

  // During flanking finale bursts (after 1.4s ascent)
  updateMickeyFireworkBuffers(data, GROUP_FINALE_START_SEC + 3.4, 26, pos, col, alpha);
  let leftSkyActive = 0;
  let rightSkyActive = 0;
  for (let p = 2 * MICKEY_SPARKS_PER_SHELL + MICKEY_RISER_SPARKS; p < 3 * MICKEY_SPARKS_PER_SHELL; p++) {
    if (alpha[p] > 0.2 && pos[p * 3] < -3) leftSkyActive++;
  }
  for (let p = 3 * MICKEY_SPARKS_PER_SHELL + MICKEY_RISER_SPARKS; p < 4 * MICKEY_SPARKS_PER_SHELL; p++) {
    if (alpha[p] > 0.2 && pos[p * 3] > 3) rightSkyActive++;
  }
  assert.ok(leftSkyActive > 300, 'Left Mickey firework glows cleanly to the left');
  assert.ok(rightSkyActive > 300, 'Right Mickey firework glows cleanly to the right');

  // Narrow mobile viewport (7.8 width -> +-3.9 bounds): sparks stay strictly inside screen edges
  updateMickeyFireworkBuffers(data, GROUP_FINALE_START_SEC + 3.4, 7.8, pos, col, alpha);
  let maxAbsX = 0;
  for (let p = 2 * MICKEY_SPARKS_PER_SHELL + MICKEY_RISER_SPARKS; p < 4 * MICKEY_SPARKS_PER_SHELL; p++) {
    if (alpha[p] > 0.2) {
      maxAbsX = Math.max(maxAbsX, Math.abs(pos[p * 3]));
    }
  }
  assert.ok(maxAbsX > 1.5 && maxAbsX <= 3.9, `Mobile Mickey fireworks fit within +-3.9 (got ${maxAbsX})`);
});
