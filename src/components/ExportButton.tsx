interface Props {
  tileData: ImageData | null;
  filename: string;
}

export function ExportButton({ tileData, filename }: Props) {
  const handleExport = () => {
    if (!tileData) return;

    const canvas = document.createElement('canvas');
    canvas.width = tileData.width;
    canvas.height = tileData.height;
    canvas.getContext('2d')!.putImageData(tileData, 0, 0);

    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const baseName = filename.replace(/\.[^.]+$/, '');
      a.download = `${baseName}-seamless-${tileData.width}x${tileData.height}.png`;
      a.href = url;
      a.click();
      URL.revokeObjectURL(url);
    }, 'image/png');
  };

  return (
    <button className="export-btn" disabled={!tileData} onClick={handleExport}>
      Export PNG
    </button>
  );
}
