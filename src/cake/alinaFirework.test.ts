import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALINA_APEX_Y,
  ALINA_DRONE_COUNT,
  ALINA_DRONE_START_SEC,
  ALINA_DRONE_WORLD_Z,
  ALINA_RISER_SPARKS,
  ALINA_TOTAL_PARTICLES,
  computeAlinaBannerState,
  createAlinaDroneWordData,
  createAlinaFireworkData,
  updateAlinaDroneWordBuffers,
  updateAlinaFireworkBuffers,
} from './alinaFirework';
import {
  ALINA_FIREWORK_BURST_SEC,
  ALINA_FIREWORK_LAUNCH_SEC,
  CAKE_COMBINE_START_SEC,
} from './introSequence';

test('createAlinaFireworkData and updateAlinaFireworkBuffers animate launch -> framing burst -> cake', () => {
  const ds = createAlinaFireworkData(202611);
  assert.equal(ds.sizes.length, ALINA_TOTAL_PARTICLES);

  const pos = new Float32Array(ALINA_TOTAL_PARTICLES * 3);
  const col = new Float32Array(ALINA_TOTAL_PARTICLES * 3);
  const alpha = new Float32Array(ALINA_TOTAL_PARTICLES);

  // 1. Before launch (while SpongeBob cast gathers): completely hidden
  updateAlinaFireworkBuffers(ds, ALINA_FIREWORK_LAUNCH_SEC - 0.2, 1.0, pos, col, alpha);
  assert.equal(alpha[0], 0);
  assert.equal(alpha[ALINA_RISER_SPARKS], 0);

  // 2. Ascending comet rocket shoots up from bottom
  updateAlinaFireworkBuffers(ds, ALINA_FIREWORK_LAUNCH_SEC + 0.45, 1.0, pos, col, alpha);
  let activeRisers = 0;
  for (let i = 0; i < ALINA_RISER_SPARKS; i++) {
    if (alpha[i] > 0.1) activeRisers++;
  }
  assert.ok(activeRisers > 40, 'Hero rocket emits glowing ascending riser sparks');

  // 3. After burst: sparks surge forward in +Z out of screen while staying below Bloom blowout
  updateAlinaFireworkBuffers(ds, ALINA_FIREWORK_BURST_SEC + 1.2, 1.0, pos, col, alpha);
  let activeShower = 0;
  let foregroundSparks = 0;
  let maxRgb = 0;
  for (let i = ALINA_RISER_SPARKS; i < ALINA_TOTAL_PARTICLES; i++) {
    if (alpha[i] > 0.2) activeShower++;
    if (alpha[i] > 0.1 && pos[i * 3 + 2] > 7.0) foregroundSparks++;
    maxRgb = Math.max(maxRgb, col[i * 3], col[i * 3 + 1], col[i * 3 + 2]);
  }
  assert.ok(activeShower > 100, 'Framing firework sparks glow around the banner');
  assert.ok(foregroundSparks > 100, '3D volumetric sparks rush forward out of screen toward viewer');
  assert.ok(maxRgb < 0.9, 'Spark colors avoid harsh Bloom blowout');

  // 4. Final cake merge pulls particles toward the cake silhouette
  const sampleY = pos[ALINA_RISER_SPARKS * 3 + 1];
  updateAlinaFireworkBuffers(ds, CAKE_COMBINE_START_SEC + 1.5, 1.0, pos, col, alpha);
  assert.notEqual(pos[ALINA_RISER_SPARKS * 3 + 1], sampleY);
});

test('createAlinaDroneWordData and updateAlinaDroneWordBuffers fly drones smoothly into borderless words', () => {
  const dw = createAlinaDroneWordData(202633);
  assert.equal(dw.droneCount, ALINA_DRONE_COUNT);

  const pos = new Float32Array(ALINA_DRONE_COUNT * 3);
  const col = new Float32Array(ALINA_DRONE_COUNT * 3);
  const alpha = new Float32Array(ALINA_DRONE_COUNT);

  // 1. Before drone swarm start: hidden
  updateAlinaDroneWordBuffers(dw, ALINA_DRONE_START_SEC - 0.1, 1.0, pos, col, alpha);
  assert.equal(alpha[0], 0);
  assert.equal(alpha[ALINA_DRONE_COUNT - 1], 0);

  // 2. Mid-flight (~1.8s in): many drones visibly streaming across sky between start and target
  updateAlinaDroneWordBuffers(dw, ALINA_DRONE_START_SEC + 1.8, 1.0, pos, col, alpha);
  let activeMid = 0;
  let maxFlySpreadX = 0;
  for (let i = 0; i < ALINA_DRONE_COUNT; i++) {
    if (alpha[i] > 0.3) activeMid++;
    maxFlySpreadX = Math.max(maxFlySpreadX, Math.abs(pos[i * 3]));
  }
  assert.ok(activeMid > ALINA_DRONE_COUNT * 0.65, 'Swarm of drones flies in visibly');
  assert.ok(maxFlySpreadX > 6.0, 'Flying drones arrive from wide across the night sky');

  // 3. Settled in word formation (~42.0s): drones hover cleanly near target word coordinates
  updateAlinaDroneWordBuffers(dw, 42.0, 0.8, pos, col, alpha);
  let avgDistErr = 0;
  for (let i = 0; i < ALINA_DRONE_COUNT; i++) {
    const i3 = i * 3;
    const tx = dw.targetLocalPos[i3] * 0.8;
    const ty = ALINA_APEX_Y + dw.targetLocalPos[i3 + 1] * 0.8;
    const tz = ALINA_DRONE_WORLD_Z + dw.targetLocalPos[i3 + 2];
    avgDistErr += Math.hypot(pos[i3] - tx, pos[i3 + 1] - ty, pos[i3 + 2] - tz);
    assert.ok(alpha[i] > 0.7, 'Formed drones glow clearly');
  }
  avgDistErr /= ALINA_DRONE_COUNT;
  assert.ok(avgDistErr < 0.08, `Drones dock accurately into word formation (err=${avgDistErr})`);

  // 4. Final cake merge moves drones down onto the cake silhouette
  updateAlinaDroneWordBuffers(dw, CAKE_COMBINE_START_SEC + 1.9, 0.8, pos, col, alpha);
  const cakeErr = Math.hypot(
    pos[0] - dw.cakeTargetPos[0],
    pos[1] - dw.cakeTargetPos[1],
    pos[2] - dw.cakeTargetPos[2]
  );
  assert.ok(cakeErr < 0.5, 'Drones converge smoothly into the final birthday cake');
});

test('computeAlinaBannerState flies forward out of screen in 3D then fades before cake', () => {
  const before = computeAlinaBannerState(ALINA_FIREWORK_BURST_SEC - 0.1);
  assert.equal(before.visible, false);
  assert.equal(before.opacity, 0);

  const midFly = computeAlinaBannerState(ALINA_FIREWORK_BURST_SEC + 0.12);
  assert.equal(midFly.visible, true);
  assert.ok(midFly.shockwaveOpacity > 0.3, 'Detonation emits radial shockwave halo');

  const settled = computeAlinaBannerState(ALINA_FIREWORK_BURST_SEC + 1.2);
  assert.equal(settled.visible, true);
  assert.equal(settled.opacity, 1);
  assert.equal(settled.scale, 1);
  assert.ok(settled.zPos > midFly.zPos && settled.zPos > 4.5, 'Banner surges forward in +Z');

  const faded = computeAlinaBannerState(CAKE_COMBINE_START_SEC + 0.9);
  assert.equal(faded.visible, false);
});
