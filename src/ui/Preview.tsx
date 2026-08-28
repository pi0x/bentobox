import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { BentoCanvas } from "../bento/BentoCanvas";
import { glassBackdrop, glassDataUrl, glassImage } from "../bento/glass";
import { boardIcons, preloadIcons } from "../bento/icons";
import { exportBento } from "../bento/render";
import type { BentoConfig } from "../bento/types";
import { SegmentedControl } from "./Field";

type PreviewMode = "live" | "png";

const modes: { value: PreviewMode; label: string }[] = [
  { value: "live", label: "Editor" },
  { value: "png", label: "PNG" },
];

/** How long the board has to sit still before a PNG render is worth starting. */
const RENDER_DEBOUNCE_MS = 300;

/**
 * The Editor tab's glass is rendered at half the board's pixels.
 *
 * Refraction is per-pixel arithmetic, so its cost is the pixel count and
 * nothing else — a quarter of them is a quarter of the wait between keystroke
 * and glass. It is a soft, low-frequency image scaled back up by an `<img>`,
 * which is why halving it costs almost nothing to look at, and the PNG tab is
 * there for when the exact pixels matter.
 */
const PREVIEW_GLASS_SCALE = 0.5;

/**
 * The refracted backdrop for the live board.
 *
 * Same shape as the PNG preview below: debounced, and the last layer stays put
 * while the next one is computed. Until the first one lands `BentoCanvas` draws
 * its frosted stand-in, so the board is never a hole.
 */
function useGlassLayer(config: BentoConfig, enabled: boolean) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) {
      setUrl(null);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const next = await glassDataUrl(await glassBackdrop(config, PREVIEW_GLASS_SCALE));
        if (!cancelled) setUrl(next);
      } catch {
        // The board still reads without it; the PNG tab reports export failures.
        if (!cancelled) setUrl(null);
      }
    }, RENDER_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [config, enabled]);

  return url;
}

/**
 * Renders the board through Takumi on every (settled) edit, so the PNG tab
 * shows exactly what a download would produce rather than the DOM's own
 * interpretation of the same tree.
 *
 * The previous image is kept on screen while the next one renders — a WASM
 * render takes long enough that clearing it first would strobe.
 */
function usePngPreview(config: BentoConfig, enabled: boolean) {
  const [url, setUrl] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;
    setPending(true);

    const timer = setTimeout(async () => {
      try {
        const { blob } = await exportBento(config, "png");
        if (cancelled) return;
        setUrl(URL.createObjectURL(blob));
        setError(null);
      } catch (cause) {
        if (!cancelled) setError(cause instanceof Error ? cause.message : String(cause));
      } finally {
        if (!cancelled) setPending(false);
      }
    }, RENDER_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [config, enabled]);

  // Each object URL is released as soon as the next one replaces it.
  useEffect(() => (url ? () => URL.revokeObjectURL(url) : undefined), [url]);

  return { url, pending, error };
}

/**
 * Pulls the board's Iconify glyphs into the cache and re-renders once they land.
 *
 * Nothing breaks without this — `iconSrc` falls back to the API's own URL — but
 * that URL carries the ink colour, so an uncached board would ask Iconify for a
 * fresh SVG on every frame of an accent drag. Cached, the tint is local.
 */
function useIconCache(config: BentoConfig) {
  // Keyed on the names themselves: the array is new on every render, the
  // string only when the board's icons actually change.
  const key = boardIcons(config).join(" ");
  const [, bump] = useState(0);

  useEffect(() => {
    if (!key) return;
    let live = true;
    preloadIcons(key.split(" ")).then(() => live && bump((n) => n + 1));
    return () => {
      live = false;
    };
  }, [key]);
}

/** Shows the board at its true pixel size, scaled down to fit the viewport. */
export function Preview({
  config,
  selectedId,
  onSelect,
}: {
  config: BentoConfig;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [mode, setMode] = useState<PreviewMode>("live");
  const png = usePngPreview(config, mode === "png");
  const glass = useGlassLayer(config, mode === "live" && config.material === "glass");
  useIconCache(config);

  // Layout effect so the first paint is already scaled to fit.
  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;

    // Fit against the frame's *content* box: the padding is not room the board
    // can use, and measuring the border box scales the board up by exactly that
    // padding, so the outer cards spill past the frame and get clipped.
    const fit = (width: number, height: number) =>
      setScale(Math.min(width / config.width, height / config.height, 1));

    const { paddingLeft, paddingRight, paddingTop, paddingBottom } = getComputedStyle(frame);
    fit(
      frame.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight),
      frame.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom),
    );

    // `contentRect` is already the content box, so this needs no subtraction.
    const observer = new ResizeObserver(([entry]) =>
      fit(entry.contentRect.width, entry.contentRect.height),
    );
    observer.observe(frame);
    return () => observer.disconnect();
  }, [config.width, config.height]);

  const status =
    mode === "live"
      ? "live DOM"
      : png.error
        ? png.error
        : png.pending
          ? "rendering…"
          : "Takumi 2×";

  return (
    // `min-w-0` lets this flex item shrink below the board's own width; without
    // it the un-scaled canvas sets the column's min-content width and the page
    // scrolls sideways.
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
      <div className="flex shrink-0 items-center gap-3 px-8 pt-6">
        <span
          className={`min-w-0 truncate text-[11px] ${
            png.error && mode === "png"
              ? "text-red-600 dark:text-red-400"
              : "text-zinc-400 dark:text-zinc-500"
          }`}
        >
          {config.width} × {config.height} · {Math.round(scale * 100)}% · {status}
        </span>

        <div className="ml-auto w-40 shrink-0">
          <SegmentedControl value={mode} options={modes} onChange={setMode} />
        </div>
      </div>

      <div
        ref={frameRef}
        className="flex min-h-0 min-w-0 flex-1 items-center justify-center overflow-hidden p-8"
      >
        <div
          style={{ width: config.width * scale, height: config.height * scale }}
          className="overflow-hidden rounded-xl shadow-[0_24px_70px_-24px_rgba(0,0,0,0.45)]"
        >
          {mode === "png" ? (
            png.url ? (
              <img
                src={png.url}
                alt="Rendered bento board"
                width={config.width * scale}
                height={config.height * scale}
                className={png.pending ? "opacity-60 transition-opacity" : "transition-opacity"}
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-zinc-100 text-xs text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500">
                {png.error ?? "Rendering…"}
              </div>
            )
          ) : (
            <div style={{ transform: `scale(${scale})`, transformOrigin: "top left" }}>
              <BentoCanvas
                config={config}
                glassLayer={glass ? glassImage(glass) : undefined}
                selectedId={selectedId}
                onSelect={onSelect}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
