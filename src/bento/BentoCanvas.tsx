import type { CSSProperties, ReactNode } from "react";
import { iconSrc, isIconifyIcon } from "./icons";
import { placeCards } from "./layout";
import type { BentoCard, BentoConfig, Theme } from "./types";
import { inkOn, luminance, themes } from "./themes";

/**
 * The single source of truth for what a bento board looks like.
 *
 * The same tree is mounted in the DOM for the live preview and handed to
 * Takumi for export, so everything here stays inline styles: no stylesheet to
 * keep in sync between a browser and the Rust layout engine.
 */

export const FONT_STACK = "Geist, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";

/**
 * The board with no cards on it. `glass.tsx` renders exactly this and refracts
 * it, so the string has to come from one place or the panes end up bending
 * light that is not behind them.
 */
export function boardBackground(config: BentoConfig): string {
  const theme = themes[config.themeId];
  return config.material === "glass" ? theme.glass.backdrop : theme.canvas;
}

/** Type sizes are tuned for a 630px-tall canvas and scale from there. */
function typeScale(config: BentoConfig) {
  const k = Math.max(0.62, Math.min(1.9, Math.min(config.width / 1200, config.height / 630)));
  return {
    icon: Math.round(34 * k),
    eyebrow: Math.round(13 * k),
    title: Math.round(24 * k),
    titleLarge: Math.round(32 * k),
    body: Math.round(15 * k),
    stat: Math.round(64 * k),
    unit: Math.round(22 * k),
    pad: Math.round(28 * k),
  };
}

/** `#rgb` / `#rrggbb` at an opacity, or nothing at all if it is not a hex colour. */
function tint(color: string, alpha: number): string | null {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color)?.[1];
  if (!hex) return null;
  const full = hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex;
  const [r, g, b] = [0, 2, 4].map((i) => Number.parseInt(full.slice(i, i + 2), 16));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * A card's own ink, thinned to muted.
 *
 * Not by one number: white over a dark fill keeps its shape a long way down,
 * while black over a light one goes grey much sooner — the alpha that reads as
 * "quieter" in one direction reads as "washed out" in the other. Dracula is
 * where that shows, its inverted card being a near-white slab.
 */
function thinned(ink: string, onDark: number, onLight: number): string {
  return tint(ink, luminance(ink) > 0.5 ? onDark : onLight) ?? ink;
}

/** A flat colour as a background *layer*, so tints can stack like gradients do. */
function flat(color: string): string {
  return `linear-gradient(${color} 0%, ${color} 100%)`;
}

/**
 * A glass card paints almost nothing: the pane itself is already in the
 * backdrop image, refracted by `liquid-glass.ts`. What is left is the variant's
 * tint — the sheet of colour you would have laid *under* the glass — and the
 * rim, and the ink.
 */
function glassSurface(card: BentoCard, theme: Theme, accent: string, lit: boolean): CSSProperties {
  const { glass } = theme;
  const layers: string[] = [];
  let color = glass.text;

  switch (card.variant) {
    case "accent": {
      const wash = tint(accent, 0.28);
      if (wash) layers.push(flat(wash));
      break;
    }
    case "contrast": {
      const wash = tint(theme.contrast, 0.72);
      if (wash) {
        layers.push(flat(wash));
        color = theme.contrastText;
      }
      break;
    }
    case "gradient": {
      const from = tint(accent, 0.5);
      const to = tint(accent, 0);
      if (from && to) layers.push(`linear-gradient(135deg, ${from} 0%, ${to} 100%)`);
      break;
    }
    default:
      break;
  }

  // Until the refraction arrives the pane is a hole in the board; a frosted
  // fill stands in for it so the live preview never flashes bare backdrop.
  if (!lit) layers.push(flat(glass.fallback));

  return {
    backgroundColor: "transparent",
    backgroundImage: layers.length ? layers.join(", ") : "none",
    color,
    border: `1px solid ${card.variant === "outline" ? glass.edgeStrong : glass.edge}`,
  };
}

