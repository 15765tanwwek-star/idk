import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { computeBalloonFrameTransform, generateCakeBalloons } from '@/src/cake/cakeBalloons';
import { stepWeightedProgress } from '@/src/cake/cakeLogic';

interface CakeBalloonsProps {
  targetProgress: number; // 0 = FORMED, 1 = CHAOS
}

const _pos = new THREE.Vector3();
const _euler = new THREE.Euler();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _upVec = new THREE.Vector3(0, 1, 0);
const _dirVec = new THREE.Vector3();

export function CakeBalloons({ targetProgress }: CakeBalloonsProps) {
  const balloons = useMemo(() => generateCakeBalloons(20261212), []);

  const balloonGeo = useMemo(() => {
    // Classic pear/teardrop helium balloon silhouette with small tied bottom knot
    const profile: THREE.Vector2[] = [
      new THREE.Vector2(0.0, -0.92),
      new THREE.Vector2(0.085, -0.92),
      new THREE.Vector2(0.032, -0.85),
      new THREE.Vector2(0.09, -0.78),
      new THREE.Vector2(0.26, -0.60),
      new THREE.Vector2(0.49, -0.32),
      new THREE.Vector2(0.67, 0.02),
      new THREE.Vector2(0.74, 0.36),
      new THREE.Vector2(0.69, 0.68),
      new THREE.Vector2(0.50, 0.90),
      new THREE.Vector2(0.24, 1.01),
      new THREE.Vector2(0.0, 1.03),
    ];
    const geo = new THREE.LatheGeometry(profile, 24);
    geo.computeVertexNormals();
    return geo;
  }, []);

  const stringGeo = useMemo(() => new THREE.CylinderGeometry(0.012, 0.012, 1, 6), []);

  useEffect(() => {
    return () => {
      balloonGeo.dispose();
      stringGeo.dispose();
    };
  }, [balloonGeo, stringGeo]);

  const balloonMeshRef = useRef<THREE.InstancedMesh>(null);
  const stringMeshRef = useRef<THREE.InstancedMesh>(null);
  const progressRef = useRef(targetProgress);

  const updateInstances = (p: number, time: number) => {
    const bMesh = balloonMeshRef.current;
    const sMesh = stringMeshRef.current;
    if (!bMesh) return;

    const easeP = p * p * (3 - 2 * p);

    for (let i = 0; i < balloons.length; i++) {
      const spec = balloons[i];
      const tr = computeBalloonFrameTransform(spec, p, time);

      _pos.set(tr.x, tr.y, tr.z);
      _euler.set(tr.tiltX, i * 0.6, tr.tiltZ);
      _quat.setFromEuler(_euler);
      _scale.setScalar(spec.scale);
      _mat4.compose(_pos, _quat, _scale);
      bMesh.setMatrixAt(i, _mat4);

      if (sMesh) {
        // Hide tether strings cleanly as balloons float free in CHAOS state
        const stringVisScale = Math.max(0.001, 1 - easeP * 1.4);
        _pos.set(tr.stringMidX, tr.stringMidY, tr.stringMidZ);
        _dirVec.set(tr.stringDirX, tr.stringDirY, tr.stringDirZ);
        _quat.setFromUnitVectors(_upVec, _dirVec);
        _scale.set(stringVisScale, tr.stringLen * stringVisScale, stringVisScale);
        _mat4.compose(_pos, _quat, _scale);
        sMesh.setMatrixAt(i, _mat4);
      }
    }
    bMesh.instanceMatrix.needsUpdate = true;
    if (sMesh) {
      sMesh.instanceMatrix.needsUpdate = true;
    }
  };

  useEffect(() => {
    const mesh = balloonMeshRef.current;
    if (!mesh) return;
    const col = new THREE.Color();
    for (let i = 0; i < balloons.length; i++) {
      col.set(balloons[i].colorHex);
      mesh.setColorAt(i, col);
    }
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
    updateInstances(targetProgress, 0);
  }, [balloons]);

  useFrame((state, delta) => {
    progressRef.current = stepWeightedProgress(progressRef.current, targetProgress, 'ultralight', delta);
    updateInstances(progressRef.current, state.clock.elapsedTime);
  });

  return (
    <group>
      {/* Satin Metallic Celebration Balloons */}
      <instancedMesh
        ref={balloonMeshRef}
        geometry={balloonGeo}
        args={[undefined, undefined, balloons.length]}
        frustumCulled={false}
        castShadow
      >
        <meshPhysicalMaterial
          roughness={0.18}
          metalness={0.22}
          clearcoat={0.85}
          clearcoatRoughness={0.12}
        />
      </instancedMesh>

      {/* Delicate Gold Curling Tether Strings */}
      <instancedMesh
        ref={stringMeshRef}
        geometry={stringGeo}
        args={[undefined, undefined, balloons.length]}
        frustumCulled={false}
      >
        <meshStandardMaterial color="#e8c872" roughness={0.28} metalness={0.85} />
      </instancedMesh>
    </group>
  );
}
