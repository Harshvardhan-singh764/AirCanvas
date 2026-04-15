import { RefObject, useEffect, useState } from 'react';
import { Hands } from '@mediapipe/hands';
import { Point } from '../types';

type UseHandTrackingResult = {
  landmarks: Point[];
  handedness: 'Left' | 'Right' | null;
  ready: boolean;
  error: string | null;
};

export default function useHandTracking(videoRef: RefObject<HTMLVideoElement>): UseHandTrackingResult {
  const [landmarks, setLandmarks] = useState<Point[]>([]);
  const [handedness, setHandedness] = useState<'Left' | 'Right' | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let animationFrameId: number | null = null;
    let hands: Hands | null = null;

    const initHands = async () => {
      try {
        hands = new Hands({
          locateFile: (file) => `https://unpkg.com/@mediapipe/hands@0.4.1675469240/${file}`
        });
        hands.setOptions({
          maxNumHands: 2,
          modelComplexity: 1,
          minTrackingConfidence: 0.7,
          minDetectionConfidence: 0.7
        });

        hands.onResults((results) => {
          console.log('MediaPipe results:', {
            hasLandmarks: !!results.multiHandLandmarks?.[0],
            handedness: results.multiHandedness?.[0]?.label,
            landmarkCount: results.multiHandLandmarks?.[0]?.length
          });
          const visibleHand = results.multiHandLandmarks?.[0];
          const label = results.multiHandedness?.[0]?.label ?? null;
          const adapted = visibleHand
            ? visibleHand.map((landmark) => ({
                x: 1 - landmark.x, // Invert x-coordinate due to mirrored video
                y: landmark.y,
                z: landmark.z
              }))
            : [];
          console.log('Adapted landmarks:', adapted.slice(0, 5)); // First 5 landmarks
          setLandmarks(adapted);
          // Swap handedness due to mirroring
          setHandedness(label === 'Left' ? 'Right' : label === 'Right' ? 'Left' : null);
        });

        await hands.initialize();
        console.log('MediaPipe Hands initialized');
      } catch (err) {
        console.error('Failed to initialize MediaPipe:', err);
        setError('Failed to initialize hand tracking');
      }
    };

    const processFrame = async () => {
      if (!video || !hands || video.readyState !== 4 || video.paused) {
        animationFrameId = requestAnimationFrame(processFrame);
        return;
      }

      try {
        await hands.send({ image: video });
      } catch (err) {
        console.warn('Frame processing error:', err);
      }

      animationFrameId = requestAnimationFrame(processFrame);
    };

    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
        video.srcObject = stream;
        await video.play();
        await initHands();
        setReady(true);
        animationFrameId = requestAnimationFrame(processFrame);
      } catch (err) {
        setError((err as Error).message || 'Unable to access camera');
      }
    };

    startCamera();

    return () => {
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      if (hands) hands.close();
      const stream = video.srcObject as MediaStream | null;
      if (stream) stream.getTracks().forEach((track) => track.stop());
    };
  }, [videoRef]);

  return { landmarks, handedness, ready, error };
}
