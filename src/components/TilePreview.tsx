import { useEffect, useRef } from 'react';

interface Props {
  tiledCanvas: HTMLCanvasElement | null;
  gridSize: number;
  tileWidth: number;
  tileHeight: number;
  showGrid: boolean;
}

export function TilePreview({ tiledCanvas, gridSize, tileWidth, tileHeight, showGrid }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !tiledCanvas) return;

    const parent = canvas.parentElement!;
    const maxW = parent.clientWidth;
    const maxH = parent.clientHeight;
    const scale = Math.min(maxW / tiledCanvas.width, maxH / tiledCanvas.height, 1);

    canvas.width = tiledCanvas.width * scale;
    canvas.height = tiledCanvas.height * scale;

    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(tiledCanvas, 0, 0, canvas.width, canvas.height);

    if (showGrid && tileWidth > 0 && tileHeight > 0) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 1;
      const tw = tileWidth * scale;
      const th = tileHeight * scale;
      for (let i = 1; i < gridSize; i++) {
        ctx.beginPath();
        ctx.moveTo(tw * i, 0);
        ctx.lineTo(tw * i, canvas.height);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, th * i);
        ctx.lineTo(canvas.width, th * i);
        ctx.stroke();
      }
    }
  }, [tiledCanvas, gridSize, tileWidth, tileHeight, showGrid]);

  if (!tiledCanvas) {
    return <div className="tile-preview-empty">Preview will appear here</div>;
  }

  return (
    <div className="tile-preview">
      <canvas ref={canvasRef} />
    </div>
  );
}
