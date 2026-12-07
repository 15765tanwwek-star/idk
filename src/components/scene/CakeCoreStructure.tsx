import { useMemo, useRef, useEffect } from 'react';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  CAKE_PEDESTAL_TOP_Y,
  CAKE_TIERS,
  createSeededRng,
  generateChaosSpherePosition,
  stepWeightedProgress,
} from '@/src/cake/cakeLogic';
import {
  createBrushedGoldBumpTexture,
  createContactShadowTexture,
  createStripedCandleTexture,
} from '@/src/cake/textures';

import {
  CANDLE_PARTICLE_COUNT,
  CandleSourcePoint,
  createCandleWishParticles,
  FIRE_BALL_LIFETIME_SEC,
  updateCandleWishParticleBuffers,
} from '@/src/cake/candleWishEffects';

interface CakeCoreStructureProps {
  targetProgress: number; // 0 = FORMED, 1 = CHAOS
  candlesLit: boolean;
  isSoftwareGl?: boolean;
  onCakeClick?: () => void;
}

interface CandleSpec {
  targetPos: THREE.Vector3;
  chaosPos: THREE.Vector3;
  height: number;
  phase: number;
  textureIndex: number;
}

const CANDLE_STRIPE_COLORS = [
  '#dc2626', // Crimson Red
  '#ec4899', // Rose Pink
  '#eab308', // Sunny Yellow
  '#0ea5e9', // Sky Blue
  '#4f46e5', // Royal Indigo
  '#f97316', // Warm Tangerine
  '#16a34a', // Mint Emerald
];

const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();

const candleWishVertexShader = /* glsl */ `
  uniform float uPixelRatio;
  uniform float uVisibility;
  attribute float aSize;
  attribute float aAlpha;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vColor = color;
    vAlpha = aAlpha * uVisibility;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    float pSize = (aSize * uPixelRatio) * (152.0 / max(-mvPosition.z, 1.5));
    gl_PointSize = clamp(pSize, 2.8, 7.6);
  }
`;

const candleWishFragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5 || vAlpha <= 0.01) discard;
    // Crisp small glowing fire-ball sphere with soft outer rim
    float ball = smoothstep(0.5, 0.30, d);
    float core = smoothstep(0.26, 0.0, d);
    vec3 col = vColor * 1.2 + vec3(0.45, 0.32, 0.25) * core;
    gl_FragColor = vec4(col, ball * vAlpha);
  }
