import { useMemo, useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  createSeededRng,
  generateCakeSurfacePosition,
  generateChaosSpherePosition,
  stepWeightedProgress,
} from '@/src/cake/cakeLogic';

interface CakeParticlesProps {
  targetProgress: number; // 0 = FORMED, 1 = CHAOS
  isSoftwareGl: boolean;
}

const PARTICLE_COUNT = 15000;

const vertexShader = /* glsl */ `
  uniform float uProgress;
  uniform float uTime;
  uniform float uPixelRatio;

  attribute vec3 aChaosPos;
  attribute vec3 aTargetPos;
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aPhase;

  varying vec3 vColor;
  varying float vTwinkle;
  varying float vProgress;

  void main() {
    float p = clamp(uProgress, 0.0, 1.0);
    // Smooth S-curve easing on GPU for organic lift
    float easeP = p * p * (3.0 - 2.0 * p);

    vec3 pos = mix(aTargetPos, aChaosPos, easeP);

    // Mid-flight golden vortex swirl during CHAOS <-> FORMED morph
    float flightArc = sin(easeP * 3.14159265);
    float swirlAngle = flightArc * (1.25 + aPhase * 0.45) + easeP * sin(uTime * 0.35 + aPhase) * 0.35;
    float s = sin(swirlAngle);
    float c = cos(swirlAngle);
    vec2 rotatedXZ = vec2(pos.x * c - pos.z * s, pos.x * s + pos.z * c);
    pos.x = rotatedXZ.x;
    pos.z = rotatedXZ.y;
    pos.y += flightArc * sin(aPhase * 6.2831) * 1.4;

    // Gentle idle breathing
    pos.y += sin(uTime * 1.4 + aPhase * 6.2831) * (0.025 + easeP * 0.22);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float twinkle = 0.72 + 0.28 * sin(uTime * 3.2 + aPhase * 12.566);
    vTwinkle = twinkle;
    vColor = aColor;
    vProgress = easeP;

    float sizeAtten = (aSize * uPixelRatio * (0.85 + 0.35 * twinkle)) * (140.0 / max(-mvPosition.z, 1.5));
    gl_PointSize = clamp(sizeAtten, 1.5, 26.0);
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vTwinkle;
  varying float vProgress;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float dist = length(uv);
    if (dist > 0.5) discard;

    // Soft radial luxury sparkle core
    float core = smoothstep(0.5, 0.04, dist);
    float hotCenter = smoothstep(0.22, 0.0, dist);

    // Boost brightness slightly on gold particles so Bloom (>0.8) catches sugar highlights
    vec3 finalColor = vColor * (0.88 + 0.48 * vTwinkle + 0.45 * hotCenter);
    finalColor += vec3(0.35, 0.28, 0.12) * hotCenter * (0.5 + 0.5 * vProgress);

    float alpha = core * (0.84 + 0.16 * vTwinkle);
    gl_FragColor = vec4(finalColor, alpha);
  }
`;

export function CakeParticles({ targetProgress, isSoftwareGl }: CakeParticlesProps) {
  const { gl } = useThree();
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const currentProgressRef = useRef(targetProgress);

  const { geometry, uniforms } = useMemo(() => {
    const rng = createSeededRng(11152026);
    const geo = new THREE.BufferGeometry();

    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const chaosPositions = new Float32Array(PARTICLE_COUNT * 3);
    const targetPositions = new Float32Array(PARTICLE_COUNT * 3);
    const colors = new Float32Array(PARTICLE_COUNT * 3);
    const sizes = new Float32Array(PARTICLE_COUNT);
    const phases = new Float32Array(PARTICLE_COUNT);

    const cocoaDark = new THREE.Color('#3b1b0e');
    const cocoaMilk = new THREE.Color('#6b361e');
    const caramelRich = new THREE.Color('#c98d4b');
    const caramelLight = new THREE.Color('#f2d0a4');
    const ivoryCream = new THREE.Color('#fdf3e3');
    const tempColor = new THREE.Color();

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const i3 = i * 3;
      const { pos: targetPos, isFrostingRim } = generateCakeSurfacePosition(rng);
      const chaosPos = generateChaosSpherePosition(rng, 6.2, 16.5, 1.4);

      targetPositions[i3] = targetPos.x;
      targetPositions[i3 + 1] = targetPos.y;
      targetPositions[i3 + 2] = targetPos.z;

      chaosPositions[i3] = chaosPos.x;
      chaosPositions[i3 + 1] = chaosPos.y;
      chaosPositions[i3 + 2] = chaosPos.z;

      positions[i3] = targetPos.x;
      positions[i3 + 1] = targetPos.y;
      positions[i3 + 2] = targetPos.z;

      const colorRoll = rng();
      if (isFrostingRim) {
        tempColor.copy(colorRoll > 0.35 ? caramelLight : ivoryCream);
        sizes[i] = 0.22 + rng() * 0.18;
      } else if (colorRoll < 0.62) {
        tempColor.lerpColors(cocoaDark, cocoaMilk, rng());
        sizes[i] = 0.16 + rng() * 0.16;
      } else if (colorRoll < 0.88) {
        tempColor.lerpColors(caramelRich, caramelLight, rng());
        sizes[i] = 0.16 + rng() * 0.18;
      } else {
        tempColor.copy(ivoryCream);
        sizes[i] = 0.14 + rng() * 0.14;
      }

      colors[i3] = tempColor.r;
      colors[i3 + 1] = tempColor.g;
      colors[i3 + 2] = tempColor.b;
      phases[i] = rng();
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aChaosPos', new THREE.BufferAttribute(chaosPositions, 3));
    geo.setAttribute('aTargetPos', new THREE.BufferAttribute(targetPositions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    const pixelRatio = isSoftwareGl ? 1 : Math.min(gl.getPixelRatio(), 2);

    return {
      geometry: geo,
      uniforms: {
        uProgress: { value: targetProgress },
        uTime: { value: 0 },
        uPixelRatio: { value: pixelRatio },
      },
    };
  }, [gl, isSoftwareGl]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame((state, delta) => {
    if (!materialRef.current) return;
    currentProgressRef.current = stepWeightedProgress(
      currentProgressRef.current,
      targetProgress,
      'light',
      delta
    );
    materialRef.current.uniforms.uProgress.value = currentProgressRef.current;
    materialRef.current.uniforms.uTime.value = state.clock.elapsedTime;
  });

  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
