import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createGalaxyFireworkData,
  GALAXY_RISER_SPARKS,
  GALAXY_SHELL_COUNT,
  GALAXY_SPARKS_PER_SHELL,
  GALAXY_TOTAL_PARTICLES,
  updateGalaxyFireworkBuffers,
} from './galaxyFireworks';

test('createGalaxyFireworkData spreads shells across the full horizontal screen', () => {
  const data = createGalaxyFireworkData(1234);
  assert.equal(data.specs.length, GALAXY_SHELL_COUNT);
  assert.equal(data.rayDirs.length, GALAXY_TOTAL_PARTICLES * 3);
  assert.equal(data.sizes.length, GALAXY_TOTAL_PARTICLES);

  const minNorm = Math.min(...data.specs.map((s) => s.xNorm));
  const maxNorm = Math.max(...data.specs.map((s) => s.xNorm));
  assert.ok(minNorm < -0.75, 'Leftmost sky rockets cover left edge');
  assert.ok(maxNorm > 0.75, 'Rightmost sky rockets cover right edge');
});

test('updateGalaxyFireworkBuffers animates upward dotted risers then radial willow bursts', () => {
  const data = createGalaxyFireworkData(5678);
  const pos = new Float32Array(GALAXY_TOTAL_PARTICLES * 3);
  const col = new Float32Array(GALAXY_TOTAL_PARTICLES * 3);
  const alpha = new Float32Array(GALAXY_TOTAL_PARTICLES);

  // Pick shell 0: capture mid-ascent vs post-burst timestamps
  const shell0 = data.specs[0];
  const midAscentSec = shell0.firstLaunchSec + shell0.ascendSec * 0.55;
  updateGalaxyFireworkBuffers(data, midAscentSec, 22, 13, 1, pos, col, alpha);

  // Riser nose bead should be visible & rising above bottom
  const noseAlpha = alpha[GALAXY_RISER_SPARKS - 1];
  const noseY = pos[(GALAXY_RISER_SPARKS - 1) * 3 + 1];
  assert.ok(noseAlpha > 0.2, 'Riser droplet should glow during ascent');
  assert.ok(noseY > -7.5, 'Riser droplet should travel upward from horizon');

  // After burst, chrysanthemum radial rays should expand and become visible
  const afterBurstSec = shell0.firstLaunchSec + shell0.ascendSec + 0.65;
  updateGalaxyFireworkBuffers(data, afterBurstSec, 22, 13, 1, pos, col, alpha);
  const rayBeadIdx = GALAXY_RISER_SPARKS + 25;
  assert.ok(rayBeadIdx < GALAXY_SPARKS_PER_SHELL);
  assert.ok(alpha[rayBeadIdx] > 0.1, 'Radial burst ray bead should illuminate post-explosion');
});
