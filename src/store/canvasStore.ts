import { create } from 'zustand';
import { GestureState, Point, Stroke } from '../types';

type CanvasStoreState = {
  strokes: Stroke[];
  history: Stroke[][];
  redoStack: Stroke[][];
  activeColor: string;
  brushSize: number;
  gestureState: GestureState;
  canvasOffset: { x: number; y: number };
  panelOpen: boolean;
  livePoint?: Point;
  setActiveColor: (color: string) => void;
  setBrushSize: (size: number) => void;
  setGestureState: (state: GestureState) => void;
  addStroke: (stroke: Stroke) => void;
  updateLiveStroke: (point: Point) => void;
  finishStroke: () => void;
  eraseAtPoint: (point: Point) => void;
  clearCanvas: () => void;
  undo: () => void;
  redo: () => void;
  setCanvasOffset: (offset: { x: number; y: number }) => void;
  togglePanel: () => void;
  setLivePoint: (point?: Point) => void;
};

const useCanvasStore = create<CanvasStoreState>((set, get) => ({
  strokes: [],
  history: [],
  redoStack: [],
  activeColor: '#4b8bff',
  brushSize: 6,
  gestureState: 'idle',
  canvasOffset: { x: 0, y: 0 },
  panelOpen: false,
  livePoint: undefined,
  setActiveColor: (color) => set({ activeColor: color }),
  setBrushSize: (size) => set({ brushSize: size }),
  setGestureState: (gestureState) => set({ gestureState }),
  addStroke: (stroke) =>
    set((state) => ({
      strokes: [...state.strokes, stroke],
      history: [...state.history, state.strokes],
      redoStack: []
    })),
  updateLiveStroke: (point) =>
    set((state) => {
      const strokes = [...state.strokes];
      const last = strokes[strokes.length - 1];
      if (!last) return {};
      last.points = [...last.points, point];
      return { strokes };
    }),
  finishStroke: () =>
    set((state) => ({
      history: [...state.history, state.strokes],
      redoStack: []
    })),
  eraseAtPoint: (point) =>
    set((state) => ({
      strokes: state.strokes.filter((stroke) => {
        return !stroke.points.some((p) => {
          const dx = p.x - point.x;
          const dy = p.y - point.y;
          return Math.sqrt(dx * dx + dy * dy) < 36;
        });
      }),
      history: [...state.history, state.strokes],
      redoStack: []
    })),
  clearCanvas: () =>
    set((state) => ({
      history: [...state.history, state.strokes],
      strokes: [],
      redoStack: []
    })),
  undo: () =>
    set((state) => {
      const history = [...state.history];
      if (history.length === 0) return {};
      const previous = history.pop()!;
      return {
        strokes: previous,
        history,
        redoStack: [...state.redoStack, state.strokes]
      };
    }),
  redo: () =>
    set((state) => {
      const redoStack = [...state.redoStack];
      if (redoStack.length === 0) return {};
      const next = redoStack.pop()!;
      return {
        strokes: next,
        history: [...state.history, state.strokes],
        redoStack
      };
    }),
  setCanvasOffset: (canvasOffset) => set({ canvasOffset }),
  togglePanel: () => set((state) => ({ panelOpen: !state.panelOpen })),
  setLivePoint: (livePoint) => set({ livePoint })
}));

export default useCanvasStore;
