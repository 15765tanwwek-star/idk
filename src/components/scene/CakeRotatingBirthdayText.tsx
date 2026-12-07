import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CAKE_TIERS, createSeededRng, stepWeightedProgress } from '@/src/cake/cakeLogic';
import {
  computeRotatingBirthdayWordState,
  sampleDiscreteTextParticles,
} from '@/src/cake/introSequence';

interface CakeRotatingBirthdayTextProps {
  targetProgress: number;
  isSoftwareGl: boolean;
}

const CAKE_WORD_PARTICLE_COUNT = 5000;

const cakeWordVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uChaos;

  attribute vec3 aTargetPos;
  attribute vec3 aChaosPos;
  attribute vec3 aColor;
  attribute float aPhase;
  attribute float aSize;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float cEase = clamp(uChaos, 0.0, 1.0);
    vec3 pos = mix(aTargetPos, aChaosPos, cEase * 0.65);

    // Subtle diamond sparkle float
    pos.x += sin(uTime * 1.9 + aPhase * 23.0) * (0.008 + cEase * 0.18);
    pos.y += cos(uTime * 1.7 + aPhase * 19.0) * (0.008 + cEase * 0.18);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float twinkle = 0.88 + 0.12 * sin(uTime * 4.5 + aPhase * 26.0);
    vColor = aColor * (0.98 + 0.12 * twinkle);
    vAlpha = 0.96 + 0.04 * twinkle;

    // Crisp tiny discrete starry particles clearly separated inside each letter
    float pSize = (aSize * uPixelRatio * (0.96 + 0.08 * twinkle)) * (104.0 / max(-mvPosition.z, 1.5));
    gl_PointSize = clamp(pSize, 1.65, 2.75);
  }
`;

const cakeWordFragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.48 || vAlpha <= 0.01) discard;

    float core = smoothstep(0.48, 0.22, d);
    float hot = smoothstep(0.24, 0.0, d);
    vec3 col = vColor + vec3(0.18, 0.15, 0.12) * hot;
    gl_FragColor = vec4(col, core * vAlpha);
  }
`;

/**
 * 3D volumetric stippled-particle "HAPPY BIRTHDAY" crowning the top of the cake,
 * formed of many tiny discrete shimmering particles orbiting 360 degrees in 3D space.
 */
