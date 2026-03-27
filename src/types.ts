export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface EdgeBrightness {
  left: number;   // -100 to +100
  right: number;
  top: number;
  bottom: number;
}

export interface EditorState {
  sourceImage: HTMLImageElement | null;
  crop: CropRect;
  edgeBrightness: EdgeBrightness;
  overlap: number;         // pixels
  blendMode: 'crossfade' | 'mirror';
  tileGridSize: number;    // 2–5
  zoom: number;
}

export type EditorAction =
  | { type: 'SET_IMAGE'; image: HTMLImageElement }
  | { type: 'SET_CROP'; crop: CropRect }
  | { type: 'SET_EDGE_BRIGHTNESS'; edge: keyof EdgeBrightness; value: number }
  | { type: 'SET_OVERLAP'; overlap: number }
  | { type: 'SET_BLEND_MODE'; mode: 'crossfade' | 'mirror' }
  | { type: 'SET_GRID_SIZE'; size: number }
  | { type: 'SET_ZOOM'; zoom: number }
  | { type: 'RESET_CROP' };

export const initialState: EditorState = {
  sourceImage: null,
  crop: { x: 0, y: 0, width: 0, height: 0 },
  edgeBrightness: { left: 0, right: 0, top: 0, bottom: 0 },
  overlap: 40,
  blendMode: 'crossfade',
  tileGridSize: 3,
  zoom: 1,
};

export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case 'SET_IMAGE':
      return {
        ...state,
        sourceImage: action.image,
        crop: { x: 0, y: 0, width: action.image.naturalWidth, height: action.image.naturalHeight },
      };
    case 'SET_CROP':
      return { ...state, crop: action.crop };
    case 'SET_EDGE_BRIGHTNESS':
      return {
        ...state,
        edgeBrightness: { ...state.edgeBrightness, [action.edge]: action.value },
      };
    case 'SET_OVERLAP':
      return { ...state, overlap: action.overlap };
    case 'SET_BLEND_MODE':
      return { ...state, blendMode: action.mode };
    case 'SET_GRID_SIZE':
      return { ...state, tileGridSize: action.size };
    case 'SET_ZOOM':
      return { ...state, zoom: action.zoom };
    case 'RESET_CROP':
      if (!state.sourceImage) return state;
      return {
        ...state,
        crop: {
          x: 0, y: 0,
          width: state.sourceImage.naturalWidth,
          height: state.sourceImage.naturalHeight,
        },
      };
    default:
      return state;
  }
}
