/**
 * The closed sets, as values rather than unions: every parser of untrusted
 * text — a pasted Markdown document, a shared URL — needs the list at runtime
 * to fall back on a default instead of trusting whatever it was handed.
 */
export const CARD_VARIANTS = ["surface", "accent", "contrast", "outline", "gradient"] as const;
export const CARD_KINDS = ["text", "stat", "feature"] as const;
export const CORNER_SHAPES = ["round", "squircle"] as const;
export const MATERIALS = ["solid", "glass"] as const;

export type CardVariant = (typeof CARD_VARIANTS)[number];
export type CardKind = (typeof CARD_KINDS)[number];
export type CornerShape = (typeof CORNER_SHAPES)[number];

/**
 * What the cards are made of.
 *
 * `solid` paints each card its own opaque fill. `glass` turns every card into a
 * refracting pane over the theme's backdrop: the pixels come from the
 * liquid-glass pass in `liquid-glass.ts`, and the card tree paints only its
 * tint and its text on top.
 */
export type Material = (typeof MATERIALS)[number];

export interface BentoCard {
  id: string;
  colSpan: number;
  rowSpan: number;
  kind: CardKind;
  variant: CardVariant;
  icon?: string;
  eyebrow?: string;
  title: string;
  body?: string;
  stat?: string;
  unit?: string;
}

export interface BentoConfig {
  width: number;
  height: number;
  columns: number;
  rows: number;
  gap: number;
  padding: number;
  radius: number;
  cornerShape: CornerShape;
  material: Material;
  themeId: ThemeId;
  accent: string;
  cards: BentoCard[];
}

/**
 * What a board is allowed to be, in one place: the sidebar's fields, the
 * Markdown parser and the URL codec all read these, so a link can never
 * describe a board the UI cannot.
 *
 * The canvas bound is only a sanity rail — a hand-written document may ask for
 * any size, but a stranger's link should not be able to ask for a 40-megapixel
 * render.
 */
export const LIMITS = {
  canvas: { min: 16, max: 8192 },
  columns: { min: 1, max: 8 },
  rows: { min: 1, max: 8 },
  gap: { min: 0, max: 64 },
  padding: { min: 0, max: 96 },
  radius: { min: 0, max: 64 },
} as const;

export interface Limit {
  min: number;
  max: number;
}

/** Rounds a number into a limit. */
export function clamp(value: number, { min, max }: Limit): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}

/**
 * Apple's rounded-corner scale, in points: the radii its own surfaces use, from a
 * control up to a home-screen widget. `radius` stays a free number — these are the
 * sizes the picker offers, not a closed set.
 */
export const APPLE_RADII = [
  { label: "S", name: "Button", value: 8 },
  { label: "M", name: "Control", value: 12 },
  { label: "L", name: "Card", value: 20 },
  { label: "XL", name: "Widget", value: 26 },
] as const;

/** Emoji verified to rasterize through Takumi's emoji provider. */
export const ICON_CHOICES = [
  "✨", "🚀", "📦", "⚡️", "🎨", "📈", "🍱", "🧩",
  "🔒", "🌍", "⭐️", "💡", "🛠️", "🧠", "📊", "🎯",
  "🔗", "📝", "⬇️", "🔁", "⚙️", "📐", "💎", "🧪",
] as const;

/**
 * Every key of the `themes` record, authored and imported alike — it lives
 * there because that is the only place that knows which themes exist. The two
 * modules import each other's types, which costs nothing: `import type` is
 * erased, so there is no cycle left at runtime.
 */
import type { ThemeId } from "./themes";
export type { ThemeId };

export interface Theme {
  id: string;
  label: string;
  /** Page behind the grid. */
  canvas: string;
  /** Default card fill. */
  surface: string;
  surfaceEdge: string;
  /** Inverted card fill. */
  contrast: string;
  contrastText: string;
  text: string;
  muted: string;
  accent: string;
  /** The same palette as liquid glass: a backdrop worth refracting, and ink for it. */
  glass: GlassPalette;
}

export interface GlassPalette {
  /** Stacked gradients behind the panes. Flat colour refracts into flat colour. */
  backdrop: string;
  text: string;
  muted: string;
  /** Rim drawn over the refraction, so a pane reads as an edge even where the light does not catch it. */
  edge: string;
  /** The `outline` variant's rim: the same idea, drawn to be seen. */
  edgeStrong: string;
  /**
   * Pane fill for the moment before the refraction pass lands — the live
   * preview renders the tree first and drops the glass in when it is ready.
   */
  fallback: string;
}