export function CakeRotatingBirthdayText({
  targetProgress,
  isSoftwareGl,
}: CakeRotatingBirthdayTextProps) {
  const { gl } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const chaosRef = useRef(targetProgress);
  const [fontVersion, setFontVersion] = useState(0);

  const pixelRatio = isSoftwareGl ? 1 : Math.min(gl.getPixelRatio(), 2);
  const baseY = CAKE_TIERS[3].topY + 2.55;

  useEffect(() => {
    let alive = true;
    if (typeof document !== 'undefined' && document.fonts) {
      Promise.allSettled([
        document.fonts.load('700 124px "Fredoka"'),
        document.fonts.ready,
      ]).then(() => {
        if (alive) setFontVersion((v) => v + 1);
      });
    }
    return () => {
      alive = false;
    };
  }, []);

  const { geometry, uniforms } = useMemo(() => {
    void fontVersion;
    const rng = createSeededRng(202607);
    const wordFont = '700 124px "Fredoka", "Plus Jakarta Sans", sans-serif';

    const sampled = sampleDiscreteTextParticles(
      [
        { text: 'HAPPY', font: wordFont, yOffsetPx: -58 },
        { text: 'BIRTHDAY', font: wordFont, yOffsetPx: 62 },
      ],
      CAKE_WORD_PARTICLE_COUNT,
      7.6,
      2.75,
      0,
      909,
      5
    );

    const activeIndices: number[] = [];
    for (let i = 0; i < CAKE_WORD_PARTICLE_COUNT; i++) {
      if (sampled.active[i] > 0.5) activeIndices.push(i);
    }

    const totalPts = Math.max(1, activeIndices.length);
    const positions = new Float32Array(totalPts * 3);
    const targetPos = new Float32Array(totalPts * 3);
    const chaosPos = new Float32Array(totalPts * 3);
    const colors = new Float32Array(totalPts * 3);
    const phases = new Float32Array(totalPts);
    const sizes = new Float32Array(totalPts);

    const warmPearl = new THREE.Color('#fff9eb');
    const champagneGold = new THREE.Color('#ffe08c');
    const roseBlush = new THREE.Color('#ffc6d9');
    const iceDiamond = new THREE.Color('#c7eeff');
    const c = new THREE.Color();

    for (let k = 0; k < totalPts; k++) {
      const srcIdx = activeIndices[k] ?? 0;
      const k3 = k * 3;
      const s3 = srcIdx * 3;

      const x = sampled.positions[s3] ?? 0;
      const y = sampled.positions[s3 + 1] ?? 0;
      // Sculptural 3D slab depth so 360-degree Y rotation stays readable and dimensional at every angle
      const z = (rng() - 0.5) * 0.34;

      positions[k3] = x;
      positions[k3 + 1] = y;
      positions[k3 + 2] = z;

      targetPos[k3] = x;
      targetPos[k3 + 1] = y;
      targetPos[k3 + 2] = z;

      const expAng = rng() * Math.PI * 2;
      const expRad = 3.2 + rng() * 3.8;
      chaosPos[k3] = x * 1.45 + Math.cos(expAng) * expRad;
      chaosPos[k3 + 1] = y * 1.3 + (rng() - 0.5) * 2.8;
      chaosPos[k3 + 2] = z + Math.sin(expAng) * expRad;

      const pick = rng();
      if (pick < 0.42) c.copy(warmPearl);
      else if (pick < 0.68) c.copy(champagneGold);
      else if (pick < 0.84) c.copy(roseBlush);
      else c.copy(iceDiamond);

      colors[k3] = c.r;
      colors[k3 + 1] = c.g;
      colors[k3 + 2] = c.b;
      phases[k] = rng();
      sizes[k] = 0.28 + rng() * 0.14;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aTargetPos', new THREE.BufferAttribute(targetPos, 3));
    geo.setAttribute('aChaosPos', new THREE.BufferAttribute(chaosPos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    return {
      geometry: geo,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: pixelRatio },
        uChaos: { value: 0 },
      },
    };
  }, [fontVersion, pixelRatio]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    chaosRef.current = stepWeightedProgress(chaosRef.current, targetProgress, 'light', delta);

    const rotState = computeRotatingBirthdayWordState(t, 0.12);
    if (groupRef.current) {
      const a = rotState.rotationY;
      // Full 360-degree 3D orbital revolution around the cake crown with bounded 3D yaw/pitch tilt
      // so "HAPPY BIRTHDAY" moves continuously in 3D without ever turning edge-on or backwards.
      groupRef.current.position.x = Math.sin(a) * 1.35;
      groupRef.current.position.z = Math.cos(a) * 1.15;
      groupRef.current.position.y = baseY + rotState.bobOffsetY + (1 - Math.cos(a)) * 0.22;
      groupRef.current.rotation.y = Math.sin(a) * 0.48;
      groupRef.current.rotation.x = Math.cos(a) * 0.1;
      groupRef.current.rotation.z = Math.sin(a * 2) * 0.04;
    }

    if (matRef.current) {
      matRef.current.uniforms.uTime.value = t;
      matRef.current.uniforms.uChaos.value = chaosRef.current;
    }
  });

  return (
    <group ref={groupRef} position={[0, baseY, 1.15]}>
      <points geometry={geometry} frustumCulled={false}>
        <shaderMaterial
          ref={matRef}
          uniforms={uniforms}
          vertexShader={cakeWordVertexShader}
          fragmentShader={cakeWordFragmentShader}
          transparent
          depthWrite={false}
          blending={THREE.NormalBlending}
          toneMapped={false}
        />
      </points>
    </group>
  );
}