`;

export function CakeCoreStructure({
  targetProgress,
  candlesLit,
  isSoftwareGl = false,
  onCakeClick,
}: CakeCoreStructureProps) {
  const tierGroupRef = useRef<THREE.Group>(null);
  const crownRef = useRef<THREE.Group>(null);
  const centralCandleGroupRef = useRef<THREE.Group>(null);
  const candleRefs = useRef<Array<THREE.Group | null>>([]);
  const flameRefs = useRef<Array<THREE.Group | null>>([]);
  const centralFlameRef = useRef<THREE.Group>(null);
  const smokeRefs = useRef<Array<THREE.Mesh | null>>([]);
  const prevCandlesLitRef = useRef(candlesLit);
  const smokeElapsedRef = useRef(0);
  const blowStartPerfRef = useRef<number | null>(null);

  const tierProgressRef = useRef(targetProgress);
  const candleProgressRef = useRef(targetProgress);

  const {
    brushedBump,
    contactShadowTex,
    candleTextures,
    pedestalGeo,
    crownBandGeo,
    candles,
    wishDataset,
    wishGeo,
    wishUniforms,
  } = useMemo(() => {
    const bump = createBrushedGoldBumpTexture();
    const shadowTex = createContactShadowTexture();
    const cTextures = CANDLE_STRIPE_COLORS.map((hex) => createStripedCandleTexture(hex));

    // Sculpted luxury LatheGeometry pedestal
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(5.6, 0.0),
      new THREE.Vector2(5.6, 0.16),
      new THREE.Vector2(5.1, 0.24),
      new THREE.Vector2(4.75, 0.42),
      new THREE.Vector2(2.35, 0.62),
      new THREE.Vector2(2.05, 0.92),
      new THREE.Vector2(4.4, 1.15),
      new THREE.Vector2(4.85, 1.32),
      new THREE.Vector2(4.85, 1.42),
      new THREE.Vector2(0.0, 1.42),
    ];
    const pGeo = new THREE.LatheGeometry(pts, 48);
    pGeo.computeVertexNormals();

    const cGeo = new THREE.TorusGeometry(0.92, 0.055, 12, 48);

    // 12 Candy-Striped Birthday Candles (8 on Tier 3 rim, 4 on Tier 4 top)
    const rng = createSeededRng(4242);
    const candleSpecs: CandleSpec[] = [];

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      const tier3 = CAKE_TIERS[2];
      const r = tier3.radius - 0.36;
      const cp = generateChaosSpherePosition(rng, 5.5, 13.0, 3.0);
      candleSpecs.push({
        targetPos: new THREE.Vector3(Math.cos(a) * r, tier3.topY, Math.sin(a) * r),
        chaosPos: new THREE.Vector3(cp.x, cp.y, cp.z),
        height: 0.95 + (i % 2) * 0.18,
        phase: rng() * Math.PI * 2,
        textureIndex: i % cTextures.length,
      });
    }

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const tier4 = CAKE_TIERS[3];
      const r = tier4.radius - 0.44;
      const cp = generateChaosSpherePosition(rng, 5.0, 12.0, 3.8);
      candleSpecs.push({
        targetPos: new THREE.Vector3(Math.cos(a) * r, tier4.topY, Math.sin(a) * r),
        chaosPos: new THREE.Vector3(cp.x, cp.y, cp.z),
        height: 1.18,
        phase: rng() * Math.PI * 2,
        textureIndex: (i + 3) % cTextures.length,
      });
    }

    const wishSources: CandleSourcePoint[] = [
      { pos: { x: 0, y: CAKE_TIERS[3].topY + 0.08, z: 0 }, height: 1.3, phase: 0 },
      ...candleSpecs.map((c) => ({
        pos: { x: c.targetPos.x, y: c.targetPos.y, z: c.targetPos.z },
        height: c.height,
        phase: c.phase,
      })),
    ];
    const wishDataset = createCandleWishParticles(wishSources, 9182);
    const wishGeo = new THREE.BufferGeometry();
    wishGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(wishDataset.basePos), 3)
    );
    wishGeo.setAttribute('color', new THREE.BufferAttribute(wishDataset.colors, 3));
    wishGeo.setAttribute('aSize', new THREE.BufferAttribute(wishDataset.sizes, 1));
    wishGeo.setAttribute(
      'aAlpha',
      new THREE.BufferAttribute(new Float32Array(CANDLE_PARTICLE_COUNT), 1)
    );
    const wishUniforms = {
      uPixelRatio: { value: isSoftwareGl ? 1 : 1.5 },
      uVisibility: { value: 0 },
    };

    return {
      brushedBump: bump,
      contactShadowTex: shadowTex,
      candleTextures: cTextures,
      pedestalGeo: pGeo,
      crownBandGeo: cGeo,
      candles: candleSpecs,
      wishDataset,
      wishGeo,
      wishUniforms,
    };
  }, [isSoftwareGl]);

  useEffect(() => {
    return () => {
      brushedBump.dispose();
      contactShadowTex.dispose();
      candleTextures.forEach((tex) => tex.dispose());
      pedestalGeo.dispose();
      crownBandGeo.dispose();
      wishGeo.dispose();
    };
  }, [brushedBump, contactShadowTex, candleTextures, pedestalGeo, crownBandGeo, wishGeo]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    tierProgressRef.current = stepWeightedProgress(
      tierProgressRef.current,
      targetProgress,
      'heavy',
      delta
    );
    candleProgressRef.current = stepWeightedProgress(
      candleProgressRef.current,
      targetProgress,
      'light',
      delta
    );

    const pTier = tierProgressRef.current;
    const pCandle = candleProgressRef.current;

    if (tierGroupRef.current) {
      const s = Math.max(0.001, 1 - pTier * 0.92);
      tierGroupRef.current.scale.set(s, s, s);
      tierGroupRef.current.rotation.y = pTier * 1.1;
      tierGroupRef.current.position.y = pTier * 0.8;
    }

    if (crownRef.current) {
      crownRef.current.position.y = CAKE_TIERS[3].topY + 0.08 + pCandle * 3.4 + Math.sin(t * 1.6) * 0.04;
      crownRef.current.rotation.y = t * 0.35;
    }

    if (centralFlameRef.current) {
      centralFlameRef.current.visible = candlesLit;
      if (candlesLit) {
        const centralFlicker = 0.92 + 0.18 * Math.sin(t * 13.0) + 0.08 * Math.cos(t * 21.0);
        centralFlameRef.current.scale.set(
          1.0 * centralFlicker,
          1.15 * centralFlicker,
          1.0 * centralFlicker
        );
      }
    }

    if (prevCandlesLitRef.current && !candlesLit) {
      smokeElapsedRef.current = 0;
      blowStartPerfRef.current = performance.now();
    } else if (candlesLit) {
      blowStartPerfRef.current = null;
    } else if (blowStartPerfRef.current === null) {
      blowStartPerfRef.current = performance.now();
    }
    prevCandlesLitRef.current = candlesLit;
    smokeElapsedRef.current = Math.min(3, smokeElapsedRef.current + delta);
    const smokeT = smokeElapsedRef.current;
    const blowElapsedSec =
      blowStartPerfRef.current === null
        ? 0
        : Math.max(0, (performance.now() - blowStartPerfRef.current) / 1000);

    if (!candlesLit) {
      const posAttr = wishGeo.getAttribute('position') as THREE.BufferAttribute;
      const alphaAttr = wishGeo.getAttribute('aAlpha') as THREE.BufferAttribute;
      updateCandleWishParticleBuffers(
        wishDataset,
        blowElapsedSec,
        posAttr.array as Float32Array,
        alphaAttr.array as Float32Array
      );
      posAttr.needsUpdate = true;
      alphaAttr.needsUpdate = true;
      wishUniforms.uVisibility.value = blowElapsedSec < FIRE_BALL_LIFETIME_SEC + 0.15 ? 1 : 0;
    } else {
      wishUniforms.uVisibility.value = 0;
    }

    if (centralCandleGroupRef.current) {
      centralCandleGroupRef.current.scale.setScalar(1);
      centralCandleGroupRef.current.visible = true;
    }

    for (let i = 0; i < candles.length; i++) {
      const cGroup = candleRefs.current[i];
      const spec = candles[i];
      if (cGroup) {
        _vecA.copy(spec.targetPos);
        _vecB.copy(spec.chaosPos);
        cGroup.position.lerpVectors(_vecA, _vecB, pCandle);
        cGroup.scale.setScalar(1);
        cGroup.visible = true;
        cGroup.rotation.set(
          pCandle * Math.sin(t + spec.phase) * 0.65,
          pCandle * spec.phase,
          pCandle * Math.cos(t * 0.9 + spec.phase) * 0.55
        );
      }

      const flame = flameRefs.current[i];
      if (flame) {
        flame.visible = candlesLit;
        if (candlesLit) {
          const flicker =
            0.9 + 0.2 * Math.sin(t * 12.0 + spec.phase * 5.0) + 0.08 * Math.cos(t * 19.0 + i);
          flame.scale.set(1.0 * flicker, 1.15 * flicker, 1.0 * flicker);
        }
      }

      const smoke = smokeRefs.current[i];
      if (smoke) {
        const showSmoke = !candlesLit && smokeT < 2.2;
        smoke.visible = showSmoke;
        if (showSmoke) {
          const progress = smokeT / 2.2;
          smoke.position.set(
            Math.sin(smokeT * 3.5 + spec.phase) * 0.12,
            spec.height + 0.2 + smokeT * 0.85,
            Math.cos(smokeT * 2.8 + spec.phase) * 0.08
          );
          const s = 0.7 + progress * 1.8;
          smoke.scale.setScalar(s);
          const mat = smoke.material as THREE.MeshBasicMaterial;
          mat.opacity = Math.max(0, (1 - progress) * 0.35);
        }
      }
    }
  });

  // Rich Belgian Milk & Dark Chocolate Frosting Materials
  const chocolateFrostingProps = {
    color: '#4a2414',
    roughness: 0.52,
    metalness: 0.06,
  };

  const darkGanacheProps = {
    color: '#2c1308',
    roughness: 0.38,
    metalness: 0.04,
  };

  const caramelCreamProps = {
    color: '#d8a66e',
    roughness: 0.36,
    metalness: 0.18,
  };

  const champagneGoldProps = {
    color: '#e0be66',
    roughness: 0.2,
    metalness: 0.92,
    bumpMap: brushedBump,
    bumpScale: 0.015,
  };

  const handleCakeTap = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 12) return;
    e.stopPropagation();
    onCakeClick?.();
  };

  return (
    <group>
      {/* Contact shadow grounding plane beneath pedestal */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -4.02, 0]} receiveShadow>
        <planeGeometry args={[17, 17]} />
        <meshBasicMaterial
          map={contactShadowTex}
          transparent
          opacity={0.78}
          depthWrite={false}
        />
      </mesh>

      {/* Grand Pedestal with Rich Cocoa Marble Inlay */}
      <group position={[0, CAKE_PEDESTAL_TOP_Y - 1.42, 0]} onClick={handleCakeTap}>
        <mesh geometry={pedestalGeo} castShadow receiveShadow>
          <meshStandardMaterial {...champagneGoldProps} />
        </mesh>
        <mesh position={[0, 1.43, 0]} receiveShadow>
          <cylinderGeometry args={[4.52, 4.52, 0.04, 48]} />
          <meshStandardMaterial color="#2a130a" roughness={0.32} metalness={0.22} />
        </mesh>
      </group>

      {/* 4-Tier Rich Chocolate Cake with Dark Ganache Drip & Caramel Trim */}
      <group ref={tierGroupRef} onClick={handleCakeTap}>
        {CAKE_TIERS.map((tier, idx) => (
          <group key={tier.id} position={[0, tier.baseY, 0]}>
            {/* Primary Belgian chocolate cake body */}
            <mesh position={[0, tier.height / 2, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[tier.radius, tier.radius * 1.015, tier.height, 48]} />
              <meshStandardMaterial {...chocolateFrostingProps} />
            </mesh>

            {/* Glossy dark chocolate ganache top icing disc */}
            <mesh position={[0, tier.height - 0.06, 0]} receiveShadow>
              <cylinderGeometry args={[tier.radius + 0.025, tier.radius + 0.025, 0.14, 48]} />
              <meshStandardMaterial {...darkGanacheProps} />
            </mesh>

            {/* Caramel buttercream bottom rim */}
            <mesh position={[0, 0.07, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[tier.radius + 0.03, 0.075, 14, 56]} />
              <meshStandardMaterial {...caramelCreamProps} />
            </mesh>

            {/* Dark ganache piped top collar */}
            <mesh position={[0, tier.height - 0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[tier.radius + 0.015, 0.065, 14, 56]} />
              <meshStandardMaterial {...darkGanacheProps} />
            </mesh>

            {/* Mid-tier caramel cream ribbon band */}
            <mesh position={[0, tier.height * 0.5, 0]}>
              <cylinderGeometry
                args={[
                  tier.radius + 0.024,
                  tier.radius + 0.024,
                  0.13 + (3 - idx) * 0.02,
                  48,
                  1,
                  true,
                ]}
              />
              <meshStandardMaterial {...caramelCreamProps} side={THREE.DoubleSide} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Top Tier Festive Center Candle & Chocolate-Gold Crown Ring */}
      <group ref={crownRef} position={[0, CAKE_TIERS[3].topY + 0.08, 0]} onClick={handleCakeTap}>
        <mesh geometry={crownBandGeo} rotation={[Math.PI / 2, 0, 0]}>
          <meshStandardMaterial {...caramelCreamProps} />
        </mesh>
        {/* Central Hero Candy-Striped Candle with Red Flame (dissolves into wish particles on blow) */}
        <group ref={centralCandleGroupRef}>
          <mesh position={[0, 0.65, 0]}>
            <cylinderGeometry args={[0.085, 0.1, 1.3, 16]} />
            <meshStandardMaterial map={candleTextures[0]} roughness={0.35} metalness={0.05} />
          </mesh>
          <mesh position={[0, 1.33, 0]}>
            <cylinderGeometry args={[0.014, 0.014, 0.08, 8]} />
            <meshBasicMaterial color="#1f1410" />
          </mesh>
          <group ref={centralFlameRef} position={[0, 1.52, 0]} visible={candlesLit}>
            <mesh scale={[0.95, 2.1, 0.95]}>
              <sphereGeometry args={[0.11, 16, 16]} />
              <meshBasicMaterial color={[2.8, 0.14, 0.08]} toneMapped={false} />
            </mesh>
            <mesh position={[0, -0.02, 0]} scale={[0.6, 1.4, 0.6]}>
              <sphereGeometry args={[0.085, 12, 12]} />
              <meshBasicMaterial color={[3.4, 0.45, 0.12]} toneMapped={false} />
            </mesh>
          </group>
        </group>
      </group>

      {/* 12 Striped Birthday Taper Candles with Vivid Red Flames */}
      {candles.map((spec, idx) => (
        <group
          key={idx}
          ref={(el) => {
            candleRefs.current[idx] = el;
          }}
          position={[spec.targetPos.x, spec.targetPos.y, spec.targetPos.z]}
          onClick={handleCakeTap}
        >
          {/* Striped wax candle body */}
          <mesh position={[0, spec.height / 2, 0]}>
            <cylinderGeometry args={[0.068, 0.08, spec.height, 16]} />
            <meshStandardMaterial
              map={candleTextures[spec.textureIndex]}
              roughness={0.36}
              metalness={0.04}
            />
          </mesh>
          {/* Dark wick */}
          <mesh position={[0, spec.height + 0.035, 0]}>
            <cylinderGeometry args={[0.011, 0.011, 0.07, 8]} />
            <meshBasicMaterial color="#1a120e" />
          </mesh>
          {/* Vibrant RED Candle Flame */}
          <group
            ref={(el) => {
              flameRefs.current[idx] = el;
            }}
            position={[0, spec.height + 0.21, 0]}
          >
            <mesh scale={[0.95, 2.1, 0.95]}>
              <sphereGeometry args={[0.09, 14, 14]} />
              <meshBasicMaterial color={[2.8, 0.14, 0.08]} toneMapped={false} />
            </mesh>
            <mesh position={[0, -0.02, 0]} scale={[0.58, 1.35, 0.58]}>
              <sphereGeometry args={[0.07, 12, 12]} />
              <meshBasicMaterial color={[3.4, 0.42, 0.12]} toneMapped={false} />
            </mesh>
          </group>
          {/* Wispy smoke puff when candle is blown out */}
          <mesh
            ref={(el) => {
              smokeRefs.current[idx] = el;
            }}
            visible={false}
            position={[0, spec.height + 0.2, 0]}
          >
            <sphereGeometry args={[0.09, 10, 10]} />
            <meshBasicMaterial color="#e8eef2" transparent opacity={0} depthWrite={false} />
          </mesh>
        </group>
      ))}

      {/* Romantic Floating Wishing Embers Formed From Blown-Out Candles */}
      {!candlesLit && (
        <points geometry={wishGeo} frustumCulled={false}>
          <shaderMaterial
            uniforms={wishUniforms}
            vertexShader={candleWishVertexShader}
            fragmentShader={candleWishFragmentShader}
            vertexColors
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </points>
      )}
    </group>
  );
}
