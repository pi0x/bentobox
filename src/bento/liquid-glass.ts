/**
 * Apple-style liquid glass, as a raw-pixel post-process.
 *
 * A port of Takumi's `example/liquid-glass` CPU pass (itself a port of the WGSL
 * shader, which ports the physically-based pipeline in
 * whynotmake-it/flutter_liquid_glass): a circular-arc height profile over a
 * rounded-rect SDF, Snell refraction through the surface normal, chromatic
 * aberration, and background-tinted rim lighting.
 *
 * Two differences from the upstream example, both because a bento board is many
 * panes rather than one:
 *
 * - Every card is refracted in a *single* pass over the backdrop. Chaining
 *   one pass per card would feed each card the previous card's output, so a
 *   neighbour's drop shadow would land on already-refracted glass and the board
 *   would silt up. Here each pixel picks the nearest card and reads only the
 *   pristine backdrop.
 * - It is plain ES that runs in the browser — no `node:` imports, no WebGPU.
 *   The math is per-pixel arithmetic, and a board-sized frame lands in ~100ms.
 */

export interface GlassRect {
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
  /**
   * The exponent of the corner's p-norm: 2 is a circular arc, 4 approximates
   * the squircle Takumi draws for `cornerShape: "squircle"`. The refraction has
   * to follow the same outline the card tree is clipped to, or the tint and the
   * bent light disagree about where the corner is.
   */
  cornerPower?: number;
}

const REFRACTIVE_INDEX = 1.5;
const CHROMATIC_ABERRATION = 0.3;
const LIGHT_DIRECTION_X = -0.5547;
const LIGHT_DIRECTION_Y = -0.832;
const LIGHT_INTENSITY = 0.5;
const AMBIENT_STRENGTH = 0.3;
const SATURATION = 1.15;
const GLASS_TINT_ALPHA = 0.06;

/**
 * Lengths are in *board* pixels and get multiplied by `scale`. The board is
 * rendered at half size for the live preview and double for an export, and a
 * constant in render pixels would quietly make the shadow twice as tight and
 * the rim twice as wide between the two.
 */
const FROST_BLUR = 1.6;
/** Drop shadow under each pane: how far it reaches, and how dark directly under an edge. */
const SHADOW_FALLOFF = 30;
const SHADOW_STRENGTH = 0.18;
/** Past this the shadow is under 1/255 and not worth the arithmetic. */
const SHADOW_REACH = 120;
/** The thickness at which the rim needs no help; thinner glass gets its edge boosted. */
const REFERENCE_THICKNESS = 40;

function clamp(x: number, lo: number, hi: number) {
  return Math.min(Math.max(x, lo), hi);
}

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);

  return t * t * (3 - 2 * t);
}

/**
 * Signed distance to a rounded box centred on the origin, negative inside.
 * `power` picks the norm the corner is measured in — 2 for a circular arc, more
 * for a squircle. Only a true corner pays for the `pow`s: along an edge one of
 * the two terms is zero and every norm agrees with the other one.
 */
function sdRoundedBox(px: number, py: number, bx: number, by: number, r: number, power: number) {
  const rr = Math.min(r, Math.min(bx, by));
  const qx = Math.abs(px) - bx + rr;
  const qy = Math.abs(py) - by + rr;
  const mx = Math.max(qx, 0);
  const my = Math.max(qy, 0);
  const corner =
    mx === 0 || my === 0
      ? mx + my
      : power === 2
        ? Math.hypot(mx, my)
        : (mx ** power + my ** power) ** (1 / power);

  return Math.min(Math.max(qx, qy), 0) + corner - rr;
}

/** A rect resolved into the numbers the per-pixel loop actually wants. */
interface Pane {
  centerX: number;
  centerY: number;
  halfW: number;
  halfH: number;
  radius: number;
  cornerPower: number;
}

/**
 * Refracts `panes` into `pixels` (row-major RGBA, `width * height * 4` long) and
 * returns a new buffer.
 *
 * `rects` are in the buffer's own pixels; `thickness` — the depth of the glass
 * slab — is in board pixels, and `scale` is how many buffer pixels one board
 * pixel is worth. Every other length in here is a board length too, so the same
 * board refracts the same way at any resolution.
 */
