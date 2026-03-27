import { useRef, useState } from 'react';
import { useImageLoader } from '../hooks/useImageLoader';

interface Props {
  onImageLoad: (img: HTMLImageElement) => void;
}

export function ImageDropZone({ onImageLoad }: Props) {
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { handleDrop, handleFileInput } = useImageLoader(onImageLoad);

  return (
    <div
      className={`drop-zone ${dragOver ? 'drag-over' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => { handleDrop(e); setDragOver(false); }}
      onClick={() => inputRef.current?.click()}
    >
      <p>Drop an image here or click to browse</p>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleFileInput}
      />
    </div>
  );
}
