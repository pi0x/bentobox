import * as rangi from "rangi/themes";
import type { GlassPalette, Theme } from "./types";

/**
 * Backdrops are stacked gradients: the top layers are coloured blooms and the
 * last one is the field they sit on. Glass refracts whatever is behind it, so a
 * flat fill would come back as a flat fill — the blooms are what makes an edge
 * bend into something you can see.
 */
function backdrop(blooms: string[], base: string): string {
  return [...blooms, base].join(", ");
}

function glass(palette: GlassPalette): GlassPalette {
  return palette;
}

/** The board's own themes, hand-built. Everything below them is imported. */
const authored = {
  light: {
    id: "light",
    label: "Light",
    canvas: "linear-gradient(160deg, #f5f5f7 0%, #ebecef 100%)",
    surface: "#ffffff",
    surfaceEdge: "rgba(0, 0, 0, 0.06)",
    contrast: "#1d1d1f",
    contrastText: "#ffffff",
    text: "#1d1d1f",
    muted: "rgba(29, 29, 31, 0.56)",
    accent: "#0071e3",
    glass: glass({
      backdrop: backdrop(
        [
          "radial-gradient(circle at 10% 14%, #4f9dff 0%, rgba(79, 157, 255, 0) 42%)",
          "radial-gradient(circle at 40% 6%, #b98cff 0%, rgba(185, 140, 255, 0) 34%)",
          "radial-gradient(circle at 90% 16%, #ff8ab5 0%, rgba(255, 138, 181, 0) 38%)",
          "radial-gradient(circle at 68% 62%, #ffd166 0%, rgba(255, 209, 102, 0) 32%)",
          "radial-gradient(circle at 84% 94%, #3ecf8e 0%, rgba(62, 207, 142, 0) 40%)",
          "radial-gradient(circle at 22% 92%, #7c6cff 0%, rgba(124, 108, 255, 0) 38%)",
        ],
        "linear-gradient(160deg, #eef1f7 0%, #dfe3ec 100%)",
      ),
      text: "#1d1d1f",
      muted: "rgba(29, 29, 31, 0.62)",
      edge: "rgba(255, 255, 255, 0.55)",
      edgeStrong: "rgba(29, 29, 31, 0.3)",
      fallback: "rgba(255, 255, 255, 0.42)",
    }),
  },
  dark: {
    id: "dark",
    label: "Dark",
    canvas: "linear-gradient(160deg, #0b0b0d 0%, #17171a 100%)",
    surface: "#1c1c1f",
    surfaceEdge: "rgba(255, 255, 255, 0.09)",
    contrast: "#f5f5f7",
    contrastText: "#0b0b0d",
    text: "#f5f5f7",
    muted: "rgba(245, 245, 247, 0.58)",
    accent: "#2997ff",
    glass: glass({
      backdrop: backdrop(
        [
          "radial-gradient(circle at 14% 18%, #2f4bd8 0%, rgba(47, 75, 216, 0) 46%)",
          "radial-gradient(circle at 52% 4%, #0f8f9c 0%, rgba(15, 143, 156, 0) 34%)",
          "radial-gradient(circle at 92% 22%, #1e7fd6 0%, rgba(30, 127, 214, 0) 38%)",
          "radial-gradient(circle at 72% 88%, #d62e93 0%, rgba(214, 46, 147, 0) 42%)",
          "radial-gradient(circle at 30% 70%, #7c3aed 0%, rgba(124, 58, 237, 0) 36%)",
          "radial-gradient(circle at 4% 96%, #f2703d 0%, rgba(242, 112, 61, 0) 34%)",
        ],
        "linear-gradient(160deg, #07080f 0%, #12131c 100%)",
      ),
      text: "#f5f5f7",
      muted: "rgba(245, 245, 247, 0.68)",
      edge: "rgba(255, 255, 255, 0.22)",
      edgeStrong: "rgba(255, 255, 255, 0.6)",
      fallback: "rgba(255, 255, 255, 0.12)",
    }),
  },
  warm: {
    id: "warm",
    label: "Warm",
    canvas: "linear-gradient(160deg, #fdf6ee 0%, #f6e7d8 100%)",
    surface: "#fffdfa",
    surfaceEdge: "rgba(84, 47, 20, 0.08)",
    contrast: "#2b1a10",
    contrastText: "#fdf6ee",
    text: "#2b1a10",
    muted: "rgba(43, 26, 16, 0.55)",
    accent: "#e8703a",
    glass: glass({
      backdrop: backdrop(
        [
          "radial-gradient(circle at 10% 12%, #ffc247 0%, rgba(255, 194, 71, 0) 40%)",
          "radial-gradient(circle at 46% 4%, #ff7a59 0%, rgba(255, 122, 89, 0) 32%)",
          "radial-gradient(circle at 92% 20%, #e0538a 0%, rgba(224, 83, 138, 0) 36%)",
          "radial-gradient(circle at 74% 66%, #ff9f1c 0%, rgba(255, 159, 28, 0) 34%)",
          "radial-gradient(circle at 88% 96%, #b45309 0%, rgba(180, 83, 9, 0) 38%)",
          "radial-gradient(circle at 18% 90%, #f4845f 0%, rgba(244, 132, 95, 0) 40%)",
        ],
        "linear-gradient(160deg, #fdf3e6 0%, #f0dcc4 100%)",
      ),
      text: "#2b1a10",
      muted: "rgba(43, 26, 16, 0.62)",
      edge: "rgba(255, 255, 255, 0.5)",
      edgeStrong: "rgba(43, 26, 16, 0.28)",
      fallback: "rgba(255, 252, 246, 0.4)",
    }),
  },
  mono: {
    id: "mono",
    label: "Mono",
    canvas: "#0f0f0f",
    surface: "#191919",
    surfaceEdge: "rgba(255, 255, 255, 0.12)",
    contrast: "#ffffff",
    contrastText: "#0f0f0f",
    text: "#fafafa",
    muted: "rgba(250, 250, 250, 0.5)",
    accent: "#9ca3af",
    glass: glass({
      backdrop: backdrop(
        [
          "radial-gradient(circle at 16% 16%, #52525b 0%, rgba(82, 82, 91, 0) 44%)",
          "radial-gradient(circle at 62% 6%, #71717a 0%, rgba(113, 113, 122, 0) 32%)",
          "radial-gradient(circle at 92% 40%, #3f3f46 0%, rgba(63, 63, 70, 0) 38%)",
          "radial-gradient(circle at 40% 88%, #5b5b64 0%, rgba(91, 91, 100, 0) 38%)",
        ],
        "linear-gradient(160deg, #0a0a0a 0%, #1a1a1d 100%)",
      ),
      text: "#fafafa",
      muted: "rgba(250, 250, 250, 0.6)",
      edge: "rgba(255, 255, 255, 0.2)",
      edgeStrong: "rgba(255, 255, 255, 0.55)",
      fallback: "rgba(255, 255, 255, 0.1)",
    }),
  },
  /**
   * Vercel's Geist system (vercel.com/geist/colors). Its scales run 100 → 1000,
   * and the roles below are the ones that scale names outright: `background-100`
   * is the surface, `background-200` the page behind it, `gray-1000` the primary
   * ink, `gray-900` the secondary, `gray-alpha-*` every border. Geist is flat by
   * design, so the canvas gradient stays within one step of itself — the blooms
   * are the only saturated thing in the theme, and they come from step 700, the
   * "solid background" step each hue is built around.
   */
  geist: {
    id: "geist",
    label: "Geist",
    canvas: "linear-gradient(160deg, #ffffff 0%, #fafafa 100%)",
    surface: "#ffffff",
    surfaceEdge: "rgba(0, 0, 0, 0.08)",
    contrast: "#171717",
    contrastText: "#ffffff",
    text: "#171717",
    muted: "#666666",
    accent: "#0072f5",
    glass: glass({
      backdrop: backdrop(
        [
          "radial-gradient(circle at 10% 14%, #0072f5 0%, rgba(0, 114, 245, 0) 42%)",
          "radial-gradient(circle at 42% 4%, #8e4ec6 0%, rgba(142, 78, 198, 0) 34%)",
          "radial-gradient(circle at 90% 18%, #ea3e83 0%, rgba(234, 62, 131, 0) 38%)",
          "radial-gradient(circle at 70% 62%, #ffb224 0%, rgba(255, 178, 36, 0) 32%)",
          "radial-gradient(circle at 86% 94%, #12a594 0%, rgba(18, 165, 148, 0) 40%)",
          "radial-gradient(circle at 20% 92%, #6cda75 0%, rgba(108, 218, 117, 0) 38%)",
        ],
        "linear-gradient(160deg, #fafafa 0%, #ebebeb 100%)",
      ),
      text: "#171717",
      muted: "rgba(23, 23, 23, 0.61)",
      edge: "rgba(255, 255, 255, 0.55)",
      edgeStrong: "rgba(0, 0, 0, 0.34)",
      fallback: "rgba(255, 255, 255, 0.42)",
    }),
  },
  /**
   * The same system on its dark backgrounds, which are not the light ones
   * inverted: the page is `background-200` (#000) and the cards sit on
   * `gray-100` above it, so the surface is lighter than the canvas here and
   * darker than it in `geist`. Ink is `gray-1000` / `gray-900` again, and the
   * blooms drop to the steps that stay legible against black.
   */
  geistDark: {
    id: "geistDark",
    label: "Geist Dark",
    canvas: "linear-gradient(160deg, #0a0a0a 0%, #000000 100%)",
    surface: "#1a1a1a",
    surfaceEdge: "rgba(255, 255, 255, 0.09)",
    contrast: "#ededed",
    contrastText: "#0a0a0a",
    text: "#ededed",
    muted: "#a1a1a1",
    // `blue-700`, not the brighter `blue-600` the dark scale uses for text on a
    // dark field: this fills a whole card that then has to carry white type.
    accent: "#0072f5",
    glass: glass({
      backdrop: backdrop(
        [
          "radial-gradient(circle at 14% 16%, #0072f5 0%, rgba(0, 114, 245, 0) 44%)",
          "radial-gradient(circle at 50% 4%, #8e4ec6 0%, rgba(142, 78, 198, 0) 34%)",
          "radial-gradient(circle at 92% 22%, #0c9784 0%, rgba(12, 151, 132, 0) 38%)",
          "radial-gradient(circle at 74% 88%, #b31957 0%, rgba(179, 25, 87, 0) 42%)",
          "radial-gradient(circle at 30% 72%, #126426 0%, rgba(18, 100, 38, 0) 36%)",
          "radial-gradient(circle at 4% 96%, #e79d13 0%, rgba(231, 157, 19, 0) 34%)",
        ],
        "linear-gradient(160deg, #0a0a0a 0%, #000000 100%)",
      ),
      text: "#ededed",
      muted: "rgba(237, 237, 237, 0.61)",
      edge: "rgba(255, 255, 255, 0.24)",
      edgeStrong: "rgba(255, 255, 255, 0.61)",
      fallback: "rgba(255, 255, 255, 0.09)",
    }),
  },
} satisfies Record<string, Theme>;

