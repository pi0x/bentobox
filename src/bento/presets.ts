import { themeList } from "./themes";
import type { BentoCard, BentoConfig } from "./types";

export const canvasPresets = [
  { id: "og", label: "OG image · 1200×630", width: 1200, height: 630 },
  { id: "wide", label: "Slide · 1600×900", width: 1600, height: 900 },
  { id: "square", label: "Square · 1080×1080", width: 1080, height: 1080 },
  { id: "story", label: "Story · 1080×1350", width: 1080, height: 1350 },
] as const;

export function newId(): string {
  return Math.random().toString(36).slice(2, 9);
}

export function blankCard(): BentoCard {
  return {
    id: newId(),
    colSpan: 1,
    rowSpan: 1,
    kind: "text",
    variant: "surface",
    title: "New card",
    body: "A short supporting line.",
  };
}

const cards = (list: Omit<BentoCard, "id">[]): BentoCard[] =>
  list.map((card) => ({ ...card, id: newId() }));

/**
 * The templates.
 *
 * The first one is the board the app opens on, so it is the product's own
 * portrait: every card is a claim Bentobox can actually make about itself, and
 * the board demonstrates the claim while making it — glass panes on a bloomed
 * backdrop, a stat that counts the themes that really exist, an export card in
 * the formats `render.tsx` really writes. Change what the app does and this
 * board is the first thing that goes stale.
 *
 * Between them the five cover both materials, all four canvas presets and a
 * spread of themes, because a template list is also the fastest tour of what a
 * board can look like.
 */
