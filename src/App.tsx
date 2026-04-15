import { useEffect, useMemo, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Canvas from './components/Canvas';
import FilePanel from './components/FilePanel';
import useCanvasStore from './store/canvasStore';
import useHandTracking from './hooks/useHandTracking';
import useGestureClassifier from './hooks/useGestureClassifier';

function App() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const { landmarks, handedness, ready, error } = useHandTracking(videoRef);
  const {
    gestureState,
    brushSize,
    activeColor,
    canvasOffset,
    livePoint,
    setGestureState,
    setBrushSize,
    setActiveColor,
    setCanvasOffset,
    togglePanel
  } = useCanvasStore((state) => ({
    gestureState: state.gestureState,
    brushSize: state.brushSize,
    activeColor: state.activeColor,
    canvasOffset: state.canvasOffset,
    livePoint: state.livePoint,
    setGestureState: state.setGestureState,
    setBrushSize: state.setBrushSize,
    setActiveColor: state.setActiveColor,
    setCanvasOffset: state.setCanvasOffset,
    togglePanel: state.togglePanel
  }));

  const classifier = useGestureClassifier({ landmarks, handedness, onUpdate: setGestureState, onBrushSize: setBrushSize, onColor: setActiveColor });

  // Debug logging
  useEffect(() => {
    console.log('App state:', { gestureState, ready, error, landmarks: landmarks.length });
  }, [gestureState, ready, error, landmarks]);

  const buttonLabel = useMemo(() => {
    if (!ready) return 'Preparing camera';
    return 'File panel';
  }, [ready]);

  return (
    <div className="app-shell">
      <div className="camera-layer">
        <video ref={videoRef} autoPlay muted playsInline />
        {!ready && (
          <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', color: 'white', fontSize: '24px', textAlign: 'center', zIndex: 10, background: 'rgba(0,0,0,0.7)', padding: '20px', borderRadius: '10px' }}>
            <div>Loading camera...</div>
            {error && <div style={{ color: '#ff6b6b', marginTop: '10px', fontSize: '16px' }}>Error: {error}</div>}
            <div style={{ fontSize: '16px', marginTop: '10px', color: '#ccc' }}>
              Make sure to allow camera permissions when prompted.
            </div>
          </div>
        )}
      </div>
      <div className="canvas-stack">
        <Canvas
          videoRef={videoRef}
          landmarks={landmarks}
          gestureState={classifier}
          brushSize={brushSize}
          activeColor={activeColor}
          canvasOffset={canvasOffset}
          setCanvasOffset={setCanvasOffset}
        />
      </div>

      <div className="control-bar">
        <button className="panel-toggle" onClick={togglePanel} disabled={!ready}>
          {buttonLabel}
        </button>
      </div>

      <AnimatePresence>
        <FilePanel key="file-panel" />
      </AnimatePresence>

      {livePoint ? (
        <motion.div
          className="cursor-ring"
          animate={{
            left: livePoint.x,
            top: livePoint.y,
            scale: gestureState === 'draw' ? 1.2 : gestureState === 'erase' ? 1.0 : 0.8,
            backgroundColor: gestureState === 'draw' ? 'rgba(75, 139, 255, 0.3)' : gestureState === 'erase' ? 'rgba(255, 255, 255, 0.3)' : 'rgba(255, 255, 255, 0.2)'
          }}
          transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        />
      ) : null}

      <div className="status-chip">Mode: {gestureState}</div>
      {error && <div className="status-chip error-chip">Camera error: {error}</div>}
    </div>
  );
}

export default App;
