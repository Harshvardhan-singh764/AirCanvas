import { RefObject, useEffect, useMemo, useRef } from 'react';
import useCanvasStore from '../store/canvasStore';
import { GestureState, Point } from '../types';

type Props = {
  videoRef: RefObject<HTMLVideoElement>;
  landmarks: Point[];
  gestureState: GestureState;
  brushSize: number;
  activeColor: string;
  canvasOffset: { x: number; y: number };
  setCanvasOffset: (offset: { x: number; y: number }) => void;
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function catmullRomChain(points: Point[]): Point[] {
  if (points.length < 3) return points;
  const result: Point[] = [points[0]];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] || points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;
    for (let t = 0; t < 1; t += 0.25) {
      const tt = t * t;
      const ttt = tt * t;
      const x = 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * tt + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * ttt);
      const y = 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * tt + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * ttt);
      result.push({ x, y });
    }
  }
  result.push(points[points.length - 1]);
  return result;
}

function renderStroke(ctx: CanvasRenderingContext2D, stroke: { points: Point[]; color: string; width: number; opacity: number }) {
  if (stroke.points.length < 2) return;
  const shape = catmullRomChain(stroke.points);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = stroke.color;
  ctx.globalAlpha = stroke.opacity;
  ctx.lineWidth = stroke.width;
  ctx.beginPath();
  ctx.moveTo(shape[0].x, shape[0].y);
  for (let i = 1; i < shape.length; i += 1) {
    ctx.lineTo(shape[i].x, shape[i].y);
  }
  ctx.stroke();
  ctx.restore();
}

export default function Canvas({ videoRef, landmarks, gestureState, brushSize, activeColor, canvasOffset, setCanvasOffset }: Props) {
  const drawRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number>();
  const isDrawing = useRef(false);
  const lastStrokeId = useRef<string | null>(null);
  const strokes = useCanvasStore((state) => state.strokes);
  const addStroke = useCanvasStore((state) => state.addStroke);
  const updateLiveStroke = useCanvasStore((state) => state.updateLiveStroke);
  const finishStroke = useCanvasStore((state) => state.finishStroke);
  const setLivePoint = useCanvasStore((state) => state.setLivePoint);
  const eraseAtPoint = useCanvasStore((state) => state.eraseAtPoint);

  const transformedPoint = useMemo<Point | undefined>(() => {
    if (!landmarks.length || !drawRef.current) return undefined;
    const rect = drawRef.current.getBoundingClientRect();
    return {
      x: landmarks[0].x * rect.width,
      y: landmarks[0].y * rect.height
    };
  }, [landmarks]);

  useEffect(() => {
    console.log('Canvas drawing effect:', { gestureState, transformedPoint, isDrawing: isDrawing.current });
    if (gestureState === 'draw' && transformedPoint) {
      if (!isDrawing.current) {
        isDrawing.current = true;
        lastStrokeId.current = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
        console.log('Starting new stroke:', lastStrokeId.current);
        addStroke({ id: lastStrokeId.current, points: [transformedPoint], color: activeColor, width: brushSize, opacity: 0.88 });
      } else {
        console.log('Updating stroke with point:', transformedPoint);
        updateLiveStroke(transformedPoint);
      }
    }
    if (gestureState !== 'draw' && isDrawing.current) {
      isDrawing.current = false;
      lastStrokeId.current = null;
      console.log('Finishing stroke');
      finishStroke();
    }
    setLivePoint(transformedPoint);
  }, [gestureState, transformedPoint, activeColor, brushSize, addStroke, updateLiveStroke, finishStroke, setLivePoint]);

  useEffect(() => {
    const canvas = drawRef.current;
    const overlayCanvas = overlayRef.current;
    if (!canvas || !overlayCanvas) return;
    const ctx = canvas.getContext('2d');
    const overlay = overlayCanvas.getContext('2d');
    if (!ctx || !overlay) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const scale = window.devicePixelRatio || 1;
      canvas.width = rect.width * scale;
      canvas.height = rect.height * scale;
      overlayCanvas.width = rect.width * scale;
      overlayCanvas.height = rect.height * scale;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      overlay.setTransform(scale, 0, 0, scale, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const loop = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      overlay.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);

      for (const stroke of strokes) {
        renderStroke(ctx, stroke);
      }

      if (transformedPoint) {
        overlay.save();
        overlay.strokeStyle = gestureState === 'draw' ? activeColor : '#ffffff';
        overlay.lineWidth = 2;
        overlay.globalAlpha = 0.8;
        overlay.beginPath();
        overlay.arc(transformedPoint.x, transformedPoint.y, gestureState === 'draw' ? 18 : 14, 0, Math.PI * 2);
        overlay.stroke();
        overlay.restore();
      }

      if (gestureState === 'erase' && transformedPoint) {
        overlay.save();
        overlay.fillStyle = 'rgba(255,255,255,0.08)';
        overlay.beginPath();
        overlay.arc(transformedPoint.x, transformedPoint.y, 36, 0, Math.PI * 2);
        overlay.fill();
        overlay.restore();
        eraseAtPoint?.(transformedPoint);
      }

      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', resize);
    };
  }, [strokes, transformedPoint, gestureState, activeColor, eraseAtPoint]);

  return (
    <>
      <canvas ref={drawRef} className="canvas-layer" />
      <canvas ref={overlayRef} className="overlay-layer" />
    </>
  );
}