/* ------------------------------------------------------------------ colour */

type Rgb = [number, number, number];

function parse(hex: string): Rgb {
  const raw = hex.replace("#", "");
  const full = raw.length === 3 ? [...raw].map((c) => c + c).join("") : raw;
  return [0, 2, 4].map((i) => Number.parseInt(full.slice(i, i + 2), 16)) as Rgb;
}

function toHex(rgb: Rgb): string {
  const byte = (c: number) =>
    Math.round(Math.min(255, Math.max(0, c)))
      .toString(16)
      .padStart(2, "0");
  return `#${rgb.map(byte).join("")}`;
}

function mix(from: string, to: string, amount: number): string {
  const [a, b] = [parse(from), parse(to)];
  return toHex(a.map((c, i) => c + (b[i] - c) * amount) as Rgb);
}

function alpha(hex: string, opacity: number): string {
  const [r, g, b] = parse(hex);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

/** sRGB relative luminance: how much light a fill throws back. */
export function luminance(hex: string): number {
  const [r, g, b] = parse(hex).map((c) => {
    const channel = c / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast between two opaque colours, 1–21. */
function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/**
 * `colour`, pushed away from `over` until it is legible on it.
 *
 * An editor can afford a comment at 2:1 — you are reading one line at a time,
 * with a caret to tell you where you are. A card is looked at once, from across
 * a room, so the imported greys have to earn their place: anything short of
 * `ratio` walks toward black or white, whichever the background is not, which
 * keeps the hue the theme chose and only spends its lightness.
 */
function legible(colour: string, over: string, ratio: number): string {
  const target = luminance(over) > 0.5 ? "#000000" : "#ffffff";
  let out = colour;
  for (let step = 0; step < 40 && contrast(out, over) < ratio; step++) {
    out = mix(out, target, 0.05);
  }
  return out;
}

/** Distance from grey, 0–1. A bloom has to be a colour to refract as one. */
function chroma(hex: string): number {
  const [r, g, b] = parse(hex);
  const max = Math.max(r, g, b);
  return max === 0 ? 0 : (max - Math.min(r, g, b)) / max;
}

/** Degrees around the wheel, so six blooms can be six different colours. */
function hue(hex: string): number {
  const [r, g, b] = parse(hex).map((c) => c / 255);
  const max = Math.max(r, g, b);
  const span = max - Math.min(r, g, b);
  if (span === 0) return 0;
  const turn = max === r ? (g - b) / span : max === g ? 2 + (b - r) / span : 4 + (r - g) / span;
  return (turn * 60 + 360) % 360;
}

/**
 * The ink a filled card can carry. Pass every colour the fill passes through —
 * a gradient has to stay readable at both ends — and the brightest one decides.
 *
 * White until it stops working. The crossover where black would actually beat
 * white sits near a luminance of 0.19, but taking it that literally flips fills
 * like `warm`'s orange that read fine — and are meant to be read — in white. So
 * this waits for the pastels, the accents a syntax theme picked to sit *on* a
 * dark editor rather than to be filled with.
 */
export function inkOn(...fills: string[]): string {
  const brightest = fills.reduce((a, b) => (luminance(a) > luminance(b) ? a : b));
  return luminance(brightest) > 0.45 ? "#101010" : "#ffffff";
}

/* ------------------------------------------------------------------ import */

type RangiTheme = (typeof rangi)["dracula"];

/**
 * The rangi editor themes worth having as boards.
 *
 * Left out: `cssVariables`, whose colours are `var()` references that resolve to
 * nothing outside a stylesheet — and Takumi's layout engine has no stylesheet;
 * `dark` and `default`, rangi's unnamed fallbacks, which the four authored
 * themes above already cover; and `geistLight` / `geistDark`, because `geist`
 * and `geistDark` above are built from the Geist colour scales themselves
 * rather than from one file's reading of them.
 */
const imported = [
  "atomDark",
  "catppuccinLatte",
  "catppuccinMocha",
  "dracula",
  "githubDark",
  "githubDim",
  "githubLight",
  "gruvboxDark",
  "gruvboxLight",
  "monokai",
  "nightOwl",
  "nord",
  "oneLight",
  "solarizedDark",
  "solarizedLight",
  "tokyoNight",
  "vesper",
  "visualStudioDark",
  "vscodeDarkModern",
  "vscodeLightModern",
] as const satisfies readonly (keyof typeof rangi)[];

/** `catppuccin-mocha` → `Catppuccin Mocha`, with the acronyms kept upright. */
const WORDS: Record<string, string> = { vscode: "VS Code", github: "GitHub", css: "CSS" };

function label(name: string): string {
  return name
    .split("-")
    .map((word) => WORDS[word] ?? word[0].toUpperCase() + word.slice(1))
    .join(" ");
}

/** The six places a bloom can sit, shared with the authored themes above. */
const BLOOM_SPOTS = [
  ["12%", "15%", "44%"],
  ["46%", "5%", "34%"],
  ["90%", "20%", "38%"],
  ["72%", "64%", "34%"],
  ["86%", "94%", "40%"],
  ["20%", "92%", "38%"],
] as const;

/**
 * A syntax palette is already the thing a glass backdrop wants: half a dozen
 * hues chosen to stay apart from each other against one background. Take the
 * vivid ones, keep one per 30° of the wheel so six blooms are six colours and
 * not six blues, and drop them on the board.
 */
function bloomsOf(theme: RangiTheme, accent: string): string[] {
  const pool = [...new Set([...Object.values(theme.tokens ?? {}), theme.numbers])].filter(
    (colour): colour is string => typeof colour === "string",
  );
  const byHue = new Map<number, string>();

  for (const colour of pool.filter((c) => chroma(c) > 0.2).sort((a, b) => chroma(b) - chroma(a))) {
    const wedge = Math.round(hue(colour) / 30);
    if (!byHue.has(wedge)) byHue.set(wedge, colour);
  }

  const picked = [...byHue.values()].slice(0, BLOOM_SPOTS.length);
  return (picked.length ? picked : [accent]).map((colour, i) => {
    const [x, y, reach] = BLOOM_SPOTS[i];
    return `radial-gradient(circle at ${x} ${y}, ${colour} 0%, ${alpha(colour, 0)} ${reach})`;
  });
}

/**
 * An editor theme as a board.
 *
 * The roles line up more closely than they look: `bg` is what the cards sit on,
 * `fg` is the ink, and `cmnt` is already the colour that theme chose for text
 * you are meant to skim past — which is exactly `muted`. What an editor has no
 * word for is a *card*, so `surface` is `bg` itself and the canvas is pushed a
 * step darker behind it, which is the one relationship every authored theme
 * above shares: the card is the lighter of the two, in both schemes.
 */
function fromRangi(id: string, theme: RangiTheme): Theme {
  const dark = theme.scheme === "dark";
  const bg = toHex(parse(theme.bg));
  const fg = toHex(parse(theme.fg));
  const accent = theme.tokens?.func ?? theme.tokens?.kwd ?? theme.tokens?.num ?? fg;

  const surface = dark ? mix(bg, "#ffffff", 0.05) : bg;
  const text = legible(fg, surface, 7);
  const muted = legible(theme.tokens?.cmnt ?? mix(fg, bg, 0.4), surface, 4.5);

  const canvas = dark
    ? `linear-gradient(160deg, ${mix(bg, "#000000", 0.35)} 0%, ${mix(bg, "#000000", 0.55)} 100%)`
    : `linear-gradient(160deg, ${mix(bg, "#000000", 0.02)} 0%, ${mix(bg, "#000000", 0.07)} 100%)`;

  return {
    id,
    label: label(theme.name),
    canvas,
    surface,
    surfaceEdge: alpha(text, dark ? 0.12 : 0.1),
    // The inverted card inverts the ink that was normalised, not the raw `fg`,
    // or a mid-grey theme like Solarized ends up a grey card with cream on it.
    contrast: text,
    contrastText: legible(bg, text, 7),
    text,
    muted,
    accent,
    glass: glass({
      backdrop: backdrop(bloomsOf(theme, accent), canvas),
      text,
      muted,
      edge: dark ? "rgba(255, 255, 255, 0.22)" : "rgba(255, 255, 255, 0.55)",
      edgeStrong: dark ? "rgba(255, 255, 255, 0.6)" : alpha(fg, 0.3),
      fallback: dark ? "rgba(255, 255, 255, 0.12)" : alpha(bg, 0.42),
    }),
  };
}

export const themes = {
  ...authored,
  ...(Object.fromEntries(imported.map((id) => [id, fromRangi(id, rangi[id])])) as Record<
    (typeof imported)[number],
    Theme
  >),
};

export type ThemeId = keyof typeof themes;

/** Every theme, each one's `id` narrowed to the key it is actually filed under. */
export const themeList = Object.entries(themes).map(([id, theme]) => ({
  ...theme,
  id: id as ThemeId,
}));

/**
 * Geist's hues at step 700, offered as accents.
 *
 * Every scale in the system is defined twice, once per mode, and 700 is the one
 * step whose two definitions are the same colour in all eight hues — the step
 * meant to be filled and typed on, held still so a solid button does not shift
 * between light and dark. That is exactly what `accent` is here, which is why
 * one list can serve every theme rather than one per mode.
 */
export const accentPresets = [
  { name: "Blue", value: "#0072f5" },
  { name: "Purple", value: "#8e4ec6" },
  { name: "Pink", value: "#ea3e83" },
  { name: "Red", value: "#e5484d" },
  { name: "Amber", value: "#ffb224" },
  { name: "Green", value: "#45a557" },
  { name: "Teal", value: "#12a594" },
  { name: "Gray", value: "#8f8f8f" },
] as const;