function cardSurface(card: BentoCard, theme: Theme, accent: string): CSSProperties {
  switch (card.variant) {
    case "accent":
      return { background: accent, color: inkOn(accent) };
    case "contrast":
      return { background: theme.contrast, color: theme.contrastText };
    case "outline":
      return {
        background: "transparent",
        color: theme.text,
        border: `1px solid ${theme.surfaceEdge}`,
      };
    case "gradient":
      // The fill runs the accent into the theme's inverted surface, so on a dark
      // theme it ends up bright at one end and the ink has to hold at both.
      return {
        background: `linear-gradient(135deg, ${accent} 0%, ${theme.contrast} 100%)`,
        color: inkOn(accent, theme.contrast),
      };
    default:
      return {
        background: theme.surface,
        color: theme.text,
        border: `1px solid ${theme.surfaceEdge}`,
      };
  }
}

/** Muted text has to stay readable on whichever fill the card ended up with. */
function mutedColor(
  card: BentoCard,
  theme: Theme,
  accent: string,
  material: BentoConfig["material"],
): string {
  if (material === "glass") {
    return card.variant === "contrast"
      ? theme.contrastText
      : theme.glass.muted;
  }
  if (card.variant === "accent" || card.variant === "gradient") {
    const ink = card.variant === "gradient" ? inkOn(accent, theme.contrast) : inkOn(accent);
    return thinned(ink, 0.72, 0.84);
  }
  // A contrast card is the theme inverted, so its muted ink is the ink it
  // already inverted to, thinned. Naming the dark themes instead would be one
  // more list to remember on the day someone adds one.
  if (card.variant === "contrast") return thinned(theme.contrastText, 0.62, 0.78);
  return theme.muted;
}

/**
 * An emoji goes through Takumi's emoji provider as a glyph; an Iconify name is
 * an SVG image, which both engines take as an `<img>`. `iconSrc` inlines the
 * document when it has been fetched and hands over the API's URL when it has
 * not, so a cold board still draws.
 *
 * The box is square and the fit is spelled out because Takumi letterboxes a
 * wide icon (`logos:` sets are full of them) inside the size it is given, while
 * Tailwind's preflight would have the DOM shrink the box to the glyph instead.
 */
function CardIcon({ icon, size, color }: { icon: string; size: number; color: string }) {
  if (!isIconifyIcon(icon)) return <div style={{ fontSize: size, lineHeight: 1 }}>{icon}</div>;
  return (
    <img
      src={iconSrc(icon, color)}
      alt=""
      width={size}
      height={size}
      style={{ width: size, height: size, objectFit: "contain" }}
    />
  );
}

interface CardProps {
  card: BentoCard;
  config: BentoConfig;
  theme: Theme;
  /** The cell `placeCards` gave it, so both engines grid it the same way. */
  column: number;
  row: number;
  /** Whether the refracted backdrop is behind this card yet. */
  lit: boolean;
  /** Preview-only: selection ring + click target. Absent on export. */
  selected?: boolean;
  onSelect?: (id: string) => void;
}

