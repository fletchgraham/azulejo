# Seamless Fabric Texture Editor — CLAUDE.md

## Purpose

A browser-based React app for converting photos of fabric bolts into seamless tileable textures. The user drops in a messy photo (tape measure visible, bolt edges, uneven lighting) and interactively crops, adjusts edge brightness, controls blend/overlap, and previews the tiling result — all in realtime.

This is a tool for a 3D visualization artist who needs production-quality fabric textures for Blender renders. Speed and manual control matter more than AI magic. The user wants to see exactly what's happening and dial it in.

## Core Workflow

1. **Drop/upload** a photo (typically a fabric bolt shot, may include tape measure, table edges, etc.)
2. **Crop** to isolate the usable fabric area — interactive rectangle with drag handles
3. **Adjust per-edge brightness** to compensate for uneven lighting across the swatch (left/right/top/bottom independently)
4. **Set overlap width** — how many pixels of each edge participate in the blend zone
5. **Set blend mode** — crossfade (alpha gradient) or mirror-blend
6. **Preview tiling** in realtime as a 3x3 (or NxN) grid of the tile repeating
7. **Export** the final seamless tile as PNG

## Architecture

- **React + TypeScript** (Vite)
- **HTML Canvas** for all image processing — no server, no heavy deps
- All processing runs client-side in the browser
- Single-page app, no routing needed
- State management: `useReducer` for the editor state, React context if needed

## File Structure

```
src/
  App.tsx                  # Layout shell: left panel (controls) + right panel (canvas)
  components/
    ImageDropZone.tsx      # Drag-and-drop / file picker for source image
    CropOverlay.tsx        # Interactive crop rectangle rendered on canvas
    EdgeBrightnessPanel.tsx # Four sliders: left, right, top, bottom edge brightness
    BlendControls.tsx      # Overlap width slider + blend mode toggle
    TilePreview.tsx        # NxN tiled preview canvas
    ExportButton.tsx       # Renders final tile to offscreen canvas → PNG download
  hooks/
    useCanvasRenderer.ts   # Core rendering pipeline — takes state, draws to canvas
    useImageLoader.ts      # Handles file drop → HTMLImageElement → ImageData
  lib/
    seamless.ts            # Pure functions: crop, edge brightness gradient, blend/overlap
    tiling.ts              # Takes a tile ImageData, returns NxN tiled ImageData
  types.ts                 # Shared types
```

## State Shape

```typescript
interface EditorState {
  sourceImage: HTMLImageElement | null;
  crop: { x: number; y: number; width: number; height: number }; // pixels in source image space
  edgeBrightness: {
    left: number;   // -100 to +100, 0 = no change
    right: number;
    top: number;
    bottom: number;
  };
  overlap: number;         // pixels, 0 to ~25% of tile dimension
  blendMode: 'crossfade' | 'mirror';
  tileGridSize: number;    // 2–5, default 3
  zoom: number;            // preview zoom level
}
```

## Algorithm Detail — `seamless.ts`

### Step 1: Crop
Straightforward — extract the crop rect from the source image into a new ImageData.

### Step 2: Per-Edge Brightness Gradient
For each edge (left, right, top, bottom):
- Create a linear gradient mask from the edge inward, depth = `overlap` pixels
- The gradient goes from `edgeBrightness[side]` adjustment at the edge to 0 (no adjustment) at the inner boundary
- Apply as a multiplicative brightness adjustment per pixel in that gradient zone
- Corner zones where two gradients overlap: multiply both adjustments together

Implementation: iterate over pixels in the overlap zone, compute a `t` value (0.0 at edge → 1.0 at inner boundary), compute brightness multiplier as `1.0 + (brightnessValue / 100) * (1.0 - t)`. Multiply each RGB channel by this value, clamp to 0–255.

### Step 3: Overlap Blend (make seamless)
Two modes:

**Crossfade mode:**
- Split the tile into overlapping strips at each edge
- For horizontal seamlessness: take the left `overlap` pixels and the right `overlap` pixels
- Create a new tile where the overlap zones are alpha-blended with a linear gradient (left edge fades out, right edge fades in)
- Same for vertical
- The tile dimensions shrink by `overlap` pixels on each blended axis (or keep original size and fold the edges inward)

