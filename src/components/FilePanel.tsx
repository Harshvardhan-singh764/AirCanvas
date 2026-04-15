import { useState } from 'react';
import { motion } from 'framer-motion';
import useCanvasStore from '../store/canvasStore';

const saveCanvasAsPNG = async () => {
  const canvas = document.querySelector<HTMLCanvasElement>('.canvas-layer');
  if (!canvas) return;
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) return;
  const handle = await (window as any).showSaveFilePicker?.({
    suggestedName: 'aircanvas.png',
    types: [{ description: 'PNG image', accept: { 'image/png': ['.png'] } }]
  });
  if (!handle) return;
  const writable = await handle.createWritable();
  await writable.write(blob);
  await writable.close();
};

const saveStrokeData = async (data: unknown) => {
  const handle = await (window as any).showSaveFilePicker?.({
    suggestedName: 'aircanvas.json',
    types: [{ description: 'JSON data', accept: { 'application/json': ['.json'] } }]
  });
  if (!handle) return;
  const writable = await handle.createWritable();
  await writable.write(JSON.stringify(data, null, 2));
  await writable.close();
};

export default function FilePanel() {
  const [files, setFiles] = useState<string[]>([]);
  const { panelOpen, togglePanel, strokes, activeColor, brushSize, clearCanvas, undo, redo } = useCanvasStore((state) => ({
    panelOpen: state.panelOpen,
    togglePanel: state.togglePanel,
    strokes: state.strokes,
    activeColor: state.activeColor,
    brushSize: state.brushSize,
    clearCanvas: state.clearCanvas,
    undo: state.undo,
    redo: state.redo
  }));

  const openFolder = async () => {
    try {
      const directory = await (window as any).showDirectoryPicker();
      const entries: string[] = [];
      for await (const [name] of directory) {
        if (name.endsWith('.png') || name.endsWith('.json')) {
          entries.push(name);
        }
      }
      setFiles(entries);
    } catch (e) {
      console.warn('Folder picker canceled', e);
    }
  };

  return (
    <motion.aside
      className="panel-shell"
      initial={{ x: '100%' }}
      animate={{ x: panelOpen ? 0 : '100%' }}
      exit={{ x: '100%' }}
      transition={{ type: 'spring', stiffness: 300, damping: 28 }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>File Panel</h2>
        <button onClick={togglePanel} className="action-button" style={{ width: 'auto' }}>
          Close
        </button>
      </div>
      <label>Brush color</label>
      <input type="color" value={activeColor} onChange={(event) => useCanvasStore.getState().setActiveColor(event.target.value)} />
      <label>Brush size</label>
      <input
        type="range"
        min="2"
        max="24"
        value={brushSize}
        onChange={(event) => useCanvasStore.getState().setBrushSize(Number(event.target.value))}
      />
      <button className="action-button" onClick={() => { clearCanvas(); }}>
        New file
      </button>
      <button className="action-button" onClick={openFolder}>
        Open folder
      </button>
      <button className="action-button" onClick={saveCanvasAsPNG}>
        Save PNG
      </button>
      <button className="action-button" onClick={() => saveStrokeData({ strokes, activeColor, brushSize })}>
        Save JSON
      </button>
      <button className="action-button" onClick={undo}>
        Undo
      </button>
      <button className="action-button" onClick={redo}>
        Redo
      </button>

      <div className="file-list">
        {files.length ? (
          files.map((file) => (
            <div key={file} className="file-item">
              <span>{file}</span>
            </div>
          ))
        ) : (
          <div className="file-item">No folder files loaded.</div>
        )}
      </div>
    </motion.aside>
  );
}
