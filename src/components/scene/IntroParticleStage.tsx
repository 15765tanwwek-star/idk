import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { createSeededRng, generateCakeSurfacePosition } from '@/src/cake/cakeLogic';
import {
  ALINA_FIREWORK_LAUNCH_SEC,
  CAKE_COMBINE_DURATION_SEC,
  CAKE_COMBINE_START_SEC,
  GROUP_FINALE_START_SEC,
  IntroPhase,
  sampleDiscreteTextParticles,
} from '@/src/cake/introSequence';
import {
  applyCharacterFrameMotion,
  computeCharacterFrameMotion,
  computeSpongeBobGroupFit,
  sampleSpongeBobCharacterParticles,
  SPONGEBOB_CHARACTERS,
} from '@/src/cake/spongebobCharacters';
import { loadPortraitParticleBuffer, USER_PORTRAIT_URL } from '@/src/cake/portraitParticles';
import {
  createGalaxyFireworkData,
  GALAXY_TOTAL_PARTICLES,
  updateGalaxyFireworkBuffers,
} from '@/src/cake/galaxyFireworks';
import {
  ALINA_APEX_Y,
  ALINA_DRONE_COUNT,
  ALINA_DRONE_WORLD_Z,
  ALINA_TOTAL_PARTICLES,
  createAlinaDroneWordData,
  createAlinaFireworkData,
  updateAlinaDroneWordBuffers,
  updateAlinaFireworkBuffers,
} from '@/src/cake/alinaFirework';
import {
  createMickeyFireworkData,
  MICKEY_TOTAL_PARTICLES,
  updateMickeyFireworkBuffers,
} from '@/src/cake/mickeyFireworks';
import { birthdayAudio } from '@/src/cake/audioEngine';

interface IntroParticleStageProps {
  phase: IntroPhase;
  isSoftwareGl: boolean;
}

const TEXT_PARTICLE_COUNT = 7500;
const PORTRAIT_PARTICLE_COUNT = 34000;
const CHARACTER_COUNT = SPONGEBOB_CHARACTERS.length; // 22 waving characters
const TRAIL_SPARKS_PER_CHAR = 140;
const BODY_SPARKS_PER_CHAR = 4600;
const SHOWER_SPARKS_PER_CHAR = 160;
const SPARKS_PER_CHARACTER =
  TRAIL_SPARKS_PER_CHAR + BODY_SPARKS_PER_CHAR + SHOWER_SPARKS_PER_CHAR; // 4,900
const FIREWORK_PARTICLE_COUNT = CHARACTER_COUNT * SPARKS_PER_CHARACTER; // 107,800
const GALAXY_SKY_STAR_COUNT = 850;
const ALINA_DRONE_VIEW_TARGET = new THREE.Vector3();

const textVertexShader = /* glsl */ `
  uniform float uMorph;
  uniform float uMorphDuration;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uVisibility;
  uniform float uZOffset;

  attribute vec3 aFromPos;
  attribute vec3 aToPos;
  attribute float aFromActive;
  attribute float aToActive;
  attribute vec3 aColor;
  attribute float aPhase;
  attribute float aSize;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float t = clamp(uMorph, 0.0, 1.0);
    float ease = t * t * (3.0 - 2.0 * t);
    vec3 basePos = mix(aFromPos, aToPos, ease);

    // Gentle radial expand-and-merge drift whenever the number changes or merges into HAPPY BIRTHDAY
    float burstArc = sin(t * 3.14159265);
    vec3 center = vec3(0.0, 1.6, 0.0);
    vec3 outDir = normalize(basePos - center + vec3(
      sin(aPhase * 43.1) * 0.55,
      cos(aPhase * 31.7) * 0.55,
      sin(aPhase * 19.3) * 0.45
    ));
    float expandDist = burstArc * (1.15 + aPhase * 2.0);
    vec3 pos = basePos + outDir * expandDist;
    pos.z += uZOffset;

    // Gentle living shimmer
    pos.x += sin(uTime * 1.6 + aPhase * 28.0) * (0.015 + burstArc * 0.16);
    pos.y += cos(uTime * 1.5 + aPhase * 21.0) * (0.015 + burstArc * 0.16);
    pos.z += sin(uTime * 1.8 + aPhase * 17.0) * (0.02 + burstArc * 0.45);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float activeBlend = mix(aFromActive, aToActive, smoothstep(0.1, 0.9, ease));
    // During expand-and-merge transition, allow swirling particles to sparkle briefly
    float activeVis = max(activeBlend, burstArc * 0.72 * max(aFromActive, aToActive));

    float twinkle = 0.8 + 0.2 * sin(uTime * 4.8 + aPhase * 24.0);
    vColor = aColor * (1.2 + 0.35 * twinkle);
    vAlpha = uVisibility * activeVis * (0.9 + 0.1 * twinkle);

    // Crisp discrete glowing pinpoint dots with clear dark gaps between neighbors (never clumped)
    float pSize = (aSize * uPixelRatio * (0.95 + 0.18 * twinkle)) * (118.0 / max(-mvPosition.z, 1.5));
    gl_PointSize = clamp(pSize, 2.0, 3.8);
  }
`;

const textFragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5 || vAlpha <= 0.01) discard;

    float core = smoothstep(0.5, 0.08, d);
    float hot = smoothstep(0.28, 0.0, d);
    vec3 col = vColor * 1.25 + vec3(0.32, 0.38, 0.42) * hot;
    gl_FragColor = vec4(col, core * vAlpha);
  }
`;

const introGalaxyVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const introGalaxyFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uMoodDim;
  varying vec2 vUv;

  void main() {
    // Pure calm black night sky
    gl_FragColor = vec4(0.002, 0.002, 0.005, 1.0);
  }
`;

const fireworkVertexShader = /* glsl */ `
  uniform float uPixelRatio;
  uniform float uPointScale;
  uniform float uMaxPointSize;

  attribute float aSize;
  attribute float aAlpha;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = color;
    vAlpha = aAlpha;

    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float pSize = (aSize * uPointScale * uPixelRatio) * (120.0 / max(-mvPosition.z, 1.5));
    gl_PointSize = clamp(pSize, 2.2, uMaxPointSize);
  }
`;

const fireworkFragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5 || vAlpha <= 0.01) discard;

    float core = smoothstep(0.5, 0.08, d);
    float sparkle = smoothstep(0.24, 0.0, d);
    vec3 col = vColor + vec3(0.10, 0.09, 0.08) * sparkle;
    gl_FragColor = vec4(col, core * vAlpha);
  }
`;

const droneWordVertexShader = /* glsl */ `
  uniform float uPixelRatio;
  uniform float uPointScale;
  uniform float uMaxPointSize;

  attribute float aSize;
  attribute float aAlpha;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = color;
    vAlpha = aAlpha;

    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float pSize = (aSize * uPointScale * uPixelRatio) * (115.0 / max(-mvPosition.z, 1.5));
    gl_PointSize = clamp(pSize, 1.5, uMaxPointSize);
  }
`;

const droneWordFragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5 || vAlpha <= 0.01) discard;

    float core = smoothstep(0.49, 0.20, d);
    float hot = smoothstep(0.24, 0.0, d);
    vec3 col = vColor * 1.18 + vec3(0.26, 0.24, 0.21) * hot;
    gl_FragColor = vec4(col, core * vAlpha);
  }
`;

