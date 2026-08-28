import { defaultConfig, newId } from "./presets";
import { themes } from "./themes";
import {
  CARD_KINDS,
  CARD_VARIANTS,
  CORNER_SHAPES,
  LIMITS,
  MATERIALS,
  clamp,
} from "./types";
import type { BentoCard, BentoConfig, ThemeId } from "./types";

/**
 * The board in the URL fragment, so a reload keeps your work and a link carries
 * it to someone else.
 *
 * ```
 * /#b=eyJ2IjoxLCJ3aWR0aCI6MTIwMCz...
 * ```
 *
 * The payload is the whole `BentoConfig` as JSON, base64url'd — deliberately
 * *not* a diff against the default board. A diff would be half the length and
 * would silently re-render every link ever shared the day a template changes;
 * a link has to keep meaning what it meant when it was copied. Card ids are the
 * one thing dropped: they are React keys, not content, and are minted fresh on
 * the way back in.
 *
 * JSON rather than the Markdown of `markdown.ts` for one reason: `fromMarkdown`
 * needs md4x's WASM, and a board that can only arrive after an await is a board
 * that flashes the default template first. This decodes synchronously, before
 * the first render.
 *
 * Nothing here is trusted. Every value is clamped, matched against its closed
 * set, or dropped — the string comes from a URL, which anyone can write.
 */

const PARAM = "b";

/** Bumped only if the payload stops being readable by this decoder. */
const VERSION = 1;

/** A hostile link shouldn't be able to ask for ten thousand cards. */
const MAX_CARDS = 64;

const COLOR = /^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i;

/** Stable across ids, since those are stripped. */
const DEFAULT_HASH = encode(defaultConfig);

/**
 * The board as a location hash, `#b=…`, ready to assign or compare — or `""`
 * for the board you get without a URL, so an untouched page keeps a clean one.
 */
export function boardToHash(config: BentoConfig): string {
  const hash = encode(config);
  return hash === DEFAULT_HASH ? "" : hash;
}

function encode(config: BentoConfig): string {
  const payload = {
    v: VERSION,
    ...config,
    cards: config.cards.map(({ id: _id, ...card }) => card),
  };
  return `#${PARAM}=${toBase64Url(JSON.stringify(payload))}`;
}

/**
 * A board from a location hash, or `null` if the hash holds no board — an empty
 * one, someone else's anchor, a truncated paste. `null` means "leave the board
 * alone", never "reset it".
 */
export function boardFromHash(hash: string, base: BentoConfig): BentoConfig | null {
  const encoded = new URLSearchParams(hash.replace(/^#/, "")).get(PARAM);
  if (!encoded) return null;

  let data: unknown;
  try {
    data = JSON.parse(fromBase64Url(encoded));
  } catch {
    return null;
  }

  if (!isRecord(data) || data.v !== VERSION) return null;
  return readBoard(data, base);
}

/** `base` supplies anything the payload leaves out or spells wrong. */
function readBoard(data: Record<string, unknown>, base: BentoConfig): BentoConfig {
  const columns = clamp(num(data.columns, base.columns), LIMITS.columns);
  const rows = clamp(num(data.rows, base.rows), LIMITS.rows);
  const accent = str(data.accent);

  return {
    width: clamp(num(data.width, base.width), LIMITS.canvas),
    height: clamp(num(data.height, base.height), LIMITS.canvas),
    columns,
    rows,
    gap: clamp(num(data.gap, base.gap), LIMITS.gap),
    padding: clamp(num(data.padding, base.padding), LIMITS.padding),
    radius: clamp(num(data.radius, base.radius), LIMITS.radius),
    cornerShape: oneOf(data.cornerShape, CORNER_SHAPES, base.cornerShape),
    material: oneOf(data.material, MATERIALS, base.material),
    themeId: oneOf(data.themeId, Object.keys(themes) as ThemeId[], base.themeId),
    accent: accent && COLOR.test(accent) ? accent : base.accent,
    cards: readCards(data.cards, columns, rows),
  };
}

function readCards(value: unknown, columns: number, rows: number): BentoCard[] {
  if (!Array.isArray(value)) return [];

  return value
    .filter(isRecord)
    .slice(0, MAX_CARDS)
    .map((raw) => {
      const card: BentoCard = {
        id: newId(),
        colSpan: clamp(num(raw.colSpan, 1), { min: 1, max: columns }),
        rowSpan: clamp(num(raw.rowSpan, 1), { min: 1, max: rows }),
        kind: oneOf(raw.kind, CARD_KINDS, "text"),
        variant: oneOf(raw.variant, CARD_VARIANTS, "surface"),
        title: str(raw.title) ?? "",
      };
      // Left off the object entirely when absent, so a decoded card compares
      // like one the editor built.
      for (const key of ["icon", "eyebrow", "body", "stat", "unit"] as const) {
        const text = str(raw[key]);
        if (text) card[key] = text;
      }
      return card;
    });
}

/* ----------------------------------------------------------------- base64 */

/**
 * UTF-8 into base64url. `btoa` only speaks latin-1, so the text goes through
 * `TextEncoder` first — an emoji title would throw otherwise. Padding is
 * dropped: `atob` doesn't need it and the URL is shorter without it.
 */
function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(text: string): string {
  const binary = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
  return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
}

/* ----------------------------------------------------------------- values */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function str(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function num(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}
