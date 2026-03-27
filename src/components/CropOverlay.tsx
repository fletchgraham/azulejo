import { useRef, useEffect, useCallback, useState } from 'react';
import { CropRect } from '../types';

interface Props {
  image: HTMLImageElement;
  crop: CropRect;
  onCropChange: (crop: CropRect) => void;
  onResetCrop: () => void;
}

type DragMode =
  | null
  | 'move'
  | 'nw' | 'ne' | 'sw' | 'se'
  | 'n' | 's' | 'e' | 'w';

const HANDLE_SIZE = 8;

export function CropOverlay({ image, crop, onCropChange, onResetCrop }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dragMode, setDragMode] = useState<DragMode>(null);
  const dragStart = useRef({ x: 0, y: 0, crop: { ...crop } });
  const [scale, setScale] = useState(1);

  // Fit image to canvas container
  const updateScale = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement!;
    const maxW = parent.clientWidth;
    const maxH = parent.clientHeight;
    const s = Math.min(maxW / image.naturalWidth, maxH / image.naturalHeight, 1);
    setScale(s);
    canvas.width = image.naturalWidth * s;
    canvas.height = image.naturalHeight * s;
  }, [image]);

  useEffect(() => {
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, [updateScale]);

  // Draw
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(image, 0, 0, w, h);

    // Darken outside crop
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    const cx = crop.x * scale;
    const cy = crop.y * scale;
    const cw = crop.width * scale;
    const ch = crop.height * scale;

    // Top
    ctx.fillRect(0, 0, w, cy);
    // Bottom
    ctx.fillRect(0, cy + ch, w, h - cy - ch);
    // Left
    ctx.fillRect(0, cy, cx, ch);
    // Right
    ctx.fillRect(cx + cw, cy, w - cx - cw, ch);

    // Crop border
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx, cy, cw, ch);

    // Handles
    ctx.fillStyle = '#fff';
    const handles = getHandlePositions(cx, cy, cw, ch);
    for (const pos of Object.values(handles)) {
      ctx.fillRect(pos.x - HANDLE_SIZE / 2, pos.y - HANDLE_SIZE / 2, HANDLE_SIZE, HANDLE_SIZE);
    }

    // Dimensions label
    ctx.fillStyle = '#fff';
    ctx.font = '12px monospace';
    ctx.fillText(`${Math.round(crop.width)} x ${Math.round(crop.height)}`, cx + 4, cy - 4);
  }, [image, crop, scale]);

  function getHandlePositions(cx: number, cy: number, cw: number, ch: number) {
    return {
      nw: { x: cx, y: cy },
      ne: { x: cx + cw, y: cy },
      sw: { x: cx, y: cy + ch },
      se: { x: cx + cw, y: cy + ch },
      n: { x: cx + cw / 2, y: cy },
      s: { x: cx + cw / 2, y: cy + ch },
      w: { x: cx, y: cy + ch / 2 },
      e: { x: cx + cw, y: cy + ch / 2 },
    };
  }

  function hitTest(mx: number, my: number): DragMode {
    const cx = crop.x * scale;
    const cy = crop.y * scale;
    const cw = crop.width * scale;
    const ch = crop.height * scale;
    const handles = getHandlePositions(cx, cy, cw, ch);

    for (const [key, pos] of Object.entries(handles)) {
      if (Math.abs(mx - pos.x) < HANDLE_SIZE && Math.abs(my - pos.y) < HANDLE_SIZE) {
        return key as DragMode;
      }
    }

    if (mx >= cx && mx <= cx + cw && my >= cy && my <= cy + ch) {
      return 'move';
    }

    return null;
  }

  const getMousePos = (e: React.MouseEvent) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    const pos = getMousePos(e);
    const mode = hitTest(pos.x, pos.y);
    if (mode) {
      setDragMode(mode);
      dragStart.current = { x: pos.x, y: pos.y, crop: { ...crop } };
      e.preventDefault();
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragMode) return;
    const pos = getMousePos(e);
    const dx = (pos.x - dragStart.current.x) / scale;
    const dy = (pos.y - dragStart.current.y) / scale;
    const sc = dragStart.current.crop;
    const imgW = image.naturalWidth;
    const imgH = image.naturalHeight;

    let newCrop = { ...sc };

    if (dragMode === 'move') {
      newCrop.x = Math.max(0, Math.min(imgW - sc.width, sc.x + dx));
      newCrop.y = Math.max(0, Math.min(imgH - sc.height, sc.y + dy));
    } else {
      // Resize handles
      if (dragMode.includes('w')) {
        const newX = Math.max(0, Math.min(sc.x + sc.width - 20, sc.x + dx));
        newCrop.width = sc.width + (sc.x - newX);
        newCrop.x = newX;
      }
      if (dragMode.includes('e')) {
        newCrop.width = Math.max(20, Math.min(imgW - sc.x, sc.width + dx));
      }
      if (dragMode.includes('n')) {
        const newY = Math.max(0, Math.min(sc.y + sc.height - 20, sc.y + dy));
        newCrop.height = sc.height + (sc.y - newY);
        newCrop.y = newY;
      }
      if (dragMode.includes('s')) {
        newCrop.height = Math.max(20, Math.min(imgH - sc.y, sc.height + dy));
      }
    }

    onCropChange(newCrop);
  };

  const handleMouseUp = () => setDragMode(null);

  return (
    <div className="crop-container">
      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onDoubleClick={onResetCrop}
        style={{ cursor: dragMode ? 'grabbing' : 'crosshair' }}
      />
    </div>
  );
}