const portraitVertexShader = /* glsl */ `
  uniform float uMorph;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uVisibility;
  uniform float uFitScale;

  attribute vec3 aChaosPos;
  attribute vec3 aTargetPos;
  attribute vec3 aColor;
  attribute float aActive;
  attribute float aPhase;
  attribute float aSize;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float t = clamp(uMorph, 0.0, 1.0);
    float ease = t * t * (3.0 - 2.0 * t);
    vec3 rawPos = mix(aChaosPos, aTargetPos, ease);
    vec3 pos = rawPos;
    pos.xy = (rawPos.xy - vec2(0.0, 2.45)) * uFitScale + vec2(0.0, mix(2.65, 2.45, uFitScale));

    float swirlArc = sin(t * 3.14159265);
    pos.x += sin(uTime * 1.4 + aPhase * 24.0) * (0.014 + swirlArc * 0.35);
    pos.y += cos(uTime * 1.2 + aPhase * 19.0) * (0.014 + swirlArc * 0.35);
    pos.z += sin(uTime * 1.6 + aPhase * 15.0) * (0.02 + swirlArc * 0.65);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float twinkle = 0.94 + 0.06 * sin(uTime * 3.8 + aPhase * 22.0);
    vColor = aColor * twinkle;
    vAlpha = uVisibility * aActive * 0.96 * (0.94 + 0.06 * twinkle);

    float pSize = (aSize * uPixelRatio) * (118.0 / max(-mvPosition.z, 1.5));
    gl_PointSize = clamp(pSize, 2.0, 3.2);
  }
`;

const portraitFragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5 || vAlpha <= 0.01) discard;

    float core = smoothstep(0.5, 0.06, d);
    gl_FragColor = vec4(vColor, core * vAlpha);
  }
