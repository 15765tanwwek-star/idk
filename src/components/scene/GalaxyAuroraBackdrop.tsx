import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { createSeededRng } from '@/src/cake/cakeLogic';
import {
  createMeteorShowerDataset,
  METEOR_TOTAL_VERTS,
  updateMeteorShowerQuadBuffers,
} from '@/src/cake/candleWishEffects';

const GALAXY_STAR_COUNT = 7500;

interface GalaxyAuroraBackdropProps {
  meteorShowerActive?: boolean;
  isSoftwareGl?: boolean;
}

const meteorStreakVertexShader = /* glsl */ `
  attribute float aAlpha;
  varying vec2 vUv;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vUv = uv;
    vColor = color;
    vAlpha = aAlpha;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const meteorStreakFragmentShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    if (vAlpha <= 0.005) discard;
    float distY = abs(vUv.y);
    float coreLine = exp(-distY * distY * 18.0);
    float softHalo = exp(-distY * distY * 4.2) * 0.48;
    float tailRamp = pow(clamp(vUv.x, 0.0, 1.0), 1.55);
    float tipCap = smoothstep(1.0, 0.94, vUv.x);

    // Subtle photographic meteor spectrum along trail (crimson -> amber-gold -> cyan -> white-hot tip)
    vec3 specTail = mix(vec3(1.0, 0.28, 0.36), vec3(1.0, 0.84, 0.32), smoothstep(0.15, 0.52, vUv.x));
    specTail = mix(specTail, vec3(0.45, 0.92, 1.0), smoothstep(0.50, 0.80, vUv.x));
    vec3 hotWhite = vec3(1.0, 0.99, 0.98);
    vec3 tinted = mix(vColor, specTail, 0.62);
    vec3 col = mix(tinted, hotWhite, smoothstep(0.76, 0.95, vUv.x) * 0.9 + coreLine * 0.35);

    // Luminous pinhole star-burst flare near the leading head matching reference image 1
    float headDist = length(vec2((vUv.x - 0.92) * 4.5, vUv.y * 0.95));
    float headFlare = exp(-headDist * headDist * 14.0) * 1.15;

    float intensity = (coreLine + softHalo + headFlare) * tailRamp * tipCap * vAlpha;
    if (intensity <= 0.008) discard;
    gl_FragColor = vec4(col * 1.75, clamp(intensity * 1.15, 0.0, 1.0));
  }
`;

