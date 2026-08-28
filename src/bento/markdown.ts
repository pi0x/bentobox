import { init, parseAST } from "md4x/standalone";
import type { ComarkElement, ComarkNode } from "md4x/standalone";
import {
  CARD_KINDS,
  CARD_VARIANTS,
  CORNER_SHAPES,
  LIMITS,
  MATERIALS,
  clamp,
} from "./types";
import type { BentoCard, BentoConfig, CardKind, CardVariant, ThemeId } from "./types";
import { isIconifyIcon } from "./icons";
import { themes } from "./themes";

/**
 * A board as a Markdown document, both ways.
 *
 * ```md
 * ---
 * canvas: 1200x630
 * grid: 4x3
 * ---
 *
 * ## ✨ Bentobox {2x2 feature contrast}
 *
 * > Introducing
 *
 * Compose an Apple-style bento grid.
 * ```
 *
 * Frontmatter is the board, every `##` opens a card: leading emoji is the
 * icon — an Iconify one goes in `{icon="mdi:rocket"}` instead, having no glyph
 * to lead with — the `{…}` tokens are span/kind/variant in any order, `>` is the
 * eyebrow and the paragraphs are the body. A `stat` card puts its number in
 * the heading instead — `## **12** × {1x1 stat}` — because that is the line
 * you actually read on the board.
 *
 * `toMarkdown(fromMarkdown(doc))` is stable, so the editor can re-serialize
 * on every keystroke without fighting the caret. The escape hatches
 * (`icon=""`, `stat=`, `unit=`, `&nbsp;` headings) exist only to keep that
 * true for cards the prose form cannot spell.
 */

/** A leading emoji, with its variation selectors, ZWJ joins and skin tones. */
const LEADING_ICON =
  /^(\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}|[\u{1F3FB}-\u{1F3FF}])*)\s*/u;

const SPAN = /^(\d+)x(\d+)$/;

let booting: Promise<void> | null = null;

/** Inflates and instantiates md4x's WASM. Parsing is synchronous after this. */
export function initMarkdown(): Promise<void> {
  booting ??= init();
  return booting;
}

/* ------------------------------------------------------------------ write */

export function toMarkdown(config: BentoConfig): string {
  const lines = [
    "---",
    `canvas: ${config.width}x${config.height}`,
    `grid: ${config.columns}x${config.rows}`,
    `gap: ${config.gap}`,
    `padding: ${config.padding}`,
    `radius: ${config.radius}`,
    `corners: ${config.cornerShape}`,
    `material: ${config.material}`,
    `theme: ${config.themeId}`,
    // Quoted: a bare `#0071e3` is a YAML comment.
    `accent: "${config.accent}"`,
    "---",
  ];

  for (const card of config.cards) lines.push("", ...cardLines(card));

  return `${lines.join("\n")}\n`;
}

function cardLines(card: BentoCard): string[] {
  const attrs = [`${card.colSpan}x${card.rowSpan}`];
  if (card.kind !== "text") attrs.push(card.kind);
  if (card.variant !== "surface") attrs.push(card.variant);

  let headline = card.kind === "stat" ? statHeadline(card, attrs) : card.title;
  // An emoji-led title would read back as an icon; say so explicitly.
  if (!card.icon && LEADING_ICON.test(headline)) attrs.push('icon=""');
  // An Iconify name is not a glyph, so the headline cannot carry it.
  if (card.icon && isIconifyIcon(card.icon)) attr(attrs, "icon", card.icon);
  else if (card.icon) headline = headline ? `${card.icon} ${headline}` : card.icon;
  // MDC only attaches `{…}` to a heading that has text.
  if (!headline) headline = "&nbsp;";

  const out = [`## ${headline} {${attrs.join(" ")}}`];
  if (card.eyebrow) out.push("", `> ${card.eyebrow}`);
  // A stat card's heading is taken by its number, so its title gets a slot.
  if (card.kind === "stat" && card.title) out.push("", `### ${card.title}`);
  if (card.body) out.push("", card.body);
  return out;
}

/** `**12** ×`, or an attribute when the pair cannot be written as prose. */
function statHeadline(card: BentoCard, attrs: string[]): string {
  const stat = card.stat ?? "";
  const unit = card.unit ?? "";
  if (stat && unit) return `**${stat}** ${unit}`;
  if (stat) return LEADING_ICON.test(stat) || stat.includes("**") ? attr(attrs, "stat", stat) : stat;
  if (unit) return attr(attrs, "unit", unit);
  return "";
}

function attr(attrs: string[], key: string, value: string): string {
  attrs.push(`${key}="${value.replace(/"/g, "&quot;")}"`);
  return "";
}

/* ------------------------------------------------------------------- read */

