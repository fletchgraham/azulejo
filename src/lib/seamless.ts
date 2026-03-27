import { CropRect, EdgeBrightness } from '../types';

/**
 * Crop an image to the given rectangle.
 */
export function cropImage(
  source: HTMLImageElement,
  crop: CropRect
): ImageData {
  const canvas = document.createElement('canvas');
  canvas.width = crop.width;
  canvas.height = crop.height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(source, crop.x, crop.y, crop.width, crop.height, 0, 0, crop.width, crop.height);
  return ctx.getImageData(0, 0, crop.width, crop.height);
}

/**
 * Apply per-edge brightness gradients to an ImageData (mutates in place).
 * Each edge has a gradient zone of `overlap` pixels that fades from the
 * brightness adjustment at the edge to no adjustment at the inner boundary.
 */
export function applyEdgeBrightness(
  imageData: ImageData,
  brightness: EdgeBrightness,
  overlap: number
): ImageData {
  const { width, height, data } = imageData;
  const ov = Math.min(overlap, Math.floor(Math.min(width, height) / 2));

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let multiplier = 1.0;

      // Left edge
      if (x < ov && brightness.left !== 0) {
        const t = x / ov; // 0 at edge, 1 at inner boundary
        multiplier *= 1.0 + (brightness.left / 100) * (1.0 - t);
      }
      // Right edge
      if (x >= width - ov && brightness.right !== 0) {
        const t = (width - 1 - x) / ov;
        multiplier *= 1.0 + (brightness.right / 100) * (1.0 - t);
      }
      // Top edge
      if (y < ov && brightness.top !== 0) {
        const t = y / ov;
        multiplier *= 1.0 + (brightness.top / 100) * (1.0 - t);
      }
      // Bottom edge
      if (y >= height - ov && brightness.bottom !== 0) {
        const t = (height - 1 - y) / ov;
        multiplier *= 1.0 + (brightness.bottom / 100) * (1.0 - t);
      }

      if (multiplier !== 1.0) {
        const i = (y * width + x) * 4;
        data[i] = Math.min(255, Math.max(0, Math.round(data[i] * multiplier)));
        data[i + 1] = Math.min(255, Math.max(0, Math.round(data[i + 1] * multiplier)));
        data[i + 2] = Math.min(255, Math.max(0, Math.round(data[i + 2] * multiplier)));
      }
    }
  }

  return imageData;
}

/**
 * Make the image tile seamlessly using the "offset + blend" method.
 *
 * Crossfade: offset by 50%, then blend seams in the center with a linear gradient.
 * Mirror: offset by 50%, then mirror-blend the seam zones.
 */
export function makeSeamless(
  imageData: ImageData,
  overlap: number,
  mode: 'crossfade' | 'mirror'
): ImageData {
  const { width, height } = imageData;
  const ov = Math.min(overlap, Math.floor(Math.min(width, height) / 4));
  if (ov === 0) return imageData;

  // Step 1: Offset by 50% so seams land in the center
  const offset = offsetImage(imageData, Math.floor(width / 2), Math.floor(height / 2));
  const data = offset.data;

  // Step 2: Blend the horizontal seam (vertical band at center)
  const cx = Math.floor(width / 2);
  for (let y = 0; y < height; y++) {
    for (let dx = -ov; dx <= ov; dx++) {
      const x = ((cx + dx) % width + width) % width;
      const t = (dx + ov) / (2 * ov); // 0..1 across the blend zone
      const i = (y * width + x) * 4;

      if (mode === 'crossfade') {
        // Blend with the pixel from the opposite half
        const mirrorX = ((x + Math.floor(width / 2)) % width);
        const mi = (y * width + mirrorX) * 4;
        // Weighted average — at center of blend, 50/50
        // We're blending the seam, so we smooth between neighbors
        // Use a simple approach: blend current pixel toward its horizontal neighbor
        const leftX = ((x - 1) % width + width) % width;
        const rightX = ((x + 1) % width + width) % width;
        const li = (y * width + leftX) * 4;
        const ri = (y * width + rightX) * 4;
        const w1 = 1.0 - Math.abs(t - 0.5) * 2; // peaks at center
        for (let c = 0; c < 3; c++) {
          const avg = (data[li + c] + data[ri + c]) / 2;
          data[i + c] = Math.round(data[i + c] * (1 - w1 * 0.5) + avg * (w1 * 0.5));
        }
      } else {
        // Mirror mode: blend with horizontally mirrored pixel
        const mirrorLocalX = cx - dx;
        const mx = ((mirrorLocalX) % width + width) % width;
        const mi = (y * width + mx) * 4;
        const weight = 0.5 - Math.abs(t - 0.5); // 0 at edges, 0.5 at center
        for (let c = 0; c < 3; c++) {
          data[i + c] = Math.round(data[i + c] * (1 - weight) + data[mi + c] * weight);
        }
      }
    }
  }

  // Step 3: Blend the vertical seam (horizontal band at center)
  const cy = Math.floor(height / 2);
  for (let x = 0; x < width; x++) {
    for (let dy = -ov; dy <= ov; dy++) {
      const y = ((cy + dy) % height + height) % height;
      const t = (dy + ov) / (2 * ov);
      const i = (y * width + x) * 4;

      if (mode === 'crossfade') {
        const topY = ((y - 1) % height + height) % height;
        const botY = ((y + 1) % height + height) % height;
        const ti = (topY * width + x) * 4;
        const bi = (botY * width + x) * 4;
        const w1 = 1.0 - Math.abs(t - 0.5) * 2;
        for (let c = 0; c < 3; c++) {
          const avg = (data[ti + c] + data[bi + c]) / 2;
          data[i + c] = Math.round(data[i + c] * (1 - w1 * 0.5) + avg * (w1 * 0.5));
        }
      } else {
        const mirrorLocalY = cy - dy;
        const my = ((mirrorLocalY) % height + height) % height;
        const mi = (my * width + x) * 4;
        const weight = 0.5 - Math.abs(t - 0.5);
        for (let c = 0; c < 3; c++) {
          data[i + c] = Math.round(data[i + c] * (1 - weight) + data[mi + c] * weight);
        }
      }
    }
  }

  return offset;
}

/**
 * Offset (circular shift) an ImageData by (dx, dy) pixels.
 */
function offsetImage(imageData: ImageData, dx: number, dy: number): ImageData {
  const { width, height, data } = imageData;
  const result = new ImageData(width, height);
  const out = result.data;

  for (let y = 0; y < height; y++) {
    const srcY = ((y - dy) % height + height) % height;
    for (let x = 0; x < width; x++) {
      const srcX = ((x - dx) % width + width) % width;
      const si = (srcY * width + srcX) * 4;
      const di = (y * width + x) * 4;
      out[di] = data[si];
      out[di + 1] = data[si + 1];
      out[di + 2] = data[si + 2];
      out[di + 3] = data[si + 3];
    }
  }

  return result;
}

/**
 * Full processing pipeline: crop -> edge brightness -> make seamless.
 */
export function processImage(
  source: HTMLImageElement,
  crop: CropRect,
  brightness: EdgeBrightness,
  overlap: number,
  blendMode: 'crossfade' | 'mirror'
): ImageData {
  let data = cropImage(source, crop);
  data = applyEdgeBrightness(data, brightness, overlap);
  data = makeSeamless(data, overlap, blendMode);
  return data;
}
