import { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GIFT_OPEN_TRANSITION_MS } from '@/src/cake/introSequence';

interface IntroGiftBoxProps {
  visible: boolean;
  locked?: boolean;
  opening: boolean;
  onOpenClick: () => void;
}

export function IntroGiftBox({ visible, locked = false, opening, onOpenClick }: IntroGiftBoxProps) {
  const groupRef = useRef<THREE.Group>(null);
  const lidRef = useRef<THREE.Group>(null);
  const innerLightRef = useRef<THREE.PointLight>(null);
  const shakeRef = useRef(0);
  const openElapsedRef = useRef(0);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (!opening) {
      openElapsedRef.current = 0;
    }
  }, [opening]);

  useEffect(() => {
    document.body.style.cursor = visible && hovered ? (locked ? 'not-allowed' : 'pointer') : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [visible, hovered, locked]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;

    if (shakeRef.current > 0) {
      shakeRef.current = Math.max(0, shakeRef.current - delta * 2.4);
    }
    const shakeAngle = shakeRef.current > 0 ? Math.sin(shakeRef.current * Math.PI * 5) * 0.12 * shakeRef.current : 0;

    let openProg = 0;
    if (opening) {
      openElapsedRef.current += delta;
      openProg = Math.min(1, openElapsedRef.current / (GIFT_OPEN_TRANSITION_MS / 1000));
    }

    // Gentle luxury showcase rotation & smooth float
    groupRef.current.rotation.y += delta * (opening ? 0.56 : 0.42);
    groupRef.current.rotation.z = shakeAngle;
    const baseHoverY = 0.35 + Math.sin(t * 1.6) * 0.14;
    const openFloatY = opening ? Math.sin(Math.min(1, openProg * 1.25) * Math.PI * 0.5) * 0.45 : 0;
    groupRef.current.position.y = baseHoverY + openFloatY;

    let targetScale = hovered && !locked ? 1.07 : 1.0;
    if (!visible) {
      targetScale = 0.001;
    } else if (opening) {
      if (openProg < 0.52) {
        // Gentle swell as the lid opens & golden light blooms
        const bloomT = openProg / 0.52;
        const easeOut = 1 - Math.pow(1 - bloomT, 3);
        targetScale = 1.0 + easeOut * 0.16;
      } else {
        // Smooth dissolve away into the starry night before "3" fades in
        const fadeT = (openProg - 0.52) / 0.48;
        const easeInOut = fadeT * fadeT * (3 - 2 * fadeT);
        targetScale = THREE.MathUtils.lerp(1.16, 0.02, easeInOut);
      }
    }

    const scaleDamp = opening && openProg >= 0.52 ? 12 : 8;
    const nextScale = THREE.MathUtils.damp(groupRef.current.scale.x, targetScale, scaleDamp, delta);
    groupRef.current.scale.setScalar(nextScale);

    if (lidRef.current) {
      const lidPhase = opening ? Math.min(1, openProg / 0.48) : 0;
      const lidEase = 1 - Math.pow(1 - lidPhase, 3);
      const targetLidY = opening ? THREE.MathUtils.lerp(1.48, 3.85, lidEase) : 1.48;
      const targetLidTilt = opening ? THREE.MathUtils.lerp(0, -0.64, lidEase) : 0;
      lidRef.current.position.y = THREE.MathUtils.damp(lidRef.current.position.y, targetLidY, 9, delta);
      lidRef.current.rotation.x = THREE.MathUtils.damp(lidRef.current.rotation.x, targetLidTilt, 9, delta);
    }

    if (innerLightRef.current) {
      let targetIntensity = 4;
      if (opening) {
        if (openProg < 0.55) {
          targetIntensity = THREE.MathUtils.lerp(4, 34, Math.min(1, openProg / 0.45));
        } else {
          const dimT = (openProg - 0.55) / 0.45;
          targetIntensity = THREE.MathUtils.lerp(34, 1.5, dimT);
        }
      }
      innerLightRef.current.intensity = THREE.MathUtils.damp(
        innerLightRef.current.intensity,
        targetIntensity,
        8,
        delta
      );
    }
  });

  if (!visible) return null;

  const emeraldBodyProps = {
    color: '#043829',
    roughness: 0.36,
    metalness: 0.22,
  };

  const champagneGoldProps = {
    color: '#f2d272',
    roughness: 0.16,
    metalness: 0.94,
  };

  return (
    <group
      ref={groupRef}
      position={[0, 0.35, 0]}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        setHovered(false);
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (locked) {
          shakeRef.current = 1;
          return;
        }
        if (!opening) onOpenClick();
      }}
    >
      {/* Warm golden glow core inside the box when lid lifts */}
      <pointLight ref={innerLightRef} position={[0, 0.8, 0]} intensity={4} color="#ffd670" distance={16} />

      {/* Main Emerald Lacquer Box Body */}
      <mesh position={[0, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.4, 2.7, 3.4]} />
        <meshStandardMaterial {...emeraldBodyProps} />
      </mesh>

      {/* Gold Base Trim Pedestal Collar */}
      <mesh position={[0, -1.32, 0]}>
        <boxGeometry args={[3.68, 0.2, 3.68]} />
        <meshStandardMaterial {...champagneGoldProps} />
      </mesh>

      {/* Crossed Gold Silk Ribbons around Box Body */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[3.5, 2.72, 0.56]} />
        <meshStandardMaterial {...champagneGoldProps} />
      </mesh>
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[0.56, 2.72, 3.5]} />
        <meshStandardMaterial {...champagneGoldProps} />
      </mesh>

      {/* Animated Lid Group with Overhanging Lip & Sculpted 4-Loop Gold Bow */}
      <group ref={lidRef} position={[0, 1.48, 0]}>
        {/* Emerald Lid Cap */}
        <mesh castShadow>
          <boxGeometry args={[3.72, 0.62, 3.72]} />
          <meshStandardMaterial {...emeraldBodyProps} />
        </mesh>
        {/* Gilded Lid Rim Collar */}
        <mesh position={[0, -0.26, 0]}>
          <boxGeometry args={[3.8, 0.14, 3.8]} />
          <meshStandardMaterial {...champagneGoldProps} />
        </mesh>
        {/* Lid Crossed Ribbons */}
        <mesh position={[0, 0.02, 0]}>
          <boxGeometry args={[3.78, 0.66, 0.58]} />
          <meshStandardMaterial {...champagneGoldProps} />
        </mesh>
        <mesh position={[0, 0.02, 0]}>
          <boxGeometry args={[0.58, 0.66, 3.78]} />
          <meshStandardMaterial {...champagneGoldProps} />
        </mesh>

        {/* Sculpted 4-Loop Luxury Silk Bow */}
        {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((angle, idx) => (
          <group key={idx} rotation={[0, angle + Math.PI / 4, 0]} position={[0, 0.56, 0]}>
            <mesh position={[0.45, 0.08, 0]} rotation={[0.25, 0, -0.35]}>
              <torusGeometry args={[0.38, 0.11, 14, 28]} />
              <meshStandardMaterial {...champagneGoldProps} />
            </mesh>
          </group>
        ))}
        {/* Center Bow Knot Gem */}
        <mesh position={[0, 0.54, 0]}>
          <sphereGeometry args={[0.26, 20, 20]} />
          <meshStandardMaterial
            color="#fff1b8"
            emissive="#ffd166"
            emissiveIntensity={0.45}
            roughness={0.12}
            metalness={0.9}
          />
        </mesh>
      </group>
    </group>
  );
}
