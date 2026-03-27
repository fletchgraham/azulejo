import { useEffect, useRef, useState } from 'react';
import { EditorState } from '../types';
import { processImage } from '../lib/seamless';
import { createTiledCanvas } from '../lib/tiling';

/**
 * Debounced processing pipeline. Returns the current processed tile
 * and tiled preview as canvases, updated whenever state changes.
 */
export function useCanvasRenderer(state: EditorState) {
  const [tileData, setTileData] = useState<ImageData | null>(null);
  const [tiledCanvas, setTiledCanvas] = useState<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (!state.sourceImage || state.crop.width === 0 || state.crop.height === 0) {
      setTileData(null);
      setTiledCanvas(null);
      return;
    }

    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const tile = processImage(
        state.sourceImage!,
        state.crop,
        state.edgeBrightness,
        state.overlap,
        state.blendMode
      );
      setTileData(tile);
      setTiledCanvas(createTiledCanvas(tile, state.tileGridSize));
    });

    return () => cancelAnimationFrame(rafRef.current);
  }, [
    state.sourceImage,
    state.crop,
    state.edgeBrightness,
    state.overlap,
    state.blendMode,
    state.tileGridSize,
  ]);

  return { tileData, tiledCanvas };
}
