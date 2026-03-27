import { useReducer, useState, useCallback } from 'react';
import { editorReducer, initialState, EdgeBrightness } from './types';
import { useCanvasRenderer } from './hooks/useCanvasRenderer';
import { ImageDropZone } from './components/ImageDropZone';
import { CropOverlay } from './components/CropOverlay';
import { EdgeBrightnessPanel } from './components/EdgeBrightnessPanel';
import { BlendControls } from './components/BlendControls';
import { TilePreview } from './components/TilePreview';
import { ExportButton } from './components/ExportButton';
import './App.css';

function App() {
  const [state, dispatch] = useReducer(editorReducer, initialState);
  const [filename, setFilename] = useState('texture');
  const [showGrid, setShowGrid] = useState(true);
  const { tileData, tiledCanvas } = useCanvasRenderer(state);

  const maxOverlap = state.sourceImage
    ? Math.floor(Math.min(state.crop.width, state.crop.height) / 4)
    : 200;

  const handleImageLoad = useCallback((img: HTMLImageElement) => {
    dispatch({ type: 'SET_IMAGE', image: img });
  }, []);

  const handleChangeImage = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      setFilename(file.name);
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => handleImageLoad(img);
      img.src = url;
    };
    input.click();
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>Azulejo</h1>
        <span className="subtitle">Seamless Texture Editor</span>
      </header>

      {!state.sourceImage ? (
        <ImageDropZone onImageLoad={handleImageLoad} />
      ) : (
        <>
          <div className="workspace">
            <div className="panel source-panel">
              <h2>Source</h2>
              <CropOverlay
                image={state.sourceImage}
                crop={state.crop}
                onCropChange={(crop) => dispatch({ type: 'SET_CROP', crop })}
                onResetCrop={() => dispatch({ type: 'RESET_CROP' })}
              />
              <button className="change-image-btn" onClick={handleChangeImage}>
                Change Image
              </button>
            </div>

            <div className="panel preview-panel">
              <h2>
                Tile Preview ({state.tileGridSize}x{state.tileGridSize})
                <label className="grid-toggle">
                  <input
                    type="checkbox"
                    checked={showGrid}
                    onChange={(e) => setShowGrid(e.target.checked)}
                  />
                  Grid
                </label>
              </h2>
              <TilePreview
                tiledCanvas={tiledCanvas}
                gridSize={state.tileGridSize}
                tileWidth={state.crop.width}
                tileHeight={state.crop.height}
                showGrid={showGrid}
              />
            </div>
          </div>

          <div className="controls">
            <EdgeBrightnessPanel
              brightness={state.edgeBrightness}
              onChange={(edge: keyof EdgeBrightness, value: number) =>
                dispatch({ type: 'SET_EDGE_BRIGHTNESS', edge, value })
              }
            />

            <BlendControls
              overlap={state.overlap}
              maxOverlap={maxOverlap}
              blendMode={state.blendMode}
              onOverlapChange={(v) => dispatch({ type: 'SET_OVERLAP', overlap: v })}
              onBlendModeChange={(m) => dispatch({ type: 'SET_BLEND_MODE', mode: m })}
            />

            <div className="control-group">
              <label className="control-label">Grid Size</label>
              <div className="grid-size-btns">
                {[2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    className={state.tileGridSize === n ? 'active' : ''}
                    onClick={() => dispatch({ type: 'SET_GRID_SIZE', size: n })}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <ExportButton tileData={tileData} filename={filename} />
          </div>
        </>
      )}
    </div>
  );
}

export default App;
