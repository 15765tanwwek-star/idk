import { useEffect, useMemo, useRef, useState } from 'react';
import { ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  computeSkyBearAnimation,
  computeSkyBearFramePlacement,
  drawPlushRoseBearMainCanvas,
  drawPlushRoseBearStickerBackingCanvas,
  drawPlushRoseBearWavingArmCanvas,
  drawSkyBearMainCanvas,
  drawSkyBearStickerBackingCanvas,
  drawSkyBearWavingArmCanvas,
} from '@/src/cake/skyBearLogic';

const SCENE_CENTER = new THREE.Vector3(0, 1.55, 0);
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3();

interface SkyWavingBearProps {
  visible: boolean;
  onBearClick?: (which: 'left' | 'right') => void;
}

export function SkyWavingBear({ visible, onBearClick }: SkyWavingBearProps) {
  const { camera } = useThree();
  const [hoveredBear, setHoveredBear] = useState<'left' | 'right' | null>(null);

  // Right sky bear (kawaii brown bear with honey pot & roses)
  const rightRootRef = useRef<THREE.Group>(null);
  const rightBodyRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const rightMainMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const rightBlinkingRef = useRef(false);
  const rightBounceRef = useRef(0);

  // Left sky bear (fluffy oatmeal-cream plush teddy bear with bouquet of red roses & petals)
  const leftRootRef = useRef<THREE.Group>(null);
  const leftBodyRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const leftMainMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const leftBlinkingRef = useRef(false);
  const leftBounceRef = useRef(0);

  const visibleStartPerfRef = useRef<number | null>(null);

  const assets = useMemo(() => {
    const makeTex = (canvas: HTMLCanvasElement, anisotropy = 4) => {
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = anisotropy;
      tex.needsUpdate = true;
      return tex;
    };

    // --- 1. Right kawaii honey-rose bear ---
    const stickerCanvas = document.createElement('canvas');
    stickerCanvas.width = 1024;
    stickerCanvas.height = 1024;
    drawSkyBearStickerBackingCanvas(stickerCanvas);
    const stickerTex = makeTex(stickerCanvas);

    const openCanvas = document.createElement('canvas');
    openCanvas.width = 1024;
    openCanvas.height = 1024;
    drawSkyBearMainCanvas(openCanvas, false);
    const openTex = makeTex(openCanvas);

    const blinkCanvas = document.createElement('canvas');
    blinkCanvas.width = 1024;
    blinkCanvas.height = 1024;
    drawSkyBearMainCanvas(blinkCanvas, true);
    const blinkTex = makeTex(blinkCanvas);

    const armCanvas = document.createElement('canvas');
    armCanvas.width = 512;
    armCanvas.height = 512;
    drawSkyBearWavingArmCanvas(armCanvas);
    const armTex = makeTex(armCanvas);

    // --- 2. Left fluffy cream plush bear with red rose bouquet & scattered petals ---
    const plushStickerCanvas = document.createElement('canvas');
    plushStickerCanvas.width = 1024;
    plushStickerCanvas.height = 1024;
    drawPlushRoseBearStickerBackingCanvas(plushStickerCanvas);
    const plushStickerTex = makeTex(plushStickerCanvas);

    const plushOpenCanvas = document.createElement('canvas');
    plushOpenCanvas.width = 1024;
    plushOpenCanvas.height = 1024;
    drawPlushRoseBearMainCanvas(plushOpenCanvas, false);
    const plushOpenTex = makeTex(plushOpenCanvas);

    const plushBlinkCanvas = document.createElement('canvas');
    plushBlinkCanvas.width = 1024;
    plushBlinkCanvas.height = 1024;
    drawPlushRoseBearMainCanvas(plushBlinkCanvas, true);
    const plushBlinkTex = makeTex(plushBlinkCanvas);

    const plushArmCanvas = document.createElement('canvas');
    plushArmCanvas.width = 512;
    plushArmCanvas.height = 512;
    drawPlushRoseBearWavingArmCanvas(plushArmCanvas);
    const plushArmTex = makeTex(plushArmCanvas);

    // Soft warm cosmic aura halo behind each sky bear
    const haloCanvas = document.createElement('canvas');
    haloCanvas.width = 256;
    haloCanvas.height = 256;
    const hCtx = haloCanvas.getContext('2d')!;
    const grad = hCtx.createRadialGradient(128, 128, 10, 128, 128, 128);
    grad.addColorStop(0, 'rgba(255, 232, 178, 0.42)');
    grad.addColorStop(0.5, 'rgba(245, 195, 118, 0.16)');
    grad.addColorStop(1, 'rgba(245, 195, 118, 0)');
    hCtx.fillStyle = grad;
    hCtx.fillRect(0, 0, 256, 256);
    const haloTex = makeTex(haloCanvas, 1);

    return {
      stickerTex,
      openTex,
      blinkTex,
      armTex,
      plushStickerTex,
      plushOpenTex,
      plushBlinkTex,
      plushArmTex,
      haloTex,
    };
  }, []);

  useEffect(() => {
    return () => {
      assets.stickerTex.dispose();
      assets.openTex.dispose();
      assets.blinkTex.dispose();
      assets.armTex.dispose();
      assets.plushStickerTex.dispose();
      assets.plushOpenTex.dispose();
      assets.plushBlinkTex.dispose();
      assets.plushArmTex.dispose();
      assets.haloTex.dispose();
    };
  }, [assets]);

  useEffect(() => {
    document.body.style.cursor = visible && hoveredBear ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [visible, hoveredBear]);

  const handleBearPointerOver = (which: 'left' | 'right') => (e: ThreeEvent<PointerEvent>) => {
    if (!visible) return;
    e.stopPropagation();
    setHoveredBear(which);
  };

  const handleBearPointerOut = (which: 'left' | 'right') => (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHoveredBear((prev) => (prev === which ? null : prev));
  };

  const handleBearTap = (which: 'left' | 'right') => (e: ThreeEvent<MouseEvent>) => {
    if (!visible || e.delta > 10) return;
    e.stopPropagation();
    if (which === 'right') rightBounceRef.current = 1;
    else leftBounceRef.current = 1;
    onBearClick?.(which);
  };

  useFrame((_, delta) => {
    const rightRoot = rightRootRef.current;
    const rightBody = rightBodyRef.current;
    const rightArm = rightArmRef.current;
    const rightMainMat = rightMainMatRef.current;

    const leftRoot = leftRootRef.current;
    const leftBody = leftBodyRef.current;
    const leftArm = leftArmRef.current;
    const leftMainMat = leftMainMatRef.current;

    if (
      !rightRoot ||
      !rightBody ||
      !rightArm ||
      !rightMainMat ||
      !leftRoot ||
      !leftBody ||
      !leftArm ||
      !leftMainMat
    ) {
      return;
    }

    if (!visible) {
      visibleStartPerfRef.current = null;
      rightBounceRef.current = 0;
      leftBounceRef.current = 0;
      rightRoot.visible = false;
      leftRoot.visible = false;
      return;
    }

    if (visibleStartPerfRef.current === null) {
      visibleStartPerfRef.current = performance.now();
    }
    const elapsedSec = Math.max(0, (performance.now() - visibleStartPerfRef.current) / 1000);

    if (rightBounceRef.current > 0) {
      rightBounceRef.current = Math.max(0, rightBounceRef.current - delta * 2.6);
    }
    if (leftBounceRef.current > 0) {
      leftBounceRef.current = Math.max(0, leftBounceRef.current - delta * 2.6);
    }

    const animRight = computeSkyBearAnimation(elapsedSec, true);
    const animLeft = computeSkyBearAnimation(elapsedSec + 0.65, true);

    const persp = camera as THREE.PerspectiveCamera;
    const fovDeg = typeof persp.fov === 'number' ? persp.fov : 44;
    const aspect = typeof persp.aspect === 'number' && persp.aspect > 0 ? persp.aspect : 1.6;
    const distFromCam = camera.position.distanceTo(SCENE_CENTER) + 4.8;
    const placement = computeSkyBearFramePlacement(fovDeg, aspect, distFromCam);

    camera.getWorldDirection(_forward);
    _right.set(1, 0, 0).applyQuaternion(camera.quaternion);
    _up.set(0, 1, 0).applyQuaternion(camera.quaternion);

    // --- Update Right Kawaii Honey-Rose Bear ---
    const rightBob = animRight.bobY * (placement.scale / 4.2);
    const rightHoverBoost = hoveredBear === 'right' ? 1.07 : 1.0;
    const rightClickBoost = 1 + Math.sin(rightBounceRef.current * Math.PI) * 0.14;
    rightRoot.visible = animRight.entranceScale > 0.005;
    rightRoot.position
      .copy(camera.position)
      .addScaledVector(_forward, distFromCam)
      .addScaledVector(_right, placement.offsetX)
      .addScaledVector(_up, placement.offsetY + rightBob);
    rightRoot.quaternion.copy(camera.quaternion);
    rightRoot.scale.setScalar(
      placement.scale * animRight.entranceScale * rightHoverBoost * rightClickBoost
    );
    rightBody.rotation.z = animRight.bodyTiltRad;
    rightArm.rotation.z = animRight.waveAngleRad;

    if (animRight.isBlinking !== rightBlinkingRef.current) {
      rightBlinkingRef.current = animRight.isBlinking;
      rightMainMat.map = animRight.isBlinking ? assets.blinkTex : assets.openTex;
      rightMainMat.needsUpdate = true;
    }

    // --- Update Left Fluffy Cream Plush Red-Rose Teddy Bear ---
    const leftBob = animLeft.bobY * (placement.scale / 4.2);
    const leftHoverBoost = hoveredBear === 'left' ? 1.07 : 1.0;
    const leftClickBoost = 1 + Math.sin(leftBounceRef.current * Math.PI) * 0.14;
    leftRoot.visible = animLeft.entranceScale > 0.005;
    leftRoot.position
      .copy(camera.position)
      .addScaledVector(_forward, distFromCam)
      .addScaledVector(_right, -placement.offsetX)
      .addScaledVector(_up, placement.offsetY + leftBob);
    leftRoot.quaternion.copy(camera.quaternion);
    leftRoot.scale.setScalar(
      placement.scale * animLeft.entranceScale * leftHoverBoost * leftClickBoost
    );
    leftBody.rotation.z = -animLeft.bodyTiltRad;
    leftArm.rotation.z = animLeft.waveAngleRad;

    if (animLeft.isBlinking !== leftBlinkingRef.current) {
      leftBlinkingRef.current = animLeft.isBlinking;
      leftMainMat.map = animLeft.isBlinking ? assets.plushBlinkTex : assets.plushOpenTex;
      leftMainMat.needsUpdate = true;
    }
  });

  return (
    <>
      {/* Upper-Right Sky Bear: Kawaii honey-rose bear */}
      <group ref={rightRootRef} visible={false}>
        <group ref={rightBodyRef}>
          <mesh position={[0, 0, -0.06]}>
            <planeGeometry args={[1.45, 1.45]} />
            <meshBasicMaterial
              map={assets.haloTex}
              transparent
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              fog={false}
            />
          </mesh>

          <mesh
            position={[0, 0, -0.03]}
            onPointerOver={handleBearPointerOver('right')}
            onPointerOut={handleBearPointerOut('right')}
            onClick={handleBearTap('right')}
          >
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial
              map={assets.stickerTex}
              transparent
              alphaTest={0.05}
              depthWrite={false}
              fog={false}
            />
          </mesh>

          <group ref={rightArmRef} position={[0.132, -0.095, -0.015]}>
            <mesh
              position={[0.104, 0.068, 0]}
              onPointerOver={handleBearPointerOver('right')}
              onPointerOut={handleBearPointerOut('right')}
              onClick={handleBearTap('right')}
            >
              <planeGeometry args={[0.5, 0.5]} />
              <meshBasicMaterial
                map={assets.armTex}
                transparent
                alphaTest={0.05}
                depthWrite={false}
                fog={false}
              />
            </mesh>
          </group>

          <mesh
            position={[0, 0, 0]}
            onPointerOver={handleBearPointerOver('right')}
            onPointerOut={handleBearPointerOut('right')}
            onClick={handleBearTap('right')}
          >
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial
              ref={rightMainMatRef}
              map={assets.openTex}
              transparent
              alphaTest={0.05}
              depthWrite={false}
              fog={false}
            />
          </mesh>
        </group>
      </group>

      {/* Upper-Left Sky Bear: Fluffy oatmeal-cream plush teddy bear with red rose bouquet */}
      <group ref={leftRootRef} visible={false}>
        <group ref={leftBodyRef}>
          <mesh position={[0, 0, -0.06]}>
            <planeGeometry args={[1.45, 1.45]} />
            <meshBasicMaterial
              map={assets.haloTex}
              transparent
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              fog={false}
            />
          </mesh>

          <mesh
            position={[0, 0, -0.03]}
            onPointerOver={handleBearPointerOver('left')}
            onPointerOut={handleBearPointerOut('left')}
            onClick={handleBearTap('left')}
          >
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial
              map={assets.plushStickerTex}
              transparent
              alphaTest={0.05}
              depthWrite={false}
              fog={false}
            />
          </mesh>

          <group ref={leftArmRef} position={[0.128, -0.075, -0.015]}>
            <mesh
              position={[0.104, 0.068, 0]}
              onPointerOver={handleBearPointerOver('left')}
              onPointerOut={handleBearPointerOut('left')}
              onClick={handleBearTap('left')}
            >
              <planeGeometry args={[0.5, 0.5]} />
              <meshBasicMaterial
                map={assets.plushArmTex}
                transparent
                alphaTest={0.05}
                depthWrite={false}
                fog={false}
              />
            </mesh>
          </group>

          <mesh
            position={[0, 0, 0]}
            onPointerOver={handleBearPointerOver('left')}
            onPointerOut={handleBearPointerOut('left')}
            onClick={handleBearTap('left')}
          >
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial
              ref={leftMainMatRef}
              map={assets.plushOpenTex}
              transparent
              alphaTest={0.05}
              depthWrite={false}
              fog={false}
            />
          </mesh>
        </group>
      </group>
    </>
  );
}