export const templates: { id: string; label: string; config: BentoConfig }[] = [
  {
    id: "bentobox",
    label: "Bentobox",
    config: {
      width: 1200,
      height: 630,
      columns: 4,
      rows: 3,
      gap: 16,
      padding: 32,
      radius: 26,
      cornerShape: "squircle",
      material: "glass",
      themeId: "light",
      accent: "#0071e3",
      cards: cards([
        {
          colSpan: 2,
          rowSpan: 2,
          kind: "feature",
          variant: "contrast",
          icon: "🍱",
          eyebrow: "Bento grid generator",
          title: "Bentobox",
          body: "Arrange the cards, pick a theme, and export the board at 2× — crisp enough to ship.",
        },
        {
          colSpan: 1,
          rowSpan: 2,
          kind: "text",
          variant: "gradient",
          icon: "✨",
          title: "Liquid glass",
          body: "Cards refract the backdrop behind them.",
        },
        // The one number on the board that has to stay true, so it is counted
        // rather than typed.
        {
          colSpan: 1,
          rowSpan: 1,
          kind: "stat",
          variant: "accent",
          eyebrow: "Themes",
          stat: String(themeList.length),
          title: "",
        },
        { colSpan: 1, rowSpan: 1, kind: "text", variant: "outline", icon: "🔗", title: "Share by link" },
        {
          colSpan: 2,
          rowSpan: 1,
          kind: "text",
          variant: "surface",
          icon: "📝",
          title: "Markdown, both ways",
          body: "The board is a document. Edit either side of it.",
        },
        {
          colSpan: 1,
          rowSpan: 1,
          kind: "stat",
          variant: "surface",
          eyebrow: "Export",
          stat: "PNG",
          unit: "· SVG",
          title: "",
        },
        { colSpan: 1, rowSpan: 1, kind: "text", variant: "surface", icon: "⚡️", title: "No headless browser" },
      ]),
    },
  },
  {
    id: "launch",
    label: "Product launch",
    config: {
      width: 1200,
      height: 630,
      columns: 4,
      rows: 3,
      gap: 16,
      padding: 32,
      radius: 26,
      cornerShape: "squircle",
      material: "solid",
      themeId: "geistDark",
      accent: "#0072f5",
      cards: cards([
        {
          colSpan: 2,
          rowSpan: 2,
          kind: "feature",
          variant: "contrast",
          icon: "🚀",
          eyebrow: "Now shipping",
          title: "Aurora 3.0",
          body: "A year of work in one release: instant sync, a new home screen, and half the battery draw.",
        },
        {
          colSpan: 2,
          rowSpan: 1,
          kind: "stat",
          variant: "accent",
          eyebrow: "Waitlist cleared",
          stat: "40",
          unit: "k",
          title: "",
        },
        { colSpan: 1, rowSpan: 1, kind: "text", variant: "surface", icon: "🔒", title: "Private by default" },
        { colSpan: 1, rowSpan: 1, kind: "text", variant: "surface", icon: "🌍", title: "34 languages" },
        {
          colSpan: 1,
          rowSpan: 1,
          kind: "stat",
          variant: "outline",
          eyebrow: "Battery",
          stat: "18",
          unit: "h",
          title: "",
        },
        {
          colSpan: 1,
          rowSpan: 1,
          kind: "stat",
          variant: "surface",
          eyebrow: "Sync",
          stat: "12",
          unit: "ms",
          title: "",
        },
        {
          colSpan: 2,
          rowSpan: 1,
          kind: "text",
          variant: "gradient",
          title: "Available today",
          body: "On iPhone, iPad and Mac.",
        },
      ]),
    },
  },
  {
    id: "metrics",
    label: "Metrics board",
    config: {
      width: 1600,
      height: 900,
      columns: 4,
      rows: 3,
      gap: 18,
      padding: 36,
      radius: 20,
      cornerShape: "squircle",
      material: "glass",
      themeId: "dark",
      accent: "#2997ff",
      cards: cards([
        {
          colSpan: 2,
          rowSpan: 2,
          kind: "stat",
          variant: "accent",
          eyebrow: "Annual recurring revenue",
          stat: "$4.8",
          unit: "M",
          title: "Up 62% on last year",
        },
        {
          colSpan: 2,
          rowSpan: 1,
          kind: "stat",
          variant: "surface",
          eyebrow: "Net revenue retention",
          stat: "128",
          unit: "%",
          title: "",
        },
        {
          colSpan: 1,
          rowSpan: 1,
          kind: "stat",
          variant: "outline",
          eyebrow: "Customers",
          stat: "2,400",
          title: "",
        },
        {
          colSpan: 1,
          rowSpan: 1,
          kind: "stat",
          variant: "surface",
          eyebrow: "Churn",
          stat: "0.7",
          unit: "%",
          title: "",
        },
        {
          colSpan: 2,
          rowSpan: 1,
          kind: "text",
          variant: "gradient",
          icon: "📈",
          title: "Every target beat",
          body: "The quarter closed 14 points ahead of plan.",
        },
        {
          colSpan: 2,
          rowSpan: 1,
          kind: "stat",
          variant: "surface",
          eyebrow: "Uptime",
          stat: "99.99",
          unit: "%",
          title: "",
        },
      ]),
    },
  },
  {
    id: "features",
    label: "Feature wall",
    config: {
      width: 1080,
      height: 1080,
      columns: 3,
      rows: 4,
      gap: 20,
      padding: 40,
      radius: 26,
      cornerShape: "squircle",
      material: "solid",
      themeId: "warm",
      accent: "#e8703a",
      cards: cards([
        {
          colSpan: 3,
          rowSpan: 1,
          kind: "feature",
          variant: "contrast",
          icon: "✨",
          eyebrow: "Autumn release",
          title: "Everything in its place",
          body: "Five things we shipped this season.",
        },
        { colSpan: 1, rowSpan: 1, kind: "text", variant: "surface", icon: "🔒", title: "Passkeys" },
        {
          colSpan: 2,
          rowSpan: 1,
          kind: "text",
          variant: "accent",
          icon: "🎨",
          title: "Themes, everywhere",
          body: "Light, dark and every editor palette.",
        },
        {
          colSpan: 2,
          rowSpan: 2,
          kind: "feature",
          variant: "gradient",
          icon: "🧩",
          title: "Blocks that fit",
          body: "Give a card its column and row span and the rest of the board flows around it.",
        },
        {
          colSpan: 1,
          rowSpan: 1,
          kind: "stat",
          variant: "surface",
          eyebrow: "Faster",
          stat: "2",
          unit: "×",
          title: "",
        },
        { colSpan: 1, rowSpan: 1, kind: "text", variant: "outline", icon: "📦", title: "Works offline" },
      ]),
    },
  },
  {
    id: "recap",
    label: "Year in review",
    config: {
      width: 1080,
      height: 1350,
      columns: 2,
      rows: 5,
      gap: 20,
      padding: 40,
      radius: 26,
      cornerShape: "squircle",
      material: "glass",
      themeId: "warm",
      accent: "#e8703a",
      cards: cards([
        {
          colSpan: 2,
          rowSpan: 1,
          kind: "feature",
          variant: "contrast",
          icon: "⭐️",
          eyebrow: "2026 in review",
          title: "A year of shipping",
          body: "Twelve months, one board.",
        },
        {
          colSpan: 1,
          rowSpan: 1,
          kind: "stat",
          variant: "accent",
          eyebrow: "Releases",
          stat: "48",
          title: "",
        },
        {
          colSpan: 1,
          rowSpan: 1,
          kind: "stat",
          variant: "surface",
          eyebrow: "Contributors",
          stat: "126",
          title: "",
        },
        {
          colSpan: 2,
          rowSpan: 1,
          kind: "text",
          variant: "gradient",
          icon: "🌍",
          title: "Now in twelve languages",
          body: "Translated by the people who use it.",
        },
        {
          colSpan: 1,
          rowSpan: 1,
          kind: "stat",
          variant: "surface",
          eyebrow: "Issues closed",
          stat: "3.1",
          unit: "k",
          title: "",
        },
        { colSpan: 1, rowSpan: 1, kind: "text", variant: "outline", icon: "🔒", title: "SOC 2, done" },
        {
          colSpan: 2,
          rowSpan: 1,
          kind: "feature",
          variant: "accent",
          icon: "🚀",
          eyebrow: "Next",
          title: "Onward to 2027",
          body: "The roadmap is public.",
        },
      ]),
    },
  },
];

export const defaultConfig: BentoConfig = templates[0].config;