Concrete approach — the "offset + blend" method:
1. Offset the cropped image by 50% in X and Y (so seams are now in the center)
2. Apply a soft blend (gaussian or linear gradient) across a horizontal band of height=`overlap` at the vertical center, and a vertical band of width=`overlap` at the horizontal center
3. This erases the seam. The resulting image tiles seamlessly.
4. Offset back (or don't — the tile is seamless regardless of offset)

**Mirror mode:**
- Instead of crossfade, mirror-flip the overlap zone so edges match by reflection
- Creates a kaleidoscope-like pattern at boundaries — works well for organic fabrics, not great for directional patterns
- Implementation: for the overlap zone, blend between the original pixels and horizontally/vertically flipped pixels using a linear gradient weight

### Step 4: Tile Preview
Take the processed tile and draw it NxN on a preview canvas. No extra processing needed — if Step 3 worked, the seams should be invisible.

## UI Layout

```
┌─────────────────────────────────────────────────────┐
│  [Drop image here / Browse]                         │
├──────────────────────┬──────────────────────────────┤
│                      │                              │
│   Source + Crop      │     Tile Preview (3×3)       │
│   (interactive       │     (updates realtime)       │
│    canvas)           │                              │
│                      │                              │
├──────────────────────┴──────────────────────────────┤
│  Edge Brightness:  L [---slider---]  R [---slider--]│
│                    T [---slider---]  B [---slider--]│
│  Overlap:          [---slider---] px                │
│  Blend Mode:       [Crossfade] [Mirror]             │
│  Grid Size:        [2] [3] [4] [5]                  │
│                                    [Export PNG]      │
└─────────────────────────────────────────────────────┘
```

- Source canvas on left shows the uploaded image with a draggable/resizable crop rectangle overlay
- Tile preview on right shows the processed tile repeating in a grid
- Controls along the bottom — all sliders update preview in realtime
- Subtle grid lines on the tile preview to show tile boundaries (toggleable)

## Crop Interaction

- Drag anywhere inside the crop rect to move it
- Drag corner handles to resize (free aspect or shift-constrain to square)
- Drag edge handles to resize one axis
- Double-click to reset crop to full image
- Crop rect should have a semi-transparent dark overlay outside the selected area
- Show pixel dimensions of the crop region

## Performance Considerations

- Debounce slider changes by ~16ms (requestAnimationFrame) to avoid processing on every pixel of slider drag
- For large images (>4K), process at a reduced resolution for the preview and only compute full-res on export
- Use `OffscreenCanvas` or web workers for the blend computation if it becomes laggy
- The tile preview canvas should be sized to fit the viewport, not to the full NxN pixel resolution — scale down for display

## Export

- Render the final processed tile at full crop resolution to an offscreen canvas
- `canvas.toBlob('image/png')` → trigger download
- Filename: `{original-filename}-seamless-{width}x{height}.png`
- Optional: also export a 2x2 tiled proof image alongside

## Stretch Goals (not MVP, but worth noting)

- **Rotation/skew correction** — if the fabric photo is slightly angled, a rotation slider to straighten it before cropping
- **Color correction** — white balance / saturation / contrast adjustments on the whole tile
- **Normal map generation** — convert the albedo tile to a simple normal map using Sobel filter (pure canvas math)
- **Drag to pan + scroll to zoom** on both canvases
- **Undo/redo** stack on the editor state
- **Presets** — save/load overlap + brightness settings for consistent processing across a set of fabric photos
- **Side-by-side compare** — toggle between "raw crop" and "processed seamless" on the preview

## Dependencies

Keep it minimal:
- `react`, `react-dom` (obviously)
- `vite` for build
- No image processing libraries — everything is raw Canvas API / ImageData manipulation
- Consider `zustand` instead of useReducer if state gets complex, but start without it

## Key Principles

- **No AI, no server** — this is a deterministic image processing tool. The user is the intelligence.
- **Realtime feedback** — every parameter change should reflect in the preview within one frame if possible
- **Pixel-accurate** — the export must be exactly what the preview shows (just at full resolution)
- **Simple > clever** — crossfade blending is boring but predictable. That's the point.