`;

export function IntroParticleStage({ phase, isSoftwareGl }: IntroParticleStageProps) {
  const { gl, camera, viewport } = useThree();
  const textMatRef = useRef<THREE.ShaderMaterial>(null);
  const portraitMatRef = useRef<THREE.ShaderMaterial>(null);

  const prevPhaseRef = useRef<IntroPhase>(phase);
  const phaseStartPerfRef = useRef<number>(
    typeof performance !== 'undefined' ? performance.now() : 0
  );
  const morphProgressRef = useRef(1);
  const morphDurationRef = useRef(0.5);
  const fwStartPerfRef = useRef<number | null>(null);
  const firedSoloLaunchRef = useRef<Set<number>>(new Set());
  const firedSoloBurstRef = useRef<Set<number>>(new Set());
  const [fontVersion, setFontVersion] = useState(0);

  const galaxySkyMatRef = useRef<THREE.ShaderMaterial>(null);

  const pixelRatio = isSoftwareGl ? 1 : Math.min(gl.getPixelRatio(), 2);

  useEffect(() => {
    let alive = true;
    if (typeof document !== 'undefined' && document.fonts) {
      Promise.allSettled([
        document.fonts.load('700 180px "Fredoka"'),
        document.fonts.ready,
      ]).then(() => {
        if (alive) setFontVersion((v) => v + 1);
      });
    }
    return () => {
      alive = false;
    };
  }, []);

  const galaxySkyUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMoodDim: { value: 0 },
    }),
    []
  );

  // Glowing, clearly discrete twinkling stars scattered gracefully across the pure black sky
  const galaxyStarfieldGeoData = useMemo(() => {
    const rng = createSeededRng(202699);
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(GALAXY_SKY_STAR_COUNT * 3);
    const col = new Float32Array(GALAXY_SKY_STAR_COUNT * 3);
    const sizes = new Float32Array(GALAXY_SKY_STAR_COUNT);
    const alphas = new Float32Array(GALAXY_SKY_STAR_COUNT);
    const phases = new Float32Array(GALAXY_SKY_STAR_COUNT);
    const baseAlphas = new Float32Array(GALAXY_SKY_STAR_COUNT);
    const c = new THREE.Color();

    for (let i = 0; i < GALAXY_SKY_STAR_COUNT; i++) {
      const i3 = i * 3;
      pos[i3] = (rng() - 0.5) * 56.0;
      pos[i3 + 1] = (rng() - 0.5) * 34.0 + 1.5;
      pos[i3 + 2] = -20.5 - rng() * 4.5;

      const pick = rng();
      if (pick < 0.54) c.set('#ffffff');
      else if (pick < 0.78) c.set('#cfe8ff');
      else if (pick < 0.92) c.set('#fff1c9');
      else c.set('#ffd9eb');

      const brightness = 0.84 + rng() * 0.42;
      col[i3] = c.r * brightness;
      col[i3 + 1] = c.g * brightness;
      col[i3 + 2] = c.b * brightness;
      sizes[i] = 0.34 + rng() * 0.36;
      const ba = 0.72 + rng() * 0.28;
      baseAlphas[i] = ba;
      alphas[i] = ba;
      phases[i] = rng() * Math.PI * 2;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));

    const uniforms = {
      uPixelRatio: { value: pixelRatio },
      uPointScale: { value: 1.12 },
      uMaxPointSize: { value: 4.4 },
    };

    return { geo, uniforms, phases, baseAlphas };
  }, [pixelRatio]);

  // Sample discrete stippled particles (gridStep=5 so every dot is clearly separated inside frame)
  const sampledTargets = useMemo(() => {
    void fontVersion;
    const numFont = '700 350px "Fredoka", "Plus Jakarta Sans", sans-serif';
    const wordFont = '700 108px "Fredoka", "Plus Jakarta Sans", sans-serif';

    const rng = createSeededRng(7001);
    const scatterPos = new Float32Array(TEXT_PARTICLE_COUNT * 3);
    const scatterActive = new Float32Array(TEXT_PARTICLE_COUNT);
    for (let i = 0; i < TEXT_PARTICLE_COUNT; i++) {
      scatterPos[i * 3] = (rng() - 0.5) * 16;
      scatterPos[i * 3 + 1] = (rng() - 0.5) * 9 + 1.5;
      scatterPos[i * 3 + 2] = (rng() - 0.5) * 8;
      scatterActive[i] = 0;
    }

    return {
      GIFT: { positions: scatterPos, active: scatterActive },
      COUNTDOWN_3: sampleDiscreteTextParticles(
        [{ text: '3', font: numFont, yOffsetPx: 0 }],
        TEXT_PARTICLE_COUNT,
        13.0,
        8.0,
        1.6,
        301,
        5
      ),
      COUNTDOWN_2: sampleDiscreteTextParticles(
        [{ text: '2', font: numFont, yOffsetPx: 0 }],
        TEXT_PARTICLE_COUNT,
        13.0,
        8.0,
        1.6,
        302,
        5
      ),
      COUNTDOWN_1: sampleDiscreteTextParticles(
        [{ text: '1', font: numFont, yOffsetPx: 0 }],
        TEXT_PARTICLE_COUNT,
        13.0,
        8.0,
        1.6,
        303,
        5
      ),
      HAPPY_BIRTHDAY: sampleDiscreteTextParticles(
        [
          { text: 'HAPPY', font: wordFont, yOffsetPx: -52 },
          { text: 'BIRTHDAY', font: wordFont, yOffsetPx: 58 },
        ],
        TEXT_PARTICLE_COUNT,
        12.4,
        5.8,
        -1.25,
        304,
        4
      ),
      FIREWORKS: { positions: scatterPos, active: scatterActive },
      CAKE: { positions: scatterPos, active: scatterActive },
    };
  }, [fontVersion]);

  const { textGeo, textUniforms } = useMemo(() => {
    const rng = createSeededRng(8888);
    const geo = new THREE.BufferGeometry();
    const initial = new Float32Array(TEXT_PARTICLE_COUNT * 3);
    for (let i = 0; i < TEXT_PARTICLE_COUNT; i++) {
      initial[i * 3] = (rng() - 0.5) * 20;
      initial[i * 3 + 1] = (rng() - 0.5) * 11 + 1.5;
      initial[i * 3 + 2] = (rng() - 0.5) * 9;
    }

    const positions = new Float32Array(initial);
    const fromPos = new Float32Array(initial);
    const toPos = new Float32Array(initial);
    const fromActive = new Float32Array(TEXT_PARTICLE_COUNT);
    const toActive = new Float32Array(TEXT_PARTICLE_COUNT);
    const colors = new Float32Array(TEXT_PARTICLE_COUNT * 3);
    const phases = new Float32Array(TEXT_PARTICLE_COUNT);
    const sizes = new Float32Array(TEXT_PARTICLE_COUNT);

    const iceCyan = new THREE.Color('#9be8ff');
    const paleMint = new THREE.Color('#c9f8f0');
    const pureWhite = new THREE.Color('#eef9ff');
    const c = new THREE.Color();

    for (let i = 0; i < TEXT_PARTICLE_COUNT; i++) {
      const r = rng();
      if (r < 0.45) c.copy(iceCyan);
      else if (r < 0.8) c.copy(paleMint);
      else c.copy(pureWhite);

      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
      phases[i] = rng();
      // Crisp small dots (~1.8px - 3.3px on screen)
      sizes[i] = 0.34 + rng() * 0.20;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aFromPos', new THREE.BufferAttribute(fromPos, 3));
    geo.setAttribute('aToPos', new THREE.BufferAttribute(toPos, 3));
    geo.setAttribute('aFromActive', new THREE.BufferAttribute(fromActive, 1));
    geo.setAttribute('aToActive', new THREE.BufferAttribute(toActive, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    return {
      textGeo: geo,
      textUniforms: {
        uMorph: { value: 1 },
        uMorphDuration: { value: 0.5 },
        uTime: { value: 0 },
        uPixelRatio: { value: pixelRatio },
        uVisibility: { value: 0 },
        uZOffset: { value: 0 },
      },
    };
  }, [pixelRatio]);

  // Portrait background particle geometry formed behind HAPPY BIRTHDAY
  const { portraitGeo, portraitUniforms } = useMemo(() => {
    const rng = createSeededRng(7331);
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(PORTRAIT_PARTICLE_COUNT * 3);
    const chaosPos = new Float32Array(PORTRAIT_PARTICLE_COUNT * 3);
    const targetPos = new Float32Array(PORTRAIT_PARTICLE_COUNT * 3);
    const colors = new Float32Array(PORTRAIT_PARTICLE_COUNT * 3);
    const actives = new Float32Array(PORTRAIT_PARTICLE_COUNT);
    const phases = new Float32Array(PORTRAIT_PARTICLE_COUNT);
    const sizes = new Float32Array(PORTRAIT_PARTICLE_COUNT);

    for (let i = 0; i < PORTRAIT_PARTICLE_COUNT; i++) {
      const i3 = i * 3;
      const ang = rng() * Math.PI * 2;
      const rad = 4.5 + rng() * 6.5;
      chaosPos[i3] = Math.cos(ang) * rad;
      chaosPos[i3 + 1] = 1.6 + (rng() - 0.5) * 9.5;
      chaosPos[i3 + 2] = -2.2 + (rng() - 0.5) * 4.5;
      targetPos[i3] = chaosPos[i3];
      targetPos[i3 + 1] = chaosPos[i3 + 1];
      targetPos[i3 + 2] = -2.2;
      positions[i3] = targetPos[i3];
      positions[i3 + 1] = targetPos[i3 + 1];
      positions[i3 + 2] = targetPos[i3 + 2];
      colors[i3] = 0.65;
      colors[i3 + 1] = 0.52;
      colors[i3 + 2] = 0.42;
      actives[i] = 0;
      phases[i] = rng();
      sizes[i] = 0.36 + rng() * 0.14;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aChaosPos', new THREE.BufferAttribute(chaosPos, 3));
    geo.setAttribute('aTargetPos', new THREE.BufferAttribute(targetPos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aActive', new THREE.BufferAttribute(actives, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    return {
      portraitGeo: geo,
      portraitUniforms: {
        uMorph: { value: 0 },
        uTime: { value: 0 },
        uPixelRatio: { value: pixelRatio },
        uVisibility: { value: 0 },
        uFitScale: { value: 1 },
      },
    };
  }, [pixelRatio]);

  // Preload uploaded portrait photo into discrete particle buffer on mount
  useEffect(() => {
    let alive = true;
    void loadPortraitParticleBuffer(
      USER_PORTRAIT_URL,
      PORTRAIT_PARTICLE_COUNT,
      12.4,
      12.4,
      2.45,
      -2.3
    ).then((buf) => {
      if (!alive || buf.sampledCount === 0) return;
      const tAttr = portraitGeo.getAttribute('aTargetPos') as THREE.BufferAttribute;
      const cAttr = portraitGeo.getAttribute('aColor') as THREE.BufferAttribute;
      const aAttr = portraitGeo.getAttribute('aActive') as THREE.BufferAttribute;

      (tAttr.array as Float32Array).set(buf.positions);
      (cAttr.array as Float32Array).set(buf.colors);
      (aAttr.array as Float32Array).set(buf.actives);

      tAttr.needsUpdate = true;
      cAttr.needsUpdate = true;
      aAttr.needsUpdate = true;
    });

    return () => {
      alive = false;
    };
  }, [portraitGeo]);

  // 22-second SpongeBob Character Firework Show:
  // Act 1 (0 -> 14.35s): each firework shoots up & forms one SpongeBob character
  // Act 2 (14.4 -> 20.4s): all 9 fireworks launch together and form the full cast side-by-side
  // Act 3 (20.4 -> 22.0s): all particles swirl into the Chocolate Cake form
  const fireworkData = useMemo(() => {
    const rng = createSeededRng(5555);

    const burstDirs = new Float32Array(FIREWORK_PARTICLE_COUNT * 3);
    const burstSpeeds = new Float32Array(FIREWORK_PARTICLE_COUNT);
    const charLocalPos = new Float32Array(FIREWORK_PARTICLE_COUNT * 3);
    const charColors = new Float32Array(FIREWORK_PARTICLE_COUNT * 3);
    const charLimbSides = new Int8Array(FIREWORK_PARTICLE_COUNT);
    const sparkColors = new Float32Array(FIREWORK_PARTICLE_COUNT * 3);
    const baseSizes = new Float32Array(FIREWORK_PARTICLE_COUNT);
    const cakeTargetPos = new Float32Array(FIREWORK_PARTICLE_COUNT * 3);
    const cakeTargetCol = new Float32Array(FIREWORK_PARTICLE_COUNT * 3);

    const cPrimary = new THREE.Color();
    const cSecondary = new THREE.Color();
    const cGoldSpark = new THREE.Color('#ffd97d');
    const cMix = new THREE.Color();
    const cCakeCocoa = new THREE.Color('#8a4b29');
    const cCakeCaramel = new THREE.Color('#f5cf90');
    const cCakeFlame = new THREE.Color('#ff3b30');

    for (let cIdx = 0; cIdx < CHARACTER_COUNT; cIdx++) {
      const spec = SPONGEBOB_CHARACTERS[cIdx];
      const sampled = sampleSpongeBobCharacterParticles(spec, BODY_SPARKS_PER_CHAR, 1100 + cIdx * 71);
      cPrimary.set(spec.primaryColor);
      cSecondary.set(spec.secondaryColor);

      for (let s = 0; s < SPARKS_PER_CHARACTER; s++) {
        const idx = cIdx * SPARKS_PER_CHARACTER + s;
        const i3 = idx * 3;

        // Radial firework burst vector
        const theta = rng() * Math.PI * 2;
        const phi = Math.acos(2 * rng() - 1);
        burstDirs[i3] = Math.sin(phi) * Math.cos(theta);
        burstDirs[i3 + 1] = Math.cos(phi);
        burstDirs[i3 + 2] = Math.sin(phi) * Math.sin(theta) * 0.45;
        burstSpeeds[idx] = 2.0 + rng() * 2.8;

        const colorMix = rng();
        cMix.lerpColors(cPrimary, cSecondary, colorMix);
        if (s >= TRAIL_SPARKS_PER_CHAR + BODY_SPARKS_PER_CHAR && rng() > 0.55) {
          cMix.lerp(cGoldSpark, 0.55);
        }
        sparkColors[i3] = Math.min(1.4, cMix.r * 1.25);
        sparkColors[i3 + 1] = Math.min(1.4, cMix.g * 1.25);
        sparkColors[i3 + 2] = Math.min(1.4, cMix.b * 1.25);

        if (s < TRAIL_SPARKS_PER_CHAR) {
          const bodyRef = (s * 13) % BODY_SPARKS_PER_CHAR;
          charLocalPos[i3] = sampled.positions[bodyRef * 3];
          charLocalPos[i3 + 1] = sampled.positions[bodyRef * 3 + 1];
          charLocalPos[i3 + 2] = sampled.positions[bodyRef * 3 + 2];
          charColors[i3] = sampled.colors[bodyRef * 3];
          charColors[i3 + 1] = sampled.colors[bodyRef * 3 + 1];
          charColors[i3 + 2] = sampled.colors[bodyRef * 3 + 2];
          charLimbSides[idx] = sampled.limbSides[bodyRef];
          baseSizes[idx] = 0.42 + rng() * 0.24;
        } else if (s < TRAIL_SPARKS_PER_CHAR + BODY_SPARKS_PER_CHAR) {
          const bIdx = s - TRAIL_SPARKS_PER_CHAR;
          const b3 = bIdx * 3;
          charLocalPos[i3] = sampled.positions[b3];
          charLocalPos[i3 + 1] = sampled.positions[b3 + 1];
          charLocalPos[i3 + 2] = sampled.positions[b3 + 2];
          charColors[i3] = sampled.colors[b3];
          charColors[i3 + 1] = sampled.colors[b3 + 1];
          charColors[i3 + 2] = sampled.colors[b3 + 2];
          charLimbSides[idx] = sampled.limbSides[bIdx];
          baseSizes[idx] = 0.78 + rng() * 0.24;
        } else {
          // Outer celebratory chrysanthemum & weeping-willow firework shower sparks
          const layer = s % 3;
          burstSpeeds[idx] = layer === 0 ? 2.2 + rng() * 1.4 : 3.4 + rng() * 4.2;
          charLimbSides[idx] = 0;
          baseSizes[idx] = layer === 0 ? 0.44 + rng() * 0.22 : 0.52 + rng() * 0.30;
          if (layer === 1) {
            // Crisp electric cyan / warm rose / bright gold firework accents
            cMix.set(rng() < 0.5 ? '#ffe58f' : rng() < 0.5 ? '#7df9ff' : '#ff85d8');
            sparkColors[i3] = Math.min(1.45, cMix.r * 1.25);
            sparkColors[i3 + 1] = Math.min(1.45, cMix.g * 1.25);
            sparkColors[i3 + 2] = Math.min(1.45, cMix.b * 1.25);
          }
        }
      }
    }

    // Cake convergence destination for final 1.6s
    for (let i = 0; i < FIREWORK_PARTICLE_COUNT; i++) {
      const i3 = i * 3;
      const { pos, isFrostingRim } = generateCakeSurfacePosition(rng);
      cakeTargetPos[i3] = pos.x;
      cakeTargetPos[i3 + 1] = pos.y + 0.72;
      cakeTargetPos[i3 + 2] = pos.z;

      if (i % 45 === 0) {
        cMix.copy(cCakeFlame);
        cakeTargetPos[i3 + 1] += 0.9;
      } else if (isFrostingRim || rng() > 0.55) {
        cMix.copy(cCakeCaramel);
      } else {
        cMix.copy(cCakeCocoa);
      }
      cakeTargetCol[i3] = cMix.r * 1.25;
      cakeTargetCol[i3 + 1] = cMix.g * 1.25;
      cakeTargetCol[i3 + 2] = cMix.b * 1.25;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(FIREWORK_PARTICLE_COUNT * 3), 3)
    );
    geo.setAttribute(
      'color',
      new THREE.BufferAttribute(new Float32Array(FIREWORK_PARTICLE_COUNT * 3), 3)
    );
    geo.setAttribute('aSize', new THREE.BufferAttribute(baseSizes, 1));
    geo.setAttribute(
      'aAlpha',
      new THREE.BufferAttribute(new Float32Array(FIREWORK_PARTICLE_COUNT), 1)
    );

    const uniforms = {
      uPixelRatio: { value: pixelRatio },
      uPointScale: { value: 1.0 },
      uMaxPointSize: { value: 5.2 },
    };

    return {
      burstDirs,
      burstSpeeds,
      charLocalPos,
      charColors,
      charLimbSides,
      sparkColors,
      cakeTargetPos,
      cakeTargetCol,
      geo,
      uniforms,
    };
  }, [pixelRatio]);

  // Wide-screen Galaxy Firework Chorus (24 rockets shooting upward in dotted trails + radial willow galaxies)
  const galaxyGeoData = useMemo(() => {
    const field = createGalaxyFireworkData(8088);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(GALAXY_TOTAL_PARTICLES * 3), 3)
    );
    geo.setAttribute(
      'color',
      new THREE.BufferAttribute(new Float32Array(GALAXY_TOTAL_PARTICLES * 3), 3)
    );
    geo.setAttribute('aSize', new THREE.BufferAttribute(field.sizes, 1));
    geo.setAttribute(
      'aAlpha',
      new THREE.BufferAttribute(new Float32Array(GALAXY_TOTAL_PARTICLES), 1)
    );

    const uniforms = {
      uPixelRatio: { value: pixelRatio },
      uPointScale: { value: 0.92 },
      uMaxPointSize: { value: 5.2 },
    };

    return { field, geo, uniforms };
  }, [pixelRatio]);

  // Big Hero Finale Firework ("Happy Birthday Alina") shooting out toward screen in 3D cinematic depth
  const alinaGeoData = useMemo(() => {
    void fontVersion;
    const data = createAlinaFireworkData(202611);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(ALINA_TOTAL_PARTICLES * 3), 3)
    );
    geo.setAttribute(
      'color',
      new THREE.BufferAttribute(new Float32Array(ALINA_TOTAL_PARTICLES * 3), 3)
    );
    geo.setAttribute('aSize', new THREE.BufferAttribute(data.sizes, 1));
    geo.setAttribute(
      'aAlpha',
      new THREE.BufferAttribute(new Float32Array(ALINA_TOTAL_PARTICLES), 1)
    );

    const uniforms = {
      uPixelRatio: { value: pixelRatio },
      uPointScale: { value: 1.25 },
      uMaxPointSize: { value: 16.0 },
    };

    return { data, geo, uniforms };
  }, [pixelRatio, fontVersion]);

  // Borderless aerial drone swarm flying in from around the sky to slowly form "Happy Birthday Alina"
  const alinaDroneGeoData = useMemo(() => {
    void fontVersion;
    const data = createAlinaDroneWordData(202633);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(ALINA_DRONE_COUNT * 3), 3)
    );
    geo.setAttribute(
      'color',
      new THREE.BufferAttribute(new Float32Array(ALINA_DRONE_COUNT * 3), 3)
    );
    geo.setAttribute('aSize', new THREE.BufferAttribute(data.sizes, 1));
    geo.setAttribute(
      'aAlpha',
      new THREE.BufferAttribute(new Float32Array(ALINA_DRONE_COUNT), 1)
    );

    const uniforms = {
      uPixelRatio: { value: pixelRatio },
      uPointScale: { value: 1.05 },
      uMaxPointSize: { value: 2.75 },
    };

    return { data, geo, uniforms };
  }, [pixelRatio, fontVersion]);

  // Mickey-shaped 3-circle firework bursts for Mickey's solo spotlight & flanking finale celebrations
  const mickeyGeoData = useMemo(() => {
    const data = createMickeyFireworkData(202677);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(MICKEY_TOTAL_PARTICLES * 3), 3)
    );
    geo.setAttribute(
      'color',
      new THREE.BufferAttribute(new Float32Array(MICKEY_TOTAL_PARTICLES * 3), 3)
    );
    geo.setAttribute('aSize', new THREE.BufferAttribute(data.sizes, 1));
    geo.setAttribute(
      'aAlpha',
      new THREE.BufferAttribute(new Float32Array(MICKEY_TOTAL_PARTICLES), 1)
    );

    const uniforms = {
      uPixelRatio: { value: pixelRatio },
      uPointScale: { value: 1.05 },
      uMaxPointSize: { value: 6.2 },
    };

    return { data, geo, uniforms };
  }, [pixelRatio]);

  useEffect(() => {
    return () => {
      galaxyStarfieldGeoData.geo.dispose();
      textGeo.dispose();
      portraitGeo.dispose();
      fireworkData.geo.dispose();
      galaxyGeoData.geo.dispose();
      alinaGeoData.geo.dispose();
      alinaDroneGeoData.geo.dispose();
      mickeyGeoData.geo.dispose();
    };
  }, [
    galaxyStarfieldGeoData,
    textGeo,
    portraitGeo,
    fireworkData,
    galaxyGeoData,
    alinaGeoData,
    alinaDroneGeoData,
    mickeyGeoData,
  ]);

  useEffect(() => {
    const fromAttr = textGeo.getAttribute('aFromPos') as THREE.BufferAttribute;
    const toAttr = textGeo.getAttribute('aToPos') as THREE.BufferAttribute;
    const fromActiveAttr = textGeo.getAttribute('aFromActive') as THREE.BufferAttribute;
    const toActiveAttr = textGeo.getAttribute('aToActive') as THREE.BufferAttribute;

    const fromArr = fromAttr.array as Float32Array;
    const toArr = toAttr.array as Float32Array;
    const fromActArr = fromActiveAttr.array as Float32Array;
    const toActArr = toActiveAttr.array as Float32Array;

    const nextTarget = sampledTargets[phase];

    if (prevPhaseRef.current !== phase) {
      const currentT = Math.min(1, Math.max(0, morphProgressRef.current));
      const ease = currentT * currentT * (3 - 2 * currentT);

      for (let i = 0; i < fromArr.length; i++) {
        fromArr[i] = fromArr[i] + (toArr[i] - fromArr[i]) * ease;
      }
      for (let i = 0; i < fromActArr.length; i++) {
        fromActArr[i] = fromActArr[i] + (toActArr[i] - fromActArr[i]) * ease;
      }

      toArr.set(nextTarget.positions);
      toActArr.set(nextTarget.active);

      fromAttr.needsUpdate = true;
      toAttr.needsUpdate = true;
      fromActiveAttr.needsUpdate = true;
      toActiveAttr.needsUpdate = true;

      morphProgressRef.current = 0;
      morphDurationRef.current =
        phase === 'HAPPY_BIRTHDAY' ? 0.88 : phase === 'COUNTDOWN_3' ? 0.92 : 0.76;
      phaseStartPerfRef.current = performance.now();
      prevPhaseRef.current = phase;
    } else {
      toArr.set(nextTarget.positions);
      toActArr.set(nextTarget.active);
      toAttr.needsUpdate = true;
      toActiveAttr.needsUpdate = true;
    }
  }, [phase, sampledTargets, textGeo]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const isTextPhase =
      phase === 'COUNTDOWN_3' ||
      phase === 'COUNTDOWN_2' ||
      phase === 'COUNTDOWN_1' ||
      phase === 'HAPPY_BIRTHDAY';

    if (galaxySkyMatRef.current) {
      galaxySkyMatRef.current.uniforms.uTime.value = t;
      galaxySkyMatRef.current.uniforms.uMoodDim.value = THREE.MathUtils.damp(
        galaxySkyMatRef.current.uniforms.uMoodDim.value,
        phase === 'FIREWORKS' ? 0.38 : 0.0,
        4,
        delta
      );
    }

    // Gentle living twinkle on the discrete glowing stars
    const starAlphaAttr = galaxyStarfieldGeoData.geo.getAttribute('aAlpha') as THREE.BufferAttribute;
    const starAlphaArr = starAlphaAttr.array as Float32Array;
    for (let i = 0; i < GALAXY_SKY_STAR_COUNT; i++) {
      const tw = 0.68 + 0.32 * Math.sin(t * 2.1 + galaxyStarfieldGeoData.phases[i]);
      starAlphaArr[i] = galaxyStarfieldGeoData.baseAlphas[i] * tw;
    }
    starAlphaAttr.needsUpdate = true;

    if (textMatRef.current) {
      const phaseElapsedSec = Math.max(0, (performance.now() - phaseStartPerfRef.current) / 1000);
      morphProgressRef.current = Math.min(1, phaseElapsedSec / morphDurationRef.current);
      textMatRef.current.uniforms.uMorph.value = morphProgressRef.current;
      textMatRef.current.uniforms.uTime.value = t;
      textMatRef.current.uniforms.uZOffset.value = phase === 'HAPPY_BIRTHDAY' ? 0.7 : 0.0;
      const targetVis = isTextPhase ? 1 : 0;
      const visDamp = phase === 'COUNTDOWN_3' ? 5.8 : 10;
      textMatRef.current.uniforms.uVisibility.value = THREE.MathUtils.damp(
        textMatRef.current.uniforms.uVisibility.value,
        targetVis,
        visDamp,
        delta
      );
    }

    if (portraitMatRef.current) {
      const isHb = phase === 'HAPPY_BIRTHDAY';
      const vpPortrait = viewport.getCurrentViewport(camera, new THREE.Vector3(0, 2.45, -2.3));
      const portraitFit = Math.min(1.0, (vpPortrait.width * 0.90) / 12.4);
      portraitMatRef.current.uniforms.uTime.value = t;
      portraitMatRef.current.uniforms.uFitScale.value = portraitFit;
      portraitMatRef.current.uniforms.uMorph.value = isHb
        ? Math.min(1, morphProgressRef.current * 1.15)
        : 0;
      portraitMatRef.current.uniforms.uVisibility.value = THREE.MathUtils.damp(
        portraitMatRef.current.uniforms.uVisibility.value,
        isHb ? 1 : 0,
        10,
        delta
      );
    }

    if (phase !== 'FIREWORKS') {
      fwStartPerfRef.current = null;
      firedSoloLaunchRef.current.clear();
      firedSoloBurstRef.current.clear();
    } else {
      if (fwStartPerfRef.current === null) {
        fwStartPerfRef.current = performance.now();
        firedSoloLaunchRef.current.clear();
        firedSoloBurstRef.current.clear();
      }
      const posAttr = fireworkData.geo.getAttribute('position') as THREE.BufferAttribute;
      const colAttr = fireworkData.geo.getAttribute('color') as THREE.BufferAttribute;
      const alphaAttr = fireworkData.geo.getAttribute('aAlpha') as THREE.BufferAttribute;
      const posArr = posAttr.array as Float32Array;
      const colArr = colAttr.array as Float32Array;
      const alphaArr = alphaAttr.array as Float32Array;
      const fwElapsedSec = Math.max(0, (performance.now() - fwStartPerfRef.current) / 1000);
      const isFinale = fwElapsedSec >= GROUP_FINALE_START_SEC - 0.05;

      // Final 1.6s: all 14 characters + "Happy Birthday Alina" swirl together into the Chocolate Cake
      const rawCombine = Math.min(
        1,
        Math.max(0, (fwElapsedSec - CAKE_COMBINE_START_SEC) / CAKE_COMBINE_DURATION_SEC)
      );
      const combineEase = rawCombine * rawCombine * (3 - 2 * rawCombine);

      const vp = viewport.getCurrentViewport(camera, new THREE.Vector3(0, 1.0, 0));
      const { fitScale, xShift } = computeSpongeBobGroupFit(vp.width, vp.height);
      const soloFit = Math.min(1, (vp.width * 0.84) / 7.2);
      const alinaFitScale = Math.min(1, vp.width / 11.4);

      // Quiet background galaxy bursts once the "Happy Birthday Alina" finale drones fly in so text reads cleanly
      const gPosAttr = galaxyGeoData.geo.getAttribute('position') as THREE.BufferAttribute;
      const gColAttr = galaxyGeoData.geo.getAttribute('color') as THREE.BufferAttribute;
      const gAlphaAttr = galaxyGeoData.geo.getAttribute('aAlpha') as THREE.BufferAttribute;
      const galaxyVisibility =
        (1 - combineEase) * (fwElapsedSec >= ALINA_FIREWORK_LAUNCH_SEC - 0.2 ? 0.12 : 0.85);
      updateGalaxyFireworkBuffers(
        galaxyGeoData.field,
        fwElapsedSec,
        vp.width,
        vp.height,
        galaxyVisibility,
        gPosAttr.array as Float32Array,
        gColAttr.array as Float32Array,
        gAlphaAttr.array as Float32Array
      );
      gPosAttr.needsUpdate = true;
      gColAttr.needsUpdate = true;
      gAlphaAttr.needsUpdate = true;

      // Animate 3D volumetric out-of-screen firework sparks
      const aPosAttr = alinaGeoData.geo.getAttribute('position') as THREE.BufferAttribute;
      const aColAttr = alinaGeoData.geo.getAttribute('color') as THREE.BufferAttribute;
      const aAlphaAttr = alinaGeoData.geo.getAttribute('aAlpha') as THREE.BufferAttribute;
      updateAlinaFireworkBuffers(
        alinaGeoData.data,
        fwElapsedSec,
        alinaFitScale,
        aPosAttr.array as Float32Array,
        aColAttr.array as Float32Array,
        aAlphaAttr.array as Float32Array
      );
      aPosAttr.needsUpdate = true;
      aColAttr.needsUpdate = true;
      aAlphaAttr.needsUpdate = true;

      // Animate thousands of borderless glowing drones flying in slowly to form "Happy Birthday Alina"
      ALINA_DRONE_VIEW_TARGET.set(0, ALINA_APEX_Y, ALINA_DRONE_WORLD_Z);
      const vpAtDrones = viewport.getCurrentViewport(camera, ALINA_DRONE_VIEW_TARGET);
      const droneWordFit = Math.min(1.0, (vpAtDrones.width * 0.90) / 11.4);
      alinaDroneGeoData.uniforms.uPointScale.value = Math.max(0.92, droneWordFit * 1.05);
      alinaDroneGeoData.uniforms.uMaxPointSize.value = droneWordFit < 0.72 ? 2.4 : 2.85;

      const dwPosAttr = alinaDroneGeoData.geo.getAttribute('position') as THREE.BufferAttribute;
      const dwColAttr = alinaDroneGeoData.geo.getAttribute('color') as THREE.BufferAttribute;
      const dwAlphaAttr = alinaDroneGeoData.geo.getAttribute('aAlpha') as THREE.BufferAttribute;
      updateAlinaDroneWordBuffers(
        alinaDroneGeoData.data,
        fwElapsedSec,
        droneWordFit,
        dwPosAttr.array as Float32Array,
        dwColAttr.array as Float32Array,
        dwAlphaAttr.array as Float32Array
      );
      dwPosAttr.needsUpdate = true;
      dwColAttr.needsUpdate = true;
      dwAlphaAttr.needsUpdate = true;

      // Animate Mickey Mouse 3-circle shaped fireworks
      const mPosAttr = mickeyGeoData.geo.getAttribute('position') as THREE.BufferAttribute;
      const mColAttr = mickeyGeoData.geo.getAttribute('color') as THREE.BufferAttribute;
      const mAlphaAttr = mickeyGeoData.geo.getAttribute('aAlpha') as THREE.BufferAttribute;
      updateMickeyFireworkBuffers(
        mickeyGeoData.data,
        fwElapsedSec,
        vp.width,
        mPosAttr.array as Float32Array,
        mColAttr.array as Float32Array,
        mAlphaAttr.array as Float32Array
      );
      mPosAttr.needsUpdate = true;
      mColAttr.needsUpdate = true;
      mAlphaAttr.needsUpdate = true;

      // Keep SpongeBob & all 22 character dots solid and completely gap-free on mobile and desktop
      fireworkData.uniforms.uPointScale.value = isFinale
        ? THREE.MathUtils.lerp(Math.max(0.6, 0.94 * fitScale), 0.9, combineEase)
        : Math.max(0.96, soloFit * 1.24);
      fireworkData.uniforms.uMaxPointSize.value = isFinale ? 5.2 : 9.5;

      const {
        burstDirs,
        burstSpeeds,
        charLocalPos,
        charColors,
        charLimbSides,
        sparkColors,
        cakeTargetPos,
        cakeTargetCol,
      } = fireworkData;

      for (let cIdx = 0; cIdx < CHARACTER_COUNT; cIdx++) {
        const spec = SPONGEBOB_CHARACTERS[cIdx];

        const launchSec = isFinale ? GROUP_FINALE_START_SEC + cIdx * 0.055 : spec.soloLaunchSec;
        const ascendSec = isFinale ? 1.55 : 0.98;
        const rawCenter = isFinale ? spec.groupCenter : spec.soloCenter;
        const centerX = isFinale
          ? (rawCenter.x + xShift) * fitScale
          : rawCenter.x * soloFit;
        const centerY = isFinale
          ? 0.55 + (rawCenter.y - 0.55) * fitScale
          : rawCenter.y;
        const centerZ = rawCenter.z;
        const charScale = isFinale
          ? spec.groupScale * fitScale
          : spec.soloScale * soloFit;
        const startX = isFinale ? centerX * 0.92 : centerX * 0.5;
        const localT = fwElapsedSec - launchSec;
        if (!isFinale) {
          if (localT >= 0 && !firedSoloLaunchRef.current.has(cIdx)) {
            firedSoloLaunchRef.current.add(cIdx);
            if (localT < ascendSec + 0.12) {
              birthdayAudio.triggerSoloFireworkShoot(cIdx);
            }
          }
          if (localT >= ascendSec && !firedSoloBurstRef.current.has(cIdx)) {
            firedSoloBurstRef.current.add(cIdx);
            if (localT < ascendSec + 0.85) {
              birthdayAudio.triggerSoloFireworkBurst(cIdx);
            }
          }
        }
        const frameMotion = computeCharacterFrameMotion(spec.id, cIdx, fwElapsedSec);

        for (let s = 0; s < SPARKS_PER_CHARACTER; s++) {
          const idx = cIdx * SPARKS_PER_CHARACTER + s;
          const i3 = idx * 3;
          const isTrail = s < TRAIL_SPARKS_PER_CHAR;
          const isShower = s >= TRAIL_SPARKS_PER_CHAR + BODY_SPARKS_PER_CHAR;

          let fx = centerX;
          let fy = centerY;
          let fz = centerZ;
          let cr = sparkColors[i3];
          let cg = sparkColors[i3 + 1];
          let cb = sparkColors[i3 + 2];
          let fAlpha = 0;

          if (localT >= 0) {
            if (localT < ascendSec) {
              // Graceful curved firework beam made of discrete, glittering star-sparks (no solid dot clump)
              const prog = localT / ascendSec;
              const stemEase = 1 - Math.pow(1 - prog, 1.55);
              const curveSwing = (cIdx % 2 === 0 ? 1 : -1) * 0.72;
              const headX =
                THREE.MathUtils.lerp(startX, centerX, stemEase) + Math.sin(stemEase * Math.PI) * curveSwing;
              const headY = THREE.MathUtils.lerp(-7.5, centerY, stemEase);

              if (isTrail || isShower) {
                const trailOrder = isTrail
                  ? s / TRAIL_SPARKS_PER_CHAR
                  : (s - TRAIL_SPARKS_PER_CHAR - BODY_SPARKS_PER_CHAR) / SHOWER_SPARKS_PER_CHAR;
                const trailFrac = Math.max(0, prog - (1 - trailOrder) * 0.72);
                const easedTrailFrac = 1 - Math.pow(1 - trailFrac, 1.55);
                const trailAge = Math.max(0, stemEase - easedTrailFrac);
                const arcX = Math.sin(easedTrailFrac * Math.PI) * curveSwing;
                // Discrete golden-angle spiral plume widening gently along the tail
                const flutterAngle = idx * 2.39996 + fwElapsedSec * 3.0;
                const flutterRad = (0.014 + trailAge * 0.62) * (0.35 + 0.65 * (((idx * 37) % 13) / 13));

                fx =
                  THREE.MathUtils.lerp(startX, centerX, easedTrailFrac) +
                  arcX +
                  Math.cos(flutterAngle) * flutterRad;
                fy =
                  THREE.MathUtils.lerp(-7.5, centerY, easedTrailFrac) -
                  trailAge * trailAge * 2.1 +
                  Math.sin(flutterAngle) * flutterRad * 0.55;
                fz = centerZ + Math.sin(flutterAngle * 1.7) * flutterRad * 0.45;

                // Bright white-gold nose cooling into vivid rainbow/character sparks down the plume
                const coolT = Math.min(1, trailAge * 1.9);
                cr = THREE.MathUtils.lerp(1.45, sparkColors[i3], coolT);
                cg = THREE.MathUtils.lerp(1.22, sparkColors[i3 + 1], coolT);
                cb = THREE.MathUtils.lerp(0.68, sparkColors[i3 + 2], coolT);

                const twinkle = 0.54 + 0.46 * Math.sin(fwElapsedSec * 24 + idx * 1.7);
                fAlpha = Math.max(0, 1 - trailAge * 1.45) * twinkle * 0.98;
              } else if (s % 110 === 0) {
                // Softly clustered glowing ember halo integrated right inside the comet head
                const lag = ((idx % 5) + 1) * 0.04;
                fx = headX + burstDirs[i3] * 0.045;
                fy = headY - lag + burstDirs[i3 + 1] * 0.035;
                fz = centerZ + burstDirs[i3 + 2] * 0.035;
                cr = 1.42;
                cg = 1.24;
                cb = 0.78;
                fAlpha = 0.78;
              }
            } else {
              const postBurstT = localT - ascendSec;
              // Allow each solo character firework to bloom slowly and linger calmly before fading
              const soloFadeOut = isFinale
                ? 1.0
                : Math.max(0, 1 - Math.max(0, postBurstT - 1.35) / 0.45);

              if (soloFadeOut > 0.01) {
                if (isShower) {
                  // Celebratory firework sparks burst slowly BEHIND the characters so silhouettes remain crisp and intact
                  const cycleLen = isFinale ? 3.8 : 3.4;
                  const showerAge = (postBurstT + (s % 4) * 0.09) % cycleLen;
                  const spreadFrac = 1 - Math.exp(-showerAge * 0.95);
                  const spreadRadius =
                    burstSpeeds[idx] * spreadFrac * (isFinale ? 1.15 * fitScale : 1.25 * soloFit);
                  const gravityDrop = 0.14 * showerAge * showerAge;

                  fx = centerX + burstDirs[i3] * spreadRadius;
                  fy = centerY + burstDirs[i3 + 1] * spreadRadius - gravityDrop;
                  fz = isFinale
                    ? centerZ - 2.4 - Math.abs(burstDirs[i3 + 2]) * spreadRadius
                    : centerZ - 0.85 - Math.abs(burstDirs[i3 + 2]) * spreadRadius;

                  const emberFade = Math.max(0, 1 - Math.pow(showerAge / cycleLen, 1.55));
                  const twinkle = 0.68 + 0.32 * Math.sin(fwElapsedSec * 9 + idx * 1.3);
                  const alinaBackdropCalm = fwElapsedSec >= ALINA_FIREWORK_LAUNCH_SEC && fy > 2.2 ? 0.28 : 1.0;
                  fAlpha = emberFade * soloFadeOut * twinkle * (isFinale ? 0.50 : 0.78) * alinaBackdropCalm;
                } else {
                  // Slow, graceful outward starburst before smoothly settling into waving characters
                  const burstExpand = Math.min(1, postBurstT / (isFinale ? 0.9 : 0.72));
                  const stagger = ((idx * 17) % 10) * 0.022;
                  const snapRaw = isFinale
                    ? Math.min(1, Math.max(0, (postBurstT - 0.55 - stagger) / 1.05))
                    : Math.min(1, Math.max(0, (postBurstT - 0.16 - stagger * 0.4) / 0.45));
                  const snapEase = snapRaw * snapRaw * (3 - 2 * snapRaw);

                  const burstDist =
                    burstSpeeds[idx] *
                    (1 - Math.exp(-burstExpand * 1.85)) *
                    0.95 *
                    (isFinale ? fitScale : soloFit);
                  const bx = centerX + burstDirs[i3] * burstDist;
                  const by = centerY + burstDirs[i3 + 1] * burstDist;
                  const bz = centerZ + burstDirs[i3 + 2] * burstDist;

                  const anim = applyCharacterFrameMotion(
                    charLocalPos[i3],
                    charLocalPos[i3 + 1],
                    charLimbSides[idx],
                    frameMotion
                  );
                  const shimmerX = Math.sin(fwElapsedSec * 3.2 + idx * 0.17) * 0.008;
                  const shimmerY = Math.cos(fwElapsedSec * 2.8 + idx * 0.23) * 0.008;
                  const tx = centerX + anim.x * charScale + shimmerX;
                  const ty = centerY + anim.y * charScale + shimmerY;
                  const tz = centerZ + charLocalPos[i3 + 2] * 0.5;

                  fx = THREE.MathUtils.lerp(bx, tx, snapEase);
                  fy = THREE.MathUtils.lerp(by, ty, snapEase);
                  fz = THREE.MathUtils.lerp(bz, tz, snapEase);

                  cr = THREE.MathUtils.lerp(sparkColors[i3], charColors[i3], snapEase);
                  cg = THREE.MathUtils.lerp(sparkColors[i3 + 1], charColors[i3 + 1], snapEase);
                  cb = THREE.MathUtils.lerp(sparkColors[i3 + 2], charColors[i3 + 2], snapEase);

                  const sparkle = 0.94 + 0.06 * Math.sin(fwElapsedSec * 10 + idx * 0.5);
                  const trailFade = isTrail ? Math.max(0, 1 - snapEase * 1.2) * 0.72 : 0.99;
                  fAlpha = trailFade * soloFadeOut * sparkle;
                }
              }
            }
          }

          if (combineEase > 0.001) {
            const swirl = Math.sin(combineEase * Math.PI) * 1.4;
            const c = Math.cos(swirl);
            const sn = Math.sin(swirl);
            const sx = fx * c - fz * sn;
            const sz = fx * sn + fz * c;

            posArr[i3] = THREE.MathUtils.lerp(sx, cakeTargetPos[i3], combineEase);
            posArr[i3 + 1] = THREE.MathUtils.lerp(fy, cakeTargetPos[i3 + 1], combineEase);
            posArr[i3 + 2] = THREE.MathUtils.lerp(sz, cakeTargetPos[i3 + 2], combineEase);

            colArr[i3] = THREE.MathUtils.lerp(cr, cakeTargetCol[i3], combineEase);
            colArr[i3 + 1] = THREE.MathUtils.lerp(cg, cakeTargetCol[i3 + 1], combineEase);
            colArr[i3 + 2] = THREE.MathUtils.lerp(cb, cakeTargetCol[i3 + 2], combineEase);
            alphaArr[idx] = Math.max(fAlpha, combineEase * 0.92);
          } else if (fAlpha <= 0.005) {
            posArr[i3 + 1] = -30;
            alphaArr[idx] = 0;
          } else {
            posArr[i3] = fx;
            posArr[i3 + 1] = fy;
            posArr[i3 + 2] = fz;
            colArr[i3] = cr;
            colArr[i3 + 1] = cg;
            colArr[i3 + 2] = cb;
            alphaArr[idx] = fAlpha;
          }
        }
      }

      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;
      alphaAttr.needsUpdate = true;
    }
  });

  if (phase === 'CAKE') return null;

  return (
    <group>
      {/* Procedural Cosmic Milky Way Galaxy Nebula Backdrop */}
      <mesh position={[0, 1.5, -26]} frustumCulled={false}>
        <planeGeometry args={[128, 86]} />
        <shaderMaterial
          ref={galaxySkyMatRef}
          uniforms={galaxySkyUniforms}
          vertexShader={introGalaxyVertexShader}
          fragmentShader={introGalaxyFragmentShader}
          depthWrite={false}
          fog={false}
        />
      </mesh>

      {/* Delicate Scattered Starry Night Points on Pure Black Sky */}
      <points geometry={galaxyStarfieldGeoData.geo} frustumCulled={false}>
        <shaderMaterial
          uniforms={galaxyStarfieldGeoData.uniforms}
          vertexShader={fireworkVertexShader}
          fragmentShader={fireworkFragmentShader}
          vertexColors
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
          fog={false}
        />
      </points>

      {/* Background Portrait Formed From Tiny Discrete Particles Behind HAPPY BIRTHDAY */}
      <points geometry={portraitGeo} frustumCulled={false}>
        <shaderMaterial
          ref={portraitMatRef}
          uniforms={portraitUniforms}
          vertexShader={portraitVertexShader}
          fragmentShader={portraitFragmentShader}
          transparent
          depthWrite={false}
          blending={THREE.NormalBlending}
          toneMapped={false}
        />
      </points>

      {/* Discrete Stippled Countdown Numbers (3 -> 2 -> 1) & Merged HAPPY BIRTHDAY */}
      <points geometry={textGeo} frustumCulled={false}>
        <shaderMaterial
          ref={textMatRef}
          uniforms={textUniforms}
          vertexShader={textVertexShader}
          fragmentShader={textFragmentShader}
          transparent
          depthWrite={false}
          blending={THREE.NormalBlending}
        />
      </points>

      {/* Wide-screen Galaxy Firework Chorus: multi-rocket vertical dotted beams + radial willow galaxies */}
      {phase === 'FIREWORKS' && (
        <points geometry={galaxyGeoData.geo} frustumCulled={false}>
          <shaderMaterial
            uniforms={galaxyGeoData.uniforms}
            vertexShader={fireworkVertexShader}
            fragmentShader={fireworkFragmentShader}
            vertexColors
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </points>
      )}

      {/* 26.6-Second SpongeBob Character Firework Show */}
      {phase === 'FIREWORKS' && (
        <points geometry={fireworkData.geo} frustumCulled={false}>
          <shaderMaterial
            uniforms={fireworkData.uniforms}
            vertexShader={fireworkVertexShader}
            fragmentShader={fireworkFragmentShader}
            vertexColors
            transparent
            depthWrite={false}
            blending={THREE.NormalBlending}
            toneMapped={false}
          />
        </points>
      )}

      {/* 3D Cinematic Finale Firework Bursting Out of Screen + Borderless Flying Drones Forming "Happy Birthday Alina" */}
      {phase === 'FIREWORKS' && (
        <>
          <points geometry={alinaGeoData.geo} frustumCulled={false}>
            <shaderMaterial
              uniforms={alinaGeoData.uniforms}
              vertexShader={fireworkVertexShader}
              fragmentShader={fireworkFragmentShader}
              vertexColors
              transparent
              depthWrite={false}
              blending={THREE.NormalBlending}
              toneMapped={false}
            />
          </points>
          <points geometry={alinaDroneGeoData.geo} frustumCulled={false}>
            <shaderMaterial
              uniforms={alinaDroneGeoData.uniforms}
              vertexShader={droneWordVertexShader}
              fragmentShader={droneWordFragmentShader}
              vertexColors
              transparent
              depthWrite={false}
              blending={THREE.NormalBlending}
              toneMapped={false}
            />
          </points>
          <points geometry={mickeyGeoData.geo} frustumCulled={false}>
            <shaderMaterial
              uniforms={mickeyGeoData.uniforms}
              vertexShader={fireworkVertexShader}
              fragmentShader={fireworkFragmentShader}
              vertexColors
              transparent
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              toneMapped={false}
            />
          </points>
        </>
      )}
    </group>
  );
}
