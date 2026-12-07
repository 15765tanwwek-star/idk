import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  createCakeSparklerDataset,
  SPARKLER_TOTAL_PARTICLES,
  updateCakeSparklerBuffers,
} from '@/src/cake/sparklerEffects';

interface CakeEdgeSparklersProps {
  active: boolean;
  isSoftwareGl: boolean;
}

const sparklerVertexShader = /* glsl */ `
  uniform float uPixelRatio;
  attribute float aSize;
  attribute float aAlpha;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vColor = color;
    vAlpha = aAlpha;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    float pSize = (aSize * uPixelRatio) * (125.0 / max(-mvPosition.z, 1.5));
    gl_PointSize = clamp(pSize, 1.4, 4.6);
  }
`;

const sparklerFragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5 || vAlpha <= 0.01) discard;
    float halo = smoothstep(0.5, 0.06, d);
    float core = smoothstep(0.24, 0.0, d);
    vec3 col = vColor * 1.2 + vec3(0.45, 0.38, 0.15) * core;
    gl_FragColor = vec4(col, halo * vAlpha);
  }
`;

/**
 * Dynamic golden sparkler particle trails emitting from the edges of the 4 cake surfaces
 * while the Happy Birthday music plays.
 */
export function CakeEdgeSparklers({ active, isSoftwareGl }: CakeEdgeSparklersProps) {
  const { gl } = useThree();
  const strengthRef = useRef(active ? 1 : 0);
  const pixelRatio = isSoftwareGl ? 1 : Math.min(gl.getPixelRatio(), 2);

  const { dataset, geometry, uniforms } = useMemo(() => {
    const ds = createCakeSparklerDataset(8842);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(SPARKLER_TOTAL_PARTICLES * 3), 3)
    );
    geo.setAttribute(
      'color',
      new THREE.BufferAttribute(new Float32Array(SPARKLER_TOTAL_PARTICLES * 3), 3)
    );
    geo.setAttribute('aSize', new THREE.BufferAttribute(ds.baseSizes, 1));
    geo.setAttribute(
      'aAlpha',
      new THREE.BufferAttribute(new Float32Array(SPARKLER_TOTAL_PARTICLES), 1)
    );
    return {
      dataset: ds,
      geometry: geo,
      uniforms: {
        uPixelRatio: { value: pixelRatio },
      },
    };
  }, [pixelRatio]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame((state, delta) => {
    const target = active ? 1 : 0;
    strengthRef.current += (target - strengthRef.current) * Math.min(1, delta * 3.5);
    if (strengthRef.current <= 0.005 && !active) return;

    const posAttr = geometry.getAttribute('position') as THREE.BufferAttribute;
    const colAttr = geometry.getAttribute('color') as THREE.BufferAttribute;
    const alphaAttr = geometry.getAttribute('aAlpha') as THREE.BufferAttribute;

    updateCakeSparklerBuffers(
      dataset,
      state.clock.elapsedTime,
      strengthRef.current,
      posAttr.array as Float32Array,
      colAttr.array as Float32Array,
      alphaAttr.array as Float32Array
    );
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    alphaAttr.needsUpdate = true;
  });

  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={sparklerVertexShader}
        fragmentShader={sparklerFragmentShader}
        vertexColors
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </points>
  );
}