function Card({ card, config, theme, column, row, lit, selected, onSelect }: CardProps) {
  const t = typeScale(config);
  const muted = mutedColor(card, theme, config.accent, config.material);
  const isWide = card.colSpan >= 2 && card.rowSpan >= 2;

  // Also the ink an Iconify glyph is painted in — every branch sets `color`.
  const surface =
    config.material === "glass"
      ? glassSurface(card, theme, config.accent, lit)
      : cardSurface(card, theme, config.accent);

  const base: CSSProperties = {
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    gridColumn: `${column + 1} / span ${card.colSpan}`,
    gridRow: `${row + 1} / span ${card.rowSpan}`,
    padding: t.pad,
    borderRadius: config.radius,
    cornerShape: config.cornerShape,
    overflow: "hidden",
    ...surface,
    ...(onSelect
      ? {
          cursor: "pointer",
          outline: selected ? `3px solid ${config.accent}` : undefined,
          outlineOffset: 3,
        }
      : null),
  } as CSSProperties;

  const head = card.icon ? (
    <CardIcon icon={card.icon} size={t.icon} color={String(surface.color)} />
  ) : null;

  const eyebrow = card.eyebrow ? (
    <div
      style={{
        fontSize: t.eyebrow,
        fontWeight: 600,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        color: muted,
      }}
    >
      {card.eyebrow}
    </div>
  ) : null;

  return (
    <div style={base} onClick={onSelect ? () => onSelect(card.id) : undefined}>
      <div style={{ display: "flex", flexDirection: "column", gap: Math.round(t.pad * 0.3) }}>
        {head}
        {card.kind !== "stat" ? eyebrow : null}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: Math.round(t.pad * 0.25) }}>
        {card.kind === "stat" ? (
          <>
            {eyebrow}
            <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
              <div style={{ fontSize: t.stat, fontWeight: 700, letterSpacing: "-0.03em", lineHeight: 1 }}>
                {card.stat ?? ""}
              </div>
              {card.unit ? (
                <div style={{ fontSize: t.unit, fontWeight: 600, color: muted }}>{card.unit}</div>
              ) : null}
            </div>
          </>
        ) : null}

        {card.title ? (
          <div
            style={{
              fontSize: isWide && card.kind === "feature" ? t.titleLarge : t.title,
              fontWeight: 600,
              letterSpacing: "-0.02em",
              lineHeight: 1.15,
            }}
          >
            {card.title}
          </div>
        ) : null}

        {card.body ? (
          <div style={{ fontSize: t.body, lineHeight: 1.45, color: muted }}>{card.body}</div>
        ) : null}
      </div>
    </div>
  );
}

export interface BentoCanvasProps {
  config: BentoConfig;
  /**
   * The board's backdrop with every card refracted into it — an `<img>` for the
   * DOM, a `<Bitmap>` for Takumi, built by `glassBackdrop` in `glass.tsx`. It
   * fills the board, so hand it something sized `100%`.
   *
   * Only meaningful when `config.material` is `"glass"`; without it the cards
   * fall back to a frosted fill.
   */
  glassLayer?: ReactNode;
  /** Preview-only chrome. Never set when rendering for export. */
  selectedId?: string | null;
  onSelect?: (id: string) => void;
}

export function BentoCanvas({ config, glassLayer, selectedId, onSelect }: BentoCanvasProps) {
  const theme = themes[config.themeId];
  const glass = config.material === "glass";
  const lit = glass && glassLayer != null;

  return (
    <div
      style={{
        width: config.width,
        height: config.height,
        display: "flex",
        position: "relative",
        background: boardBackground(config),
        padding: config.padding,
        fontFamily: FONT_STACK,
        color: glass ? theme.glass.text : theme.text,
      }}
    >
      {lit ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: config.width,
            height: config.height,
            display: "flex",
          }}
        >
          {glassLayer}
        </div>
      ) : null}

      <div
        style={{
          display: "grid",
          // Positioned, so the browser paints it *above* the absolutely
          // positioned glass layer rather than under it. Takumi paints in
          // document order and does not care either way; the DOM does.
          position: "relative",
          width: "100%",
          height: "100%",
          gridTemplateColumns: `repeat(${config.columns}, 1fr)`,
          gridTemplateRows: `repeat(${config.rows}, 1fr)`,
          gap: config.gap,
        }}
      >
        {placeCards(config).map(({ card, column, row }) => (
          <Card
            key={card.id}
            card={card}
            config={config}
            theme={theme}
            column={column}
            row={row}
            lit={lit}
            selected={selectedId === card.id}
            onSelect={onSelect}
          />
        ))}
      </div>
    </div>
  );
}