const auroraVertexShader = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const auroraFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uRomanticGalaxy;
  varying vec3 vWorldDir;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += amp * noise(p);
      p = rot * p * 2.04 + vec2(1.7, 9.2);
      amp *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float elev = dir.y;
    float azim = atan(dir.x, -dir.z);
    float rom = clamp(uRomanticGalaxy, 0.0, 1.0);

    // Deep velvety cosmos matching the dark chocolate, caramel & champagne-gold cake colors at the end
    vec3 deepSpace = mix(vec3(0.008, 0.020, 0.048), vec3(0.024, 0.013, 0.008), rom);
    vec3 horizonMist = mix(vec3(0.014, 0.068, 0.064), vec3(0.115, 0.060, 0.026), rom);
    vec3 zenithSpace = mix(vec3(0.006, 0.012, 0.032), vec3(0.010, 0.006, 0.005), rom);
    vec3 col = mix(horizonMist, deepSpace, smoothstep(-0.15, 0.30, elev));
    col = mix(col, zenithSpace, smoothstep(0.30, 0.92, elev));

    // Warm champagne-caramel twilight horizon glow matching the cake bands & golden pedestal
    float horizonWarm = exp(-pow(max(elev + 0.06, 0.0) * 6.5, 2.0)) * rom;
    col += vec3(0.46, 0.27, 0.09) * horizonWarm * 0.52;

    // Dramatic Milky Way galaxy river rising behind the cake (espresso-bronze, caramel & champagne gold)
    float bandTilt = mix(dir.y * 0.66 + dir.x * 0.56, dir.x * 0.94 + dir.y * 0.14 + 0.04, rom);
    float bandMask = exp(-bandTilt * bandTilt * mix(6.5, 11.5, rom));
    float coreBand = exp(-bandTilt * bandTilt * 28.0);

    float nebNoise = fbm(vec2(azim * 3.2 + 1.3, dir.y * 5.0));
    float dustRift = fbm(vec2(azim * 6.2 - 2.0, dir.y * 9.5));
    float fineCloud = fbm(vec2(azim * 10.5 + 3.1, dir.y * 12.5));

    vec3 nebulaBase = mix(vec3(0.04, 0.22, 0.28), vec3(0.16, 0.085, 0.042), rom);
    vec3 nebulaMid = mix(vec3(0.18, 0.09, 0.32), vec3(0.34, 0.19, 0.078), rom);
    vec3 nebulaCaramel = vec3(0.42, 0.25, 0.11) * rom;
    vec3 nebulaChampagne = vec3(0.88, 0.75, 0.52) * rom;

    vec3 galaxyCol = mix(nebulaBase, nebulaMid, smoothstep(0.28, 0.68, nebNoise));
    galaxyCol = mix(galaxyCol, nebulaCaramel, smoothstep(0.44, 0.80, fineCloud) * 0.62);
    galaxyCol += nebulaChampagne * coreBand * smoothstep(0.40, 0.78, nebNoise) * 0.45;

    // Interstellar dark dust lanes cutting through the Milky Way spine
    float dustCut = 1.0 - smoothstep(0.36, 0.74, dustRift) * (0.45 + 0.42 * rom);
    float galaxyStrength = (0.50 + 0.82 * nebNoise + 0.62 * rom) * dustCut;
    col += galaxyCol * bandMask * galaxyStrength;

    // Northern Lights curtains softly yield to the deep romantic Milky Way sky when meteors fall
    float skyBand = smoothstep(-0.04, 0.14, elev) * (1.0 - smoothstep(0.58, 0.92, elev));
    float auroraFade = mix(1.0, 0.12, rom);
    if (skyBand > 0.001 && auroraFade > 0.01) {
      float wave1 = sin(azim * 2.4 + uTime * 0.22 + fbm(vec2(azim * 1.4, uTime * 0.08)) * 3.1);
      float ribbon1 = exp(-pow((elev - 0.26 - wave1 * 0.10) * 6.5, 2.0));
      float rays1 = pow(noise(vec2(azim * 18.0 + uTime * 0.35, elev * 2.2 - uTime * 0.15)), 1.6);

      float wave2 = cos(azim * 3.1 - uTime * 0.18 + fbm(vec2(azim * 1.9 + 5.0, uTime * 0.06)) * 2.6);
      float ribbon2 = exp(-pow((elev - 0.34 - wave2 * 0.09) * 7.2, 2.0));
      float rays2 = pow(noise(vec2(azim * 24.0 - uTime * 0.28, elev * 2.8)), 1.5);

      vec3 auroraEmerald = vec3(0.06, 0.84, 0.56);
      vec3 auroraCyan = vec3(0.14, 0.78, 0.90);
      vec3 auroraViolet = vec3(0.62, 0.26, 0.96);

      float heightBlend = smoothstep(0.14, 0.52, elev);
      vec3 curtainCol1 = mix(auroraEmerald, auroraCyan, heightBlend * 0.65);
      curtainCol1 = mix(curtainCol1, auroraViolet, smoothstep(0.30, 0.60, elev) * 0.72);

      vec3 curtainCol2 = mix(auroraCyan, auroraEmerald, 0.45);
      curtainCol2 = mix(curtainCol2, auroraViolet, smoothstep(0.34, 0.64, elev) * 0.68);

      col += curtainCol1 * ribbon1 * (0.42 + 0.88 * rays1) * skyBand * 0.74 * auroraFade;
      col += curtainCol2 * ribbon2 * (0.35 + 0.82 * rays2) * skyBand * 0.56 * auroraFade;
    }

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function GalaxyAuroraBackdrop({
  meteorShowerActive = false,
}: GalaxyAuroraBackdropProps) {
  const { camera } = useThree();
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const starsRef = useRef<THREE.Points>(null);
  const showerStartPerfRef = useRef<number | null>(null);
  const romanticMixRef = useRef(0);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uRomanticGalaxy: { value: 0 },
    }),
    []
  );

  const starSprite = useMemo(() => {
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.3, 'rgba(235,250,255,0.82)');
    grad.addColorStop(1, 'rgba(235,250,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, []);

  const starGeo = useMemo(() => {
    const rng = createSeededRng(44119);
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(GALAXY_STAR_COUNT * 3);
    const col = new Float32Array(GALAXY_STAR_COUNT * 3);
    const c = new THREE.Color();

    for (let i = 0; i < GALAXY_STAR_COUNT; i++) {
      // Distribute pinpoint stars across spherical shell with dense clustering along the Milky Way spine
      const r = 48 + rng() * 46;
      const inSpine = i % 2 === 0;
      const theta = inSpine
        ? Math.PI * 1.5 + (rng() - 0.5) * 0.68
        : rng() * Math.PI * 2;
      const phi = inSpine
        ? 0.25 + rng() * (Math.PI * 0.62)
        : Math.acos(2 * rng() - 1);

      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi);
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const pick = rng();
      if (pick < 0.42) c.set('#ffffff');
      else if (pick < 0.62) c.set('#bae6fd');
      else if (pick < 0.78) c.set('#fbcfe8');
      else if (pick < 0.90) c.set('#fde68a');
      else c.set('#ddd6fe');

      const b = 0.42 + rng() * 0.68;
      col[i * 3] = c.r * b;
      col[i * 3 + 1] = c.g * b;
      col[i * 3 + 2] = c.b * b;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return geo;
  }, []);

  const meteorData = useMemo(() => {
    const dataset = createMeteorShowerDataset(7744);
    const geo = new THREE.BufferGeometry();
    geo.setIndex(new THREE.BufferAttribute(dataset.indices, 1));
    geo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(METEOR_TOTAL_VERTS * 3), 3)
    );
    geo.setAttribute(
      'uv',
      new THREE.BufferAttribute(new Float32Array(METEOR_TOTAL_VERTS * 2), 2)
    );
    geo.setAttribute(
      'color',
      new THREE.BufferAttribute(new Float32Array(METEOR_TOTAL_VERTS * 3), 3)
    );
    geo.setAttribute(
      'aAlpha',
      new THREE.BufferAttribute(new Float32Array(METEOR_TOTAL_VERTS), 1)
    );
    return { dataset, geo };
  }, []);

  useEffect(() => {
    return () => {
      starSprite.dispose();
      starGeo.dispose();
      meteorData.geo.dispose();
    };
  }, [starSprite, starGeo, meteorData]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const targetRom = meteorShowerActive ? 1 : 0;
    romanticMixRef.current += (targetRom - romanticMixRef.current) * Math.min(1, delta * 1.4);
    if (matRef.current) {
      matRef.current.uniforms.uTime.value = t;
      matRef.current.uniforms.uRomanticGalaxy.value = romanticMixRef.current;
    }
    if (starsRef.current) {
      starsRef.current.rotation.y = t * 0.008;
    }

    if (!meteorShowerActive) {
      showerStartPerfRef.current = null;
    } else {
      if (showerStartPerfRef.current === null) {
        showerStartPerfRef.current = performance.now();
      }
      const showerSec = Math.max(0, (performance.now() - showerStartPerfRef.current) / 1000);
      const posAttr = meteorData.geo.getAttribute('position') as THREE.BufferAttribute;
      const uvAttr = meteorData.geo.getAttribute('uv') as THREE.BufferAttribute;
      const colAttr = meteorData.geo.getAttribute('color') as THREE.BufferAttribute;
      const alphaAttr = meteorData.geo.getAttribute('aAlpha') as THREE.BufferAttribute;
      updateMeteorShowerQuadBuffers(
        meteorData.dataset,
        showerSec,
        { x: camera.position.x, y: camera.position.y, z: camera.position.z },
        posAttr.array as Float32Array,
        uvAttr.array as Float32Array,
        colAttr.array as Float32Array,
        alphaAttr.array as Float32Array
      );
      posAttr.needsUpdate = true;
      uvAttr.needsUpdate = true;
      colAttr.needsUpdate = true;
      alphaAttr.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* Procedural Cosmic Milky Way & Northern Lights Dome */}
      <mesh frustumCulled={false}>
        <sphereGeometry args={[105, 48, 32]} />
        <shaderMaterial
          ref={matRef}
          uniforms={uniforms}
          vertexShader={auroraVertexShader}
          fragmentShader={auroraFragmentShader}
          side={THREE.BackSide}
          depthWrite={false}
          fog={false}
        />
      </mesh>

      {/* Deep Galaxy Starfield */}
      <points ref={starsRef} geometry={starGeo} frustumCulled={false}>
        <pointsMaterial
          size={0.34}
          map={starSprite}
          vertexColors
          transparent
          opacity={0.94}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          fog={false}
        />
      </points>

      {/* Romantic Slow Falling Needle-Thin Meteorites when candles are blown out */}
      {meteorShowerActive && (
        <mesh geometry={meteorData.geo} frustumCulled={false}>
          <shaderMaterial
            vertexShader={meteorStreakVertexShader}
            fragmentShader={meteorStreakFragmentShader}
            vertexColors
            transparent
            depthWrite={false}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
            fog={false}
          />
        </mesh>
      )}
    </group>
  );
}