/**
 * Parses a document back into a board. `base` supplies every value the
 * document leaves out, and lends its card ids positionally so editing the
 * Markdown does not churn React keys or drop the selection.
 */
export function fromMarkdown(doc: string, base: BentoConfig): BentoConfig {
  const tree = parseAST(doc);
  const front = tree.frontmatter;

  const [width, height] = pair(front.canvas, base.width, base.height);
  const [columns, rows] = pair(front.grid, base.columns, base.rows);

  const config: BentoConfig = {
    width: num(front.width, width),
    height: num(front.height, height),
    columns: clamp(num(front.columns, columns), LIMITS.columns),
    rows: clamp(num(front.rows, rows), LIMITS.rows),
    gap: clamp(num(front.gap, base.gap), LIMITS.gap),
    padding: clamp(num(front.padding, base.padding), LIMITS.padding),
    radius: clamp(num(front.radius, base.radius), LIMITS.radius),
    cornerShape: oneOf(front.corners, CORNER_SHAPES, base.cornerShape),
    material: oneOf(front.material, MATERIALS, base.material),
    themeId: oneOf(front.theme, Object.keys(themes) as ThemeId[], base.themeId),
    accent: typeof front.accent === "string" ? front.accent : base.accent,
    cards: [],
  };

  let card: BentoCard | null = null;
  for (const node of tree.nodes) {
    if (typeof node === "string") continue;
    const [tag] = node;

    if (tag === "h2") {
      card = readHeading(node, base.cards[config.cards.length]?.id);
      card.colSpan = Math.min(card.colSpan, config.columns);
      card.rowSpan = Math.min(card.rowSpan, config.rows);
      config.cards.push(card);
      continue;
    }
    if (!card) continue;

    if (tag === "h3") card.title = textOf(node).trim();
    else if (tag === "blockquote") card.eyebrow = textOf(node).trim();
    else if (tag === "p") card.body = card.body ? `${card.body}\n\n${textOf(node)}` : textOf(node);
  }

  return config;
}

function readHeading(node: ComarkElement, id: string | undefined): BentoCard {
  const props = node[1];
  const children = node.slice(2) as ComarkNode[];

  const card: BentoCard = {
    id: id ?? Math.random().toString(36).slice(2, 9),
    colSpan: 1,
    rowSpan: 1,
    kind: "text",
    variant: "surface",
    title: "",
  };

  let iconAttr: string | undefined;
  for (const [key, value] of Object.entries(props)) {
    // Bare `{2x2 stat}` tokens arrive as `:2x2` / `:stat` props.
    if (key.startsWith(":")) applyToken(card, key.slice(1));
    else if (key === "span" || key === "kind" || key === "variant") applyToken(card, String(value));
    else if (key === "icon") iconAttr = String(value);
    else if (key === "stat") card.stat = String(value);
    else if (key === "unit") card.unit = String(value);
  }

  const strong = children.find(
    (child): child is ComarkElement => Array.isArray(child) && child[0] === "strong",
  );
  let headline = children.map(textOf).join("");
  let rest = children.filter((child) => child !== strong).map(textOf).join("");

  if (iconAttr === undefined) {
    const icon = LEADING_ICON.exec(headline)?.[1];
    if (icon) {
      card.icon = icon;
      headline = headline.slice(LEADING_ICON.exec(headline)![0].length);
      rest = rest.replace(LEADING_ICON, "");
    }
  } else if (iconAttr) {
    card.icon = iconAttr;
  }

  headline = headline.trim();
  if (card.kind === "stat") {
    if (strong) {
      card.stat = textOf(strong).trim();
      card.unit = rest.trim() || undefined;
    } else if (headline) {
      card.stat = headline;
    }
  } else {
    card.title = headline;
  }

  return card;
}

function applyToken(card: BentoCard, token: string) {
  const span = SPAN.exec(token);
  if (span) {
    card.colSpan = clamp(Number(span[1]), LIMITS.columns);
    card.rowSpan = clamp(Number(span[2]), LIMITS.rows);
  } else if ((CARD_KINDS as readonly string[]).includes(token)) card.kind = token as CardKind;
  else if ((CARD_VARIANTS as readonly string[]).includes(token)) card.variant = token as CardVariant;
}

function textOf(node: ComarkNode): string {
  if (typeof node === "string") return node;
  return (node.slice(2) as ComarkNode[]).map(textOf).join("");
}

/* ----------------------------------------------------------------- values */

/** `1200x630` -> `[1200, 630]`, snapped to nothing: any size is allowed. */
function pair(value: unknown, fallbackA: number, fallbackB: number): [number, number] {
  const match = typeof value === "string" ? SPAN.exec(value.trim()) : null;
  if (!match) return [fallbackA, fallbackB];
  return [Number(match[1]), Number(match[2])];
}

function num(value: unknown, fallback: number): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}
