interface Props {
  overlap: number;
  maxOverlap: number;
  blendMode: 'crossfade' | 'mirror';
  onOverlapChange: (v: number) => void;
  onBlendModeChange: (m: 'crossfade' | 'mirror') => void;
}

export function BlendControls({
  overlap,
  maxOverlap,
  blendMode,
  onOverlapChange,
  onBlendModeChange,
}: Props) {
  return (
    <div className="control-group">
      <div className="slider-row">
        <label className="control-label">Overlap</label>
        <input
          type="range"
          min={0}
          max={maxOverlap}
          value={overlap}
          onChange={(e) => onOverlapChange(Number(e.target.value))}
        />
        <span className="slider-value">{overlap}px</span>
      </div>
      <div className="blend-mode-row">
        <label className="control-label">Blend</label>
        <button
          className={blendMode === 'crossfade' ? 'active' : ''}
          onClick={() => onBlendModeChange('crossfade')}
        >
          Crossfade
        </button>
        <button
          className={blendMode === 'mirror' ? 'active' : ''}
          onClick={() => onBlendModeChange('mirror')}
        >
          Mirror
        </button>
      </div>
    </div>
  );
}
