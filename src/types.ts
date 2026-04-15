export type Point = { x: number; y: number };

export type GestureState =
  | 'idle'
  | 'draw'
  | 'erase'
  | 'pan'
  | 'color-cycle'
  | 'undo'
  | 'redo'
  | 'clear';

export type Stroke = {
  id: string;
  points: Point[];
  color: string;
  width: number;
  opacity: number;
};

export type CanvasState = {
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
  clearCanvas: () => void;
  undo: () => void;
  redo: () => void;
  setCanvasOffset: (offset: { x: number; y: number }) => void;
  togglePanel: () => void;
  setLivePoint: (point?: Point) => void;
};