export function applyLiquidGlass(
  pixels: Uint8Array,
  width: number,
  height: number,
  rects: GlassRect[],
  thickness = 24,
  scale = 1,
): Uint8Array {
  const out = new Uint8Array(pixels);
  if (rects.length === 0 || thickness <= 0 || scale <= 0) return out;

  const slab = thickness * scale;
  const frostBlur = FROST_BLUR * scale;
  const shadowFalloff = SHADOW_FALLOFF * scale;
  const shadowReach = SHADOW_REACH * scale;

  const panes: Pane[] = rects.map((rect) => ({
    centerX: rect.x + rect.width / 2,
    centerY: rect.y + rect.height / 2,
    halfW: rect.width / 2,
    halfH: rect.height / 2,
    radius: rect.radius,
    cornerPower: rect.cornerPower ?? 2,
  }));

  const at = (index: number) => pixels[index] ?? 0;

  const sdfOf = (pane: Pane, px: number, py: number) =>
    sdRoundedBox(
      px - pane.centerX,
      py - pane.centerY,
      pane.halfW,
      pane.halfH,
      pane.radius,
      pane.cornerPower,
    );

  /** The pane this pixel belongs to: the one whose surface it is nearest. */
  const nearest = (px: number, py: number) => {
    let best = panes[0];
    let bestD = sdfOf(best, px, py);

    for (let j = 1; j < panes.length; j++) {
      const d = sdfOf(panes[j], px, py);
      if (d < bestD) {
        bestD = d;
        best = panes[j];
      }
    }

    return { pane: best, d: bestD };
  };

  // Bilinear sample of one channel, clamp-to-edge, in 0..1
  const sample = (x: number, y: number, channel: number) => {
    const fx = clamp(x - 0.5, 0, width - 1);
    const fy = clamp(y - 0.5, 0, height - 1);
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const x1 = Math.min(x0 + 1, width - 1);
    const y1 = Math.min(y0 + 1, height - 1);
    const tx = fx - x0;
    const ty = fy - y0;
    const row0 = y0 * width;
    const row1 = y1 * width;
    const a = at((row0 + x0) * 4 + channel);
    const b = at((row0 + x1) * 4 + channel);
    const c = at((row1 + x0) * 4 + channel);
    const d = at((row1 + x1) * 4 + channel);

    return (a + (b - a) * tx + (c - a + (a - b + d - c) * tx) * ty) / 255;
  };

  const blurred = (x: number, y: number, radiusPx: number, channel: number) => {
    let acc = 0;

    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        acc += sample(x + dx * radiusPx, y + dy * radiusPx, channel);
      }
    }

    return acc / 9;
  };

  // Rows and columns no pane can reach keep the backdrop verbatim.
  const minX = Math.max(0, Math.floor(Math.min(...rects.map((r) => r.x)) - shadowReach));
  const maxX = Math.min(
    width,
    Math.ceil(Math.max(...rects.map((r) => r.x + r.width)) + shadowReach),
  );
  const minY = Math.max(0, Math.floor(Math.min(...rects.map((r) => r.y)) - shadowReach));
  const maxY = Math.min(
    height,
    Math.ceil(Math.max(...rects.map((r) => r.y + r.height)) + shadowReach),
  );

  for (let y = minY; y < maxY; y++) {
    for (let x = minX; x < maxX; x++) {
      const i = (y * width + x) * 4;
      const px = x + 0.5;
      const py = y + 0.5;
      const { pane, d } = nearest(px, py);

      if (d >= 1) {
        if (d > shadowReach) continue;
        const shadow = Math.exp(-d / shadowFalloff) * SHADOW_STRENGTH;
        const k = 1 - shadow;

        out[i] = at(i) * k;
        out[i + 1] = at(i + 1) * k;
        out[i + 2] = at(i + 2) * k;
        out[i + 3] = 255;
        continue;
      }

      const h =
        d >= 0
          ? 0
          : d < -slab
            ? slab
            : Math.sqrt(Math.max(0, slab * slab - (slab + d) ** 2));

      const gx = (sdfOf(pane, px + 1, py) - sdfOf(pane, px - 1, py)) * 0.5;
      const gy = (sdfOf(pane, px, py + 1) - sdfOf(pane, px, py - 1)) * 0.5;
      const nCos = Math.max(slab + d, 0) / slab;
      const nSin = Math.sqrt(Math.max(0, 1 - nCos * nCos));
      const nLen = Math.hypot(gx * nCos, gy * nCos, nSin);
      const nx = (gx * nCos) / nLen;
      const ny = (gy * nCos) / nLen;
      const nz = nSin / nLen;

      // refract((0,0,-1), n, eta): t = eta*i + (eta*cos_i - cos_t)*n
      const eta = 1 / REFRACTIVE_INDEX;
      const cosI = nz;
      const k = 1 - eta * eta * (1 - cosI * cosI);
      const scale = eta * cosI - Math.sqrt(Math.max(0, k));
      const rx = scale * nx;
      const ry = scale * ny;
      const rz = -eta + scale * nz;

      const rayLength = (h + slab * 8) / Math.max(0.001, Math.abs(rz));
      const dispX = rx * rayLength;
      const dispY = ry * rayLength;

      const dispersion = CHROMATIC_ABERRATION * 0.5;
      const red = blurred(
        px + dispX * (1 + dispersion),
        py + dispY * (1 + dispersion),
        frostBlur,
        0,
      );
      const green = blurred(px + dispX, py + dispY, frostBlur, 1);
      const blue = blurred(
        px + dispX * (1 - dispersion),
        py + dispY * (1 - dispersion),
        frostBlur,
        2,
      );

      let r = GLASS_TINT_ALPHA + red * (1 - GLASS_TINT_ALPHA);
      let g = GLASS_TINT_ALPHA + green * (1 - GLASS_TINT_ALPHA);
      let b = GLASS_TINT_ALPHA + blue * (1 - GLASS_TINT_ALPHA);

      const luminance = 0.299 * r + 0.587 * g + 0.114 * b;

      r = clamp(luminance + (r - luminance) * SATURATION, 0, 1);
      g = clamp(luminance + (g - luminance) * SATURATION, 0, 1);
      b = clamp(luminance + (b - luminance) * SATURATION, 0, 1);

      const normalizedHeight = h / slab;
      const thicknessScale = clamp(REFERENCE_THICKNESS / Math.max(thickness, 1), 1, 4);
      const edgeThreshold = 0.8 + (0.5 - 0.8) * (1 / thicknessScale);
      const edgeFactor = 1 - smoothstep(0, edgeThreshold, normalizedHeight);

      if (edgeFactor > 0.01) {
        const nxyLen = Math.hypot(nx + 1e-5, ny);
        const ux = (nx + 1e-5) / nxyLen;
        const uy = ny / nxyLen;
        const mainLight = Math.max(0, ux * LIGHT_DIRECTION_X + uy * LIGHT_DIRECTION_Y);
        const oppositeLight = Math.max(0, -(ux * LIGHT_DIRECTION_X + uy * LIGHT_DIRECTION_Y));
        const influence = mainLight + oppositeLight * 0.8;
        const brightness = clamp(
          (influence ** 1.5 * LIGHT_INTENSITY * 3 + AMBIENT_STRENGTH * 0.5) *
            edgeFactor *
            thicknessScale *
            0.8,
          0,
          1,
        );

        const bgLuminance = 0.299 * red + 0.587 * green + 0.114 * blue;
        const inv = 1 / Math.max(bgLuminance, 0.001);
        const satR = red + (red * inv - red) * 0.8;
        const satG = green + (green * inv - green) * 0.8;
        const satB = blue + (blue * inv - blue) * 0.8;
        const colorfulness = Math.hypot(red - bgLuminance, green - bgLuminance, blue - bgLuminance);
        const colorMix = clamp(colorfulness + 0.5, 0.5, 1);
        const hr = 1 + (satR - 1) * colorMix;
        const hg = 1 + (satG - 1) * colorMix;
        const hb = 1 + (satB - 1) * colorMix;

        r += (hr - r) * brightness;
        g += (hg - g) * brightness;
        b += (hb - b) * brightness;
      }

      const shadow = Math.exp(-Math.max(d, 0) / shadowFalloff) * SHADOW_STRENGTH;
      const t = smoothstep(1, -1, d);
      const outR = (at(i) / 255) * (1 - shadow);
      const outG = (at(i + 1) / 255) * (1 - shadow);
      const outB = (at(i + 2) / 255) * (1 - shadow);

      out[i] = clamp(outR + (r - outR) * t, 0, 1) * 255;
      out[i + 1] = clamp(outG + (g - outG) * t, 0, 1) * 255;
      out[i + 2] = clamp(outB + (b - outB) * t, 0, 1) * 255;
      out[i + 3] = 255;
    }
  }

  return out;
}
