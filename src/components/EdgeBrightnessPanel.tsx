import { EdgeBrightness } from '../types';

interface Props {
  brightness: EdgeBrightness;
  onChange: (edge: keyof EdgeBrightness, value: number) => void;
}

const edges: { key: keyof EdgeBrightness; label: string }[] = [
  { key: 'left', label: 'L' },
  { key: 'right', label: 'R' },
  { key: 'top', label: 'T' },
  { key: 'bottom', label: 'B' },
];

export function EdgeBrightnessPanel({ brightness, onChange }: Props) {
  return (
    <div className="control-group">
      <label className="control-label">Edge Brightness</label>
      <div className="edge-sliders">
        {edges.map(({ key, label }) => (
          <div key={key} className="slider-row">
            <span className="slider-label">{label}</span>
            <input
              type="range"
              min={-100}
              max={100}
              value={brightness[key]}
              onChange={(e) => onChange(key, Number(e.target.value))}
            />
            <span className="slider-value">{brightness[key]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
