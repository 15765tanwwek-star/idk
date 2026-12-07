import { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  DualOrnamentData,
  generateOrnamentDatasets,
  stepWeightedProgress,
} from '@/src/cake/cakeLogic';

interface InstancedOrnamentsProps {
  targetProgress: number; // 0 = FORMED, 1 = CHAOS
}

// Pre-allocated scratch math helpers (zero GC inside useFrame)
const _pos = new THREE.Vector3();
const _targetVec = new THREE.Vector3();
const _chaosVec = new THREE.Vector3();
const _euler = new THREE.Euler();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();

function updateInstancedGroup(
  mesh: THREE.InstancedMesh | null,
  items: DualOrnamentData[],
  progress: number,
  time: number,
  isLightGroup = false,
  ribbonMesh: THREE.InstancedMesh | null = null
) {
  if (!mesh) return;

  const easeP = progress * progress * (3 - 2 * progress);
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    _targetVec.set(item.targetPos.x, item.targetPos.y, item.targetPos.z);
    _chaosVec.set(item.chaosPos.x, item.chaosPos.y, item.chaosPos.z);
    _pos.lerpVectors(_targetVec, _chaosVec, easeP);

    // Subtle organic float in CHAOS or shimmer on lights
    const floatAmp = isLightGroup ? 0.04 + easeP * 0.28 : easeP * 0.25;
    _pos.y += Math.sin(time * (isLightGroup ? 2.4 : 1.1) + item.phase) * floatAmp;

    _euler.set(
      THREE.MathUtils.lerp(item.targetRot.x, item.chaosRot.x + time * 0.35 * easeP, easeP),
      THREE.MathUtils.lerp(item.targetRot.y, item.chaosRot.y + time * 0.45 * easeP, easeP),
      THREE.MathUtils.lerp(item.targetRot.z, item.chaosRot.z, easeP)
    );
    _quat.setFromEuler(_euler);

    const pulse = isLightGroup ? 0.78 + 0.38 * Math.sin(time * 4.2 + item.phase * 3.0) : 1.0;
    const baseScale = isLightGroup ? item.scale * 0.38 : item.scale;
    _scale.setScalar(baseScale * pulse);
    _mat4.compose(_pos, _quat, _scale);
    mesh.setMatrixAt(i, _mat4);

    if (ribbonMesh) {
      ribbonMesh.setMatrixAt(i, _mat4);
    }
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (ribbonMesh) {
    ribbonMesh.instanceMatrix.needsUpdate = true;
  }
}

export function InstancedOrnaments({ targetProgress }: InstancedOrnamentsProps) {
  const { gifts, lights } = useMemo(() => generateOrnamentDatasets(20261115), []);

  const crossRibbonGeo = useMemo(() => {
    const strapA = new THREE.BoxGeometry(1.03, 0.9, 0.2);
    const strapB = new THREE.BoxGeometry(0.2, 0.9, 1.03);
    const bowLoopL = new THREE.TorusGeometry(0.14, 0.045, 8, 16);
    bowLoopL.rotateY(Math.PI / 4);
    bowLoopL.translate(-0.11, 0.5, -0.05);
    const bowLoopR = new THREE.TorusGeometry(0.14, 0.045, 8, 16);
    bowLoopR.rotateY(-Math.PI / 4);
    bowLoopR.translate(0.11, 0.5, 0.05);
    const merged = mergeGeometries([strapA, strapB, bowLoopL, bowLoopR]);
    strapA.dispose();
    strapB.dispose();
    bowLoopL.dispose();
    bowLoopR.dispose();
    return merged;
  }, []);

  useEffect(() => {
    return () => {
      crossRibbonGeo.dispose();
    };
  }, [crossRibbonGeo]);

  const giftMeshRef = useRef<THREE.InstancedMesh>(null);
  const giftRibbonRef = useRef<THREE.InstancedMesh>(null);
  const lightMeshRef = useRef<THREE.InstancedMesh>(null);

  const heavyProgressRef = useRef(targetProgress);
  const ultralightProgressRef = useRef(targetProgress);

  // Assign per-instance luxury colors once on mount (zero golden balls on cake)
  useEffect(() => {
    const color = new THREE.Color();

    if (giftMeshRef.current) {
      gifts.forEach((g, idx) => {
        color.set(g.colorHex);
        giftMeshRef.current!.setColorAt(idx, color);
      });
      if (giftMeshRef.current.instanceColor) {
        giftMeshRef.current.instanceColor.needsUpdate = true;
      }
      updateInstancedGroup(giftMeshRef.current, gifts, targetProgress, 0, false, giftRibbonRef.current);
    }

    if (lightMeshRef.current) {
      lights.forEach((l, idx) => {
        color.set(l.colorHex).multiplyScalar(1.8);
        lightMeshRef.current!.setColorAt(idx, color);
      });
      if (lightMeshRef.current.instanceColor) {
        lightMeshRef.current.instanceColor.needsUpdate = true;
      }
      updateInstancedGroup(lightMeshRef.current, lights, targetProgress, 0, true);
    }
  }, [gifts, lights]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;

    heavyProgressRef.current = stepWeightedProgress(
      heavyProgressRef.current,
      targetProgress,
      'heavy',
      delta
    );
    ultralightProgressRef.current = stepWeightedProgress(
      ultralightProgressRef.current,
      targetProgress,
      'ultralight',
      delta
    );

    updateInstancedGroup(
      giftMeshRef.current,
      gifts,
      heavyProgressRef.current,
      t,
      false,
      giftRibbonRef.current
    );
    updateInstancedGroup(lightMeshRef.current, lights, ultralightProgressRef.current, t, true);
  });

  return (
    <group>
      {/* Heavy: Luxury Wrapped Gift Boxes */}
      <instancedMesh
        ref={giftMeshRef}
        args={[undefined, undefined, gifts.length]}
        frustumCulled={false}
        receiveShadow
      >
        <boxGeometry args={[1, 0.86, 1]} />
        <meshStandardMaterial roughness={0.32} metalness={0.45} />
      </instancedMesh>

      {/* Gold Silk Cross-Ribbons & Top Bows on Gift Boxes */}
      <instancedMesh
        ref={giftRibbonRef}
        geometry={crossRibbonGeo}
        args={[undefined, undefined, gifts.length]}
        frustumCulled={false}
      >
        <meshStandardMaterial color="#f7e28b" roughness={0.16} metalness={0.94} />
      </instancedMesh>

      {/* Ultra-Light: Delicate Starlight Micro-Sparkles */}
      <instancedMesh
        ref={lightMeshRef}
        args={[undefined, undefined, lights.length]}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 8, 8]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
