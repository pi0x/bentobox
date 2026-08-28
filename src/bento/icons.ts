import type { BentoConfig } from "./types";

/**
 * Icons that are not emoji.
 *
 * A card's `icon` is either an emoji — which Takumi's emoji provider
 * rasterizes from the glyph itself — or an Iconify name like `mdi:rocket`,
 * which is an SVG document fetched from the public API.
 *
 * `BentoCanvas` is synchronous in both the preview and the export, so the SVG
 * source lives in a module-level cache: `preloadIcons` fills it before a
 * render and `iconSrc` reads it without awaiting. A miss is not fatal — it
 * falls back to the API's own URL, which the DOM and Takumi can each fetch on
 * their own — but an export goes through `preloadIcons` first so the bytes it
 * embeds are local.
 */

const API = "https://api.iconify.design";

/** `prefix:name`, Iconify's own convention. Anything else is an emoji. */
const ICONIFY = /^[a-z0-9]+(?:-[a-z0-9]+)*:[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isIconifyIcon(icon: string): boolean {
  return ICONIFY.test(icon);
}

/** The API's own URL for an icon, tinted server-side when a colour is given. */
export function iconUrl(name: string, color?: string): string {
  const [prefix, id] = name.split(":");
  return `${API}/${prefix}/${id}.svg${color ? `?color=${encodeURIComponent(color)}` : ""}`;
}

/** Fetched SVG source, keyed by name. Colour is applied per use, not here. */
const cache = new Map<string, string>();
const pending = new Map<string, Promise<void>>();

/** What `BentoCanvas` puts in an `<img>`: an inlined SVG, or the URL for one. */
export function iconSrc(name: string, color: string): string {
  const svg = cache.get(name);
  if (!svg) return iconUrl(name, color);
  // Iconify paints with `currentColor`, which an <img> resolves to black —
  // the document is its own context. Substitute before inlining. A multicolour
  // set (`noto:`, `twemoji:`) names its colours outright and is left alone.
  const tinted = svg.replaceAll("currentColor", color);
  return `data:image/svg+xml;utf8,${encodeURIComponent(tinted)}`;
}

/** Fetches an icon into the cache. Concurrent calls share one request. */
export function loadIcon(name: string): Promise<void> {
  if (cache.has(name)) return Promise.resolve();

  let request = pending.get(name);
  if (!request) {
    request = fetch(iconUrl(name))
      .then(async (response) => {
        const svg = response.ok ? await response.text() : "";
        // The API answers an unknown name with a 404 and `404` as the body.
        if (svg.startsWith("<svg")) cache.set(name, svg);
      })
      // A failed fetch stays uncached, so `iconSrc` keeps the URL fallback.
      .catch(() => {})
      .finally(() => pending.delete(name));
    pending.set(name, request);
  }
  return request;
}

/** Every Iconify name the board uses, in card order. */
export function boardIcons(config: BentoConfig): string[] {
  return config.cards
    .map((card) => card.icon)
    .filter((icon): icon is string => !!icon && isIconifyIcon(icon));
}

/** Await before a render that has to inline its icons rather than link them. */
export function preloadIcons(names: string[]): Promise<unknown> {
  return Promise.all(names.map(loadIcon));
}

/** Iconify's search across every set it hosts. */
export async function searchIcons(query: string, signal?: AbortSignal): Promise<string[]> {
  const url = `${API}/search?query=${encodeURIComponent(query)}&limit=96`;
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Iconify search failed (${response.status})`);
  const body: unknown = await response.json();
  const icons = (body as { icons?: unknown }).icons;
  return Array.isArray(icons) ? icons.filter((icon): icon is string => typeof icon === "string") : [];
}
