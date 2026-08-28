import { render, renderSvg } from "takumi-js";
import { BentoCanvas } from "./BentoCanvas";
import { glassBackdrop, glassBitmap, glassDataUrl, glassImage } from "./glass";
import { boardIcons, preloadIcons } from "./icons";
import type { BentoConfig } from "./types";

/**
 * Takumi renders the very same component tree the preview mounts. It runs the
 * Rust layout engine in WebAssembly, so export happens entirely in the browser
 * with no canvas snapshotting and no server.
 */

export type ExportFormat = "png" | "webp" | "svg";

export interface ExportResult {
  blob: Blob;
  filename: string;
}

const mime: Record<ExportFormat, string> = {
  png: "image/png",
  webp: "image/webp",
  svg: "image/svg+xml",
};

export async function exportBento(
  config: BentoConfig,
  format: ExportFormat,
  scale = 2,
): Promise<ExportResult> {
  // SVG is vector, so it has no scale of its own — but the glass layer inside it
  // is pixels either way, and 2× is what keeps it from looking soft.
  const glassScale = format === "svg" ? 2 : scale;
  // Iconify glyphs are fetched documents; get them into the cache first so the
  // tree Takumi sees carries inlined SVG rather than a URL to go and resolve.
  await preloadIcons(boardIcons(config));
  const glass = config.material === "glass" ? await glassBackdrop(config, glassScale) : null;

  if (format === "svg") {
    const board = { width: config.width, height: config.height };
    // The SVG writer has nowhere to put raw pixels and drops the layer on the
    // floor, so it goes in as a data URL — the one form both an SVG document
    // and an `<img>` accept.
    const element = (
      <BentoCanvas
        config={config}
        glassLayer={glass ? glassImage(await glassDataUrl(glass)) : undefined}
      />
    );
    const svg = await renderSvg(element, board);
    return { blob: new Blob([svg], { type: mime.svg }), filename: filenameFor(config, "svg", board) };
  }

  const element = (
    <BentoCanvas config={config} glassLayer={glass ? glassBitmap(glass) : undefined} />
  );

  // `width`/`height` are the output's *pixel* dimensions while
  // `devicePixelRatio` scales the board's CSS pixels into them — so a 2x export
  // has to ask for a 2x canvas as well. Passing the board's own size here
  // renders the top-left quadrant at double scale and crops the rest away.
  const size = { width: config.width * scale, height: config.height * scale };

  // `format` is a discriminated union in Takumi's options, so each branch is
  // passed as its own literal.
  const bytes =
    format === "webp"
      ? await render(element, { ...size, format: "webp", devicePixelRatio: scale })
      : await render(element, { ...size, format: "png", devicePixelRatio: scale });

  // `bytes` is a Uint8Array view; copy out its exact range for the Blob.
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  return {
    blob: new Blob([buffer], { type: mime[format] }),
    filename: filenameFor(config, format, size),
  };
}

/** Named for the pixels actually in the file, which for a 2x raster is not the board's own size. */
function filenameFor(
  config: BentoConfig,
  ext: string,
  size: { width: number; height: number },
): string {
  return `bento-${config.columns}x${config.rows}-${size.width}x${size.height}.${ext}`;
}

/**
 * Copies the board to the clipboard as a PNG.
 *
 * Safari only honours a clipboard write that starts inside the user gesture, so
 * the still-pending render is handed to `ClipboardItem` rather than awaited
 * first. Browsers that reject a promise-backed item get the resolved blob.
 */
export async function copyBentoToClipboard(config: BentoConfig): Promise<void> {
  if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) {
    throw new Error("This browser cannot copy images to the clipboard");
  }

  const pending = exportBento(config, "png").then((result) => result.blob);

  try {
    await navigator.clipboard.write([new ClipboardItem({ [mime.png]: pending })]);
  } catch {
    await navigator.clipboard.write([new ClipboardItem({ [mime.png]: await pending })]);
  }
}

export function downloadBlob({ blob, filename }: ExportResult): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
