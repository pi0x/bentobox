import { render } from "takumi-js";
import { Bitmap } from "takumi-js/helpers/jsx";
import type { ReactElement } from "react";
import { boardBackground } from "./BentoCanvas";
import { cardRects } from "./layout";
import { applyLiquidGlass, type GlassRect } from "./liquid-glass";
import type { BentoConfig } from "./types";

/**
 * The liquid-glass pass, wired to a board.
 *
 * Three steps, the same ones Takumi's own `example/liquid-glass` takes:
 *
 * 1. Render the board's backdrop — and nothing else — to raw RGBA.
 * 2. Refract every card's rect into those pixels (`liquid-glass.ts`).
 * 3. Hand the result back as an image for `BentoCanvas` to sit its text on.
 *
 * Step 3 is why this is separate from the export path: the live preview needs
 * the same pixels as a `<img>` rather than a Takumi node, and both want them
 * built the same way.
 */

/** Raw pixels plus the size they are in, which is Takumi's `RgbaImage`. */
export interface GlassImage {
  width: number;
  height: number;
  data: Uint8Array;
}

/**
 * How deep the slab is, in board pixels. Tied to the corner radius because that
 * is what says how chunky the pane is meant to look: a tight 8px control reads
 * as a thin sheet, a 26px widget as a slab you could pick up.
 */
function slabThickness(config: BentoConfig): number {
  return Math.min(30, Math.max(9, config.radius * 0.85));
}

/** Every card as a pane, in the pixels of a `scale`× render. */
export function glassRects(config: BentoConfig, scale = 1): GlassRect[] {
  const cornerPower = config.cornerShape === "squircle" ? 4 : 2;

  return cardRects(config, scale).map((rect) => ({
    x: rect.x,
    y: rect.y,
    width: rect.width,
    height: rect.height,
    radius: config.radius * scale,
    cornerPower,
  }));
}

/**
 * The board's backdrop with every card refracted into it, at `scale`× the
 * board's own size.
 */
export async function glassBackdrop(config: BentoConfig, scale = 1): Promise<GlassImage> {
  const width = Math.round(config.width * scale);
  const height = Math.round(config.height * scale);

  const backdrop = (
    <div
      style={{
        width: config.width,
        height: config.height,
        display: "flex",
        background: boardBackground(config),
      }}
    />
  );

  // `width`/`height` are output pixels and `devicePixelRatio` scales the board's
  // CSS pixels into them — the same pairing the raster export uses.
  const raw = await render(backdrop, {
    width,
    height,
    format: "raw",
    devicePixelRatio: scale,
  });

  const data = applyLiquidGlass(
    new Uint8Array(raw),
    width,
    height,
    glassRects(config, scale),
    slabThickness(config),
    scale,
  );

  return { width, height, data };
}

/** The refracted backdrop as a node Takumi can draw. */
export function glassBitmap(image: GlassImage): ReactElement {
  return (
    <Bitmap
      width={image.width}
      height={image.height}
      data={image.data}
      style={{ width: "100%", height: "100%" }}
    />
  );
}

/**
 * The refracted backdrop as a PNG data URL.
 *
 * Raw pixels only survive as far as a raster render: an SVG document has
 * nowhere to put them, and the DOM has no `<img>` that takes a byte array. Both
 * take a data URL, and Takumi encodes one for about 30ms — cheap next to the
 * refraction that produced the pixels, and it keeps the encoder the same in the
 * browser as in a smoke test.
 */
export async function glassDataUrl(image: GlassImage): Promise<string> {
  const png = await render(glassBitmap(image), {
    width: image.width,
    height: image.height,
    format: "png",
  });

  return `data:image/png;base64,${base64(png)}`;
}

/** `btoa` wants a string, and spreading megabytes into `fromCharCode` blows the stack. */
function base64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }

  return btoa(binary);
}

/** The refracted backdrop as a node the DOM can draw. */
export function glassImage(dataUrl: string): ReactElement {
  return <img src={dataUrl} alt="" style={{ width: "100%", height: "100%" }} />;
}
