import { type MutableRefObject, useEffect, useRef, useCallback } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import {
  CakeState,
  CameraOffsetAngles,
  mapHandToCameraOffsets,
} from '@/src/cake/cakeLogic';
import { classifyHandGesture, HandGestureIntent } from '@/src/cake/gestureAndAudioLogic';
import {
  consumePreAcquiredVideoStream,
  shouldSkipLaterMediaRequest,
} from '@/src/cake/audioEngine';

interface HandGestureTrackerProps {
  active: boolean;
  cakeState: CakeState;
  onCakeStateChange: (next: CakeState) => void;
  handCameraOffsetRef: MutableRefObject<CameraOffsetAngles | null>;
  onFingerZoomChange: (zooming: boolean, normalizedX: number) => void;
}

const DETECT_INTERVAL_MS = 50; // ~20Hz MediaPipe detection leaves WebGL free for smooth 60fps
const HAND_SMOOTH_ALPHA = 0.28;
const INTENT_CONFIRM_FRAMES = 2;

/**
 * Runs webcam MediaPipe hand & pinch detection silently in the background
 * without displaying the user's camera screen or triggering per-frame React re-renders.
 */
export function HandGestureTracker({
  active,
  cakeState,
  onCakeStateChange,
  handCameraOffsetRef,
  onFingerZoomChange,
}: HandGestureTrackerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const cakeStateRef = useRef(cakeState);
  cakeStateRef.current = cakeState;

  const onCakeStateChangeRef = useRef(onCakeStateChange);
  onCakeStateChangeRef.current = onCakeStateChange;

  const onFingerZoomChangeRef = useRef(onFingerZoomChange);
  onFingerZoomChangeRef.current = onFingerZoomChange;

  const smoothedHandRef = useRef<{ x: number; y: number } | null>(null);
  const pendingIntentRef = useRef<HandGestureIntent>('NEUTRAL');
  const intentCountRef = useRef(0);
  const missedFramesRef = useRef(0);

  const stopStream = useCallback(() => {
    const video = videoRef.current;
    if (video && video.srcObject) {
      const stream = video.srcObject as MediaStream;
      stream.getTracks().forEach((t) => t.stop());
      video.srcObject = null;
    }
    smoothedHandRef.current = null;
    pendingIntentRef.current = 'NEUTRAL';
    intentCountRef.current = 0;
    missedFramesRef.current = 0;
    handCameraOffsetRef.current = null;
  }, [handCameraOffsetRef]);

  useEffect(() => {
    if (!active) {
      stopStream();
      return;
    }

    let cancelled = false;
    let rafId = 0;
    let handLandmarker: HandLandmarker | null = null;

    async function init() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        return;
      }

      try {
        let stream = consumePreAcquiredVideoStream();
        if (!stream) {
          if (shouldSkipLaterMediaRequest('video')) {
            return;
          }
          stream = await navigator.mediaDevices.getUserMedia({
            video: { width: 320, height: 240, facingMode: 'user' },
            audio: false,
          });
        }

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play();
        }

        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
        );
        if (cancelled) return;

        handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numHands: 1,
        });

        if (cancelled) {
          handLandmarker.close();
          return;
        }

        let lastVideoTime = -1;
        let lastDetectPerf = 0;

        const detectLoop = () => {
          if (cancelled || !videoRef.current || !handLandmarker) return;
          const v = videoRef.current;
          const nowPerf = performance.now();

          if (
            v.readyState >= 2 &&
            v.videoWidth > 0 &&
            v.videoHeight > 0 &&
            v.currentTime !== lastVideoTime &&
            nowPerf - lastDetectPerf >= DETECT_INTERVAL_MS
          ) {
            lastVideoTime = v.currentTime;
            lastDetectPerf = nowPerf;
            const res = handLandmarker.detectForVideo(v, nowPerf);

            if (res.landmarks && res.landmarks.length > 0) {
              missedFramesRef.current = 0;
              const lm = res.landmarks[0];
              const result = classifyHandGesture(lm);

              if (result.intent === pendingIntentRef.current) {
                intentCountRef.current += 1;
              } else {
                pendingIntentRef.current = result.intent;
                intentCountRef.current = 1;
              }

              if (intentCountRef.current >= INTENT_CONFIRM_FRAMES) {
                if (result.intent === 'OPEN_PALM') {
                  if (cakeStateRef.current !== 'CHAOS') onCakeStateChangeRef.current('CHAOS');
                  onFingerZoomChangeRef.current(false, result.pointerX);
                } else if (result.intent === 'CLOSED_FIST') {
                  if (cakeStateRef.current !== 'FORMED') onCakeStateChangeRef.current('FORMED');
                  onFingerZoomChangeRef.current(false, result.pointerX);
                } else if (result.intent === 'PINCH' || result.intent === 'POINT_FINGER') {
                  onFingerZoomChangeRef.current(true, result.pointerX);
                }
              }

              // Exponential moving average on palm center eliminates raw landmark jitter
              const rawX = 1 - lm[9].x;
              const rawY = lm[9].y;
              if (!smoothedHandRef.current) {
                smoothedHandRef.current = { x: rawX, y: rawY };
              } else {
                smoothedHandRef.current.x += (rawX - smoothedHandRef.current.x) * HAND_SMOOTH_ALPHA;
                smoothedHandRef.current.y += (rawY - smoothedHandRef.current.y) * HAND_SMOOTH_ALPHA;
              }

              handCameraOffsetRef.current = mapHandToCameraOffsets(
                smoothedHandRef.current.x,
                smoothedHandRef.current.y
              );
            } else {
              missedFramesRef.current += 1;
              if (missedFramesRef.current >= 7) {
                smoothedHandRef.current = null;
                pendingIntentRef.current = 'NEUTRAL';
                intentCountRef.current = 0;
                handCameraOffsetRef.current = null;
              }
            }
          }
          rafId = requestAnimationFrame(detectLoop);
        };

        rafId = requestAnimationFrame(detectLoop);
      } catch {
        stopStream();
      }
    }

    init();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (handLandmarker) handLandmarker.close();
      stopStream();
    };
  }, [active, handCameraOffsetRef, stopStream]);

  if (!active) return null;

  return (
    <video
      ref={videoRef}
      playsInline
      muted
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 h-px w-px opacity-0"
    />
  );
}
