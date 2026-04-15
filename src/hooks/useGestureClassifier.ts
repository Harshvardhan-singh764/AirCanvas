import { useEffect, useRef, useState } from 'react';
import { GestureState, Point } from '../types';

type Props = {
  landmarks: Point[];
  handedness: 'Left' | 'Right' | null;
  onUpdate: (state: GestureState) => void;
  onBrushSize: (size: number) => void;
  onColor: (color: string) => void;
};

const smoothPoint = (previous: Point | null, current: Point) => {
  if (!previous) return current;
  return {
    x: previous.x + (current.x - previous.x) * 0.4,
    y: previous.y + (current.y - previous.y) * 0.4
  };
};

export default function useGestureClassifier({ landmarks, handedness, onUpdate, onBrushSize, onColor }: Props) {
  const [gesture, setGesture] = useState<GestureState>('idle');
  const prevPoint = useRef<Point | null>(null);
  const history = useRef<Point[]>([]);
  const lastChange = useRef<number>(0);
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!landmarks.length) {
      setGesture('idle');
      onUpdate('idle');
      return;
    }

    const filtered = smoothPoint(prevPoint.current, landmarks[0]);
    prevPoint.current = filtered;
    history.current.push(filtered);
    if (history.current.length > 20) history.current.shift();

    // Simplified logic: detect hand presence and assign roles
    if (handedness === 'Left') {
      // Right hand = Draw (continuous)
      scheduleUpdate('draw');
      return;
    }

    if (handedness === 'Right') {
      // Left hand = Erase (continuous)
      scheduleUpdate('erase');
      return;
    }

    // No hand detected
    scheduleUpdate('idle');
    function scheduleUpdate(next: GestureState) {
      const now = performance.now();
      if (now - lastChange.current < 50) return; // Reduced for responsiveness
      lastChange.current = now;
      if (pending.current) clearTimeout(pending.current);
      pending.current = setTimeout(() => {
        setGesture(next);
        onUpdate(next);
        pending.current = null;
      }, 20); // Reduced for faster response
    }

    function clamp(value: number, min: number, max: number) {
      return Math.min(max, Math.max(min, value));
    }
  }, [landmarks, handedness, onBrushSize, onColor, onUpdate, gesture]);

  return gesture;
}
