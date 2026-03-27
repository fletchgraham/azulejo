/**
 * Draw an ImageData tile repeated in an NxN grid.
 * Returns a canvas (not ImageData) for efficiency.
 */
export function createTiledCanvas(
  tile: ImageData,
  gridSize: number
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = tile.width * gridSize;
  canvas.height = tile.height * gridSize;
  const ctx = canvas.getContext('2d')!;

  // Put the tile onto a temp canvas first
  const tileCanvas = document.createElement('canvas');
  tileCanvas.width = tile.width;
  tileCanvas.height = tile.height;
  tileCanvas.getContext('2d')!.putImageData(tile, 0, 0);

  for (let row = 0; row < gridSize; row++) {
    for (let col = 0; col < gridSize; col++) {
      ctx.drawImage(tileCanvas, col * tile.width, row * tile.height);
    }
  }

  return canvas;
}
